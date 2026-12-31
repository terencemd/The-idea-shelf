import { INITIAL_PRODUCTS } from '../src/data/products.ts';
import { getIndexNowKey, type IndexNowResult } from './indexnow.ts';
import { runSeoAudit } from './seo.ts';
import { getDynamicSeoConfig, getPublishedArticles } from './seoStore.ts';

export type SeoMonitorMode = 'daily' | 'weekly' | 'monthly';

export interface IndexNowLogEntry {
  timestamp: string;
  ok: boolean;
  statusCode?: number;
  submittedCount: number;
  skippedCount: number;
  urls: string[];
  error?: string;
}

export interface SeoMonitorCheck {
  name: string;
  url: string;
  ok: boolean;
  statusCode?: number;
  detail: string;
}

export interface SeoMonitorReport {
  mode: SeoMonitorMode;
  checkedAt: string;
  ok: boolean;
  alertsCount: number;
  alerts: string[];
  checks: SeoMonitorCheck[];
  recommendations: string[];
}

export interface SeoTelemetryResponse {
  days: 7 | 28 | 90;
  generatedAt: string;
  googleSearchConsole: {
    status: 'connected' | 'not_connected' | 'error';
    note: string;
    clicks: number | null;
    impressions: number | null;
    ctr: number | null;
    avgPosition: number | null;
    topKeywords: Array<{ query: string; clicks: number; impressions: number; ctr: number; position: number }>;
    topPages: Array<{ page: string; clicks: number; impressions: number; ctr: number; position: number }>;
    sitemapStatus: string;
  };
  bingWebmaster: {
    status: 'connected' | 'not_connected' | 'error';
    note: string;
    clicks: number | null;
    impressions: number | null;
    indexedPages: number | null;
  };
  ga4Organic: {
    status: 'connected' | 'tracking_only' | 'not_connected';
    measurementIdConfigured: boolean;
    note: string;
    organicSessions: number | null;
    organicPurchases: number | null;
    organicRevenuePhp: number | null;
    conversionRate: number | null;
  };
  indexNowHistory: IndexNowLogEntry[];
  latestMonitors: Partial<Record<SeoMonitorMode, SeoMonitorReport>>;
}

const indexNowHistory: IndexNowLogEntry[] = [];
const latestMonitors: Partial<Record<SeoMonitorMode, SeoMonitorReport>> = {};

export function recordIndexNowRun(result: IndexNowResult): void {
  indexNowHistory.unshift({
    timestamp: new Date().toISOString(),
    ok: result.ok,
    statusCode: result.statusCode,
    submittedCount: result.submittedCount,
    skippedCount: result.skippedCount,
    urls: result.urls.slice(0, 20),
    ...(result.error ? { error: result.error } : {}),
  });
  if (indexNowHistory.length > 25) {
    indexNowHistory.length = 25;
  }
}

export function getIndexNowHistory(): IndexNowLogEntry[] {
  return [...indexNowHistory];
}

export function getLatestMonitorReports(): Partial<Record<SeoMonitorMode, SeoMonitorReport>> {
  return { ...latestMonitors };
}

async function fetchGscAccessToken(): Promise<string | null> {
  const clientId = (process.env.GSC_OAUTH_CLIENT_ID || '').trim();
  const clientSecret = (process.env.GSC_OAUTH_CLIENT_SECRET || '').trim();
  const refreshToken = (process.env.GSC_OAUTH_REFRESH_TOKEN || '').trim();
  if (!clientId || !clientSecret || !refreshToken) return null;

  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
      grant_type: 'refresh_token',
    }),
  });
  if (!res.ok) return null;
  const data = (await res.json()) as { access_token?: string };
  return data.access_token || null;
}

