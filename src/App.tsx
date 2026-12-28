import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  ChevronDown,
  ExternalLink,
  LayoutGrid,
  List,
  Menu,
  Moon,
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
import type { AppView, DigitalProduct, ToolCategoryId, ToolDefinition } from './lib/types';
import { CATEGORY_THEMES } from './lib/assetRegistry';
import { ALL_TOOLS, TOOL_CATEGORIES } from './data/tools';
import { INITIAL_PRODUCTS } from './data/products';
import { CREDIT_PACKAGES, HOMEPAGE_FAQS, POLICIES } from './data/content';
import { BrandLogo } from './components/Logo';
import { CategoryIcon, HeroIllustration, ProductIllustration, ToolIcon } from './components/ShelfAssets';
import { ToolRunner } from './components/ToolRunner';
import { ShelfAssistant } from './components/ShelfAssistant';
import { PaywallModal } from './components/PaywallModal';
import { MyShelfView } from './components/MyShelfView';
import { AdminDashboard } from './components/AdminDashboard';
import { ShiftCraftApp } from './components/shiftcraft/ShiftCraftApp';
import { RentfolioApp } from './components/rentfolio/RentfolioApp';
import { PayrollProApp } from './components/payroll/PayrollProApp';
import { StatsProApp } from './components/stats/StatsProApp';
import { MedBoardQBankApp } from './components/qbank/MedBoardQBankApp';
import { MedLedgerApp } from './components/medledger/MedLedgerApp';
import { TemplateStudioApp } from './components/templates/TemplateStudioApp';
import type { TemplateId } from './components/templates/types';
import { ProductReviewsSection } from './components/ProductReviewsSection';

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

