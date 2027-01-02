import fs from 'fs';
import path from 'path';
import { ALL_TOOLS, TOOL_CATEGORIES } from '../src/data/tools.ts';
import { INITIAL_PRODUCTS } from '../src/data/products.ts';
import { POLICIES } from '../src/data/content.ts';
import { getSeoGuide, type SeoFaqItem } from '../src/data/seoGuides.ts';
import {
  getCategorySeoContent,
  getToolRichContent,
  getToolsForCategory,
  type ToolRichContent,
} from '../src/data/toolContent/index.ts';
import {
  ID_PICTURE_HUB_SEO,
  ID_PICTURE_SPECS,
  getIdPictureSpec,
} from '../src/data/idPictureSpecs.ts';
import { QBANK_SUBJECTS, QBANK_TOTAL_QUESTIONS } from '../src/data/qbankIndex.ts';
import {
  HEALTH_ARTICLES,
  HEALTH_DISCLAIMER,
  HEALTH_EVIDENCE_STANDARD,
  HEALTH_HUB_SEO,
  HEALTH_STANDARDS_SEO,
  HEALTH_TOOLS,
  getHealthArticle,
  getHealthTool,
} from '../src/data/health/healthCatalog.ts';
import type { Article, DigitalProduct, ProductSeoOverride, SeoSiteConfig } from '../src/lib/types.ts';

export interface SeoPageMeta {
  title: string;
  description: string;
  canonicalPath: string;
  canonicalUrl: string;
  ogType: 'website' | 'article' | 'product' | 'book';
  ogImage?: string;
  noindex?: boolean;
  isNotFound?: boolean;
  statusCode?: number;
  jsonLd: Record<string, unknown>;
  prerenderedHtml?: string;
}

export interface SeoResolveContext {
  seoConfig?: SeoSiteConfig | null;
  publishedArticles?: Article[];
}

export interface VerificationConfig {
  googleToken?: string;
  bingToken?: string;
}

const DEFAULT_FALLBACK_ORIGIN = 'https://theideashelfph.com';
const SITE_NAME = 'The Idea Shelf PH';
const DEFAULT_LASTMOD = '2026-12-31';

// Live interactive web apps / template previews that have dedicated, usable public product pages
const LIVE_INTERACTIVE_PRODUCT_IDS = new Set<string>([
  'shiftcraft',
  'rentfolio',
  'ph-salary-payroll-pro',
  'research-stats-pro',
  'med-board-qbank',
  'medledger',
  'radphrase-studio',
  'clinic-website-template',
  'airbnb-website-template',
  'dental-studio-template',
]);

export function isIndexableProduct(product: DigitalProduct, override?: ProductSeoOverride): boolean {
  if (override?.noindex) return false;
  return (
    product.status === 'published' ||
    product.hasAttachedFile ||
    Boolean(product.externalUrl) ||
    LIVE_INTERACTIVE_PRODUCT_IDS.has(product.id)
  );
}

const APP_ROUTE_META: Record<
  string,
  { title: string; description: string; productId?: string }
> = {
  '/shiftcraft': {
    title: 'ShiftCraft — Clinic & Team Duty Roster Scheduler | The Idea Shelf PH',
    description:
      'Build rotating clinical and team shift schedules, track leaves, check fairness metrics, and print clean duty rosters. Free web trial + one-time license.',
    productId: 'shiftcraft',
  },
  '/rentfolio': {
    title: 'Rentfolio — Philippine Rental Property & Submeter Manager | The Idea Shelf PH',
    description:
      'Manage tenants, leases, electricity and water submeter billing, and monthly rent ledgers for Philippine apartments and rental units. Free web trial available.',
    productId: 'rentfolio',
  },
  '/payroll-pro': {
    title: 'Philippine Salary & Payroll Pro — SSS, PhilHealth, Pag-IBIG & BIR | The Idea Shelf PH',
    description:
      'Multi-employee Philippine payroll calculator with editable statutory rate tables, 13th month pay tracking, batch payslips, and workbook exports.',
    productId: 'ph-salary-payroll-pro',
  },
  '/stats-pro': {
    title: 'Research Statistics Calculator Pro — ANOVA, t-Test, Chi-Square & APA Reports | The Idea Shelf PH',
    description:
      'Browser-based biostatistics and research calculator for Descriptive Stats, Welch t-test, One-Way ANOVA, Chi-Square, Mann-Whitney U, and APA summary tables.',
    productId: 'research-stats-pro',
  },
  '/med-board-qbank': {
    title: 'Philippine Medical Board Exam (PLE) Question Bank — 1,935 MCQs | The Idea Shelf PH',
    description:
      'Practice 1,935 original board-style Philippine Physician Licensure Exam (PLE) questions across all 12 PRC subjects with 180 free trial items and timed mock exams.',
    productId: 'med-board-qbank',
  },
  '/medledger': {
    title: 'MedLedger PH — Physician PF & BIR 2307 Tax Tracker | The Idea Shelf PH',
    description:
      'Track hospital and HMO professional fees, clinic expenses, Form 2307 creditable withholding taxes, and compare BIR 8% vs Graduated tax regimes for Philippine doctors.',
    productId: 'medledger',
  },
  '/templates': {
    title: 'Website Template Studio — Clinic, Dental & Airbnb Templates | The Idea Shelf PH',
    description:
      'Preview and customize responsive HTML website templates for Philippine clinics, dental studios, and staycation hosts before downloading a clean static package.',
  },
};

function stripTrailingSlash(url: string): string {
  return url.replace(/\/+$/, '');
}

export function normalizeBaseUrl(
  configuredAppUrl?: string,
  reqHost?: string,
  reqProto?: string,
): string {
  const configured = (configuredAppUrl || '').trim();
  if (configured && /^https?:\/\//i.test(configured)) {
    return stripTrailingSlash(configured);
  }
  const host = (reqHost || '').trim();
  if (host) {
    const isLocal = /^localhost(?::\d+)?$/i.test(host) || /^127\.0\.0\.1(?::\d+)?$/.test(host);
    const proto = reqProto === 'http' || isLocal ? 'http' : 'https';
    return stripTrailingSlash(`${proto}://${host}`);
  }
  return DEFAULT_FALLBACK_ORIGIN;
}

export function extractHostname(urlOrHost?: string): string {
  const raw = (urlOrHost || '').trim();
  if (!raw) return '';
  try {
    if (/^https?:\/\//i.test(raw)) {
      return new URL(raw).hostname.toLowerCase();
    }
    return new URL(`https://${raw}`).hostname.toLowerCase();
  } catch {
    return raw.split(':')[0].toLowerCase();
  }
}

/**
 * Returns true when the incoming request is hitting a duplicate *.run.app mirror
 * while a primary custom domain is configured as the canonical origin.
 */
export function shouldNoIndexHost(reqHost: string | undefined, canonicalBaseUrl: string): boolean {
  const host = extractHostname(reqHost);
  if (!host) return false;
  const canonicalHost = extractHostname(canonicalBaseUrl);
  if (!canonicalHost || host === canonicalHost) return false;
  return host.endsWith('.run.app') && !canonicalHost.endsWith('.run.app');
}

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeHtmlText(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function serializeJsonLd(data: Record<string, unknown>): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

function toAbsoluteUrl(baseUrl: string, maybeRelative?: string): string | undefined {
  if (!maybeRelative) return undefined;
  if (/^https?:\/\//i.test(maybeRelative)) return maybeRelative;
  return `${baseUrl}${maybeRelative.startsWith('/') ? '' : '/'}${maybeRelative}`;
}

export function sanitizeVerificationToken(raw?: string): string | null {
  const trimmed = (raw || '').trim();
  if (!trimmed) return null;
  if (/^(YOUR_|PLACEHOLDER|ACTUAL_TOKEN|EXAMPLE|REPLACE_)/i.test(trimmed)) return null;
  if (!/^[a-zA-Z0-9._-]{8,128}$/.test(trimmed)) return null;
  return trimmed;
}

function buildBreadcrumbList(
  baseUrl: string,
  items: Array<{ name: string; path: string }>,
): Record<string, unknown> {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: `${baseUrl}${item.path}`,
    })),
  };
}

function renderPrerenderShell(opts: {
  h1: string;
  subtitle?: string;
  bodyParagraphs?: string[];
  bullets?: string[];
  links?: Array<{ href: string; label: string }>;
  faqs?: SeoFaqItem[];
}): string {
  const navLinks = [
    { href: '/', label: 'Home' },
    { href: '/tools', label: 'Tools' },
    { href: '/store', label: 'Digital Store' },
    { href: '/studyshelf', label: 'StudyShelf' },
    { href: '/businessshelf', label: 'BusinessShelf' },
    { href: '/resources', label: 'Resources' },
    { href: '/about', label: 'About' },
    { href: '/pricing', label: 'Pricing' },
  ]
    .map((l) => `<a href="${escapeHtmlAttr(l.href)}">${escapeHtmlText(l.label)}</a>`)
    .join(' · ');

  const paragraphs = (opts.bodyParagraphs || [])
    .filter(Boolean)
    .map((p) => `<p>${escapeHtmlText(p)}</p>`)
    .join('\n');

  const bulletHtml =
    opts.bullets && opts.bullets.length > 0
      ? `<ul>${opts.bullets.map((b) => `<li>${escapeHtmlText(b)}</li>`).join('')}</ul>`
      : '';

  const linksHtml =
    opts.links && opts.links.length > 0
      ? `<nav aria-label="Related links"><ul>${opts.links
          .slice(0, 24)
          .map((l) => `<li><a href="${escapeHtmlAttr(l.href)}">${escapeHtmlText(l.label)}</a></li>`)
          .join('')}</ul></nav>`
      : '';

  const faqsHtml =
    opts.faqs && opts.faqs.length > 0
      ? `<section><h2>Frequently Asked Questions</h2>${opts.faqs
          .map((f) => `<h3>${escapeHtmlText(f.question)}</h3><p>${escapeHtmlText(f.answer)}</p>`)
          .join('')}</section>`
      : '';

  return `<div data-ssr-snapshot="true" style="max-width:960px;margin:0 auto;padding:32px 20px;font-family:Inter,system-ui,sans-serif;color:#111827"><header><nav aria-label="Primary">${navLinks}</nav></header><main><h1>${escapeHtmlText(
    opts.h1,
  )}</h1>${opts.subtitle ? `<p>${escapeHtmlText(opts.subtitle)}</p>` : ''}${paragraphs}${bulletHtml}${faqsHtml}${linksHtml}</main></div>`;
}