async function fetchGscTelemetry(days: 7 | 28 | 90, baseUrl: string): Promise<SeoTelemetryResponse['googleSearchConsole']> {
  const token = await fetchGscAccessToken().catch(() => null);
  if (!token) {
    return {
      status: 'not_connected',
      note: 'Not connected. Add server-side GSC_OAUTH_CLIENT_ID, GSC_OAUTH_CLIENT_SECRET, and GSC_OAUTH_REFRESH_TOKEN to display live Google Search Console clicks, impressions, keywords, and landing pages.',
      clicks: null,
      impressions: null,
      ctr: null,
      avgPosition: null,
      topKeywords: [],
      topPages: [],
      sitemapStatus: 'Unavailable (Search Console API not connected)',
    };
  }

  try {
    const siteUrl = (process.env.GSC_SITE_URL || `sc-domain:${new URL(baseUrl).hostname}`).trim();
    const endDate = new Date().toISOString().slice(0, 10);
    const startDate = new Date(Date.now() - days * 86_400_000).toISOString().slice(0, 10);
    const apiBase = `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(siteUrl)}`;
    const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };

    const [kwRes, pageRes, smRes] = await Promise.all([
      fetch(`${apiBase}/searchAnalytics/query`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ startDate, endDate, dimensions: ['query'], rowLimit: 15 }),
      }),
      fetch(`${apiBase}/searchAnalytics/query`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ startDate, endDate, dimensions: ['page'], rowLimit: 15 }),
      }),
      fetch(`${apiBase}/sitemaps`, { headers }),
    ]);

    if (!kwRes.ok || !pageRes.ok) {
      return {
        status: 'error',
        note: `Google Search Console API returned HTTP ${kwRes.status}/${pageRes.status}. Verify property access for ${siteUrl}.`,
        clicks: null,
        impressions: null,
        ctr: null,
        avgPosition: null,
        topKeywords: [],
        topPages: [],
        sitemapStatus: 'Unavailable',
      };
    }

    const kwData = (await kwRes.json()) as {
      rows?: Array<{ keys: string[]; clicks: number; impressions: number; ctr: number; position: number }>;
    };
    const pageData = (await pageRes.json()) as {
      rows?: Array<{ keys: string[]; clicks: number; impressions: number; ctr: number; position: number }>;
    };
    const smData = smRes.ok
      ? ((await smRes.json()) as { sitemap?: Array<{ path: string; lastSubmitted?: string; errors?: string }> })
      : {};

    const pages = (pageData.rows || []).map((r) => ({
      page: r.keys[0] || '',
      clicks: r.clicks || 0,
      impressions: r.impressions || 0,
      ctr: r.ctr || 0,
      position: r.position || 0,
    }));
    const keywords = (kwData.rows || []).map((r) => ({
      query: r.keys[0] || '',
      clicks: r.clicks || 0,
      impressions: r.impressions || 0,
      ctr: r.ctr || 0,
      position: r.position || 0,
    }));

    const totalClicks = pages.reduce((s, r) => s + r.clicks, 0);
    const totalImpr = pages.reduce((s, r) => s + r.impressions, 0);
    const avgCtr = totalImpr > 0 ? totalClicks / totalImpr : 0;
    const avgPos =
      pages.length > 0 ? pages.reduce((s, r) => s + r.position, 0) / pages.length : 0;

    const firstSm = smData.sitemap?.[0];
    return {
      status: 'connected',
      note: `Live Google Search Console data (${startDate} to ${endDate}) for ${siteUrl}.`,
      clicks: totalClicks,
      impressions: totalImpr,
      ctr: Number((avgCtr * 100).toFixed(2)),
      avgPosition: Number(avgPos.toFixed(1)),
      topKeywords: keywords,
      topPages: pages,
      sitemapStatus: firstSm
        ? `${firstSm.path} (last submitted: ${firstSm.lastSubmitted || 'recorded'}, errors: ${firstSm.errors || '0'})`
        : 'Awaiting sitemap submission in Google Search Console',
    };
  } catch (err) {
    return {
      status: 'error',
      note: err instanceof Error ? err.message : 'Google Search Console API query failed.',
      clicks: null,
      impressions: null,
      ctr: null,
      avgPosition: null,
      topKeywords: [],
      topPages: [],
      sitemapStatus: 'Unavailable',
    };
  }
}

