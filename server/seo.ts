import { ALL_TOOLS } from '../src/data/tools.ts';
import { INITIAL_PRODUCTS } from '../src/data/products.ts';
import { POLICIES } from '../src/data/content.ts';
import { getSeoGuide, type SeoFaqItem } from '../src/data/seoGuides.ts';

export interface SeoPageMeta {
  title: string;
  description: string;
  canonicalPath: string;
  canonicalUrl: string;
  ogType: 'website' | 'article' | 'product' | 'book';
  ogImage?: string;
  noindex?: boolean;
  jsonLd: Record<string, unknown>;
}

const DEFAULT_FALLBACK_ORIGIN = 'https://theideashelfph.com';
const SITE_NAME = 'The Idea Shelf';

const APP_ROUTE_META: Record<
  string,
  { title: string; description: string; productId?: string }
> = {
  '/shiftcraft': {
    title: 'ShiftCraft — Clinic & Team Duty Roster Scheduler | The Idea Shelf',
    description:
      'Build rotating clinical and team shift schedules, track leaves, check fairness metrics, and print clean duty rosters. Free web trial + one-time QR Ph license.',
    productId: 'shiftcraft',
  },
  '/rentfolio': {
    title: 'Rentfolio — Philippine Rental Property & Submeter Manager | The Idea Shelf',
    description:
      'Manage tenants, leases, electricity and water submeter billing, and monthly rent ledgers for Philippine apartments and rental units. Free web trial available.',
    productId: 'rentfolio',
  },
  '/payroll-pro': {
    title: 'Philippine Salary & Payroll Pro — SSS, PhilHealth, Pag-IBIG & BIR | The Idea Shelf',
    description:
      'Multi-employee Philippine payroll calculator with editable statutory rate tables, 13th month pay tracking, batch payslips, and workbook exports.',
    productId: 'ph-salary-payroll-pro',
  },
  '/stats-pro': {
    title: 'Research Statistics Calculator Pro — ANOVA, t-Test, Chi-Square & APA Reports | The Idea Shelf',
    description:
      'Browser-based biostatistics and research calculator for Descriptive Stats, Welch t-test, One-Way ANOVA, Chi-Square, Mann-Whitney U, and APA summary tables.',
    productId: 'research-stats-pro',
  },
  '/med-board-qbank': {
    title: 'Philippine Medical Board Exam (PLE) Question Bank — 1,935 MCQs | The Idea Shelf',
    description:
      'Practice 1,935 original board-style Philippine Physician Licensure Exam (PLE) questions across all 12 PRC subjects with 180 free trial items and timed mock exams.',
    productId: 'med-board-qbank',
  },
  '/medledger': {
    title: 'MedLedger PH — Physician PF & BIR 2307 Tax Tracker | The Idea Shelf',
    description:
      'Track hospital and HMO professional fees, clinic expenses, Form 2307 creditable withholding taxes, and compare BIR 8% vs Graduated tax regimes for Philippine doctors.',
    productId: 'medledger',
  },
  '/templates': {
    title: 'Website Template Studio — Clinic, Dental & Airbnb Templates | The Idea Shelf',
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

export function resolveSeoMetadata(rawPath: string, baseUrl: string): SeoPageMeta {
  const cleanPath = (rawPath || '/').split('?')[0].replace(/\/+$/, '') || '/';

  // Non-indexable private/account routes
  if (cleanPath === '/admin' || cleanPath.startsWith('/admin/') || cleanPath === '/myshelf') {
    const isAdmin = cleanPath.startsWith('/admin');
    return {
      title: isAdmin ? `Admin Dashboard | ${SITE_NAME}` : `My Shelf | ${SITE_NAME}`,
      description: isAdmin
        ? 'Owner operations and administration dashboard for The Idea Shelf.'
        : 'Manage your saved tools, credits, licensed apps, and downloadable PDFs on The Idea Shelf.',
      canonicalPath: cleanPath,
      canonicalUrl: `${baseUrl}${cleanPath}`,
      ogType: 'website',
      noindex: true,
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        name: isAdmin ? 'Admin Dashboard' : 'My Shelf',
        url: `${baseUrl}${cleanPath}`,
      },
    };
  }

  // Tool detail: /tools/:slug
  if (cleanPath.startsWith('/tools/')) {
    const slug = decodeURIComponent(cleanPath.slice('/tools/'.length));
    const tool = ALL_TOOLS.find((t) => t.slug === slug || t.id === slug);
    if (tool) {
      const canonicalPath = `/tools/${tool.slug}`;
      const guide = getSeoGuide(tool.id) || getSeoGuide(tool.slug);
      const freeBadge = tool.permanentlyFree ? 'Free Online Tool' : 'Online Tool';
      const title = guide?.seoTitle || `${tool.name} — ${freeBadge} | ${SITE_NAME}`;
      const description =
        guide?.seoDescription ||
        (tool.statusNote ? `${tool.description} ${tool.statusNote}` : tool.description).slice(0, 160);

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
            : '3 complimentary trial uses, then pay-per-use credits',
        },
        publisher: {
          '@type': 'Organization',
          name: SITE_NAME,
          url: baseUrl,
        },
      };

      const faqNode = guide?.faqs?.length
        ? {
            '@type': 'FAQPage',
            mainEntity: guide.faqs.map((f: SeoFaqItem) => ({
              '@type': 'Question',
              name: f.question,
              acceptedAnswer: { '@type': 'Answer', text: f.answer },
            })),
          }
        : null;

      return {
        title,
        description,
        canonicalPath,
        canonicalUrl: `${baseUrl}${canonicalPath}`,
        ogType: 'website',
        jsonLd: faqNode
          ? { '@context': 'https://schema.org', '@graph': [appNode, faqNode] }
          : { '@context': 'https://schema.org', ...appNode },
      };
    }
  }

  // Product detail: /products/:slug
  if (cleanPath.startsWith('/products/')) {
    const slug = decodeURIComponent(cleanPath.slice('/products/'.length));
    const product = INITIAL_PRODUCTS.find((p) => p.slug === slug || p.id === slug);
    if (product) {
      const canonicalPath = `/products/${product.slug}`;
      const guide = getSeoGuide(product.id) || getSeoGuide(product.slug);
      const isEbook = product.category === 'Ebook' || product.category === 'Workbook';
      const title = guide?.seoTitle || `${product.name} (PHP ${product.pricePhp.toLocaleString()}) | ${SITE_NAME}`;
      const description =
        guide?.seoDescription || `${product.tagline} ${product.description}`.slice(0, 160);
      const ogImage = toAbsoluteUrl(baseUrl, product.image);

      const productNode: Record<string, unknown> = {
        '@type': isEbook ? 'Book' : 'SoftwareApplication',
        name: product.name,
        description: product.description,
        url: `${baseUrl}${canonicalPath}`,
        ...(ogImage ? { image: ogImage } : {}),
        ...(isEbook && product.pageCount ? { numberOfPages: product.pageCount, bookFormat: 'https://schema.org/EBook' } : {}),
        ...(!isEbook ? { applicationCategory: 'BusinessApplication', operatingSystem: 'Web' } : {}),
        offers: {
          '@type': 'Offer',
          price: String(product.pricePhp),
          priceCurrency: 'PHP',
          availability:
            product.status === 'published' ||
            product.hasAttachedFile ||
            Boolean(product.externalUrl)
              ? 'https://schema.org/InStock'
              : 'https://schema.org/PreOrder',
          url: `${baseUrl}${canonicalPath}`,
        },
      };

      const faqNode = guide?.faqs?.length
        ? {
            '@type': 'FAQPage',
            mainEntity: guide.faqs.map((f: SeoFaqItem) => ({
              '@type': 'Question',
              name: f.question,
              acceptedAnswer: { '@type': 'Answer', text: f.answer },
            })),
          }
        : null;

      return {
        title,
        description,
        canonicalPath,
        canonicalUrl: `${baseUrl}${canonicalPath}`,
        ogType: isEbook ? 'book' : 'product',
        ogImage,
        jsonLd: faqNode
          ? { '@context': 'https://schema.org', '@graph': [productNode, faqNode] }
          : { '@context': 'https://schema.org', ...productNode },
      };
    }
  }

  // Live app workspace routes
  const appMeta = APP_ROUTE_META[cleanPath] || (cleanPath.startsWith('/templates/') ? APP_ROUTE_META['/templates'] : null);
  if (appMeta) {
    const product = appMeta.productId ? INITIAL_PRODUCTS.find((p) => p.id === appMeta.productId) : null;
    const ogImage = toAbsoluteUrl(baseUrl, product?.image);
    return {
      title: appMeta.title,
      description: appMeta.description,
      canonicalPath: cleanPath,
      canonicalUrl: `${baseUrl}${cleanPath}`,
      ogType: 'website',
      ogImage,
      jsonLd: {
        '@context': 'https://schema.org',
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
    };
  }

  // Policy routes
  if (cleanPath.startsWith('/policy/')) {
    const key = cleanPath.slice('/policy/'.length);
    const policy = POLICIES[key];
    if (policy) {
      const desc = (policy.sections[0]?.body || `${policy.title} for The Idea Shelf.`).slice(0, 160);
      return {
        title: `${policy.title} | ${SITE_NAME}`,
        description: desc,
        canonicalPath: cleanPath,
        canonicalUrl: `${baseUrl}${cleanPath}`,
        ogType: 'article',
        jsonLd: {
          '@context': 'https://schema.org',
          '@type': 'WebPage',
          name: policy.title,
          url: `${baseUrl}${cleanPath}`,
        },
      };
    }
  }

  // Top-level directory pages
  const staticPages: Record<string, { title: string; description: string }> = {
    '/tools': {
      title: `All ${ALL_TOOLS.length} Online Tools & Philippine Calculators | ${SITE_NAME}`,
      description:
        'Browse 111 practical browser utilities: Philippine salary, 13th month pay, SSS/PhilHealth/BIR calculators, PDF & image tools, plagiarism & AI writing checker, and converters.',
    },
    '/store': {
      title: `Digital Store — Philippine Apps, Ebooks & Templates | ${SITE_NAME}`,
      description:
        'Explore one-time-license web apps (ShiftCraft, Rentfolio, MedLedger, PLE QBank, Payroll Pro, Stats Pro), radiology PDF ebooks, and responsive website templates.',
    },
    '/studyshelf': {
      title: `StudyShelf — PLE Question Bank, Radiology Ebooks & Research Tools | ${SITE_NAME}`,
      description:
        'Study tools and medical references for Philippine medical students, clerks, interns, and researchers: 1,935-item PLE QBank, Radiology Sketchbook, Phrasebook, and Stats Pro.',
    },
    '/businessshelf': {
      title: `BusinessShelf — PH Payroll, Clinic Roster, Rental & Physician Tax Apps | ${SITE_NAME}`,
      description:
        'Practical Philippine business and clinic web apps: MedLedger PH, ShiftCraft duty scheduler, Rentfolio property ledger, Payroll Pro, and clinic website templates.',
    },
    '/pricing': {
      title: `Pricing & Credits — Pay-Per-Use via QR Ph, No Subscription | ${SITE_NAME}`,
      description:
        'Start with 3 free eligible tool uses plus dozens of permanently free tools. Top up non-expiring credits from PHP 29 via GCash, Maya, or QR Ph.',
    },
  };

  if (staticPages[cleanPath]) {
    const page = staticPages[cleanPath];
    return {
      title: page.title,
      description: page.description,
      canonicalPath: cleanPath,
      canonicalUrl: `${baseUrl}${cleanPath}`,
      ogType: 'website',
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: page.title,
        description: page.description,
        url: `${baseUrl}${cleanPath}`,
      },
    };
  }

  // Homepage default
  return {
    title: 'The Idea Shelf – Useful Philippine Tools, Calculators & Digital Products',
    description:
      'Practical browser utilities, Philippine salary & BIR calculators, free plagiarism & AI writing checker, medical board QBank, and downloadable PDF ebooks.',
    canonicalPath: '/',
    canonicalUrl: `${baseUrl}/`,
    ogType: 'website',
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'Organization',
          name: SITE_NAME,
          url: baseUrl,
          description:
            'Online utility tools, Philippine calculators, AI-powered productivity services, and downloadable digital products for work, study, and everyday life.',
          areaServed: ['PH', 'Worldwide'],
        },
        {
          '@type': 'WebSite',
          name: SITE_NAME,
          url: baseUrl,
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
  };
}