export function resolveSeoMetadata(
  rawPath: string,
  baseUrl: string,
  context: SeoResolveContext = {},
): SeoPageMeta {
  const cleanPath = (rawPath || '/').split('?')[0].replace(/\/+$/, '') || '/';
  const defaultOgImage = `${baseUrl}/og-default.png`;
  const overrides = context.seoConfig?.productOverrides || {};
  const publishedArticles = context.publishedArticles || [];

  // Non-indexable private/account routes
  if (cleanPath === '/admin' || cleanPath.startsWith('/admin/') || cleanPath === '/myshelf') {
    const isAdmin = cleanPath.startsWith('/admin');
    return {
      title: isAdmin ? `Admin Dashboard | ${SITE_NAME}` : `My Shelf | ${SITE_NAME}`,
      description: isAdmin
        ? 'Owner operations and administration dashboard for The Idea Shelf PH.'
        : 'Manage your saved tools, credits, licensed apps, and downloadable PDFs on The Idea Shelf PH.',
      canonicalPath: cleanPath,
      canonicalUrl: `${baseUrl}${cleanPath}`,
      ogType: 'website',
      ogImage: defaultOgImage,
      noindex: true,
      statusCode: 200,
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        name: isAdmin ? 'Admin Dashboard' : 'My Shelf',
        url: `${baseUrl}${cleanPath}`,
      },
    };
  }

  // Homepage
  if (cleanPath === '/') {
    const title = 'The Idea Shelf PH – Useful Philippine Tools, Calculators & Digital Products';
    const description =
      'Practical browser utilities, Philippine salary & BIR calculators, free plagiarism & AI writing checker, medical board PLE QBank, clinic apps, and PDF ebooks.';
    return {
      title,
      description,
      canonicalPath: '/',
      canonicalUrl: `${baseUrl}/`,
      ogType: 'website',
      ogImage: defaultOgImage,
      statusCode: 200,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'Organization',
            name: SITE_NAME,
            url: baseUrl,
            logo: defaultOgImage,
            description:
              'Online utility tools, Philippine calculators, AI-powered productivity services, and downloadable digital products for work, study, and everyday life.',
            areaServed: ['PH', 'Worldwide'],
          },
          {
            '@type': 'WebSite',
            name: SITE_NAME,
            url: baseUrl,
            potentialAction: {
              '@type': 'SearchAction',
              target: `${baseUrl}/tools?q={search_term_string}`,
              'query-input': 'required name=search_term_string',
            },
          },
          {
            '@type': 'WebApplication',
            name: SITE_NAME,
            url: baseUrl,
            applicationCategory: 'UtilitiesApplication',
            operatingSystem: 'All',
            offers: {
              '@type': 'Offer',
              price: '0',
              priceCurrency: 'PHP',
            },
          },
        ],
      },
      prerenderedHtml: renderPrerenderShell({
        h1: 'Practical tools and digital workbooks.',
        subtitle:
          'Browser utilities, Philippine tax and payroll calculators, PDF and image processors, and standalone digital publications.',
        bullets: [
          `${ALL_TOOLS.length} browser utilities including Philippine salary, 13th month pay, SSS, PhilHealth, Pag-IBIG, and BIR calculators`,
          'One-time-license web apps: MedLedger PH, MedBoard PLE QBank, ShiftCraft, Rentfolio, Payroll Pro, and Research Stats Pro',
          'Published PDF ebooks and responsive HTML templates with QR Ph (Philippines) and PayPal (International) checkout',
        ],
        links: [
          ...INITIAL_PRODUCTS.filter((p) => isIndexableProduct(p, overrides[p.id])).map((p) => ({
            href: `/products/${p.slug}`,
            label: `${p.name} — PHP ${p.pricePhp.toLocaleString()}`,
          })),
          ...ALL_TOOLS.slice(0, 12).map((t) => ({
            href: `/tools/${t.slug}`,
            label: t.name,
          })),
        ],
      }),
    };
  }

  // ID Picture Hub & 6 Requirement Subpages: /id-picture and /id-picture/:slug
  if (cleanPath === '/id-picture') {
    const canonicalPath = '/id-picture';
    const breadcrumbNode = buildBreadcrumbList(baseUrl, [
      { name: 'Home', path: '/' },
      { name: 'ID Picture Specs', path: canonicalPath },
    ]);
    return {
      title: ID_PICTURE_HUB_SEO.seoTitle,
      description: ID_PICTURE_HUB_SEO.metaDescription,
      canonicalPath,
      canonicalUrl: `${baseUrl}${canonicalPath}`,
      ogType: 'website',
      ogImage: defaultOgImage,
      statusCode: 200,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'CollectionPage',
            name: ID_PICTURE_HUB_SEO.h1,
            description: ID_PICTURE_HUB_SEO.metaDescription,
            url: `${baseUrl}${canonicalPath}`,
          },
          breadcrumbNode,
        ],
      },
      prerenderedHtml: renderPrerenderShell({
        h1: ID_PICTURE_HUB_SEO.h1,
        bodyParagraphs: [ID_PICTURE_HUB_SEO.intro],
        links: [
          { href: '/tools/id-picture-maker', label: 'Open ID Picture Maker (Free Browser Tool)' },
          ...ID_PICTURE_SPECS.map((s) => ({
            href: `/id-picture/${s.slug}`,
            label: `${s.shortLabel} — ${s.specs.dimensions} (${s.specs.pixelsAt300Dpi})`,
          })),
        ],
      }),
    };
  }

  if (cleanPath.startsWith('/id-picture/')) {
    const specSlug = decodeURIComponent(cleanPath.slice('/id-picture/'.length)).toLowerCase();
    const spec = getIdPictureSpec(specSlug);
    if (spec) {
      const canonicalPath = `/id-picture/${spec.slug}`;
      const breadcrumbNode = buildBreadcrumbList(baseUrl, [
        { name: 'Home', path: '/' },
        { name: 'ID Picture Specs', path: '/id-picture' },
        { name: spec.shortLabel, path: canonicalPath },
      ]);
      const faqNode =
        spec.faqs.length > 0
          ? {
              '@type': 'FAQPage',
              mainEntity: spec.faqs.map((f) => ({
                '@type': 'Question',
                name: f.question,
                acceptedAnswer: { '@type': 'Answer', text: f.answer },
              })),
            }
          : null;
      const presetQuery = new URLSearchParams({
        preset: spec.preset.idPreset,
        bg: spec.preset.bgColor,
        sheet: spec.preset.sheetSize,
        copies: String(spec.preset.copies),
        ...(spec.preset.nameTagDefault ? { nametag: spec.preset.nameTagDefault } : {}),
        spec: spec.slug,
      }).toString();

      return {
        title: spec.seoTitle,
        description: spec.metaDescription,
        canonicalPath,
        canonicalUrl: `${baseUrl}${canonicalPath}`,
        ogType: 'article',
        ogImage: defaultOgImage,
        statusCode: 200,
        jsonLd: {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'WebPage',
              name: spec.h1,
              description: spec.metaDescription,
              url: `${baseUrl}${canonicalPath}`,
            },
            breadcrumbNode,
            ...(faqNode ? [faqNode] : []),
          ],
        },
        prerenderedHtml: renderPrerenderShell({
          h1: spec.h1,
          subtitle: `${spec.issuingBody} · ${spec.specs.dimensions} · ${spec.specs.pixelsAt300Dpi}`,
          bodyParagraphs: [
            spec.summary,
            `Official requirement (${spec.officialSourceLabel}): "${spec.officialQuote}"`,
            `Dimensions: ${spec.specs.dimensions} | Pixels at 300 DPI: ${spec.specs.pixelsAt300Dpi} | Background: ${spec.specs.background} | Name Tag: ${spec.specs.nameTagRule} | Attire: ${spec.specs.attireRule} | Freshness: ${spec.specs.validity}`,
            spec.printSheetExplanation,
          ],
          bullets: spec.commonRejections.map((r) => `Common rejection: ${r}`),
          faqs: spec.faqs,
          links: [
            { href: `/tools/id-picture-maker?${presetQuery}`, label: `Open ${spec.shortLabel} Preset in ID Picture Maker` },
            { href: '/id-picture', label: 'All Philippine ID Photo Specs' },
            ...ID_PICTURE_SPECS.filter((s) => s.slug !== spec.slug).map((s) => ({
              href: `/id-picture/${s.slug}`,
              label: `${s.shortLabel} Requirements`,
            })),
          ],
        }),
      };
    }
  }

  // PLE Funnel: /ple, /ple/daily-quiz, /ple/practice, and 12 /ple/:subject pages
  if (cleanPath === '/ple' || cleanPath === '/ple/practice') {
    const canonicalPath = '/ple';
    const breadcrumbNode = buildBreadcrumbList(baseUrl, [
      { name: 'Home', path: '/' },
      { name: 'Philippine PLE Question Bank', path: canonicalPath },
    ]);
    return {
      title: `Philippine PLE Practice Questions — ${QBANK_TOTAL_QUESTIONS.toLocaleString()} Items Across 12 Subjects | The Idea Shelf`,
      description: `Practice for the PRC Physician Licensure Examination with ${QBANK_TOTAL_QUESTIONS.toLocaleString()} questions, free 20-item daily quiz, and full rationales across all 12 PLE subjects.`,
      canonicalPath,
      canonicalUrl: `${baseUrl}${canonicalPath}`,
      ogType: 'website',
      ogImage: defaultOgImage,
      statusCode: 200,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'CollectionPage',
            name: 'Philippine PLE Practice Questions & 12-Subject Question Bank',
            description: `12-subject Philippine Physician Licensure Examination reviewer with ${QBANK_TOTAL_QUESTIONS.toLocaleString()} questions and rationales.`,
            url: `${baseUrl}${canonicalPath}`,
          },
          breadcrumbNode,
        ],
      },
      prerenderedHtml: renderPrerenderShell({
        h1: 'Philippine PLE Practice Questions & 12-Subject Question Bank',
        subtitle: `PRC Physician Licensure Exam · ${QBANK_TOTAL_QUESTIONS.toLocaleString()} Questions · PHP 990 One-Time Unlock`,
        bodyParagraphs: [
          `Prepare for all four days of the Philippine Physician Licensure Examination (PLE) with ${QBANK_TOTAL_QUESTIONS.toLocaleString()} board-style clinical vignettes, 1.5-step concept drills, Philippine DOH/CPG items, and full rationales.`,
          'Take today’s free 20-question Daily PLE Quiz or browse 3 free sample questions and high-yield study outlines for every subject below.',
        ],
        links: [
          { href: '/ple/daily-quiz', label: 'Take Free 20-Item Daily PLE Quiz' },
          { href: '/products/medical-board-exam-question-bank', label: 'Unlock Full PLE Question Bank (PHP 990 One-Time)' },
          ...QBANK_SUBJECTS.map((s) => ({
            href: `/ple/${s.id}`,
            label: `${s.name} (Day ${s.day} · ${s.questionCount} items)`,
          })),
        ],
      }),
    };
  }

  if (cleanPath === '/ple/daily-quiz') {
    const canonicalPath = '/ple/daily-quiz';
    const breadcrumbNode = buildBreadcrumbList(baseUrl, [
      { name: 'Home', path: '/' },
      { name: 'PLE Reviewer', path: '/ple' },
      { name: 'Daily 20-Item Quiz', path: canonicalPath },
    ]);
    return {
      title: 'Free PLE Daily 20-Question Quiz — Philippine Medical Board Drill | The Idea Shelf',
      description:
        'Test your PRC Physician Licensure Exam readiness with 20 seeded daily questions across all 12 PLE subjects, scored instantly in your browser with rationales.',
      canonicalPath,
      canonicalUrl: `${baseUrl}${canonicalPath}`,
      ogType: 'website',
      ogImage: defaultOgImage,
      statusCode: 200,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'WebPage',
            name: 'Free Philippine PLE Daily 20-Question Quiz',
            url: `${baseUrl}${canonicalPath}`,
          },
          breadcrumbNode,
        ],
      },
      prerenderedHtml: renderPrerenderShell({
        h1: 'Free Philippine PLE Daily 20-Question Quiz',
        subtitle: '20 Seeded Daily Items · All 12 PRC PLE Subjects · Instant Browser Scoring',
        bodyParagraphs: [
          `Drill 20 fresh questions drawn daily from our ${QBANK_TOTAL_QUESTIONS.toLocaleString()}-question Philippine PLE bank covering Anatomy, Biochemistry, Microbiology, Physiology, Legal Medicine, Pathology, Pharmacology, Surgery, Internal Medicine, OB-GYN, Pediatrics, and Preventive Medicine.`,
        ],
        links: [
          { href: '/ple', label: 'Back to PLE 12-Subject Hub' },
          { href: '/products/medical-board-exam-question-bank', label: 'Unlock Full 1,935-Question Bank (PHP 990)' },
        ],
      }),
    };
  }

  if (cleanPath.startsWith('/ple/')) {
    const subjId = decodeURIComponent(cleanPath.slice('/ple/'.length)).toLowerCase();
    const subjIdx = QBANK_SUBJECTS.findIndex((s) => s.id === subjId);
    if (subjIdx >= 0) {
      const subj = QBANK_SUBJECTS[subjIdx];
      const canonicalPath = `/ple/${subj.id}`;
      const sibling1 = QBANK_SUBJECTS[(subjIdx + 1) % QBANK_SUBJECTS.length];
      const sibling2 = QBANK_SUBJECTS[(subjIdx + 2) % QBANK_SUBJECTS.length];
      const breadcrumbNode = buildBreadcrumbList(baseUrl, [
        { name: 'Home', path: '/' },
        { name: 'PLE Reviewer', path: '/ple' },
        { name: subj.name, path: canonicalPath },
      ]);

      // Read 3 sample questions directly from public/qbank/<subject>.json (zero duplication)
      let sampleParagraphs: string[] = [];
      try {
        const qPath = path.resolve(process.cwd(), 'public', 'qbank', `${subj.id}.json`);
        if (fs.existsSync(qPath)) {
          const parsed = JSON.parse(fs.readFileSync(qPath, 'utf8'));
          const list = Array.isArray(parsed?.questions) ? parsed.questions : Array.isArray(parsed) ? parsed : [];
          sampleParagraphs = list.slice(0, 3).map((q: { stem?: string; choices?: string[]; answerIndex?: number; explanation?: string }, i: number) => {
            const ans = typeof q.answerIndex === 'number' && Array.isArray(q.choices) ? q.choices[q.answerIndex] : '';
            return `Sample Q${i + 1}: ${q.stem || ''} Answer: ${ans}. Rationale: ${q.explanation || ''}`;
          });
        }
      } catch {
        // Ignore optional disk read errors
      }

      return {
        title: `PLE ${subj.name} Practice Questions & Study Outline (${subj.questionCount} Items) | The Idea Shelf`,
        description: `Review PRC PLE ${subj.name} with 3 free sample questions and rationales, high-yield study outline, and ${subj.questionCount} full bank items.`,
        canonicalPath,
        canonicalUrl: `${baseUrl}${canonicalPath}`,
        ogType: 'article',
        ogImage: defaultOgImage,
        statusCode: 200,
        jsonLd: {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'WebPage',
              name: `PLE ${subj.name} Practice Questions & Study Outline`,
              description: subj.description,
              url: `${baseUrl}${canonicalPath}`,
            },
            breadcrumbNode,
          ],
        },
        prerenderedHtml: renderPrerenderShell({
          h1: `PLE ${subj.name} Practice Questions & Study Outline`,
          subtitle: `PLE Day ${subj.day} · ${subj.questionCount} Questions · Primary Refs: ${subj.defaultRef}`,
          bodyParagraphs: [subj.description, ...sampleParagraphs],
          bullets: subj.highYieldFocus,
          links: [
            { href: '/products/medical-board-exam-question-bank', label: `Unlock All ${subj.questionCount} ${subj.shortName} Questions (PHP 990)` },
            { href: '/ple/daily-quiz', label: 'Take Free 20-Item Daily PLE Quiz' },
            { href: `/ple/${sibling1.id}`, label: `Next Subject: ${sibling1.name}` },
            { href: `/ple/${sibling2.id}`, label: `Also Review: ${sibling2.name}` },
            { href: '/ple', label: 'All 12 PLE Subjects' },
          ],
        }),
      };
    }
  }

  // RadPhrase Moat Pages: /radphrase and /radphrase/philhealth-rsp
  if (cleanPath === '/radphrase') {
    const canonicalPath = '/radphrase';
    const breadcrumbNode = buildBreadcrumbList(baseUrl, [
      { name: 'Home', path: '/' },
      { name: 'RadPhrase Templates', path: canonicalPath },
    ]);
    return {
      title: 'Structured Radiology Report Templates — Chest X-Ray, CT Brain, Ultrasound & MRI | The Idea Shelf',
      description:
        'Copy-ready structured radiology report templates for Philippine radiologists (CXR, Plain CT Brain, Whole Abdomen US, Lumbar MRI) plus PhilHealth CF4/RSP reporting checklist.',
      canonicalPath,
      canonicalUrl: `${baseUrl}${canonicalPath}`,
      ogType: 'website',
      ogImage: defaultOgImage,
      statusCode: 200,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'WebPage',
            name: 'Structured Radiology Report Templates (X-Ray, CT, Ultrasound, MRI)',
            url: `${baseUrl}${canonicalPath}`,
          },
          breadcrumbNode,
        ],
      },
      prerenderedHtml: renderPrerenderShell({
        h1: 'Structured Radiology Report Templates (X-Ray, CT, Ultrasound, MRI)',
        subtitle: 'Terse, clinical templates built for Philippine reading rooms and PhilHealth CF4 documentation',
        bodyParagraphs: [
          'Copy-ready structured normal templates for Chest PA, Non-Contrast Cranial CT, Whole Abdomen Ultrasound, and Lumbar Spine MRI.',
          'Includes PhilHealth CF4 / RSP documentation reference and direct access to RadPhrase Studio and The Radiology Reporting Phrasebook.',
        ],
        links: [
          { href: '/radphrase/philhealth-rsp', label: 'PhilHealth CF4 & RSP Radiology Reporting Requirements' },
          { href: '/products/radphrase-studio', label: 'RadPhrase Studio' },
          { href: '/products/the-radiology-reporting-phrasebook', label: 'The Radiology Reporting Phrasebook (PDF)' },
        ],
      }),
    };
  }

  if (cleanPath === '/radphrase/philhealth-rsp') {
    const canonicalPath = '/radphrase/philhealth-rsp';
    const breadcrumbNode = buildBreadcrumbList(baseUrl, [
      { name: 'Home', path: '/' },
      { name: 'RadPhrase Templates', path: '/radphrase' },
      { name: 'PhilHealth / RSP Reporting', path: canonicalPath },
    ]);
    return {
      title: 'PhilHealth CF4 & RSP Radiology Reporting Requirements (PH) | The Idea Shelf',
      description:
        'Clinical documentation checklist for Philippine radiologists: PhilHealth CF4/eSOA diagnostic imaging attachments, DOH AO 2020-0035, PCR sign-off, and RSP audit standards.',
      canonicalPath,
      canonicalUrl: `${baseUrl}${canonicalPath}`,
      ogType: 'article',
      ogImage: defaultOgImage,
      statusCode: 200,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'Article',
            headline: 'PhilHealth CF4 & RSP Radiology Reporting Requirements (PH)',
            url: `${baseUrl}${canonicalPath}`,
          },
          breadcrumbNode,
        ],
      },
      prerenderedHtml: renderPrerenderShell({
        h1: 'PhilHealth CF4 & RSP Radiology Reporting Requirements (PH)',
        subtitle: 'Clinical Documentation Reference for Philippine Radiologists',
        bodyParagraphs: [
          'PhilHealth e-Claims (CF4 / Part III) require scanned official diagnostic imaging reports signed and dated by a qualified interpreting physician (FPCR/DPBR under DOH AO 2020-0035) within the 60-calendar-day post-discharge filing window.',
          'Ionizing radiation facilities maintain DOH/FDA CDHHRR LTO/CFR authorization and a documented Radiation Protection/Safety Program (RSP) overseen by a Radiation Protection Officer (RPO).',
        ],
        links: [
          { href: '/radphrase', label: 'Structured Radiology Report Templates' },
          { href: '/products/radphrase-studio', label: 'RadPhrase Studio' },
        ],
      }),
    };
  }

  // Health & Wellness Hub: /health
  if (cleanPath === '/health') {
    const canonicalPath = '/health';
    const breadcrumbNode = buildBreadcrumbList(baseUrl, [
      { name: 'Home', path: '/' },
      { name: 'Health & Wellness', path: canonicalPath },
    ]);
    return {
      title: HEALTH_HUB_SEO.seoTitle,
      description: HEALTH_HUB_SEO.metaDescription.slice(0, 160),
      canonicalPath,
      canonicalUrl: `${baseUrl}${canonicalPath}`,
      ogType: 'website',
      ogImage: defaultOgImage,
      statusCode: 200,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'CollectionPage',
            name: HEALTH_HUB_SEO.h1,
            description: HEALTH_HUB_SEO.metaDescription,
            url: `${baseUrl}${canonicalPath}`,
          },
          breadcrumbNode,
        ],
      },
      prerenderedHtml: renderPrerenderShell({
        h1: HEALTH_HUB_SEO.h1,
        subtitle: 'Free, private, browser-based health calculators grounded in published research',
        bodyParagraphs: [HEALTH_HUB_SEO.intro, HEALTH_EVIDENCE_STANDARD.summary, HEALTH_DISCLAIMER],
        links: [
          ...HEALTH_TOOLS.map((t) => ({
            href: `/health/${t.slug}`,
            label: `${t.name} (Free) — ${t.description}`,
          })),
          ...HEALTH_ARTICLES.map((a) => ({
            href: `/health/articles/${a.slug}`,
            label: `Guide: ${a.title}`,
          })),
          { href: '/health/standards', label: 'Our Health Content Standards & Published Research Sources' },
          { href: '/store', label: 'Digital Store — Digital editions coming soon' },
        ],
      }),
    };
  }

  // Health & Wellness Standards Page: /health/standards
  if (cleanPath === '/health/standards') {
    const canonicalPath = '/health/standards';
    const breadcrumbNode = buildBreadcrumbList(baseUrl, [
      { name: 'Home', path: '/' },
      { name: 'Health & Wellness', path: '/health' },
      { name: 'Content Standards', path: canonicalPath },
    ]);
    return {
      title: HEALTH_STANDARDS_SEO.seoTitle,
      description: HEALTH_STANDARDS_SEO.metaDescription.slice(0, 160),
      canonicalPath,
      canonicalUrl: `${baseUrl}${canonicalPath}`,
      ogType: 'website',
      ogImage: defaultOgImage,
      statusCode: 200,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'WebPage',
            name: HEALTH_STANDARDS_SEO.h1,
            description: HEALTH_STANDARDS_SEO.metaDescription,
            url: `${baseUrl}${canonicalPath}`,
          },
          breadcrumbNode,
        ],
      },
      prerenderedHtml: renderPrerenderShell({
        h1: HEALTH_STANDARDS_SEO.h1,
        subtitle: 'Published peer-reviewed research sources, privacy policy, and educational scope',
        bodyParagraphs: [
          HEALTH_EVIDENCE_STANDARD.summary,
          'All calculators and trackers under /health run 100% locally in your browser with no server upload or account storage.',
          HEALTH_DISCLAIMER,
        ],
        links: [
          { href: '/health', label: 'Back to Health & Wellness Calculators' },
          ...HEALTH_TOOLS.map((t) => ({ href: `/health/${t.slug}`, label: t.name })),
        ],
      }),
    };
  }

  // Health & Wellness Supporting Articles: /health/articles/:slug
  if (cleanPath.startsWith('/health/articles/')) {
    const slug = decodeURIComponent(cleanPath.slice('/health/articles/'.length)).toLowerCase();
    const article = getHealthArticle(slug);
    if (article) {
      const canonicalPath = `/health/articles/${article.slug}`;
      const pairedTool = getHealthTool(article.calculatorSlug);
      const breadcrumbNode = buildBreadcrumbList(baseUrl, [
        { name: 'Home', path: '/' },
        { name: 'Health & Wellness', path: '/health' },
        { name: article.title, path: canonicalPath },
      ]);
      const sectionsHtml = article.sections
        .map(
          (sec) =>
            `<section><h2>${escapeHtmlText(sec.h2)}</h2>${sec.paragraphs
              .map((p) => `<p>${escapeHtmlText(p)}</p>`)
              .join('')}${(sec.subsections || [])
              .map((sub) => `<h3>${escapeHtmlText(sub.h3)}</h3><p>${escapeHtmlText(sub.body)}</p>`)
              .join('')}</section>`,
        )
        .join('');

      const prerenderedHtml = `<div data-ssr-snapshot="true" style="max-width:860px;margin:0 auto;padding:32px 20px;font-family:Inter,system-ui,sans-serif;color:#111827"><nav aria-label="Breadcrumb"><a href="/">Home</a> › <a href="/health">Health &amp; Wellness</a> › <span aria-current="page">${escapeHtmlText(
        article.title,
      )}</span></nav><main><article><h1>${escapeHtmlText(article.title)}</h1><p>${escapeHtmlText(
        article.excerpt,
      )}</p><p><em>${escapeHtmlText(HEALTH_DISCLAIMER)}</em></p>${sectionsHtml}<aside><h2>${escapeHtmlText(
        HEALTH_EVIDENCE_STANDARD.title,
      )}</h2><p>${escapeHtmlText(
        HEALTH_EVIDENCE_STANDARD.summary,
      )}</p><p><a href="/health/standards">Read our health content standards</a></p></aside>${
        pairedTool
          ? `<p>Related calculator: <a href="/health/${escapeHtmlAttr(pairedTool.slug)}">${escapeHtmlText(
              pairedTool.name,
            )}</a></p>`
          : ''
      }</article></main></div>`;

      return {
        title: article.seoTitle,
        description: article.metaDescription.slice(0, 160),
        canonicalPath,
        canonicalUrl: `${baseUrl}${canonicalPath}`,
        ogType: 'article',
        ogImage: defaultOgImage,
        statusCode: 200,
        jsonLd: {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'Article',
              headline: article.title,
              description: article.metaDescription,
              url: `${baseUrl}${canonicalPath}`,
              dateModified: article.updatedAt,
              publisher: {
                '@type': 'Organization',
                name: SITE_NAME,
                url: baseUrl,
              },
            },
            breadcrumbNode,
          ],
        },
        prerenderedHtml,
      };
    }
  }

  // Health & Wellness Calculators: /health/:slug
  if (cleanPath.startsWith('/health/')) {
    const slug = decodeURIComponent(cleanPath.slice('/health/'.length)).toLowerCase();
    const hTool = getHealthTool(slug);
    if (hTool) {
      const canonicalPath = `/health/${hTool.slug}`;
      const pairedArticle = getHealthArticle(hTool.articleSlug);
      const relatedTools = hTool.relatedSlugs
        .map((s) => getHealthTool(s))
        .filter((t): t is NonNullable<typeof t> => Boolean(t));
      const breadcrumbNode = buildBreadcrumbList(baseUrl, [
        { name: 'Home', path: '/' },
        { name: 'Health & Wellness', path: '/health' },
        { name: hTool.name, path: canonicalPath },
      ]);

      const graph: Record<string, unknown>[] = [
        {
          '@type': 'WebApplication',
          name: hTool.name,
          description: hTool.description,
          url: `${baseUrl}${canonicalPath}`,
          applicationCategory: 'HealthApplication',
          operatingSystem: 'Web',
          offers: {
            '@type': 'Offer',
            price: '0',
            priceCurrency: 'PHP',
            description: 'Free browser-based educational calculator',
          },
          publisher: {
            '@type': 'Organization',
            name: SITE_NAME,
            url: baseUrl,
          },
        },
        breadcrumbNode,
      ];

      if (hTool.faqs.length > 0) {
        graph.push({
          '@type': 'FAQPage',
          mainEntity: hTool.faqs.map((f) => ({
            '@type': 'Question',
            name: f.question,
            acceptedAnswer: { '@type': 'Answer', text: f.answer },
          })),
        });
      }

      const methodologyHtml = `<section><h2>About This Tool &amp; Methodology</h2>${hTool.methodology
        .map((m) => `<p>${escapeHtmlText(m)}</p>`)
        .join('')}<h3>Published References</h3><ul>${hTool.references
        .map((r) => `<li><strong>${escapeHtmlText(r.name)}:</strong> ${escapeHtmlText(r.note)}</li>`)
        .join('')}</ul></section>`;

      const faqHtml = hTool.faqs.length
        ? `<section><h2>Frequently Asked Questions</h2>${hTool.faqs
            .map((f) => `<h3>${escapeHtmlText(f.question)}</h3><p>${escapeHtmlText(f.answer)}</p>`)
            .join('')}</section>`
        : '';

      const relatedHtml = `<nav aria-label="Related health tools"><h2>Related Health &amp; Wellness Resources</h2><ul>${
        pairedArticle
          ? `<li><a href="/health/articles/${escapeHtmlAttr(pairedArticle.slug)}">Guide: ${escapeHtmlText(
              pairedArticle.title,
            )}</a></li>`
          : ''
      }${relatedTools
        .map((rt) => `<li><a href="/health/${escapeHtmlAttr(rt.slug)}">${escapeHtmlText(rt.name)}</a></li>`)
        .join('')}<li><a href="/health/standards">Our Health Content Standards</a></li></ul></nav>`;

      const prerenderedHtml = `<div data-ssr-snapshot="true" style="max-width:960px;margin:0 auto;padding:32px 20px;font-family:Inter,system-ui,sans-serif;color:#111827"><nav aria-label="Breadcrumb"><a href="/">Home</a> › <a href="/health">Health &amp; Wellness</a> › <span aria-current="page">${escapeHtmlText(
        hTool.name,
      )}</span></nav><main><h1>${escapeHtmlText(hTool.h1)}</h1><p>${escapeHtmlText(
        hTool.description,
      )}</p><p><strong>Educational disclaimer:</strong> ${escapeHtmlText(
        HEALTH_DISCLAIMER,
      )}</p>${methodologyHtml}${faqHtml}<aside><h2>${escapeHtmlText(
        HEALTH_EVIDENCE_STANDARD.title,
      )}</h2><p>${escapeHtmlText(HEALTH_EVIDENCE_STANDARD.summary)}</p></aside>${relatedHtml}</main></div>`;

      return {
        title: hTool.seoTitle,
        description: hTool.metaDescription.slice(0, 160),
        canonicalPath,
        canonicalUrl: `${baseUrl}${canonicalPath}`,
        ogType: 'website',
        ogImage: defaultOgImage,
        statusCode: 200,
        jsonLd: { '@context': 'https://schema.org', '@graph': graph },
        prerenderedHtml,
      };
    }
  }

  // Order status lookup page: /orders/:ref (transactional, noindex)
  if (cleanPath === '/orders' || cleanPath.startsWith('/orders/')) {
    return {
      title: 'Check Order Status — The Idea Shelf PH',
      description: 'Check the manual QR Ph / PayPal verification status of your order on The Idea Shelf PH.',
      canonicalPath: '/orders',
      canonicalUrl: `${baseUrl}/orders`,
      ogType: 'website',
      ogImage: defaultOgImage,
      noindex: true,
      statusCode: 200,
      jsonLd: { '@context': 'https://schema.org', '@type': 'WebPage', name: 'Order Status' },
    };
  }

  // Embeddable calculator widgets: /embed/:tool (noindex, canonical points to full tool page)
  if (cleanPath.startsWith('/embed/')) {
    const slug = decodeURIComponent(cleanPath.slice('/embed/'.length)).toLowerCase();
    const mappedSlug = slug === 'gwa-calculator' ? 'philippine-gwa-calculator' : slug;
    const tool = ALL_TOOLS.find((t) => t.slug === mappedSlug || t.id === mappedSlug);
    const canonicalPath = tool ? `/tools/${tool.slug}` : '/tools';
    return {
      title: tool ? `${tool.name} Widget | The Idea Shelf` : 'Calculator Widget | The Idea Shelf',
      description: tool ? tool.description : 'Embeddable Philippine calculator widget from The Idea Shelf.',
      canonicalPath,
      canonicalUrl: `${baseUrl}${canonicalPath}`,
      ogType: 'website',
      ogImage: defaultOgImage,
      noindex: true,
      statusCode: 200,
      jsonLd: { '@context': 'https://schema.org', '@type': 'WebPage', name: tool?.name || 'Embed Widget' },
    };
  }

  // Tool category page: /tools/category/:category
  if (cleanPath.startsWith('/tools/category/')) {
    const catId = decodeURIComponent(cleanPath.slice('/tools/category/'.length)).toLowerCase();
    const catSeo = getCategorySeoContent(catId);
    if (catSeo) {
      const canonicalPath = `/tools/category/${catSeo.id}`;
      const catTools = getToolsForCategory(catSeo.id);
      const siblingCats = TOOL_CATEGORIES.filter((c) => c.id !== catSeo.id);
      const breadcrumbNode = buildBreadcrumbList(baseUrl, [
        { name: 'Home', path: '/' },
        { name: 'Tools', path: '/tools' },
        { name: catSeo.name, path: canonicalPath },
      ]);

      return {
        title: catSeo.seoTitle,
        description: catSeo.metaDescription,
        canonicalPath,
        canonicalUrl: `${baseUrl}${canonicalPath}`,
        ogType: 'website',
        ogImage: defaultOgImage,
        statusCode: 200,
        jsonLd: {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'CollectionPage',
              name: catSeo.h1,
              description: catSeo.metaDescription,
              url: `${baseUrl}${canonicalPath}`,
            },
            breadcrumbNode,
          ],
        },
        prerenderedHtml: renderPrerenderShell({
          h1: catSeo.h1,
          bodyParagraphs: catSeo.intro,
          links: [
            ...catTools.map((t) => ({
              href: `/tools/${t.slug}`,
              label: `${t.name} — ${t.description}`,
            })),
            ...siblingCats.map((c) => ({
              href: `/tools/category/${c.id}`,
              label: `Category: ${c.name}`,
            })),
          ],
        }),
      };
    }
  }

  // Tool detail: /tools/:slug
  if (cleanPath.startsWith('/tools/')) {
    const slug = decodeURIComponent(cleanPath.slice('/tools/'.length));
    const tool = ALL_TOOLS.find((t) => t.slug === slug || t.id === slug);
    if (tool) {
      const canonicalPath = `/tools/${tool.slug}`;
      const catMeta = TOOL_CATEGORIES.find((c) => c.id === tool.category);
      const rich: ToolRichContent | undefined = getToolRichContent(tool.slug);
      const title = rich?.seoTitle || `${tool.name} — Online Tool | ${SITE_NAME}`;
      const description = (rich?.metaDescription || tool.description).slice(0, 160);

      const appNode: Record<string, unknown> = {
        '@type': 'SoftwareApplication',
        name: tool.name,
        description: tool.description,
        url: `${baseUrl}${canonicalPath}`,
        applicationCategory: 'UtilitiesApplication',
        operatingSystem: 'Web',
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'PHP',
          description: tool.permanentlyFree
            ? 'Permanently free'
            : 'Complimentary free trial uses, then pay-per-use credits',
        },
        publisher: {
          '@type': 'Organization',
          name: SITE_NAME,
          url: baseUrl,
        },
      };

      const breadcrumbItems = [
        { name: 'Home', path: '/' },
        { name: 'Tools', path: '/tools' },
        ...(catMeta ? [{ name: catMeta.name, path: `/tools/category/${catMeta.id}` }] : []),
        { name: tool.name, path: canonicalPath },
      ];
      const breadcrumbNode = buildBreadcrumbList(baseUrl, breadcrumbItems);

      const graph: Record<string, unknown>[] = [appNode, breadcrumbNode];
      if (rich?.faq?.length) {
        graph.push({
          '@type': 'FAQPage',
          mainEntity: rich.faq.map((f) => ({
            '@type': 'Question',
            name: f.question,
            acceptedAnswer: { '@type': 'Answer', text: f.answer },
          })),
        });
      }

      const relatedTools = (rich?.related || [])
        .map((s) => ALL_TOOLS.find((t) => t.slug === s || t.id === s))
        .filter((t): t is NonNullable<typeof t> => Boolean(t));

      const breadcrumbHtml = breadcrumbItems
        .map((b, idx) =>
          idx < breadcrumbItems.length - 1
            ? `<a href="${escapeHtmlAttr(b.path)}">${escapeHtmlText(b.name)}</a>`
            : `<span aria-current="page">${escapeHtmlText(b.name)}</span>`,
        )
        .join(' › ');

      const stepsHtml = rich?.steps?.length
        ? `<section><h2>How to Use ${escapeHtmlText(tool.name)} Step by Step</h2><ol>${rich.steps
            .map((s) => `<li>${escapeHtmlText(s)}</li>`)
            .join('')}</ol></section>`
        : '';

      const exampleHtml = rich?.example
        ? `<section><h2>${escapeHtmlText(rich.example.title)}</h2><p>${escapeHtmlText(
            rich.example.scenario,
          )}</p><dl>${rich.example.inputs
            .map((i) => `<dt>${escapeHtmlText(i.label)}</dt><dd>${escapeHtmlText(i.value)}</dd>`)
            .join('')}</dl><p><strong>${escapeHtmlText(rich.example.resultSummary)}</strong></p></section>`
        : '';

      const tableHtml = rich?.table
        ? `<section><h2>${escapeHtmlText(rich.table.caption)}</h2><table><thead><tr>${rich.table.headers
            .map((h) => `<th>${escapeHtmlText(h)}</th>`)
            .join('')}</tr></thead><tbody>${rich.table.rows
            .map((r) => `<tr>${r.map((c) => `<td>${escapeHtmlText(c)}</td>`).join('')}</tr>`)
            .join('')}</tbody></table>${
            rich.table.sourceUrl
              ? `<p>Official reference: <a href="${escapeHtmlAttr(rich.table.sourceUrl)}" rel="noopener noreferrer">${escapeHtmlText(
                  rich.table.sourceLabel || rich.table.sourceUrl,
                )}</a></p>`
              : ''
          }</section>`
        : '';

      const faqHtml = rich?.faq?.length
        ? `<section><h2>Frequently Asked Questions</h2>${rich.faq
            .map((f) => `<h3>${escapeHtmlText(f.question)}</h3><p>${escapeHtmlText(f.answer)}</p>`)
            .join('')}</section>`
        : '';

      const relatedHtml = relatedTools.length
        ? `<nav aria-label="Related tools"><h2>More ${escapeHtmlText(
            catMeta?.name || 'Related',
          )} Tools</h2><ul>${relatedTools
            .map((rt) => `<li><a href="/tools/${escapeHtmlAttr(rt.slug)}">${escapeHtmlText(rt.name)}</a></li>`)
            .join('')}</ul></nav>`
        : '';

      const prerenderedHtml = `<div data-ssr-snapshot="true" style="max-width:960px;margin:0 auto;padding:32px 20px;font-family:Inter,system-ui,sans-serif;color:#111827"><nav aria-label="Breadcrumb">${breadcrumbHtml}</nav><main><h1>${escapeHtmlText(
        rich?.h1 || tool.name,
      )}</h1><p>${escapeHtmlText(tool.description)}</p><section><h2>About ${escapeHtmlText(
        tool.name,
      )}</h2>${(rich?.intro || []).map((p) => `<p>${escapeHtmlText(p)}</p>`).join('')}</section>${stepsHtml}${exampleHtml}${tableHtml}${faqHtml}${relatedHtml}</main></div>`;

      return {
        title,
        description,
        canonicalPath,
        canonicalUrl: `${baseUrl}${canonicalPath}`,
        ogType: 'website',
        ogImage: defaultOgImage,
        statusCode: 200,
        jsonLd: { '@context': 'https://schema.org', '@graph': graph },
        prerenderedHtml,
      };
    }
  }

  // Product detail: /products/:slug
  if (cleanPath.startsWith('/products/')) {
    const slug = decodeURIComponent(cleanPath.slice('/products/'.length));
    const product = INITIAL_PRODUCTS.find(
      (p) =>
        p.slug === slug ||
        p.id === slug ||
        (overrides[p.id]?.customSlug && overrides[p.id]?.customSlug === slug),
    );
    if (product) {
      const override = overrides[product.id];
      const activeSlug = override?.customSlug?.trim() || product.slug;
      const canonicalPath = `/products/${activeSlug}`;
      const canonicalUrl =
        override?.canonicalOverride && /^https?:\/\//i.test(override.canonicalOverride)
          ? override.canonicalOverride.trim()
          : `${baseUrl}${canonicalPath}`;
      const guide = getSeoGuide(product.id) || getSeoGuide(product.slug);
      const isEbook = product.category === 'Ebook' || product.category === 'Workbook';
      const title =
        override?.seoTitle?.trim() ||
        guide?.seoTitle ||
        `${product.name} (PHP ${product.pricePhp.toLocaleString()}) | ${SITE_NAME}`;
      const description =
        override?.metaDescription?.trim() ||
        guide?.seoDescription ||
        `${product.tagline} ${product.description}`.slice(0, 160);
      const ogImage = toAbsoluteUrl(baseUrl, override?.ogImage || product.image) || defaultOgImage;
      const indexable = isIndexableProduct(product, override);
      const availability =
        product.status === 'published' ||
        product.hasAttachedFile ||
        Boolean(product.externalUrl) ||
        LIVE_INTERACTIVE_PRODUCT_IDS.has(product.id)
          ? 'https://schema.org/InStock'
          : 'https://schema.org/PreOrder';

      const offerNode: Record<string, unknown> = {
        '@type': 'Offer',
        price: String(product.pricePhp),
        priceCurrency: 'PHP',
        availability,
        url: canonicalUrl,
        seller: {
          '@type': 'Organization',
          name: SITE_NAME,
          url: baseUrl,
        },
      };

      // Never fabricate aggregateRating or review entries
      const productNode: Record<string, unknown> = {
        '@type': isEbook ? ['Product', 'Book'] : ['Product', 'SoftwareApplication'],
        name: product.name,
        description: product.description,
        url: canonicalUrl,
        sku: product.id,
        brand: {
          '@type': 'Brand',
          name: SITE_NAME,
        },
        image: ogImage,
        ...(isEbook && product.pageCount
          ? { numberOfPages: product.pageCount, bookFormat: 'https://schema.org/EBook' }
          : {}),
        ...(!isEbook
          ? {
              applicationCategory:
                product.division === 'StudyShelf' ? 'EducationalApplication' : 'BusinessApplication',
              operatingSystem: 'Web',
            }
          : {}),
        offers: offerNode,
      };

      const breadcrumbNode = buildBreadcrumbList(baseUrl, [
        { name: 'Home', path: '/' },
        { name: 'Digital Store', path: '/store' },
        { name: product.name, path: canonicalPath },
      ]);

      const graph: Record<string, unknown>[] = [productNode, breadcrumbNode];
      if (guide?.faqs?.length) {
        graph.push({
          '@type': 'FAQPage',
          mainEntity: guide.faqs.map((f: SeoFaqItem) => ({
            '@type': 'Question',
            name: f.question,
            acceptedAnswer: { '@type': 'Answer', text: f.answer },
          })),
        });
      }

      const relatedProducts = INITIAL_PRODUCTS.filter(
        (p) => p.id !== product.id && p.division === product.division && isIndexableProduct(p, overrides[p.id]),
      ).slice(0, 4);
      const relatedTools = (product.relatedToolIds || [])
        .map((id) => ALL_TOOLS.find((t) => t.id === id))
        .filter((t): t is NonNullable<typeof t> => Boolean(t));

      return {
        title,
        description,
        canonicalPath,
        canonicalUrl,
        ogType: isEbook ? 'book' : 'product',
        ogImage,
        noindex: !indexable,
        statusCode: 200,
        jsonLd: { '@context': 'https://schema.org', '@graph': graph },
        prerenderedHtml: renderPrerenderShell({
          h1: product.name,
          subtitle: `${product.tagline} — PHP ${product.pricePhp.toLocaleString()} (One-time unlock, no subscription)`,
          bodyParagraphs: [
            product.description,
            `Formats: ${product.formats.join(', ')} · Compatibility: ${product.compatibility}`,
            product.editorialNote || '',
          ],
          bullets: guide?.keyPoints || [],
          faqs: guide?.faqs,
          links: [
            ...relatedProducts.map((p) => ({ href: `/products/${p.slug}`, label: p.name })),
            ...relatedTools.map((t) => ({ href: `/tools/${t.slug}`, label: t.name })),
          ],
        }),
      };
    }
  }

  // Resources / Articles detail: /resources/:slug
  if (cleanPath.startsWith('/resources/')) {
    const slug = decodeURIComponent(cleanPath.slice('/resources/'.length));
    const article = publishedArticles.find((a) => a.slug === slug && a.status === 'published');
    if (article) {
      const canonicalPath = `/resources/${article.slug}`;
      const title = article.seoTitle || `${article.title} | ${SITE_NAME}`;
      const description = (article.metaDescription || article.excerpt).slice(0, 160);
      const ogImage = toAbsoluteUrl(baseUrl, article.featuredImage) || defaultOgImage;

      const articleNode: Record<string, unknown> = {
        '@type': 'Article',
        headline: article.title,
        description,
        image: ogImage,
        datePublished: article.publishedAt || article.updatedAt,
        dateModified: article.updatedAt,
        author: {
          '@type': 'Organization',
          name: article.author || SITE_NAME,
        },
        publisher: {
          '@type': 'Organization',
          name: SITE_NAME,
          url: baseUrl,
          logo: { '@type': 'ImageObject', url: defaultOgImage },
        },
        mainEntityOfPage: `${baseUrl}${canonicalPath}`,
      };

      const breadcrumbNode = buildBreadcrumbList(baseUrl, [
        { name: 'Home', path: '/' },
        { name: 'Resources', path: '/resources' },
        { name: article.title, path: canonicalPath },
      ]);

      const relatedProducts = article.relatedProductIds
        .map((id) => INITIAL_PRODUCTS.find((p) => p.id === id))
        .filter((p): p is DigitalProduct => Boolean(p));

      return {
        title,
        description,
        canonicalPath,
        canonicalUrl: `${baseUrl}${canonicalPath}`,
        ogType: 'article',
        ogImage,
        statusCode: 200,
        jsonLd: { '@context': 'https://schema.org', '@graph': [articleNode, breadcrumbNode] },
        prerenderedHtml: renderPrerenderShell({
          h1: article.title,
          subtitle: article.excerpt,
          bodyParagraphs: article.content.split(/\n{2,}/).slice(0, 12),
          links: relatedProducts.map((p) => ({ href: `/products/${p.slug}`, label: p.name })),
        }),
      };
    }
  }

  // Live app workspace routes
  const appMeta = APP_ROUTE_META[cleanPath] || (cleanPath.startsWith('/templates/') ? APP_ROUTE_META['/templates'] : null);
  if (appMeta) {
    const product = appMeta.productId ? INITIAL_PRODUCTS.find((p) => p.id === appMeta.productId) : null;
    const ogImage = toAbsoluteUrl(baseUrl, product?.image) || defaultOgImage;
    const breadcrumbNode = buildBreadcrumbList(baseUrl, [
      { name: 'Home', path: '/' },
      { name: 'Digital Store', path: '/store' },
      { name: product?.name || appMeta.title, path: cleanPath },
    ]);
    return {
      title: appMeta.title,
      description: appMeta.description,
      canonicalPath: cleanPath,
      canonicalUrl: `${baseUrl}${cleanPath}`,
      ogType: 'website',
      ogImage,
      statusCode: 200,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'WebApplication',
            name: product?.name || appMeta.title,
            description: appMeta.description,
            url: `${baseUrl}${cleanPath}`,
            applicationCategory: 'BusinessApplication',
            operatingSystem: 'All',
            offers: {
              '@type': 'Offer',
              price: String(product?.pricePhp ?? 0),
              priceCurrency: 'PHP',
            },
          },
          breadcrumbNode,
        ],
      },
      prerenderedHtml: renderPrerenderShell({
        h1: product?.name || appMeta.title,
        subtitle: appMeta.description,
        links: product ? [{ href: `/products/${product.slug}`, label: `About ${product.name}` }] : [],
      }),
    };
  }

  // Policy routes
  if (cleanPath.startsWith('/policy/')) {
    const key = cleanPath.slice('/policy/'.length);
    const policy = POLICIES[key];
    if (policy) {
      const desc = (policy.sections[0]?.body || `${policy.title} for The Idea Shelf PH.`).slice(0, 160);
      return {
        title: `${policy.title} | ${SITE_NAME}`,
        description: desc,
        canonicalPath: cleanPath,
        canonicalUrl: `${baseUrl}${cleanPath}`,
        ogType: 'article',
        ogImage: defaultOgImage,
        statusCode: 200,
        jsonLd: {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'WebPage',
              name: policy.title,
              url: `${baseUrl}${cleanPath}`,
            },
            buildBreadcrumbList(baseUrl, [
              { name: 'Home', path: '/' },
              { name: policy.title, path: cleanPath },
            ]),
          ],
        },
        prerenderedHtml: renderPrerenderShell({
          h1: policy.title,
          bodyParagraphs: policy.sections.map((s) => `${s.heading}: ${s.body}`),
        }),
      };
    }
  }

  // Top-level directory & editorial pages
  const staticPages: Record<string, { title: string; description: string; schemaType?: string; h1: string }> = {
    '/tools': {
      title: `All ${ALL_TOOLS.length} Online Tools & Philippine Calculators | ${SITE_NAME}`,
      description:
        'Browse 111 practical browser utilities: Philippine salary, 13th month pay, SSS/PhilHealth/BIR calculators, PDF & image tools, plagiarism & AI writing checker, and converters.',
      schemaType: 'CollectionPage',
      h1: `All ${ALL_TOOLS.length} Online Tools & Philippine Calculators`,
    },
    '/store': {
      title: `Digital Store — Philippine Apps, Ebooks & Templates | ${SITE_NAME}`,
      description:
        'Explore one-time-license web apps (ShiftCraft, Rentfolio, MedLedger, PLE QBank, Payroll Pro, Stats Pro), radiology PDF ebooks, and responsive website templates.',
      schemaType: 'CollectionPage',
      h1: 'The Idea Shelf PH Digital Store',
    },
    '/studyshelf': {
      title: `StudyShelf — PLE Question Bank, Radiology Ebooks & Research Tools | ${SITE_NAME}`,
      description:
        'Study tools and medical references for Philippine medical students, clerks, interns, and researchers: 1,935-item PLE QBank, Radiology Sketchbook, Phrasebook, and Stats Pro.',
      schemaType: 'CollectionPage',
      h1: 'StudyShelf — Medical & Research Tools',
    },
    '/businessshelf': {
      title: `BusinessShelf — PH Payroll, Clinic Roster, Rental & Physician Tax Apps | ${SITE_NAME}`,
      description:
        'Practical Philippine business and clinic web apps: MedLedger PH, ShiftCraft duty scheduler, Rentfolio property ledger, Payroll Pro, and clinic website templates.',
      schemaType: 'CollectionPage',
      h1: 'BusinessShelf — Philippine Clinic & Small-Business Apps',
    },
    '/pricing': {
      title: `Pricing & Credits — Pay-Per-Use via QR Ph & PayPal, No Subscription | ${SITE_NAME}`,
      description:
        'Start with 10 free eligible AI tool uses plus 77 permanently free PDF, image, calculator, and converter tools. Top up non-expiring credits from PHP 29 via GCash, Maya, QR Ph, or PayPal.',
      schemaType: 'WebPage',
      h1: 'Simple Pay-Per-Use Pricing & One-Time Licenses',
    },
    '/resources': {
      title: `Resources & Guides — Philippine Tax, PLE Review, Clinic & Landlord Playbooks | ${SITE_NAME}`,
      description:
        'Practical guides and tutorials for Filipino physicians, medical students, clinic managers, and landlords from The Idea Shelf PH.',
      schemaType: 'CollectionPage',
      h1: 'Resources & Practical Guides',
    },
    '/about': {
      title: `About The Idea Shelf PH — Practical Tools & Digital Products`,
      description:
        'Learn about The Idea Shelf PH: local-first browser utilities, Philippine calculators, medical education resources, and one-time-license web apps built for the Philippines and international users.',
      schemaType: 'AboutPage',
      h1: 'About The Idea Shelf PH',
    },
  };

  if (staticPages[cleanPath]) {
    const page = staticPages[cleanPath];
    const links =
      cleanPath === '/store'
        ? INITIAL_PRODUCTS.filter((p) => isIndexableProduct(p, overrides[p.id])).map((p) => ({
            href: `/products/${p.slug}`,
            label: `${p.name} (PHP ${p.pricePhp.toLocaleString()})`,
          }))
        : cleanPath === '/resources'
          ? publishedArticles.map((a) => ({ href: `/resources/${a.slug}`, label: a.title }))
          : cleanPath === '/tools'
            ? ALL_TOOLS.slice(0, 24).map((t) => ({ href: `/tools/${t.slug}`, label: t.name }))
            : [];

    return {
      title: page.title,
      description: page.description,
      canonicalPath: cleanPath,
      canonicalUrl: `${baseUrl}${cleanPath}`,
      ogType: 'website',
      ogImage: defaultOgImage,
      statusCode: 200,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': page.schemaType || 'CollectionPage',
            name: page.title,
            description: page.description,
            url: `${baseUrl}${cleanPath}`,
          },
          buildBreadcrumbList(baseUrl, [
            { name: 'Home', path: '/' },
            { name: page.h1, path: cleanPath },
          ]),
        ],
      },
      prerenderedHtml: renderPrerenderShell({
        h1: page.h1,
        subtitle: page.description,
        links,
      }),
    };
  }

  // Genuine HTTP 404 for unknown routes (prevents Soft 404s in Google Search Console)
  return {
    title: `Page Not Found (404) | ${SITE_NAME}`,
    description: 'The requested page could not be found on The Idea Shelf PH.',
    canonicalPath: cleanPath,
    canonicalUrl: `${baseUrl}${cleanPath}`,
    ogType: 'website',
    ogImage: defaultOgImage,
    noindex: true,
    isNotFound: true,
    statusCode: 404,
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name: 'Page Not Found',
      url: `${baseUrl}${cleanPath}`,
    },
    prerenderedHtml: renderPrerenderShell({
      h1: 'Page Not Found (404)',
      subtitle: 'The page you requested does not exist on The Idea Shelf PH.',
      links: [
        { href: '/', label: 'Return to Homepage' },
        { href: '/store', label: 'Browse Digital Store' },
        { href: '/tools', label: 'Explore 111 Online Tools' },
      ],
    }),
  };
}

