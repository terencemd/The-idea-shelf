import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  ChevronDown,
  Download,
  ExternalLink,
  FileText,
  LayoutGrid,
  List,
  Lock,
  Menu,
  Moon,
  Play,
  Search,
  Sun,
  X,
} from 'lucide-react';
import {
  addDoc,
  ADMIN_EMAIL,
  auth,
  collection,
  db,
  doc,
  getDoc,
  handleFirestoreError,
  onAuthStateChanged,
  OperationType,
  setDoc,
  signInWithGoogle,
  signOutUser,
  testFirestoreConnection,
  updateDoc,
  type User,
} from './lib/firebase';
import type {
  AppView,
  Article,
  DigitalProduct,
  LicensedProductId,
  ProductEntitlement,
  ToolCategoryId,
  ToolDefinition,
} from './lib/types';
import { CATEGORY_THEMES } from './lib/assetRegistry';
import { ALL_TOOLS, TOOL_CATEGORIES } from './data/tools';
import { INITIAL_PRODUCTS } from './data/products';
import { CREDIT_PACKAGES, HOMEPAGE_FAQS, POLICIES } from './data/content';
import { BrandLogo } from './components/Logo';
import { CategoryIcon, ProductIllustration, ToolIcon } from './components/ShelfAssets';
import { ShelfAssistant } from './components/ShelfAssistant';
import { PaywallModal } from './components/PaywallModal';
import { SoftwareLicenseModal } from './components/SoftwareLicenseModal';
import type { TemplateId } from './components/templates/types';
import { ProductReviewsSection } from './components/ProductReviewsSection';
import { NarratedTutorialPlayer, TutorialVideoModal } from './components/NarratedTutorialPlayer';
import {
  DIGITAL_STORE_OVERVIEW_TUTORIAL,
  getProductTutorial,
  type ProductTutorial,
} from './data/productTutorials';

// Code-split heavy workspaces & admin views to keep initial bundle lean (Core Web Vitals: LCP / INP)
const ToolRunner = lazy(() => import('./components/ToolRunner').then((m) => ({ default: m.ToolRunner })));
const MyShelfView = lazy(() => import('./components/MyShelfView').then((m) => ({ default: m.MyShelfView })));
const AdminDashboard = lazy(() => import('./components/AdminDashboard').then((m) => ({ default: m.AdminDashboard })));
const ShiftCraftApp = lazy(() => import('./components/shiftcraft/ShiftCraftApp').then((m) => ({ default: m.ShiftCraftApp })));
const RentfolioApp = lazy(() => import('./components/rentfolio/RentfolioApp').then((m) => ({ default: m.RentfolioApp })));
const PayrollProApp = lazy(() => import('./components/payroll/PayrollProApp').then((m) => ({ default: m.PayrollProApp })));
const StatsProApp = lazy(() => import('./components/stats/StatsProApp').then((m) => ({ default: m.StatsProApp })));
const MedBoardQBankApp = lazy(() => import('./components/qbank/MedBoardQBankApp').then((m) => ({ default: m.MedBoardQBankApp })));
const MedLedgerApp = lazy(() => import('./components/medledger/MedLedgerApp').then((m) => ({ default: m.MedLedgerApp })));
const TemplateStudioApp = lazy(() => import('./components/templates/TemplateStudioApp').then((m) => ({ default: m.TemplateStudioApp })));
const ResourcesView = lazy(() => import('./components/ResourcesView').then((m) => ({ default: m.ResourcesView })));
const AboutView = lazy(() => import('./components/AboutView').then((m) => ({ default: m.AboutView })));
const HealthSectionView = lazy(() =>
  import('./components/health/HealthSectionView').then((m) => ({ default: m.HealthSectionView })),
);
import { AdSlot } from './components/AdSlot';
import { SeoGuideSection } from './components/SeoGuideSection';
import { getSeoGuide } from './data/seoGuides';
import { ToolBreadcrumbs, ToolRichContentSection } from './components/ToolRichContentSection';
import { CategoryPageView } from './components/CategoryPageView';
import { IdPictureClusterView } from './components/IdPictureClusterView';
import { PleFunnelView } from './components/PleFunnelView';
import { RadPhraseMoatView } from './components/RadPhraseMoatView';
import { OrderStatusView } from './components/OrderStatusView';
const CalculatorWorkspace = lazy(() =>
  import('./components/tools/CalculatorTools').then((m) => ({ default: m.CalculatorWorkspace })),
);
import { getCategorySeoContent, getToolRichContent } from './data/toolContent';
import { ID_PICTURE_HUB_SEO, getIdPictureSpec, type IdPicturePresetConfig } from './data/idPictureSpecs';
import { QBANK_SUBJECTS, QBANK_TOTAL_QUESTIONS } from './data/qbankIndex';
import {
  HEALTH_HUB_SEO,
  HEALTH_STANDARDS_SEO,
  HEALTH_TOOLS,
  getHealthArticle,
  getHealthTool,
} from './data/health/healthCatalog';
import {
  trackCreditPackClicked,
  trackEmailCaptured,
  trackEvent,
  trackFileDownload,
  trackPageView,
  trackProductFreeTrialStarted,
  trackSelectItem,
  trackSignUp,
  trackToolCompleted,
  trackToolStarted,
  trackViewItem,
} from './lib/analytics';

const HERO_SHORTCUTS: Array<{ label: string; toolId: string }> = [
  { label: 'Merge PDF', toolId: 'merge-pdf' },
  { label: 'Make an ID photo', toolId: 'id-picture-maker' },
  { label: 'Check grammar', toolId: 'grammar-checker' },
  { label: 'Calculate salary', toolId: 'philippine-salary-calculator' },
  { label: 'Create a QR code', toolId: 'qr-code-generator' },
];

const POPULAR_TOOL_IDS = [
  'merge-pdf',
  'id-picture-maker',
  'philippine-salary-calculator',
  'grammar-checker',
  'english-to-tagalog',
  'qr-code-generator',
  'compress-pdf',
  'apa-citation-generator',
  'research-statistics-calculator',
  'electricity-submeter-calculator',
  'resume-builder',
  'image-compressor',
];

const CURATED_FREE_TOOL_IDS = [
  'word-counter',
  'text-to-speech',
  'philippine-gwa-calculator',
  'sample-size-calculator',
  'sss-contribution-calculator',
  '13th-month-pay-calculator',
  'loan-amortization-calculator',
  'currency-converter',
  'bill-splitter',
  'age-calculator',
  'profit-margin-calculator',
  'password-generator',
];

const FEATURED_PRODUCT_IDS = [
  'med-board-qbank',
  'shiftcraft',
  'rentfolio',
  'ph-salary-payroll-pro',
  'research-stats-pro',
  'radphrase-studio',
];

function searchMatch(
  query: string,
  item: { name: string; description: string; keywords?: string[]; tagalogKeywords?: string[]; category?: string },
) {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const hay = [
    item.name,
    item.description,
    item.category || '',
    ...(item.keywords || []),
    ...(item.tagalogKeywords || []),
  ]
    .join(' ')
    .toLowerCase();
  return q.split(/\s+/).every((part) => hay.includes(part));
}

function isLiveSoftwareProduct(p: DigitalProduct) {
  return Boolean(
    p.externalUrl ||
      p.id === 'shiftcraft' ||
      p.id === 'rentfolio' ||
      p.id === 'ph-salary-payroll-pro' ||
      p.id === 'research-stats-pro' ||
      p.id === 'med-board-qbank',
  );
}

function isPublishedAttachedEbook(p: DigitalProduct) {
  return p.status === 'published' && Boolean(p.hasAttachedFile);
}

interface ParsedUrlRoute {
  view: AppView;
  tool: ToolDefinition | null;
  product: DigitalProduct | null;
  templateId: TemplateId;
  policyKey: string;
  articleSlug: string | null;
  categoryId: ToolCategoryId | null;
  idSpecSlug: string | null;
  pleSubjectId: string | null;
  healthSlug: string | null;
  orderRef: string | null;
}

function parseUrlRoute(pathname: string, hash: string): ParsedUrlRoute {
  const cleanPath = (pathname || '/').replace(/\/+$/, '') || '/';
  const fallback: ParsedUrlRoute = {
    view: 'home',
    tool: null,
    product: null,
    templateId: 'clinic-website-template',
    policyKey: 'privacy',
    articleSlug: null,
    categoryId: null,
    idSpecSlug: null,
    pleSubjectId: null,
    healthSlug: null,
    orderRef: null,
  };

  // Health & Wellness section: /health, /health/standards, /health/articles/:slug, /health/:slug
  if (cleanPath === '/health') {
    return { ...fallback, view: 'health-hub' };
  }
  if (cleanPath === '/health/standards') {
    return { ...fallback, view: 'health-standards' };
  }
  if (cleanPath.startsWith('/health/articles/')) {
    const slug = decodeURIComponent(cleanPath.slice('/health/articles/'.length)).toLowerCase();
    const article = getHealthArticle(slug);
    if (article) return { ...fallback, view: 'health-article', healthSlug: article.slug };
    return { ...fallback, view: 'health-hub' };
  }
  if (cleanPath.startsWith('/health/')) {
    const slug = decodeURIComponent(cleanPath.slice('/health/'.length)).toLowerCase();
    const tool = getHealthTool(slug);
    if (tool) return { ...fallback, view: 'health-tool', healthSlug: tool.slug };
    return { ...fallback, view: 'health-hub' };
  }

  // Embeddable calculator widgets: /embed/:tool
  if (cleanPath.startsWith('/embed/')) {
    const rawSlug = decodeURIComponent(cleanPath.slice('/embed/'.length)).toLowerCase();
    const normalized = rawSlug === 'gwa-calculator' ? 'philippine-gwa-calculator' : rawSlug;
    const found = ALL_TOOLS.find((t) => t.slug === normalized || t.id === normalized);
    if (found) return { ...fallback, view: 'embed-tool', tool: found };
  }

  // Order status page: /orders or /orders/:ref
  if (cleanPath === '/orders' || cleanPath.startsWith('/orders/')) {
    const ref = cleanPath.startsWith('/orders/') ? decodeURIComponent(cleanPath.slice('/orders/'.length)) : '';
    return { ...fallback, view: 'order-status', orderRef: ref };
  }

  // RadPhrase moat pages: /radphrase and /radphrase/philhealth-rsp
  if (cleanPath === '/radphrase') {
    return { ...fallback, view: 'radphrase' };
  }
  if (cleanPath === '/radphrase/philhealth-rsp') {
    return { ...fallback, view: 'radphrase-philhealth-rsp' };
  }

  // PLE Funnel: /ple, /ple/daily-quiz, /ple/practice, /ple/:subject
  if (cleanPath === '/ple') {
    return { ...fallback, view: 'ple-hub' };
  }
  if (cleanPath === '/ple/daily-quiz') {
    return { ...fallback, view: 'ple-daily-quiz' };
  }
  if (cleanPath === '/ple/practice') {
    return { ...fallback, view: 'med-board-qbank' };
  }
  if (cleanPath.startsWith('/ple/')) {
    const subj = decodeURIComponent(cleanPath.slice('/ple/'.length)).toLowerCase();
    const matched = QBANK_SUBJECTS.find((s) => s.id === subj);
    if (matched) return { ...fallback, view: 'ple-subject', pleSubjectId: matched.id };
    return { ...fallback, view: 'ple-hub' };
  }

  // ID Picture Hub & 6 Requirement Subpages
  if (cleanPath === '/id-picture') {
    return { ...fallback, view: 'id-picture-hub' };
  }
  if (cleanPath.startsWith('/id-picture/')) {
    const slug = decodeURIComponent(cleanPath.slice('/id-picture/'.length)).toLowerCase();
    const spec = getIdPictureSpec(slug);
    if (spec) return { ...fallback, view: 'id-picture-spec', idSpecSlug: spec.slug };
    return { ...fallback, view: 'id-picture-hub' };
  }

  // Tool category: /tools/category/:category
  if (cleanPath.startsWith('/tools/category/')) {
    const rawCat = decodeURIComponent(cleanPath.slice('/tools/category/'.length));
    const matchedCat = TOOL_CATEGORIES.find((c) => c.id === rawCat);
    if (matchedCat) return { ...fallback, view: 'tool-category', categoryId: matchedCat.id };
    return { ...fallback, view: 'tools' };
  }

  // Tool detail: /tools/:slug
  if (cleanPath.startsWith('/tools/')) {
    const slug = decodeURIComponent(cleanPath.slice('/tools/'.length));
    const found = ALL_TOOLS.find((t) => t.slug === slug || t.id === slug);
    if (found) return { ...fallback, view: 'tool-detail', tool: found };
    return { ...fallback, view: 'tools' };
  }

  // Product detail: /products/:slug
  if (cleanPath.startsWith('/products/')) {
    const slug = decodeURIComponent(cleanPath.slice('/products/'.length));
    const found = INITIAL_PRODUCTS.find((p) => p.slug === slug || p.id === slug);
    if (found) return { ...fallback, view: 'product-detail', product: found };
    return { ...fallback, view: 'store' };
  }

  // Resource article detail: /resources/:slug
  if (cleanPath.startsWith('/resources/')) {
    const slug = decodeURIComponent(cleanPath.slice('/resources/'.length));
    if (slug) return { ...fallback, view: 'article-detail', articleSlug: slug };
    return { ...fallback, view: 'resources' };
  }

  // Template studio: /templates or /templates/:id
  if (cleanPath === '/templates' || cleanPath.startsWith('/templates/')) {
    const id = cleanPath.startsWith('/templates/') ? cleanPath.slice('/templates/'.length) : '';
    const templateId: TemplateId =
      id === 'airbnb-website-template' || id === 'airbnb-template'
        ? 'airbnb-website-template'
        : id === 'dental-studio-template' || id === 'dental-template'
          ? 'dental-studio-template'
          : 'clinic-website-template';
    return { ...fallback, view: 'templates', templateId };
  }

  // Policy pages: /policy/:key
  if (cleanPath.startsWith('/policy/')) {
    const key = cleanPath.slice('/policy/'.length);
    return { ...fallback, view: 'policy', policyKey: POLICIES[key] ? key : 'privacy' };
  }

  const directViewMap: Record<string, AppView> = {
    '/tools': 'tools',
    '/store': 'store',
    '/studyshelf': 'studyshelf',
    '/businessshelf': 'businessshelf',
    '/pricing': 'pricing',
    '/resources': 'resources',
    '/about': 'about',
    '/myshelf': 'myshelf',
    '/admin': 'admin',
    '/shiftcraft': 'shiftcraft',
    '/rentfolio': 'rentfolio',
    '/payroll-pro': 'payroll-pro',
    '/stats-pro': 'stats-pro',
    '/med-board-qbank': 'ple-hub',
    '/medledger': 'medledger',
  };
  if (directViewMap[cleanPath]) {
    return { ...fallback, view: directViewMap[cleanPath] };
  }

  // Legacy hash fallback compatibility
  if (hash === '#shiftcraft') return { ...fallback, view: 'shiftcraft' };
  if (hash === '#rentfolio') return { ...fallback, view: 'rentfolio' };
  if (hash === '#payroll-pro') return { ...fallback, view: 'payroll-pro' };
  if (hash === '#stats-pro') return { ...fallback, view: 'stats-pro' };
  if (hash === '#med-board-qbank') return { ...fallback, view: 'ple-hub' };
  if (hash === '#medledger') return { ...fallback, view: 'medledger' };
  if (hash === '#airbnb-template') return { ...fallback, view: 'templates', templateId: 'airbnb-website-template' };
  if (hash === '#dental-template') return { ...fallback, view: 'templates', templateId: 'dental-studio-template' };
  if (hash === '#clinic-template') return { ...fallback, view: 'templates', templateId: 'clinic-website-template' };

  return fallback;
}

function getPathForView(
  next: AppView,
  templateId: TemplateId,
  policyKey: string,
  articleSlug?: string | null,
  categoryId?: ToolCategoryId | null,
  idSpecSlug?: string | null,
  pleSubjectId?: string | null,
  healthSlug?: string | null,
): string {
  switch (next) {
    case 'home':
      return '/';
    case 'tools':
      return '/tools';
    case 'tool-category':
      return categoryId ? `/tools/category/${categoryId}` : '/tools';
    case 'id-picture-hub':
      return '/id-picture';
    case 'id-picture-spec':
      return idSpecSlug ? `/id-picture/${idSpecSlug}` : '/id-picture';
    case 'ple-hub':
      return '/ple';
    case 'ple-daily-quiz':
      return '/ple/daily-quiz';
    case 'ple-subject':
      return pleSubjectId ? `/ple/${pleSubjectId}` : '/ple';
    case 'radphrase':
      return '/radphrase';
    case 'radphrase-philhealth-rsp':
      return '/radphrase/philhealth-rsp';
    case 'health-hub':
      return '/health';
    case 'health-standards':
      return '/health/standards';
    case 'health-tool':
      return healthSlug ? `/health/${healthSlug}` : '/health';
    case 'health-article':
      return healthSlug ? `/health/articles/${healthSlug}` : '/health';
    case 'store':
      return '/store';
    case 'studyshelf':
      return '/studyshelf';
    case 'businessshelf':
      return '/businessshelf';
    case 'pricing':
      return '/pricing';
    case 'resources':
      return '/resources';
    case 'article-detail':
      return articleSlug ? `/resources/${articleSlug}` : '/resources';
    case 'about':
      return '/about';
    case 'myshelf':
      return '/myshelf';
    case 'admin':
      return '/admin';
    case 'shiftcraft':
      return '/shiftcraft';
    case 'rentfolio':
      return '/rentfolio';
    case 'payroll-pro':
      return '/payroll-pro';
    case 'stats-pro':
      return '/stats-pro';
    case 'med-board-qbank':
      return '/ple/practice';
    case 'medledger':
      return '/medledger';
    case 'templates':
      return `/templates/${templateId}`;
    case 'policy':
      return `/policy/${policyKey || 'privacy'}`;
    default:
      return '/';
  }
}

