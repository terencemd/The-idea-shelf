/**
 * Bing & participating search engines IndexNow integration.
 *
 * - Serves the key verification file at /<INDEXNOW_KEY>.txt
 * - Submits ONLY public, canonical, indexable URLs on publish/update/delete
 * - Never submits /admin, /myshelf, /api/, payment/checkout routes, or query params
 * - Never uses Google's Indexing API
 */

export const DEFAULT_INDEXNOW_KEY = '7f3b9c2e8a4d1f6b5c0e9a2d4f8b1c3e';

const BLOCKED_PREFIXES = ['/admin', '/myshelf', '/api/', '/checkout', '/cart', '/payment', '/login', '/register'];

export function getIndexNowKey(): string {
  const envKey = (process.env.INDEXNOW_KEY || '').trim();
  if (/^[a-zA-Z0-9-]{8,128}$/.test(envKey)) {
    return envKey;
  }
  return DEFAULT_INDEXNOW_KEY;
}

export function isIndexNowEligibleUrl(urlStr: string, expectedOrigin: string): boolean {
  try {
    const parsed = new URL(urlStr);
    const origin = new URL(expectedOrigin);
    if (parsed.hostname.toLowerCase() !== origin.hostname.toLowerCase()) return false;
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
    if (parsed.search || parsed.hash) return false;
    const p = parsed.pathname.toLowerCase();
    if (BLOCKED_PREFIXES.some((prefix) => p === prefix || p.startsWith(`${prefix}/`) || p.startsWith(prefix))) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export interface IndexNowResult {
  ok: boolean;
  submittedCount: number;
  skippedCount: number;
  statusCode?: number;
  endpoint: string;
  keyLocation: string;
  urls: string[];
  error?: string;
}

export async function notifyIndexNow(rawUrls: string[], baseUrl: string): Promise<IndexNowResult> {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  const key = getIndexNowKey();
  const keyLocation = `${cleanBase}/${key}.txt`;
  const endpoint = 'https://api.indexnow.org/indexnow';

  let host = '';
  try {
    host = new URL(cleanBase).hostname.toLowerCase();
  } catch {
    return {
      ok: false,
      submittedCount: 0,
      skippedCount: rawUrls.length,
      endpoint,
      keyLocation,
      urls: [],
      error: 'Invalid canonical base URL.',
    };
  }

  // Never submit localhost or *.run.app mirror hosts to IndexNow
  if (host === 'localhost' || host === '127.0.0.1' || host.endsWith('.run.app')) {
    return {
      ok: false,
      submittedCount: 0,
      skippedCount: rawUrls.length,
      endpoint,
      keyLocation,
      urls: [],
      error: `IndexNow skipped for non-canonical host (${host}).`,
    };
  }

  const deduped = Array.from(
    new Set(
      rawUrls
        .map((u) => (u.startsWith('/') ? `${cleanBase}${u}` : u.trim()))
        .filter((u) => isIndexNowEligibleUrl(u, cleanBase)),
    ),
  );
  const skippedCount = Math.max(0, rawUrls.length - deduped.length);

  if (deduped.length === 0) {
    return {
      ok: false,
      submittedCount: 0,
      skippedCount,
      endpoint,
      keyLocation,
      urls: [],
      error: 'No eligible public URLs to submit.',
    };
  }

  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 6000);
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      signal: ctrl.signal,
      body: JSON.stringify({
        host,
        key,
        keyLocation,
        urlList: deduped.slice(0, 100),
      }),
    });
    clearTimeout(timer);

    const ok = res.status === 200 || res.status === 202;
    return {
      ok,
      submittedCount: ok ? deduped.length : 0,
      skippedCount,
      statusCode: res.status,
      endpoint,
      keyLocation,
      urls: deduped,
      ...(ok ? {} : { error: `IndexNow responded with HTTP ${res.status}` }),
    };
  } catch (err) {
    return {
      ok: false,
      submittedCount: 0,
      skippedCount,
      endpoint,
      keyLocation,
      urls: deduped,
      error: err instanceof Error ? err.message : 'IndexNow request failed',
    };
  }
}