async function fetchBingTelemetry(baseUrl: string): Promise<SeoTelemetryResponse['bingWebmaster']> {
  const apiKey = (process.env.BING_WEBMASTER_API_KEY || '').trim();
  if (!apiKey) {
    return {
      status: 'not_connected',
      note: 'Not connected. Add server-side BING_WEBMASTER_API_KEY to display live Bing clicks, impressions, and indexed page counts.',
      clicks: null,
      impressions: null,
      indexedPages: null,
    };
  }

  try {
    const siteUrl = `${baseUrl}/`;
    const res = await fetch(
      `https://ssl.bing.com/webmaster/api.svc/json/GetRankAndTrafficStats?siteUrl=${encodeURIComponent(siteUrl)}&apikey=${encodeURIComponent(apiKey)}`,
    );
    if (!res.ok) {
      return {
        status: 'error',
        note: `Bing Webmaster API returned HTTP ${res.status}.`,
        clicks: null,
        impressions: null,
        indexedPages: null,
      };
    }
    const data = (await res.json()) as { d?: Array<{ Clicks?: number; Impressions?: number }> };
    const rows = data.d || [];
    const clicks = rows.reduce((s, r) => s + (r.Clicks || 0), 0);
    const impressions = rows.reduce((s, r) => s + (r.Impressions || 0), 0);
    return {
      status: 'connected',
      note: 'Live Bing Webmaster Tools traffic stats.',
      clicks,
      impressions,
      indexedPages: null,
    };
  } catch (err) {
    return {
      status: 'error',
      note: err instanceof Error ? err.message : 'Bing Webmaster API request failed.',
      clicks: null,
      impressions: null,
      indexedPages: null,
    };
  }
}

export async function getSeoDashboardTelemetry(
  days: 7 | 28 | 90,
  baseUrl: string,
): Promise<SeoTelemetryResponse> {
  const [gsc, bing] = await Promise.all([
    fetchGscTelemetry(days, baseUrl),
    fetchBingTelemetry(baseUrl),
  ]);
  const hasGaId = Boolean((process.env.GOOGLE_ANALYTICS_ID || '').trim());

  return {
    days,
    generatedAt: new Date().toISOString(),
    googleSearchConsole: gsc,
    bingWebmaster: bing,
    ga4Organic: {
      status: hasGaId ? 'tracking_only' : 'not_connected',
      measurementIdConfigured: hasGaId,
      note: hasGaId
        ? 'GA4 tag & ecommerce events (view_item, select_item, add_to_cart, begin_checkout, purchase, sign_up, file_download) are live. Connect GA4 Data API (GA4_PROPERTY_ID) to pull organic revenue inside Admin.'
        : 'Not connected. Configure GOOGLE_ANALYTICS_ID.',
      organicSessions: null,
      organicPurchases: null,
      organicRevenuePhp: null,
      conversionRate: null,
    },
    indexNowHistory: getIndexNowHistory(),
    latestMonitors: getLatestMonitorReports(),
  };
}

/**
 * Runs real automated SEO health / weekly / monthly checks against the live origin.
 * Never auto-publishes articles or rewrites product descriptions.
 */
