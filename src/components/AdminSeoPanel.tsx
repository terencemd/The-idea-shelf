import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  FileText,
  Globe,
  RefreshCw,
  Save,
  Send,
  Trash2,
} from 'lucide-react';
import {
  auth,
  collection,
  db,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  setDoc,
  type User,
} from '../lib/firebase';
import { INITIAL_PRODUCTS } from '../data/products';
import type { Article, ProductSeoOverride, SeoSiteConfig } from '../lib/types';
import { AdminSeoTelemetrySection } from './AdminSeoTelemetrySection';

interface AdminSeoAuditResponse {
  checkedAt: string;
  canonicalBaseUrl: string;
  sitemapUrl: string;
  robotsUrl: string;
  indexNowKeyLocation: string;
  sitemapUrlCount: number;
  indexableProductsCount: number;
  excludedProductsCount: number;
  publishedArticlesCount: number;
  googleVerificationConfigured: boolean;
  bingVerificationConfigured: boolean;
  googleVerificationSource: 'env' | 'firestore' | 'none';
  bingVerificationSource: 'env' | 'firestore' | 'none';
  issues: Array<{ severity: 'error' | 'warning'; code: string; target: string; message: string }>;
}

interface AdminSeoPanelProps {
  user: User | null;
}

const EMPTY_ARTICLE: Article = {
  id: '',
  slug: '',
  title: '',
  excerpt: '',
  content: '',
  featuredImage: '/og-default.png',
  seoTitle: '',
  metaDescription: '',
  author: 'The Idea Shelf PH Editorial',
  updatedAt: '',
  relatedProductIds: [],
  status: 'draft',
  category: 'Guides',
  readingTimeMinutes: 5,
};