export function injectSeoIntoHtml(
  html: string,
  meta: SeoPageMeta,
  verification?: VerificationConfig,
): string {
  const safeTitle = escapeHtmlAttr(meta.title);
  const safeDesc = escapeHtmlAttr(meta.description);
  const safeCanonical = escapeHtmlAttr(meta.canonicalUrl);
  const safeOgType = escapeHtmlAttr(meta.ogType);

  let out = html
    .replace(/<title>[\s\S]*?<\/title>/i, `<title>${safeTitle}</title>`)
    .replace(
      /<meta\s+name="description"[\s\S]*?\/>/i,
      `<meta name="description" content="${safeDesc}" />`,
    )
    .replace(
      /<meta\s+property="og:type"[\s\S]*?\/>/i,
      `<meta property="og:type" content="${safeOgType}" />`,
    )
    .replace(
      /<meta\s+property="og:title"[\s\S]*?\/>/i,
      `<meta property="og:title" content="${safeTitle}" />`,
    )
    .replace(
      /<meta\s+property="og:description"[\s\S]*?\/>/i,
      `<meta property="og:description" content="${safeDesc}" />`,
    )
    .replace(
      /<meta\s+name="twitter:title"[\s\S]*?\/>/i,
      `<meta name="twitter:title" content="${safeTitle}" />`,
    )
    .replace(
      /<meta\s+name="twitter:description"[\s\S]*?\/>/i,
      `<meta name="twitter:description" content="${safeDesc}" />`,
    )
    .replace(
      /<script\s+type="application\/ld\+json">[\s\S]*?<\/script>/i,
      `<script type="application/ld+json">${serializeJsonLd(meta.jsonLd)}</script>`,
    );

  const extraHeadTags: string[] = [
    `<link rel="canonical" href="${safeCanonical}" />`,
    `<meta property="og:url" content="${safeCanonical}" />`,
    `<meta property="og:locale" content="en_PH" />`,
  ];

  const googleToken = sanitizeVerificationToken(verification?.googleToken);
  if (googleToken) {
    extraHeadTags.push(`<meta name="google-site-verification" content="${escapeHtmlAttr(googleToken)}" />`);
  }
  const bingToken = sanitizeVerificationToken(verification?.bingToken);
  if (bingToken) {
    extraHeadTags.push(`<meta name="msvalidate.01" content="${escapeHtmlAttr(bingToken)}" />`);
  }

  if (meta.ogImage) {
    const safeImg = escapeHtmlAttr(meta.ogImage);
    extraHeadTags.push(`<meta property="og:image" content="${safeImg}" />`);
    extraHeadTags.push(`<meta property="og:image:width" content="1200" />`);
    extraHeadTags.push(`<meta property="og:image:height" content="630" />`);
    extraHeadTags.push(`<meta name="twitter:image" content="${safeImg}" />`);
  }
  if (meta.noindex) {
    extraHeadTags.push('<meta name="robots" content="noindex, nofollow" />');
  }

  out = out.replace(/<\/head>/i, `    ${extraHeadTags.join('\n    ')}\n  </head>`);

  // Inject server-side prerendered semantic snapshot into #root for crawlers & zero-JS scrapers
  if (meta.prerenderedHtml) {
    out = out.replace(/<div id="root"><\/div>/i, `<div id="root">${meta.prerenderedHtml}</div>`);
  }

  return out;
}

