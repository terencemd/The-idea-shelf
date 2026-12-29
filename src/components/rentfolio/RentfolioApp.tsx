import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Building2,
  ChevronLeft,
  ChevronRight,
  Download,
  FileCode,
  FileSpreadsheet,
  Lock,
  Plus,
  Printer,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Upload,
  Wrench,
  Zap,
} from 'lucide-react';
import { ADMIN_EMAIL, db, doc, getDoc, type User } from '../../lib/firebase';
import type { ProductEntitlement } from '../../lib/types';
import { getProductImage } from '../../data/productImages';
import { AppCopilotDrawer } from '../AppCopilotDrawer';
import type {
  LedgerPeriodMode,
  MaintenancePriority,
  MaintenanceStatus,
  PaymentMethod,
  RentfolioState,
  RentfolioTab,
  UnitStatus,
  UnitType,
  UtilityKind,
} from './types';
import {
  createEmptyPortfolio,
  createSamplePortfolio,
  daysUntil,
  formatMonthLabel,
  formatPhp,
  getPeriodMonthKeys,
  loadRentfolioState,
  makeId,
  saveRentfolioState,
  shiftMonthKey,
  todayDateKey,
} from './storage';
import {
  downloadLicensedRentfolioHtmlFromServer,
  exportRentfolioCsv,
  exportRentfolioExcel,
  exportRentfolioJson,
} from './exports';
import { RENTFOLIO_PRICE_PHP, RentfolioLicenseModal } from './RentfolioLicenseModal';

const MAX_TRIAL_UNITS = 3;

interface RentfolioAppProps {
  user: User | null;
  onSignIn: () => void;
  onBack: () => void;
}

