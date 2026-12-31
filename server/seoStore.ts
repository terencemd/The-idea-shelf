import fs from 'fs';
import path from 'path';
import type { Article, ProductSeoOverride, SeoSiteConfig } from '../src/lib/types.ts';

interface FirebaseClientConfig {
  projectId: string;
  firestoreDatabaseId: string;
}

type FirestoreValue =
  | { stringValue: string }
  | { integerValue: string }
  | { doubleValue: number }
  | { booleanValue: boolean }
  | { nullValue: null }
  | { timestampValue: string }
  | { arrayValue: { values?: FirestoreValue[] } }
  | { mapValue: { fields?: Record<string, FirestoreValue> } };

let cachedFbConfig: FirebaseClientConfig | null = null;
let cachedSeoConfig: { value: SeoSiteConfig | null; expiresAt: number } = { value: null, expiresAt: 0 };
let cachedArticles: { value: Article[]; expiresAt: number } = { value: [], expiresAt: 0 };

const CACHE_TTL_MS = 60_000;

function getFirestoreBaseUrl(): string | null {
  try {
    if (!cachedFbConfig) {
      const cfgPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
      if (!fs.existsSync(cfgPath)) return null;
      cachedFbConfig = JSON.parse(fs.readFileSync(cfgPath, 'utf8')) as FirebaseClientConfig;
    }
    return `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(cachedFbConfig.projectId)}/databases/${encodeURIComponent(cachedFbConfig.firestoreDatabaseId)}/documents`;
  } catch {
    return null;
  }
}

function decodeValue(val: FirestoreValue | undefined): unknown {
  if (!val || typeof val !== 'object') return undefined;
  if ('stringValue' in val) return val.stringValue;
  if ('integerValue' in val) return Number(val.integerValue);
  if ('doubleValue' in val) return val.doubleValue;
  if ('booleanValue' in val) return val.booleanValue;
  if ('nullValue' in val) return null;
  if ('timestampValue' in val) return val.timestampValue;
  if ('arrayValue' in val) return (val.arrayValue.values || []).map(decodeValue);
  if ('mapValue' in val) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val.mapValue.fields || {})) {
      out[k] = decodeValue(v);
    }
    return out;
  }
  return undefined;
}

function decodeDoc(doc: { name?: string; fields?: Record<string, FirestoreValue> }): Record<string, unknown> {
  const id = doc.name ? doc.name.split('/').pop() || '' : '';
  const out: Record<string, unknown> = { id };
  for (const [k, v] of Object.entries(doc.fields || {})) {
    out[k] = decodeValue(v);
  }
  return out;
}

export function invalidateSeoCache(): void {
  cachedSeoConfig = { value: null, expiresAt: 0 };
  cachedArticles = { value: [], expiresAt: 0 };
}

/**
 * Reads public `siteConfig/seo` from Firestore with a short in-memory cache.
 * Fails gracefully to null so SSR/sitemap never blocks on network hiccups.
 */
export async function getDynamicSeoConfig(): Promise<SeoSiteConfig | null> {
  if (Date.now() < cachedSeoConfig.expiresAt) {
    return cachedSeoConfig.value;
  }
  const base = getFirestoreBaseUrl();
  if (!base) return null;

  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 2500);
    const res = await fetch(`${base}/siteConfig/seo`, { signal: ctrl.signal });
    clearTimeout(timer);
    if (!res.ok) {
      cachedSeoConfig = { value: null, expiresAt: Date.now() + CACHE_TTL_MS };
      return null;
    }
    const raw = decodeDoc((await res.json()) as { name?: string; fields?: Record<string, FirestoreValue> });
    const config: SeoSiteConfig = {
      googleVerificationToken: typeof raw.googleVerificationToken === 'string' ? raw.googleVerificationToken.trim() : '',
      bingVerificationToken: typeof raw.bingVerificationToken === 'string' ? raw.bingVerificationToken.trim() : '',
      productOverrides: (raw.productOverrides && typeof raw.productOverrides === 'object'
        ? raw.productOverrides
        : {}) as Record<string, ProductSeoOverride>,
      updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : '',
      updatedBy: typeof raw.updatedBy === 'string' ? raw.updatedBy : undefined,
    };
    cachedSeoConfig = { value: config, expiresAt: Date.now() + CACHE_TTL_MS };
    return config;
  } catch {
    cachedSeoConfig = { value: null, expiresAt: Date.now() + 15_000 };
    return null;
  }
}

/**
 * Reads published articles (`status == 'published'`) from Firestore for SSR,
 * public `/resources` API, and dynamic `sitemap.xml`. Drafts are never returned.
 */
export async function getPublishedArticles(): Promise<Article[]> {
  if (Date.now() < cachedArticles.expiresAt) {
    return cachedArticles.value;
  }
  const base = getFirestoreBaseUrl();
  if (!base) return [];

  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 2500);
    const res = await fetch(`${base}:runQuery`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: ctrl.signal,
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: 'articles' }],
          where: {
            fieldFilter: {
              field: { fieldPath: 'status' },
              op: 'EQUAL',
              value: { stringValue: 'published' },
            },
          },
          limit: 100,
        },
      }),
    });
    clearTimeout(timer);
    if (!res.ok) {
      cachedArticles = { value: [], expiresAt: Date.now() + CACHE_TTL_MS };
      return [];
    }
    const rows = (await res.json()) as Array<{ document?: { name?: string; fields?: Record<string, FirestoreValue> } }>;
    const articles: Article[] = [];
    for (const row of rows) {
      if (!row.document) continue;
      const d = decodeDoc(row.document);
      if (d.status !== 'published' || typeof d.slug !== 'string' || !d.slug.trim()) continue;
      articles.push({
        id: String(d.id || d.slug),
        slug: String(d.slug),
        title: String(d.title || 'Untitled Article'),
        excerpt: String(d.excerpt || ''),
        content: String(d.content || ''),
        featuredImage: typeof d.featuredImage === 'string' ? d.featuredImage : undefined,
        seoTitle: typeof d.seoTitle === 'string' ? d.seoTitle : undefined,
        metaDescription: typeof d.metaDescription === 'string' ? d.metaDescription : undefined,
        author: String(d.author || 'The Idea Shelf PH Editorial'),
        publishedAt: typeof d.publishedAt === 'string' ? d.publishedAt : undefined,
        updatedAt: String(d.updatedAt || d.publishedAt || '2026-12-31'),
        relatedProductIds: Array.isArray(d.relatedProductIds) ? d.relatedProductIds.map(String) : [],
        status: 'published',
        category: String(d.category || 'Guides'),
        readingTimeMinutes: typeof d.readingTimeMinutes === 'number' ? d.readingTimeMinutes : 5,
      });
    }
    articles.sort((a, b) => (b.publishedAt || b.updatedAt).localeCompare(a.publishedAt || a.updatedAt));
    cachedArticles = { value: articles, expiresAt: Date.now() + CACHE_TTL_MS };
    return articles;
  } catch {
    cachedArticles = { value: [], expiresAt: Date.now() + 15_000 };
    return [];
  }
}