export function buildRobotsTxt(baseUrl: string, reqHost?: string): string {
  if (shouldNoIndexHost(reqHost, baseUrl)) {
    return 'User-agent: *\nDisallow: /\n';
  }
  // Note: /admin and /myshelf are intentionally NOT disallowed here so search engines
  // can crawl and process their `X-Robots-Tag: noindex, nofollow` & meta robots directives.
  // Private API endpoints and data routes remain disallowed and authenticated.
  return [
    'User-agent: *',
    'Allow: /',
    'Allow: /assets/',
    'Allow: /shelf/',
    'Allow: /previews/',
    'Disallow: /api/',
    `Sitemap: ${baseUrl}/sitemap.xml`,
    '',
  ].join('\n');
}

export interface SitemapEntry {
  path: string;
  lastmod: string;
  priority: string;
  changefreq: string;
}

/**
 * Returns a canonical 301 redirect target path when the incoming path is a
 * trailing-slash duplicate or a non-canonical tool/product ID alias.
 */
export function getCanonicalRedirectPath(rawPath: string): string | null {
  if (!rawPath || rawPath === '/') return null;
  // Strip trailing slash on non-root paths
  if (rawPath.length > 1 && rawPath.endsWith('/')) {
    const trimmed = rawPath.replace(/\/+$/, '') || '/';
    return getCanonicalRedirectPath(trimmed) || trimmed;
  }
  // Canonicalize /tools/:id -> /tools/:slug
  if (rawPath.startsWith('/tools/') && !rawPath.startsWith('/tools/category/')) {
    const seg = decodeURIComponent(rawPath.slice('/tools/'.length));
    const found = ALL_TOOLS.find((t) => t.id === seg || t.slug === seg);
    if (found && found.slug !== seg) {
      return `/tools/${found.slug}`;
    }
  }
  // Canonicalize /products/:id -> /products/:slug
  if (rawPath.startsWith('/products/')) {
    const seg = decodeURIComponent(rawPath.slice('/products/'.length));
    const found = INITIAL_PRODUCTS.find((p) => p.id === seg || p.slug === seg);
    if (found && found.slug !== seg) {
      return `/products/${found.slug}`;
    }
  }
  // Canonicalize legacy /med-board-qbank -> /ple (301 redirect)
  if (rawPath === '/med-board-qbank') {
    return '/ple';
  }
  if (rawPath === '/tools/gwa-calculator') {
    return '/tools/philippine-gwa-calculator';
  }
  return null;
}