export default function App() {
  const [dark, setDark] = useState(false);
  const [activeTemplateId, setActiveTemplateId] = useState<TemplateId>(() => {
    if (typeof window === 'undefined') return 'clinic-website-template';
    if (window.location.hash === '#airbnb-template') return 'airbnb-website-template';
    if (window.location.hash === '#dental-template') return 'dental-studio-template';
    return 'clinic-website-template';
  });
  const [view, setView] = useState<AppView>(() => {
    if (typeof window === 'undefined') return 'home';
    if (window.location.hash === '#shiftcraft') return 'shiftcraft';
    if (window.location.hash === '#rentfolio') return 'rentfolio';
    if (window.location.hash === '#payroll-pro') return 'payroll-pro';
    if (window.location.hash === '#stats-pro') return 'stats-pro';
    if (window.location.hash === '#med-board-qbank') return 'med-board-qbank';
    if (window.location.hash === '#medledger') return 'medledger';
    if (
      window.location.hash === '#clinic-template' ||
      window.location.hash === '#airbnb-template' ||
      window.location.hash === '#dental-template'
    ) {
      return 'templates';
    }
    return 'home';
  });
  const [selectedTool, setSelectedTool] = useState<ToolDefinition | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<DigitalProduct | null>(null);
  const [activePolicyKey, setActivePolicyKey] = useState<string>('privacy');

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
  const [freeUsesRemaining, setFreeUsesRemaining] = useState<number>(3);
  const [guestToken, setGuestToken] = useState<string | null>(null);
  const [creditBalance, setCreditBalance] = useState<number>(0);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [recentTools, setRecentTools] = useState<string[]>([]);
  const [wishlist, setWishlist] = useState<string[]>([]);

  // Modals & Newsletter
  const [paywallOpen, setPaywallOpen] = useState(false);
  const [paywallPackageId, setPaywallPackageId] = useState<string>('plus');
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
          setFreeUsesRemaining(typeof data.freeUsesRemaining === 'number' ? data.freeUsesRemaining : 3);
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
            freeUsesRemaining: 3,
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

  const openTool = (tool: ToolDefinition) => {
    setSelectedTool(tool);
    setView('tool-detail');
    setSearchOpen(false);
    setHeaderSearchOpen(false);
    setToolsMegaOpen(false);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openProduct = (product: DigitalProduct) => {
    setSelectedProduct(product);
    setView('product-detail');
    setSearchOpen(false);
    setHeaderSearchOpen(false);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openTemplate = (id: TemplateId) => {
    setActiveTemplateId(id);
    setView('templates');
    setToolsMegaOpen(false);
    setMobileMenuOpen(false);
    setSearchOpen(false);
    if (typeof window !== 'undefined') {
      const hash =
        id === 'airbnb-website-template'
          ? '#airbnb-template'
          : id === 'dental-studio-template'
            ? '#dental-template'
            : '#clinic-template';
      window.history.replaceState(null, '', hash);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigate = (next: AppView) => {
    setView(next);
    setToolsMegaOpen(false);
    setMobileMenuOpen(false);
    setSearchOpen(false);
    setHeaderSearchOpen(false);
    if (typeof window !== 'undefined') {
      if (next === 'shiftcraft') window.history.replaceState(null, '', '#shiftcraft');
      else if (next === 'rentfolio') window.history.replaceState(null, '', '#rentfolio');
      else if (next === 'payroll-pro') window.history.replaceState(null, '', '#payroll-pro');
      else if (next === 'stats-pro') window.history.replaceState(null, '', '#stats-pro');
      else if (next === 'med-board-qbank') window.history.replaceState(null, '', '#med-board-qbank');
      else if (next === 'medledger') window.history.replaceState(null, '', '#medledger');
      else if (next === 'templates') {
        const hash =
          activeTemplateId === 'airbnb-website-template'
            ? '#airbnb-template'
            : activeTemplateId === 'dental-studio-template'
              ? '#dental-template'
              : '#clinic-template';
        window.history.replaceState(null, '', hash);
      } else if (
        window.location.hash === '#shiftcraft' ||
        window.location.hash === '#rentfolio' ||
        window.location.hash === '#payroll-pro' ||
        window.location.hash === '#stats-pro' ||
        window.location.hash === '#med-board-qbank' ||
        window.location.hash === '#medledger' ||
        window.location.hash === '#clinic-template' ||
        window.location.hash === '#airbnb-template' ||
        window.location.hash === '#dental-template'
      ) {
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      }
    }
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
      setNewsletterMsg("You're on the list for new tool releases and updates.");
    } catch {
      setNewsletterMsg('Could not subscribe right now. Please try again later.');
    }
  };

  const handleSignIn = async () => {
    try {
      await signInWithGoogle();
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

  return (
    <div className="flex min-h-screen flex-col bg-[#FAFAFC] text-[#202339] dark:bg-[#17181C] dark:text-[#F4F5F8]">
      {/* STICKY HEADER */}
      <header className="sticky top-0 z-40 border-b border-[#E8E9F0] bg-[#FFFFFF]/95 backdrop-blur-sm dark:border-[#353842] dark:bg-[#22242A]/95 no-print">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-4 px-4 sm:px-6">
          <button
            type="button"
            onClick={() => navigate('home')}
            className="focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5146D8] rounded-lg"
          >
            <BrandLogo />
          </button>

          <nav className="hidden lg:flex items-center gap-6 text-[14px] font-medium text-[#62677A] dark:text-[#B8BDCA]">
            <div ref={megaMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setToolsMegaOpen((o) => !o)}
                className={`inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors hover:text-[#202339] dark:hover:text-[#F4F5F8] ${
                  view === 'tools' || view === 'tool-detail' ? 'font-semibold text-[#5146D8] dark:text-[#A7A2FF]' : ''
                }`}
              >
                Tools
                <ChevronDown className="h-3.5 w-3.5" />
              </button>
              {toolsMegaOpen && (
                <div className="absolute left-0 top-11 w-[580px] rounded-[18px] border border-[#E8E9F0] bg-[#FFFFFF] p-4 shadow-[0_18px_40px_rgba(32,35,57,0.10)] dark:border-[#353842] dark:bg-[#22242A] dark:shadow-[0_18px_40px_rgba(0,0,0,0.45)]">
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
                          className={`shelf-card flex items-center gap-3 rounded-[12px] p-2.5 text-left ${theme.hoverTintClass}`}
                        >
                          <CategoryIcon categoryId={cat.id} size={36} className="shelf-icon" />
                          <div className="min-w-0">
                            <p className="truncate text-[13px] font-semibold text-[#202339] dark:text-[#F4F5F8]">{cat.name}</p>
                            <p className="text-[12px] text-[#62677A] dark:text-[#B8BDCA] tabular-nums">{count} tools</p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                  <div className="mt-3 flex items-center justify-between border-t border-[#E8E9F0] pt-3 px-2 dark:border-[#353842]">
                    <span className="text-[12px] text-[#62677A] dark:text-[#B8BDCA] tabular-nums">
                      {ALL_TOOLS.length} browser, calculator &amp; writing tools
                    </span>
                    <div className="flex items-center gap-3.5">
                      <button
                        type="button"
                        onClick={() => {
                          setCategoryFilter('free');
                          navigate('tools');
                        }}
                        className="text-[12px] font-semibold text-[#15803D] hover:underline dark:text-[#72D5AB]"
                      >
                        Free tools ({allFreeTools.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setCategoryFilter('all');
                          navigate('tools');
                        }}
                        className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#5146D8] hover:underline dark:text-[#A7A2FF]"
                      >
                        View all tools
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => navigate('store')}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#202339] dark:hover:text-[#F4F5F8] ${
                view === 'store' || view === 'product-detail' ? 'font-semibold text-[#5146D8] dark:text-[#A7A2FF]' : ''
              }`}
            >
              Digital Store
            </button>
            <button
              type="button"
              onClick={() => navigate('studyshelf')}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#202339] dark:hover:text-[#F4F5F8] ${
                view === 'studyshelf' ? 'font-semibold text-[#5146D8] dark:text-[#A7A2FF]' : ''
              }`}
            >
              StudyShelf
            </button>
            <button
              type="button"
              onClick={() => navigate('businessshelf')}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#202339] dark:hover:text-[#F4F5F8] ${
                view === 'businessshelf' ? 'font-semibold text-[#5146D8] dark:text-[#A7A2FF]' : ''
              }`}
            >
              BusinessShelf
            </button>
            <button
              type="button"
              onClick={() => navigate('pricing')}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#202339] dark:hover:text-[#F4F5F8] ${
                view === 'pricing' ? 'font-semibold text-[#5146D8] dark:text-[#A7A2FF]' : ''
              }`}
            >
              Pricing
            </button>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setHeaderSearchOpen(true)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-[10px] border border-[#E8E9F0] bg-[#FFFFFF] text-[#62677A] transition-colors hover:border-[#5146D8]/40 hover:text-[#202339] dark:border-[#353842] dark:bg-[#292C33] dark:text-[#B8BDCA] dark:hover:text-[#F4F5F8]"
              aria-label="Search tools and products"
            >
              <Search className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setDark((d) => !d)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-[10px] border border-[#E8E9F0] bg-[#FFFFFF] text-[#62677A] transition-colors hover:border-[#5146D8]/40 hover:text-[#202339] dark:border-[#353842] dark:bg-[#292C33] dark:text-[#B8BDCA] dark:hover:text-[#F4F5F8]"
              aria-label="Toggle color theme"
            >
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => navigate('myshelf')}
              className="hidden sm:inline-flex h-10 items-center rounded-[10px] bg-[#5146D8] px-4 text-[13px] font-semibold text-white transition-colors hover:bg-[#4237C4] dark:bg-[#A7A2FF] dark:text-[#17181C] dark:hover:bg-[#BDB9FF] whitespace-nowrap shrink-0"
            >
              {user ? 'My Shelf' : 'Sign in'}
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((o) => !o)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-[10px] text-[#202339] lg:hidden dark:text-[#F4F5F8]"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="border-t border-[#E8E9F0] bg-[#FFFFFF] px-4 py-4 lg:hidden dark:border-[#353842] dark:bg-[#22242A]">
            <div className="flex flex-col gap-1 text-[14px] font-medium text-[#202339] dark:text-[#F4F5F8]">
              <button type="button" onClick={() => navigate('home')} className="rounded-[10px] px-3 py-2.5 text-left hover:bg-[#F3F4F8] dark:hover:bg-[#292C33]">
                Home
              </button>
              <button
                type="button"
                onClick={() => {
                  setCategoryFilter('all');
                  navigate('tools');
                }}
                className="rounded-[10px] px-3 py-2.5 text-left hover:bg-[#F3F4F8] dark:hover:bg-[#292C33]"
              >
                Tools ({ALL_TOOLS.length})
              </button>
              <button type="button" onClick={() => navigate('store')} className="rounded-[10px] px-3 py-2.5 text-left hover:bg-[#F3F4F8] dark:hover:bg-[#292C33]">
                Digital Store ({INITIAL_PRODUCTS.length})
              </button>
              <button type="button" onClick={() => navigate('studyshelf')} className="rounded-[10px] px-3 py-2.5 text-left hover:bg-[#F3F4F8] dark:hover:bg-[#292C33]">
                StudyShelf
              </button>
              <button type="button" onClick={() => navigate('businessshelf')} className="rounded-[10px] px-3 py-2.5 text-left hover:bg-[#F3F4F8] dark:hover:bg-[#292C33]">
                BusinessShelf
              </button>
              <button type="button" onClick={() => navigate('pricing')} className="rounded-[10px] px-3 py-2.5 text-left hover:bg-[#F3F4F8] dark:hover:bg-[#292C33]">
                Pricing
              </button>
              <button
                type="button"
                onClick={() => navigate('myshelf')}
                className="mt-1 rounded-[10px] bg-[#5146D8] px-3 py-2.5 text-left font-semibold text-white dark:bg-[#A7A2FF] dark:text-[#17181C]"
              >
                {user ? 'My Shelf' : 'Sign in'} ({freeUsesRemaining} free left)
              </button>
              {isAdmin && (
                <button type="button" onClick={() => navigate('admin')} className="rounded-[10px] px-3 py-2.5 text-left text-[#62677A] hover:bg-[#F3F4F8] dark:text-[#B8BDCA] dark:hover:bg-[#292C33]">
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
          className="fixed inset-0 z-50 flex items-start justify-center bg-[#202339]/35 px-4 pt-16 sm:pt-24 backdrop-blur-[2px] dark:bg-black/60"
          onClick={() => setHeaderSearchOpen(false)}
        >
          <div
            className="w-full max-w-[600px] overflow-hidden rounded-[20px] border border-[#E8E9F0] bg-[#FFFFFF] shadow-2xl dark:border-[#353842] dark:bg-[#22242A]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 border-b border-[#E8E9F0] px-4 py-3 dark:border-[#353842]">
              <Search className="h-4 w-4 shrink-0 text-[#62677A] dark:text-[#B8BDCA]" />
              <input
                ref={headerSearchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="What would you like to do today?"
                className="w-full bg-transparent text-[15px] text-[#202339] outline-none placeholder:text-[#62677A] dark:text-[#F4F5F8] dark:placeholder:text-[#B8BDCA]"
              />
              {searchQuery && (
                <button type="button" onClick={() => setSearchQuery('')} className="p-1 text-[#62677A]" aria-label="Clear search">
                  <X className="h-4 w-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setHeaderSearchOpen(false)}
                className="rounded-[8px] border border-[#E8E9F0] px-2 py-1 text-[11px] font-medium text-[#62677A] dark:border-[#353842] dark:text-[#B8BDCA]"
              >
                Esc
              </button>
            </div>
            <div className="max-h-[60vh] overflow-y-auto p-3">
              {!searchQuery.trim() ? (
                <div className="space-y-1">
                  <p className="px-2 py-1 text-[12px] font-medium text-[#62677A] dark:text-[#B8BDCA]">Quick shortcuts</p>
                  {HERO_SHORTCUTS.map((chip) => {
                    const t = ALL_TOOLS.find((x) => x.id === chip.toolId);
                    if (!t) return null;
                    return (
                      <button
                        key={chip.toolId}
                        type="button"
                        onClick={() => openTool(t)}
                        className="flex w-full items-center gap-3 rounded-[10px] px-2.5 py-2 text-left text-[14px] hover:bg-[#F3F4F8] dark:hover:bg-[#292C33]"
                      >
                        <ToolIcon tool={t} size={28} />
                        <span className="flex-1 font-medium text-[#202339] dark:text-[#F4F5F8]">{t.name}</span>
                        <span className="font-mono text-[12px] text-[#62677A] tabular-nums dark:text-[#B8BDCA]">
                          {t.permanentlyFree ? 'Free' : `${t.creditCost} cr`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              ) : searchResultsTools.length === 0 && searchResultsProducts.length === 0 ? (
                <p className="px-3 py-8 text-center text-[14px] text-[#62677A] dark:text-[#B8BDCA]">
                  No matches for &ldquo;{searchQuery}&rdquo;. Try another keyword or browse all tools.
                </p>
              ) : (
                <div className="space-y-3">
                  {searchResultsTools.length > 0 && (
                    <div>
                      <p className="px-2 pb-1 text-[12px] font-medium text-[#62677A] dark:text-[#B8BDCA]">Tools</p>
                      {searchResultsTools.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => openTool(t)}
                          className="flex w-full items-center gap-3 rounded-[10px] px-2.5 py-2 text-left text-[14px] hover:bg-[#F3F4F8] dark:hover:bg-[#292C33]"
                        >
                          <ToolIcon tool={t} size={30} />
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-medium text-[#202339] dark:text-[#F4F5F8]">{t.name}</p>
                            <p className="truncate text-[12px] text-[#62677A] dark:text-[#B8BDCA]">{t.description}</p>
                          </div>
                          <span className="shrink-0 font-mono text-[12px] text-[#62677A] tabular-nums dark:text-[#B8BDCA]">
                            {t.permanentlyFree ? 'Free' : `${t.creditCost} cr`}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                  {searchResultsProducts.length > 0 && (
                    <div className="border-t border-[#E8E9F0] pt-2 dark:border-[#353842]">
                      <p className="px-2 pb-1 text-[12px] font-medium text-[#62677A] dark:text-[#B8BDCA]">Digital Store</p>
                      {searchResultsProducts.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => openProduct(p)}
                          className="flex w-full items-center gap-3 rounded-[10px] px-2.5 py-2 text-left text-[14px] hover:bg-[#F3F4F8] dark:hover:bg-[#292C33]"
                        >
                          <ProductIllustration product={p} size={32} />
                          <span className="min-w-0 flex-1 truncate font-medium text-[#202339] dark:text-[#F4F5F8]">{p.name}</span>
                          <span className="shrink-0 font-mono text-[12px] text-[#62677A] tabular-nums dark:text-[#B8BDCA]">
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
        {view === 'home' && (
          <div>
            {/* HERO — Compact, calm 55/45 split with unframed custom illustration */}
            <section className="mx-auto max-w-[1200px] px-4 py-10 sm:px-6 sm:py-14 lg:py-16">
              <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-10">
                <div className="lg:col-span-7">
                  <h1 className="text-[36px] font-bold leading-[1.1] tracking-[-0.03em] text-[#202339] sm:text-[46px] lg:text-[52px] dark:text-[#F4F5F8]">
                    Everything useful, in one place.
                  </h1>
                  <p className="mt-4 max-w-[540px] text-[16px] leading-[1.6] text-[#62677A] sm:text-[17px] dark:text-[#B8BDCA]">
                    Practical tools and digital resources for work, study, and everyday life.
                  </p>

                  {/* Primary Search Field */}
                  <div ref={searchBoxRef} className="relative mt-6 max-w-[560px]">
                    <div className="flex items-center gap-2 rounded-[12px] border border-[#E8E9F0] bg-[#FFFFFF] p-1.5 shadow-[0_2px_10px_rgba(32,35,57,0.04)] transition-colors focus-within:border-[#5146D8] dark:border-[#353842] dark:bg-[#22242A] dark:focus-within:border-[#A7A2FF]">
                      <Search className="ml-2.5 h-4 w-4 shrink-0 text-[#62677A] dark:text-[#B8BDCA]" />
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
                        className="w-full bg-transparent py-2 text-[14px] text-[#202339] outline-none placeholder:text-[#62677A] dark:text-[#F4F5F8] dark:placeholder:text-[#B8BDCA]"
                      />
                      {searchQuery && (
                        <button
                          type="button"
                          onClick={() => setSearchQuery('')}
                          className="p-1.5 text-[#62677A] hover:text-[#202339] dark:text-[#B8BDCA]"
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
                        className="h-10 rounded-[10px] bg-[#5146D8] px-4 text-[13px] font-semibold text-white transition-colors hover:bg-[#4237C4] dark:bg-[#A7A2FF] dark:text-[#17181C] dark:hover:bg-[#BDB9FF] whitespace-nowrap shrink-0"
                      >
                        Search
                      </button>
                    </div>

                    {searchOpen && (searchResultsTools.length > 0 || searchResultsProducts.length > 0) && (
                      <div className="absolute left-0 right-0 top-[56px] z-30 rounded-[16px] border border-[#E8E9F0] bg-[#FFFFFF] p-2.5 shadow-[0_18px_40px_rgba(32,35,57,0.12)] dark:border-[#353842] dark:bg-[#22242A] dark:shadow-[0_18px_40px_rgba(0,0,0,0.45)]">
                        {searchResultsTools.length > 0 && (
                          <div className="space-y-0.5">
                            {searchResultsTools.map((t) => (
                              <button
                                key={t.id}
                                type="button"
                                onClick={() => openTool(t)}
                                className="flex w-full items-center gap-3 rounded-[10px] px-2.5 py-2 text-left text-[13px] hover:bg-[#F3F4F8] dark:hover:bg-[#292C33]"
                              >
                                <ToolIcon tool={t} size={28} />
                                <span className="min-w-0 flex-1 truncate font-medium text-[#202339] dark:text-[#F4F5F8]">{t.name}</span>
                                <span className="shrink-0 font-mono text-[12px] text-[#62677A] tabular-nums dark:text-[#B8BDCA]">
                                  {t.permanentlyFree ? 'Free' : `${t.creditCost} cr`}
                                </span>
                              </button>
                            ))}
                          </div>
                        )}
                        {searchResultsProducts.length > 0 && (
                          <div className="mt-2 space-y-0.5 border-t border-[#E8E9F0] pt-2 dark:border-[#353842]">
                            {searchResultsProducts.map((p) => (
                              <button
                                key={p.id}
                                type="button"
                                onClick={() => openProduct(p)}
                                className="flex w-full items-center gap-3 rounded-[10px] px-2.5 py-2 text-left text-[13px] hover:bg-[#F3F4F8] dark:hover:bg-[#292C33]"
                              >
                                <ProductIllustration product={p} size={32} />
                                <span className="min-w-0 flex-1 truncate font-medium text-[#202339] dark:text-[#F4F5F8]">{p.name}</span>
                                <span className="shrink-0 font-mono text-[12px] text-[#62677A] tabular-nums dark:text-[#B8BDCA]">
                                  PHP {p.pricePhp.toLocaleString()}
                                </span>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Quick Shortcut Buttons with Miniature Tool Icons */}
                  <div className="mt-4 flex flex-wrap gap-2">
                    {HERO_SHORTCUTS.map((chip) => {
                      const t = ALL_TOOLS.find((x) => x.id === chip.toolId);
                      if (!t) return null;
                      return (
                        <button
                          key={chip.toolId}
                          type="button"
                          onClick={() => openTool(t)}
                          className="shelf-card inline-flex min-h-[38px] items-center gap-2 rounded-[10px] border border-[#E8E9F0] bg-[#FFFFFF] px-3 py-1.5 text-[13px] font-medium text-[#202339] hover:border-[#5146D8]/35 dark:border-[#353842] dark:bg-[#22242A] dark:text-[#F4F5F8] dark:hover:border-[#A7A2FF]/50"
                        >
                          <ToolIcon tool={t} size={20} className="shelf-icon" priority />
                          <span>{chip.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Unframed Hero Illustration directly on the page canvas */}
                <div className="flex justify-center lg:col-span-5 lg:justify-end">
                  <HeroIllustration />
                </div>
              </div>
            </section>

            {/* POPULAR TOOLS — 4 / 3 / 2 balanced grid with bare 48px icons */}
            <section className="mx-auto max-w-[1200px] border-t border-[#E8E9F0] px-4 py-12 sm:px-6 lg:py-14 dark:border-[#353842]">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h2 className="text-[24px] font-bold tracking-[-0.02em] text-[#202339] sm:text-[28px] dark:text-[#F4F5F8]">
                    Popular tools
                  </h2>
                  <p className="mt-1 text-[14px] text-[#62677A] dark:text-[#B8BDCA]">
                    Everyday PDF, photo, writing, and Philippine calculator utilities.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setCategoryFilter('all');
                    navigate('tools');
                  }}
                  className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#5146D8] hover:underline dark:text-[#A7A2FF] whitespace-nowrap"
                >
                  View all {ALL_TOOLS.length} tools
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-7 grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4 sm:gap-4">
                {popularTools.map((tool) => {
                  const theme = CATEGORY_THEMES[tool.category];
                  return (
                    <button
                      key={tool.id}
                      type="button"
                      onClick={() => openTool(tool)}
                      className="shelf-card flex h-full flex-col items-start rounded-[14px] border border-[#E8E9F0] bg-[#FFFFFF] p-4 text-left hover:border-[#5146D8]/35 hover:shadow-[0_6px_20px_rgba(32,35,57,0.06)] sm:p-5 dark:border-[#353842] dark:bg-[#22242A] dark:hover:border-[#A7A2FF]/45 dark:hover:shadow-none"
                    >
                      <ToolIcon tool={tool} size={48} className="shelf-icon" />
                      <h3 className="mt-3.5 text-[15px] font-semibold leading-snug text-[#202339] dark:text-[#F4F5F8]">
                        {tool.name}
                      </h3>
                      <p className="mt-1 line-clamp-2 flex-1 text-[13px] leading-[1.45] text-[#62677A] dark:text-[#B8BDCA]">
                        {tool.description}
                      </p>
                      <div className="mt-3.5 flex w-full items-center justify-between text-[12px]">
                        <span className={`font-medium ${theme.textClass}`}>
                          {TOOL_CATEGORIES.find((c) => c.id === tool.category)?.shortName}
                        </span>
                        <span className="font-mono text-[#62677A] tabular-nums dark:text-[#B8BDCA]">
                          {tool.permanentlyFree ? 'Free' : `${tool.creditCost} cr`}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* BROWSE BY CATEGORY — All 8 official illustrations with pastel hover tints */}
            <section className="mx-auto max-w-[1200px] border-t border-[#E8E9F0] px-4 py-12 sm:px-6 lg:py-14 dark:border-[#353842]">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h2 className="text-[24px] font-bold tracking-[-0.02em] text-[#202339] sm:text-[28px] dark:text-[#F4F5F8]">
                    Browse by category
                  </h2>
                  <p className="mt-1 text-[14px] text-[#62677A] dark:text-[#B8BDCA]">
                    Jump straight to the shelf that fits what you&apos;re working on.
                  </p>
                </div>
              </div>

              <div className="mt-7 grid grid-cols-2 gap-3.5 sm:grid-cols-4 sm:gap-4">
                {TOOL_CATEGORIES.map((cat) => {
                  const count = ALL_TOOLS.filter((t) => t.category === cat.id).length;
                  const theme = CATEGORY_THEMES[cat.id];
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        setCategoryFilter(cat.id);
                        navigate('tools');
                      }}
                      className={`shelf-card flex flex-col items-start rounded-[16px] border border-[#E8E9F0] bg-[#FFFFFF] p-4 text-left sm:p-5 dark:border-[#353842] dark:bg-[#22242A] ${theme.hoverTintClass} hover:border-transparent`}
                    >
                      <CategoryIcon categoryId={cat.id} size={64} className="shelf-icon" />
                      <h3 className="mt-3 text-[15px] font-semibold leading-snug text-[#202339] dark:text-[#F4F5F8]">
                        {cat.name}
                      </h3>
                      <p className="mt-0.5 text-[13px] text-[#62677A] tabular-nums dark:text-[#B8BDCA]">
                        {count} tools
                      </p>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* FREE TOOLS — Compact divider-based showcase of permanently free utilities */}
            <section
              id="free-tools"
              className="mx-auto max-w-[1200px] border-t border-[#E8E9F0] px-4 py-12 sm:px-6 lg:py-14 dark:border-[#353842]"
            >
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h2 className="text-[24px] font-bold tracking-[-0.02em] text-[#202339] sm:text-[28px] dark:text-[#F4F5F8]">
                    Free tools
                  </h2>
                  <p className="mt-1 text-[14px] text-[#62677A] dark:text-[#B8BDCA]">
                    {allFreeTools.length} calculators, converters, and everyday utilities—always free, no credits or sign-in needed.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setCategoryFilter('free');
                    navigate('tools');
                  }}
                  className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#5146D8] hover:underline dark:text-[#A7A2FF] whitespace-nowrap"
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
                  className={`shrink-0 rounded-[10px] px-3 py-1.5 text-[13px] font-medium transition-colors whitespace-nowrap ${
                    freeToolsTab === 'all'
                      ? 'bg-[#202339] text-white dark:bg-[#F4F5F8] dark:text-[#17181C]'
                      : 'text-[#62677A] hover:bg-[#F3F4F8] hover:text-[#202339] dark:text-[#B8BDCA] dark:hover:bg-[#292C33] dark:hover:text-[#F4F5F8]'
                  }`}
                >
                  Featured ({allFreeTools.length})
                </button>
                {freeCategoriesWithCounts.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setFreeToolsTab(cat.id)}
                    className={`shrink-0 rounded-[10px] px-3 py-1.5 text-[13px] font-medium transition-colors whitespace-nowrap ${
                      freeToolsTab === cat.id
                        ? 'bg-[#202339] text-white dark:bg-[#F4F5F8] dark:text-[#17181C]'
                        : 'text-[#62677A] hover:bg-[#F3F4F8] hover:text-[#202339] dark:text-[#B8BDCA] dark:hover:bg-[#292C33] dark:hover:text-[#F4F5F8]'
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
                      className="group flex items-start gap-3.5 border-b border-[#E8E9F0] py-4 text-left transition-colors hover:border-[#5146D8]/35 dark:border-[#353842] dark:hover:border-[#A7A2FF]/45"
                    >
                      <ToolIcon tool={tool} size={40} className="shelf-icon mt-0.5 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="truncate text-[14px] font-semibold text-[#202339] transition-colors group-hover:text-[#5146D8] dark:text-[#F4F5F8] dark:group-hover:text-[#A7A2FF]">
                            {tool.name}
                          </h3>
                          <span className="shrink-0 text-[12px] font-medium text-[#15803D] dark:text-[#72D5AB]">
                            Free
                          </span>
                        </div>
                        <p className="mt-0.5 line-clamp-1 text-[13px] text-[#62677A] dark:text-[#B8BDCA]">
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
                      className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#5146D8] hover:underline dark:text-[#A7A2FF]"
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
            <section className="mx-auto max-w-[1200px] border-t border-[#E8E9F0] px-4 py-12 sm:px-6 lg:py-14 dark:border-[#353842]">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h2 className="text-[24px] font-bold tracking-[-0.02em] text-[#202339] sm:text-[28px] dark:text-[#F4F5F8]">
                    Digital Store
                  </h2>
                  <p className="mt-1 text-[14px] text-[#62677A] dark:text-[#B8BDCA]">
                    Standalone apps, workbooks, and templates made for real daily work.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('store')}
                  className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#5146D8] hover:underline dark:text-[#A7A2FF] whitespace-nowrap"
                >
                  View all {INITIAL_PRODUCTS.length} items
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {featuredProducts.map((p) => {
                  const isLive = isLiveSoftwareProduct(p);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => openProduct(p)}
                      className="shelf-card flex h-full flex-col rounded-[16px] border border-[#E8E9F0] bg-[#FFFFFF] p-5 text-left hover:border-[#5146D8]/35 hover:shadow-[0_8px_24px_rgba(32,35,57,0.06)] dark:border-[#353842] dark:bg-[#22242A] dark:hover:border-[#A7A2FF]/45 dark:hover:shadow-none"
                    >
                      <div className="flex h-[132px] w-full items-center justify-center rounded-[12px] bg-[#F3F4F8] dark:bg-[#292C33]">
                        <ProductIllustration product={p} size={112} className="shelf-icon" />
                      </div>
                      <p className="mt-4 text-[12px] font-medium text-[#62677A] dark:text-[#B8BDCA]">
                        {p.category} · {p.formats.join(', ')}
                      </p>
                      <h3 className="mt-1 text-[16px] font-semibold text-[#202339] dark:text-[#F4F5F8]">
                        {p.name}
                      </h3>
                      <p className="mt-1 flex-1 text-[13px] leading-[1.5] text-[#62677A] dark:text-[#B8BDCA]">
                        {p.tagline}
                      </p>
                      <div className="mt-4 flex w-full items-center justify-between border-t border-[#E8E9F0] pt-3 dark:border-[#353842]">
                        <span className="font-mono text-[14px] font-semibold text-[#202339] tabular-nums dark:text-[#F4F5F8]">
                          PHP {p.pricePhp.toLocaleString()}
                        </span>
                        <span
                          className={`text-[12px] font-semibold ${
                            isLive
                              ? 'text-[#5146D8] dark:text-[#A7A2FF]'
                              : 'text-[#62677A] dark:text-[#B8BDCA]'
                          }`}
                        >
                          {p.externalUrl ? 'Open web app ↗' : isLive ? 'Free trial' : 'In preparation'}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* SIMPLE PRICING — Clean horizontal strip without filler */}
            <section className="mx-auto max-w-[1200px] border-t border-[#E8E9F0] px-4 py-12 sm:px-6 lg:py-14 dark:border-[#353842]">
              <div className="max-w-2xl">
                <h2 className="text-[24px] font-bold tracking-[-0.02em] text-[#202339] sm:text-[28px] dark:text-[#F4F5F8]">
                  Pay only when you need credits
                </h2>
                <p className="mt-1.5 text-[14px] leading-relaxed text-[#62677A] dark:text-[#B8BDCA]">
                  Start with {freeUsesRemaining} free eligible tool uses. Calculators and core converters stay free. Need more? Pick a non-expiring QR Ph pack—no subscriptions.
                </p>
              </div>
              <div className="mt-7 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
                {CREDIT_PACKAGES.map((pkg) => (
                  <div
                    key={pkg.id}
                    className={`flex flex-col justify-between rounded-[14px] border p-4 sm:p-5 ${
                      pkg.recommended
                        ? 'border-[#5146D8] bg-[#FFFFFF] shadow-[0_4px_16px_rgba(81,70,216,0.08)] dark:border-[#A7A2FF] dark:bg-[#22242A]'
                        : 'border-[#E8E9F0] bg-[#FFFFFF] dark:border-[#353842] dark:bg-[#22242A]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-[15px] font-semibold text-[#202339] dark:text-[#F4F5F8]">{pkg.name}</h3>
                        {pkg.recommended && (
                          <span className="rounded-[6px] bg-[#5146D8]/10 px-2 py-0.5 text-[11px] font-semibold text-[#5146D8] dark:bg-[#A7A2FF]/15 dark:text-[#A7A2FF]">
                            Best value
                          </span>
                        )}
                      </div>
                      <p className="mt-2.5 font-mono text-[22px] font-semibold text-[#202339] tabular-nums dark:text-[#F4F5F8]">
                        PHP {pkg.pricePhp}
                      </p>
                      <p className="mt-0.5 font-mono text-[12px] text-[#5146D8] tabular-nums dark:text-[#A7A2FF]">
                        {pkg.credits} credits
                      </p>
                      <p className="mt-2 text-[12px] text-[#62677A] dark:text-[#B8BDCA]">{pkg.note}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setPaywallPackageId(pkg.id);
                        setPaywallOpen(true);
                      }}
                      className={`mt-4 h-10 w-full rounded-[10px] text-[13px] font-semibold transition-colors ${
                        pkg.recommended
                          ? 'bg-[#5146D8] text-white hover:bg-[#4237C4] dark:bg-[#A7A2FF] dark:text-[#17181C]'
                          : 'border border-[#E8E9F0] bg-[#FAFAFC] text-[#202339] hover:border-[#5146D8]/40 dark:border-[#353842] dark:bg-[#292C33] dark:text-[#F4F5F8]'
                      }`}
                    >
                      Buy {pkg.name}
                    </button>
                  </div>
                ))}
              </div>
            </section>

            {/* FAQ & UPDATES — Simple typographic dividers, minimal framing */}
            <section className="mx-auto max-w-[1200px] border-t border-[#E8E9F0] px-4 py-12 sm:px-6 lg:py-14 dark:border-[#353842]">
              <div className="grid gap-10 lg:grid-cols-12">
                <div className="lg:col-span-7">
                  <h2 className="text-[22px] font-bold tracking-[-0.02em] text-[#202339] dark:text-[#F4F5F8]">
                    Common questions
                  </h2>
                  <div className="mt-4 divide-y divide-[#E8E9F0] dark:divide-[#353842]">
                    {HOMEPAGE_FAQS.map((f) => (
                      <div key={f.q} className="py-4">
                        <h3 className="text-[14px] font-semibold text-[#202339] dark:text-[#F4F5F8]">{f.q}</h3>
                        <p className="mt-1.5 text-[13px] leading-[1.6] text-[#62677A] dark:text-[#B8BDCA]">{f.a}</p>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="lg:col-span-5">
                  <div className="rounded-[16px] border border-[#E8E9F0] bg-[#FFFFFF] p-6 dark:border-[#353842] dark:bg-[#22242A]">
                    <h2 className="text-[18px] font-bold text-[#202339] dark:text-[#F4F5F8]">Release updates</h2>
                    <p className="mt-1.5 text-[13px] leading-relaxed text-[#62677A] dark:text-[#B8BDCA]">
                      A short email when new tools, updated Philippine tax tables, or finished editions are ready.
                    </p>
                    <form onSubmit={handleNewsletter} className="mt-4 space-y-2.5">
                      <input
                        type="email"
                        value={newsletterEmail}
                        onChange={(e) => setNewsletterEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="h-11 w-full rounded-[10px] border border-[#E8E9F0] bg-[#FAFAFC] px-3.5 text-[14px] text-[#202339] outline-none focus:border-[#5146D8] dark:border-[#353842] dark:bg-[#292C33] dark:text-[#F4F5F8]"
                      />
                      <button
                        type="submit"
                        className="h-11 w-full rounded-[10px] bg-[#5146D8] text-[13px] font-semibold text-white transition-colors hover:bg-[#4237C4] dark:bg-[#A7A2FF] dark:text-[#17181C]"
                      >
                        Subscribe
                      </button>
                      {newsletterMsg && (
                        <p className="text-[12px] font-medium text-[#5146D8] dark:text-[#A7A2FF]">{newsletterMsg}</p>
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
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E8E9F0] pb-6 dark:border-[#353842]">
              <div>
                <h1 className="text-[30px] font-bold tracking-[-0.025em] text-[#202339] sm:text-[34px] dark:text-[#F4F5F8]">
                  All Tools
                </h1>
                <p className="mt-1 text-[14px] text-[#62677A] dark:text-[#B8BDCA]">
                  {ALL_TOOLS.length} browser, calculator, document, and writing tools.
                </p>
              </div>
              <div className="flex w-full items-center gap-2 sm:w-auto">
                <div className="relative flex-1 sm:w-[280px]">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#62677A] dark:text-[#B8BDCA]" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Filter tools (English or Tagalog)…"
                    className="h-10 w-full rounded-[10px] border border-[#E8E9F0] bg-[#FFFFFF] pl-9 pr-3 text-[13px] text-[#202339] outline-none focus:border-[#5146D8] dark:border-[#353842] dark:bg-[#22242A] dark:text-[#F4F5F8]"
                  />
                </div>
                <div className="inline-flex rounded-[10px] border border-[#E8E9F0] bg-[#FFFFFF] p-0.5 dark:border-[#353842] dark:bg-[#22242A]">
                  <button
                    type="button"
                    onClick={() => setDirectoryLayout('grid')}
                    aria-label="Grid view"
                    className={`rounded-[8px] p-2 transition-colors ${
                      directoryLayout === 'grid'
                        ? 'bg-[#F3F4F8] text-[#202339] dark:bg-[#292C33] dark:text-[#F4F5F8]'
                        : 'text-[#62677A] dark:text-[#B8BDCA]'
                    }`}
                  >
                    <LayoutGrid className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDirectoryLayout('list')}
                    aria-label="List view"
                    className={`rounded-[8px] p-2 transition-colors ${
                      directoryLayout === 'list'
                        ? 'bg-[#F3F4F8] text-[#202339] dark:bg-[#292C33] dark:text-[#F4F5F8]'
                        : 'text-[#62677A] dark:text-[#B8BDCA]'
                    }`}
                  >
                    <List className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Category filter bar with pastel active states */}
            <div className="mt-5 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setCategoryFilter('all')}
                className={`h-9 rounded-[10px] border px-3.5 text-[13px] font-medium transition-colors ${
                  categoryFilter === 'all'
                    ? 'border-[#5146D8] bg-[#5146D8] text-white dark:border-[#A7A2FF] dark:bg-[#A7A2FF] dark:text-[#17181C]'
                    : 'border-[#E8E9F0] bg-[#FFFFFF] text-[#62677A] hover:border-[#5146D8]/35 dark:border-[#353842] dark:bg-[#22242A] dark:text-[#B8BDCA]'
                }`}
              >
                All ({ALL_TOOLS.length})
              </button>
              <button
                type="button"
                onClick={() => setCategoryFilter('free')}
                className={`h-9 rounded-[10px] border px-3.5 text-[13px] font-medium transition-colors ${
                  categoryFilter === 'free'
                    ? 'border-[#72D5AB] bg-[#EAF9F1] text-[#1A6A49] dark:border-[#396A55] dark:bg-[#1E312A] dark:text-[#A9EBC9]'
                    : 'border-[#E8E9F0] bg-[#FFFFFF] text-[#62677A] hover:border-[#72D5AB] dark:border-[#353842] dark:bg-[#22242A] dark:text-[#B8BDCA]'
                }`}
              >
                Free
              </button>
              {TOOL_CATEGORIES.map((c) => {
                const active = categoryFilter === c.id;
                const theme = CATEGORY_THEMES[c.id];
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setCategoryFilter(c.id)}
                    className={`inline-flex h-9 items-center gap-1.5 rounded-[10px] border px-3 text-[13px] font-medium transition-colors ${
                      active
                        ? theme.activeClass
                        : 'border-[#E8E9F0] bg-[#FFFFFF] text-[#62677A] hover:border-[#5146D8]/30 dark:border-[#353842] dark:bg-[#22242A] dark:text-[#B8BDCA]'
                    }`}
                  >
                    <CategoryIcon categoryId={c.id} size={18} />
                    <span>{c.shortName}</span>
                  </button>
                );
              })}
            </div>

            {/* Favorites / Recent strip when populated and viewing all */}
            {categoryFilter === 'all' && !searchQuery.trim() && (favoriteToolObjects.length > 0 || recentToolObjects.length > 0) && (
              <div className="mt-6 grid gap-4 md:grid-cols-2">
                {favoriteToolObjects.length > 0 && (
                  <div className="rounded-[14px] border border-[#E8E9F0] bg-[#FFFFFF] p-4 dark:border-[#353842] dark:bg-[#22242A]">
                    <p className="text-[12px] font-semibold text-[#62677A] dark:text-[#B8BDCA]">Saved tools</p>
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      {favoriteToolObjects.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => openTool(t)}
                          className="inline-flex items-center gap-2 rounded-[10px] border border-[#E8E9F0] bg-[#FAFAFC] px-2.5 py-1.5 text-[13px] font-medium text-[#202339] hover:border-[#5146D8]/35 dark:border-[#353842] dark:bg-[#292C33] dark:text-[#F4F5F8]"
                        >
                          <ToolIcon tool={t} size={28} />
                          <span>{t.name}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {recentToolObjects.length > 0 && (
                  <div className="rounded-[14px] border border-[#E8E9F0] bg-[#FFFFFF] p-4 dark:border-[#353842] dark:bg-[#22242A]">
                    <p className="text-[12px] font-semibold text-[#62677A] dark:text-[#B8BDCA]">Recently used</p>
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      {recentToolObjects.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => openTool(t)}
                          className="inline-flex items-center gap-2 rounded-[10px] border border-[#E8E9F0] bg-[#FAFAFC] px-2.5 py-1.5 text-[13px] font-medium text-[#202339] hover:border-[#5146D8]/35 dark:border-[#353842] dark:bg-[#292C33] dark:text-[#F4F5F8]"
                        >
                          <ToolIcon tool={t} size={28} />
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
              <div className="mt-10 flex flex-col items-center rounded-[16px] border border-[#E8E9F0] bg-[#FFFFFF] px-6 py-12 text-center dark:border-[#353842] dark:bg-[#22242A]">
                <CategoryIcon
                  categoryId={categoryFilter !== 'all' && categoryFilter !== 'free' ? categoryFilter : 'writing'}
                  size={64}
                />
                <p className="mt-4 text-[16px] font-semibold text-[#202339] dark:text-[#F4F5F8]">No tools matched your search</p>
                <p className="mt-1 text-[13px] text-[#62677A] dark:text-[#B8BDCA]">Try clearing your filter or searching with another word.</p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setCategoryFilter('all');
                  }}
                  className="mt-4 rounded-[10px] bg-[#5146D8] px-4 py-2 text-[13px] font-semibold text-white dark:bg-[#A7A2FF] dark:text-[#17181C]"
                >
                  Show all tools
                </button>
              </div>
            ) : directoryLayout === 'grid' ? (
              <div className="mt-7 grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4 sm:gap-4">
                {filteredDirectoryTools.map((tool) => {
                  const theme = CATEGORY_THEMES[tool.category];
                  return (
                    <button
                      key={tool.id}
                      type="button"
                      onClick={() => openTool(tool)}
                      className="shelf-card flex h-full flex-col items-start rounded-[14px] border border-[#E8E9F0] bg-[#FFFFFF] p-4 text-left hover:border-[#5146D8]/35 hover:shadow-[0_6px_18px_rgba(32,35,57,0.06)] dark:border-[#353842] dark:bg-[#22242A] dark:hover:border-[#A7A2FF]/45 dark:hover:shadow-none"
                    >
                      <ToolIcon tool={tool} size={44} className="shelf-icon" />
                      <h2 className="mt-3 text-[14px] font-semibold leading-snug text-[#202339] sm:text-[15px] dark:text-[#F4F5F8]">
                        {tool.name}
                      </h2>
                      <p className="mt-1 line-clamp-2 flex-1 text-[12px] leading-[1.45] text-[#62677A] sm:text-[13px] dark:text-[#B8BDCA]">
                        {tool.description}
                      </p>
                      <div className="mt-3 flex w-full items-center justify-between gap-2 text-[12px]">
                        <span className={`truncate font-medium ${theme.textClass}`}>
                          {TOOL_CATEGORIES.find((c) => c.id === tool.category)?.shortName}
                        </span>
                        <span className="shrink-0 font-mono text-[#62677A] tabular-nums dark:text-[#B8BDCA]">
                          {tool.permanentlyFree ? 'Free' : `${tool.creditCost} cr`}
                        </span>
                      </div>
                      {tool.status === 'requires_provider' && (
                        <span className="mt-1.5 text-[11px] font-medium text-[#A4521C] dark:text-[#FFB783]">
                          External provider pending
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="mt-6 divide-y divide-[#E8E9F0] rounded-[16px] border border-[#E8E9F0] bg-[#FFFFFF] dark:divide-[#353842] dark:border-[#353842] dark:bg-[#22242A]">
                {filteredDirectoryTools.map((tool) => {
                  const theme = CATEGORY_THEMES[tool.category];
                  return (
                    <button
                      key={tool.id}
                      type="button"
                      onClick={() => openTool(tool)}
                      className="flex w-full items-center gap-3.5 px-4 py-3 text-left transition-colors hover:bg-[#FAFAFC] dark:hover:bg-[#292C33]"
                    >
                      <ToolIcon tool={tool} size={36} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[14px] font-semibold text-[#202339] dark:text-[#F4F5F8]">{tool.name}</p>
                        <p className="truncate text-[12px] text-[#62677A] dark:text-[#B8BDCA]">{tool.description}</p>
                      </div>
                      <span className={`hidden sm:inline shrink-0 text-[12px] font-medium ${theme.textClass}`}>
                        {TOOL_CATEGORIES.find((c) => c.id === tool.category)?.shortName}
                      </span>
                      <span className="w-14 shrink-0 text-right font-mono text-[12px] text-[#62677A] tabular-nums dark:text-[#B8BDCA]">
                        {tool.permanentlyFree ? 'Free' : `${tool.creditCost} cr`}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TOOL WORKSPACE */}
        {view === 'tool-detail' && selectedTool && (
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
        )}

        {/* DIGITAL STORE / STUDYSHELF / BUSINESSSHELF */}
        {(view === 'store' || view === 'studyshelf' || view === 'businessshelf') && (
          <div className="mx-auto max-w-[1200px] px-4 py-10 sm:px-6">
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E8E9F0] pb-6 dark:border-[#353842]">
              <div>
                <h1 className="text-[30px] font-bold tracking-[-0.025em] text-[#202339] sm:text-[34px] dark:text-[#F4F5F8]">
                  {view === 'studyshelf' ? 'StudyShelf' : view === 'businessshelf' ? 'BusinessShelf' : 'Digital Store'}
                </h1>
                <p className="mt-1 text-[14px] text-[#62677A] dark:text-[#B8BDCA]">
                  Web applications, printable workbooks, templates, and forthcoming publications.
                </p>
              </div>
              {view === 'studyshelf' && (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => navigate('med-board-qbank')}
                    className="inline-flex h-10 items-center gap-2 rounded-[10px] bg-[#5146D8] px-4 text-[13px] font-semibold text-white hover:bg-[#4237C4] dark:bg-[#A7A2FF] dark:text-[#17181C] whitespace-nowrap"
                  >
                    Medical Board QBank
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('stats-pro')}
                    className="inline-flex h-10 items-center gap-2 rounded-[10px] border border-[#E8E9F0] bg-[#FFFFFF] px-4 text-[13px] font-semibold text-[#202339] hover:border-[#5146D8]/40 dark:border-[#353842] dark:bg-[#22242A] dark:text-[#F4F5F8] whitespace-nowrap"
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
                    className="inline-flex h-10 items-center gap-1.5 rounded-[10px] bg-[#5146D8] px-3.5 text-[13px] font-semibold text-white hover:bg-[#4237C4] dark:bg-[#A7A2FF] dark:text-[#17181C] whitespace-nowrap"
                  >
                    ShiftCraft
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('rentfolio')}
                    className="inline-flex h-10 items-center gap-1.5 rounded-[10px] border border-[#E8E9F0] bg-[#FFFFFF] px-3.5 text-[13px] font-semibold text-[#202339] hover:border-[#5146D8]/40 dark:border-[#353842] dark:bg-[#22242A] dark:text-[#F4F5F8] whitespace-nowrap"
                  >
                    Rentfolio
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('payroll-pro')}
                    className="inline-flex h-10 items-center gap-1.5 rounded-[10px] border border-[#E8E9F0] bg-[#FFFFFF] px-3.5 text-[13px] font-semibold text-[#202339] hover:border-[#5146D8]/40 dark:border-[#353842] dark:bg-[#22242A] dark:text-[#F4F5F8] whitespace-nowrap"
                  >
                    Payroll Pro
                  </button>
                  <a
                    href="https://radphrase-studio.ai.studio/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-10 items-center gap-1.5 rounded-[10px] border border-[#E8E9F0] bg-[#FFFFFF] px-3.5 text-[13px] font-semibold text-[#5146D8] hover:border-[#5146D8]/40 dark:border-[#353842] dark:bg-[#22242A] dark:text-[#A7A2FF] whitespace-nowrap"
                  >
                    RadPhrase Studio
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              )}
            </div>

            {view === 'store' && (
              <div className="mt-5 flex flex-wrap gap-2">
                {['all', 'Software', 'Ebook', 'Workbook', 'Template', 'Question Bank'].map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setStoreFilter(cat)}
                    className={`h-9 rounded-[10px] border px-3.5 text-[13px] font-medium transition-colors ${
                      storeFilter === cat
                        ? 'border-[#5146D8] bg-[#5146D8] text-white dark:border-[#A7A2FF] dark:bg-[#A7A2FF] dark:text-[#17181C]'
                        : 'border-[#E8E9F0] bg-[#FFFFFF] text-[#62677A] hover:border-[#5146D8]/35 dark:border-[#353842] dark:bg-[#22242A] dark:text-[#B8BDCA]'
                    }`}
                  >
                    {cat === 'all' ? `All (${INITIAL_PRODUCTS.length})` : cat}
                  </button>
                ))}
              </div>
            )}

            <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredProducts.map((p) => {
                const isLive = isLiveSoftwareProduct(p);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => openProduct(p)}
                    className="shelf-card flex h-full flex-col rounded-[16px] border border-[#E8E9F0] bg-[#FFFFFF] p-5 text-left hover:border-[#5146D8]/35 hover:shadow-[0_8px_24px_rgba(32,35,57,0.06)] dark:border-[#353842] dark:bg-[#22242A] dark:hover:border-[#A7A2FF]/45 dark:hover:shadow-none"
                  >
                    <div className="flex h-[136px] w-full items-center justify-center rounded-[12px] bg-[#F3F4F8] dark:bg-[#292C33]">
                      <ProductIllustration product={p} size={116} className="shelf-icon" />
                    </div>
                    <p className="mt-4 text-[12px] font-medium text-[#62677A] dark:text-[#B8BDCA]">
                      {p.category} · {p.formats.join(', ')}
                    </p>
                    <h2 className="mt-1 text-[16px] font-semibold text-[#202339] dark:text-[#F4F5F8]">{p.name}</h2>
                    <p className="mt-1 flex-1 text-[13px] leading-[1.5] text-[#62677A] dark:text-[#B8BDCA]">{p.tagline}</p>
                    <div className="mt-4 flex w-full items-center justify-between border-t border-[#E8E9F0] pt-3 dark:border-[#353842]">
                      <span className="font-mono text-[14px] font-semibold text-[#202339] tabular-nums dark:text-[#F4F5F8]">
                        PHP {p.pricePhp.toLocaleString()}
                      </span>
                      <span className={`text-[12px] font-semibold ${
                        isLive || p.id === 'medledger' || p.id === 'clinic-website-template' || p.id === 'airbnb-website-template' || p.id === 'dental-studio-template'
                          ? 'text-[#5146D8] dark:text-[#A7A2FF]'
                          : 'text-[#62677A] dark:text-[#B8BDCA]'
                      }`}>
                        {p.externalUrl
                          ? 'Open web app ↗'
                          : p.id === 'clinic-website-template' || p.id === 'airbnb-website-template' || p.id === 'dental-studio-template'
                            ? 'Interactive preview ready'
                            : p.id === 'medledger'
                              ? 'Interactive app ready'
                              : isLive
                                ? 'Free trial'
                                : 'In preparation'}
                      </span>
                    </div>
                  </button>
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
              className="mb-6 text-[13px] font-medium text-[#62677A] hover:text-[#202339] dark:text-[#B8BDCA] dark:hover:text-[#F4F5F8]"
            >
              ← Back to Digital Store
            </button>
            <div className="grid items-start gap-8 lg:grid-cols-12">
              <div className="flex min-h-[260px] items-center justify-center rounded-[20px] border border-[#E8E9F0] bg-[#FFFFFF] p-8 lg:col-span-5 dark:border-[#353842] dark:bg-[#22242A]">
                <ProductIllustration product={selectedProduct} size={200} priority />
              </div>
              <div className="flex flex-col lg:col-span-7">
                <p className="text-[12px] font-semibold text-[#5146D8] dark:text-[#A7A2FF]">
                  {selectedProduct.division} · {selectedProduct.category}
                </p>
                <h1 className="mt-1.5 text-[28px] font-bold tracking-[-0.025em] text-[#202339] sm:text-[34px] dark:text-[#F4F5F8]">
                  {selectedProduct.name}
                </h1>
                <p className="mt-3 text-[15px] leading-[1.6] text-[#62677A] dark:text-[#B8BDCA]">
                  {selectedProduct.description}
                </p>
                <div className="mt-5 divide-y divide-[#E8E9F0] border-y border-[#E8E9F0] text-[14px] dark:divide-[#353842] dark:border-[#353842]">
                  <div className="flex justify-between py-2.5">
                    <span className="text-[#62677A] dark:text-[#B8BDCA]">Price</span>
                    <strong className="font-mono text-[#202339] tabular-nums dark:text-[#F4F5F8]">
                      PHP {selectedProduct.pricePhp.toLocaleString()}
                    </strong>
                  </div>
                  <div className="flex justify-between py-2.5">
                    <span className="text-[#62677A] dark:text-[#B8BDCA]">Format</span>
                    <span className="text-[#202339] dark:text-[#F4F5F8]">{selectedProduct.formats.join(', ')}</span>
                  </div>
                  <div className="flex justify-between gap-4 py-2.5">
                    <span className="text-[#62677A] dark:text-[#B8BDCA]">Compatibility</span>
                    <span className="text-right text-[#202339] dark:text-[#F4F5F8]">{selectedProduct.compatibility}</span>
                  </div>
                </div>

                {selectedProduct.id === 'shiftcraft' ? (
                  <div className="mt-5 rounded-[12px] border border-[#E8E9F0] bg-[#F3F4F8] p-4 text-[13px] text-[#202339] dark:border-[#353842] dark:bg-[#292C33] dark:text-[#F4F5F8]">
                    <p className="font-semibold">Free web trial + one-time license (PHP 1,290 via QR Ph)</p>
                    <p className="mt-1 leading-relaxed text-[#62677A] dark:text-[#B8BDCA]">
                      Try ShiftCraft free with up to <strong>4 active staff</strong>, a <strong>1-week view</strong>, and watermarked printouts. Upgrade once via QR Ph to unlock unlimited staff, 2-week and monthly views, Excel/CSV/JSON backup, and a watermarked offline HTML download.
                    </p>
                  </div>
                ) : selectedProduct.id === 'rentfolio' ? (
                  <div className="mt-5 rounded-[12px] border border-[#E8E9F0] bg-[#F3F4F8] p-4 text-[13px] text-[#202339] dark:border-[#353842] dark:bg-[#292C33] dark:text-[#F4F5F8]">
                    <p className="font-semibold">Free web trial + one-time license (PHP 1,490 via QR Ph)</p>
                    <p className="mt-1 leading-relaxed text-[#62677A] dark:text-[#B8BDCA]">
                      Try Rentfolio free with up to <strong>3 rental units</strong>, a <strong>1-month ledger view</strong>, and watermarked statements. Upgrade once via QR Ph for unlimited properties, quarterly/annual cashflow summaries, Excel/CSV/JSON backup, and an offline HTML download.
                    </p>
                  </div>
                ) : selectedProduct.id === 'ph-salary-payroll-pro' ? (
                  <div className="mt-5 rounded-[12px] border border-[#E8E9F0] bg-[#F3F4F8] p-4 text-[13px] text-[#202339] dark:border-[#353842] dark:bg-[#292C33] dark:text-[#F4F5F8]">
                    <p className="font-semibold">Free web trial + one-time license (PHP 599 via QR Ph)</p>
                    <p className="mt-1 leading-relaxed text-[#62677A] dark:text-[#B8BDCA]">
                      Try Philippine Salary &amp; Payroll Pro free with up to <strong>3 active employees</strong> and watermarked payslips. Upgrade once via QR Ph for unlimited employees, clean batch payslips, 13th month workbook exports, and an offline HTML register.
                    </p>
                  </div>
                ) : selectedProduct.id === 'research-stats-pro' ? (
                  <div className="mt-5 rounded-[12px] border border-[#E8E9F0] bg-[#F3F4F8] p-4 text-[13px] text-[#202339] dark:border-[#353842] dark:bg-[#292C33] dark:text-[#F4F5F8]">
                    <p className="font-semibold">Free web trial + one-time license (PHP 499 via QR Ph)</p>
                    <p className="mt-1 leading-relaxed text-[#62677A] dark:text-[#B8BDCA]">
                      Try Research Statistics Calculator Pro free (up to <strong>15 CSV rows</strong>: Descriptive, Pearson r &amp; Regression, Welch&apos;s t-test). Upgrade once via QR Ph for unlimited rows, One-Way ANOVA, Chi-Square, Mann-Whitney U, assumption checks, exports, and an APA HTML report.
                    </p>
                  </div>
                ) : selectedProduct.id === 'med-board-qbank' ? (
                  <div className="mt-5 rounded-[12px] border border-[#E8E9F0] bg-[#F3F4F8] p-4 text-[13px] text-[#202339] dark:border-[#353842] dark:bg-[#292C33] dark:text-[#F4F5F8]">
                    <p className="font-semibold">Free web trial + one-time license (PHP 990 via QR Ph)</p>
                    <p className="mt-1 leading-relaxed text-[#62677A] dark:text-[#B8BDCA]">
                      Try the first <strong>15 questions per subject (180 free)</strong> plus 15-item mock exams. Upgrade once via QR Ph to unlock all <strong>1,935 original board-style PLE questions</strong> across 12 subjects, 25–100 item timed mock simulations, high-yield pearl flashcards, printable study sheets, and JSON backups.
                    </p>
                  </div>
                ) : selectedProduct.externalUrl ? (
                  <div className="mt-5 rounded-[12px] border border-[#E8E9F0] bg-[#F3F4F8] p-4 text-[13px] text-[#202339] dark:border-[#353842] dark:bg-[#292C33] dark:text-[#F4F5F8]">
                    <p className="font-semibold">Hosted web workspace (radphrase-studio.ai.studio)</p>
                    <p className="mt-1 leading-relaxed text-[#62677A] dark:text-[#B8BDCA]">
                      RadPhrase Studio is live and linked directly from The Idea Shelf. Open it in a new browser tab to use structured reporting phrases and macros.
                    </p>
                  </div>
                ) : selectedProduct.id === 'clinic-website-template' ||
                  selectedProduct.id === 'airbnb-website-template' ||
                  selectedProduct.id === 'dental-studio-template' ? (
                  <div className="mt-6 rounded-xl border border-[#147D78]/40 bg-[#E1F3F2]/55 dark:bg-[#147D78]/15 p-4 text-xs text-[#0F5C59] dark:text-[#A6E3DF]">
                    <p className="font-semibold">
                      Live Interactive Preview + One-Time Download (PHP {selectedProduct.pricePhp.toLocaleString()} via QR Ph)
                    </p>
                    <p className="mt-1 leading-relaxed">
                      Customize your brand name, tagline, location, contact details, and accent color live on desktop and mobile, then download a clean, self-contained HTML + README ZIP package once verified.
                    </p>
                  </div>
                ) : (
                  <div className="mt-5 rounded-[12px] border border-[#FBE3CE] bg-[#FFF3E9] p-4 text-[13px] text-[#9A4B16] dark:border-[#543B2E] dark:bg-[#392920] dark:text-[#FFC498]">
                    Draft mode — downloadable files haven&apos;t been attached yet. Checkout stays off until the owner publishes verified files in Admin.
                  </div>
                )}

                <div className="mt-5 flex flex-wrap gap-3">
                  {selectedProduct.id === 'shiftcraft' && (
                    <button
                      type="button"
                      onClick={() => navigate('shiftcraft')}
                      className="inline-flex h-11 items-center gap-2 rounded-[10px] bg-[#5146D8] px-5 text-[14px] font-semibold text-white hover:bg-[#4237C4] dark:bg-[#A7A2FF] dark:text-[#17181C]"
                    >
                      Try Free / Launch ShiftCraft
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  )}
                  {selectedProduct.id === 'rentfolio' && (
                    <button
                      type="button"
                      onClick={() => navigate('rentfolio')}
                      className="inline-flex h-11 items-center gap-2 rounded-[10px] bg-[#5146D8] px-5 text-[14px] font-semibold text-white hover:bg-[#4237C4] dark:bg-[#A7A2FF] dark:text-[#17181C]"
                    >
                      Try Free / Launch Rentfolio
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  )}
                  {selectedProduct.id === 'ph-salary-payroll-pro' && (
                    <button
                      type="button"
                      onClick={() => navigate('payroll-pro')}
                      className="inline-flex h-11 items-center gap-2 rounded-[10px] bg-[#5146D8] px-5 text-[14px] font-semibold text-white hover:bg-[#4237C4] dark:bg-[#A7A2FF] dark:text-[#17181C]"
                    >
                      Try Free / Launch Payroll Pro
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  )}
                  {selectedProduct.id === 'research-stats-pro' && (
                    <button
                      type="button"
                      onClick={() => navigate('stats-pro')}
                      className="inline-flex h-11 items-center gap-2 rounded-[10px] bg-[#5146D8] px-5 text-[14px] font-semibold text-white hover:bg-[#4237C4] dark:bg-[#A7A2FF] dark:text-[#17181C]"
                    >
                      Try Free / Launch Stats Pro
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  )}
                  {selectedProduct.id === 'med-board-qbank' && (
                    <button
                      type="button"
                      onClick={() => navigate('med-board-qbank')}
                      className="inline-flex h-11 items-center gap-2 rounded-[10px] bg-[#5146D8] px-5 text-[14px] font-semibold text-white hover:bg-[#4237C4] dark:bg-[#A7A2FF] dark:text-[#17181C]"
                    >
                      Try Free / Launch Question Bank
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  )}
                  {selectedProduct.id === 'medledger' && (
                    <button
                      type="button"
                      onClick={() => navigate('medledger')}
                      className="inline-flex h-11 items-center gap-2 rounded-[10px] bg-[#0B4F4A] px-5 text-[14px] font-semibold text-white hover:opacity-90"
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
                      className="inline-flex h-11 items-center gap-2 rounded-[10px] bg-[#5146D8] px-5 text-[14px] font-semibold text-white hover:bg-[#4237C4] dark:bg-[#A7A2FF] dark:text-[#17181C]"
                    >
                      Preview &amp; Customize Template
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  )}
                  {selectedProduct.externalUrl && (
                    <a
                      href={selectedProduct.externalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-11 items-center gap-2 rounded-[10px] bg-[#5146D8] px-5 text-[14px] font-semibold text-white hover:bg-[#4237C4] dark:bg-[#A7A2FF] dark:text-[#17181C]"
                    >
                      Open {selectedProduct.name}
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => handleToggleWishlist(selectedProduct.id)}
                    className="inline-flex h-11 items-center gap-2 rounded-[10px] border border-[#E8E9F0] bg-[#FFFFFF] px-4 text-[14px] font-medium text-[#202339] hover:border-[#5146D8]/40 dark:border-[#353842] dark:bg-[#22242A] dark:text-[#F4F5F8]"
                  >
                    {wishlist.includes(selectedProduct.id) ? (
                      <BookmarkCheck className="h-4 w-4 text-[#5146D8] dark:text-[#A7A2FF]" />
                    ) : (
                      <Bookmark className="h-4 w-4" />
                    )}
                    {wishlist.includes(selectedProduct.id) ? 'Saved to Wishlist' : 'Save to Wishlist'}
                  </button>
                </div>
              </div>
            </div>

            {(selectedProduct.id === 'shiftcraft' ||
              selectedProduct.id === 'rentfolio' ||
              selectedProduct.id === 'ph-salary-payroll-pro' ||
              selectedProduct.id === 'research-stats-pro' ||
              selectedProduct.id === 'med-board-qbank') && (
              <ProductReviewsSection
                productId={selectedProduct.id}
                productName={selectedProduct.name}
                user={user}
                onSignIn={handleSignIn}
              />
            )}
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
            <h1 className="text-[32px] font-bold tracking-[-0.025em] text-[#202339] sm:text-[38px] dark:text-[#F4F5F8]">
              Pricing &amp; Credits
            </h1>
            <p className="mt-2 max-w-2xl text-[15px] text-[#62677A] dark:text-[#B8BDCA]">
              Start with 3 free eligible tool uses. Many calculators, converters, and generators are permanently free. Purchased credits have no subscription and do not expire.
            </p>
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              {CREDIT_PACKAGES.map((pkg) => (
                <div
                  key={pkg.id}
                  className={`flex flex-col justify-between rounded-[16px] border p-5 ${
                    pkg.recommended
                      ? 'border-[#5146D8] bg-[#FFFFFF] shadow-[0_6px_20px_rgba(81,70,216,0.08)] dark:border-[#A7A2FF] dark:bg-[#22242A]'
                      : 'border-[#E8E9F0] bg-[#FFFFFF] dark:border-[#353842] dark:bg-[#22242A]'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-[16px] font-bold text-[#202339] dark:text-[#F4F5F8]">{pkg.name}</h2>
                      {pkg.recommended && (
                        <span className="rounded-[6px] bg-[#5146D8]/10 px-2 py-0.5 text-[11px] font-semibold text-[#5146D8] dark:bg-[#A7A2FF]/15 dark:text-[#A7A2FF]">
                          Best value
                        </span>
                      )}
                    </div>
                    <p className="mt-3 font-mono text-[24px] font-semibold text-[#202339] tabular-nums dark:text-[#F4F5F8]">
                      PHP {pkg.pricePhp}
                    </p>
                    <p className="mt-1 font-mono text-[12px] text-[#5146D8] tabular-nums dark:text-[#A7A2FF]">
                      {pkg.credits} credits
                    </p>
                    <p className="mt-2.5 text-[13px] text-[#62677A] dark:text-[#B8BDCA]">{pkg.note}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setPaywallPackageId(pkg.id);
                      setPaywallOpen(true);
                    }}
                    className={`mt-5 h-10 w-full rounded-[10px] text-[13px] font-semibold transition-colors ${
                      pkg.recommended
                        ? 'bg-[#5146D8] text-white hover:bg-[#4237C4] dark:bg-[#A7A2FF] dark:text-[#17181C]'
                        : 'border border-[#E8E9F0] bg-[#FAFAFC] text-[#202339] hover:border-[#5146D8]/40 dark:border-[#353842] dark:bg-[#292C33] dark:text-[#F4F5F8]'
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

        {/* POLICY VIEWER */}
        {view === 'policy' && POLICIES[activePolicyKey] && (
          <div className="mx-auto max-w-[760px] px-4 py-12 sm:px-6">
            <h1 className="text-[30px] font-bold tracking-[-0.025em] text-[#202339] dark:text-[#F4F5F8]">
              {POLICIES[activePolicyKey].title}
            </h1>
            <p className="mt-1 text-[13px] text-[#62677A] dark:text-[#B8BDCA]">{POLICIES[activePolicyKey].updated}</p>
            <div className="mt-8 space-y-6">
              {POLICIES[activePolicyKey].sections.map((s) => (
                <section key={s.heading}>
                  <h2 className="text-[16px] font-semibold text-[#202339] dark:text-[#F4F5F8]">{s.heading}</h2>
                  <p className="mt-1.5 text-[14px] leading-[1.65] text-[#62677A] dark:text-[#B8BDCA]">{s.body}</p>
                </section>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* FOOTER */}
      <footer className="border-t border-[#E8E9F0] bg-[#FFFFFF] py-12 dark:border-[#353842] dark:bg-[#22242A] no-print">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <BrandLogo />
              <p className="mt-3 text-[13px] leading-relaxed text-[#62677A] dark:text-[#B8BDCA]">
                Practical tools and digital resources for work, study, and everyday life.
              </p>
              <p className="mt-2 text-[12px] text-[#62677A] dark:text-[#B8BDCA]">Manila, Philippines · PHP</p>
            </div>
            <div className="space-y-2 text-[13px] text-[#62677A] dark:text-[#B8BDCA]">
              <p className="font-semibold text-[#202339] dark:text-[#F4F5F8]">Shelf</p>
              <button type="button" onClick={() => navigate('tools')} className="block hover:text-[#5146D8] dark:hover:text-[#A7A2FF]">
                Tools ({ALL_TOOLS.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  setCategoryFilter('free');
                  navigate('tools');
                }}
                className="block hover:text-[#5146D8] dark:hover:text-[#A7A2FF]"
              >
                Free tools ({allFreeTools.length})
              </button>
              <button type="button" onClick={() => navigate('store')} className="block hover:text-[#5146D8] dark:hover:text-[#A7A2FF]">
                Digital Store ({INITIAL_PRODUCTS.length})
              </button>
              <button type="button" onClick={() => navigate('studyshelf')} className="block hover:text-[#5146D8] dark:hover:text-[#A7A2FF]">
                StudyShelf
              </button>
              <button type="button" onClick={() => navigate('businessshelf')} className="block hover:text-[#5146D8] dark:hover:text-[#A7A2FF]">
                BusinessShelf
              </button>
              <a
                href="https://radphrase-studio.ai.studio/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 hover:text-[#5146D8] dark:hover:text-[#A7A2FF]"
              >
                RadPhrase Studio
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
            <div className="space-y-2 text-[13px] text-[#62677A] dark:text-[#B8BDCA]">
              <p className="font-semibold text-[#202339] dark:text-[#F4F5F8]">Policies</p>
              {Object.entries(POLICIES).map(([k, p]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => {
                    setActivePolicyKey(k);
                    navigate('policy');
                  }}
                  className="block hover:text-[#5146D8] dark:hover:text-[#A7A2FF]"
                >
                  {p.title}
                </button>
              ))}
            </div>
            <div className="space-y-2 text-[13px] text-[#62677A] dark:text-[#B8BDCA]">
              <p className="font-semibold text-[#202339] dark:text-[#F4F5F8]">Account</p>
              <button type="button" onClick={() => navigate('myshelf')} className="block hover:text-[#5146D8] dark:hover:text-[#A7A2FF]">
                My Shelf
              </button>
              <button type="button" onClick={() => navigate('pricing')} className="block hover:text-[#5146D8] dark:hover:text-[#A7A2FF]">
                Pricing &amp; Credits
              </button>
              <button type="button" onClick={() => navigate('admin')} className="block hover:text-[#5146D8] dark:hover:text-[#A7A2FF]">
                Admin
              </button>
            </div>
          </div>
          <div className="mt-10 border-t border-[#E8E9F0] pt-6 text-[12px] text-[#62677A] dark:border-[#353842] dark:text-[#B8BDCA]">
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

      <ShelfAssistant
        currentContext={view === 'tool-detail' && selectedTool ? `Viewing tool: ${selectedTool.name}` : `Viewing page: ${view}`}
      />
    </div>
  );
}
