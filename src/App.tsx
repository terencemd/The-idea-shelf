import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  ChevronDown,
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
import { ALL_TOOLS, HERO_SEARCH_CHIPS, TOOL_CATEGORIES } from './data/tools';
import { INITIAL_PRODUCTS } from './data/products';
import { HERO_ILLUSTRATION, getProductImage } from './data/productImages';
import { CREDIT_PACKAGES, HOMEPAGE_FAQS, POLICIES } from './data/content';
import { BrandLogo } from './components/Logo';
import { ToolRunner } from './components/ToolRunner';
import { ShelfAssistant } from './components/ShelfAssistant';
import { PaywallModal } from './components/PaywallModal';
import { MyShelfView } from './components/MyShelfView';
import { AdminDashboard } from './components/AdminDashboard';
import { ShiftCraftApp } from './components/shiftcraft/ShiftCraftApp';
import { RentfolioApp } from './components/rentfolio/RentfolioApp';
import { MedLedgerApp } from './components/medledger/MedLedgerApp';
import { ProductReviewsSection } from './components/ProductReviewsSection';

function searchMatch(query: string, item: { name: string; description: string; keywords?: string[]; tagalogKeywords?: string[]; category?: string }) {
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

export default function App() {
  const [dark, setDark] = useState(false);
  const [view, setView] = useState<AppView>(() => {
    if (typeof window === 'undefined') return 'home';
    if (window.location.hash === '#shiftcraft') return 'shiftcraft';
    if (window.location.hash === '#rentfolio') return 'rentfolio';
    if (window.location.hash === '#medledger') return 'medledger';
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
  const [categoryFilter, setCategoryFilter] = useState<ToolCategoryId | 'all' | 'free'>('all');
  const [storeFilter, setStoreFilter] = useState<string>('all');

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
    setToolsMegaOpen(false);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openProduct = (product: DigitalProduct) => {
    setSelectedProduct(product);
    setView('product-detail');
    setSearchOpen(false);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigate = (next: AppView) => {
    setView(next);
    setToolsMegaOpen(false);
    setMobileMenuOpen(false);
    setSearchOpen(false);
    if (typeof window !== 'undefined') {
      if (next === 'shiftcraft') window.history.replaceState(null, '', '#shiftcraft');
      else if (next === 'rentfolio') window.history.replaceState(null, '', '#rentfolio');
      else if (next === 'medledger') window.history.replaceState(null, '', '#medledger');
      else if (window.location.hash === '#shiftcraft' || window.location.hash === '#rentfolio' || window.location.hash === '#medledger') {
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
    // Update recent tools list
    const nextRecents = [tool.id, ...recentTools.filter((id) => id !== tool.id)].slice(0, 20);
    setRecentTools(nextRecents);

    // Log anonymous completion event (best-effort)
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

    // Server-side 3 free uses consumption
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
      setNewsletterMsg('Subscribed! You will receive new tool launches and releases.');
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

  const featuredTools = useMemo(() => ALL_TOOLS.filter((t) => t.featured), []);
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
    <div className="min-h-screen flex flex-col bg-[#FAF4E8]/70 text-[#17243B] dark:bg-[#0E1522] dark:text-[#EDF0F4]">
      {/* STICKY TOP BAR (Clean 3-Zone Contract) */}
      <header className="sticky top-0 z-40 border-b border-[#E4DAC7] dark:border-slate-800 bg-[#FAF4E8]/95 dark:bg-[#0E1522]/95 backdrop-blur-sm no-print">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-4 sm:px-6">
          {/* Zone 1: Brand Wordmark */}
          <button type="button" onClick={() => navigate('home')} className="focus-visible:outline-none">
            <BrandLogo />
          </button>

          {/* Zone 2: Concise single-line navigation */}
          <nav className="hidden lg:flex items-center gap-7 text-sm font-medium text-[#475467] dark:text-slate-300">
            <div className="relative">
              <button
                type="button"
                onClick={() => setToolsMegaOpen((o) => !o)}
                className="inline-flex items-center gap-1 hover:text-[#17243B] dark:hover:text-white whitespace-nowrap shrink-0"
              >
                All Tools
                <ChevronDown className="h-3.5 w-3.5" />
              </button>
              {toolsMegaOpen && (
                <div className="absolute left-0 top-10 w-[560px] rounded-2xl border border-[#E5E7EB] dark:border-slate-700 bg-white dark:bg-[#131C2D] p-5 shadow-xl">
                  <div className="grid grid-cols-2 gap-3">
                    {TOOL_CATEGORIES.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => {
                          setCategoryFilter(cat.id);
                          navigate('tools');
                        }}
                        className="rounded-lg p-2.5 text-left hover:bg-[#FAF9F6] dark:hover:bg-slate-800"
                      >
                        <p className="text-sm font-semibold text-[#17243B] dark:text-white">{cat.name}</p>
                        <p className="mt-0.5 text-xs text-[#667085] dark:text-slate-400 line-clamp-1">{cat.description}</p>
                      </button>
                    ))}
                  </div>
                  <div className="mt-3 flex items-center justify-between border-t border-[#E5E7EB] dark:border-slate-800 pt-3">
                    <span className="text-xs text-[#667085]">111 utilities indexed across 8 categories</span>
                    <button
                      type="button"
                      onClick={() => {
                        setCategoryFilter('all');
                        navigate('tools');
                      }}
                      className="text-xs font-semibold text-[#147D78] hover:underline"
                    >
                      View all tools →
                    </button>
                  </div>
                </div>
              )}
            </div>
            <button type="button" onClick={() => navigate('store')} className="hover:text-[#17243B] dark:hover:text-white whitespace-nowrap shrink-0">
              Digital Store
            </button>
            <button type="button" onClick={() => navigate('studyshelf')} className="hover:text-[#17243B] dark:hover:text-white whitespace-nowrap shrink-0">
              StudyShelf
            </button>
            <button type="button" onClick={() => navigate('businessshelf')} className="hover:text-[#17243B] dark:hover:text-white whitespace-nowrap shrink-0">
              BusinessShelf
            </button>
            <button type="button" onClick={() => navigate('pricing')} className="hover:text-[#17243B] dark:hover:text-white whitespace-nowrap shrink-0">
              Pricing
            </button>
          </nav>

          {/* Zone 3: Actions */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setDark((d) => !d)}
              className="rounded-lg p-2 text-[#475467] dark:text-slate-300 hover:bg-black/5 dark:hover:bg-white/10"
              aria-label="Toggle color mode"
            >
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => navigate(user ? 'myshelf' : 'pricing')}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg bg-[#17243B] dark:bg-[#147D78] px-4 py-2 text-xs font-semibold text-white hover:opacity-90 whitespace-nowrap shrink-0"
            >
              {user ? 'My Shelf' : 'Get Started'}
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((o) => !o)}
              className="rounded-lg p-2 lg:hidden text-[#17243B] dark:text-white"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="border-t border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-[#131C2D] px-4 py-4 lg:hidden">
            <div className="flex flex-col gap-3 text-sm font-medium">
              <button type="button" onClick={() => navigate('home')} className="text-left">Home</button>
              <button type="button" onClick={() => { setCategoryFilter('all'); navigate('tools'); }} className="text-left">All Tools (111)</button>
              <button type="button" onClick={() => navigate('store')} className="text-left">Digital Store</button>
              <button type="button" onClick={() => navigate('studyshelf')} className="text-left">StudyShelf</button>
              <button type="button" onClick={() => navigate('businessshelf')} className="text-left">BusinessShelf</button>
              <button type="button" onClick={() => navigate('pricing')} className="text-left">Pricing &amp; Credits</button>
              <button type="button" onClick={() => navigate('myshelf')} className="text-left text-[#147D78]">My Shelf ({freeUsesRemaining} free left)</button>
              {isAdmin && <button type="button" onClick={() => navigate('admin')} className="text-left">AI Command Center</button>}
            </div>
          </div>
        )}
      </header>

      {/* MAIN CONTENT */}
      <main className="flex-1">
        {view === 'home' && (
          <>
            {/* HERO */}
            <section className="mx-auto max-w-7xl px-4 pb-16 pt-12 sm:px-6 lg:pt-16">
              <div className="grid items-stretch gap-10 lg:grid-cols-12">
                <div className="flex flex-col justify-center lg:col-span-7">
                  <p className="text-xs font-medium text-[#147D78] dark:text-[#57BEB7]">
                    Useful tools · Thoughtful products · Everyday solutions
                  </p>
                  <h1 className="mt-3 font-serif text-4xl font-semibold tracking-tight text-[#17243B] dark:text-white sm:text-5xl lg:text-[3.5rem] lg:leading-[1.08]">
                    Everything useful, in one place.
                  </h1>
                  <p className="mt-4 max-w-xl text-base leading-relaxed text-[#475467] dark:text-slate-300">
                    Discover practical online tools, digital downloads, and ready-to-use resources for work, study, and everyday life.
                  </p>

                  {/* Universal Search Bar */}
                  <div className="relative mt-7 max-w-xl">
                    <div className="flex items-center gap-3 rounded-xl border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#131C2D] px-4 py-3 shadow-xs focus-within:border-[#147D78]">
                      <Search className="h-5 w-5 shrink-0 text-[#667085]" />
                      <input
                        type="text"
                        value={searchQuery}
                        onFocus={() => setSearchOpen(true)}
                        onChange={(e) => {
                          setSearchQuery(e.target.value);
                          setSearchOpen(true);
                        }}
                        placeholder="What would you like to do today?"
                        className="w-full bg-transparent text-sm text-[#17243B] dark:text-white outline-none placeholder:text-[#667085]"
                      />
                      {searchQuery && (
                        <button type="button" onClick={() => setSearchQuery('')} className="text-[#667085]" aria-label="Clear search">
                          <X className="h-4 w-4" />
                        </button>
                      )}
                    </div>

                    {searchOpen && (searchResultsTools.length > 0 || searchResultsProducts.length > 0) && (
                      <div className="absolute left-0 right-0 top-14 z-30 rounded-xl border border-[#E5E7EB] dark:border-slate-700 bg-white dark:bg-[#131C2D] p-3 shadow-xl">
                        {searchResultsTools.length > 0 && (
                          <div className="space-y-1">
                            <p className="px-2 py-1 text-[11px] font-medium text-[#667085]">Tools</p>
                            {searchResultsTools.map((t) => (
                              <button
                                key={t.id}
                                type="button"
                                onClick={() => openTool(t)}
                                className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-sm hover:bg-[#FAF9F6] dark:hover:bg-slate-800"
                              >
                                <span className="font-medium text-[#17243B] dark:text-white">{t.name}</span>
                                <span className="text-xs text-[#667085]">{t.permanentlyFree ? 'Free' : `${t.creditCost} cr`}</span>
                              </button>
                            ))}
                          </div>
                        )}
                        {searchResultsProducts.length > 0 && (
                          <div className="mt-2 border-t border-[#E4DAC7] dark:border-slate-800 pt-2">
                            <p className="px-2 py-1 text-[11px] font-medium text-[#5F6878]">Digital Store</p>
                            {searchResultsProducts.map((p) => {
                              const img = getProductImage(p.id, p.name);
                              return (
                                <button
                                  key={p.id}
                                  type="button"
                                  onClick={() => openProduct(p)}
                                  className="group flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left text-sm transition-colors hover:bg-[#FAF4E8] dark:hover:bg-slate-800"
                                >
                                  <div className="aspect-[4/3] w-14 shrink-0 overflow-hidden rounded-md border border-[#E4DAC7] dark:border-slate-700 bg-[#FCF1DD] dark:bg-[#F5E9D3]">
                                    <img
                                      src={img.src}
                                      alt={img.alt}
                                      loading="lazy"
                                      className="h-full w-full object-contain transition-transform duration-200 group-hover:-translate-y-0.5"
                                    />
                                  </div>
                                  <span className="min-w-0 flex-1 truncate font-medium text-[#17243B] dark:text-white">{p.name}</span>
                                  <span className="shrink-0 text-xs text-[#5F6878]">{p.category}</span>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Quick Suggested Actions */}
                  <div className="mt-4 flex flex-wrap gap-2">
                    {HERO_SEARCH_CHIPS.map((chip) => {
                      const t = ALL_TOOLS.find((x) => x.id === chip.toolId);
                      return (
                        <button
                          key={chip.label}
                          type="button"
                          onClick={() => t && openTool(t)}
                          className="rounded-lg border border-[#E5E7EB] dark:border-slate-700 bg-white dark:bg-[#131C2D] px-3 py-1.5 text-xs font-medium text-[#475467] dark:text-slate-300 transition-colors hover:border-[#147D78] hover:text-[#147D78]"
                        >
                          {chip.label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="mt-7 flex flex-wrap items-center gap-4">
                    <button
                      type="button"
                      onClick={() => {
                        setCategoryFilter('free');
                        navigate('tools');
                      }}
                      className="inline-flex items-center gap-2 rounded-lg bg-[#147D78] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#0F5C59] whitespace-nowrap"
                    >
                      Explore Free Tools
                      <ArrowRight className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('store')}
                      className="rounded-lg border border-[#D0D5DD] dark:border-slate-700 px-5 py-3 text-sm font-semibold text-[#17243B] dark:text-white hover:bg-black/5 dark:hover:bg-white/5 whitespace-nowrap"
                    >
                      Browse Digital Products
                    </button>
                  </div>

                  <p className="mt-4 text-xs text-[#667085] dark:text-slate-400">
                    Try 3 eligible tools for free. No subscription required. Currently{' '}
                    <span className="font-semibold text-[#147D78] tabular-nums">{freeUsesRemaining} free use{freeUsesRemaining === 1 ? '' : 's'} remaining</span>.
                  </p>
                </div>

                {/* Editorial Hero Visual */}
                <div className="flex items-center lg:col-span-5">
                  <div className="group aspect-[4/3] w-full overflow-hidden rounded-2xl border border-[#E4DAC7]/90 dark:border-slate-700/80 bg-[#FCF1DD] dark:bg-[#F5E9D3] p-2 sm:p-3 transition-transform duration-300 hover:-translate-y-0.5">
                    <img
                      src={HERO_ILLUSTRATION.src}
                      alt={HERO_ILLUSTRATION.alt}
                      loading="eager"
                      decoding="async"
                      className="h-full w-full rounded-xl object-contain"
                    />
                  </div>
                </div>
              </div>
            </section>

            {/* FEATURED TOOLS */}
            <section className="border-t border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-[#101827] py-16">
              <div className="mx-auto max-w-7xl px-4 sm:px-6">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <h2 className="font-serif text-3xl font-semibold tracking-tight text-[#17243B] dark:text-white">Featured Tools</h2>
                    <p className="mt-1.5 text-sm text-[#667085] dark:text-slate-400">Practical utilities ready right now — no invented popularity metrics.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setCategoryFilter('all');
                      navigate('tools');
                    }}
                    className="text-sm font-semibold text-[#147D78] hover:underline"
                  >
                    Browse all 111 tools →
                  </button>
                </div>

                <div className="mt-8 grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
                  {featuredTools.slice(0, 9).map((tool) => (
                    <button
                      key={tool.id}
                      type="button"
                      onClick={() => openTool(tool)}
                      className="group flex flex-col items-start border-b border-[#E5E7EB] dark:border-slate-800 pb-5 text-left transition-colors hover:border-[#147D78]"
                    >
                      <div className="flex w-full items-center justify-between text-xs text-[#667085] dark:text-slate-400">
                        <span className="capitalize">{tool.category}</span>
                        <span>{tool.permanentlyFree ? 'Permanently free' : `${tool.creditCost} credit${tool.creditCost > 1 ? 's' : ''}`}</span>
                      </div>
                      <h3 className="mt-2 text-base font-semibold text-[#17243B] dark:text-white group-hover:text-[#147D78]">
                        {tool.name}
                      </h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-[#475467] dark:text-slate-300">{tool.description}</p>
                    </button>
                  ))}
                </div>
              </div>
            </section>

            {/* BROWSE BY CATEGORY */}
            <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
              <h2 className="font-serif text-3xl font-semibold tracking-tight text-[#17243B] dark:text-white">Browse by Category</h2>
              <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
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
                      className="flex flex-col items-start rounded-xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-[#131C2D] p-5 text-left transition-colors hover:border-[#147D78]"
                    >
                      <span className={`text-xs font-medium ${cat.accentClass}`}>
                        {cat.division} · <span className="tabular-nums">{count} tools</span>
                      </span>
                      <h3 className="mt-2 text-base font-semibold text-[#17243B] dark:text-white">{cat.name}</h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#667085] dark:text-slate-400">{cat.description}</p>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* FEATURED DIGITAL PRODUCTS */}
            <section className="border-t border-[#E4DAC7] dark:border-slate-800 bg-[#FCF8EF] dark:bg-[#101827] py-16">
              <div className="mx-auto max-w-7xl px-4 sm:px-6">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <h2 className="font-serif text-3xl font-semibold tracking-tight text-[#17243B] dark:text-white">Digital Store Catalog</h2>
                    <p className="mt-1.5 text-sm text-[#5F6878] dark:text-slate-400">Software, workbooks, ebooks, and templates in preparation. Drafts remain locked until real files are attached.</p>
                  </div>
                  <button type="button" onClick={() => navigate('store')} className="text-sm font-semibold text-[#147D78] hover:underline">
                    View all 13 entries →
                  </button>
                </div>

                <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {INITIAL_PRODUCTS.filter((p) => p.featured).slice(0, 6).map((p) => {
                    const img = getProductImage(p.id, p.name);
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => openProduct(p)}
                        className="group flex flex-col overflow-hidden rounded-2xl border border-[#E4DAC7] dark:border-slate-800 bg-[#FAF4E8] dark:bg-[#131C2D] text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-[#147D78]/70"
                      >
                        <div className="aspect-[4/3] w-full overflow-hidden border-b border-[#E4DAC7]/70 dark:border-slate-800 bg-[#FCF1DD] dark:bg-[#F5E9D3] p-2">
                          <img
                            src={img.src}
                            alt={img.alt}
                            loading="lazy"
                            decoding="async"
                            className="h-full w-full rounded-lg object-contain transition-transform duration-300 group-hover:-translate-y-0.5"
                          />
                        </div>
                        <div className="flex flex-1 flex-col p-5">
                          <p className="text-xs text-[#5F6878] dark:text-slate-400">{p.category} · {p.division}</p>
                          <h3 className="mt-1.5 text-base font-semibold text-[#17243B] dark:text-white group-hover:text-[#147D78]">{p.name}</h3>
                          <p className="mt-1 flex-1 text-xs leading-relaxed text-[#475467] dark:text-slate-300">{p.tagline}</p>
                          <div className="mt-4 flex items-center justify-between border-t border-[#E4DAC7] dark:border-slate-800 pt-3 text-xs">
                            <span className="font-mono font-semibold text-[#17243B] dark:text-white tabular-nums">PHP {p.pricePhp.toLocaleString()}</span>
                            <span className="text-[#9A6820] dark:text-[#E9A84A]">Draft preview</span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* HOW CREDITS WORK & PRICING */}
            <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
              <div className="max-w-2xl">
                <h2 className="font-serif text-3xl font-semibold tracking-tight text-[#17243B] dark:text-white">Simple pay-as-you-go credits</h2>
                <p className="mt-2 text-sm text-[#475467] dark:text-slate-300">
                  Start with 3 free uses on eligible tools. No monthly subscription required, and purchased credits never expire by default.
                </p>
              </div>
              <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                {CREDIT_PACKAGES.map((pkg) => (
                  <div
                    key={pkg.id}
                    className={`flex flex-col rounded-xl border p-5 ${
                      pkg.recommended
                        ? 'border-[#147D78] bg-white dark:bg-[#131C2D] shadow-sm'
                        : 'border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-[#131C2D]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-[#17243B] dark:text-white">{pkg.name}</span>
                      {pkg.recommended && <span className="text-[11px] font-semibold text-[#147D78]">Recommended</span>}
                    </div>
                    <p className="mt-3 font-mono text-2xl font-semibold text-[#17243B] dark:text-white tabular-nums">PHP {pkg.pricePhp}</p>
                    <p className="mt-1 text-xs font-medium text-[#147D78] tabular-nums">{pkg.credits} credits</p>
                    <p className="mt-2 flex-1 text-xs text-[#667085]">{pkg.note}</p>
                    <button
                      type="button"
                      onClick={() => {
                        setPaywallPackageId(pkg.id);
                        setPaywallOpen(true);
                      }}
                      className={`mt-5 rounded-lg py-2 text-xs font-semibold transition-colors ${
                        pkg.recommended ? 'bg-[#147D78] text-white hover:bg-[#0F5C59]' : 'border border-[#E5E7EB] dark:border-slate-700 text-[#17243B] dark:text-white hover:border-[#147D78]'
                      }`}
                    >
                      Select {pkg.name}
                    </button>
                  </div>
                ))}
              </div>
            </section>

            {/* FAQ & NEWSLETTER */}
            <section className="border-t border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-[#101827] py-16">
              <div className="mx-auto grid max-w-7xl gap-12 px-4 sm:px-6 lg:grid-cols-12">
                <div className="lg:col-span-7">
                  <h2 className="font-serif text-2xl font-semibold text-[#17243B] dark:text-white">Frequently Asked Questions</h2>
                  <div className="mt-6 divide-y divide-[#E5E7EB] dark:divide-slate-800">
                    {HOMEPAGE_FAQS.map((f) => (
                      <div key={f.q} className="py-4">
                        <h3 className="text-sm font-semibold text-[#17243B] dark:text-white">{f.q}</h3>
                        <p className="mt-1.5 text-sm leading-relaxed text-[#475467] dark:text-slate-300">{f.a}</p>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="lg:col-span-5">
                  <h2 className="font-serif text-2xl font-semibold text-[#17243B] dark:text-white">Stay updated</h2>
                  <p className="mt-2 text-sm text-[#475467] dark:text-slate-300">
                    Occasional updates when new free utilities or digital products launch. No spam.
                  </p>
                  <form onSubmit={handleNewsletter} className="mt-5 flex gap-2">
                    <input
                      type="email"
                      value={newsletterEmail}
                      onChange={(e) => setNewsletterEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="min-w-0 flex-1 rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-[#FAF9F6] dark:bg-[#0E1522] px-3.5 py-2.5 text-sm"
                    />
                    <button type="submit" className="rounded-lg bg-[#17243B] dark:bg-[#147D78] px-4 py-2.5 text-sm font-semibold text-white whitespace-nowrap">
                      Subscribe
                    </button>
                  </form>
                  {newsletterMsg && <p className="mt-2 text-xs text-[#147D78]">{newsletterMsg}</p>}
                </div>
              </div>
            </section>
          </>
        )}

        {/* ALL TOOLS DIRECTORY */}
        {view === 'tools' && (
          <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E5E7EB] dark:border-slate-800 pb-6">
              <div>
                <h1 className="font-serif text-3xl font-semibold text-[#17243B] dark:text-white">ToolShelf Directory</h1>
                <p className="mt-1 text-sm text-[#667085]">{ALL_TOOLS.length} organized utilities with transparent credit and availability status.</p>
              </div>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search tools (English or Tagalog)…"
                className="w-full max-w-xs rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#131C2D] px-3.5 py-2 text-sm"
              />
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              {[{ id: 'all', label: 'All (111)' }, { id: 'free', label: 'Permanently Free' }, ...TOOL_CATEGORIES.map((c) => ({ id: c.id, label: c.shortName }))].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setCategoryFilter(tab.id as ToolCategoryId | 'all' | 'free')}
                  className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap ${
                    categoryFilter === tab.id
                      ? 'bg-[#17243B] text-white dark:bg-[#147D78]'
                      : 'border border-[#E5E7EB] dark:border-slate-700 bg-white dark:bg-[#131C2D] text-[#475467] dark:text-slate-300'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="mt-8 grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
              {filteredDirectoryTools.map((tool) => (
                <button
                  key={tool.id}
                  type="button"
                  onClick={() => openTool(tool)}
                  className="group flex flex-col items-start border-b border-[#E5E7EB] dark:border-slate-800 pb-5 text-left hover:border-[#147D78]"
                >
                  <div className="flex w-full items-center justify-between text-xs text-[#667085]">
                    <span className="capitalize">{tool.category} · {tool.processingMethod}</span>
                    <span className={tool.permanentlyFree ? 'font-medium text-[#147D78]' : ''}>
                      {tool.permanentlyFree ? 'Free' : `${tool.creditCost} cr`}
                    </span>
                  </div>
                  <h2 className="mt-2 text-base font-semibold text-[#17243B] dark:text-white group-hover:text-[#147D78]">{tool.name}</h2>
                  <p className="mt-1 text-xs leading-relaxed text-[#475467] dark:text-slate-300">{tool.description}</p>
                  {tool.status === 'requires_provider' && (
                    <span className="mt-2 text-[11px] font-medium text-[#8B5E1A] dark:text-[#E9A84A]">External provider pending</span>
                  )}
                  {tool.status === 'requires_gemini' && (
                    <span className="mt-2 text-[11px] text-[#667085]">AI-powered</span>
                  )}
                </button>
              ))}
            </div>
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
          <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E4DAC7] dark:border-slate-800 pb-6">
              <div>
                <h1 className="font-serif text-3xl font-semibold text-[#17243B] dark:text-white">
                  {view === 'studyshelf' ? 'StudyShelf' : view === 'businessshelf' ? 'BusinessShelf' : 'Digital Store'}
                </h1>
                <p className="mt-1.5 text-sm text-[#5F6878] dark:text-slate-400">
                  All catalog items are editable draft entries until real product files or approved Payhip links are uploaded by the owner.
                </p>
              </div>
              {view === 'businessshelf' && (
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => navigate('shiftcraft')}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#147D78] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#0F5C59] whitespace-nowrap"
                  >
                    Open ShiftCraft App
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('rentfolio')}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#17243B] dark:bg-slate-800 px-4 py-2.5 text-xs font-semibold text-white hover:opacity-90 whitespace-nowrap"
                  >
                    Open Rentfolio App
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('medledger')}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#0B4F4A] px-4 py-2.5 text-xs font-semibold text-white hover:opacity-90 whitespace-nowrap"
                  >
                    Open MedLedger App
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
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
                    className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold ${
                      storeFilter === cat ? 'bg-[#17243B] text-white dark:bg-[#147D78]' : 'border border-[#E5E7EB] dark:border-slate-700'
                    }`}
                  >
                    {cat === 'all' ? 'All Products' : cat}
                  </button>
                ))}
              </div>
            )}

            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {filteredProducts.map((p) => {
                const img = getProductImage(p.id, p.name);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => openProduct(p)}
                    className="group flex flex-col overflow-hidden rounded-2xl border border-[#E4DAC7] dark:border-slate-800 bg-[#FCF8EF] dark:bg-[#131C2D] text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-[#147D78]/70"
                  >
                    <div className="aspect-[4/3] w-full overflow-hidden border-b border-[#E4DAC7]/70 dark:border-slate-800 bg-[#FCF1DD] dark:bg-[#F5E9D3] p-2">
                      <img
                        src={img.src}
                        alt={img.alt}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full rounded-lg object-contain transition-transform duration-300 group-hover:-translate-y-0.5"
                      />
                    </div>
                    <div className="flex flex-1 flex-col p-5">
                      <p className="text-xs text-[#5F6878] dark:text-slate-400">{p.category} · {p.formats.join(', ')}</p>
                      <h2 className="mt-1.5 text-base font-semibold text-[#17243B] dark:text-white group-hover:text-[#147D78]">{p.name}</h2>
                      <p className="mt-1 flex-1 text-xs leading-relaxed text-[#475467] dark:text-slate-300">{p.tagline}</p>
                      <div className="mt-4 flex items-center justify-between border-t border-[#E4DAC7] dark:border-slate-800 pt-3 text-xs">
                        <span className="font-mono font-semibold text-[#17243B] dark:text-white tabular-nums">PHP {p.pricePhp.toLocaleString()}</span>
                        <span className={p.id === 'shiftcraft' || p.id === 'rentfolio' || p.id === 'medledger' ? 'font-semibold text-[#147D78]' : 'text-[#9A6820] dark:text-[#E9A84A]'}>
                          {p.id === 'shiftcraft' || p.id === 'rentfolio' || p.id === 'medledger' ? 'Interactive app ready' : 'Draft'}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* PRODUCT DETAIL */}
        {view === 'product-detail' && selectedProduct && (() => {
          const detailImg = getProductImage(selectedProduct.id, selectedProduct.name);
          return (
          <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
            <button type="button" onClick={() => navigate('store')} className="mb-6 text-sm text-[#5F6878] hover:text-[#17243B] dark:hover:text-white">
              ← Back to Digital Store
            </button>
            <div className="grid gap-10 lg:grid-cols-12">
              <div className="lg:col-span-6">
                <div className="group aspect-[4/3] overflow-hidden rounded-2xl border border-[#E4DAC7] dark:border-slate-700/80 bg-[#FCF1DD] dark:bg-[#F5E9D3] p-3">
                  <img
                    src={detailImg.src}
                    alt={detailImg.alt}
                    loading="eager"
                    decoding="async"
                    className="h-full w-full rounded-xl object-contain transition-transform duration-300 group-hover:-translate-y-0.5"
                  />
                </div>
              </div>
              <div className="flex flex-col lg:col-span-6">
                <p className="text-xs text-[#667085]">{selectedProduct.division} · {selectedProduct.category}</p>
                <h1 className="mt-2 font-serif text-3xl font-semibold text-[#17243B] dark:text-white">{selectedProduct.name}</h1>
                <p className="mt-3 text-sm leading-relaxed text-[#475467] dark:text-slate-300">{selectedProduct.description}</p>
                <div className="mt-6 space-y-2 border-t border-[#E5E7EB] dark:border-slate-800 pt-5 text-sm">
                  <p><span className="text-[#667085]">Planned price:</span> <strong className="font-mono tabular-nums">PHP {selectedProduct.pricePhp.toLocaleString()}</strong></p>
                  <p><span className="text-[#667085]">Formats:</span> {selectedProduct.formats.join(', ')}</p>
                  <p><span className="text-[#667085]">Compatibility:</span> {selectedProduct.compatibility}</p>
                </div>
                {selectedProduct.id === 'shiftcraft' ? (
                  <div className="mt-6 rounded-xl border border-[#147D78]/40 bg-[#E1F3F2]/55 dark:bg-[#147D78]/15 p-4 text-xs text-[#0F5C59] dark:text-[#A6E3DF]">
                    <p className="font-semibold">Free Web Trial + One-Time Full Unlock (PHP 1,290 via QR Ph)</p>
                    <p className="mt-1 leading-relaxed">
                      Try ShiftCraft free in your browser with up to <strong>4 active staff</strong>, a <strong>1-week view</strong>, and watermarked printouts. Upgrade once via QR Ph to unlock unlimited staff, 2-week &amp; monthly views, Excel/CSV/JSON backup &amp; restore, and a verified buyer-only offline HTML download stamped with your licensed email and order ID.
                    </p>
                  </div>
                ) : selectedProduct.id === 'rentfolio' ? (
                  <div className="mt-6 rounded-xl border border-[#147D78]/40 bg-[#E1F3F2]/55 dark:bg-[#147D78]/15 p-4 text-xs text-[#0F5C59] dark:text-[#A6E3DF]">
                    <p className="font-semibold">Free Web Trial + One-Time Full Unlock (PHP 1,490 via QR Ph)</p>
                    <p className="mt-1 leading-relaxed">
                      Try Rentfolio free in your browser with up to <strong>3 rental units</strong>, a <strong>1-month ledger view</strong>, and watermarked statements. Upgrade once via QR Ph to unlock unlimited properties &amp; units, quarterly/annual cashflow summaries, Excel/CSV/JSON backup &amp; restore, and a verified buyer-only offline HTML download stamped with your licensed email and order ID.
                    </p>
                  </div>
                ) : selectedProduct.id === 'medledger' ? (
                  <div className="mt-6 rounded-xl border border-[#0B4F4A]/35 bg-[#EFF5F4] dark:bg-[#0B4F4A]/20 p-4 text-xs text-[#0B4F4A] dark:text-[#A6E3DF]">
                    <p className="font-semibold">Interactive Web &amp; Mobile Workspace Ready</p>
                    <p className="mt-1 leading-relaxed">
                      Track physician professional fees across Philippine hospitals and HMOs (Maxicare, Intellicare, MediCard, PhilCare), reconcile deductions and partial payments, manage Form 2307 credits, and compare 8% Flat vs. Graduated BIR tax regimes.
                    </p>
                  </div>
                ) : (
                  <div className="mt-6 rounded-xl border border-amber-200 dark:border-amber-900 bg-amber-50/70 dark:bg-amber-950/20 p-4 text-xs text-amber-900 dark:text-amber-200">
                    Draft catalog entry — checkout is intentionally paused until the owner uploads a verified downloadable file or configures an approved external Payhip URL.
                  </div>
                )}
                <div className="mt-5 flex flex-wrap gap-3">
                  {selectedProduct.id === 'shiftcraft' && (
                    <button
                      type="button"
                      onClick={() => navigate('shiftcraft')}
                      className="inline-flex items-center gap-2 rounded-lg bg-[#147D78] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0F5C59]"
                    >
                      Try Free / Launch ShiftCraft
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  )}
                  {selectedProduct.id === 'rentfolio' && (
                    <button
                      type="button"
                      onClick={() => navigate('rentfolio')}
                      className="inline-flex items-center gap-2 rounded-lg bg-[#147D78] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0F5C59]"
                    >
                      Try Free / Launch Rentfolio
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  )}
                  {selectedProduct.id === 'medledger' && (
                    <button
                      type="button"
                      onClick={() => navigate('medledger')}
                      className="inline-flex items-center gap-2 rounded-lg bg-[#0B4F4A] px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90"
                    >
                      Open MedLedger PH
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleToggleWishlist(selectedProduct.id)}
                    className="inline-flex items-center gap-2 rounded-lg border border-[#E4DAC7] dark:border-slate-700 px-4 py-2.5 text-sm font-medium"
                  >
                    {wishlist.includes(selectedProduct.id) ? <BookmarkCheck className="h-4 w-4 text-[#147D78]" /> : <Bookmark className="h-4 w-4" />}
                    {wishlist.includes(selectedProduct.id) ? 'Saved to Wishlist' : 'Save to Wishlist'}
                  </button>
                </div>
              </div>
            </div>

            {(selectedProduct.id === 'shiftcraft' || selectedProduct.id === 'rentfolio') && (
              <ProductReviewsSection
                productId={selectedProduct.id}
                productName={selectedProduct.name}
                user={user}
                onSignIn={handleSignIn}
              />
            )}
          </div>
          );
        })()}

        {/* SHIFTCRAFT APP */}
        {view === 'shiftcraft' && (
          <ShiftCraftApp user={user} onSignIn={handleSignIn} onBack={() => navigate('businessshelf')} />
        )}

        {/* RENTFOLIO APP */}
        {view === 'rentfolio' && (
          <RentfolioApp user={user} onSignIn={handleSignIn} onBack={() => navigate('businessshelf')} />
        )}

        {/* MEDLEDGER APP */}
        {view === 'medledger' && (
          <MedLedgerApp onBack={() => navigate('businessshelf')} />
        )}

        {/* PRICING */}
        {view === 'pricing' && (
          <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
            <h1 className="font-serif text-4xl font-semibold text-[#17243B] dark:text-white">Pricing &amp; Credits</h1>
            <p className="mt-2 max-w-2xl text-sm text-[#475467] dark:text-slate-300">
              Start with 3 complimentary eligible tool uses. Many calculators, converters, and generators are permanently free. Credits carry no monthly subscription and do not expire by default.
            </p>
            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
              {CREDIT_PACKAGES.map((pkg) => (
                <div key={pkg.id} className={`flex flex-col rounded-xl border p-5 ${pkg.recommended ? 'border-[#147D78]' : 'border-[#E5E7EB] dark:border-slate-800'} bg-white dark:bg-[#131C2D]`}>
                  <span className="text-sm font-semibold">{pkg.name}</span>
                  <p className="mt-2 font-mono text-2xl font-semibold tabular-nums">PHP {pkg.pricePhp}</p>
                  <p className="text-xs font-medium text-[#147D78] tabular-nums">{pkg.credits} credits</p>
                  <p className="mt-2 flex-1 text-xs text-[#667085]">{pkg.note}</p>
                  <button
                    type="button"
                    onClick={() => {
                      setPaywallPackageId(pkg.id);
                      setPaywallOpen(true);
                    }}
                    className="mt-5 rounded-lg bg-[#147D78] py-2 text-xs font-semibold text-white"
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
          />
        )}

        {/* ADMIN / AI COMMAND CENTER */}
        {view === 'admin' && (
          <AdminDashboard user={user} allTools={ALL_TOOLS} products={INITIAL_PRODUCTS} onSignIn={handleSignIn} />
        )}

        {/* POLICY VIEWER */}
        {view === 'policy' && POLICIES[activePolicyKey] && (
          <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
            <h1 className="font-serif text-3xl font-semibold text-[#17243B] dark:text-white">{POLICIES[activePolicyKey].title}</h1>
            <p className="mt-1 text-xs text-[#667085]">{POLICIES[activePolicyKey].updated}</p>
            <div className="mt-8 space-y-6">
              {POLICIES[activePolicyKey].sections.map((s) => (
                <section key={s.heading}>
                  <h2 className="text-base font-semibold text-[#17243B] dark:text-white">{s.heading}</h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#475467] dark:text-slate-300">{s.body}</p>
                </section>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* FOOTER */}
      <footer className="border-t border-[#E4DAC7] dark:border-slate-800 bg-[#FAF4E8] dark:bg-[#0E1522] py-12 no-print">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <BrandLogo />
              <p className="mt-3 text-xs leading-relaxed text-[#667085]">
                Useful tools. Thoughtful products. Everyday solutions.
              </p>
              <p className="mt-2 text-xs text-[#667085]">Philippines · PHP · Asia/Manila</p>
            </div>
            <div className="space-y-2 text-xs text-[#475467] dark:text-slate-300">
              <p className="font-semibold text-[#17243B] dark:text-white">Divisions</p>
              <button type="button" onClick={() => navigate('tools')} className="block hover:text-[#147D78]">ToolShelf (111 Tools)</button>
              <button type="button" onClick={() => navigate('store')} className="block hover:text-[#147D78]">Digital Store</button>
              <button type="button" onClick={() => navigate('studyshelf')} className="block hover:text-[#147D78]">StudyShelf</button>
              <button type="button" onClick={() => navigate('businessshelf')} className="block hover:text-[#147D78]">BusinessShelf</button>
            </div>
            <div className="space-y-2 text-xs text-[#475467] dark:text-slate-300">
              <p className="font-semibold text-[#17243B] dark:text-white">Policies</p>
              {Object.entries(POLICIES).map(([k, p]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => {
                    setActivePolicyKey(k);
                    navigate('policy');
                  }}
                  className="block hover:text-[#147D78]"
                >
                  {p.title}
                </button>
              ))}
            </div>
            <div className="space-y-2 text-xs text-[#475467] dark:text-slate-300">
              <p className="font-semibold text-[#17243B] dark:text-white">Account</p>
              <button type="button" onClick={() => navigate('myshelf')} className="block hover:text-[#147D78]">My Shelf</button>
              <button type="button" onClick={() => navigate('pricing')} className="block hover:text-[#147D78]">Pricing &amp; Credits</button>
              <button type="button" onClick={() => navigate('admin')} className="block hover:text-[#147D78]">AI Command Center</button>
            </div>
          </div>
          <div className="mt-10 border-t border-[#E5E7EB] dark:border-slate-800 pt-6 text-xs text-[#667085]">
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