export function getSitemapEntries(context: SeoResolveContext = {}, defaultLastmod = DEFAULT_LASTMOD): SitemapEntry[] {
  const overrides = context.seoConfig?.productOverrides || {};
  const configDate = (context.seoConfig?.updatedAt || '').slice(0, 10) || defaultLastmod;
  const publishedOnly = (context.publishedArticles || []).filter(
    (a) => a.status === 'published' && Boolean(a.slug),
  );
  const entries: SitemapEntry[] = [
    { path: '/', lastmod: configDate, priority: '1.0', changefreq: 'weekly' },
    { path: '/tools', lastmod: defaultLastmod, priority: '0.9', changefreq: 'weekly' },
    { path: '/store', lastmod: configDate, priority: '0.9', changefreq: 'weekly' },
    { path: '/studyshelf', lastmod: defaultLastmod, priority: '0.8', changefreq: 'weekly' },
    { path: '/businessshelf', lastmod: defaultLastmod, priority: '0.8', changefreq: 'weekly' },
    ...(publishedOnly.length > 0
      ? [{ path: '/resources', lastmod: configDate, priority: '0.8', changefreq: 'weekly' }]
      : []),
    { path: '/about', lastmod: defaultLastmod, priority: '0.6', changefreq: 'monthly' },
    { path: '/pricing', lastmod: defaultLastmod, priority: '0.7', changefreq: 'monthly' },
    { path: '/shiftcraft', lastmod: defaultLastmod, priority: '0.8', changefreq: 'weekly' },
    { path: '/rentfolio', lastmod: defaultLastmod, priority: '0.8', changefreq: 'weekly' },
    { path: '/payroll-pro', lastmod: defaultLastmod, priority: '0.8', changefreq: 'weekly' },
    { path: '/stats-pro', lastmod: defaultLastmod, priority: '0.8', changefreq: 'weekly' },
    { path: '/ple', lastmod: defaultLastmod, priority: '0.9', changefreq: 'weekly' },
    { path: '/ple/daily-quiz', lastmod: defaultLastmod, priority: '0.85', changefreq: 'daily' },
    ...QBANK_SUBJECTS.map((s) => ({
      path: `/ple/${s.id}`,
      lastmod: defaultLastmod,
      priority: '0.8',
      changefreq: 'monthly',
    })),
    { path: '/radphrase', lastmod: defaultLastmod, priority: '0.85', changefreq: 'monthly' },
    { path: '/radphrase/philhealth-rsp', lastmod: defaultLastmod, priority: '0.8', changefreq: 'monthly' },
    { path: '/medledger', lastmod: defaultLastmod, priority: '0.8', changefreq: 'weekly' },
  ];

  for (const cat of TOOL_CATEGORIES) {
    entries.push({
      path: `/tools/category/${cat.id}`,
      lastmod: defaultLastmod,
      priority: '0.8',
      changefreq: 'weekly',
    });
  }

  entries.push({
    path: '/id-picture',
    lastmod: defaultLastmod,
    priority: '0.9',
    changefreq: 'weekly',
  });
  for (const spec of ID_PICTURE_SPECS) {
    entries.push({
      path: `/id-picture/${spec.slug}`,
      lastmod: defaultLastmod,
      priority: '0.85',
      changefreq: 'monthly',
    });
  }

  for (const tool of ALL_TOOLS) {
    entries.push({
      path: `/tools/${tool.slug}`,
      lastmod: defaultLastmod,
      priority: tool.permanentlyFree ? '0.8' : '0.7',
      changefreq: 'monthly',
    });
  }

  for (const product of INITIAL_PRODUCTS) {
    const ov = overrides[product.id];
    if (!isIndexableProduct(product, ov)) continue;
    const slug = ov?.customSlug?.trim() || product.slug;
    entries.push({
      path: `/products/${slug}`,
      lastmod: configDate,
      priority: product.status === 'published' ? '0.9' : '0.7',
      changefreq: 'weekly',
    });
  }

  for (const article of context.publishedArticles || []) {
    if (article.status !== 'published' || !article.slug) continue;
    entries.push({
      path: `/resources/${article.slug}`,
      lastmod: (article.updatedAt || article.publishedAt || defaultLastmod).slice(0, 10),
      priority: '0.8',
      changefreq: 'monthly',
    });
  }

  // Health & Wellness section: hub, standards, 8 calculators, 8 supporting articles
  entries.push(
    { path: '/health', lastmod: '2027-01-01', priority: '0.9', changefreq: 'weekly' },
    { path: '/health/standards', lastmod: '2027-01-01', priority: '0.6', changefreq: 'monthly' },
  );
  for (const hTool of HEALTH_TOOLS) {
    entries.push({
      path: `/health/${hTool.slug}`,
      lastmod: '2027-01-01',
      priority: '0.8',
      changefreq: 'monthly',
    });
  }
  for (const hArticle of HEALTH_ARTICLES) {
    entries.push({
      path: `/health/articles/${hArticle.slug}`,
      lastmod: hArticle.updatedAt || '2027-01-01',
      priority: '0.7',
      changefreq: 'monthly',
    });
  }

  return entries;
}