export async function runSeoMonitor(mode: SeoMonitorMode, baseUrl: string): Promise<SeoMonitorReport> {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  const checks: SeoMonitorCheck[] = [];
  const alerts: string[] = [];
  const recommendations: string[] = [];

  async function probe(name: string, relPath: string, validator?: (status: number, body: string, headers: Headers) => string | null) {
    const url = `${cleanBase}${relPath}`;
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 8000);
      const res = await fetch(url, { signal: ctrl.signal });
      const body = await res.text();
      clearTimeout(timer);
      const err = validator ? validator(res.status, body, res.headers) : res.status === 200 ? null : `HTTP ${res.status}`;
      checks.push({
        name,
        url,
        ok: !err,
        statusCode: res.status,
        detail: err || 'OK',
      });
      if (err) alerts.push(`${name} (${relPath}): ${err}`);
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Probe failed';
      checks.push({ name, url, ok: false, detail: msg });
      alerts.push(`${name} (${relPath}): ${msg}`);
    }
  }

  const key = getIndexNowKey();
  const priorityPaths = [
    '/',
    '/about',
    ...INITIAL_PRODUCTS.map((p) => `/products/${p.slug}`),
  ];

  // Daily technical checks (always run for daily, weekly, monthly)
  await Promise.all([
    probe('Sitemap XML', '/sitemap.xml', (status, body) => {
      if (status !== 200) return `HTTP ${status}`;
      if (!body.includes('<urlset')) return 'Invalid XML root';
      const count = (body.match(/<url>/g) || []).length;
      return count < 100 ? `Unexpectedly low URL count (${count})` : null;
    }),
    probe('Robots.txt', '/robots.txt', (status, body) => {
      if (status !== 200) return `HTTP ${status}`;
      if (!body.includes('Sitemap:')) return 'Missing Sitemap directive';
      return null;
    }),
    probe('IndexNow Key File', `/${key}.txt`, (status, body) => {
      if (status !== 200) return `HTTP ${status}`;
      if (body.trim() !== key) return 'Key file content mismatch';
      return null;
    }),
    ...priorityPaths.map((p) =>
      probe(`Page ${p}`, p, (status, body, headers) => {
        if (status !== 200) return `HTTP ${status}`;
        if (/noindex/i.test(headers.get('x-robots-tag') || '') || /name="robots"\s+content="[^"]*noindex/i.test(body)) {
          return 'Accidental noindex detected';
        }
        const expectedCanon = `${cleanBase}${p}`;
        if (!body.includes(`rel="canonical" href="${expectedCanon}"`)) {
          return `Canonical mismatch (expected ${expectedCanon})`;
        }
        return null;
      }),
    ),
  ]);

  const recentFailedIndexNow = indexNowHistory.filter((h) => !h.ok).slice(0, 3);
  if (recentFailedIndexNow.length > 0) {
    alerts.push(`${recentFailedIndexNow.length} recent IndexNow submission failure(s) recorded.`);
  }

  if (mode === 'weekly' || mode === 'monthly') {
    const [seoConfig, publishedArticles] = await Promise.all([
      getDynamicSeoConfig(),
      getPublishedArticles(),
    ]);
    const audit = runSeoAudit(cleanBase, { seoConfig, publishedArticles });
    if (audit.issues.filter((i) => i.severity === 'error').length > 0) {
      alerts.push(`${audit.issues.filter((i) => i.severity === 'error').length} catalog SEO error(s) found.`);
    }

    const telemetry = await getSeoDashboardTelemetry(mode === 'monthly' ? 90 : 28, cleanBase);
    if (telemetry.googleSearchConsole.status === 'connected') {
      const oppKeywords = telemetry.googleSearchConsole.topKeywords.filter(
        (k) => k.position >= 5 && k.position <= 30,
      );
      if (oppKeywords.length > 0) {
        recommendations.push(
          `Found ${oppKeywords.length} keyword(s) ranking in positions 5–30: ${oppKeywords
            .slice(0, 5)
            .map((k) => `"${k.query}" (#${k.position.toFixed(1)})`)
            .join(', ')}. Consider strengthening matching product FAQ sections and publishing targeted guides.`,
        );
      }
      const lowCtrPages = telemetry.googleSearchConsole.topPages.filter(
        (p) => p.impressions >= 50 && p.ctr < 0.02,
      );
      if (lowCtrPages.length > 0) {
        recommendations.push(
          `${lowCtrPages.length} page(s) have high impressions but <2% CTR. Test sharper SEO titles & meta descriptions in Admin -> SEO & Resources.`,
        );
      }
    } else {
      recommendations.push(
        'Connect Google Search Console API credentials (GSC_OAUTH_CLIENT_ID / SECRET / REFRESH_TOKEN) and BING_WEBMASTER_API_KEY to unlock automated keyword opportunity (positions 5–30) and low-CTR analysis.',
      );
    }

    if (publishedArticles.length === 0) {
      recommendations.push(
        '5 draft articles are ready for your editorial review in Admin -> SEO & Resources. Publishing them will automatically add /resources and each guide to sitemap.xml and ping Bing IndexNow.',
      );
    }
  }

  const report: SeoMonitorReport = {
    mode,
    checkedAt: new Date().toISOString(),
    ok: alerts.length === 0,
    alertsCount: alerts.length,
    alerts,
    checks,
    recommendations,
  };
  latestMonitors[mode] = report;
  return report;
}