export function AdminSeoPanel({ user }: AdminSeoPanelProps) {
  const [audit, setAudit] = useState<AdminSeoAuditResponse | null>(null);
  const [auditLoading, setAuditLoading] = useState(false);
  const [auditError, setAuditError] = useState<string | null>(null);

  const [seoConfig, setSeoConfig] = useState<SeoSiteConfig>({
    googleVerificationToken: '',
    bingVerificationToken: '',
    productOverrides: {},
    updatedAt: '',
  });
  const [selectedProductId, setSelectedProductId] = useState<string>(INITIAL_PRODUCTS[0].id);
  const [savingSeo, setSavingSeo] = useState(false);
  const [seoMsg, setSeoMsg] = useState<string | null>(null);
  const [indexNowMsg, setIndexNowMsg] = useState<string | null>(null);
  const [pingingIndexNow, setPingingIndexNow] = useState(false);

  // Articles CMS state (loaded exclusively via admin-authenticated endpoint so drafts never ship in public JS bundles)
  const [articles, setArticles] = useState<Article[]>([]);
  const [selectedArticleId, setSelectedArticleId] = useState<string>('');
  const [editingArticle, setEditingArticle] = useState<Article>(EMPTY_ARTICLE);
  const [savingArticle, setSavingArticle] = useState(false);
  const [articleMsg, setArticleMsg] = useState<string | null>(null);

  const getToken = async () => {
    const current = auth.currentUser;
    if (!current) return null;
    return current.getIdToken();
  };

  const loadAudit = useCallback(async () => {
    setAuditLoading(true);
    setAuditError(null);
    try {
      const token = await getToken();
      if (!token) throw new Error('Sign in with your admin account to run the SEO audit.');
      const res = await fetch('/api/admin/seo/audit', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Audit failed');
      setAudit(data as AdminSeoAuditResponse);
    } catch (err) {
      setAuditError(err instanceof Error ? err.message : 'Could not load SEO audit.');
    } finally {
      setAuditLoading(false);
    }
  }, []);

  const loadSeoAndArticles = useCallback(async () => {
    try {
      const seoSnap = await getDoc(doc(db, 'siteConfig', 'seo'));
      if (seoSnap.exists()) {
        const d = seoSnap.data() as Partial<SeoSiteConfig>;
        setSeoConfig({
          googleVerificationToken: d.googleVerificationToken || '',
          bingVerificationToken: d.bingVerificationToken || '',
          productOverrides: d.productOverrides || {},
          updatedAt: d.updatedAt || '',
          updatedBy: d.updatedBy,
        });
      }
    } catch {
      // keep defaults if not yet created
    }

    try {
      const storedMap = new Map<string, Article>();
      const token = await getToken();
      if (token) {
        const seedRes = await fetch('/api/admin/seo/articles', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (seedRes.ok) {
          const seedData = (await seedRes.json()) as { articles?: Article[] };
          for (const s of seedData.articles || []) {
            storedMap.set(s.id, s);
          }
        }
      }
      const artSnap = await getDocs(collection(db, 'articles'));
      artSnap.forEach((docSnap) => {
        const data = docSnap.data() as Partial<Article>;
        if (data.title && data.slug) {
          storedMap.set(docSnap.id, {
            id: docSnap.id,
            slug: data.slug,
            title: data.title,
            excerpt: data.excerpt || '',
            content: data.content || '',
            featuredImage: data.featuredImage || '',
            seoTitle: data.seoTitle || '',
            metaDescription: data.metaDescription || '',
            author: data.author || 'The Idea Shelf PH Editorial',
            publishedAt: data.publishedAt,
            updatedAt: data.updatedAt || new Date().toISOString().slice(0, 10),
            relatedProductIds: Array.isArray(data.relatedProductIds) ? data.relatedProductIds : [],
            status: data.status === 'published' ? 'published' : 'draft',
            category: data.category || 'Guides',
            readingTimeMinutes: typeof data.readingTimeMinutes === 'number' ? data.readingTimeMinutes : 5,
          });
        }
      });
      const merged = Array.from(storedMap.values());
      setArticles(merged);
      if (merged.length > 0) {
        setSelectedArticleId(merged[0].id);
        setEditingArticle(merged[0]);
      }
    } catch {
      // ignore if unauthorized
    }
  }, []);

  useEffect(() => {
    loadAudit();
    loadSeoAndArticles();
  }, [loadAudit, loadSeoAndArticles]);

  const pingIndexNow = async (urls: string[]) => {
    setPingingIndexNow(true);
    setIndexNowMsg(null);
    try {
      const token = await getToken();
      if (!token) throw new Error('Admin auth required.');
      const res = await fetch('/api/admin/seo/indexnow', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ urls }),
      });
      const data = await res.json();
      if (data.ok) {
        setIndexNowMsg(`IndexNow notified (${data.submittedCount} URL${data.submittedCount === 1 ? '' : 's'}, HTTP ${data.statusCode}).`);
      } else {
        setIndexNowMsg(data.error || 'IndexNow notification skipped.');
      }
    } catch (err) {
      setIndexNowMsg(err instanceof Error ? err.message : 'IndexNow request failed.');
    } finally {
      setPingingIndexNow(false);
    }
  };

  const currentOverride: ProductSeoOverride = seoConfig.productOverrides[selectedProductId] || {};
  const selectedProduct = INITIAL_PRODUCTS.find((p) => p.id === selectedProductId) || INITIAL_PRODUCTS[0];

  const updateCurrentProductOverride = (patch: Partial<ProductSeoOverride>) => {
    setSeoConfig((prev) => ({
      ...prev,
      productOverrides: {
        ...prev.productOverrides,
        [selectedProductId]: {
          ...(prev.productOverrides[selectedProductId] || {}),
          ...patch,
        },
      },
    }));
  };

  const handleSaveSeoConfig = async () => {
    setSavingSeo(true);
    setSeoMsg(null);
    try {
      const payload: SeoSiteConfig = {
        googleVerificationToken: (seoConfig.googleVerificationToken || '').trim(),
        bingVerificationToken: (seoConfig.bingVerificationToken || '').trim(),
        productOverrides: seoConfig.productOverrides,
        updatedAt: new Date().toISOString(),
        updatedBy: user?.email || '',
      };
      await setDoc(doc(db, 'siteConfig', 'seo'), payload);
      setSeoConfig(payload);
      setSeoMsg('SEO settings saved to Firestore.');
      await loadAudit();
      if (!currentOverride.noindex) {
        const slug = currentOverride.customSlug?.trim() || selectedProduct.slug;
        await pingIndexNow([`/products/${slug}`]);
      }
    } catch (err) {
      setSeoMsg(err instanceof Error ? err.message : 'Could not save SEO settings.');
    } finally {
      setSavingSeo(false);
    }
  };

  const handleSaveArticle = async () => {
    setSavingArticle(true);
    setArticleMsg(null);
    try {
      const cleanSlug = editingArticle.slug
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, '-')
        .replace(/^-+|-+$/g, '');
      if (!cleanSlug || !editingArticle.title.trim()) {
        setArticleMsg('Article title and URL slug are required.');
        setSavingArticle(false);
        return;
      }
      const today = new Date().toISOString().slice(0, 10);
      const next: Article = {
        ...editingArticle,
        id: editingArticle.id || cleanSlug,
        slug: cleanSlug,
        updatedAt: today,
        publishedAt:
          editingArticle.status === 'published'
            ? editingArticle.publishedAt || today
            : editingArticle.publishedAt,
      };
      await setDoc(doc(db, 'articles', next.id), next);
      setArticles((prev) => {
        const exists = prev.some((a) => a.id === next.id);
        return exists ? prev.map((a) => (a.id === next.id ? next : a)) : [next, ...prev];
      });
      setEditingArticle(next);
      setSelectedArticleId(next.id);
      setArticleMsg(
        next.status === 'published'
          ? `Published "/resources/${next.slug}" and updated sitemap.`
          : `Saved draft "${next.title}" (not public).`,
      );
      await loadAudit();
      if (next.status === 'published') {
        await pingIndexNow([`/resources/${next.slug}`, '/resources']);
      }
    } catch (err) {
      setArticleMsg(err instanceof Error ? err.message : 'Could not save article.');
    } finally {
      setSavingArticle(false);
    }
  };

  const handleDeleteArticle = async () => {
    if (!editingArticle.id) return;
    setSavingArticle(true);
    setArticleMsg(null);
    try {
      const wasPublished = editingArticle.status === 'published';
      const deletedSlug = editingArticle.slug;
      await deleteDoc(doc(db, 'articles', editingArticle.id));
      const remaining = articles.filter((a) => a.id !== editingArticle.id);
      setArticles(remaining);
      if (remaining.length > 0) {
        setSelectedArticleId(remaining[0].id);
        setEditingArticle(remaining[0]);
      }
      setArticleMsg(`Removed "${editingArticle.title}".`);
      await loadAudit();
      if (wasPublished && deletedSlug) {
        await pingIndexNow([`/resources/${deletedSlug}`, '/resources']);
      }
    } catch (err) {
      setArticleMsg(err instanceof Error ? err.message : 'Could not delete article.');
    } finally {
      setSavingArticle(false);
    }
  };

  const handleNewArticle = () => {
    const id = `article-${Date.now()}`;
    const blank: Article = {
      id,
      slug: `new-guide-${Date.now().toString().slice(-4)}`,
      title: 'New Resource Guide',
      excerpt: '',
      content: '## Overview\n\nWrite your practical guide here.',
      featuredImage: '/og-default.png',
      seoTitle: '',
      metaDescription: '',
      author: 'The Idea Shelf PH Editorial',
      updatedAt: new Date().toISOString().slice(0, 10),
      relatedProductIds: [],
      status: 'draft',
      category: 'Guides',
      readingTimeMinutes: 5,
    };
    setEditingArticle(blank);
    setSelectedArticleId(id);
    setArticleMsg(null);
  };

  return (
    <div className="space-y-8">
      <AdminSeoTelemetrySection />

      {/* Section 1: Live Technical SEO Audit & Sitemap/IndexNow Status */}
      <div className="rounded-xl border border-[#E5E7EB] dark:border-gray-800 bg-white dark:bg-[#18181B] p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[#111827] dark:text-white flex items-center gap-2">
              <Globe className="h-4 w-4 text-accent-ink" />
              Technical SEO Audit, Sitemap &amp; Bing IndexNow
            </h2>
            <p className="mt-1 text-xs text-[#6B7280]">
              Live computed diagnostics from your real catalog and Firestore configuration (no fabricated traffic or ranking numbers).
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={loadAudit}
              disabled={auditLoading}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E7EB] dark:border-gray-700 px-3 py-1.5 text-xs font-medium hover:border-accent-ink"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${auditLoading ? 'animate-spin' : ''}`} />
              Re-run Audit
            </button>
            <button
              type="button"
              disabled={pingingIndexNow}
              onClick={() => pingIndexNow(['/', '/store', '/tools', '/resources', '/about'])}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#111827] dark:bg-accent-fill px-3 py-1.5 text-xs font-semibold text-white"
            >
              <Send className="h-3.5 w-3.5" />
              {pingingIndexNow ? 'Notifying…' : 'Ping Bing IndexNow'}
            </button>
          </div>
        </div>

        {auditError && <p className="mt-3 text-xs text-red-600">{auditError}</p>}
        {indexNowMsg && <p className="mt-3 text-xs font-medium text-accent-ink">{indexNowMsg}</p>}

        {audit && (
          <>
            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-lg border border-[#E5E7EB] dark:border-gray-800 p-3.5">
                <p className="text-[11px] text-[#6B7280]">Sitemap URLs</p>
                <p className="mt-1 font-mono text-xl font-semibold text-[#111827] dark:text-white">
                  {audit.sitemapUrlCount}
                </p>
                <a
                  href={audit.sitemapUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1 inline-flex items-center gap-1 text-[11px] text-accent-ink hover:underline"
                >
                  Open sitemap.xml <ExternalLink className="h-3 w-3" />
                </a>
              </div>
              <div className="rounded-lg border border-[#E5E7EB] dark:border-gray-800 p-3.5">
                <p className="text-[11px] text-[#6B7280]">Indexable Products</p>
                <p className="mt-1 font-mono text-xl font-semibold text-[#111827] dark:text-white">
                  {audit.indexableProductsCount}
                </p>
                <p className="mt-1 text-[11px] text-[#6B7280]">
                  {audit.excludedProductsCount} excluded · {audit.publishedArticlesCount} published articles
                </p>
              </div>
              <div className="rounded-lg border border-[#E5E7EB] dark:border-gray-800 p-3.5">
                <p className="text-[11px] text-[#6B7280]">Google &amp; Bing Verification</p>
                <p className="mt-1 text-xs font-medium text-[#111827] dark:text-white">
                  Google: {audit.googleVerificationConfigured ? `Configured (${audit.googleVerificationSource})` : 'DNS / Not set'}
                </p>
                <p className="mt-0.5 text-xs font-medium text-[#111827] dark:text-white">
                  Bing: {audit.bingVerificationConfigured ? `Configured (${audit.bingVerificationSource})` : 'Not set'}
                </p>
              </div>
              <div className="rounded-lg border border-[#E5E7EB] dark:border-gray-800 p-3.5">
                <p className="text-[11px] text-[#6B7280]">Audit Diagnostics</p>
                <p className="mt-1 font-mono text-xl font-semibold text-[#111827] dark:text-white">
                  {audit.issues.length}
                </p>
                <p className="mt-1 text-[11px] text-[#6B7280]">
                  {audit.issues.filter((i) => i.severity === 'error').length} errors ·{' '}
                  {audit.issues.filter((i) => i.severity === 'warning').length} warnings
                </p>
              </div>
            </div>

            {audit.issues.length === 0 ? (
              <div className="mt-4 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800 dark:border-emerald-900/40 dark:bg-emerald-950/30 dark:text-emerald-300">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                Zero broken internal links, duplicate titles, or missing metadata detected across products and tools.
              </div>
            ) : (
              <div className="mt-4 max-h-56 space-y-2 overflow-y-auto rounded-lg border border-[#E5E7EB] dark:border-gray-800 p-3">
                {audit.issues.map((issue, idx) => (
                  <div key={idx} className="flex items-start gap-2 text-xs">
                    <AlertTriangle
                      className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                        issue.severity === 'error' ? 'text-red-500' : 'text-amber-500'
                      }`}
                    />
                    <div>
                      <span className="font-mono font-semibold">{issue.target}</span>{' '}
                      <span className="text-[#6B7280]">[{issue.code}]</span> — {issue.message}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>

      {/* Section 2: Verification Tokens & Per-Product SEO Overrides */}
      <div className="rounded-xl border border-[#E5E7EB] dark:border-gray-800 bg-white dark:bg-[#18181B] p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-[#111827] dark:text-white">
              Search Engine Verification &amp; Product SEO Overrides
            </h2>
            <p className="mt-0.5 text-xs text-[#6B7280]">
              Leave verification tokens blank unless you have real tokens from Google Search Console or Bing Webmaster Tools (env vars take priority if set).
            </p>
          </div>
          <button
            type="button"
            onClick={handleSaveSeoConfig}
            disabled={savingSeo}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#111827] dark:bg-accent-fill px-4 py-2 text-xs font-semibold text-white"
          >
            <Save className="h-3.5 w-3.5" />
            {savingSeo ? 'Saving…' : 'Save SEO Settings'}
          </button>
        </div>

        {seoMsg && <p className="text-xs font-medium text-accent-ink">{seoMsg}</p>}

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="text-xs font-medium text-[#6B7280]">
              Google Site Verification Token (optional meta tag)
            </label>
            <input
              type="text"
              value={seoConfig.googleVerificationToken || ''}
              onChange={(e) => setSeoConfig((prev) => ({ ...prev, googleVerificationToken: e.target.value }))}
              placeholder="Leave blank if using DNS TXT verification"
              className="mt-1 w-full rounded-lg border border-[#D4D4D8] dark:border-gray-700 bg-white dark:bg-[#09090B] px-3 py-2 text-sm font-mono"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-[#6B7280]">
              Bing Webmaster Tools Token (msvalidate.01, optional)
            </label>
            <input
              type="text"
              value={seoConfig.bingVerificationToken || ''}
              onChange={(e) => setSeoConfig((prev) => ({ ...prev, bingVerificationToken: e.target.value }))}
              placeholder="Leave blank if imported via Google Search Console"
              className="mt-1 w-full rounded-lg border border-[#D4D4D8] dark:border-gray-700 bg-white dark:bg-[#09090B] px-3 py-2 text-sm font-mono"
            />
          </div>
        </div>

        <div className="border-t border-[#E5E7EB] dark:border-gray-800 pt-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="text-xs font-semibold text-[#111827] dark:text-white">
              Edit Product SEO Metadata
            </label>
            <select
              value={selectedProductId}
              onChange={(e) => setSelectedProductId(e.target.value)}
              className="rounded-lg border border-[#D4D4D8] dark:border-gray-700 bg-white dark:bg-[#09090B] px-3 py-1.5 text-xs font-medium"
            >
              {INITIAL_PRODUCTS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} (/products/{p.slug})
                </option>
              ))}
            </select>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-medium text-[#6B7280]">SEO Title Override</label>
              <input
                type="text"
                maxLength={100}
                value={currentOverride.seoTitle || ''}
                onChange={(e) => updateCurrentProductOverride({ seoTitle: e.target.value })}
                placeholder={`${selectedProduct.name} (PHP ${selectedProduct.pricePhp.toLocaleString()}) | The Idea Shelf PH`}
                className="mt-1 w-full rounded-lg border border-[#D4D4D8] dark:border-gray-700 bg-white dark:bg-[#09090B] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-[#6B7280]">Custom URL Slug (optional)</label>
              <input
                type="text"
                maxLength={100}
                value={currentOverride.customSlug || ''}
                onChange={(e) => updateCurrentProductOverride({ customSlug: e.target.value })}
                placeholder={selectedProduct.slug}
                className="mt-1 w-full rounded-lg border border-[#D4D4D8] dark:border-gray-700 bg-white dark:bg-[#09090B] px-3 py-2 text-sm font-mono"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-[#6B7280]">Meta Description Override</label>
            <textarea
              rows={2}
              maxLength={200}
              value={currentOverride.metaDescription || ''}
              onChange={(e) => updateCurrentProductOverride({ metaDescription: e.target.value })}
              placeholder={selectedProduct.tagline}
              className="mt-1 w-full rounded-lg border border-[#D4D4D8] dark:border-gray-700 bg-white dark:bg-[#09090B] px-3 py-2 text-sm"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-medium text-[#6B7280]">Social Sharing OG Image URL</label>
              <input
                type="text"
                maxLength={300}
                value={currentOverride.ogImage || ''}
                onChange={(e) => updateCurrentProductOverride({ ogImage: e.target.value })}
                placeholder={selectedProduct.image || '/og-default.png'}
                className="mt-1 w-full rounded-lg border border-[#D4D4D8] dark:border-gray-700 bg-white dark:bg-[#09090B] px-3 py-2 text-sm font-mono"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-[#6B7280]">Canonical URL Override (optional)</label>
              <input
                type="url"
                maxLength={300}
                value={currentOverride.canonicalOverride || ''}
                onChange={(e) => updateCurrentProductOverride({ canonicalOverride: e.target.value })}
                placeholder={`https://theideashelfph.com/products/${selectedProduct.slug}`}
                className="mt-1 w-full rounded-lg border border-[#D4D4D8] dark:border-gray-700 bg-white dark:bg-[#09090B] px-3 py-2 text-sm font-mono"
              />
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-medium text-[#111827] dark:text-white">
            <input
              type="checkbox"
              checked={Boolean(currentOverride.noindex)}
              onChange={(e) => updateCurrentProductOverride({ noindex: e.target.checked })}
              className="accent-accent-ink"
            />
            Hide from search engines (`noindex, nofollow` + exclude from sitemap.xml)
          </label>
        </div>
      </div>

      {/* Section 3: Resources / Articles CMS (5 Draft Articles Ready for Review) */}
      <div className="rounded-xl border border-[#E5E7EB] dark:border-gray-800 bg-white dark:bg-[#18181B] p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[#111827] dark:text-white flex items-center gap-2">
              <FileText className="h-4 w-4 text-accent-ink" />
              Resource Center / Articles CMS ({articles.length} total · {articles.filter((a) => a.status === 'draft').length} drafts)
            </h2>
            <p className="mt-0.5 text-xs text-[#6B7280]">
              Review, edit, or publish articles. Drafts remain hidden from visitors and sitemap.xml until you switch Status to Published.
            </p>
          </div>
          <button
            type="button"
            onClick={handleNewArticle}
            className="rounded-lg border border-[#E5E7EB] dark:border-gray-700 px-3 py-1.5 text-xs font-semibold hover:border-accent-ink"
          >
            + New Draft Article
          </button>
        </div>

        <div className="grid gap-5 lg:grid-cols-12">
          <div className="space-y-2 lg:col-span-4">
            {articles.map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => {
                  setSelectedArticleId(a.id);
                  setEditingArticle(a);
                  setArticleMsg(null);
                }}
                className={`w-full rounded-lg border p-3 text-left transition-colors ${
                  selectedArticleId === a.id
                    ? 'border-accent-ink bg-[#FAF9F6] dark:bg-[#27272A]'
                    : 'border-[#E5E7EB] dark:border-gray-800 hover:border-line-hover'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] uppercase text-[#6B7280]">{a.category}</span>
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                      a.status === 'published'
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                        : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                    }`}
                  >
                    {a.status}
                  </span>
                </div>
                <p className="mt-1 text-xs font-semibold text-[#111827] dark:text-white line-clamp-2">
                  {a.title}
                </p>
              </button>
            ))}
          </div>

          <div className="space-y-3 lg:col-span-8">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="text-xs font-medium text-[#6B7280]">Article Title</label>
                <input
                  type="text"
                  value={editingArticle.title}
                  onChange={(e) => setEditingArticle((p) => ({ ...p, title: e.target.value }))}
                  className="mt-1 w-full rounded-lg border border-[#D4D4D8] dark:border-gray-700 bg-white dark:bg-[#09090B] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-[#6B7280]">URL Slug (/resources/...)</label>
                <input
                  type="text"
                  value={editingArticle.slug}
                  onChange={(e) => setEditingArticle((p) => ({ ...p, slug: e.target.value }))}
                  className="mt-1 w-full rounded-lg border border-[#D4D4D8] dark:border-gray-700 bg-white dark:bg-[#09090B] px-3 py-2 text-sm font-mono"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="text-xs font-medium text-[#6B7280]">Status</label>
                <select
                  value={editingArticle.status}
                  onChange={(e) =>
                    setEditingArticle((p) => ({
                      ...p,
                      status: e.target.value === 'published' ? 'published' : 'draft',
                    }))
                  }
                  className="mt-1 w-full rounded-lg border border-[#D4D4D8] dark:border-gray-700 bg-white dark:bg-[#09090B] px-3 py-2 text-sm"
                >
                  <option value="draft">Draft (Unpublished)</option>
                  <option value="published">Published (Live + Sitemap)</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-[#6B7280]">Category</label>
                <input
                  type="text"
                  value={editingArticle.category}
                  onChange={(e) => setEditingArticle((p) => ({ ...p, category: e.target.value }))}
                  className="mt-1 w-full rounded-lg border border-[#D4D4D8] dark:border-gray-700 bg-white dark:bg-[#09090B] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-[#6B7280]">Author</label>
                <input
                  type="text"
                  value={editingArticle.author}
                  onChange={(e) => setEditingArticle((p) => ({ ...p, author: e.target.value }))}
                  className="mt-1 w-full rounded-lg border border-[#D4D4D8] dark:border-gray-700 bg-white dark:bg-[#09090B] px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="text-xs font-medium text-[#6B7280]">SEO Title</label>
                <input
                  type="text"
                  value={editingArticle.seoTitle || ''}
                  onChange={(e) => setEditingArticle((p) => ({ ...p, seoTitle: e.target.value }))}
                  className="mt-1 w-full rounded-lg border border-[#D4D4D8] dark:border-gray-700 bg-white dark:bg-[#09090B] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-[#6B7280]">Featured Image Path</label>
                <input
                  type="text"
                  value={editingArticle.featuredImage || ''}
                  onChange={(e) => setEditingArticle((p) => ({ ...p, featuredImage: e.target.value }))}
                  className="mt-1 w-full rounded-lg border border-[#D4D4D8] dark:border-gray-700 bg-white dark:bg-[#09090B] px-3 py-2 text-sm font-mono"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-medium text-[#6B7280]">Meta Description</label>
              <textarea
                rows={2}
                value={editingArticle.metaDescription || ''}
                onChange={(e) => setEditingArticle((p) => ({ ...p, metaDescription: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-[#D4D4D8] dark:border-gray-700 bg-white dark:bg-[#09090B] px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-[#6B7280]">Article Content (Markdown headings, lists, links)</label>
              <textarea
                rows={10}
                value={editingArticle.content}
                onChange={(e) => setEditingArticle((p) => ({ ...p, content: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-[#D4D4D8] dark:border-gray-700 bg-white dark:bg-[#09090B] px-3 py-2 text-xs font-mono leading-relaxed"
              />
            </div>

            {articleMsg && <p className="text-xs font-medium text-accent-ink">{articleMsg}</p>}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={handleDeleteArticle}
                disabled={savingArticle}
                className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50 dark:border-red-900/40 dark:hover:bg-red-950/30"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </button>
              <button
                type="button"
                onClick={handleSaveArticle}
                disabled={savingArticle}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#111827] dark:bg-accent-fill px-4 py-2 text-xs font-semibold text-white"
              >
                <Save className="h-3.5 w-3.5" />
                {savingArticle ? 'Saving…' : editingArticle.status === 'published' ? 'Save & Publish' : 'Save Draft'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