export function injectSeoIntoHtml(html: string, meta: SeoPageMeta): string {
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
  ];
  if (meta.ogImage) {
    const safeImg = escapeHtmlAttr(meta.ogImage);
    extraHeadTags.push(`<meta property="og:image" content="${safeImg}" />`);
    extraHeadTags.push(`<meta name="twitter:image" content="${safeImg}" />`);
  }
  if (meta.noindex) {
    extraHeadTags.push('<meta name="robots" content="noindex, nofollow" />');
  }

  out = out.replace(/<\/head>/i, `    ${extraHeadTags.join('\n    ')}\n  </head>`);
  return out;
}

export function buildRobotsTxt(baseUrl: string, reqHost?: string): string {
  if (shouldNoIndexHost(reqHost, baseUrl)) {
    return 'User-agent: *\nDisallow: /\n';
  }
  return [
    'User-agent: *',
    'Allow: /',
    'Disallow: /admin',
    'Disallow: /myshelf',
    'Disallow: /api/',
    `Sitemap: ${baseUrl}/sitemap.xml`,
    '',
  ].join('\n');
}

export function buildSitemapXml(baseUrl: string, lastmod = new Date().toISOString().slice(0, 10)): string {
  const entries: Array<{ path: string; priority: string; changefreq: string }> = [
    { path: '/', priority: '1.0', changefreq: 'weekly' },
    { path: '/tools', priority: '0.9', changefreq: 'weekly' },
    { path: '/store', priority: '0.9', changefreq: 'weekly' },
    { path: '/studyshelf', priority: '0.8', changefreq: 'weekly' },
    { path: '/businessshelf', priority: '0.8', changefreq: 'weekly' },
    { path: '/pricing', priority: '0.7', changefreq: 'monthly' },
    { path: '/shiftcraft', priority: '0.8', changefreq: 'weekly' },
    { path: '/rentfolio', priority: '0.8', changefreq: 'weekly' },
    { path: '/payroll-pro', priority: '0.8', changefreq: 'weekly' },
    { path: '/stats-pro', priority: '0.8', changefreq: 'weekly' },
    { path: '/med-board-qbank', priority: '0.8', changefreq: 'weekly' },
    { path: '/medledger', priority: '0.8', changefreq: 'weekly' },
  ];

  for (const tool of ALL_TOOLS) {
    entries.push({
      path: `/tools/${tool.slug}`,
      priority: tool.permanentlyFree ? '0.8' : '0.7',
      changefreq: 'monthly',
    });
  }

  for (const product of INITIAL_PRODUCTS) {
    entries.push({
      path: `/products/${product.slug}`,
      priority: product.status === 'published' ? '0.8' : '0.6',
      changefreq: 'weekly',
    });
  }

  const urlsXml = entries
    .map(
      (e) =>
        `  <url>\n    <loc>${escapeXml(`${baseUrl}${e.path}`)}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <changefreq>${e.changefreq}</changefreq>\n    <priority>${e.priority}</priority>\n  </url>`,
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlsXml}\n</urlset>\n`;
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