export function buildSitemapXml(
  baseUrl: string,
  lastmod = DEFAULT_LASTMOD,
  context: SeoResolveContext = {},
): string {
  const entries = getSitemapEntries(context, lastmod);
  const urlsXml = entries
    .map(
      (e) =>
        `  <url>\n    <loc>${escapeXml(`${baseUrl}${e.path}`)}</loc>\n    <lastmod>${escapeXml(e.lastmod)}</lastmod>\n    <changefreq>${e.changefreq}</changefreq>\n    <priority>${e.priority}</priority>\n  </url>`,
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlsXml}\n</urlset>\n`;
}

export interface SeoAuditIssue {
  severity: 'error' | 'warning';
  code: string;
  target: string;
  message: string;
}

export interface SeoAuditReport {
  checkedAt: string;
  sitemapUrlCount: number;
  indexableProductsCount: number;
  excludedProductsCount: number;
  publishedArticlesCount: number;
  googleVerificationConfigured: boolean;
  bingVerificationConfigured: boolean;
  issues: SeoAuditIssue[];
}

/**
 * Deterministic technical SEO audit computed strictly from real codebase & Firestore data.
 * Never fabricates traffic, rankings, or indexing status.
 */
export function runSeoAudit(
  baseUrl: string,
  context: SeoResolveContext = {},
  verification?: VerificationConfig,
): SeoAuditReport {
  const issues: SeoAuditIssue[] = [];
  const overrides = context.seoConfig?.productOverrides || {};
  const toolIds = new Set(ALL_TOOLS.map((t) => t.id));
  const productIds = new Set(INITIAL_PRODUCTS.map((p) => p.id));
  const seenTitles = new Map<string, string>();
  const seenDescriptions = new Map<string, string>();

  let indexableProductsCount = 0;
  let excludedProductsCount = 0;

  for (const p of INITIAL_PRODUCTS) {
    const ov = overrides[p.id];
    const indexable = isIndexableProduct(p, ov);
    if (indexable) indexableProductsCount++;
    else excludedProductsCount++;

    const meta = resolveSeoMetadata(`/products/${p.slug}`, baseUrl, context);
    if (meta.title.length < 25 || meta.title.length > 72) {
      issues.push({
        severity: 'warning',
        code: 'TITLE_LENGTH',
        target: `/products/${p.slug}`,
        message: `SEO title is ${meta.title.length} chars (recommended 30–65 chars).`,
      });
    }
    if (meta.description.length < 70 || meta.description.length > 165) {
      issues.push({
        severity: 'warning',
        code: 'DESCRIPTION_LENGTH',
        target: `/products/${p.slug}`,
        message: `Meta description is ${meta.description.length} chars (recommended 100–160 chars).`,
      });
    }
    if (seenTitles.has(meta.title)) {
      issues.push({
        severity: 'error',
        code: 'DUPLICATE_TITLE',
        target: `/products/${p.slug}`,
        message: `Duplicate SEO title shared with ${seenTitles.get(meta.title)}.`,
      });
    } else {
      seenTitles.set(meta.title, `/products/${p.slug}`);
    }
    if (seenDescriptions.has(meta.description)) {
      issues.push({
        severity: 'error',
        code: 'DUPLICATE_DESCRIPTION',
        target: `/products/${p.slug}`,
        message: `Duplicate meta description shared with ${seenDescriptions.get(meta.description)}.`,
      });
    } else {
      seenDescriptions.set(meta.description, `/products/${p.slug}`);
    }
    if (!p.image && !ov?.ogImage) {
      issues.push({
        severity: 'warning',
        code: 'MISSING_OG_IMAGE',
        target: `/products/${p.slug}`,
        message: 'Product has no dedicated cover or OG image; falling back to default OG image.',
      });
    }
    for (const relId of p.relatedToolIds || []) {
      if (!toolIds.has(relId)) {
        issues.push({
          severity: 'error',
          code: 'BROKEN_INTERNAL_LINK',
          target: `/products/${p.slug}`,
          message: `relatedToolIds references unknown tool id "${relId}".`,
        });
      }
    }
  }

  for (const t of ALL_TOOLS) {
    for (const relId of t.relatedToolIds || []) {
      if (!toolIds.has(relId)) {
        issues.push({
          severity: 'error',
          code: 'BROKEN_INTERNAL_LINK',
          target: `/tools/${t.slug}`,
          message: `relatedToolIds references unknown tool id "${relId}".`,
        });
      }
    }
    for (const prodId of t.relatedProductIds || []) {
      if (!productIds.has(prodId)) {
        issues.push({
          severity: 'error',
          code: 'BROKEN_INTERNAL_LINK',
          target: `/tools/${t.slug}`,
          message: `relatedProductIds references unknown product id "${prodId}".`,
        });
      }
    }
  }

  const sitemapEntries = getSitemapEntries(context);
  return {
    checkedAt: new Date().toISOString(),
    sitemapUrlCount: sitemapEntries.length,
    indexableProductsCount,
    excludedProductsCount,
    publishedArticlesCount: (context.publishedArticles || []).filter((a) => a.status === 'published').length,
    googleVerificationConfigured: Boolean(sanitizeVerificationToken(verification?.googleToken)),
    bingVerificationConfigured: Boolean(sanitizeVerificationToken(verification?.bingToken)),
    issues,
  };
}

// ============================================================
// GOOGLE ANALYTICS 4 (GA4) & ADSENSE READINESS
// ============================================================
export function normalizeGaMeasurementId(raw?: string): string | null {
  const trimmed = (raw || '').trim();
  if (!trimmed || !/^G-[A-Z0-9]{6,20}$/i.test(trimmed)) return null;
  return trimmed.toUpperCase();
}

export function normalizeAdsenseClientId(raw?: string): string | null {
  const trimmed = (raw || '').trim().toLowerCase();
  if (!trimmed) return null;
  if (/^ca-pub-\d{10,20}$/.test(trimmed)) return trimmed;
  if (/^pub-\d{10,20}$/.test(trimmed)) return `ca-${trimmed}`;
  return null;
}

export function normalizeAdsenseSlotId(raw?: string): string | null {
  const trimmed = (raw || '').trim();
  if (!trimmed || !/^\d{6,20}$/.test(trimmed)) return null;
  return trimmed;
}

export function buildAdsTxt(rawAdsenseClientId?: string): string | null {
  const clientId = normalizeAdsenseClientId(rawAdsenseClientId);
  if (!clientId) return null;
  const pubId = clientId.replace(/^ca-/, '');
  return `google.com, ${pubId}, DIRECT, f08c47fec0942fa0\n`;
}

export interface MonetizationRuntimeConfig {
  gaId?: string;
  adsenseClientId?: string;
  adsenseSlotFreeTool?: string;
  adsenseSlotDirectory?: string;
  isAdFreeRoute?: boolean;
}

export function injectMonetizationScripts(
  html: string,
  config: MonetizationRuntimeConfig,
): string {
  const gaId = normalizeGaMeasurementId(config.gaId);
  const adsenseClientId = normalizeAdsenseClientId(config.adsenseClientId);
  const adsenseSlotFreeTool = normalizeAdsenseSlotId(config.adsenseSlotFreeTool);
  const adsenseSlotDirectory = normalizeAdsenseSlotId(config.adsenseSlotDirectory);

  const tags: string[] = [];

  if (gaId || adsenseClientId) {
    const runtimePayload = JSON.stringify({
      gaId,
      adsenseClientId: config.isAdFreeRoute ? null : adsenseClientId,
      adsenseSlots: {
        freeTool: adsenseSlotFreeTool,
        directory: adsenseSlotDirectory,
      },
    }).replace(/</g, '\\u003c');
    tags.push(`<script>window.__TIS_RUNTIME_CONFIG__=${runtimePayload};</script>`);
  }

  if (gaId) {
    const safeGa = escapeHtmlAttr(gaId);
    tags.push(`<script async src="https://www.googletagmanager.com/gtag/js?id=${safeGa}"></script>`);
    tags.push(
      `<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;gtag('js',new Date());gtag('config','${safeGa}',{send_page_view:false});</script>`,
    );
  }

  if (adsenseClientId && !config.isAdFreeRoute) {
    const safeClient = escapeHtmlAttr(adsenseClientId);
    tags.push(`<meta name="google-adsense-account" content="${safeClient}" />`);
    tags.push(
      `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${safeClient}" crossorigin="anonymous"></script>`,
    );
  }

  if (tags.length === 0) return html;
  return html.replace(/<\/head>/i, `    ${tags.join('\n    ')}\n  </head>`);
}
