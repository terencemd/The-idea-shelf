import React, { useCallback, useEffect, useState } from 'react';
import { Activity, AlertTriangle, BarChart3, CheckCircle2, Play, RefreshCw } from 'lucide-react';
import { auth } from '../lib/firebase';

interface TelemetryPayload {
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
  indexNowHistory: Array<{
    timestamp: string;
    ok: boolean;
    statusCode?: number;
    submittedCount: number;
    urls: string[];
    error?: string;
  }>;
  latestMonitors: Record<
    string,
    {
      mode: string;
      checkedAt: string;
      ok: boolean;
      alertsCount: number;
      alerts: string[];
      checks: Array<{ name: string; url: string; ok: boolean; statusCode?: number; detail: string }>;
      recommendations: string[];
    }
  >;
}

export function AdminSeoTelemetrySection() {
  const [days, setDays] = useState<7 | 28 | 90>(28);
  const [data, setData] = useState<TelemetryPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [runningMode, setRunningMode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadTelemetry = useCallback(async (windowDays: 7 | 28 | 90) => {
    setLoading(true);
    setError(null);
    try {
      const token = await auth.currentUser?.getIdToken();
      if (!token) throw new Error('Admin sign-in required.');
      const res = await fetch(`/api/admin/seo/telemetry?days=${windowDays}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Could not load SEO telemetry.');
      setData(json as TelemetryPayload);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Telemetry unavailable.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTelemetry(days);
  }, [days, loadTelemetry]);

  const runMonitor = async (mode: 'daily' | 'weekly' | 'monthly') => {
    setRunningMode(mode);
    setError(null);
    try {
      const token = await auth.currentUser?.getIdToken();
      if (!token) throw new Error('Admin sign-in required.');
      const res = await fetch('/api/admin/seo/monitor/run', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ mode }),
      });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        throw new Error(j.error || `Monitor run failed (${res.status})`);
      }
      await loadTelemetry(days);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Monitor failed.');
    } finally {
      setRunningMode(null);
    }
  };

  const fmt = (val: number | null | undefined, suffix = '') =>
    val === null || val === undefined ? 'Not connected' : `${val.toLocaleString()}${suffix}`;

  return (
    <div className="space-y-6">
      {/* Search Performance & Organic Revenue (7 / 28 / 90 days) */}
      <div className="rounded-xl border border-[#E5E7EB] dark:border-gray-800 bg-white dark:bg-[#18181B] p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[#111827] dark:text-white flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-accent-ink" />
              Search Performance &amp; Organic Attribution
            </h2>
            <p className="mt-0.5 text-xs text-[#6B7280]">
              Displays live data from official Google Search Console, Bing Webmaster Tools, and GA4 APIs only. Never fabricates metrics.
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            {([7, 28, 90] as const).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDays(d)}
                className={`rounded-md px-2.5 py-1 text-xs font-semibold ${
                  days === d
                    ? 'bg-[#111827] text-white dark:bg-accent-fill'
                    : 'border border-[#E5E7EB] dark:border-gray-700 text-[#6B7280]'
                }`}
              >
                {d}d
              </button>
            ))}
            <button
              type="button"
              onClick={() => loadTelemetry(days)}
              disabled={loading}
              className="ml-1 inline-flex items-center rounded-md border border-[#E5E7EB] dark:border-gray-700 p-1.5 text-xs hover:border-accent-ink"
              title="Refresh telemetry"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {error && <p className="mt-3 text-xs text-red-600">{error}</p>}

        {data && (
          <div className="mt-5 space-y-5">
            {/* Google Search Console KPI Row */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[#111827] dark:text-white">
                  Google Search Console ({days} days)
                </p>
                <span className="font-mono text-[11px] text-[#6B7280]">
                  Status: {data.googleSearchConsole.status.replace('_', ' ')}
                </span>
              </div>
              <div className="mt-2 grid gap-3 sm:grid-cols-4">
                <div className="rounded-lg border border-[#E5E7EB] dark:border-gray-800 p-3">
                  <p className="text-[11px] text-[#6B7280]">Organic Clicks</p>
                  <p className="mt-1 font-mono text-base font-semibold">{fmt(data.googleSearchConsole.clicks)}</p>
                </div>
                <div className="rounded-lg border border-[#E5E7EB] dark:border-gray-800 p-3">
                  <p className="text-[11px] text-[#6B7280]">Impressions</p>
                  <p className="mt-1 font-mono text-base font-semibold">{fmt(data.googleSearchConsole.impressions)}</p>
                </div>
                <div className="rounded-lg border border-[#E5E7EB] dark:border-gray-800 p-3">
                  <p className="text-[11px] text-[#6B7280]">Average CTR</p>
                  <p className="mt-1 font-mono text-base font-semibold">{fmt(data.googleSearchConsole.ctr, '%')}</p>
                </div>
                <div className="rounded-lg border border-[#E5E7EB] dark:border-gray-800 p-3">
                  <p className="text-[11px] text-[#6B7280]">Average Position</p>
                  <p className="mt-1 font-mono text-base font-semibold">{fmt(data.googleSearchConsole.avgPosition)}</p>
                </div>
              </div>
              <p className="mt-2 text-[11.5px] text-[#6B7280]">{data.googleSearchConsole.note}</p>

              {data.googleSearchConsole.topKeywords.length > 0 && (
                <div className="mt-3 grid gap-4 md:grid-cols-2">
                  <div className="rounded-lg border border-[#E5E7EB] dark:border-gray-800 p-3">
                    <p className="text-xs font-semibold">Top Keywords</p>
                    <div className="mt-2 space-y-1.5 text-xs">
                      {data.googleSearchConsole.topKeywords.slice(0, 8).map((k) => (
                        <div key={k.query} className="flex items-center justify-between gap-2">
                          <span className="truncate">{k.query}</span>
                          <span className="font-mono text-[11px] text-[#6B7280]">
                            {k.clicks}c · {k.impressions}i · #{k.position.toFixed(1)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="rounded-lg border border-[#E5E7EB] dark:border-gray-800 p-3">
                    <p className="text-xs font-semibold">Top Landing Pages</p>
                    <div className="mt-2 space-y-1.5 text-xs">
                      {data.googleSearchConsole.topPages.slice(0, 8).map((p) => (
                        <div key={p.page} className="flex items-center justify-between gap-2">
                          <span className="truncate font-mono text-[11px]">{p.page.replace(/^https?:\/\/[^/]+/, '') || '/'}</span>
                          <span className="font-mono text-[11px] text-[#6B7280]">
                            {p.clicks}c · {p.impressions}i
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Bing & GA4 Organic Row */}
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-lg border border-[#E5E7EB] dark:border-gray-800 p-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-[#111827] dark:text-white">Bing Webmaster Tools</p>
                  <span className="font-mono text-[10px] text-[#6B7280]">{data.bingWebmaster.status.replace('_', ' ')}</span>
                </div>
                <p className="mt-2 font-mono text-xs">
                  Clicks: {fmt(data.bingWebmaster.clicks)} · Impressions: {fmt(data.bingWebmaster.impressions)}
                </p>
                <p className="mt-1.5 text-[11px] text-[#6B7280]">{data.bingWebmaster.note}</p>
              </div>

              <div className="rounded-lg border border-[#E5E7EB] dark:border-gray-800 p-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-[#111827] dark:text-white">GA4 Organic Traffic &amp; Sales</p>
                  <span className="font-mono text-[10px] text-[#6B7280]">{data.ga4Organic.status.replace('_', ' ')}</span>
                </div>
                <p className="mt-2 font-mono text-xs">
                  Organic Traffic: {fmt(data.ga4Organic.organicSessions)} · Purchases: {fmt(data.ga4Organic.organicPurchases)} · Revenue: {fmt(data.ga4Organic.organicRevenuePhp, ' PHP')}
                </p>
                <p className="mt-1.5 text-[11px] text-[#6B7280]">{data.ga4Organic.note}</p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Automated SEO Monitoring (Daily / Weekly / Monthly) & IndexNow History */}
      <div className="rounded-xl border border-[#E5E7EB] dark:border-gray-800 bg-white dark:bg-[#18181B] p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[#111827] dark:text-white flex items-center gap-2">
              <Activity className="h-4 w-4 text-accent-ink" />
              Automated SEO Monitoring &amp; IndexNow History
            </h2>
            <p className="mt-0.5 text-xs text-[#6B7280]">
              Runs live probes on sitemap.xml, robots.txt, IndexNow key, canonicals, and accidental noindex flags without altering content.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {(['daily', 'weekly', 'monthly'] as const).map((m) => (
              <button
                key={m}
                type="button"
                disabled={runningMode !== null}
                onClick={() => runMonitor(m)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E7EB] dark:border-gray-700 px-3 py-1.5 text-xs font-semibold capitalize hover:border-accent-ink disabled:opacity-50"
              >
                <Play className="h-3 w-3" />
                {runningMode === m ? `Running ${m}…` : `Run ${m}`}
              </button>
            ))}
          </div>
        </div>

        {data && Object.keys(data.latestMonitors).length > 0 && (
          <div className="mt-4 space-y-3">
            {Object.values(data.latestMonitors).map((rep) => (
              <div key={rep.mode} className="rounded-lg border border-[#E5E7EB] dark:border-gray-800 p-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold uppercase tracking-wide flex items-center gap-1.5">
                    {rep.ok ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                    ) : (
                      <AlertTriangle className="h-4 w-4 text-amber-500" />
                    )}
                    {rep.mode} Monitor · {rep.checks.filter((c) => c.ok).length}/{rep.checks.length} checks passed
                  </span>
                  <span className="font-mono text-[11px] text-[#6B7280]">{rep.checkedAt}</span>
                </div>
                {rep.alerts.length > 0 && (
                  <ul className="mt-2 list-disc pl-5 text-red-600 space-y-1">
                    {rep.alerts.map((a, idx) => (
                      <li key={idx}>{a}</li>
                    ))}
                  </ul>
                )}
                {rep.recommendations.length > 0 && (
                  <ul className="mt-2 list-disc pl-5 text-[#6B7280] dark:text-gray-300 space-y-1">
                    {rep.recommendations.map((r, idx) => (
                      <li key={idx}>{r}</li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        )}

        {data && (
          <div className="mt-4 border-t border-[#E5E7EB] dark:border-gray-800 pt-4">
            <p className="text-xs font-semibold text-[#111827] dark:text-white">
              Recent IndexNow Submissions ({data.indexNowHistory.length})
            </p>
            {data.indexNowHistory.length === 0 ? (
              <p className="mt-1 text-xs text-[#6B7280]">
                No IndexNow submissions recorded in this server instance yet. Publishing/updating an article or clicking &quot;Ping Bing IndexNow&quot; logs submissions here.
              </p>
            ) : (
              <div className="mt-2 space-y-1.5 text-xs">
                {data.indexNowHistory.slice(0, 8).map((entry, idx) => (
                  <div key={idx} className="flex flex-wrap items-center justify-between gap-2 rounded border border-[#E5E7EB] dark:border-gray-800 px-3 py-1.5">
                    <span className="font-mono text-[11px]">
                      {entry.ok ? 'OK' : 'ERR'} (HTTP {entry.statusCode ?? '—'}) · {entry.submittedCount} URL(s)
                    </span>
                    <span className="font-mono text-[11px] text-[#6B7280]">{entry.timestamp}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