export function RentfolioApp({ user, onSignIn, onBack }: RentfolioAppProps) {
  const [state, setState] = useState<RentfolioState>(() => loadRentfolioState());
  const [tab, setTab] = useState<RentfolioTab>('ledger');
  const [entitlement, setEntitlement] = useState<ProductEntitlement | null>(null);
  const [ownerPreviewTrial, setOwnerPreviewTrial] = useState(false);
  const [licenseModalOpen, setLicenseModalOpen] = useState(false);
  const [unlockReason, setUnlockReason] = useState<string | undefined>(undefined);
  const [notice, setNotice] = useState<string | null>(null);
  const [busyHtml, setBusyHtml] = useState(false);

  // Quick Record Payment state
  const [payUnitId, setPayUnitId] = useState<string | null>(null);
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState<PaymentMethod>('GCash');
  const [payRef, setPayRef] = useState('');
  const [payDate, setPayDate] = useState(todayDateKey());
  const [payNote, setPayNote] = useState('');

  // Statement Print focus
  const [statementUnitId, setStatementUnitId] = useState<string>('');

  // Add Property / Unit form
  const [newPropName, setNewPropName] = useState('');
  const [newPropAddress, setNewPropAddress] = useState('');
  const [unitPropId, setUnitPropId] = useState('');
  const [unitCode, setUnitCode] = useState('');
  const [unitType, setUnitType] = useState<UnitType>('Studio');
  const [unitRent, setUnitRent] = useState('8500');
  const [unitDeposit, setUnitDeposit] = useState('17000');

  // Add Lease form
  const [leaseUnitId, setLeaseUnitId] = useState('');
  const [leaseTenant, setLeaseTenant] = useState('');
  const [leasePhone, setLeasePhone] = useState('');
  const [leaseEmail, setLeaseEmail] = useState('');
  const [leaseStart, setLeaseStart] = useState(todayDateKey());
  const [leaseEnd, setLeaseEnd] = useState('');
  const [leaseDueDay, setLeaseDueDay] = useState('5');
  const [leaseRent, setLeaseRent] = useState('');
  const [leaseNotes, setLeaseNotes] = useState('');

  // Add Submeter Reading form
  const [meterUnitId, setMeterUnitId] = useState('');
  const [meterUtility, setMeterUtility] = useState<UtilityKind>('electric');
  const [meterPrev, setMeterPrev] = useState('');
  const [meterCurr, setMeterCurr] = useState('');
  const [meterRate, setMeterRate] = useState('');

  // Add Maintenance form
  const [maintUnitId, setMaintUnitId] = useState('');
  const [maintTitle, setMaintTitle] = useState('');
  const [maintCat, setMaintCat] = useState<'Plumbing' | 'Electrical' | 'Appliance' | 'Painting' | 'Roofing' | 'Other'>('Plumbing');
  const [maintPrio, setMaintPrio] = useState<MaintenancePriority>('Medium');
  const [maintCost, setMaintCost] = useState('');
  const [maintNotes, setMaintNotes] = useState('');

  const rentfolioImg = getProductImage('rentfolio', 'Rentfolio');
  const isAdmin = Boolean(user && user.email?.toLowerCase() === ADMIN_EMAIL);
  const isLicensed = !ownerPreviewTrial && (isAdmin || Boolean(entitlement && entitlement.status === 'active'));

  useEffect(() => {
    if (!user) {
      setEntitlement(null);
      return;
    }
    let cancelled = false;
    getDoc(doc(db, 'productEntitlements', `${user.uid}_rentfolio`))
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

  useEffect(() => {
    if (!isLicensed && state.periodMode !== 'month') {
      setState((prev) => ({ ...prev, periodMode: 'month' }));
    }
  }, [isLicensed, state.periodMode]);

  useEffect(() => {
    saveRentfolioState(state);
  }, [state]);

  useEffect(() => {
    if (!unitPropId && state.properties[0]) setUnitPropId(state.properties[0].id);
    if (!leaseUnitId && state.units[0]) setLeaseUnitId(state.units[0].id);
    if (!meterUnitId && state.units[0]) setMeterUnitId(state.units[0].id);
    if (!statementUnitId && state.units[0]) setStatementUnitId(state.units[0].id);
  }, [state.properties, state.units, unitPropId, leaseUnitId, meterUnitId, statementUnitId]);

  const requestUnlock = (reason?: string) => {
    setUnlockReason(reason);
    setLicenseModalOpen(true);
  };

  const showNotice = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice((curr) => (curr === msg ? null : curr)), 4000);
  };

  const periodMonthKeys = useMemo(
    () => getPeriodMonthKeys(state.activeMonth, isLicensed ? state.periodMode : 'month'),
    [state.activeMonth, state.periodMode, isLicensed],
  );

  const propMap = useMemo(() => new Map(state.properties.map((p) => [p.id, p.name])), [state.properties]);
  const unitMap = useMemo(() => new Map(state.units.map((u) => [u.id, u])), [state.units]);

  // Ledger calculations across selected period
  const ledgerRows = useMemo(() => {
    return state.units.map((u) => {
      const lease = state.leases.find((l) => l.unitId === u.id);
      const baseMonthlyRent = lease ? lease.monthlyRentPhp : u.status === 'occupied' ? u.monthlyRentPhp : 0;
      const isActive = Boolean(lease || u.status === 'occupied');
      const rentDue = isActive ? baseMonthlyRent * periodMonthKeys.length : 0;
      const utilDue = state.meterReadings
        .filter((r) => r.unitId === u.id && periodMonthKeys.includes(r.monthKey))
        .reduce((s, r) => s + r.amountPhp, 0);
      const totalDue = rentDue + utilDue;
      const paid = state.payments
        .filter((p) => p.unitId === u.id && periodMonthKeys.includes(p.monthKey))
        .reduce((s, p) => s + p.amountPhp, 0);
      const balance = Math.max(0, totalDue - paid);
      const leaseDaysLeft = lease?.endDate ? daysUntil(lease.endDate) : null;
      const status = !isActive ? 'Vacant' : balance <= 0 && totalDue > 0 ? 'Paid' : paid > 0 ? 'Partial' : 'Unpaid';
      return { unit: u, lease, rentDue, utilDue, totalDue, paid, balance, status, leaseDaysLeft };
    });
  }, [state.units, state.leases, state.meterReadings, state.payments, periodMonthKeys]);

  const kpis = useMemo(() => {
    const expected = ledgerRows.reduce((s, r) => s + r.totalDue, 0);
    const collected = ledgerRows.reduce((s, r) => s + r.paid, 0);
    const balance = ledgerRows.reduce((s, r) => s + r.balance, 0);
    const openMaint = state.maintenance.filter((m) => m.status !== 'Done').length;
    return { expected, collected, balance, openMaint };
  }, [ledgerRows, state.maintenance]);

  const handleSetPeriodMode = (mode: LedgerPeriodMode) => {
    if (!isLicensed && mode !== 'month') {
      requestUnlock('Quarterly (3 Mos) and Annual (12 Mos) cashflow views require Rentfolio Full License.');
      return;
    }
    setState((prev) => ({ ...prev, periodMode: mode }));
  };

  const handleAddProperty = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPropName.trim()) return;
    const id = makeId('prop');
    setState((prev) => ({
      ...prev,
      properties: [...prev.properties, { id, name: newPropName.trim(), address: newPropAddress.trim() }],
    }));
    setUnitPropId(id);
    setNewPropName('');
    setNewPropAddress('');
    showNotice('Property added.');
  };

  const handleAddUnit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isLicensed && state.units.length >= MAX_TRIAL_UNITS) {
      requestUnlock(`Free web trial is limited to ${MAX_TRIAL_UNITS} rental units. Unlock Rentfolio Full Edition for unlimited properties & doors.`);
      return;
    }
    if (!unitCode.trim()) return;
    const propId = unitPropId || state.properties[0]?.id || '';
    setState((prev) => ({
      ...prev,
      units: [
        ...prev.units,
        {
          id: makeId('u'),
          propertyId: propId,
          unitCode: unitCode.trim(),
          type: unitType,
          monthlyRentPhp: Math.max(0, Number(unitRent) || 0),
          depositPhp: Math.max(0, Number(unitDeposit) || 0),
          status: 'vacant',
        },
      ],
    }));
    setUnitCode('');
    showNotice('Rental unit added.');
  };

  const handleDeleteUnit = (id: string) => {
    setState((prev) => ({
      ...prev,
      units: prev.units.filter((u) => u.id !== id),
      leases: prev.leases.filter((l) => l.unitId !== id),
    }));
    showNotice('Unit removed.');
  };

  const handleSetUnitStatus = (id: string, status: UnitStatus) => {
    setState((prev) => ({
      ...prev,
      units: prev.units.map((u) => (u.id === id ? { ...u, status } : u)),
    }));
  };

  const handleSaveLease = (e: React.FormEvent) => {
    e.preventDefault();
    if (!leaseUnitId || !leaseTenant.trim()) return;
    const targetUnit = unitMap.get(leaseUnitId);
    const rent = Number(leaseRent) || targetUnit?.monthlyRentPhp || 0;
    const nextLease = {
      id: makeId('l'),
      unitId: leaseUnitId,
      tenantName: leaseTenant.trim(),
      phone: leasePhone.trim(),
      email: leaseEmail.trim(),
      startDate: leaseStart,
      endDate: leaseEnd,
      dueDay: Math.min(31, Math.max(1, Number(leaseDueDay) || 5)),
      monthlyRentPhp: rent,
      securityDepositPhp: targetUnit?.depositPhp || rent * 2,
      advanceRentPhp: rent,
      notes: leaseNotes.trim(),
    };
    setState((prev) => ({
      ...prev,
      leases: [...prev.leases.filter((l) => l.unitId !== leaseUnitId), nextLease],
      units: prev.units.map((u) => (u.id === leaseUnitId ? { ...u, status: 'occupied' } : u)),
    }));
    setLeaseTenant('');
    setLeasePhone('');
    setLeaseEmail('');
    setLeaseEnd('');
    setLeaseNotes('');
    showNotice('Tenant lease saved and unit marked occupied.');
  };

  const handleEndLease = (unitId: string) => {
    setState((prev) => ({
      ...prev,
      leases: prev.leases.filter((l) => l.unitId !== unitId),
      units: prev.units.map((u) => (u.id === unitId ? { ...u, status: 'vacant' } : u)),
    }));
    showNotice('Lease ended and unit marked vacant.');
  };

  const handleAddReading = (e: React.FormEvent) => {
    e.preventDefault();
    if (!meterUnitId) return;
    const prevVal = Number(meterPrev) || 0;
    const currVal = Number(meterCurr) || 0;
    if (currVal < prevVal) {
      showNotice('Current reading must be greater than or equal to previous reading.');
      return;
    }
    const defaultRate = meterUtility === 'electric' ? state.defaultElectricRate : state.defaultWaterRate;
    const rate = Number(meterRate) || defaultRate;
    const amountPhp = Math.round((currVal - prevVal) * rate * 100) / 100;
    setState((prev) => ({
      ...prev,
      meterReadings: [
        {
          id: makeId('mr'),
          unitId: meterUnitId,
          monthKey: state.activeMonth,
          utility: meterUtility,
          prevReading: prevVal,
          currReading: currVal,
          ratePerUnit: rate,
          amountPhp,
          readingDate: todayDateKey(),
        },
        ...prev.meterReadings,
      ],
    }));
    setMeterPrev(String(currVal));
    setMeterCurr('');
    showNotice(`${meterUtility === 'electric' ? 'Electric' : 'Water'} charge of ${formatPhp(amountPhp)} applied to ${formatMonthLabel(state.activeMonth)} ledger.`);
  };

  const handleRecordPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!payUnitId) return;
    const amt = Number(payAmount) || 0;
    if (amt <= 0) return;
    setState((prev) => ({
      ...prev,
      payments: [
        {
          id: makeId('pay'),
          unitId: payUnitId,
          monthKey: state.activeMonth,
          datePaid: payDate,
          amountPhp: amt,
          method: payMethod,
          reference: payRef.trim(),
          note: payNote.trim(),
        },
        ...prev.payments,
      ],
    }));
    setPayUnitId(null);
    setPayAmount('');
    setPayRef('');
    setPayNote('');
    showNotice(`Payment of ${formatPhp(amt)} recorded.`);
  };

  const handleAddMaintenance = (e: React.FormEvent) => {
    e.preventDefault();
    if (!maintTitle.trim()) return;
    setState((prev) => ({
      ...prev,
      maintenance: [
        {
          id: makeId('mt'),
          unitId: maintUnitId || state.units[0]?.id || '',
          title: maintTitle.trim(),
          category: maintCat,
          priority: maintPrio,
          status: 'Open',
          costPhp: Math.max(0, Number(maintCost) || 0),
          loggedDate: todayDateKey(),
          notes: maintNotes.trim(),
        },
        ...prev.maintenance,
      ],
    }));
    setMaintTitle('');
    setMaintCost('');
    setMaintNotes('');
    showNotice('Maintenance note logged.');
  };

  const handleUpdateMaintStatus = (id: string, status: MaintenanceStatus) => {
    setState((prev) => ({
      ...prev,
      maintenance: prev.maintenance.map((m) => (m.id === id ? { ...m, status } : m)),
    }));
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!isLicensed) {
      requestUnlock('JSON backup restore requires Rentfolio Full License.');
      return;
    }
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as RentfolioState;
        if (!Array.isArray(parsed.units)) throw new Error('Invalid file');
        setState(parsed);
        showNotice('Portfolio backup restored.');
      } catch {
        showNotice('Could not read that Rentfolio JSON backup file.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleDownloadLicensedHtml = async () => {
    if (!isLicensed) {
      requestUnlock('Offline watermarked HTML download is reserved strictly for verified Rentfolio Full License buyers.');
      return;
    }
    if (!user) {
      onSignIn();
      return;
    }
    setBusyHtml(true);
    const result = await downloadLicensedRentfolioHtmlFromServer(user, state);
    setBusyHtml(false);
    if (!result.ok) {
      showNotice(result.error || 'Unable to generate licensed download.');
    } else {
      showNotice('Watermarked licensed HTML downloaded.');
    }
  };

  const activeStatementRow = ledgerRows.find((r) => r.unit.id === statementUnitId) || ledgerRows[0] || null;
  const statementReadings = activeStatementRow
    ? state.meterReadings.filter((r) => r.unitId === activeStatementRow.unit.id && r.monthKey === state.activeMonth)
    : [];
  const statementPayments = activeStatementRow
    ? state.payments.filter((p) => p.unitId === activeStatementRow.unit.id && p.monthKey === state.activeMonth)
    : [];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {/* Watermark strictly visible on printed trial pages */}
      {!isLicensed && (
        <div className="hidden print:block mb-4 border-b-2 border-[#8B5E1A] pb-2 text-center text-xs font-bold uppercase tracking-widest text-[#8B5E1A]">
          Trial Version — Rentfolio by The Idea Shelf (Upgrade at The Idea Shelf for clean statements)
        </div>
      )}

      {/* Top Workspace Header */}
      <div className="no-print flex flex-wrap items-start justify-between gap-4 border-b border-[#E5E7EB] dark:border-gray-800 pb-6">
        <div className="flex items-start gap-4 min-w-0">
          <div className="hidden h-[68px] w-[68px] shrink-0 items-center justify-center rounded-md bg-[#F4F4F5] p-1.5 sm:flex dark:bg-[#1F1F23]">
            <img src={rentfolioImg.src} alt={rentfolioImg.alt} className="h-full w-full object-contain" />
          </div>
          <div className="min-w-0">
            <button type="button" onClick={onBack} className="inline-flex items-center gap-1 text-xs text-[#6B7280] hover:text-[#111827] dark:hover:text-white">
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to BusinessShelf
            </button>
            <div className="mt-1 flex flex-wrap items-center gap-2.5">
              <h1 className="font-serif text-3xl font-semibold text-[#111827] dark:text-white">Rentfolio</h1>
              {isLicensed ? (
                <span className="inline-flex items-center gap-1 rounded-md border border-line-hover bg-[#F4F4F5] dark:bg-[#27272A] px-2 py-0.5 text-[11px] font-semibold text-accent-ink dark:text-[#E4E4E7]">
                  <ShieldCheck className="h-3 w-3" />
                  {ownerPreviewTrial ? 'Trial Preview' : isAdmin ? 'Owner Full Access' : 'Licensed Full Edition'}
                </span>
              ) : (
                <span className="rounded-md border border-[#E9A84A]/60 bg-[#FDF0D5] dark:bg-[#E9A84A]/15 px-2 py-0.5 text-[11px] font-semibold text-[#8B5E1A] dark:text-[#F4C97D]">
                  Free Web Trial ({state.units.length}/{MAX_TRIAL_UNITS} units)
                </span>
              )}
            </div>
            <p className="mt-1 text-xs text-[#6B7280] dark:text-gray-400">
              Local-first rental ledger, tenant leases, submeter utilities, and maintenance notes.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isAdmin && (
            <button
              type="button"
              onClick={() => setOwnerPreviewTrial((p) => !p)}
              className="rounded-lg border border-[#E5E7EB] dark:border-gray-700 bg-white dark:bg-[#18181B] px-3 py-2 text-xs font-medium text-[#6B7280] dark:text-gray-300"
            >
              {ownerPreviewTrial ? 'Exit Trial Preview' : 'Preview Trial Limits'}
            </button>
          )}
          {!isLicensed && (
            <button
              type="button"
              onClick={() => requestUnlock()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-accent-fill px-4 py-2 text-xs font-semibold text-white hover:bg-accent-fill-hover"
            >
              <Lock className="h-3.5 w-3.5" />
              Unlock Full (PHP {RENTFOLIO_PRICE_PHP.toLocaleString()})
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setState(createSamplePortfolio());
              showNotice('Loaded sample 3-unit apartment portfolio.');
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E7EB] dark:border-gray-700 bg-[#FAF9F6] dark:bg-[#18181B] px-3 py-2 text-xs font-medium hover:border-line-hover"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Sample
          </button>
        </div>
      </div>

      {!isLicensed && (
        <div className="no-print mt-4 flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#E9A84A]/50 bg-[#FDF0D5]/75 dark:bg-[#E9A84A]/10 px-4 py-3 text-xs text-[#6B4A16] dark:text-[#F4C97D]">
          <span>
            <strong>Free Trial Mode:</strong> Up to {MAX_TRIAL_UNITS} rental units, 1-month view, and watermarked printouts. Excel, CSV, JSON backups, quarterly/annual views, and licensed offline HTML downloads unlock with a one-time PHP {RENTFOLIO_PRICE_PHP.toLocaleString()} QR Ph payment.
          </span>
          <button type="button" onClick={() => requestUnlock()} className="font-semibold underline whitespace-nowrap">
            Upgrade via QR Ph →
          </button>
        </div>
      )}

      {notice && (
        <div className="no-print mt-4 rounded-md border border-line-hover bg-[#F4F4F5]/70 dark:bg-[#27272A] px-4 py-2.5 text-xs font-medium text-accent-ink dark:text-[#E4E4E7]">
          {notice}
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="no-print mt-5 flex flex-wrap gap-2 border-b border-[#E5E7EB] dark:border-gray-800 pb-3">
        {(
          [
            ['ledger', 'Rent Ledger'],
            ['units', `Properties & Units (${state.units.length})`],
            ['leases', `Tenants & Leases (${state.leases.length})`],
            ['submeters', 'Submeter Utilities'],
            ['maintenance', `Maintenance (${kpis.openMaint} open)`],
            ['exports', 'Statements & Export'],
          ] as Array<[RentfolioTab, string]>
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap ${
              tab === id
                ? 'bg-[#111827] text-white dark:bg-accent-fill'
                : 'border border-[#E5E7EB] dark:border-gray-700 bg-[#FAF9F6] dark:bg-[#18181B] text-[#6B7280] dark:text-gray-300 hover:border-line-hover'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* TAB 1: RENT LEDGER */}
      {tab === 'ledger' && (
        <div className="mt-6 space-y-6">
          <div className="no-print flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setState((p) => ({ ...p, activeMonth: shiftMonthKey(p.activeMonth, -1) }))}
                className="rounded-lg border border-[#E5E7EB] dark:border-gray-700 bg-white dark:bg-[#18181B] p-1.5"
                aria-label="Previous month"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="min-w-[145px] text-center font-serif text-lg font-semibold text-[#111827] dark:text-white">
                {formatMonthLabel(state.activeMonth)}
              </span>
              <button
                type="button"
                onClick={() => setState((p) => ({ ...p, activeMonth: shiftMonthKey(p.activeMonth, 1) }))}
                className="rounded-lg border border-[#E5E7EB] dark:border-gray-700 bg-white dark:bg-[#18181B] p-1.5"
                aria-label="Next month"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <div className="flex items-center gap-2">
              {(
                [
                  ['month', '1 Month'],
                  ['quarter', '3 Mos'],
                  ['year', '12 Mos'],
                ] as Array<[LedgerPeriodMode, string]>
              ).map(([mode, label]) => {
                const locked = !isLicensed && mode !== 'month';
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => handleSetPeriodMode(mode)}
                    className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                      state.periodMode === mode
                        ? 'bg-accent-fill text-white'
                        : 'border border-[#E5E7EB] dark:border-gray-700 bg-white dark:bg-[#18181B] text-[#6B7280] dark:text-gray-300'
                    }`}
                  >
                    {locked && <Lock className="h-3 w-3 text-[#9A6820] dark:text-[#E9A84A]" />}
                    {label}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E7EB] dark:border-gray-700 bg-white dark:bg-[#18181B] px-3 py-1.5 text-xs font-semibold"
              >
                <Printer className="h-3.5 w-3.5" />
                Print
              </button>
            </div>
          </div>

          {/* KPI Strip */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-md border border-[#E5E7EB] dark:border-gray-800 bg-[#FAF9F6] dark:bg-[#18181B] p-4">
              <p className="text-xs text-[#6B7280]">Expected ({periodMonthKeys.length} mo)</p>
              <p className="mt-1 font-mono text-xl font-semibold text-[#111827] dark:text-white tabular-nums">{formatPhp(kpis.expected)}</p>
            </div>
            <div className="rounded-md border border-[#E5E7EB] dark:border-gray-800 bg-[#FAF9F6] dark:bg-[#18181B] p-4">
              <p className="text-xs text-[#6B7280]">Collected</p>
              <p className="mt-1 font-mono text-xl font-semibold text-accent-ink tabular-nums">{formatPhp(kpis.collected)}</p>
            </div>
            <div className="rounded-md border border-[#E5E7EB] dark:border-gray-800 bg-[#FAF9F6] dark:bg-[#18181B] p-4">
              <p className="text-xs text-[#6B7280]">Unpaid Balance</p>
              <p className="mt-1 font-mono text-xl font-semibold text-rose-700 dark:text-rose-400 tabular-nums">{formatPhp(kpis.balance)}</p>
            </div>
            <div className="rounded-md border border-[#E5E7EB] dark:border-gray-800 bg-[#FAF9F6] dark:bg-[#18181B] p-4">
              <p className="text-xs text-[#6B7280]">Open Maintenance</p>
              <p className="mt-1 font-mono text-xl font-semibold text-[#9A6820] dark:text-[#E9A84A] tabular-nums">{kpis.openMaint}</p>
            </div>
          </div>

          {/* Ledger Table */}
          <div className="overflow-x-auto rounded-lg border border-[#E5E7EB] dark:border-gray-800 bg-white dark:bg-[#18181B]">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E5E7EB] bg-[#111827] text-white">
                <tr>
                  <th className="px-4 py-3">Unit</th>
                  <th className="px-4 py-3">Tenant / Lease</th>
                  <th className="px-4 py-3 text-right">Rent</th>
                  <th className="px-4 py-3 text-right">Utilities</th>
                  <th className="px-4 py-3 text-right">Total Due</th>
                  <th className="px-4 py-3 text-right">Paid</th>
                  <th className="px-4 py-3 text-right">Balance</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="no-print px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB] dark:divide-gray-800">
                {ledgerRows.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-4 py-8 text-center text-[#6B7280]">
                      No rental units yet. Go to <strong>Properties &amp; Units</strong> or click <strong>Sample</strong> to start.
                    </td>
                  </tr>
                ) : (
                  ledgerRows.map((r) => (
                    <tr key={r.unit.id} className="hover:bg-[#F4F4F5]/60 dark:hover:bg-gray-800/40">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-[#111827] dark:text-white">{r.unit.unitCode}</p>
                        <p className="text-[11px] text-[#6B7280]">{propMap.get(r.unit.propertyId) || r.unit.type}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-[#111827] dark:text-white">{r.lease?.tenantName || 'Vacant'}</p>
                        {r.lease?.endDate && (
                          <p className={`text-[11px] ${r.leaseDaysLeft !== null && r.leaseDaysLeft <= 30 ? 'font-semibold text-rose-600' : 'text-[#6B7280]'}`}>
                            Ends {r.lease.endDate}
                            {r.leaseDaysLeft !== null && r.leaseDaysLeft <= 30 ? ` (${r.leaseDaysLeft < 0 ? 'Expired' : `${r.leaseDaysLeft}d left`})` : ''}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">{formatPhp(r.rentDue)}</td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">{formatPhp(r.utilDue)}</td>
                      <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums">{formatPhp(r.totalDue)}</td>
                      <td className="px-4 py-3 text-right font-mono text-accent-ink tabular-nums">{formatPhp(r.paid)}</td>
                      <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums">{formatPhp(r.balance)}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded px-2 py-0.5 text-[11px] font-semibold ${
                            r.status === 'Paid'
                              ? 'bg-[#F4F4F5] text-accent-ink'
                              : r.status === 'Partial'
                                ? 'bg-[#FDF0D5] text-[#8B5E1A]'
                                : r.status === 'Unpaid'
                                  ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/40 dark:text-rose-300'
                                  : 'bg-[#F2ECE0] text-[#6B7280]'
                          }`}
                        >
                          {r.status}
                        </span>
                      </td>
                      <td className="no-print px-4 py-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => {
                            setPayUnitId(r.unit.id);
                            setPayAmount(r.balance > 0 ? String(r.balance) : '');
                          }}
                          className="mr-2 rounded bg-accent-fill px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-accent-fill-hover"
                        >
                          Record Pay
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setStatementUnitId(r.unit.id);
                            setTab('exports');
                          }}
                          className="rounded border border-[#E5E7EB] dark:border-gray-700 px-2 py-1 text-[11px] font-medium"
                        >
                          Statement
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: PROPERTIES & UNITS */}
      {tab === 'units' && (
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-5">
            <form onSubmit={handleAddProperty} className="space-y-3 rounded-lg border border-[#E5E7EB] dark:border-gray-800 bg-[#FAF9F6] dark:bg-[#18181B] p-5">
              <h2 className="flex items-center gap-2 font-serif text-lg font-semibold text-[#111827] dark:text-white">
                <Building2 className="h-4 w-4 text-accent-ink" />
                Add Property
              </h2>
              <input value={newPropName} onChange={(e) => setNewPropName(e.target.value)} placeholder="Property / Building name" className="w-full rounded-lg border border-[#E5E7EB] dark:border-gray-700 bg-white dark:bg-[#09090B] px-3 py-2 text-sm" />
              <input value={newPropAddress} onChange={(e) => setNewPropAddress(e.target.value)} placeholder="Address (optional)" className="w-full rounded-lg border border-[#E5E7EB] dark:border-gray-700 bg-white dark:bg-[#09090B] px-3 py-2 text-sm" />
              <button type="submit" className="rounded-lg bg-[#111827] dark:bg-accent-fill px-4 py-2 text-xs font-semibold text-white">Add Property</button>
            </form>

            <form onSubmit={handleAddUnit} className="space-y-3 rounded-lg border border-[#E5E7EB] dark:border-gray-800 bg-[#FAF9F6] dark:bg-[#18181B] p-5">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 font-serif text-lg font-semibold text-[#111827] dark:text-white">
                  <Plus className="h-4 w-4 text-accent-ink" />
                  Add Rental Unit
                </h2>
                {!isLicensed && (
                  <span className="text-[11px] font-medium text-[#8B5E1A]">{state.units.length}/{MAX_TRIAL_UNITS} trial limit</span>
                )}
              </div>
              <select value={unitPropId} onChange={(e) => setUnitPropId(e.target.value)} className="w-full rounded-lg border border-[#E5E7EB] dark:border-gray-700 bg-white dark:bg-[#09090B] px-3 py-2 text-sm">
                {state.properties.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <input value={unitCode} onChange={(e) => setUnitCode(e.target.value)} placeholder="Door / Unit # *" className="rounded-lg border border-[#E5E7EB] dark:border-gray-700 bg-white dark:bg-[#09090B] px-3 py-2 text-sm" />
                <select value={unitType} onChange={(e) => setUnitType(e.target.value as UnitType)} className="rounded-lg border border-[#E5E7EB] dark:border-gray-700 bg-white dark:bg-[#09090B] px-3 py-2 text-sm">
                  {(['Studio', '1BR', '2BR', 'Bedspace', 'Commercial', 'Other'] as UnitType[]).map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input type="number" value={unitRent} onChange={(e) => setUnitRent(e.target.value)} placeholder="Monthly Rent (PHP)" className="rounded-lg border border-[#E5E7EB] dark:border-gray-700 bg-white dark:bg-[#09090B] px-3 py-2 text-sm" />
                <input type="number" value={unitDeposit} onChange={(e) => setUnitDeposit(e.target.value)} placeholder="Deposit (PHP)" className="rounded-lg border border-[#E5E7EB] dark:border-gray-700 bg-white dark:bg-[#09090B] px-3 py-2 text-sm" />
              </div>
              <button type="submit" className="w-full rounded-lg bg-accent-fill px-4 py-2 text-xs font-semibold text-white hover:bg-accent-fill-hover">
                {!isLicensed && state.units.length >= MAX_TRIAL_UNITS ? 'Unlock Unlimited Units (QR Ph)' : 'Add Unit'}
              </button>
            </form>
          </div>

          <div className="space-y-3 lg:col-span-7">
            <h2 className="font-serif text-lg font-semibold text-[#111827] dark:text-white">Active Units</h2>
            <div className="divide-y divide-[#E5E7EB] dark:divide-gray-800 rounded-lg border border-[#E5E7EB] dark:border-gray-800 bg-white dark:bg-[#18181B]">
              {state.units.length === 0 ? (
                <p className="p-5 text-sm text-[#6B7280]">No units added yet.</p>
              ) : (
                state.units.map((u) => (
                  <div key={u.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 text-xs">
                    <div>
                      <p className="text-sm font-semibold text-[#111827] dark:text-white">{u.unitCode} · <span className="font-normal text-[#6B7280]">{u.type}</span></p>
                      <p className="text-[#6B7280]">{propMap.get(u.propertyId) || ''} · Rent: <span className="font-mono">{formatPhp(u.monthlyRentPhp)}</span></p>
                    </div>
                    <div className="flex items-center gap-2">
                      <select
                        value={u.status}
                        onChange={(e) => handleSetUnitStatus(u.id, e.target.value as UnitStatus)}
                        className="rounded border border-[#E5E7EB] dark:border-gray-700 bg-transparent px-2 py-1 text-xs"
                      >
                        <option value="occupied">Occupied</option>
                        <option value="vacant">Vacant</option>
                        <option value="maintenance">Maintenance</option>
                      </select>
                      <button type="button" onClick={() => handleDeleteUnit(u.id)} className="rounded p-1.5 text-[#6B7280] hover:text-rose-600" aria-label={`Delete ${u.unitCode}`}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: TENANTS & LEASES */}
      {tab === 'leases' && (
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          <form onSubmit={handleSaveLease} className="space-y-3 rounded-lg border border-[#E5E7EB] dark:border-gray-800 bg-[#FAF9F6] dark:bg-[#18181B] p-5 lg:col-span-5">
            <h2 className="font-serif text-lg font-semibold text-[#111827] dark:text-white">Assign Tenant Lease</h2>
            <select value={leaseUnitId} onChange={(e) => setLeaseUnitId(e.target.value)} className="w-full rounded-lg border border-[#E5E7EB] dark:border-gray-700 bg-white dark:bg-[#09090B] px-3 py-2 text-sm">
              {state.units.map((u) => (
                <option key={u.id} value={u.id}>{u.unitCode} ({formatPhp(u.monthlyRentPhp)})</option>
              ))}
            </select>
            <input required value={leaseTenant} onChange={(e) => setLeaseTenant(e.target.value)} placeholder="Tenant full name *" className="w-full rounded-lg border border-[#E5E7EB] dark:border-gray-700 bg-white dark:bg-[#09090B] px-3 py-2 text-sm" />
            <div className="grid grid-cols-2 gap-2">
              <input value={leasePhone} onChange={(e) => setLeasePhone(e.target.value)} placeholder="Phone #" className="rounded-lg border border-[#E5E7EB] dark:border-gray-700 bg-white dark:bg-[#09090B] px-3 py-2 text-sm" />
              <input value={leaseEmail} onChange={(e) => setLeaseEmail(e.target.value)} placeholder="Email (optional)" className="rounded-lg border border-[#E5E7EB] dark:border-gray-700 bg-white dark:bg-[#09090B] px-3 py-2 text-sm" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <label className="text-[11px] text-[#6B7280]">
                Start Date
                <input type="date" value={leaseStart} onChange={(e) => setLeaseStart(e.target.value)} className="mt-1 w-full rounded-lg border border-[#E5E7EB] dark:border-gray-700 bg-white dark:bg-[#09090B] px-2.5 py-1.5 text-xs" />
              </label>
              <label className="text-[11px] text-[#6B7280]">
                End Date
                <input type="date" value={leaseEnd} onChange={(e) => setLeaseEnd(e.target.value)} className="mt-1 w-full rounded-lg border border-[#E5E7EB] dark:border-gray-700 bg-white dark:bg-[#09090B] px-2.5 py-1.5 text-xs" />
              </label>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input type="number" value={leaseRent} onChange={(e) => setLeaseRent(e.target.value)} placeholder="Rent override (PHP)" className="rounded-lg border border-[#E5E7EB] dark:border-gray-700 bg-white dark:bg-[#09090B] px-3 py-2 text-sm" />
              <input type="number" min={1} max={31} value={leaseDueDay} onChange={(e) => setLeaseDueDay(e.target.value)} placeholder="Due day (1-31)" className="rounded-lg border border-[#E5E7EB] dark:border-gray-700 bg-white dark:bg-[#09090B] px-3 py-2 text-sm" />
            </div>
            <textarea rows={2} value={leaseNotes} onChange={(e) => setLeaseNotes(e.target.value)} placeholder="House rules, parking, or lease notes" className="w-full rounded-lg border border-[#E5E7EB] dark:border-gray-700 bg-white dark:bg-[#09090B] p-2.5 text-sm" />
            <button type="submit" className="w-full rounded-lg bg-accent-fill px-4 py-2 text-xs font-semibold text-white">Save Lease Agreement</button>
          </form>

          <div className="space-y-3 lg:col-span-7">
            <h2 className="font-serif text-lg font-semibold text-[#111827] dark:text-white">Active Leases</h2>
            <div className="divide-y divide-[#E5E7EB] dark:divide-gray-800 rounded-lg border border-[#E5E7EB] dark:border-gray-800 bg-white dark:bg-[#18181B]">
              {state.leases.length === 0 ? (
                <p className="p-5 text-sm text-[#6B7280]">No active leases recorded.</p>
              ) : (
                state.leases.map((l) => {
                  const u = unitMap.get(l.unitId);
                  const dLeft = l.endDate ? daysUntil(l.endDate) : null;
                  return (
                    <div key={l.id} className="p-4 text-xs">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold text-[#111827] dark:text-white">{l.tenantName} <span className="font-normal text-[#6B7280]">— {u?.unitCode || 'Unit'}</span></p>
                          <p className="mt-0.5 text-[#6B7280]">{l.phone || 'No phone'} {l.email ? `· ${l.email}` : ''}</p>
                        </div>
                        <button type="button" onClick={() => handleEndLease(l.unitId)} className="rounded border border-[#E5E7EB] dark:border-gray-700 px-2.5 py-1 text-[11px] font-medium hover:text-rose-600">
                          End Lease
                        </button>
                      </div>
                      <p className="mt-2 font-mono text-[11px] text-[#6B7280] dark:text-gray-300">
                        {formatPhp(l.monthlyRentPhp)}/mo · Due day {l.dueDay} · {l.startDate} to {l.endDate || 'Open-ended'}
                        {dLeft !== null && dLeft <= 30 && <span className="ml-2 font-sans font-semibold text-rose-600">({dLeft < 0 ? 'Expired' : `${dLeft}d remaining`})</span>}
                      </p>
                      {l.notes && <p className="mt-1 text-[#6B7280]">{l.notes}</p>}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: SUBMETER UTILITIES */}
      {tab === 'submeters' && (
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          <form onSubmit={handleAddReading} className="space-y-3 rounded-lg border border-[#E5E7EB] dark:border-gray-800 bg-[#FAF9F6] dark:bg-[#18181B] p-5 lg:col-span-5">
            <h2 className="flex items-center gap-2 font-serif text-lg font-semibold text-[#111827] dark:text-white">
              <Zap className="h-4 w-4 text-accent-ink" />
              Log Submeter Reading ({formatMonthLabel(state.activeMonth)})
            </h2>
            <select value={meterUnitId} onChange={(e) => setMeterUnitId(e.target.value)} className="w-full rounded-lg border border-[#E5E7EB] dark:border-gray-700 bg-white dark:bg-[#09090B] px-3 py-2 text-sm">
              {state.units.map((u) => (
                <option key={u.id} value={u.id}>{u.unitCode}</option>
              ))}
            </select>
            <div className="flex gap-2">
              {(['electric', 'water'] as UtilityKind[]).map((kind) => (
                <button
                  key={kind}
                  type="button"
                  onClick={() => setMeterUtility(kind)}
                  className={`flex-1 rounded-lg py-2 text-xs font-semibold capitalize ${
                    meterUtility === kind ? 'bg-[#111827] text-white dark:bg-accent-fill' : 'border border-[#E5E7EB] dark:border-gray-700 bg-white dark:bg-[#09090B]'
                  }`}
                >
                  {kind === 'electric' ? 'Electric (kWh)' : 'Water (m³)'}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input required type="number" step="0.01" value={meterPrev} onChange={(e) => setMeterPrev(e.target.value)} placeholder="Previous reading" className="rounded-lg border border-[#E5E7EB] dark:border-gray-700 bg-white dark:bg-[#09090B] px-3 py-2 text-sm" />
              <input required type="number" step="0.01" value={meterCurr} onChange={(e) => setMeterCurr(e.target.value)} placeholder="Current reading" className="rounded-lg border border-[#E5E7EB] dark:border-gray-700 bg-white dark:bg-[#09090B] px-3 py-2 text-sm" />
            </div>
            <input
              type="number"
              step="0.01"
              value={meterRate}
              onChange={(e) => setMeterRate(e.target.value)}
              placeholder={`Rate per unit (default PHP ${meterUtility === 'electric' ? state.defaultElectricRate : state.defaultWaterRate})`}
              className="w-full rounded-lg border border-[#E5E7EB] dark:border-gray-700 bg-white dark:bg-[#09090B] px-3 py-2 text-sm"
            />
            <button type="submit" className="w-full rounded-lg bg-accent-fill px-4 py-2 text-xs font-semibold text-white">Apply to Rent Ledger</button>
          </form>

          <div className="overflow-x-auto rounded-lg border border-[#E5E7EB] dark:border-gray-800 bg-white dark:bg-[#18181B] lg:col-span-7">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E5E7EB] bg-[#111827] text-white">
                <tr>
                  <th className="px-4 py-2.5">Month</th>
                  <th className="px-4 py-2.5">Unit</th>
                  <th className="px-4 py-2.5">Utility</th>
                  <th className="px-4 py-2.5 text-right">Usage</th>
                  <th className="px-4 py-2.5 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB] dark:divide-gray-800">
                {state.meterReadings.length === 0 ? (
                  <tr><td colSpan={5} className="px-4 py-6 text-center text-[#6B7280]">No submeter readings logged yet.</td></tr>
                ) : (
                  state.meterReadings.map((r) => (
                    <tr key={r.id}>
                      <td className="px-4 py-2.5 font-mono">{r.monthKey}</td>
                      <td className="px-4 py-2.5 font-medium">{unitMap.get(r.unitId)?.unitCode || r.unitId}</td>
                      <td className="px-4 py-2.5 capitalize">{r.utility}</td>
                      <td className="px-4 py-2.5 text-right font-mono">{(r.currReading - r.prevReading).toFixed(2)} ({r.prevReading}→{r.currReading})</td>
                      <td className="px-4 py-2.5 text-right font-mono font-semibold text-accent-ink">{formatPhp(r.amountPhp)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 5: MAINTENANCE */}
      {tab === 'maintenance' && (
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          <form onSubmit={handleAddMaintenance} className="space-y-3 rounded-lg border border-[#E5E7EB] dark:border-gray-800 bg-[#FAF9F6] dark:bg-[#18181B] p-5 lg:col-span-5">
            <h2 className="flex items-center gap-2 font-serif text-lg font-semibold text-[#111827] dark:text-white">
              <Wrench className="h-4 w-4 text-accent-ink" />
              Log Maintenance Note
            </h2>
            <select value={maintUnitId} onChange={(e) => setMaintUnitId(e.target.value)} className="w-full rounded-lg border border-[#E5E7EB] dark:border-gray-700 bg-white dark:bg-[#09090B] px-3 py-2 text-sm">
              {state.units.map((u) => (
                <option key={u.id} value={u.id}>{u.unitCode}</option>
              ))}
            </select>
            <input required value={maintTitle} onChange={(e) => setMaintTitle(e.target.value)} placeholder="Issue summary *" className="w-full rounded-lg border border-[#E5E7EB] dark:border-gray-700 bg-white dark:bg-[#09090B] px-3 py-2 text-sm" />
            <div className="grid grid-cols-2 gap-2">
              <select value={maintCat} onChange={(e) => setMaintCat(e.target.value as typeof maintCat)} className="rounded-lg border border-[#E5E7EB] dark:border-gray-700 bg-white dark:bg-[#09090B] px-3 py-2 text-sm">
                {['Plumbing', 'Electrical', 'Appliance', 'Painting', 'Roofing', 'Other'].map((c) => <option key={c}>{c}</option>)}
              </select>
              <select value={maintPrio} onChange={(e) => setMaintPrio(e.target.value as MaintenancePriority)} className="rounded-lg border border-[#E5E7EB] dark:border-gray-700 bg-white dark:bg-[#09090B] px-3 py-2 text-sm">
                {(['Low', 'Medium', 'High'] as MaintenancePriority[]).map((p) => <option key={p}>{p}</option>)}
              </select>
            </div>
            <input type="number" value={maintCost} onChange={(e) => setMaintCost(e.target.value)} placeholder="Estimated / actual cost (PHP)" className="w-full rounded-lg border border-[#E5E7EB] dark:border-gray-700 bg-white dark:bg-[#09090B] px-3 py-2 text-sm" />
            <textarea rows={2} value={maintNotes} onChange={(e) => setMaintNotes(e.target.value)} placeholder="Contractor details or notes" className="w-full rounded-lg border border-[#E5E7EB] dark:border-gray-700 bg-white dark:bg-[#09090B] p-2.5 text-sm" />
            <button type="submit" className="w-full rounded-lg bg-accent-fill px-4 py-2 text-xs font-semibold text-white">Save Note</button>
          </form>

          <div className="space-y-3 lg:col-span-7">
            <div className="divide-y divide-[#E5E7EB] dark:divide-gray-800 rounded-lg border border-[#E5E7EB] dark:border-gray-800 bg-white dark:bg-[#18181B]">
              {state.maintenance.length === 0 ? (
                <p className="p-5 text-sm text-[#6B7280]">No maintenance notes logged.</p>
              ) : (
                state.maintenance.map((m) => (
                  <div key={m.id} className="flex flex-wrap items-center justify-between gap-3 p-4 text-xs">
                    <div>
                      <p className="text-sm font-semibold text-[#111827] dark:text-white">{m.title}</p>
                      <p className="text-[#6B7280]">{unitMap.get(m.unitId)?.unitCode || 'General'} · {m.category} · {m.priority} · <span className="font-mono">{formatPhp(m.costPhp)}</span></p>
                      {m.notes && <p className="mt-0.5 text-[#6B7280]">{m.notes}</p>}
                    </div>
                    <select
                      value={m.status}
                      onChange={(e) => handleUpdateMaintStatus(m.id, e.target.value as MaintenanceStatus)}
                      className="rounded border border-[#E5E7EB] dark:border-gray-700 bg-transparent px-2 py-1 text-xs font-medium"
                    >
                      <option value="Open">Open</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Done">Done</option>
                    </select>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: STATEMENTS & EXPORT */}
      {tab === 'exports' && (
        <div className="mt-6 space-y-6">
          <div className="no-print grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <button
              type="button"
              onClick={() => {
                if (!isLicensed) {
                  requestUnlock('Excel (.xlsx) export requires Rentfolio Full License.');
                  return;
                }
                exportRentfolioExcel(state, periodMonthKeys);
              }}
              className="flex flex-col items-start gap-1.5 rounded-lg border border-[#E5E7EB] dark:border-gray-800 bg-[#FAF9F6] dark:bg-[#18181B] p-4 text-left hover:border-line-hover"
            >
              <div className="flex w-full items-center justify-between">
                <FileSpreadsheet className="h-5 w-5 text-accent-ink" />
                {!isLicensed && <Lock className="h-3.5 w-3.5 text-[#9A6820]" />}
              </div>
              <span className="text-sm font-semibold text-[#111827] dark:text-white">Export Excel (.xlsx)</span>
              <span className="text-[11px] text-[#6B7280]">Ledger, submeters &amp; maintenance sheets</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (!isLicensed) {
                  requestUnlock('CSV export requires Rentfolio Full License.');
                  return;
                }
                exportRentfolioCsv(state);
              }}
              className="flex flex-col items-start gap-1.5 rounded-lg border border-[#E5E7EB] dark:border-gray-800 bg-[#FAF9F6] dark:bg-[#18181B] p-4 text-left hover:border-line-hover"
            >
              <div className="flex w-full items-center justify-between">
                <Download className="h-5 w-5 text-accent-ink" />
                {!isLicensed && <Lock className="h-3.5 w-3.5 text-[#9A6820]" />}
              </div>
              <span className="text-sm font-semibold text-[#111827] dark:text-white">Export CSV</span>
              <span className="text-[11px] text-[#6B7280]">Flat table for Google Sheets or BIR prep</span>
            </button>

            <div className="flex flex-col items-start gap-1.5 rounded-lg border border-[#E5E7EB] dark:border-gray-800 bg-[#FAF9F6] dark:bg-[#18181B] p-4">
              <div className="flex w-full items-center justify-between">
                <Upload className="h-5 w-5 text-accent-ink" />
                {!isLicensed && <Lock className="h-3.5 w-3.5 text-[#9A6820]" />}
              </div>
              <span className="text-sm font-semibold text-[#111827] dark:text-white">JSON Backup / Restore</span>
              <div className="mt-1 flex gap-2 text-[11px]">
                <button
                  type="button"
                  onClick={() => {
                    if (!isLicensed) {
                      requestUnlock('JSON backup requires Rentfolio Full License.');
                      return;
                    }
                    exportRentfolioJson(state);
                  }}
                  className="font-semibold text-accent-ink hover:underline"
                >
                  Download
                </button>
                <label className="cursor-pointer font-semibold text-[#6B7280] dark:text-gray-300 hover:underline">
                  Restore
                  <input type="file" accept="application/json" onChange={handleImportJson} className="hidden" />
                </label>
              </div>
            </div>

            <button
              type="button"
              disabled={busyHtml}
              onClick={handleDownloadLicensedHtml}
              className="flex flex-col items-start gap-1.5 rounded-lg border border-line-hover bg-[#F4F4F5]/55 dark:bg-[#27272A] p-4 text-left hover:border-line-hover disabled:opacity-60"
            >
              <div className="flex w-full items-center justify-between">
                <FileCode className="h-5 w-5 text-accent-ink" />
                {!isLicensed && <Lock className="h-3.5 w-3.5 text-[#9A6820]" />}
              </div>
              <span className="text-sm font-semibold text-[#111827] dark:text-white">
                {busyHtml ? 'Preparing Copy…' : 'Offline HTML Copy'}
              </span>
              <span className="text-[11px] text-accent-ink dark:text-[#E4E4E7]">
                Buyer-only download stamped with your email &amp; order ID
              </span>
            </button>
          </div>

          {/* Printable Unit Statement Preview */}
          <div className="rounded-lg border border-[#E5E7EB] dark:border-gray-800 bg-white dark:bg-[#18181B] p-6">
            <div className="no-print mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] dark:border-gray-800 pb-4">
              <div className="flex items-center gap-3">
                <span className="text-xs font-semibold text-[#6B7280]">Billing Statement For:</span>
                <select
                  value={activeStatementRow?.unit.id || ''}
                  onChange={(e) => setStatementUnitId(e.target.value)}
                  className="rounded-lg border border-[#E5E7EB] dark:border-gray-700 bg-white dark:bg-[#09090B] px-3 py-1.5 text-xs font-medium"
                >
                  {ledgerRows.map((r) => (
                    <option key={r.unit.id} value={r.unit.id}>{r.unit.unitCode} — {r.lease?.tenantName || 'Vacant'}</option>
                  ))}
                </select>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setState(createEmptyPortfolio());
                    showNotice('Started a blank portfolio.');
                  }}
                  className="rounded-lg border border-[#E5E7EB] dark:border-gray-700 px-3 py-1.5 text-xs font-medium"
                >
                  Clear / Start Blank
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#111827] dark:bg-accent-fill px-4 py-1.5 text-xs font-semibold text-white"
                >
                  <Printer className="h-3.5 w-3.5" />
                  Print Statement
                </button>
              </div>
            </div>

            {activeStatementRow ? (
              <div className="relative space-y-4">
                {!isLicensed && (
                  <p className="rounded-lg border border-dashed border-[#E9A84A] bg-[#FDF0D5]/60 px-3 py-1.5 text-center text-[11px] font-semibold uppercase tracking-wider text-[#8B5E1A]">
                    Trial Statement Watermark — Upgrade for clean tenant receipts
                  </p>
                )}
                <div className="flex flex-wrap justify-between gap-4 border-b border-[#E5E7EB] dark:border-gray-800 pb-4">
                  <div>
                    <h3 className="font-serif text-xl font-semibold text-[#111827] dark:text-white">{state.portfolioName}</h3>
                    <p className="text-xs text-[#6B7280]">Statement of Account · {formatMonthLabel(state.activeMonth)}</p>
                  </div>
                  <div className="text-right text-xs">
                    <p className="font-semibold text-[#111827] dark:text-white">{activeStatementRow.unit.unitCode}</p>
                    <p className="text-[#6B7280]">{activeStatementRow.lease?.tenantName || 'Vacant'}</p>
                  </div>
                </div>
                <table className="w-full text-xs">
                  <tbody className="divide-y divide-[#E5E7EB] dark:divide-gray-800">
                    <tr>
                      <td className="py-2">Monthly Rent</td>
                      <td className="py-2 text-right font-mono">{formatPhp(activeStatementRow.lease?.monthlyRentPhp || activeStatementRow.unit.monthlyRentPhp)}</td>
                    </tr>
                    {statementReadings.map((mr) => (
                      <tr key={mr.id}>
                        <td className="py-2 capitalize">{mr.utility} submeter ({mr.prevReading} → {mr.currReading} @ PHP {mr.ratePerUnit})</td>
                        <td className="py-2 text-right font-mono">{formatPhp(mr.amountPhp)}</td>
                      </tr>
                    ))}
                    <tr className="font-semibold">
                      <td className="py-2.5">Total Due</td>
                      <td className="py-2.5 text-right font-mono">{formatPhp(activeStatementRow.totalDue)}</td>
                    </tr>
                    {statementPayments.map((p) => (
                      <tr key={p.id} className="text-accent-ink">
                        <td className="py-2">Payment ({p.method} · {p.datePaid}{p.reference ? ` · ${p.reference}` : ''})</td>
                        <td className="py-2 text-right font-mono">- {formatPhp(p.amountPhp)}</td>
                      </tr>
                    ))}
                    <tr className="text-sm font-bold text-[#111827] dark:text-white">
                      <td className="py-3">Balance Due</td>
                      <td className="py-3 text-right font-mono">{formatPhp(activeStatementRow.balance)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-sm text-[#6B7280]">Add a rental unit to preview printable billing statements.</p>
            )}
          </div>
        </div>
      )}

      {/* Quick Record Payment Modal */}
      {payUnitId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form onSubmit={handleRecordPayment} className="w-full max-w-md space-y-3 rounded-lg border border-[#E5E7EB] dark:border-gray-700 bg-[#F4F4F5] dark:bg-[#18181B] p-6 shadow-sm">
            <h3 className="font-serif text-xl font-semibold text-[#111827] dark:text-white">
              Record Payment — {unitMap.get(payUnitId)?.unitCode}
            </h3>
            <p className="text-xs text-[#6B7280]">Billing month: {formatMonthLabel(state.activeMonth)}</p>
            <input required type="number" step="0.01" value={payAmount} onChange={(e) => setPayAmount(e.target.value)} placeholder="Amount paid (PHP) *" className="w-full rounded-lg border border-[#E5E7EB] dark:border-gray-700 bg-white dark:bg-[#09090B] px-3 py-2 font-mono text-sm" />
            <div className="grid grid-cols-2 gap-2">
              <select value={payMethod} onChange={(e) => setPayMethod(e.target.value as PaymentMethod)} className="rounded-lg border border-[#E5E7EB] dark:border-gray-700 bg-white dark:bg-[#09090B] px-3 py-2 text-sm">
                {(['GCash', 'Maya', 'Bank Transfer', 'Cash', 'Check'] as PaymentMethod[]).map((m) => <option key={m}>{m}</option>)}
              </select>
              <input type="date" value={payDate} onChange={(e) => setPayDate(e.target.value)} className="rounded-lg border border-[#E5E7EB] dark:border-gray-700 bg-white dark:bg-[#09090B] px-3 py-2 text-sm" />
            </div>
            <input value={payRef} onChange={(e) => setPayRef(e.target.value)} placeholder="Reference # (optional)" className="w-full rounded-lg border border-[#E5E7EB] dark:border-gray-700 bg-white dark:bg-[#09090B] px-3 py-2 text-sm" />
            <input value={payNote} onChange={(e) => setPayNote(e.target.value)} placeholder="Note (e.g. rent + electric)" className="w-full rounded-lg border border-[#E5E7EB] dark:border-gray-700 bg-white dark:bg-[#09090B] px-3 py-2 text-sm" />
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setPayUnitId(null)} className="rounded-lg border border-[#E5E7EB] dark:border-gray-700 px-4 py-2 text-xs font-medium">Cancel</button>
              <button type="submit" className="rounded-lg bg-accent-fill px-4 py-2 text-xs font-semibold text-white">Save Payment</button>
            </div>
          </form>
        </div>
      )}

      <AppCopilotDrawer
        appId="rentfolio"
        title="Rentfolio Landlord Copilot"
        subtitle="Arrears Summary · Expiring Leases · Draft Notices"
        user={user}
        quickPrompts={[
          'Summarize unpaid rent and utilities this month',
          'Which leases expire within 60 days?',
          'Draft a polite Taglish overdue reminder',
        ]}
        getWorkspaceState={() => ({
          monthKey: state.activeMonth,
          units: state.units,
          leases: state.leases,
          meterReadings: state.meterReadings,
          payments: state.payments,
        })}
        onApplyProposedChange={(change) => {
          if (change.kind === 'copy_tenant_notice') {
            setNotice('Draft tenant notice copied to clipboard — review before sending.');
          }
        }}
        onRequestUnlock={(reason) => requestUnlock(reason)}
      />

      <RentfolioLicenseModal
        open={licenseModalOpen}
        onClose={() => setLicenseModalOpen(false)}
        user={user}
        onSignIn={onSignIn}
        reason={unlockReason}
      />
    </div>
  );
}