export default function App() {
  const initialRoute = useMemo(
    () =>
      typeof window === 'undefined'
        ? parseUrlRoute('/', '')
        : parseUrlRoute(window.location.pathname, window.location.hash),
    [],
  );

  const [dark, setDark] = useState(false);
  const [activeTemplateId, setActiveTemplateId] = useState<TemplateId>(initialRoute.templateId);
  const [view, setView] = useState<AppView>(initialRoute.view);
  const [selectedTool, setSelectedTool] = useState<ToolDefinition | null>(initialRoute.tool);
  const [selectedProduct, setSelectedProduct] = useState<DigitalProduct | null>(initialRoute.product);
  const [activePolicyKey, setActivePolicyKey] = useState<string>(initialRoute.policyKey);
  const [activeArticleSlug, setActiveArticleSlug] = useState<string | null>(initialRoute.articleSlug);
  const [activeCategoryId, setActiveCategoryId] = useState<ToolCategoryId | null>(initialRoute.categoryId);
  const [activeIdSpecSlug, setActiveIdSpecSlug] = useState<string | null>(initialRoute.idSpecSlug);
  const [activePleSubjectId, setActivePleSubjectId] = useState<string | null>(initialRoute.pleSubjectId);
  const [activeHealthSlug, setActiveHealthSlug] = useState<string | null>(initialRoute.healthSlug);
  const [activeOrderRef, setActiveOrderRef] = useState<string>(initialRoute.orderRef || '');
  const [publishedArticles, setPublishedArticles] = useState<Article[]>([]);
  const [articlesLoading, setArticlesLoading] = useState(false);

  // Navigation & Search
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toolsMegaOpen, setToolsMegaOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [headerSearchOpen, setHeaderSearchOpen] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<ToolCategoryId | 'all' | 'free'>('all');
  const [freeToolsTab, setFreeToolsTab] = useState<ToolCategoryId | 'all'>('all');
  const [directoryLayout, setDirectoryLayout] = useState<'grid' | 'list'>('grid');
  const [storeFilter, setStoreFilter] = useState<string>('all');
  const searchBoxRef = useRef<HTMLDivElement | null>(null);
  const megaMenuRef = useRef<HTMLDivElement | null>(null);
  const headerSearchInputRef = useRef<HTMLInputElement | null>(null);

  // Auth & User State
  const [user, setUser] = useState<User | null>(null);
  const [freeUsesRemaining, setFreeUsesRemaining] = useState<number>(10);
  const [guestToken, setGuestToken] = useState<string | null>(null);
  const [creditBalance, setCreditBalance] = useState<number>(0);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [recentTools, setRecentTools] = useState<string[]>([]);
  const [wishlist, setWishlist] = useState<string[]>([]);

  // Modals, Ebook Licensing & Newsletter
  const [paywallOpen, setPaywallOpen] = useState(false);
  const [paywallPackageId, setPaywallPackageId] = useState<string>('plus');
  const [ebookLicenseModalOpen, setEbookLicenseModalOpen] = useState(false);
  const [activeTutorialModal, setActiveTutorialModal] = useState<ProductTutorial | null>(null);
  const [selectedEbookEntitlement, setSelectedEbookEntitlement] = useState<ProductEntitlement | null>(null);
  const [ebookDownloading, setEbookDownloading] = useState(false);
  const [ebookDownloadError, setEbookDownloadError] = useState<string | null>(null);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterMsg, setNewsletterMsg] = useState<string | null>(null);

  // Sync dark mode class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
  }, [dark]);

  // Close popovers on outside click / Escape
  useEffect(() => {
    const handlePointer = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
      if (megaMenuRef.current && !megaMenuRef.current.contains(e.target as Node)) {
        setToolsMegaOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSearchOpen(false);
        setToolsMegaOpen(false);
        setHeaderSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointer);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handlePointer);
      document.removeEventListener('keydown', handleKey);
    };
  }, []);

  useEffect(() => {
    if (headerSearchOpen) {
      headerSearchInputRef.current?.focus();
    }
  }, [headerSearchOpen]);

  // Boot Firestore connectivity check + Guest session + Auth listener
  useEffect(() => {
    testFirestoreConnection();

    fetch('/api/session/guest')
      .then((r) => r.json())
      .then((d) => {
        if (typeof d.freeUsesRemaining === 'number') setFreeUsesRemaining(d.freeUsesRemaining);
        if (typeof d.guestToken === 'string') setGuestToken(d.guestToken);
      })
      .catch(() => {});

    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      setUser(fbUser);
      if (!fbUser) return;
      try {
        const ref = doc(db, 'users', fbUser.uid);
        const snap = await getDoc(ref);
        if (snap.exists()) {
          const data = snap.data();
          setCreditBalance(typeof data.creditBalance === 'number' ? data.creditBalance : 0);
          setFreeUsesRemaining(typeof data.freeUsesRemaining === 'number' ? data.freeUsesRemaining : 10);
          setFavorites(Array.isArray(data.favorites) ? data.favorites : []);
          setRecentTools(Array.isArray(data.recentTools) ? data.recentTools : []);
          setWishlist(Array.isArray(data.wishlist) ? data.wishlist : []);
        } else if (fbUser.emailVerified) {
          const now = new Date().toISOString();
          await setDoc(ref, {
            uid: fbUser.uid,
            displayName: (fbUser.displayName || '').slice(0, 120),
            email: (fbUser.email || '').slice(0, 200),
            role: 'customer',
            creditBalance: 0,
            freeUsesRemaining: 10,
            favorites: [],
            recentTools: [],
            wishlist: [],
            language: 'en',
            createdAt: now,
            updatedAt: now,
          });
        }
      } catch (err) {
        try {
          handleFirestoreError(err, OperationType.GET, `users/${fbUser.uid}`);
        } catch {
          // Graceful non-blocking read error on initial profile sync
        }
      }
    });
    return unsub;
  }, []);

  const pushUrlPath = (targetPath: string) => {
    if (typeof window === 'undefined') return;
    if (window.location.pathname !== targetPath || window.location.hash) {
      window.history.pushState(null, '', targetPath);
    }
  };

  // Support browser Back/Forward across all clean paths
  useEffect(() => {
    const onPopState = () => {
      const parsed = parseUrlRoute(window.location.pathname, window.location.hash);
      setView(parsed.view);
      setSelectedTool(parsed.tool);
      setSelectedProduct(parsed.product);
      setActiveTemplateId(parsed.templateId);
      setActivePolicyKey(parsed.policyKey);
      setActiveArticleSlug(parsed.articleSlug);
      setActiveCategoryId(parsed.categoryId);
      setActiveIdSpecSlug(parsed.idSpecSlug);
      setActivePleSubjectId(parsed.pleSubjectId);
      setActiveHealthSlug(parsed.healthSlug);
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Load published articles when visiting Resources / Article views
  useEffect(() => {
    if (view !== 'resources' && view !== 'article-detail') return;
    let active = true;
    setArticlesLoading(true);
    fetch('/api/articles')
      .then((r) => (r.ok ? r.json() : { articles: [] }))
      .then((data) => {
        if (active && Array.isArray(data.articles)) {
          setPublishedArticles(data.articles as Article[]);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setArticlesLoading(false);
      });
    return () => {
      active = false;
    };
  }, [view]);

  // Keep document.title, description, and canonical link synced during SPA navigation
  useEffect(() => {
    if (typeof document === 'undefined' || typeof window === 'undefined') return;
    let title = 'The Idea Shelf PH – Useful Philippine Tools, Calculators & Digital Products';
    let description =
      'Practical browser utilities, Philippine salary & BIR calculators, free plagiarism & AI writing checker, medical board PLE QBank, and downloadable PDF ebooks.';
    let canonicalPath = getPathForView(
      view,
      activeTemplateId,
      activePolicyKey,
      activeArticleSlug,
      activeCategoryId,
      activeIdSpecSlug,
      activePleSubjectId,
      activeHealthSlug,
    );

    if (view === 'tool-detail' && selectedTool) {
      const rich = getToolRichContent(selectedTool.slug);
      const guide = getSeoGuide(selectedTool.id) || getSeoGuide(selectedTool.slug);
      title =
        rich?.seoTitle ||
        guide?.seoTitle ||
        `${selectedTool.name} — ${selectedTool.permanentlyFree ? 'Free Online Tool' : 'Online Tool'} | The Idea Shelf`;
      description = rich?.metaDescription || guide?.seoDescription || selectedTool.description;
      canonicalPath = `/tools/${selectedTool.slug}`;
    } else if (view === 'tool-category' && activeCategoryId) {
      const catSeo = getCategorySeoContent(activeCategoryId);
      if (catSeo) {
        title = catSeo.seoTitle;
        description = catSeo.metaDescription;
      }
      canonicalPath = `/tools/category/${activeCategoryId}`;
    } else if (view === 'id-picture-hub') {
      title = ID_PICTURE_HUB_SEO.seoTitle;
      description = ID_PICTURE_HUB_SEO.metaDescription;
      canonicalPath = '/id-picture';
    } else if (view === 'id-picture-spec' && activeIdSpecSlug) {
      const spec = getIdPictureSpec(activeIdSpecSlug);
      if (spec) {
        title = spec.seoTitle;
        description = spec.metaDescription;
        canonicalPath = `/id-picture/${spec.slug}`;
      }
    } else if (view === 'ple-hub') {
      title = `Philippine PLE Practice Questions — ${QBANK_TOTAL_QUESTIONS.toLocaleString()} Items Across 12 Subjects | The Idea Shelf`;
      description = `Practice for the PRC Physician Licensure Examination with ${QBANK_TOTAL_QUESTIONS.toLocaleString()} questions, free 20-item daily quiz, and full rationales across all 12 PLE subjects.`;
      canonicalPath = '/ple';
    } else if (view === 'ple-daily-quiz') {
      title = 'Free PLE Daily 20-Question Quiz — Philippine Medical Board Drill | The Idea Shelf';
      description =
        'Test your PRC Physician Licensure Exam readiness with 20 seeded daily questions across all 12 PLE subjects, scored instantly in your browser.';
      canonicalPath = '/ple/daily-quiz';
    } else if (view === 'ple-subject' && activePleSubjectId) {
      const subj = QBANK_SUBJECTS.find((s) => s.id === activePleSubjectId);
      if (subj) {
        title = `PLE ${subj.name} Practice Questions & Study Outline (${subj.questionCount} Items) | The Idea Shelf`;
        description = `Review PRC PLE ${subj.name} with 3 free sample questions and rationales, high-yield study outline, and ${subj.questionCount} full bank items.`;
        canonicalPath = `/ple/${subj.id}`;
      }
    } else if (view === 'health-hub') {
      title = HEALTH_HUB_SEO.seoTitle;
      description = HEALTH_HUB_SEO.metaDescription;
      canonicalPath = '/health';
    } else if (view === 'health-standards') {
      title = HEALTH_STANDARDS_SEO.seoTitle;
      description = HEALTH_STANDARDS_SEO.metaDescription;
      canonicalPath = '/health/standards';
    } else if (view === 'health-tool' && activeHealthSlug) {
      const hTool = getHealthTool(activeHealthSlug);
      if (hTool) {
        title = hTool.seoTitle;
        description = hTool.metaDescription;
        canonicalPath = `/health/${hTool.slug}`;
      }
    } else if (view === 'health-article' && activeHealthSlug) {
      const hArt = getHealthArticle(activeHealthSlug);
      if (hArt) {
        title = hArt.seoTitle;
        description = hArt.metaDescription;
        canonicalPath = `/health/articles/${hArt.slug}`;
      }
    } else if (view === 'product-detail' && selectedProduct) {
      const guide = getSeoGuide(selectedProduct.id) || getSeoGuide(selectedProduct.slug);
      title =
        guide?.seoTitle ||
        `${selectedProduct.name} (PHP ${selectedProduct.pricePhp.toLocaleString()}) | The Idea Shelf PH`;
      description =
        guide?.seoDescription || `${selectedProduct.tagline} ${selectedProduct.description}`.slice(0, 160);
      canonicalPath = `/products/${selectedProduct.slug}`;
    } else if (view === 'article-detail' && activeArticleSlug) {
      const matched = publishedArticles.find((a) => a.slug === activeArticleSlug);
      if (matched) {
        title = matched.seoTitle || `${matched.title} | The Idea Shelf PH`;
        description = matched.metaDescription || matched.excerpt;
      }
      canonicalPath = `/resources/${activeArticleSlug}`;
    } else if (view === 'resources') {
      title = 'Resources & Guides — Philippine Tax, PLE, Clinic & Landlord Playbooks | The Idea Shelf PH';
      description =
        'Practical guides and tutorials for Filipino physicians, medical students, clinic managers, and landlords from The Idea Shelf PH.';
      canonicalPath = '/resources';
    } else if (view === 'about') {
      title = 'About The Idea Shelf PH — Practical Tools & Digital Products';
      description =
        'Learn about The Idea Shelf PH: local-first browser utilities, Philippine calculators, medical education resources, and one-time-license web apps.';
      canonicalPath = '/about';
    } else if (view === 'tools') {
      title = `All ${ALL_TOOLS.length} Online Tools & Philippine Calculators | The Idea Shelf`;
    } else if (view === 'store') {
      title = 'Digital Store — Philippine Apps, Ebooks & Templates | The Idea Shelf';
    } else if (view === 'studyshelf') {
      title = 'StudyShelf — PLE Question Bank, Radiology Ebooks & Research Tools | The Idea Shelf';
    } else if (view === 'businessshelf') {
      title = 'BusinessShelf — PH Payroll, Clinic Roster, Rental & Physician Tax Apps | The Idea Shelf';
    } else if (view === 'pricing') {
      title = 'Pricing & Credits — Pay-Per-Use via QR Ph | The Idea Shelf';
    } else if (view === 'policy' && POLICIES[activePolicyKey]) {
      title = `${POLICIES[activePolicyKey].title} | The Idea Shelf`;
    }

    document.title = title;
    const descEl = document.querySelector('meta[name="description"]');
    if (descEl) descEl.setAttribute('content', description);
    const canonicalEl = document.querySelector('link[rel="canonical"]');
    if (canonicalEl) {
      try {
        const currentHref = canonicalEl.getAttribute('href');
        const origin = currentHref ? new URL(currentHref).origin : window.location.origin;
        canonicalEl.setAttribute('href', `${origin}${canonicalPath}`);
      } catch {
        // Ignore malformed canonical URL
      }
    }
    trackPageView(canonicalPath, title);
  }, [
    view,
    selectedTool,
    selectedProduct,
    activeTemplateId,
    activePolicyKey,
    activeArticleSlug,
    activeCategoryId,
    activeIdSpecSlug,
    activePleSubjectId,
    activeHealthSlug,
  ]);

  const openHealthTool = (slug: string) => {
    setActiveHealthSlug(slug);
    setView('health-tool');
    setSearchOpen(false);
    setHeaderSearchOpen(false);
    setToolsMegaOpen(false);
    setMobileMenuOpen(false);
    pushUrlPath(`/health/${slug}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openHealthArticle = (slug: string) => {
    setActiveHealthSlug(slug);
    setView('health-article');
    setSearchOpen(false);
    setHeaderSearchOpen(false);
    setToolsMegaOpen(false);
    setMobileMenuOpen(false);
    pushUrlPath(`/health/articles/${slug}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openPleSubject = (subjectId: string) => {
    setActivePleSubjectId(subjectId);
    setView('ple-subject');
    setSearchOpen(false);
    setHeaderSearchOpen(false);
    setToolsMegaOpen(false);
    setMobileMenuOpen(false);
    pushUrlPath(`/ple/${subjectId}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openIdPictureSpec = (slug?: string) => {
    setSearchOpen(false);
    setHeaderSearchOpen(false);
    setToolsMegaOpen(false);
    setMobileMenuOpen(false);
    if (slug) {
      setActiveIdSpecSlug(slug);
      setView('id-picture-spec');
      pushUrlPath(`/id-picture/${slug}`);
    } else {
      setActiveIdSpecSlug(null);
      setView('id-picture-hub');
      pushUrlPath('/id-picture');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const launchIdMakerWithPreset = (preset?: IdPicturePresetConfig, specSlug?: string) => {
    const makerTool = ALL_TOOLS.find((t) => t.id === 'id-picture-maker');
    if (!makerTool) return;
    const qs = preset
      ? `?${new URLSearchParams({
          preset: preset.idPreset,
          bg: preset.bgColor,
          sheet: preset.sheetSize,
          copies: String(preset.copies),
          ...(preset.nameTagDefault ? { nametag: preset.nameTagDefault } : {}),
          ...(specSlug ? { spec: specSlug } : {}),
        }).toString()}`
      : '';
    pushUrlPath(`/tools/${makerTool.slug}${qs}`);
    setSelectedTool(makerTool);
    setView('tool-detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openCategory = (catId: ToolCategoryId) => {
    setActiveCategoryId(catId);
    setView('tool-category');
    setSearchOpen(false);
    setHeaderSearchOpen(false);
    setToolsMegaOpen(false);
    setMobileMenuOpen(false);
    pushUrlPath(`/tools/category/${catId}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openTool = (tool: ToolDefinition) => {
    trackToolStarted(tool.slug, tool.category, Boolean(tool.permanentlyFree));
    setSelectedTool(tool);
    setView('tool-detail');
    setSearchOpen(false);
    setHeaderSearchOpen(false);
    setToolsMegaOpen(false);
    setMobileMenuOpen(false);
    pushUrlPath(`/tools/${tool.slug}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openProduct = (product: DigitalProduct) => {
    trackSelectItem({
      item_id: product.id,
      item_name: product.name,
      item_category: product.category,
      price: product.pricePhp,
    });
    setSelectedProduct(product);
    setView('product-detail');
    setSearchOpen(false);
    setHeaderSearchOpen(false);
    setMobileMenuOpen(false);
    pushUrlPath(`/products/${product.slug}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    if (view === 'product-detail' && selectedProduct) {
      trackViewItem({
        item_id: selectedProduct.id,
        item_name: selectedProduct.name,
        item_category: selectedProduct.category,
        price: selectedProduct.pricePhp,
      });
    }
  }, [view, selectedProduct?.id]);

  const openTemplate = (id: TemplateId) => {
    setActiveTemplateId(id);
    setView('templates');
    setToolsMegaOpen(false);
    setMobileMenuOpen(false);
    setSearchOpen(false);
    pushUrlPath(`/templates/${id}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openPolicy = (key: string) => {
    setActivePolicyKey(key);
    setView('policy');
    setToolsMegaOpen(false);
    setMobileMenuOpen(false);
    setSearchOpen(false);
    setHeaderSearchOpen(false);
    pushUrlPath(`/policy/${key}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigate = (next: AppView) => {
    if (
      next === 'shiftcraft' ||
      next === 'rentfolio' ||
      next === 'payroll-pro' ||
      next === 'stats-pro' ||
      next === 'med-board-qbank' ||
      next === 'medledger'
    ) {
      trackProductFreeTrialStarted(next);
    }
    setView(next);
    setToolsMegaOpen(false);
    setMobileMenuOpen(false);
    setSearchOpen(false);
    setHeaderSearchOpen(false);
    pushUrlPath(getPathForView(next, activeTemplateId, activePolicyKey));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleFavorite = async (toolId: string) => {
    const next = favorites.includes(toolId) ? favorites.filter((id) => id !== toolId) : [...favorites, toolId].slice(0, 50);
    setFavorites(next);
    if (user && user.emailVerified) {
      try {
        await updateDoc(doc(db, 'users', user.uid), { favorites: next, updatedAt: new Date().toISOString() });
      } catch {
        // Keep local preference active if offline
      }
    }
  };

  const handleToggleWishlist = async (productId: string) => {
    const next = wishlist.includes(productId) ? wishlist.filter((id) => id !== productId) : [...wishlist, productId].slice(0, 50);
    setWishlist(next);
    if (user && user.emailVerified) {
      try {
        await updateDoc(doc(db, 'users', user.uid), { wishlist: next, updatedAt: new Date().toISOString() });
      } catch {
        // Keep local preference
      }
    }
  };

  const handleSuccessfulUse = async (tool: ToolDefinition): Promise<boolean> => {
    trackToolCompleted(tool.slug, tool.category, Boolean(tool.permanentlyFree));
    const nextRecents = [tool.id, ...recentTools.filter((id) => id !== tool.id)].slice(0, 20);
    setRecentTools(nextRecents);

    try {
      await addDoc(collection(db, 'usageEvents'), {
        toolId: tool.id,
        toolName: tool.name,
        processingMode: tool.processingMethod === 'ai' ? 'ai' : tool.processingMethod === 'external' ? 'external' : 'browser',
        creditsUsed: tool.permanentlyFree ? 0 : tool.creditCost,
        createdAt: new Date().toISOString(),
      });
    } catch {
      // Never block user downloads if analytics write fails
    }

    if (tool.permanentlyFree) return true;

    try {
      const res = await fetch('/api/session/consume-free', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(guestToken ? { 'x-guest-token': guestToken } : {}),
        },
        body: JSON.stringify({
          toolId: tool.id,
          toolName: tool.name,
          isPermanentlyFree: tool.permanentlyFree,
        }),
      });
      const data = await res.json();
      if (data.guestToken) setGuestToken(data.guestToken);
      if (res.status === 402) {
        setFreeUsesRemaining(0);
        setPaywallOpen(true);
        return false;
      }
      if (typeof data.freeUsesRemaining === 'number') {
        setFreeUsesRemaining(data.freeUsesRemaining);
      }
      return true;
    } catch {
      return true;
    }
  };

  const handleNewsletter = async (e: React.FormEvent) => {
    e.preventDefault();
    const em = newsletterEmail.trim().toLowerCase();
    if (!em.includes('@') || em.length < 5) {
      setNewsletterMsg('Please enter a valid email address.');
      return;
    }
    try {
      await addDoc(collection(db, 'newsletter'), {
        email: em.slice(0, 200),
        consent: true,
        createdAt: new Date().toISOString(),
      });
      setNewsletterEmail('');
      trackEmailCaptured('footer_newsletter');
      setNewsletterMsg("You're on the list for new tool releases and updates.");
    } catch {
      setNewsletterMsg('Could not subscribe right now. Please try again later.');
    }
  };

  const handleSignIn = async () => {
    try {
      const signedInUser = await signInWithGoogle();
      if (signedInUser?.uid && typeof window !== 'undefined') {
        const key = `tis_ga4_signup_${signedInUser.uid}`;
        if (!window.localStorage.getItem(key)) {
          window.localStorage.setItem(key, '1');
          trackSignUp('google');
        }
      }
    } catch {
      // User dismissed popup
    }
  };

  // Universal Search Results (Tools + Products)
  const searchResultsTools = useMemo(
    () => (searchQuery.trim() ? ALL_TOOLS.filter((t) => searchMatch(searchQuery, t)).slice(0, 6) : []),
    [searchQuery],
  );
  const searchResultsProducts = useMemo(
    () =>
      searchQuery.trim()
        ? INITIAL_PRODUCTS.filter((p) =>
            searchMatch(searchQuery, { name: p.name, description: `${p.tagline} ${p.description}`, category: p.category }),
          ).slice(0, 3)
        : [],
    [searchQuery],
  );

  const popularTools = useMemo(
    () =>
      POPULAR_TOOL_IDS.map((id) => ALL_TOOLS.find((t) => t.id === id)).filter(
        (t): t is ToolDefinition => Boolean(t),
      ),
    [],
  );

  const allFreeTools = useMemo(() => ALL_TOOLS.filter((t) => t.permanentlyFree), []);

  const freeCategoriesWithCounts = useMemo(
    () =>
      TOOL_CATEGORIES.map((cat) => ({
        ...cat,
        freeCount: allFreeTools.filter((t) => t.category === cat.id).length,
      })).filter((cat) => cat.freeCount > 0),
    [allFreeTools],
  );

  const displayedFreeTools = useMemo(() => {
    if (freeToolsTab === 'all') {
      return CURATED_FREE_TOOL_IDS.map((id) => allFreeTools.find((t) => t.id === id)).filter(
        (t): t is ToolDefinition => Boolean(t),
      );
    }
    return allFreeTools.filter((t) => t.category === freeToolsTab).slice(0, 12);
  }, [allFreeTools, freeToolsTab]);

  const featuredProducts = useMemo(
    () =>
      FEATURED_PRODUCT_IDS.map((id) => INITIAL_PRODUCTS.find((p) => p.id === id)).filter(
        (p): p is DigitalProduct => Boolean(p),
      ),
    [],
  );

  const recentToolObjects = useMemo(
    () =>
      recentTools
        .map((id) => ALL_TOOLS.find((t) => t.id === id))
        .filter((t): t is ToolDefinition => Boolean(t))
        .slice(0, 4),
    [recentTools],
  );

  const favoriteToolObjects = useMemo(
    () =>
      favorites
        .map((id) => ALL_TOOLS.find((t) => t.id === id))
        .filter((t): t is ToolDefinition => Boolean(t))
        .slice(0, 4),
    [favorites],
  );

  const filteredDirectoryTools = useMemo(() => {
    return ALL_TOOLS.filter((t) => {
      if (categoryFilter === 'free' && !t.permanentlyFree) return false;
      if (categoryFilter !== 'all' && categoryFilter !== 'free' && t.category !== categoryFilter) return false;
      return searchMatch(searchQuery, t);
    });
  }, [categoryFilter, searchQuery]);

  const filteredProducts = useMemo(() => {
    return INITIAL_PRODUCTS.filter((p) => {
      if (view === 'studyshelf') return p.division === 'StudyShelf';
      if (view === 'businessshelf') return p.division === 'BusinessShelf';
      if (storeFilter !== 'all' && p.category !== storeFilter) return false;
      return true;
    });
  }, [view, storeFilter]);

  const isAdmin = Boolean(user && user.email?.toLowerCase() === ADMIN_EMAIL);

  useEffect(() => {
    setEbookDownloadError(null);
    setEbookLicenseModalOpen(false);
    if (!user || !selectedProduct || !isPublishedAttachedEbook(selectedProduct)) {
      setSelectedEbookEntitlement(null);
      return;
    }
    let cancelled = false;
    getDoc(doc(db, 'productEntitlements', `${user.uid}_${selectedProduct.id}`))
      .then((snap) => {
        if (cancelled) return;
        if (snap.exists()) {
          const data = snap.data() as ProductEntitlement;
          setSelectedEbookEntitlement(data.status === 'active' ? data : null);
        } else {
          setSelectedEbookEntitlement(null);
        }
      })
      .catch(() => {
        if (!cancelled) setSelectedEbookEntitlement(null);
      });
    return () => {
      cancelled = true;
    };
  }, [user, selectedProduct]);

  const canDownloadSelectedEbook = Boolean(
    selectedProduct && isPublishedAttachedEbook(selectedProduct) && user && (selectedEbookEntitlement || isAdmin),
  );

  const handleDownloadSelectedEbook = async (product: DigitalProduct) => {
    if (!user) {
      handleSignIn();
      return;
    }
    setEbookDownloading(true);
    setEbookDownloadError(null);
    try {
      const idToken = await user.getIdToken();
      const res = await fetch(`/api/ebooks/${encodeURIComponent(product.id)}/download`, {
        headers: { Authorization: `Bearer ${idToken}` },
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.error || 'Could not download this PDF right now.');
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = product.fileName || `${product.slug}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      setEbookDownloadError(err instanceof Error ? err.message : 'Download failed. Please try again.');
    } finally {
      setEbookDownloading(false);
    }
  };

  if (view === 'embed-tool' && selectedTool) {
    return (
      <div className="flex min-h-[540px] flex-col justify-between bg-[#FFFFFF] p-4 text-[#111827] dark:bg-[#18181B] dark:text-[#FAFAFA]">
        <div>
          <h1 className="mb-3 text-[16px] font-semibold tracking-tight text-[#111827] dark:text-[#FAFAFA]">
            {selectedTool.name}
          </h1>
          <Suspense fallback={<div className="min-h-[420px] py-8 text-center text-[13px] text-[#6B7280]">Loading calculator…</div>}>
            <CalculatorWorkspace tool={selectedTool} />
          </Suspense>
        </div>
        <div className="mt-4 flex items-center justify-between border-t border-[#E5E7EB] pt-2.5 text-[11.5px] text-[#6B7280] dark:border-[#27272A] dark:text-[#A1A1AA]">
          <span>Free Philippine Calculator Widget</span>
          <a
            href={`https://theideashelfph.com/tools/${selectedTool.slug}`}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-[#111827] underline hover:opacity-80 dark:text-[#FAFAFA]"
          >
            Powered by The Idea Shelf →
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#FAF9F6] text-[#111827] dark:bg-[#09090B] dark:text-[#FAFAFA]">
      {/* STICKY HEADER */}
      <header className="sticky top-0 z-40 border-b border-[#E5E7EB] bg-[#FFFFFF] dark:border-[#27272A] dark:bg-[#18181B] no-print">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-4 px-4 sm:px-6">
          <button
            type="button"
            onClick={() => navigate('home')}
            className="focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-ink rounded-[6px]"
          >
            <BrandLogo />
          </button>

          <nav className="hidden lg:flex items-center gap-6 text-[14px] font-medium text-[#6B7280] dark:text-[#A1A1AA]">
            <div ref={megaMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setToolsMegaOpen((o) => !o)}
                className={`inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors hover:text-[#111827] dark:hover:text-[#FAFAFA] ${
                  view === 'tools' || view === 'tool-detail' ? 'font-semibold text-accent-ink dark:text-[#FAFAFA]' : ''
                }`}
              >
                Tools
                <ChevronDown className="h-3.5 w-3.5" />
              </button>
              {toolsMegaOpen && (
                <div className="absolute left-0 top-11 w-[580px] rounded-lg border border-[#E5E7EB] bg-[#FFFFFF] p-4 shadow-sm dark:border-[#27272A] dark:bg-[#18181B]">
                  <div className="grid grid-cols-2 gap-1.5">
                    {TOOL_CATEGORIES.map((cat) => {
                      const theme = CATEGORY_THEMES[cat.id];
                      const count = ALL_TOOLS.filter((t) => t.category === cat.id).length;
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => {
                            setCategoryFilter(cat.id);
                            navigate('tools');
                          }}
                          className={`shelf-card flex items-center gap-3 rounded-md p-2.5 text-left ${theme.hoverTintClass}`}
                        >
                          <CategoryIcon categoryId={cat.id} size={36} className="shelf-icon" />
                          <div className="min-w-0">
                            <p className="truncate text-[13px] font-semibold text-[#111827] dark:text-[#FAFAFA]">{cat.name}</p>
                            <p className="text-[12px] text-[#6B7280] dark:text-[#A1A1AA] tabular-nums">{count} tools</p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                  <div className="mt-3 flex items-center justify-between border-t border-[#E5E7EB] pt-3 px-2 dark:border-[#27272A]">
                    <span className="text-[12px] text-[#6B7280] dark:text-[#A1A1AA] tabular-nums">
                      {ALL_TOOLS.length} browser, calculator &amp; writing tools
                    </span>
                    <div className="flex items-center gap-3.5">
                      <button
                        type="button"
                        onClick={() => {
                          setCategoryFilter('free');
                          navigate('tools');
                        }}
                        className="text-[12px] font-semibold text-[#15803D] hover:underline dark:text-[#4ADE80]"
                      >
                        Free tools ({allFreeTools.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setCategoryFilter('all');
                          navigate('tools');
                        }}
                        className="inline-flex items-center gap-1 text-[12px] font-semibold text-accent-ink hover:underline dark:text-[#FAFAFA]"
                      >
                        View all tools
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
            <a
              href="/health"
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0) {
                  e.preventDefault();
                  navigate('health-hub');
                }
              }}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#111827] dark:hover:text-[#FAFAFA] ${
                view === 'health-hub' || view === 'health-tool' || view === 'health-article' || view === 'health-standards'
                  ? 'font-semibold text-accent-ink dark:text-[#FAFAFA]'
                  : ''
              }`}
            >
              Health &amp; Wellness
            </a>
            <button
              type="button"
              onClick={() => navigate('store')}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#111827] dark:hover:text-[#FAFAFA] ${
                view === 'store' || view === 'product-detail' ? 'font-semibold text-accent-ink dark:text-[#FAFAFA]' : ''
              }`}
            >
              Digital Store
            </button>
            <button
              type="button"
              onClick={() => navigate('studyshelf')}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#111827] dark:hover:text-[#FAFAFA] ${
                view === 'studyshelf' ? 'font-semibold text-accent-ink dark:text-[#FAFAFA]' : ''
              }`}
            >
              StudyShelf
            </button>
            <button
              type="button"
              onClick={() => navigate('businessshelf')}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#111827] dark:hover:text-[#FAFAFA] ${
                view === 'businessshelf' ? 'font-semibold text-accent-ink dark:text-[#FAFAFA]' : ''
              }`}
            >
              BusinessShelf
            </button>
            <button
              type="button"
              onClick={() => navigate('pricing')}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#111827] dark:hover:text-[#FAFAFA] ${
                view === 'pricing' ? 'font-semibold text-accent-ink dark:text-[#FAFAFA]' : ''
              }`}
            >
              Pricing
            </button>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setHeaderSearchOpen(true)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[#E5E7EB] bg-[#FFFFFF] text-[#6B7280] transition-colors hover:border-line-hover hover:text-[#111827] dark:border-[#27272A] dark:bg-[#1F1F23] dark:text-[#A1A1AA] dark:hover:text-[#FAFAFA]"
              aria-label="Search tools and products"
            >
              <Search className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setDark((d) => !d)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[#E5E7EB] bg-[#FFFFFF] text-[#6B7280] transition-colors hover:border-line-hover hover:text-[#111827] dark:border-[#27272A] dark:bg-[#1F1F23] dark:text-[#A1A1AA] dark:hover:text-[#FAFAFA]"
              aria-label="Toggle color theme"
            >
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => navigate('myshelf')}
              className="hidden sm:inline-flex h-10 items-center rounded-md bg-accent-fill px-4 text-[13px] font-semibold text-white transition-colors hover:bg-accent-fill-hover dark:bg-[#FAFAFA] dark:text-[#09090B] dark:hover:bg-[#E4E4E7] whitespace-nowrap shrink-0"
            >
              {user ? 'My Shelf' : 'Sign in'}
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((o) => !o)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-md text-[#111827] lg:hidden dark:text-[#FAFAFA]"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="border-t border-[#E5E7EB] bg-[#FFFFFF] px-4 py-4 lg:hidden dark:border-[#27272A] dark:bg-[#18181B]">
            <div className="flex flex-col gap-1 text-[14px] font-medium text-[#111827] dark:text-[#FAFAFA]">
              <button type="button" onClick={() => navigate('home')} className="rounded-md px-3 py-2.5 text-left hover:bg-[#F4F4F5] dark:hover:bg-[#1F1F23]">
                Home
              </button>
              <button
                type="button"
                onClick={() => {
                  setCategoryFilter('all');
                  navigate('tools');
                }}
                className="rounded-md px-3 py-2.5 text-left hover:bg-[#F4F4F5] dark:hover:bg-[#1F1F23]"
              >
                Tools ({ALL_TOOLS.length})
              </button>
              <a
                href="/health"
                onClick={(e) => {
                  if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0) {
                    e.preventDefault();
                    navigate('health-hub');
                  }
                }}
                className="rounded-md px-3 py-2.5 text-left hover:bg-[#F4F4F5] dark:hover:bg-[#1F1F23]"
              >
                Health &amp; Wellness ({HEALTH_TOOLS.length})
              </a>
              <button type="button" onClick={() => navigate('store')} className="rounded-md px-3 py-2.5 text-left hover:bg-[#F4F4F5] dark:hover:bg-[#1F1F23]">
                Digital Store ({INITIAL_PRODUCTS.length})
              </button>
              <button type="button" onClick={() => navigate('studyshelf')} className="rounded-md px-3 py-2.5 text-left hover:bg-[#F4F4F5] dark:hover:bg-[#1F1F23]">
                StudyShelf
              </button>
              <button type="button" onClick={() => navigate('businessshelf')} className="rounded-md px-3 py-2.5 text-left hover:bg-[#F4F4F5] dark:hover:bg-[#1F1F23]">
                BusinessShelf
              </button>
              <button type="button" onClick={() => navigate('pricing')} className="rounded-md px-3 py-2.5 text-left hover:bg-[#F4F4F5] dark:hover:bg-[#1F1F23]">
                Pricing
              </button>
              <button
                type="button"
                onClick={() => navigate('myshelf')}
                className="mt-1 rounded-md bg-accent-fill px-3 py-2.5 text-left font-semibold text-white dark:bg-[#FAFAFA] dark:text-[#09090B]"
              >
                {user ? 'My Shelf' : 'Sign in'} ({freeUsesRemaining} free left)
              </button>
              {isAdmin && (
                <button type="button" onClick={() => navigate('admin')} className="rounded-md px-3 py-2.5 text-left text-[#6B7280] hover:bg-[#F4F4F5] dark:text-[#A1A1AA] dark:hover:bg-[#1F1F23]">
                  Admin
                </button>
              )}
            </div>
          </div>
        )}
      </header>

      {/* GLOBAL SEARCH OVERLAY */}
      {headerSearchOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-[#111827]/35 px-4 pt-16 sm:pt-24 dark:bg-black/60"
          onClick={() => setHeaderSearchOpen(false)}
        >
          <div
            className="w-full max-w-[600px] overflow-hidden rounded-lg border border-[#E5E7EB] bg-[#FFFFFF] shadow-sm dark:border-[#27272A] dark:bg-[#18181B]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 border-b border-[#E5E7EB] px-4 py-3 dark:border-[#27272A]">
              <Search className="h-4 w-4 shrink-0 text-[#6B7280] dark:text-[#A1A1AA]" />
              <input
                ref={headerSearchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="What would you like to do today?"
                className="w-full bg-transparent text-[15px] text-[#111827] outline-none placeholder:text-[#6B7280] dark:text-[#FAFAFA] dark:placeholder:text-[#A1A1AA]"
              />
              {searchQuery && (
                <button type="button" onClick={() => setSearchQuery('')} className="p-1 text-[#6B7280]" aria-label="Clear search">
                  <X className="h-4 w-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setHeaderSearchOpen(false)}
                className="rounded-[4px] border border-[#E5E7EB] px-2 py-0.5 text-[11px] font-medium text-[#6B7280] dark:border-[#27272A] dark:text-[#A1A1AA]"
              >
                Esc
              </button>
            </div>
            <div className="max-h-[60vh] overflow-y-auto p-3">
              {!searchQuery.trim() ? (
                <div className="space-y-1">
                  <p className="px-2 py-1 text-[12px] font-medium text-[#6B7280] dark:text-[#A1A1AA]">Quick shortcuts</p>
                  {HERO_SHORTCUTS.map((chip) => {
                    const t = ALL_TOOLS.find((x) => x.id === chip.toolId);
                    if (!t) return null;
                    return (
                      <button
                        key={chip.toolId}
                        type="button"
                        onClick={() => openTool(t)}
                        className="flex w-full items-center gap-3 rounded-md px-2.5 py-2 text-left text-[14px] hover:bg-[#F4F4F5] dark:hover:bg-[#1F1F23]"
                      >
                        <ToolIcon tool={t} size={28} />
                        <span className="flex-1 font-medium text-[#111827] dark:text-[#FAFAFA]">{t.name}</span>
                        <span className="font-mono text-[12px] text-[#6B7280] tabular-nums dark:text-[#A1A1AA]">
                          {t.permanentlyFree ? 'Free' : `${t.creditCost} cr`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              ) : searchResultsTools.length === 0 && searchResultsProducts.length === 0 ? (
                <p className="px-3 py-8 text-center text-[14px] text-[#6B7280] dark:text-[#A1A1AA]">
                  No matches for &ldquo;{searchQuery}&rdquo;. Try another keyword or browse all tools.
                </p>
              ) : (
                <div className="space-y-3">
                  {searchResultsTools.length > 0 && (
                    <div>
                      <p className="px-2 pb-1 text-[12px] font-medium text-[#6B7280] dark:text-[#A1A1AA]">Tools</p>
                      {searchResultsTools.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => openTool(t)}
                          className="flex w-full items-center gap-3 rounded-md px-2.5 py-2 text-left text-[14px] hover:bg-[#F4F4F5] dark:hover:bg-[#1F1F23]"
                        >
                          <ToolIcon tool={t} size={30} />
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-medium text-[#111827] dark:text-[#FAFAFA]">{t.name}</p>
                            <p className="truncate text-[12px] text-[#6B7280] dark:text-[#A1A1AA]">{t.description}</p>
                          </div>
                          <span className="shrink-0 font-mono text-[12px] text-[#6B7280] tabular-nums dark:text-[#A1A1AA]">
                            {t.permanentlyFree ? 'Free' : `${t.creditCost} cr`}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                  {searchResultsProducts.length > 0 && (
                    <div className="border-t border-[#E5E7EB] pt-2 dark:border-[#27272A]">
                      <p className="px-2 pb-1 text-[12px] font-medium text-[#6B7280] dark:text-[#A1A1AA]">Digital Store</p>
                      {searchResultsProducts.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => openProduct(p)}
                          className="flex w-full items-center gap-3 rounded-md px-2.5 py-2 text-left text-[14px] hover:bg-[#F4F4F5] dark:hover:bg-[#1F1F23]"
                        >
                          <ProductIllustration product={p} size={32} />
                          <span className="min-w-0 flex-1 truncate font-medium text-[#111827] dark:text-[#FAFAFA]">{p.name}</span>
                          <span className="shrink-0 font-mono text-[12px] text-[#6B7280] tabular-nums dark:text-[#A1A1AA]">
                            PHP {p.pricePhp.toLocaleString()}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MAIN CONTENT */}
      <main className="flex-1">
        <Suspense
          fallback={
            <div className="mx-auto max-w-[1040px] px-4 py-16 text-center text-[14px] text-[#6B7280] dark:text-[#A1A1AA]">
              Loading workspace…
            </div>
          }
        >
        {view === 'home' && (
          <div>
            {/* HERO — Restrained left-aligned editorial index header */}
            <section className="mx-auto max-w-[1200px] px-4 py-8 sm:px-6 sm:py-10">
              <div className="max-w-[640px]">
                <p className="font-mono text-[12px] text-[#6B7280] tabular-nums dark:text-[#A1A1AA]">
                  {ALL_TOOLS.length} utilities · {allFreeTools.length} free · {INITIAL_PRODUCTS.length} digital editions
                </p>
                <h1 className="mt-2 text-[28px] font-semibold leading-[1.2] tracking-[-0.02em] text-[#111827] sm:text-[32px] dark:text-[#FAFAFA]">
                  Practical tools and digital workbooks.
                </h1>
                <p className="mt-2 max-w-[58ch] text-[15px] leading-[1.5] text-[#6B7280] dark:text-[#A1A1AA]">
                  Browser utilities, Philippine tax and payroll calculators, PDF and image processors, and standalone digital publications.
                </p>

                {/* Primary Search Field */}
                <div ref={searchBoxRef} className="relative mt-5 max-w-[540px]">
                  <div className="flex items-center gap-2 rounded-[6px] border border-[#E5E7EB] bg-[#FFFFFF] p-1 transition-colors focus-within:border-accent-ink dark:border-[#27272A] dark:bg-[#18181B] dark:focus-within:border-[#FAFAFA]">
                    <Search className="ml-2 h-4 w-4 shrink-0 text-[#6B7280] dark:text-[#A1A1AA]" />
                    <input
                      type="text"
                      value={searchQuery}
                      onFocus={() => setSearchOpen(true)}
                      onChange={(e) => {
                        setSearchQuery(e.target.value);
                        setSearchOpen(true);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && searchQuery.trim()) {
                          setCategoryFilter('all');
                          navigate('tools');
                        }
                      }}
                      placeholder="What would you like to do today?"
                      className="w-full bg-transparent py-1.5 text-[14px] text-[#111827] outline-none placeholder:text-[#6B7280] dark:text-[#FAFAFA] dark:placeholder:text-[#A1A1AA]"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        className="p-1.5 text-[#6B7280] hover:text-[#111827] dark:text-[#A1A1AA]"
                        aria-label="Clear search"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setCategoryFilter('all');
                        navigate('tools');
                      }}
                      className="h-9 rounded-[4px] bg-accent-fill px-3.5 text-[13px] font-medium text-white transition-colors hover:bg-accent-fill-hover dark:bg-[#FAFAFA] dark:text-[#09090B] dark:hover:bg-[#E4E4E7] whitespace-nowrap shrink-0"
                    >
                      Search
                    </button>
                  </div>

                  {searchOpen && (searchResultsTools.length > 0 || searchResultsProducts.length > 0) && (
                    <div className="absolute left-0 right-0 top-[48px] z-30 rounded-[6px] border border-[#E5E7EB] bg-[#FFFFFF] p-2 shadow-sm dark:border-[#27272A] dark:bg-[#18181B]">
                        {searchResultsTools.length > 0 && (
                          <div className="space-y-0.5">
                            {searchResultsTools.map((t) => (
                              <button
                                key={t.id}
                                type="button"
                                onClick={() => openTool(t)}
                                className="flex w-full items-center gap-3 rounded-md px-2.5 py-2 text-left text-[13px] hover:bg-[#F4F4F5] dark:hover:bg-[#1F1F23]"
                              >
                                <ToolIcon tool={t} size={28} />
                                <span className="min-w-0 flex-1 truncate font-medium text-[#111827] dark:text-[#FAFAFA]">{t.name}</span>
                                <span className="shrink-0 font-mono text-[12px] text-[#6B7280] tabular-nums dark:text-[#A1A1AA]">
                                  {t.permanentlyFree ? 'Free' : `${t.creditCost} cr`}
                                </span>
                              </button>
                            ))}
                          </div>
                        )}
                        {searchResultsProducts.length > 0 && (
                          <div className="mt-2 space-y-0.5 border-t border-[#E5E7EB] pt-2 dark:border-[#27272A]">
                            {searchResultsProducts.map((p) => (
                              <button
                                key={p.id}
                                type="button"
                                onClick={() => openProduct(p)}
                                className="flex w-full items-center gap-3 rounded-md px-2.5 py-2 text-left text-[13px] hover:bg-[#F4F4F5] dark:hover:bg-[#1F1F23]"
                              >
                                <ProductIllustration product={p} size={32} />
                                <span className="min-w-0 flex-1 truncate font-medium text-[#111827] dark:text-[#FAFAFA]">{p.name}</span>
                                <span className="shrink-0 font-mono text-[12px] text-[#6B7280] tabular-nums dark:text-[#A1A1AA]">
                                  PHP {p.pricePhp.toLocaleString()}
                                </span>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                {/* Quick Shortcut Buttons */}
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {HERO_SHORTCUTS.map((chip) => {
                    const t = ALL_TOOLS.find((x) => x.id === chip.toolId);
                    if (!t) return null;
                    return (
                      <button
                        key={chip.toolId}
                        type="button"
                        onClick={() => openTool(t)}
                        className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#E5E7EB] bg-[#FFFFFF] px-2.5 py-1 text-[12px] font-medium text-[#111827] transition-colors hover:border-line-hover hover:bg-[#F4F4F5] dark:border-[#27272A] dark:bg-[#18181B] dark:text-[#FAFAFA] dark:hover:border-[#3F3F46] dark:hover:bg-[#1F1F23]"
                      >
                        <ToolIcon tool={t} size={16} priority />
                        <span>{chip.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* POPULAR TOOLS — 4 / 3 / 2 balanced grid with bare 48px icons */}
            <section className="mx-auto max-w-[1200px] border-t border-[#E5E7EB] px-4 py-12 sm:px-6 lg:py-14 dark:border-[#27272A]">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h2 className="text-[20px] font-semibold tracking-[-0.02em] text-[#111827] sm:text-[22px] dark:text-[#FAFAFA]">
                    Popular tools
                  </h2>
                  <p className="mt-1 text-[14px] text-[#6B7280] dark:text-[#A1A1AA]">
                    Everyday PDF, photo, writing, and Philippine calculator utilities.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setCategoryFilter('all');
                    navigate('tools');
                  }}
                  className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-accent-ink hover:underline dark:text-[#FAFAFA] whitespace-nowrap"
                >
                  View all {ALL_TOOLS.length} tools
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-7 grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4 sm:gap-4">
                {popularTools.map((tool) => {
                  const theme = CATEGORY_THEMES[tool.category];
                  return (
                    <a
                      key={tool.id}
                      href={`/tools/${tool.slug}`}
                      onClick={(e) => {
                        if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0) {
                          e.preventDefault();
                          openTool(tool);
                        }
                      }}
                      className="shelf-card flex h-full flex-col items-start rounded-[6px] border border-[#E5E7EB] bg-[#FFFFFF] p-4 text-left hover:border-line-hover sm:p-5 dark:border-[#27272A] dark:bg-[#18181B] dark:hover:border-[#3F3F46]"
                    >
                      <ToolIcon tool={tool} size={48} className="shelf-icon" />
                      <h3 className="mt-3.5 text-[15px] font-semibold leading-snug text-[#111827] dark:text-[#FAFAFA]">
                        {tool.name}
                      </h3>
                      <p className="mt-1 line-clamp-2 flex-1 text-[13px] leading-[1.45] text-[#6B7280] dark:text-[#A1A1AA]">
                        {tool.description}
                      </p>
                      <div className="mt-3.5 flex w-full items-center justify-between text-[12px]">
                        <span className={`font-medium ${theme.textClass}`}>
                          {TOOL_CATEGORIES.find((c) => c.id === tool.category)?.shortName}
                        </span>
                        <span className="font-mono text-[#6B7280] tabular-nums dark:text-[#A1A1AA]">
                          {tool.permanentlyFree ? 'Free' : `${tool.creditCost} cr`}
                        </span>
                      </div>
                    </a>
                  );
                })}
              </div>
            </section>

            {/* BROWSE BY CATEGORY — Neutral bordered grid */}
            <section className="mx-auto max-w-[1200px] border-t border-[#E5E7EB] px-4 py-12 sm:px-6 lg:py-14 dark:border-[#27272A]">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h2 className="text-[20px] font-semibold tracking-[-0.02em] text-[#111827] sm:text-[22px] dark:text-[#FAFAFA]">
                    Browse by category
                  </h2>
                  <p className="mt-1 text-[14px] text-[#6B7280] dark:text-[#A1A1AA]">
                    Jump straight to the shelf that fits what you&apos;re working on.
                  </p>
                </div>
              </div>

              <div className="mt-7 grid grid-cols-2 gap-3.5 sm:grid-cols-4 sm:gap-4">
                {TOOL_CATEGORIES.map((cat) => {
                  const count = ALL_TOOLS.filter((t) => t.category === cat.id).length;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        setCategoryFilter(cat.id);
                        navigate('tools');
                      }}
                      className="shelf-card flex flex-col items-start rounded-[6px] border border-[#E5E7EB] bg-[#FFFFFF] p-4 text-left hover:border-line-hover dark:border-[#27272A] dark:bg-[#18181B] dark:hover:border-[#3F3F46]"
                    >
                      <CategoryIcon categoryId={cat.id} size={48} className="shelf-icon" />
                      <h3 className="mt-3 text-[15px] font-semibold leading-snug text-[#111827] dark:text-[#FAFAFA]">
                        {cat.name}
                      </h3>
                      <p className="mt-0.5 text-[13px] text-[#6B7280] tabular-nums dark:text-[#A1A1AA]">
                        {count} tools
                      </p>
                    </button>
                  );
                })}
                <a
                  href="/health"
                  onClick={(e) => {
                    if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0) {
                      e.preventDefault();
                      navigate('health-hub');
                    }
                  }}
                  className="shelf-card flex flex-col items-start rounded-[6px] border border-[#E5E7EB] bg-[#FFFFFF] p-4 text-left hover:border-line-hover dark:border-[#27272A] dark:bg-[#18181B] dark:hover:border-[#3F3F46]"
                >
                  <img
                    src="/shelf/category-health-wellness.webp"
                    alt=""
                    aria-hidden="true"
                    width={48}
                    height={48}
                    loading="lazy"
                    decoding="async"
                    className="shelf-icon shrink-0 select-none object-contain"
                    style={{ width: 48, height: 48 }}
                  />
                  <h3 className="mt-3 text-[15px] font-semibold leading-snug text-[#111827] dark:text-[#FAFAFA]">
                    Health &amp; Wellness
                  </h3>
                  <p className="mt-0.5 text-[13px] text-[#6B7280] tabular-nums dark:text-[#A1A1AA]">
                    {HEALTH_TOOLS.length} free tools
                  </p>
                </a>
              </div>
            </section>

            {/* FREE TOOLS — Compact divider-based showcase of permanently free utilities */}
            <section
              id="free-tools"
              className="mx-auto max-w-[1200px] border-t border-[#E5E7EB] px-4 py-12 sm:px-6 lg:py-14 dark:border-[#27272A]"
            >
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h2 className="text-[20px] font-semibold tracking-[-0.02em] text-[#111827] sm:text-[22px] dark:text-[#FAFAFA]">
                    Free tools
                  </h2>
                  <p className="mt-1 text-[14px] text-[#6B7280] dark:text-[#A1A1AA]">
                    {allFreeTools.length} calculators, converters, and everyday utilities—always free, no credits or sign-in needed.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setCategoryFilter('free');
                    navigate('tools');
                  }}
                  className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-accent-ink hover:underline dark:text-[#FAFAFA] whitespace-nowrap"
                >
                  Browse all {allFreeTools.length} free tools
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>

              {/* Compact underline/segment category filter */}
              <div className="mt-6 flex items-center gap-1.5 overflow-x-auto pb-1">
                <button
                  type="button"
                  onClick={() => setFreeToolsTab('all')}
                  className={`shrink-0 rounded-md px-3 py-1.5 text-[13px] font-medium transition-colors whitespace-nowrap ${
                    freeToolsTab === 'all'
                      ? 'bg-[#111827] text-white dark:bg-[#FAFAFA] dark:text-[#09090B]'
                      : 'text-[#6B7280] hover:bg-[#F4F4F5] hover:text-[#111827] dark:text-[#A1A1AA] dark:hover:bg-[#1F1F23] dark:hover:text-[#FAFAFA]'
                  }`}
                >
                  Featured ({allFreeTools.length})
                </button>
                {freeCategoriesWithCounts.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setFreeToolsTab(cat.id)}
                    className={`shrink-0 rounded-md px-3 py-1.5 text-[13px] font-medium transition-colors whitespace-nowrap ${
                      freeToolsTab === cat.id
                        ? 'bg-[#111827] text-white dark:bg-[#FAFAFA] dark:text-[#09090B]'
                        : 'text-[#6B7280] hover:bg-[#F4F4F5] hover:text-[#111827] dark:text-[#A1A1AA] dark:hover:bg-[#1F1F23] dark:hover:text-[#FAFAFA]'
                    }`}
                  >
                    {cat.shortName} ({cat.freeCount})
                  </button>
                ))}
              </div>

              {/* Open, unboxed 3-column list with subtle horizontal dividers */}
              <div className="mt-5 grid grid-cols-1 gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
                {displayedFreeTools.map((tool) => {
                  const theme = CATEGORY_THEMES[tool.category];
                  return (
                    <button
                      key={tool.id}
                      type="button"
                      onClick={() => openTool(tool)}
                      className="group flex items-start gap-3.5 border-b border-[#E5E7EB] py-4 text-left transition-colors hover:border-line-hover dark:border-[#27272A] dark:hover:border-[#3F3F46]"
                    >
                      <ToolIcon tool={tool} size={40} className="shelf-icon mt-0.5 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="truncate text-[14px] font-semibold text-[#111827] transition-colors group-hover:text-accent-ink dark:text-[#FAFAFA] dark:group-hover:text-[#FAFAFA]">
                            {tool.name}
                          </h3>
                          <span className="shrink-0 text-[12px] font-medium text-[#15803D] dark:text-[#4ADE80]">
                            Free
                          </span>
                        </div>
                        <p className="mt-0.5 line-clamp-1 text-[13px] text-[#6B7280] dark:text-[#A1A1AA]">
                          {tool.description}
                        </p>
                        <p className={`mt-1 text-[11px] font-medium ${theme.textClass}`}>
                          {TOOL_CATEGORIES.find((c) => c.id === tool.category)?.name}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>

              {freeToolsTab !== 'all' &&
                allFreeTools.filter((t) => t.category === freeToolsTab).length > 12 && (
                  <div className="mt-5">
                    <button
                      type="button"
                      onClick={() => {
                        setCategoryFilter('free');
                        navigate('tools');
                      }}
                      className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-accent-ink hover:underline dark:text-[#FAFAFA]"
                    >
                      View remaining{' '}
                      {allFreeTools.filter((t) => t.category === freeToolsTab).length - 12} free{' '}
                      {TOOL_CATEGORIES.find((c) => c.id === freeToolsTab)?.shortName.toLowerCase()} tools
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
            </section>

            {/* DIGITAL STORE — Curated software, templates, and publications */}
            <section className="mx-auto max-w-[1200px] border-t border-[#E5E7EB] px-4 py-12 sm:px-6 lg:py-14 dark:border-[#27272A]">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h2 className="text-[20px] font-semibold tracking-[-0.02em] text-[#111827] sm:text-[22px] dark:text-[#FAFAFA]">
                    Digital Store
                  </h2>
                  <p className="mt-1 text-[14px] text-[#6B7280] dark:text-[#A1A1AA]">
                    Standalone apps, workbooks, and templates made for real daily work.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('store')}
                  className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-accent-ink hover:underline dark:text-[#FAFAFA] whitespace-nowrap"
                >
                  View all {INITIAL_PRODUCTS.length} items
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {featuredProducts.map((p) => {
                  const isLive = isLiveSoftwareProduct(p);
                  const isEbookReady = isPublishedAttachedEbook(p);
                  return (
                    <a
                      key={p.id}
                      href={`/products/${p.slug}`}
                      onClick={(e) => {
                        if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0) {
                          e.preventDefault();
                          openProduct(p);
                        }
                      }}
                      className="shelf-card flex h-full flex-col rounded-[6px] border border-[#E5E7EB] bg-[#FFFFFF] p-5 text-left hover:border-line-hover dark:border-[#27272A] dark:bg-[#18181B] dark:hover:border-[#3F3F46]"
                    >
                      <div className="flex w-full items-start justify-between gap-3">
                        <ProductIllustration product={p} size={56} className="shelf-icon" />
                        <span className="rounded-[4px] border border-[#E5E7EB] bg-[#FAF9F6] px-2 py-0.5 text-[11px] font-medium text-[#6B7280] dark:border-[#27272A] dark:bg-[#1F1F23] dark:text-[#A1A1AA]">
                          {p.category}
                        </span>
                      </div>
                      <p className="mt-3 font-mono text-[11px] text-[#6B7280] dark:text-[#A1A1AA]">
                        {p.formats.join(' · ')}
                      </p>
                      <h3 className="mt-1 text-[16px] font-semibold text-[#111827] dark:text-[#FAFAFA]">
                        {p.name}
                      </h3>
                      <p className="mt-1 flex-1 text-[13px] leading-[1.5] text-[#6B7280] dark:text-[#A1A1AA]">
                        {p.tagline}
                      </p>
                      <div className="mt-4 flex w-full items-center justify-between border-t border-[#E5E7EB] pt-3 dark:border-[#27272A]">
                        <span className="font-mono text-[14px] font-semibold text-[#111827] tabular-nums dark:text-[#FAFAFA]">
                          PHP {p.pricePhp.toLocaleString()}
                        </span>
                        <span
                          className={`text-[12px] font-semibold ${
                            isLive || isEbookReady
                              ? 'text-accent-ink dark:text-[#FAFAFA]'
                              : 'text-[#6B7280] dark:text-[#A1A1AA]'
                          }`}
                        >
                          {p.externalUrl
                            ? 'Open web app ↗'
                            : isLive
                              ? 'Free trial'
                              : isEbookReady
                                ? p.previewUrl
                                  ? 'Sample + PDF ready'
                                  : 'PDF ready'
                                : 'In preparation'}
                        </span>
                      </div>
                    </a>
                  );
                })}
              </div>
            </section>

            {/* SIMPLE PRICING — Clean horizontal strip without filler */}
            <section className="mx-auto max-w-[1200px] border-t border-[#E5E7EB] px-4 py-12 sm:px-6 lg:py-14 dark:border-[#27272A]">
              <div className="max-w-2xl">
                <h2 className="text-[20px] font-semibold tracking-[-0.02em] text-[#111827] sm:text-[22px] dark:text-[#FAFAFA]">
                  Pay only when you need credits
                </h2>
                <p className="mt-1.5 text-[14px] leading-relaxed text-[#6B7280] dark:text-[#A1A1AA]">
                  Start with {freeUsesRemaining} free eligible tool uses. Calculators and core converters stay free. Need more? Pick a non-expiring QR Ph pack—no subscriptions.
                </p>
              </div>
              <div className="mt-7 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
                {CREDIT_PACKAGES.map((pkg) => (
                  <div
                    key={pkg.id}
                    className={`flex flex-col justify-between rounded-[6px] border p-4 sm:p-5 ${
                      pkg.recommended
                        ? 'border-accent-ink bg-[#FFFFFF] dark:border-[#FAFAFA] dark:bg-[#18181B]'
                        : 'border-[#E5E7EB] bg-[#FFFFFF] dark:border-[#27272A] dark:bg-[#18181B]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-[15px] font-semibold text-[#111827] dark:text-[#FAFAFA]">{pkg.name}</h3>
                        {pkg.recommended && (
                          <span className="rounded-[4px] bg-[#F4F4F5] px-2 py-0.5 text-[11px] font-semibold text-accent-ink dark:bg-[#27272A] dark:text-[#FAFAFA]">
                            Best value
                          </span>
                        )}
                      </div>
                      <p className="mt-2.5 font-mono text-[22px] font-semibold text-[#111827] tabular-nums dark:text-[#FAFAFA]">
                        PHP {pkg.pricePhp}
                      </p>
                      <p className="mt-0.5 font-mono text-[12px] text-accent-ink tabular-nums dark:text-[#FAFAFA]">
                        {pkg.credits} credits
                      </p>
                      <p className="mt-2 text-[12px] text-[#6B7280] dark:text-[#A1A1AA]">{pkg.note}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setPaywallPackageId(pkg.id);
                        setPaywallOpen(true);
                      }}
                      className={`mt-4 h-10 w-full rounded-md text-[13px] font-semibold transition-colors ${
                        pkg.recommended
                          ? 'bg-accent-fill text-white hover:bg-accent-fill-hover dark:bg-[#FAFAFA] dark:text-[#09090B]'
                          : 'border border-[#E5E7EB] bg-[#FAF9F6] text-[#111827] hover:border-line-hover dark:border-[#27272A] dark:bg-[#1F1F23] dark:text-[#FAFAFA]'
                      }`}
                    >
                      Buy {pkg.name}
                    </button>
                  </div>
                ))}
              </div>
            </section>

            {/* FAQ & UPDATES — Simple typographic dividers, minimal framing */}
            <section className="mx-auto max-w-[1200px] border-t border-[#E5E7EB] px-4 py-12 sm:px-6 lg:py-14 dark:border-[#27272A]">
              <div className="grid gap-10 lg:grid-cols-12">
                <div className="lg:col-span-7">
                  <h2 className="text-[20px] font-semibold tracking-[-0.02em] text-[#111827] sm:text-[22px] dark:text-[#FAFAFA]">
                    Common questions
                  </h2>
                  <div className="mt-4 divide-y divide-[#E5E7EB] dark:divide-[#27272A]">
                    {HOMEPAGE_FAQS.map((f) => (
                      <div key={f.q} className="py-4">
                        <h3 className="text-[14px] font-semibold text-[#111827] dark:text-[#FAFAFA]">{f.q}</h3>
                        <p className="mt-1.5 text-[13px] leading-[1.6] text-[#6B7280] dark:text-[#A1A1AA]">{f.a}</p>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="lg:col-span-5">
                  <div className="rounded-[6px] border border-[#E5E7EB] bg-[#FFFFFF] p-6 dark:border-[#27272A] dark:bg-[#18181B]">
                    <h2 className="text-[18px] font-bold text-[#111827] dark:text-[#FAFAFA]">Release updates</h2>
                    <p className="mt-1.5 text-[13px] leading-relaxed text-[#6B7280] dark:text-[#A1A1AA]">
                      A short email when new tools, updated Philippine tax tables, or finished editions are ready.
                    </p>
                    <form onSubmit={handleNewsletter} className="mt-4 space-y-2.5">
                      <input
                        type="email"
                        value={newsletterEmail}
                        onChange={(e) => setNewsletterEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="h-11 w-full rounded-md border border-[#E5E7EB] bg-[#FAF9F6] px-3.5 text-[14px] text-[#111827] outline-none focus:border-accent-ink dark:border-[#27272A] dark:bg-[#1F1F23] dark:text-[#FAFAFA]"
                      />
                      <button
                        type="submit"
                        className="h-11 w-full rounded-md bg-accent-fill text-[13px] font-semibold text-white transition-colors hover:bg-accent-fill-hover dark:bg-[#FAFAFA] dark:text-[#09090B]"
                      >
                        Subscribe
                      </button>
                      {newsletterMsg && (
                        <p className="text-[12px] font-medium text-accent-ink dark:text-[#FAFAFA]">{newsletterMsg}</p>
                      )}
                    </form>
                  </div>
                </div>
              </div>
            </section>
          </div>
        )}

        {/* ALL 111 TOOLS DIRECTORY */}
        {view === 'tools' && (
          <div className="mx-auto max-w-[1200px] px-4 py-10 sm:px-6">
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E5E7EB] pb-6 dark:border-[#27272A]">
              <div>
                <h1 className="text-[24px] font-semibold tracking-[-0.02em] text-[#111827] sm:text-[28px] dark:text-[#FAFAFA]">
                  All Tools
                </h1>
                <p className="mt-1 text-[14px] text-[#6B7280] dark:text-[#A1A1AA]">
                  {ALL_TOOLS.length} browser, calculator, document, and writing tools.
                </p>
              </div>
              <div className="flex w-full items-center gap-2 sm:w-auto">
                <div className="relative flex-1 sm:w-[280px]">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280] dark:text-[#A1A1AA]" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Filter tools (English or Tagalog)…"
                    className="h-10 w-full rounded-md border border-[#E5E7EB] bg-[#FFFFFF] pl-9 pr-3 text-[13px] text-[#111827] outline-none focus:border-accent-ink dark:border-[#27272A] dark:bg-[#18181B] dark:text-[#FAFAFA]"
                  />
                </div>
                <div className="inline-flex rounded-md border border-[#E5E7EB] bg-[#FFFFFF] p-0.5 dark:border-[#27272A] dark:bg-[#18181B]">
                  <button
                    type="button"
                    onClick={() => setDirectoryLayout('grid')}
                    aria-label="Grid view"
                    className={`rounded-[4px] p-2 transition-colors ${
                      directoryLayout === 'grid'
                        ? 'bg-[#F4F4F5] text-[#111827] dark:bg-[#1F1F23] dark:text-[#FAFAFA]'
                        : 'text-[#6B7280] dark:text-[#A1A1AA]'
                    }`}
                  >
                    <LayoutGrid className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDirectoryLayout('list')}
                    aria-label="List view"
                    className={`rounded-[4px] p-2 transition-colors ${
                      directoryLayout === 'list'
                        ? 'bg-[#F4F4F5] text-[#111827] dark:bg-[#1F1F23] dark:text-[#FAFAFA]'
                        : 'text-[#6B7280] dark:text-[#A1A1AA]'
                    }`}
                  >
                    <List className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Category filter bar */}
            <div className="mt-5 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setCategoryFilter('all')}
                className={`h-9 rounded-md border px-3.5 text-[13px] font-medium transition-colors ${
                  categoryFilter === 'all'
                    ? 'border-accent-ink bg-accent-fill text-white dark:border-[#FAFAFA] dark:bg-[#FAFAFA] dark:text-[#09090B]'
                    : 'border-[#E5E7EB] bg-[#FFFFFF] text-[#6B7280] hover:border-line-hover dark:border-[#27272A] dark:bg-[#18181B] dark:text-[#A1A1AA]'
                }`}
              >
                All ({ALL_TOOLS.length})
              </button>
              <button
                type="button"
                onClick={() => setCategoryFilter('free')}
                className={`h-9 rounded-md border px-3.5 text-[13px] font-medium tabular-nums transition-colors ${
                  categoryFilter === 'free'
                    ? 'border-accent-ink bg-accent-fill text-white dark:border-[#FAFAFA] dark:bg-[#FAFAFA] dark:text-[#09090B]'
                    : 'border-[#E5E7EB] bg-[#FFFFFF] text-[#6B7280] hover:border-line-hover dark:border-[#27272A] dark:bg-[#18181B] dark:text-[#A1A1AA]'
                }`}
              >
                Free ({allFreeTools.length})
              </button>
              {TOOL_CATEGORIES.map((c) => {
                const active = categoryFilter === c.id;
                const theme = CATEGORY_THEMES[c.id];
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setCategoryFilter(c.id)}
                    className={`inline-flex h-9 items-center gap-1.5 rounded-md border px-3 text-[13px] font-medium transition-colors ${
                      active
                        ? theme.activeClass
                        : 'border-[#E5E7EB] bg-[#FFFFFF] text-[#6B7280] hover:border-line-hover dark:border-[#27272A] dark:bg-[#18181B] dark:text-[#A1A1AA]'
                    }`}
                  >
                    <CategoryIcon categoryId={c.id} size={18} />
                    <span>{c.shortName}</span>
                  </button>
                );
              })}
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-[#6B7280] dark:text-[#A1A1AA]">
              <span className="font-medium">Category pages:</span>
              {TOOL_CATEGORIES.map((c) => (
                <a
                  key={c.id}
                  href={`/tools/category/${c.id}`}
                  onClick={(e) => {
                    if (!e.metaKey && !e.ctrlKey && e.button === 0) {
                      e.preventDefault();
                      openCategory(c.id);
                    }
                  }}
                  className="underline decoration-[#D1D5DB] underline-offset-2 hover:text-[#111827] dark:decoration-[#3F3F46] dark:hover:text-[#FAFAFA]"
                >
                  {c.name}
                </a>
              ))}
            </div>

            {/* Favorites / Recent strip when populated and viewing all */}
            {categoryFilter === 'all' && !searchQuery.trim() && (favoriteToolObjects.length > 0 || recentToolObjects.length > 0) && (
              <div className="mt-5 space-y-2.5 border-b border-[#E5E7EB] pb-5 dark:border-[#27272A]">
                {favoriteToolObjects.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="w-24 shrink-0 text-[12px] font-medium text-[#6B7280] dark:text-[#A1A1AA]">Saved</span>
                    <div className="flex flex-1 flex-wrap gap-1.5">
                      {favoriteToolObjects.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => openTool(t)}
                          className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#E5E7EB] bg-[#FFFFFF] px-2.5 py-1 text-[12px] font-medium text-[#111827] transition-colors hover:border-line-hover hover:bg-[#F4F4F5] dark:border-[#27272A] dark:bg-[#18181B] dark:text-[#FAFAFA] dark:hover:bg-[#1F1F23]"
                        >
                          <ToolIcon tool={t} size={18} />
                          <span>{t.name}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {recentToolObjects.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="w-24 shrink-0 text-[12px] font-medium text-[#6B7280] dark:text-[#A1A1AA]">Recent</span>
                    <div className="flex flex-1 flex-wrap gap-1.5">
                      {recentToolObjects.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => openTool(t)}
                          className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#E5E7EB] bg-[#FFFFFF] px-2.5 py-1 text-[12px] font-medium text-[#111827] transition-colors hover:border-line-hover hover:bg-[#F4F4F5] dark:border-[#27272A] dark:bg-[#18181B] dark:text-[#FAFAFA] dark:hover:bg-[#1F1F23]"
                        >
                          <ToolIcon tool={t} size={18} />
                          <span>{t.name}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Empty state with category illustration */}
            {filteredDirectoryTools.length === 0 ? (
              <div className="mt-10 flex flex-col items-center rounded-[6px] border border-[#E5E7EB] bg-[#FFFFFF] px-6 py-12 text-center dark:border-[#27272A] dark:bg-[#18181B]">
                <CategoryIcon
                  categoryId={categoryFilter !== 'all' && categoryFilter !== 'free' ? categoryFilter : 'writing'}
                  size={64}
                />
                <p className="mt-4 text-[16px] font-semibold text-[#111827] dark:text-[#FAFAFA]">No tools matched your search</p>
                <p className="mt-1 text-[13px] text-[#6B7280] dark:text-[#A1A1AA]">Try clearing your filter or searching with another word.</p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setCategoryFilter('all');
                  }}
                  className="mt-4 rounded-md bg-accent-fill px-4 py-2 text-[13px] font-semibold text-white dark:bg-[#FAFAFA] dark:text-[#09090B]"
                >
                  Show all tools
                </button>
              </div>
            ) : directoryLayout === 'grid' ? (
              <div className="mt-7 grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4 sm:gap-4">
                {filteredDirectoryTools.map((tool) => {
                  const theme = CATEGORY_THEMES[tool.category];
                  return (
                    <a
                      key={tool.id}
                      href={`/tools/${tool.slug}`}
                      onClick={(e) => {
                        if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0) {
                          e.preventDefault();
                          openTool(tool);
                        }
                      }}
                      className="shelf-card flex h-full flex-col items-start rounded-[6px] border border-[#E5E7EB] bg-[#FFFFFF] p-4 text-left hover:border-line-hover dark:border-[#27272A] dark:bg-[#18181B] dark:hover:border-[#3F3F46]"
                    >
                      <ToolIcon tool={tool} size={44} className="shelf-icon" />
                      <h2 className="mt-3 text-[14px] font-semibold leading-snug text-[#111827] sm:text-[15px] dark:text-[#FAFAFA]">
                        {tool.name}
                      </h2>
                      <p className="mt-1 line-clamp-2 flex-1 text-[12px] leading-[1.45] text-[#6B7280] sm:text-[13px] dark:text-[#A1A1AA]">
                        {tool.description}
                      </p>
                      <div className="mt-3 flex w-full items-center justify-between gap-2 text-[12px]">
                        <span className={`truncate font-medium ${theme.textClass}`}>
                          {TOOL_CATEGORIES.find((c) => c.id === tool.category)?.shortName}
                        </span>
                        <span className="shrink-0 font-mono text-[#6B7280] tabular-nums dark:text-[#A1A1AA]">
                          {tool.permanentlyFree ? 'Free' : `${tool.creditCost} cr`}
                        </span>
                      </div>
                      {tool.status === 'requires_provider' && (
                        <span className="mt-1.5 text-[11px] font-medium text-[#A4521C] dark:text-[#FFB783]">
                          External provider pending
                        </span>
                      )}
                    </a>
                  );
                })}
              </div>
            ) : (
              <div className="mt-6 divide-y divide-[#E5E7EB] rounded-[6px] border border-[#E5E7EB] bg-[#FFFFFF] dark:divide-[#27272A] dark:border-[#27272A] dark:bg-[#18181B]">
                {filteredDirectoryTools.map((tool) => {
                  const theme = CATEGORY_THEMES[tool.category];
                  return (
                    <a
                      key={tool.id}
                      href={`/tools/${tool.slug}`}
                      onClick={(e) => {
                        if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0) {
                          e.preventDefault();
                          openTool(tool);
                        }
                      }}
                      className="flex w-full items-center gap-3.5 px-4 py-3 text-left transition-colors hover:bg-[#FAF9F6] dark:hover:bg-[#1F1F23]"
                    >
                      <ToolIcon tool={tool} size={36} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[14px] font-semibold text-[#111827] dark:text-[#FAFAFA]">{tool.name}</p>
                        <p className="truncate text-[12px] text-[#6B7280] dark:text-[#A1A1AA]">{tool.description}</p>
                      </div>
                      <span className={`hidden sm:inline shrink-0 text-[12px] font-medium ${theme.textClass}`}>
                        {TOOL_CATEGORIES.find((c) => c.id === tool.category)?.shortName}
                      </span>
                      <span className="w-14 shrink-0 text-right font-mono text-[12px] text-[#6B7280] tabular-nums dark:text-[#A1A1AA]">
                        {tool.permanentlyFree ? 'Free' : `${tool.creditCost} cr`}
                      </span>
                    </a>
                  );
                })}
              </div>
            )}
            <AdSlot placement="directory" hideAds={isAdmin || creditBalance > 0} />
          </div>
        )}

        {/* TOOL CATEGORY PAGE */}
        {view === 'tool-category' && activeCategoryId && (
          <CategoryPageView
            categoryId={activeCategoryId}
            onNavigateHome={() => navigate('home')}
            onNavigateTools={() => navigate('tools')}
            onNavigateCategory={openCategory}
            onOpenTool={openTool}
          />
        )}

        {/* ID PICTURE SPECS CLUSTER (/id-picture and /id-picture/:slug) */}
        {(view === 'id-picture-hub' || view === 'id-picture-spec') && (
          <IdPictureClusterView
            spec={view === 'id-picture-spec' && activeIdSpecSlug ? getIdPictureSpec(activeIdSpecSlug) : null}
            onNavigateHome={() => navigate('home')}
            onNavigateHub={() => openIdPictureSpec()}
            onOpenSpec={(slug) => openIdPictureSpec(slug)}
            onLaunchMakerWithPreset={launchIdMakerWithPreset}
          />
        )}

        {/* PLE FUNNEL (/ple, /ple/:subject, /ple/daily-quiz) */}
        {(view === 'ple-hub' || view === 'ple-subject' || view === 'ple-daily-quiz') && (
          <PleFunnelView
            mode={view === 'ple-daily-quiz' ? 'daily-quiz' : view === 'ple-subject' ? 'subject' : 'hub'}
            subjectId={activePleSubjectId}
            onNavigateHome={() => navigate('home')}
            onNavigatePleHub={() => navigate('ple-hub')}
            onOpenPleSubject={openPleSubject}
            onOpenDailyQuiz={() => navigate('ple-daily-quiz')}
            onLaunchFullQBank={() => navigate('med-board-qbank')}
            onOpenProductPage={() => {
              const qbankProd = INITIAL_PRODUCTS.find((p) => p.id === 'med-board-qbank');
              if (qbankProd) openProduct(qbankProd);
            }}
            onEmailCaptured={(source) => trackEvent('email_captured', { source })}
          />
        )}

        {/* RADPHRASE MOAT PAGES (/radphrase and /radphrase/philhealth-rsp) */}
        {(view === 'radphrase' || view === 'radphrase-philhealth-rsp') && (
          <RadPhraseMoatView
            subpage={view === 'radphrase-philhealth-rsp' ? 'philhealth-rsp' : 'hub'}
            onNavigateHome={() => navigate('home')}
            onNavigateRadPhrase={() => navigate('radphrase')}
            onNavigatePhilHealthRsp={() => navigate('radphrase-philhealth-rsp')}
            onOpenRadPhraseProduct={() => {
              const prod = INITIAL_PRODUCTS.find((p) => p.id === 'radphrase-studio');
              if (prod) openProduct(prod);
            }}
            onOpenPhrasebookProduct={() => {
              const prod = INITIAL_PRODUCTS.find((p) => p.id === 'radiology-phrasebook');
              if (prod) openProduct(prod);
            }}
          />
        )}

        {/* HEALTH & WELLNESS SECTION (/health, /health/:slug, /health/articles/:slug, /health/standards) */}
        {(view === 'health-hub' ||
          view === 'health-tool' ||
          view === 'health-article' ||
          view === 'health-standards') && (
          <Suspense
            fallback={
              <div className="mx-auto max-w-[1160px] px-4 py-10 sm:px-6">
                <div className="min-h-[360px] rounded-[6px] border border-[#E5E7EB] bg-[#FFFFFF] p-6 text-[13px] text-[#6B7280] dark:border-[#27272A] dark:bg-[#18181B] dark:text-[#A1A1AA]">
                  Loading Health &amp; Wellness workspace…
                </div>
              </div>
            }
          >
            <HealthSectionView
              mode={
                view === 'health-standards'
                  ? 'standards'
                  : view === 'health-article'
                    ? 'article'
                    : view === 'health-tool'
                      ? 'tool'
                      : 'hub'
              }
              slug={activeHealthSlug}
              onNavigateHome={() => navigate('home')}
              onNavigateHealthHub={() => navigate('health-hub')}
              onOpenHealthTool={openHealthTool}
              onOpenHealthArticle={openHealthArticle}
              onOpenHealthStandards={() => navigate('health-standards')}
              onNavigateStore={() => navigate('store')}
            />
          </Suspense>
        )}

        {/* ORDER STATUS PAGE (/orders/:ref) */}
        {view === 'order-status' && (
          <OrderStatusView
            initialRef={activeOrderRef}
            onNavigateHome={() => navigate('home')}
            onNavigateMyShelf={() => navigate('myshelf')}
            onLookupRef={(ref) => {
              setActiveOrderRef(ref);
              pushUrlPath(`/orders/${encodeURIComponent(ref)}`);
            }}
          />
        )}

        {/* TOOL WORKSPACE */}
        {view === 'tool-detail' && selectedTool && (
          <>
            <ToolBreadcrumbs
              tool={selectedTool}
              onNavigateHome={() => navigate('home')}
              onNavigateTools={() => navigate('tools')}
              onNavigateCategory={openCategory}
            />
            <div className="min-h-[420px]">
              <Suspense
                fallback={
                  <div className="mx-auto max-w-[1040px] px-4 py-8 sm:px-6">
                    <div className="min-h-[360px] rounded-[6px] border border-[#E5E7EB] bg-[#FFFFFF] p-6 text-[13px] text-[#6B7280] dark:border-[#27272A] dark:bg-[#18181B] dark:text-[#A1A1AA]">
                      Loading interactive tool…
                    </div>
                  </div>
                }
              >
                <ToolRunner
                  tool={selectedTool}
                  allTools={ALL_TOOLS}
                  products={INITIAL_PRODUCTS}
                  isFavorite={favorites.includes(selectedTool.id)}
                  freeUsesRemaining={freeUsesRemaining}
                  creditBalance={creditBalance}
                  onToggleFavorite={handleToggleFavorite}
                  onBack={() => navigate('tools')}
                  onOpenTool={openTool}
                  onOpenProduct={openProduct}
                  onSuccessfulUse={handleSuccessfulUse}
                />
              </Suspense>
            </div>
            <ToolRichContentSection
              tool={selectedTool}
              onOpenTool={openTool}
              onNavigateCategory={openCategory}
            />
            {selectedTool.permanentlyFree && (
              <div className="mx-auto max-w-[1120px] px-4 pb-10 sm:px-6">
                <AdSlot placement="freeTool" hideAds={isAdmin || creditBalance > 0} />
              </div>
            )}
          </>
        )}

        {/* DIGITAL STORE / STUDYSHELF / BUSINESSSHELF */}
        {(view === 'store' || view === 'studyshelf' || view === 'businessshelf') && (
          <div className="mx-auto max-w-[1200px] px-4 py-10 sm:px-6">
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E5E7EB] pb-6 dark:border-[#27272A]">
              <div>
                <h1 className="text-[24px] font-semibold tracking-[-0.02em] text-[#111827] sm:text-[28px] dark:text-[#FAFAFA]">
                  {view === 'studyshelf' ? 'StudyShelf' : view === 'businessshelf' ? 'BusinessShelf' : 'Digital Store'}
                </h1>
                <p className="mt-1 text-[14px] text-[#6B7280] dark:text-[#A1A1AA]">
                  Web applications, printable workbooks, templates, and forthcoming publications.
                </p>
              </div>
              {view === 'studyshelf' && (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => navigate('med-board-qbank')}
                    className="inline-flex h-10 items-center gap-2 rounded-md bg-accent-fill px-4 text-[13px] font-semibold text-white hover:bg-accent-fill-hover dark:bg-[#FAFAFA] dark:text-[#09090B] whitespace-nowrap"
                  >
                    Medical Board QBank
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('stats-pro')}
                    className="inline-flex h-10 items-center gap-2 rounded-md border border-[#E5E7EB] bg-[#FFFFFF] px-4 text-[13px] font-semibold text-[#111827] hover:border-line-hover dark:border-[#27272A] dark:bg-[#18181B] dark:text-[#FAFAFA] whitespace-nowrap"
                  >
                    Research Stats Pro
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
              {view === 'businessshelf' && (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => navigate('shiftcraft')}
                    className="inline-flex h-10 items-center gap-1.5 rounded-md bg-accent-fill px-3.5 text-[13px] font-semibold text-white hover:bg-accent-fill-hover dark:bg-[#FAFAFA] dark:text-[#09090B] whitespace-nowrap"
                  >
                    ShiftCraft
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('rentfolio')}
                    className="inline-flex h-10 items-center gap-1.5 rounded-md border border-[#E5E7EB] bg-[#FFFFFF] px-3.5 text-[13px] font-semibold text-[#111827] hover:border-line-hover dark:border-[#27272A] dark:bg-[#18181B] dark:text-[#FAFAFA] whitespace-nowrap"
                  >
                    Rentfolio
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('payroll-pro')}
                    className="inline-flex h-10 items-center gap-1.5 rounded-md border border-[#E5E7EB] bg-[#FFFFFF] px-3.5 text-[13px] font-semibold text-[#111827] hover:border-line-hover dark:border-[#27272A] dark:bg-[#18181B] dark:text-[#FAFAFA] whitespace-nowrap"
                  >
                    Payroll Pro
                  </button>
                  <a
                    href="https://radphrase-studio.ai.studio/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-10 items-center gap-1.5 rounded-md border border-[#E5E7EB] bg-[#FFFFFF] px-3.5 text-[13px] font-semibold text-accent-ink hover:border-line-hover dark:border-[#27272A] dark:bg-[#18181B] dark:text-[#FAFAFA] whitespace-nowrap"
                  >
                    RadPhrase Studio
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              )}
            </div>

            {view === 'store' && (
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-2">
                  {['all', 'Software', 'Ebook', 'Workbook', 'Template', 'Question Bank'].map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setStoreFilter(cat)}
                      className={`h-9 rounded-md border px-3.5 text-[13px] font-medium transition-colors ${
                        storeFilter === cat
                          ? 'border-accent-ink bg-accent-fill text-white dark:border-[#FAFAFA] dark:bg-[#FAFAFA] dark:text-[#09090B]'
                          : 'border-[#E5E7EB] bg-[#FFFFFF] text-[#6B7280] hover:border-line-hover dark:border-[#27272A] dark:bg-[#18181B] dark:text-[#A1A1AA]'
                      }`}
                    >
                      {cat === 'all' ? `All (${INITIAL_PRODUCTS.length})` : cat}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    trackEvent('tutorial_opened', { tutorial_id: DIGITAL_STORE_OVERVIEW_TUTORIAL.id, location: 'store_header' });
                    setActiveTutorialModal(DIGITAL_STORE_OVERVIEW_TUTORIAL);
                  }}
                  className="inline-flex h-9 items-center gap-2 rounded-md border border-[#111827] bg-[#111827] px-3.5 text-[13px] font-semibold text-white hover:bg-[#1F2937] dark:border-[#FAFAFA] dark:bg-[#FAFAFA] dark:text-[#09090B] dark:hover:bg-[#E4E4E7]"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  Watch {DIGITAL_STORE_OVERVIEW_TUTORIAL.durationLabel} Store Tour
                </button>
              </div>
            )}

            <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredProducts.map((p) => {
                const isLive = isLiveSoftwareProduct(p);
                const isEbookReady = isPublishedAttachedEbook(p);
                const productTutorial = getProductTutorial(p.id);
                return (
                  <a
                    key={p.id}
                    href={`/products/${p.slug}`}
                    onClick={(e) => {
                      if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0) {
                        e.preventDefault();
                        openProduct(p);
                      }
                    }}
                    className="shelf-card flex h-full flex-col rounded-[6px] border border-[#E5E7EB] bg-[#FFFFFF] p-5 text-left hover:border-line-hover dark:border-[#27272A] dark:bg-[#18181B] dark:hover:border-[#3F3F46]"
                  >
                    <div className="flex w-full items-start justify-between gap-3">
                      <ProductIllustration product={p} size={56} className="shelf-icon" />
                      <div className="flex items-center gap-1.5">
                        {productTutorial && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              trackEvent('tutorial_opened', { tutorial_id: productTutorial.id, location: 'store_card' });
                              setActiveTutorialModal(productTutorial);
                            }}
                            title={`Watch ${productTutorial.durationLabel} narrated walkthrough`}
                            className="inline-flex items-center gap-1 rounded-[4px] border border-[#E5E7EB] bg-[#FFFFFF] px-2 py-0.5 text-[11px] font-medium text-[#111827] hover:border-[#111827] dark:border-[#27272A] dark:bg-[#09090B] dark:text-[#FAFAFA] dark:hover:border-[#FAFAFA]"
                          >
                            <Play className="h-2.5 w-2.5 fill-current" />
                            Video
                          </button>
                        )}
                        <span className="rounded-[4px] border border-[#E5E7EB] bg-[#FAF9F6] px-2 py-0.5 text-[11px] font-medium text-[#6B7280] dark:border-[#27272A] dark:bg-[#1F1F23] dark:text-[#A1A1AA]">
                          {p.category}
                        </span>
                      </div>
                    </div>
                    <p className="mt-3 font-mono text-[11px] text-[#6B7280] dark:text-[#A1A1AA]">
                      {p.formats.join(' · ')}
                      {isEbookReady && p.pageCount ? ` · ${p.pageCount} pages` : ''}
                    </p>
                    <h2 className="mt-1 text-[16px] font-semibold text-[#111827] dark:text-[#FAFAFA]">{p.name}</h2>
                    <p className="mt-1 flex-1 text-[13px] leading-[1.5] text-[#6B7280] dark:text-[#A1A1AA]">{p.tagline}</p>
                    <div className="mt-4 flex w-full items-center justify-between border-t border-[#E5E7EB] pt-3 dark:border-[#27272A]">
                      <span className="font-mono text-[14px] font-semibold text-[#111827] tabular-nums dark:text-[#FAFAFA]">
                        PHP {p.pricePhp.toLocaleString()}
                      </span>
                      <span className={`text-[12px] font-semibold ${
                        isLive || isEbookReady || p.id === 'medledger' || p.id === 'clinic-website-template' || p.id === 'airbnb-website-template' || p.id === 'dental-studio-template'
                          ? 'text-accent-ink dark:text-[#FAFAFA]'
                          : 'text-[#6B7280] dark:text-[#A1A1AA]'
                      }`}>
                        {p.externalUrl
                          ? 'Open web app ↗'
                          : p.id === 'clinic-website-template' || p.id === 'airbnb-website-template' || p.id === 'dental-studio-template'
                            ? 'Interactive preview ready'
                            : p.id === 'medledger'
                              ? 'Interactive app ready'
                              : isLive
                                ? 'Free trial'
                                : isEbookReady
                                  ? p.previewUrl
                                    ? 'Sample + PDF ready'
                                    : 'PDF ready'
                                  : 'In preparation'}
                      </span>
                    </div>
                  </a>
                );
              })}
            </div>
          </div>
        )}

        {/* PRODUCT DETAIL */}
        {view === 'product-detail' && selectedProduct && (
          <div className="mx-auto max-w-[1040px] px-4 py-10 sm:px-6">
            <button
              type="button"
              onClick={() => navigate('store')}
              className="mb-6 text-[13px] font-medium text-[#6B7280] hover:text-[#111827] dark:text-[#A1A1AA] dark:hover:text-[#FAFAFA]"
            >
              ← Back to Digital Store
            </button>
            <div className="grid items-start gap-8 lg:grid-cols-12">
              <div className="flex min-h-[260px] items-center justify-center rounded-[6px] border border-[#E5E7EB] bg-[#FFFFFF] p-8 lg:col-span-5 dark:border-[#27272A] dark:bg-[#18181B]">
                <ProductIllustration product={selectedProduct} size={200} priority />
              </div>
              <div className="flex flex-col lg:col-span-7">
                <p className="text-[12px] font-semibold text-accent-ink dark:text-[#FAFAFA]">
                  {selectedProduct.division} · {selectedProduct.category}
                </p>
                <h1 className="mt-1.5 text-[24px] font-semibold tracking-[-0.02em] text-[#111827] sm:text-[28px] dark:text-[#FAFAFA]">
                  {selectedProduct.name}
                </h1>
                <p className="mt-3 text-[15px] leading-[1.6] text-[#6B7280] dark:text-[#A1A1AA]">
                  {selectedProduct.description}
                </p>
                <div className="mt-5 divide-y divide-[#E5E7EB] border-y border-[#E5E7EB] text-[14px] dark:divide-[#27272A] dark:border-[#27272A]">
                  <div className="flex justify-between py-2.5">
                    <span className="text-[#6B7280] dark:text-[#A1A1AA]">Price</span>
                    <strong className="font-mono text-[#111827] tabular-nums dark:text-[#FAFAFA]">
                      PHP {selectedProduct.pricePhp.toLocaleString()}
                    </strong>
                  </div>
                  <div className="flex justify-between py-2.5">
                    <span className="text-[#6B7280] dark:text-[#A1A1AA]">Format</span>
                    <span className="text-[#111827] dark:text-[#FAFAFA]">{selectedProduct.formats.join(', ')}</span>
                  </div>
                  {isPublishedAttachedEbook(selectedProduct) && (selectedProduct.pageCount || selectedProduct.fileSizeLabel) && (
                    <div className="flex justify-between gap-4 py-2.5">
                      <span className="text-[#6B7280] dark:text-[#A1A1AA]">Edition</span>
                      <span className="text-right font-mono text-[#111827] tabular-nums dark:text-[#FAFAFA]">
                        {[
                          selectedProduct.pageCount ? `${selectedProduct.pageCount} pages` : null,
                          selectedProduct.fileSizeLabel || null,
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between gap-4 py-2.5">
                    <span className="text-[#6B7280] dark:text-[#A1A1AA]">Compatibility</span>
                    <span className="text-right text-[#111827] dark:text-[#FAFAFA]">{selectedProduct.compatibility}</span>
                  </div>
                </div>

                {selectedProduct.id === 'shiftcraft' ? (
                  <div className="mt-5 rounded-md border border-[#E5E7EB] bg-[#F4F4F5] p-4 text-[13px] text-[#111827] dark:border-[#27272A] dark:bg-[#1F1F23] dark:text-[#FAFAFA]">
                    <p className="font-semibold">Free web trial + one-time license (PHP 1,290 via QR Ph)</p>
                    <p className="mt-1 leading-relaxed text-[#6B7280] dark:text-[#A1A1AA]">
                      Try ShiftCraft free with up to <strong>4 active staff</strong>, a <strong>1-week view</strong>, and watermarked printouts. Upgrade once via QR Ph to unlock unlimited staff, 2-week and monthly views, Excel/CSV/JSON backup, and a watermarked offline HTML download.
                    </p>
                  </div>
                ) : selectedProduct.id === 'rentfolio' ? (
                  <div className="mt-5 rounded-md border border-[#E5E7EB] bg-[#F4F4F5] p-4 text-[13px] text-[#111827] dark:border-[#27272A] dark:bg-[#1F1F23] dark:text-[#FAFAFA]">
                    <p className="font-semibold">Free web trial + one-time license (PHP 1,490 via QR Ph)</p>
                    <p className="mt-1 leading-relaxed text-[#6B7280] dark:text-[#A1A1AA]">
                      Try Rentfolio free with up to <strong>3 rental units</strong>, a <strong>1-month ledger view</strong>, and watermarked statements. Upgrade once via QR Ph for unlimited properties, quarterly/annual cashflow summaries, Excel/CSV/JSON backup, and an offline HTML download.
                    </p>
                  </div>
                ) : selectedProduct.id === 'ph-salary-payroll-pro' ? (
                  <div className="mt-5 rounded-md border border-[#E5E7EB] bg-[#F4F4F5] p-4 text-[13px] text-[#111827] dark:border-[#27272A] dark:bg-[#1F1F23] dark:text-[#FAFAFA]">
                    <p className="font-semibold">Free web trial + one-time license (PHP 599 via QR Ph)</p>
                    <p className="mt-1 leading-relaxed text-[#6B7280] dark:text-[#A1A1AA]">
                      Try Philippine Salary &amp; Payroll Pro free with up to <strong>3 active employees</strong> and watermarked payslips. Upgrade once via QR Ph for unlimited employees, clean batch payslips, 13th month workbook exports, and an offline HTML register.
                    </p>
                  </div>
                ) : selectedProduct.id === 'research-stats-pro' ? (
                  <div className="mt-5 rounded-md border border-[#E5E7EB] bg-[#F4F4F5] p-4 text-[13px] text-[#111827] dark:border-[#27272A] dark:bg-[#1F1F23] dark:text-[#FAFAFA]">
                    <p className="font-semibold">Free web trial + one-time license (PHP 499 via QR Ph)</p>
                    <p className="mt-1 leading-relaxed text-[#6B7280] dark:text-[#A1A1AA]">
                      Try Research Statistics Calculator Pro free (up to <strong>15 CSV rows</strong>: Descriptive, Pearson r &amp; Regression, Welch&apos;s t-test). Upgrade once via QR Ph for unlimited rows, One-Way ANOVA, Chi-Square, Mann-Whitney U, assumption checks, exports, and an APA HTML report.
                    </p>
                  </div>
                ) : selectedProduct.id === 'med-board-qbank' ? (
                  <div className="mt-5 rounded-md border border-[#E5E7EB] bg-[#F4F4F5] p-4 text-[13px] text-[#111827] dark:border-[#27272A] dark:bg-[#1F1F23] dark:text-[#FAFAFA]">
                    <p className="font-semibold">Free web trial + one-time license (PHP 990 via QR Ph)</p>
                    <p className="mt-1 leading-relaxed text-[#6B7280] dark:text-[#A1A1AA]">
                      Try the first <strong>15 questions per subject (180 free)</strong> plus 15-item mock exams. Upgrade once via QR Ph to unlock all <strong>1,935 original board-style PLE questions</strong> across 12 subjects, 25–100 item timed mock simulations, high-yield pearl flashcards, printable study sheets, and JSON backups.
                    </p>
                  </div>
                ) : selectedProduct.externalUrl ? (
                  <div className="mt-5 rounded-md border border-[#E5E7EB] bg-[#F4F4F5] p-4 text-[13px] text-[#111827] dark:border-[#27272A] dark:bg-[#1F1F23] dark:text-[#FAFAFA]">
                    <p className="font-semibold">Hosted web workspace (radphrase-studio.ai.studio)</p>
                    <p className="mt-1 leading-relaxed text-[#6B7280] dark:text-[#A1A1AA]">
                      RadPhrase Studio is live and linked directly from The Idea Shelf. Open it in a new browser tab to use structured reporting phrases and macros.
                    </p>
                  </div>
                ) : selectedProduct.id === 'clinic-website-template' ||
                  selectedProduct.id === 'airbnb-website-template' ||
                  selectedProduct.id === 'dental-studio-template' ? (
                  <div className="mt-6 rounded-md border border-line-hover bg-[#F4F4F5]/55 dark:bg-[#27272A] p-4 text-xs text-accent-ink dark:text-[#E4E4E7]">
                    <p className="font-semibold">
                      Live Interactive Preview + One-Time Download (PHP {selectedProduct.pricePhp.toLocaleString()} via QR Ph)
                    </p>
                    <p className="mt-1 leading-relaxed">
                      Customize your brand name, tagline, location, contact details, and accent color live on desktop and mobile, then download a clean, self-contained HTML + README ZIP package once verified.
                    </p>
                  </div>
                ) : isPublishedAttachedEbook(selectedProduct) ? (
                  <div className="mt-5 rounded-md border border-[#E5E7EB] bg-[#F4F4F5] p-4 text-[13px] text-[#111827] dark:border-[#27272A] dark:bg-[#1F1F23] dark:text-[#FAFAFA]">
                    <p className="font-semibold">
                      {canDownloadSelectedEbook
                        ? selectedEbookEntitlement
                          ? `Unlocked PDF Edition · License ${selectedEbookEntitlement.licenseId}`
                          : 'Owner Access — Full PDF Ready to Download'
                        : `Published PDF Edition · One-time unlock (PHP ${selectedProduct.pricePhp.toLocaleString()} via QR Ph)`}
                    </p>
                    {selectedProduct.editorialNote && (
                      <p className="mt-1.5 leading-relaxed text-[#6B7280] dark:text-[#A1A1AA]">
                        {selectedProduct.editorialNote}
                      </p>
                    )}
                    <p className="mt-1.5 leading-relaxed text-[#6B7280] dark:text-[#A1A1AA]">
                      {canDownloadSelectedEbook
                        ? 'Your account can download the full verified PDF directly below or anytime from My Shelf.'
                        : 'Read the free sample first, then unlock the full downloadable PDF once via QR Ph. Access unlocks after manual owner verification and stays available in My Shelf.'}
                    </p>
                  </div>
                ) : (
                  <div className="mt-5 rounded-md border border-[#FBE3CE] bg-[#FFF3E9] p-4 text-[13px] text-[#9A4B16] dark:border-[#543B2E] dark:bg-[#392920] dark:text-[#FFC498]">
                    Draft mode — downloadable files haven&apos;t been attached yet. Checkout stays off until the owner publishes verified files in Admin.
                  </div>
                )}

                <div className="mt-5 flex flex-wrap gap-3">
                  {selectedProduct.id === 'shiftcraft' && (
                    <button
                      type="button"
                      onClick={() => navigate('shiftcraft')}
                      className="inline-flex h-11 items-center gap-2 rounded-md bg-accent-fill px-5 text-[14px] font-semibold text-white hover:bg-accent-fill-hover dark:bg-[#FAFAFA] dark:text-[#09090B]"
                    >
                      Try Free / Launch ShiftCraft
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  )}
                  {selectedProduct.id === 'rentfolio' && (
                    <button
                      type="button"
                      onClick={() => navigate('rentfolio')}
                      className="inline-flex h-11 items-center gap-2 rounded-md bg-accent-fill px-5 text-[14px] font-semibold text-white hover:bg-accent-fill-hover dark:bg-[#FAFAFA] dark:text-[#09090B]"
                    >
                      Try Free / Launch Rentfolio
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  )}
                  {selectedProduct.id === 'ph-salary-payroll-pro' && (
                    <button
                      type="button"
                      onClick={() => navigate('payroll-pro')}
                      className="inline-flex h-11 items-center gap-2 rounded-md bg-accent-fill px-5 text-[14px] font-semibold text-white hover:bg-accent-fill-hover dark:bg-[#FAFAFA] dark:text-[#09090B]"
                    >
                      Try Free / Launch Payroll Pro
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  )}
                  {selectedProduct.id === 'research-stats-pro' && (
                    <button
                      type="button"
                      onClick={() => navigate('stats-pro')}
                      className="inline-flex h-11 items-center gap-2 rounded-md bg-accent-fill px-5 text-[14px] font-semibold text-white hover:bg-accent-fill-hover dark:bg-[#FAFAFA] dark:text-[#09090B]"
                    >
                      Try Free / Launch Stats Pro
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  )}
                  {selectedProduct.id === 'med-board-qbank' && (
                    <button
                      type="button"
                      onClick={() => navigate('med-board-qbank')}
                      className="inline-flex h-11 items-center gap-2 rounded-md bg-accent-fill px-5 text-[14px] font-semibold text-white hover:bg-accent-fill-hover dark:bg-[#FAFAFA] dark:text-[#09090B]"
                    >
                      Try Free / Launch Question Bank
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  )}
                  {selectedProduct.id === 'medledger' && (
                    <button
                      type="button"
                      onClick={() => navigate('medledger')}
                      className="inline-flex h-11 items-center gap-2 rounded-md bg-accent-fill px-5 text-[14px] font-semibold text-white hover:opacity-90"
                    >
                      Open MedLedger PH
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  )}
                  {(selectedProduct.id === 'clinic-website-template' ||
                    selectedProduct.id === 'airbnb-website-template' ||
                    selectedProduct.id === 'dental-studio-template') && (
                    <button
                      type="button"
                      onClick={() => openTemplate(selectedProduct.id as TemplateId)}
                      className="inline-flex h-11 items-center gap-2 rounded-md bg-accent-fill px-5 text-[14px] font-semibold text-white hover:bg-accent-fill-hover dark:bg-[#FAFAFA] dark:text-[#09090B]"
                    >
                      Preview &amp; Customize Template
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  )}
                  {isPublishedAttachedEbook(selectedProduct) && (
                    <>
                      {canDownloadSelectedEbook ? (
                        <button
                          type="button"
                          disabled={ebookDownloading}
                          onClick={() => {
                            trackEvent('ebook_download_started', { product_id: selectedProduct.id });
                            trackFileDownload({
                              fileName: selectedProduct.fileName || `${selectedProduct.slug}.pdf`,
                              fileExtension: 'pdf',
                              productId: selectedProduct.id,
                              kind: 'full_pdf',
                            });
                            handleDownloadSelectedEbook(selectedProduct);
                          }}
                          className="inline-flex h-11 items-center gap-2 rounded-md bg-accent-fill px-5 text-[14px] font-semibold text-white hover:bg-accent-fill-hover disabled:opacity-50 dark:bg-[#FAFAFA] dark:text-[#09090B]"
                        >
                          <Download className="h-4 w-4" />
                          {ebookDownloading ? 'Preparing PDF…' : 'Download Full PDF'}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            trackEvent('qrph_checkout_opened', {
                              product_id: selectedProduct.id,
                              price_php: selectedProduct.pricePhp,
                            });
                            setEbookLicenseModalOpen(true);
                          }}
                          className="inline-flex h-11 items-center gap-2 rounded-md bg-accent-fill px-5 text-[14px] font-semibold text-white hover:bg-accent-fill-hover dark:bg-[#FAFAFA] dark:text-[#09090B]"
                        >
                          <Lock className="h-4 w-4" />
                          Unlock Full PDF (PHP {selectedProduct.pricePhp.toLocaleString()})
                        </button>
                      )}
                      {selectedProduct.previewUrl && (
                        <a
                          href={selectedProduct.previewUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => {
                            trackEvent('sample_pdf_opened', { product_id: selectedProduct.id });
                            trackFileDownload({
                              fileName: selectedProduct.previewUrl?.split('/').pop() || `${selectedProduct.slug}-sample.pdf`,
                              fileExtension: 'pdf',
                              productId: selectedProduct.id,
                              kind: 'sample',
                            });
                          }}
                          className="inline-flex h-11 items-center gap-2 rounded-md border border-[#E5E7EB] bg-[#FFFFFF] px-4 text-[14px] font-medium text-[#111827] hover:border-line-hover dark:border-[#27272A] dark:bg-[#18181B] dark:text-[#FAFAFA]"
                        >
                          <FileText className="h-4 w-4" />
                          Preview {selectedProduct.previewLabel || 'Sample PDF'}
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                    </>
                  )}
                  {selectedProduct.externalUrl && (
                    <a
                      href={selectedProduct.externalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-11 items-center gap-2 rounded-md bg-accent-fill px-5 text-[14px] font-semibold text-white hover:bg-accent-fill-hover dark:bg-[#FAFAFA] dark:text-[#09090B]"
                    >
                      Open {selectedProduct.name}
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => handleToggleWishlist(selectedProduct.id)}
                    className="inline-flex h-11 items-center gap-2 rounded-md border border-[#E5E7EB] bg-[#FFFFFF] px-4 text-[14px] font-medium text-[#111827] hover:border-line-hover dark:border-[#27272A] dark:bg-[#18181B] dark:text-[#FAFAFA]"
                  >
                    {wishlist.includes(selectedProduct.id) ? (
                      <BookmarkCheck className="h-4 w-4 text-accent-ink dark:text-[#FAFAFA]" />
                    ) : (
                      <Bookmark className="h-4 w-4" />
                    )}
                    {wishlist.includes(selectedProduct.id) ? 'Saved to Wishlist' : 'Save to Wishlist'}
                  </button>
                </div>

                {ebookDownloadError && isPublishedAttachedEbook(selectedProduct) && (
                  <p className="mt-3 rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-[13px] text-red-700 dark:border-red-900/40 dark:bg-red-950/30 dark:text-red-300">
                    {ebookDownloadError}
                  </p>
                )}
              </div>
            </div>

            {(() => {
              const prodTutorial = getProductTutorial(selectedProduct.id);
              if (!prodTutorial) return null;
              return (
                <section className="mt-10" aria-label={`${selectedProduct.name} narrated walkthrough`}>
                  <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
                    <div>
                      <p className="font-mono text-[11px] uppercase tracking-wider text-accent-ink dark:text-[#A1A1AA]">
                        Short Walkthrough Video · {prodTutorial.durationLabel}
                      </p>
                      <h2 className="mt-0.5 text-[18px] font-semibold tracking-tight text-[#111827] dark:text-[#FAFAFA]">
                        See how {selectedProduct.name} works
                      </h2>
                    </div>
                    <p className="text-[12px] text-[#6B7280] dark:text-[#A1A1AA]">
                      Narrated slideshow with English voiceover &amp; captions
                    </p>
                  </div>
                  <NarratedTutorialPlayer
                    tutorial={prodTutorial}
                    onPlayStart={() =>
                      trackEvent('tutorial_played', {
                        tutorial_id: prodTutorial.id,
                        location: 'product_detail',
                      })
                    }
                  />
                </section>
              );
            })()}

            <SeoGuideSection idOrSlug={selectedProduct.id} shareLabel="Share product link" />

            {(selectedProduct.id === 'shiftcraft' ||
              selectedProduct.id === 'rentfolio' ||
              selectedProduct.id === 'ph-salary-payroll-pro' ||
              selectedProduct.id === 'research-stats-pro' ||
              selectedProduct.id === 'med-board-qbank' ||
              isPublishedAttachedEbook(selectedProduct)) && (
              <ProductReviewsSection
                productId={selectedProduct.id as LicensedProductId}
                productName={selectedProduct.name}
                user={user}
                onSignIn={handleSignIn}
              />
            )}

            {/* Crawlable Related Products & Related Free Tools (prevents orphaned pages & strengthens internal links) */}
            {(() => {
              const relatedProds = INITIAL_PRODUCTS.filter(
                (p) => p.id !== selectedProduct.id && (p.division === selectedProduct.division || p.category === selectedProduct.category),
              ).slice(0, 3);
              const relatedTools = (selectedProduct.relatedToolIds || [])
                .map((id) => ALL_TOOLS.find((t) => t.id === id))
                .filter((t): t is ToolDefinition => Boolean(t));
              if (relatedProds.length === 0 && relatedTools.length === 0) return null;
              return (
                <section className="mt-12 border-t border-[#E5E7EB] pt-8 dark:border-[#27272A]" aria-label="Related products and tools">
                  {relatedProds.length > 0 && (
                    <div>
                      <h2 className="text-[17px] font-semibold text-[#111827] dark:text-[#FAFAFA]">
                        Related Digital Store Products
                      </h2>
                      <div className="mt-4 grid gap-4 sm:grid-cols-3">
                        {relatedProds.map((rp) => (
                          <a
                            key={rp.id}
                            href={`/products/${rp.slug}`}
                            onClick={(e) => {
                              if (!e.metaKey && !e.ctrlKey && e.button === 0) {
                                e.preventDefault();
                                openProduct(rp);
                              }
                            }}
                            className="flex flex-col rounded-md border border-[#E5E7EB] bg-[#FFFFFF] p-4 hover:border-line-hover dark:border-[#27272A] dark:bg-[#18181B]"
                          >
                            <span className="font-mono text-[11px] text-[#6B7280] dark:text-[#A1A1AA]">
                              {rp.category} · PHP {rp.pricePhp.toLocaleString()}
                            </span>
                            <span className="mt-1 text-[14px] font-semibold text-[#111827] dark:text-[#FAFAFA]">
                              {rp.name}
                            </span>
                            <span className="mt-1 text-[12.5px] text-[#6B7280] dark:text-[#A1A1AA] line-clamp-2">
                              {rp.tagline}
                            </span>
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                  {relatedTools.length > 0 && (
                    <div className={relatedProds.length > 0 ? 'mt-7' : ''}>
                      <h3 className="text-[14px] font-semibold text-[#111827] dark:text-[#FAFAFA]">
                        Related Online Tools
                      </h3>
                      <div className="mt-2.5 flex flex-wrap gap-2">
                        {relatedTools.map((rt) => (
                          <a
                            key={rt.id}
                            href={`/tools/${rt.slug}`}
                            onClick={(e) => {
                              if (!e.metaKey && !e.ctrlKey && e.button === 0) {
                                e.preventDefault();
                                openTool(rt);
                              }
                            }}
                            className="inline-flex items-center rounded-md border border-[#E5E7EB] bg-[#FAF9F6] px-3 py-1.5 text-[12.5px] font-medium text-[#111827] hover:border-line-hover dark:border-[#27272A] dark:bg-[#18181B] dark:text-[#FAFAFA]"
                          >
                            {rt.name}
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </section>
              );
            })()}
          </div>
        )}

        {/* SHIFTCRAFT APP */}
        {view === 'shiftcraft' && (
          <ShiftCraftApp user={user} onSignIn={handleSignIn} onBack={() => navigate('businessshelf')} />
        )}

        {/* RENTFOLIO APP */}
        {view === 'rentfolio' && (
          <RentfolioApp user={user} onSignIn={handleSignIn} onBack={() => navigate('businessshelf')} />
        )}

        {/* PAYROLL PRO APP */}
        {view === 'payroll-pro' && (
          <PayrollProApp user={user} onSignIn={handleSignIn} onBack={() => navigate('businessshelf')} />
        )}

        {/* RESEARCH STATS PRO APP */}
        {view === 'stats-pro' && (
          <StatsProApp user={user} onSignIn={handleSignIn} onBack={() => navigate('studyshelf')} />
        )}

        {/* MEDICAL BOARD EXAM QUESTION BANK APP */}
        {view === 'med-board-qbank' && (
          <MedBoardQBankApp user={user} onSignIn={handleSignIn} onBack={() => navigate('studyshelf')} />
        )}

        {/* MEDLEDGER APP */}
        {view === 'medledger' && (
          <MedLedgerApp user={user} onSignIn={handleSignIn} onBack={() => navigate('businessshelf')} />
        )}

        {/* WEBSITE TEMPLATE STUDIO */}
        {view === 'templates' && (
          <TemplateStudioApp
            initialTemplateId={activeTemplateId}
            user={user}
            onSignIn={handleSignIn}
            onBack={() => navigate('businessshelf')}
            onSelectTemplate={(id) => openTemplate(id)}
          />
        )}

        {/* PRICING */}
        {view === 'pricing' && (
          <div className="mx-auto max-w-[1200px] px-4 py-12 sm:px-6">
            <h1 className="text-[24px] font-semibold tracking-[-0.02em] text-[#111827] sm:text-[28px] dark:text-[#FAFAFA]">
              Pricing &amp; Credits
            </h1>
            <p className="mt-2 max-w-2xl text-[15px] text-[#6B7280] dark:text-[#A1A1AA]">
              Start with 10 free eligible AI tool uses. All 30 PDF &amp; image tools, calculators, converters, and generators are permanently free. Purchased credits have no subscription and do not expire.
            </p>
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              {CREDIT_PACKAGES.map((pkg) => (
                <div
                  key={pkg.id}
                  className={`flex flex-col justify-between rounded-[6px] border p-5 ${
                    pkg.recommended
                      ? 'border-accent-ink bg-[#FFFFFF] dark:border-[#FAFAFA] dark:bg-[#18181B]'
                      : 'border-[#E5E7EB] bg-[#FFFFFF] dark:border-[#27272A] dark:bg-[#18181B]'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-[16px] font-bold text-[#111827] dark:text-[#FAFAFA]">{pkg.name}</h2>
                      {pkg.recommended && (
                        <span className="rounded-[4px] bg-[#F4F4F5] px-2 py-0.5 text-[11px] font-semibold text-accent-ink dark:bg-[#27272A] dark:text-[#FAFAFA]">
                          Best value
                        </span>
                      )}
                    </div>
                    <p className="mt-3 font-mono text-[24px] font-semibold text-[#111827] tabular-nums dark:text-[#FAFAFA]">
                      PHP {pkg.pricePhp}
                    </p>
                    <p className="mt-1 font-mono text-[12px] text-accent-ink tabular-nums dark:text-[#FAFAFA]">
                      {pkg.credits} credits
                    </p>
                    <p className="mt-2.5 text-[13px] text-[#6B7280] dark:text-[#A1A1AA]">{pkg.note}</p>
                    <p className="mt-2 text-[11.5px] font-medium text-[#15803D] dark:text-[#4ADE80]">
                      Usually verified within 1–4 hours (8 AM – 10 PM PHT)
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      trackCreditPackClicked(pkg.id, pkg.pricePhp, pkg.credits, 'pricing_page');
                      setPaywallPackageId(pkg.id);
                      setPaywallOpen(true);
                    }}
                    className={`mt-5 h-10 w-full rounded-md text-[13px] font-semibold transition-colors ${
                      pkg.recommended
                        ? 'bg-accent-fill text-white hover:bg-accent-fill-hover dark:bg-[#FAFAFA] dark:text-[#09090B]'
                        : 'border border-[#E5E7EB] bg-[#FAF9F6] text-[#111827] hover:border-line-hover dark:border-[#27272A] dark:bg-[#1F1F23] dark:text-[#FAFAFA]'
                    }`}
                  >
                    Buy {pkg.name}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* MY SHELF */}
        {view === 'myshelf' && (
          <MyShelfView
            user={user}
            creditBalance={creditBalance}
            freeUsesRemaining={freeUsesRemaining}
            favorites={favorites}
            recentTools={recentTools}
            wishlist={wishlist}
            allTools={ALL_TOOLS}
            products={INITIAL_PRODUCTS}
            onSignIn={handleSignIn}
            onSignOut={signOutUser}
            onOpenPaywall={() => setPaywallOpen(true)}
            onOpenTool={openTool}
            onOpenProduct={openProduct}
            onOpenShiftCraft={() => navigate('shiftcraft')}
            onOpenRentfolio={() => navigate('rentfolio')}
            onOpenPayrollPro={() => navigate('payroll-pro')}
            onOpenStatsPro={() => navigate('stats-pro')}
            onOpenMedBoardQBank={() => navigate('med-board-qbank')}
          />
        )}

        {/* ADMIN */}
        {view === 'admin' && (
          <AdminDashboard user={user} allTools={ALL_TOOLS} products={INITIAL_PRODUCTS} onSignIn={handleSignIn} />
        )}

        {/* RESOURCES & ARTICLES */}
        {(view === 'resources' || view === 'article-detail') && (
          <ResourcesView
            articles={publishedArticles}
            loading={articlesLoading}
            selectedSlug={view === 'article-detail' ? activeArticleSlug : null}
            onOpenArticle={(slug) => {
              setActiveArticleSlug(slug);
              setView('article-detail');
              if (typeof window !== 'undefined') {
                window.history.pushState(null, '', `/resources/${slug}`);
              }
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onBackToResources={() => {
              setActiveArticleSlug(null);
              navigate('resources');
            }}
            onOpenProduct={openProduct}
            onNavigateStore={() => navigate('store')}
            onNavigateTools={() => navigate('tools')}
          />
        )}

        {/* ABOUT */}
        {view === 'about' && (
          <AboutView onNavigate={(v) => navigate(v)} />
        )}

        {/* POLICY VIEWER */}
        {view === 'policy' && POLICIES[activePolicyKey] && (
          <div className="mx-auto max-w-[760px] px-4 py-12 sm:px-6">
            <h1 className="text-[24px] font-semibold tracking-[-0.02em] text-[#111827] sm:text-[28px] dark:text-[#FAFAFA]">
              {POLICIES[activePolicyKey].title}
            </h1>
            <p className="mt-1 text-[13px] text-[#6B7280] dark:text-[#A1A1AA]">{POLICIES[activePolicyKey].updated}</p>
            <div className="mt-8 space-y-6">
              {POLICIES[activePolicyKey].sections.map((s) => (
                <section key={s.heading}>
                  <h2 className="text-[16px] font-semibold text-[#111827] dark:text-[#FAFAFA]">{s.heading}</h2>
                  <p className="mt-1.5 text-[14px] leading-[1.65] text-[#6B7280] dark:text-[#A1A1AA]">{s.body}</p>
                </section>
              ))}
            </div>
          </div>
        )}
        </Suspense>
      </main>

      {/* FOOTER */}
      <footer className="border-t border-[#E5E7EB] bg-[#FFFFFF] py-12 dark:border-[#27272A] dark:bg-[#18181B] no-print">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <BrandLogo />
              <p className="mt-3 text-[13px] leading-relaxed text-[#6B7280] dark:text-[#A1A1AA]">
                Practical tools and digital resources for work, study, and everyday life.
              </p>
              <p className="mt-2 text-[12px] text-[#6B7280] dark:text-[#A1A1AA]">Manila, Philippines · PHP</p>
            </div>
            <div className="space-y-2 text-[13px] text-[#6B7280] dark:text-[#A1A1AA]">
              <p className="font-semibold text-[#111827] dark:text-[#FAFAFA]">Shelf</p>
              <a
                href="/tools"
                onClick={(e) => {
                  if (!e.metaKey && !e.ctrlKey && e.button === 0) {
                    e.preventDefault();
                    navigate('tools');
                  }
                }}
                className="block hover:text-accent-ink dark:hover:text-[#FAFAFA]"
              >
                Tools ({ALL_TOOLS.length})
              </a>
              <a
                href="/store"
                onClick={(e) => {
                  if (!e.metaKey && !e.ctrlKey && e.button === 0) {
                    e.preventDefault();
                    navigate('store');
                  }
                }}
                className="block hover:text-accent-ink dark:hover:text-[#FAFAFA]"
              >
                Digital Store ({INITIAL_PRODUCTS.length})
              </a>
              <a
                href="/resources"
                onClick={(e) => {
                  if (!e.metaKey && !e.ctrlKey && e.button === 0) {
                    e.preventDefault();
                    navigate('resources');
                  }
                }}
                className="block hover:text-accent-ink dark:hover:text-[#FAFAFA]"
              >
                Resources &amp; Guides
              </a>
              <a
                href="/about"
                onClick={(e) => {
                  if (!e.metaKey && !e.ctrlKey && e.button === 0) {
                    e.preventDefault();
                    navigate('about');
                  }
                }}
                className="block hover:text-accent-ink dark:hover:text-[#FAFAFA]"
              >
                About The Idea Shelf PH
              </a>
              <button
                type="button"
                onClick={() => {
                  setCategoryFilter('free');
                  navigate('tools');
                }}
                className="block hover:text-accent-ink dark:hover:text-[#FAFAFA]"
              >
                Free tools ({allFreeTools.length})
              </button>
              <button type="button" onClick={() => navigate('store')} className="block hover:text-accent-ink dark:hover:text-[#FAFAFA]">
                Digital Store ({INITIAL_PRODUCTS.length})
              </button>
              <button type="button" onClick={() => navigate('studyshelf')} className="block hover:text-accent-ink dark:hover:text-[#FAFAFA]">
                StudyShelf
              </button>
              <button type="button" onClick={() => navigate('businessshelf')} className="block hover:text-accent-ink dark:hover:text-[#FAFAFA]">
                BusinessShelf
              </button>
              <a
                href="https://radphrase-studio.ai.studio/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 hover:text-accent-ink dark:hover:text-[#FAFAFA]"
              >
                RadPhrase Studio
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
            <div className="space-y-2 text-[13px] text-[#6B7280] dark:text-[#A1A1AA]">
              <p className="font-semibold text-[#111827] dark:text-[#FAFAFA]">Policies</p>
              {Object.entries(POLICIES).map(([k, p]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => openPolicy(k)}
                  className="block hover:text-accent-ink dark:hover:text-[#FAFAFA]"
                >
                  {p.title}
                </button>
              ))}
            </div>
            <div className="space-y-2 text-[13px] text-[#6B7280] dark:text-[#A1A1AA]">
              <p className="font-semibold text-[#111827] dark:text-[#FAFAFA]">Account</p>
              <button type="button" onClick={() => navigate('myshelf')} className="block hover:text-accent-ink dark:hover:text-[#FAFAFA]">
                My Shelf
              </button>
              <button type="button" onClick={() => navigate('pricing')} className="block hover:text-accent-ink dark:hover:text-[#FAFAFA]">
                Pricing &amp; Credits
              </button>
              <button type="button" onClick={() => navigate('admin')} className="block hover:text-accent-ink dark:hover:text-[#FAFAFA]">
                Admin
              </button>
            </div>
          </div>
          <div className="mt-10 border-t border-[#E5E7EB] pt-6 text-[12px] text-[#6B7280] dark:border-[#27272A] dark:text-[#A1A1AA]">
            © {new Date().getFullYear()} The Idea Shelf. All rights reserved.
          </div>
        </div>
      </footer>

      <PaywallModal
        open={paywallOpen}
        onClose={() => setPaywallOpen(false)}
        user={user}
        onSignIn={handleSignIn}
        initialPackageId={paywallPackageId}
        onExploreFree={() => {
          setCategoryFilter('free');
          navigate('tools');
        }}
      />

      {selectedProduct && isPublishedAttachedEbook(selectedProduct) && (
        <SoftwareLicenseModal
          open={ebookLicenseModalOpen}
          onClose={() => setEbookLicenseModalOpen(false)}
          user={user}
          onSignIn={handleSignIn}
          productId={selectedProduct.id as LicensedProductId}
          productTitle={selectedProduct.name}
          packageName={`${selectedProduct.name} PDF`.slice(0, 40)}
          pricePhp={selectedProduct.pricePhp}
          perks={[
            `Full ${selectedProduct.pageCount ? `${selectedProduct.pageCount}-page ` : ''}PDF edition (${selectedProduct.fileSizeLabel || 'PDF'})`,
            'Download directly from this product page or anytime from My Shelf',
            'One-time QR Ph payment — no subscription, verified manually in Admin',
          ]}
          reason="Unlock the full verified PDF edition via QR Ph."
        />
      )}

      <TutorialVideoModal
        tutorial={activeTutorialModal}
        onClose={() => setActiveTutorialModal(null)}
        ctaLabel={
          activeTutorialModal && activeTutorialModal.id !== 'digital-store-overview'
            ? 'Open Product Page'
            : 'Browse Digital Store'
        }
        onCtaClick={() => {
          const current = activeTutorialModal;
          setActiveTutorialModal(null);
          if (current && current.id !== 'digital-store-overview') {
            const found = INITIAL_PRODUCTS.find((p) => p.id === current.id);
            if (found) openProduct(found);
          }
        }}
      />

      <ShelfAssistant
        currentContext={view === 'tool-detail' && selectedTool ? `Viewing tool: ${selectedTool.name}` : `Viewing page: ${view}`}
        user={user}
        onOpenToolById={(toolId) => {
          const found = ALL_TOOLS.find((t) => t.id === toolId || t.slug === toolId);
          if (found) openTool(found);
          else navigate('tools');
        }}
        onOpenProductById={(productId) => {
          const found = INITIAL_PRODUCTS.find((p) => p.id === productId || p.slug === productId);
          if (found) openProduct(found);
          else navigate('store');
        }}
        onOpenMyShelf={() => navigate('myshelf')}
      />
    </div>
  );
}
