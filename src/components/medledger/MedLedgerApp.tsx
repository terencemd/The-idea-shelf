import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Building2,
  FileSpreadsheet,
  FileText,
  LayoutDashboard,
  Lock,
  Menu,
  MoreHorizontal,
  Plus,
  Receipt,
  Scale,
  Settings,
  ShieldCheck,
  Wallet,
  X,
} from 'lucide-react';
import { ADMIN_EMAIL, db, doc, getDoc, type User } from '../../lib/firebase';
import type { ProductEntitlement } from '../../lib/types';
import { SoftwareLicenseModal } from '../SoftwareLicenseModal';
import { AppCopilotDrawer } from '../AppCopilotDrawer';
import {
  AppState,
  BirFormType,
  CompensationSummary2316,
  DoctorProfile,
  ExpenseEntry,
  FilingRecord,
  IncomeEntry,
  NavSection,
  PfPaymentStatus,
  TaxRegime,
  TaxpayerType,
  Withholding2307,
} from './types/tax';
import {
  createEmptyState,
  createSampleState,
  loadAppState,
  saveAppState,
} from './lib/storage';
import { REGIME_SHORT_LABELS, computeAnnualSummary } from './lib/taxEngine';
import { getPfDiscrepancy } from './lib/pfHelpers';
import { getYearFromDate } from './lib/formatters';
import { OverviewView } from './components/OverviewView';
import { IncomeView } from './components/IncomeView';
import { PayersView } from './components/PayersView';
import { ExpensesView } from './components/ExpensesView';
import { Credits2307View } from './components/Credits2307View';
import { RegimeCompareView } from './components/RegimeCompareView';
import { BirReturnsView } from './components/BirReturnsView';
import { SettingsView } from './components/SettingsView';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';

const NAV_ITEMS: { id: NavSection; label: string; shortLabel: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', label: 'Overview', shortLabel: 'Home', icon: LayoutDashboard },
  { id: 'income', label: 'PF & Income Ledger', shortLabel: 'Ledger', icon: Wallet },
  { id: 'payers', label: 'Hospitals & HMOs', shortLabel: 'Payers', icon: Building2 },
  { id: 'expenses', label: 'Clinic Expenses', shortLabel: 'Expenses', icon: Receipt },
  { id: 'credits', label: 'Form 2307 Credits', shortLabel: '2307', icon: FileSpreadsheet },
  { id: 'compare', label: 'Regime Compare', shortLabel: 'Regime', icon: Scale },
  { id: 'returns', label: 'BIR Returns', shortLabel: 'BIR', icon: FileText },
  { id: 'settings', label: 'Settings & Backup', shortLabel: 'Settings', icon: Settings },
];

const SECTION_TITLES: Record<NavSection, string> = {
  overview: 'Overview',
  income: 'PF & Income Ledger',
  payers: 'Hospitals & HMOs',
  expenses: 'Clinic Expenses',
  credits: 'Form 2307 Credits',
  compare: 'Regime Compare',
  returns: 'BIR Returns',
  settings: 'Settings & Backup',
};

const TAX_YEARS = [2025, 2026, 2027];
export const MEDLEDGER_PRODUCT_ID = 'medledger' as const;
export const MEDLEDGER_PRICE_PHP = 1199;
const MAX_TRIAL_INCOME = 5;
const MAX_TRIAL_EXPENSES = 5;
const MAX_TRIAL_2307 = 3;

const isSampleIncomeId = (id: string) => /^inc_\d{1,2}$/.test(id);
const isSampleExpenseId = (id: string) => /^exp_\d{1,2}$/.test(id);
const isSampleCertId = (id: string) => /^c2307_\d{1,2}$/.test(id);

export function MedLedgerApp({
  user,
  onSignIn,
  onBack,
}: {
  user: User | null;
  onSignIn: () => void;
  onBack?: () => void;
}) {
  const [state, setState] = useState<AppState>(() => loadAppState());
  const [activeNav, setActiveNav] = useState<NavSection>('overview');
  const [taxYear, setTaxYear] = useState<number>(() => state.profile.defaultTaxYear || 2026);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [entitlement, setEntitlement] = useState<ProductEntitlement | null>(null);
  const [ownerPreviewTrial, setOwnerPreviewTrial] = useState(false);
  const [licenseModalOpen, setLicenseModalOpen] = useState(false);
  const [unlockReason, setUnlockReason] = useState<string | undefined>(undefined);
  const [incomeTrigger, setIncomeTrigger] = useState(0);
  const [ledgerPreset, setLedgerPreset] = useState<{
    hospital?: string;
    hmo?: string;
    status?: 'ALL' | 'Outstanding' | 'Flagged' | PfPaymentStatus;
  }>({});
  const [returnSelection, setReturnSelection] = useState<{
    form: BirFormType;
    period: 'Q1' | 'Q2' | 'Q3' | 'Q4' | 'ANNUAL';
  }>({ form: '1701Q', period: 'Q1' });

  useEffect(() => {
    saveAppState(state);
  }, [state]);

  useEffect(() => {
    if (!user) {
      setEntitlement(null);
      return;
    }
    let cancelled = false;
    getDoc(doc(db, 'productEntitlements', `${user.uid}_${MEDLEDGER_PRODUCT_ID}`))
      .then((snap) => {
        if (!cancelled) {
          setEntitlement(snap.exists() ? (snap.data() as ProductEntitlement) : null);
        }
      })
      .catch(() => {
        if (!cancelled) setEntitlement(null);
      });
    return () => {
      cancelled = true;
    };
  }, [user]);

  const isAdmin = Boolean(user && user.email?.toLowerCase() === ADMIN_EMAIL);
  const isLicensed = !ownerPreviewTrial && (isAdmin || Boolean(entitlement && entitlement.status === 'active'));

  const customIncomeCount = useMemo(
    () => (state.isSampleData ? state.income.filter((i) => !isSampleIncomeId(i.id)).length : state.income.length),
    [state.income, state.isSampleData]
  );
  const customExpenseCount = useMemo(
    () => (state.isSampleData ? state.expenses.filter((e) => !isSampleExpenseId(e.id)).length : state.expenses.length),
    [state.expenses, state.isSampleData]
  );
  const customCertCount = useMemo(
    () =>
      state.isSampleData
        ? state.certificates2307.filter((c) => !isSampleCertId(c.id)).length
        : state.certificates2307.length,
    [state.certificates2307, state.isSampleData]
  );

  const canAddIncome = isLicensed || customIncomeCount < MAX_TRIAL_INCOME;
  const canAddExpense = isLicensed || customExpenseCount < MAX_TRIAL_EXPENSES;
  const canAddCert = isLicensed || customCertCount < MAX_TRIAL_2307;

  function openUpgrade(reason?: string) {
    setUnlockReason(reason);
    setLicenseModalOpen(true);
  }

  const annualSummary = useMemo(() => computeAnnualSummary(state, taxYear), [state, taxYear]);

  const flaggedCount = useMemo(
    () =>
      state.income.filter(
        (i) => getYearFromDate(i.date) === taxYear && getPfDiscrepancy(i) > 0
      ).length,
    [state.income, taxYear]
  );

  function handleNavigate(
    section: NavSection,
    filter?: { hospital?: string; hmo?: string; status?: 'ALL' | 'Outstanding' | 'Flagged' | PfPaymentStatus }
  ) {
    if (section === 'income') {
      setLedgerPreset(filter || {});
    }
    setActiveNav(section);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleOpenReturn(form: BirFormType, period: 'Q1' | 'Q2' | 'Q3' | 'Q4' | 'ANNUAL') {
    setReturnSelection({ form, period });
    setActiveNav('returns');
    setMobileMenuOpen(false);
  }

  function handleQuickLogIncome() {
    if (!canAddIncome) {
      openUpgrade(
        'Free trial includes up to 5 custom PF entries. Unlock MedLedger once via QR Ph (PHP 1,199) for unlimited hospital & HMO records.'
      );
      return;
    }
    setLedgerPreset({});
    setActiveNav('income');
    setMobileMenuOpen(false);
    setIncomeTrigger((c) => c + 1);
  }

  function handleSaveIncome(entry: IncomeEntry) {
    const exists = state.income.some((i) => i.id === entry.id);
    if (!exists && !canAddIncome) {
      openUpgrade(
        'Free trial includes up to 5 custom PF entries. Unlock MedLedger once via QR Ph (PHP 1,199) for unlimited hospital & HMO records.'
      );
      return;
    }
    setState((prev) => {
      const stillExists = prev.income.some((i) => i.id === entry.id);
      return {
        ...prev,
        income: stillExists ? prev.income.map((i) => (i.id === entry.id ? entry : i)) : [entry, ...prev.income],
      };
    });
  }

  function handleDeleteIncome(id: string) {
    setState((prev) => ({ ...prev, income: prev.income.filter((i) => i.id !== id) }));
  }

  function handleSaveExpense(entry: ExpenseEntry) {
    const exists = state.expenses.some((e) => e.id === entry.id);
    if (!exists && !canAddExpense) {
      openUpgrade(
        'Free trial includes up to 5 custom clinic expenses. Unlock MedLedger once via QR Ph (PHP 1,199) for unlimited deductions tracking.'
      );
      return;
    }
    setState((prev) => {
      const stillExists = prev.expenses.some((e) => e.id === entry.id);
      return {
        ...prev,
        expenses: stillExists ? prev.expenses.map((e) => (e.id === entry.id ? entry : e)) : [entry, ...prev.expenses],
      };
    });
  }

  function handleDeleteExpense(id: string) {
    setState((prev) => ({ ...prev, expenses: prev.expenses.filter((e) => e.id !== id) }));
  }

  function handleSave2307(cert: Withholding2307) {
    const exists = state.certificates2307.some((c) => c.id === cert.id);
    if (!exists && !canAddCert) {
      openUpgrade(
        'Free trial includes up to 3 custom Form 2307 certificates. Unlock MedLedger once via QR Ph (PHP 1,199) for unlimited SAWT & 2307 tracking.'
      );
      return;
    }
    setState((prev) => {
      const stillExists = prev.certificates2307.some((c) => c.id === cert.id);
      return {
        ...prev,
        certificates2307: stillExists
          ? prev.certificates2307.map((c) => (c.id === cert.id ? cert : c))
          : [cert, ...prev.certificates2307],
      };
    });
  }

  function handleDelete2307(id: string) {
    setState((prev) => ({ ...prev, certificates2307: prev.certificates2307.filter((c) => c.id !== id) }));
  }

  function handleSaveFiling(record: FilingRecord) {
    setState((prev) => {
      const exists = prev.filings.some((f) => f.id === record.id);
      return {
        ...prev,
        filings: exists ? prev.filings.map((f) => (f.id === record.id ? record : f)) : [...prev.filings, record],
      };
    });
  }

  function handleUpdateProfile(profile: DoctorProfile) {
    setState((prev) => ({ ...prev, profile, isSampleData: false }));
    setReturnSelection((prev) => {
      if (profile.isVatRegistered && prev.form === '2551Q') return { form: '2550Q', period: prev.period };
      if (!profile.isVatRegistered && prev.form === '2550Q') return { form: '2551Q', period: prev.period };
      return prev;
    });
  }

  function handleApplyRegime(regime: TaxRegime, taxpayerType: TaxpayerType, isVatRegistered?: boolean) {
    setState((prev) => {
      const nextVat = isVatRegistered !== undefined ? isVatRegistered : prev.profile.isVatRegistered;
      const safeRegime: TaxRegime = nextVat && regime === '8_percent' ? 'graduated_itemized' : regime;
      return {
        ...prev,
        profile: {
          ...prev.profile,
          regime: safeRegime,
          taxpayerType,
          isVatRegistered: nextVat,
          vatPricingMode: prev.profile.vatPricingMode || 'inclusive',
        },
      };
    });
    if (isVatRegistered !== undefined) {
      setReturnSelection((prev) => {
        if (isVatRegistered && prev.form === '2551Q') return { form: '2550Q', period: prev.period };
        if (!isVatRegistered && prev.form === '2550Q') return { form: '2551Q', period: prev.period };
        return prev;
      });
    }
  }

  function handleSaveComp2316(entry: CompensationSummary2316) {
    setState((prev) => {
      const exists = prev.comp2316.some((c) => c.taxYear === entry.taxYear);
      return {
        ...prev,
        comp2316: exists
          ? prev.comp2316.map((c) => (c.taxYear === entry.taxYear ? entry : c))
          : [...prev.comp2316, entry],
      };
    });
  }

  function handleImportState(newState: AppState) {
    setState(newState);
    if (newState.profile.defaultTaxYear) {
      setTaxYear(newState.profile.defaultTaxYear);
    }
  }

  function handleLoadSample() {
    const sample = createSampleState();
    setState(sample);
    setTaxYear(sample.profile.defaultTaxYear);
  }

  function handleClearAll() {
    setState(createEmptyState(taxYear));
  }

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white">
      <div className="flex h-14 items-center justify-between px-5 border-b border-[#E5E7EB] shrink-0">
        <button
          type="button"
          onClick={() => handleNavigate('overview')}
          className="inline-flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ink rounded"
        >
          <svg className="h-6 w-6 shrink-0" viewBox="0 0 512 512" aria-hidden="true">
            <rect width="512" height="512" rx="108" fill="#0B4F4A" />
            <rect x="116" y="102" width="280" height="308" rx="34" fill="#FFFFFF" />
            <path d="M256 202v108M202 256h108" stroke="#0B4F4A" strokeWidth="34" strokeLinecap="round" />
          </svg>
          <span className="font-display text-base font-bold tracking-tight text-[#111827]">
            MedLedger PH
          </span>
        </button>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden rounded-md p-1.5 text-[#6B7280] hover:bg-[#FAF9F6] cursor-pointer"
          aria-label="Close navigation menu"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Main navigation">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="w-full mb-2 flex items-center gap-2 rounded-lg border border-[#E5E7EB] bg-[#FAF9F6] px-3 py-2 text-xs font-semibold text-[#111827] hover:bg-[#FAF9F6] cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-[#6B7280]" aria-hidden="true" />
            <span>Back to BusinessShelf</span>
          </button>
        )}
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeNav === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavigate(item.id)}
              className={`w-full flex items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ink ${
                active
                  ? 'bg-[#F4F4F5] font-semibold text-accent-ink'
                  : 'font-medium text-[#6B7280] hover:bg-[#FAF9F6] hover:text-[#111827]'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-accent-ink' : 'text-[#8C93A0]'}`} aria-hidden="true" />
                <span className="truncate">{item.label}</span>
              </span>
              {item.id === 'income' && flaggedCount > 0 && (
                <span className="rounded-[4px] bg-[#FEF0EE] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#B42318]">
                  {flaggedCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="border-t border-[#E5E7EB] px-5 py-4 shrink-0">
        <p className="text-xs font-semibold text-[#111827] truncate">
          {state.profile.fullName || 'Practice Not Configured'}
        </p>
        <p className="mt-0.5 text-xs text-[#6B7280] truncate">
          {REGIME_SHORT_LABELS[state.profile.regime]}
          {state.profile.isVatRegistered ? ' · VAT 12%' : ''} · RDO {state.profile.rdoCode || '—'}
        </p>
      </div>
    </div>
  );

  const mobileTabs: NavSection[] = ['overview', 'income', 'payers', 'credits'];

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#FAF9F6] text-[#111827] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:fixed lg:top-16 lg:bottom-0 lg:left-0 lg:z-30 lg:block lg:w-64 border-r border-[#E5E7EB] bg-white">
        {sidebarContent}
      </aside>

      {/* Mobile Slide-over Drawer (for "More" & Menu) */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#111827]/40"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-68 max-w-[84vw] h-full border-r border-[#E5E7EB] bg-white shadow-sm">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-64">
        <header className="sticky top-16 z-20 flex h-14 items-center justify-between gap-3 border-b border-[#E5E7EB] bg-white px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden rounded-lg p-2 text-[#6B7280] hover:bg-[#FAF9F6] cursor-pointer"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                className="lg:hidden rounded-lg p-1.5 text-[#6B7280] hover:bg-[#FAF9F6] cursor-pointer"
                aria-label="Back to BusinessShelf"
                title="Back to BusinessShelf"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
            )}
            <h1 className="text-base sm:text-lg font-bold text-[#111827] truncate">
              {SECTION_TITLES[activeNav]}
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isAdmin && (
              <button
                type="button"
                onClick={() => setOwnerPreviewTrial((v) => !v)}
                className="hidden md:inline-flex items-center rounded-lg border border-[#E5E7EB] bg-white px-2.5 py-1.5 text-[11px] font-medium text-[#6B7280] hover:bg-[#FAF9F6] cursor-pointer"
              >
                {ownerPreviewTrial ? 'Viewing as Free Trial' : 'Owner Full Access'}
              </button>
            )}
            {isLicensed ? (
              <span className="hidden sm:inline-flex items-center gap-1 rounded-lg bg-[#EAF7F0] px-2.5 py-1.5 text-[11px] font-semibold text-[#136F46]">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Licensed
              </span>
            ) : (
              <button
                type="button"
                onClick={() =>
                  openUpgrade(
                    'Unlock unlimited PF & expense entries, Form 2307 tracking, CSV/SAWT/XML Draft exports, JSON backups, and clean BIR printouts.'
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-line-hover bg-[#F4F4F5] px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-accent-ink hover:bg-[#E1EEEC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Unlock · PHP {MEDLEDGER_PRICE_PHP.toLocaleString()}</span>
                <span className="sm:hidden">PHP {MEDLEDGER_PRICE_PHP.toLocaleString()}</span>
              </button>
            )}
            <select
              value={taxYear}
              onChange={(e) => setTaxYear(Number(e.target.value))}
              aria-label="Select tax year"
              className="rounded-lg border border-[#E5E7EB] bg-white px-2.5 py-1.5 font-mono text-xs font-medium text-[#111827] focus:border-accent-ink focus:outline-none cursor-pointer"
            >
              {TAX_YEARS.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>

            <div className="hidden xl:block">
              <PWAInstallButton variant="compact" />
            </div>

            <button
              type="button"
              onClick={handleQuickLogIncome}
              className="inline-flex items-center gap-1.5 rounded-lg bg-accent-fill px-3 sm:px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#083D39] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Log PF</span>
            </button>
          </div>
        </header>

        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-24 lg:py-8">
          {!isLicensed && (
            <div className="no-print mb-5 flex flex-wrap items-center justify-between gap-3 rounded-md border border-line-hover bg-[#F4F4F5] px-4 py-3 text-xs text-[#111827]">
              <div>
                <span className="font-semibold text-accent-ink">Free Trial</span>
                <span className="mx-1.5 text-[#8C93A0]">·</span>
                <span>
                  Explore the full sample ledger, regime calculator, and log up to <strong>{MAX_TRIAL_INCOME} PF entries</strong>, <strong>{MAX_TRIAL_EXPENSES} expenses</strong> &amp; <strong>{MAX_TRIAL_2307} Form 2307s</strong> ({customIncomeCount}/{MAX_TRIAL_INCOME} PF used).
                </span>
              </div>
              <button
                type="button"
                onClick={() =>
                  openUpgrade(
                    'Pay once via QR Ph (no subscription) to unlock unlimited entries, CSV/SAWT/XML Draft downloads, JSON backups, and unwatermarked BIR worksheets.'
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-lg bg-accent-fill px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#083D39] whitespace-nowrap cursor-pointer"
              >
                <Lock className="h-3 w-3" aria-hidden="true" />
                Unlock Full App · PHP {MEDLEDGER_PRICE_PHP.toLocaleString()}
              </button>
            </div>
          )}
          {activeNav === 'overview' && (
            <OverviewView
              state={state}
              taxYear={taxYear}
              onNavigate={handleNavigate}
              onOpenReturn={handleOpenReturn}
            />
          )}

          {activeNav === 'income' && (
            <IncomeView
              income={state.income}
              profile={state.profile}
              taxYear={taxYear}
              onSave={handleSaveIncome}
              onDelete={handleDeleteIncome}
              triggerNewCounter={incomeTrigger}
              initialHospitalFilter={ledgerPreset.hospital}
              initialHmoFilter={ledgerPreset.hmo}
              initialStatusFilter={ledgerPreset.status}
              canCreateNew={canAddIncome}
              canExport={isLicensed}
              onRequireUpgrade={openUpgrade}
            />
          )}

          {activeNav === 'payers' && (
            <PayersView
              income={state.income}
              taxYear={taxYear}
              onDrillDown={(filter) => handleNavigate('income', filter)}
            />
          )}

          {activeNav === 'expenses' && (
            <ExpensesView
              expenses={state.expenses}
              grossBusinessYear={annualSummary.grossBusiness}
              isVatRegistered={state.profile.isVatRegistered}
              taxYear={taxYear}
              onSave={handleSaveExpense}
              onDelete={handleDeleteExpense}
              canCreateNew={canAddExpense}
              canExport={isLicensed}
              onRequireUpgrade={openUpgrade}
            />
          )}

          {activeNav === 'credits' && (
            <Credits2307View
              certificates={state.certificates2307}
              taxpayerTin={state.profile.tin}
              taxYear={taxYear}
              onSave={handleSave2307}
              onDelete={handleDelete2307}
              canCreateNew={canAddCert}
              canExport={isLicensed}
              onRequireUpgrade={openUpgrade}
            />
          )}

          {activeNav === 'compare' && (
            <RegimeCompareView
              state={state}
              taxYear={taxYear}
              onApplyRegime={handleApplyRegime}
            />
          )}

          {activeNav === 'returns' && (
            <BirReturnsView
              state={state}
              taxYear={taxYear}
              selectedForm={returnSelection.form}
              selectedPeriod={returnSelection.period}
              onSelectForm={(form, period) => setReturnSelection({ form, period })}
              onSaveFiling={handleSaveFiling}
              canExport={isLicensed}
              onRequireUpgrade={openUpgrade}
            />
          )}

          {activeNav === 'settings' && (
            <SettingsView
              state={state}
              taxYear={taxYear}
              onUpdateProfile={handleUpdateProfile}
              onSaveComp2316={handleSaveComp2316}
              onImportState={handleImportState}
              onLoadSample={handleLoadSample}
              onClearAll={handleClearAll}
              canExport={isLicensed}
              onRequireUpgrade={openUpgrade}
            />
          )}

          <footer className="no-print mt-12 pt-5 border-t border-[#E5E7EB] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#6B7280]">
            <p>
              MedLedger PH · Physician PF Reconciliation &amp; BIR Tax Workspace (TRAIN Law RA 10963 &amp; EOPT Act RA 11976).
            </p>
            <p>
              Offline-first PWA; verify final BIR filings with a licensed CPA.
            </p>
          </footer>
        </main>
      </div>

      {/* Mobile Bottom Tab Bar (iPhone / Android native-style navigation) */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden no-print fixed bottom-0 inset-x-0 z-30 border-t border-[#E5E7EB] bg-white safe-bottom"
      >
        <div className="grid grid-cols-5 h-16">
          {mobileTabs.map((id) => {
            const item = NAV_ITEMS.find((n) => n.id === id)!;
            const Icon = item.icon;
            const active = activeNav === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleNavigate(id)}
                className={`relative flex flex-col items-center justify-center gap-1 text-[10px] font-semibold cursor-pointer ${
                  active ? 'text-accent-ink' : 'text-[#6B7280]'
                }`}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
                <span>{item.shortLabel}</span>
                {id === 'income' && flaggedCount > 0 && (
                  <span className="absolute top-2 right-4 h-2 w-2 rounded-full bg-[#B42318]" />
                )}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className={`flex flex-col items-center justify-center gap-1 text-[10px] font-semibold cursor-pointer ${
              !mobileTabs.includes(activeNav) ? 'text-accent-ink' : 'text-[#6B7280]'
            }`}
          >
            <MoreHorizontal className="h-5 w-5" aria-hidden="true" />
            <span>More</span>
          </button>
        </div>
      </nav>

      <OfflineIndicator />

      <AppCopilotDrawer
        appId="medledger"
        title="MedLedger PH Tax Copilot"
        subtitle="8% vs Graduated · Form 2307 · BIR Deadlines"
        user={user}
        quickPrompts={[
          'Compare 8% vs Graduated + OSD vs Itemized',
          'Audit my Form 2307 credits',
          'Show my upcoming BIR deadlines',
          'Parse a hospital PF remittance note',
        ]}
        getWorkspaceState={() => ({
          activeYear: taxYear,
          profile: state.profile,
          income: state.income,
          expenses: state.expenses,
          credits2307: state.certificates2307,
        })}
        onApplyProposedChange={(change) => {
          if (change.kind === 'add_income_entry' && change.payload.entry && typeof change.payload.entry === 'object') {
            const raw = change.payload.entry as Record<string, unknown>;
            const nextEntry: IncomeEntry = {
              id: `inc_${Date.now().toString(36)}`,
              date: typeof raw.date === 'string' ? raw.date : new Date().toISOString().slice(0, 10),
              invoiceNumber: typeof raw.referenceNo === 'string' && raw.referenceNo ? raw.referenceNo : `PF-${Date.now().toString().slice(-5)}`,
              payorName: typeof raw.payerName === 'string' ? raw.payerName : 'Hospital / HMO Payer',
              category: raw.category === 'hmo_payout' ? 'hmo_payout' : 'hospital_pf',
              description: typeof raw.notes === 'string' ? raw.notes : 'Draft PF entry from Copilot',
              grossAmount: Number(raw.grossAmount || 0),
              taxWithheldAtSource: Number(raw.withholdingTax || 0),
            };
            setState((prev) => ({
              ...prev,
              income: [nextEntry, ...prev.income],
            }));
            setActiveNav('income');
          }
        }}
        onRequestUnlock={(reason) => {
          setUnlockReason(reason);
          setLicenseModalOpen(true);
        }}
      />

      <SoftwareLicenseModal
        open={licenseModalOpen}
        onClose={() => setLicenseModalOpen(false)}
        user={user}
        onSignIn={onSignIn}
        productId={MEDLEDGER_PRODUCT_ID}
        productTitle="MedLedger PH Full License"
        packageName="MedLedger Full License"
        pricePhp={MEDLEDGER_PRICE_PHP}
        reason={unlockReason}
        perks={[
          'Unlimited hospital & HMO professional fee logs',
          'Unlimited clinic expenses & Form 2307 withholding records',
          'One-click CSV, SAWT CSV & eBIRForms XML Draft exports',
          'JSON backup/restore & unwatermarked BIR return printouts',
        ]}
      />
    </div>
  );
}
