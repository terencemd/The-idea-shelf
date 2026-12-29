import { useEffect, useMemo, useState } from 'react';
import ExcelJS from 'exceljs';
import {
  ArrowLeft,
  Calculator,
  Download,
  FileCode,
  FileSpreadsheet,
  Lock,
  Plus,
  Printer,
  RotateCcw,
  Settings2,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import { ADMIN_EMAIL, db, doc, getDoc, type User } from '../../lib/firebase';
import type { ProductEntitlement } from '../../lib/types';
import { getProductImage } from '../../data/productImages';
import { SoftwareLicenseModal } from '../SoftwareLicenseModal';
import { AppCopilotDrawer } from '../AppCopilotDrawer';
import {
  DEFAULT_RATE_CONFIG,
  computePayrollRow,
  createSamplePayrollState,
  fmtPhp,
  loadPayrollProState,
  savePayrollProState,
  type PayrollEmployee,
  type PayrollProState,
} from './calculations';

const PAYROLL_PRODUCT_ID = 'ph-salary-payroll-pro' as const;
const PAYROLL_PRICE_PHP = 599;
const MAX_TRIAL_EMPLOYEES = 3;

type PayrollTab = 'register' | 'payslips' | 'thirteenth' | 'rates' | 'exports';

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function PayrollProApp({
  user,
  onSignIn,
  onBack,
}: {
  user: User | null;
  onSignIn: () => void;
  onBack: () => void;
}) {
  const [state, setState] = useState<PayrollProState>(() => loadPayrollProState());
  const [tab, setTab] = useState<PayrollTab>('register');
  const [entitlement, setEntitlement] = useState<ProductEntitlement | null>(null);
  const [ownerPreviewTrial, setOwnerPreviewTrial] = useState(false);
  const [licenseModalOpen, setLicenseModalOpen] = useState(false);
  const [unlockReason, setUnlockReason] = useState<string | undefined>(undefined);
  const [notice, setNotice] = useState<string | null>(null);
  const [busyHtml, setBusyHtml] = useState(false);

  // Add employee form
  const [empName, setEmpName] = useState('');
  const [empRole, setEmpRole] = useState('');
  const [empDept, setEmpDept] = useState('');
  const [empSalary, setEmpSalary] = useState('25000');

  const payrollImg = getProductImage(PAYROLL_PRODUCT_ID, 'Philippine Salary and Payroll Calculator');
  const isAdmin = Boolean(user && user.email?.toLowerCase() === ADMIN_EMAIL);
  const isLicensed = !ownerPreviewTrial && (isAdmin || Boolean(entitlement && entitlement.status === 'active'));

  useEffect(() => {
    if (!user) {
      setEntitlement(null);
      return;
    }
    let cancelled = false;
    getDoc(doc(db, 'productEntitlements', `${user.uid}_${PAYROLL_PRODUCT_ID}`))
      .then((snap) => {
        if (!cancelled) setEntitlement(snap.exists() ? (snap.data() as ProductEntitlement) : null);
      })
      .catch(() => {
        if (!cancelled) setEntitlement(null);
      });
    return () => {
      cancelled = true;
    };
  }, [user]);

  useEffect(() => {
    savePayrollProState(state);
  }, [state]);

  const requestUnlock = (reason?: string) => {
    setUnlockReason(reason);
    setLicenseModalOpen(true);
  };

  const showNotice = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice((curr) => (curr === msg ? null : curr)), 4000);
  };

  const rows = useMemo(
    () => state.employees.map((emp) => computePayrollRow(emp, state.payFrequency, state.rates)),
    [state.employees, state.payFrequency, state.rates],
  );

  const totals = useMemo(() => {
    return rows.reduce(
      (acc, r) => ({
        gross: acc.gross + r.grossPay,
        sss: acc.sss + r.sss,
        sssEr: acc.sssEr + r.sssEmployer,
        ph: acc.ph + r.philHealth,
        pi: acc.pi + r.pagIbig,
        tax: acc.tax + r.withholdingTax,
        net: acc.net + r.netPay,
        thirteenth: acc.thirteenth + r.thirteenthMonthAccrued,
      }),
      { gross: 0, sss: 0, sssEr: 0, ph: 0, pi: 0, tax: 0, net: 0, thirteenth: 0 },
    );
  }, [rows]);

  const handleAddEmployee = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isLicensed && state.employees.length >= MAX_TRIAL_EMPLOYEES) {
      requestUnlock(`Free web trial is limited to ${MAX_TRIAL_EMPLOYEES} active employees. Unlock Payroll Calculator Pro (PHP ${PAYROLL_PRICE_PHP}) for unlimited staff.`);
      return;
    }
    if (!empName.trim()) return;
    const next: PayrollEmployee = {
      id: `emp_${Math.random().toString(36).slice(2, 8)}`,
      name: empName.trim(),
      role: empRole.trim() || 'Staff',
      department: empDept.trim() || 'General',
      monthlySalary: Math.max(0, Number(empSalary) || 0),
      allowancesPeriod: 0,
      nonTaxableAllowancePeriod: 0,
      overtimeHours: 0,
      absentDays: 0,
      undertimeMinutes: 0,
      otherDeductions: 0,
      monthsWorkedThisYear: 12,
    };
    setState((prev) => ({ ...prev, employees: [...prev.employees, next] }));
    setEmpName('');
    setEmpRole('');
    setEmpDept('');
    showNotice('Employee added to payroll register.');
  };

  const updateEmployeeField = (id: string, field: keyof PayrollEmployee, value: number | string) => {
    setState((prev) => ({
      ...prev,
      employees: prev.employees.map((e) => (e.id === id ? { ...e, [field]: value } : e)),
    }));
  };

  const removeEmployee = (id: string) => {
    setState((prev) => ({ ...prev, employees: prev.employees.filter((e) => e.id !== id) }));
  };

  const handleExportExcel = async () => {
    if (!isLicensed) {
      requestUnlock('Multi-sheet Excel (.xlsx) export requires Payroll Calculator Pro.');
      return;
    }
    const wb = new ExcelJS.Workbook();
    wb.creator = 'Philippine Salary & Payroll Pro by The Idea Shelf';
    const ws = wb.addWorksheet('Payroll Register');
    ws.columns = [
      { header: 'Employee', key: 'name', width: 22 },
      { header: 'Role', key: 'role', width: 16 },
      { header: 'Basic Period', key: 'basic', width: 14 },
      { header: 'OT Pay', key: 'ot', width: 12 },
      { header: 'Allowances', key: 'allow', width: 12 },
      { header: 'Leave/UT Ded.', key: 'leave', width: 13 },
      { header: 'Gross Pay', key: 'gross', width: 14 },
      { header: 'SSS (EE)', key: 'sss', width: 12 },
      { header: 'PhilHealth (EE)', key: 'ph', width: 14 },
      { header: 'Pag-IBIG (EE)', key: 'pi', width: 13 },
      { header: 'Withholding Tax', key: 'tax', width: 15 },
      { header: 'Other Ded.', key: 'other', width: 12 },
      { header: 'Net Pay', key: 'net', width: 14 },
    ];
    ws.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
    ws.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF17243B' } };
    rows.forEach((r) => {
      ws.addRow({
        name: r.employee.name,
        role: r.employee.role,
        basic: r.basicPeriod,
        ot: r.overtimePay,
        allow: r.allowances,
        leave: r.leaveDeduction + r.undertimeDeduction,
        gross: r.grossPay,
        sss: r.sss,
        ph: r.philHealth,
        pi: r.pagIbig,
        tax: r.withholdingTax,
        other: r.otherDeductions,
        net: r.netPay,
      });
    });

    const ws13 = wb.addWorksheet('13th Month');
    ws13.columns = [
      { header: 'Employee', key: 'name', width: 22 },
      { header: 'Monthly Basic', key: 'salary', width: 14 },
      { header: 'Months Worked', key: 'months', width: 14 },
      { header: '13th Month Accrued', key: 'accrued', width: 18 },
      { header: 'Taxable Portion', key: 'taxable', width: 15 },
    ];
    ws13.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
    ws13.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF147D78' } };
    rows.forEach((r) => {
      ws13.addRow({
        name: r.employee.name,
        salary: r.employee.monthlySalary,
        months: r.employee.monthsWorkedThisYear,
        accrued: r.thirteenthMonthAccrued,
        taxable: r.thirteenthMonthTaxable,
      });
    });

    const buf = await wb.xlsx.writeBuffer();
    triggerDownload(
      new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
      'ph-payroll-register.xlsx',
    );
    showNotice('Excel payroll workbook downloaded.');
  };

  const handleExportCsv = () => {
    if (!isLicensed) {
      requestUnlock('CSV export requires Payroll Calculator Pro.');
      return;
    }
    const header = ['Employee', 'Role', 'Basic', 'OT', 'Allowances', 'Leave/UT', 'Gross', 'SSS', 'PhilHealth', 'Pag-IBIG', 'Withholding Tax', 'Other Ded', 'Net Pay'];
    const csvRows = [
      header,
      ...rows.map((r) => [
        r.employee.name,
        r.employee.role,
        r.basicPeriod,
        r.overtimePay,
        r.allowances,
        r.leaveDeduction + r.undertimeDeduction,
        r.grossPay,
        r.sss,
        r.philHealth,
        r.pagIbig,
        r.withholdingTax,
        r.otherDeductions,
        r.netPay,
      ]),
    ];
    const csv = csvRows.map((arr) => arr.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    triggerDownload(new Blob([csv], { type: 'text/csv;charset=utf-8' }), 'ph-payroll-register.csv');
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!isLicensed) {
      requestUnlock('JSON backup restore requires Payroll Calculator Pro.');
      return;
    }
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as PayrollProState;
        if (!Array.isArray(parsed.employees)) throw new Error('Invalid');
        setState({ ...parsed, rates: { ...DEFAULT_RATE_CONFIG, ...(parsed.rates || {}) } });
        showNotice('Payroll backup restored.');
      } catch {
        showNotice('Could not read that payroll JSON backup file.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleDownloadLicensedHtml = async () => {
    if (!isLicensed) {
      requestUnlock('Buyer-only watermarked offline HTML download requires Payroll Calculator Pro.');
      return;
    }
    if (!user) {
      onSignIn();
      return;
    }
    setBusyHtml(true);
    try {
      const idToken = await user.getIdToken(true);
      const res = await fetch('/api/payroll-pro/download', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${idToken}` },
        body: JSON.stringify({
          companyName: state.companyName,
          cutoffLabel: state.cutoffLabel,
          payFrequency: state.payFrequency,
          rows: rows.map((r) => ({
            employeeId: r.employee.id,
            name: r.employee.name,
            role: r.employee.role,
            basicPeriod: r.basicPeriod,
            overtimePay: r.overtimePay,
            allowances: r.allowances,
            leaveDeduction: r.leaveDeduction + r.undertimeDeduction,
            grossPay: r.grossPay,
            sss: r.sss,
            philHealth: r.philHealth,
            pagIbig: r.pagIbig,
            withholdingTax: r.withholdingTax,
            otherDeductions: r.otherDeductions,
            netPay: r.netPay,
          })),
        }),
      });
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        showNotice(err.error || 'Could not verify license for offline download.');
        return;
      }
      const html = await res.text();
      const disp = res.headers.get('content-disposition') || '';
      const fn = disp.match(/filename="([^"]+)"/)?.[1] || 'payroll-pro-licensed.html';
      triggerDownload(new Blob([html], { type: 'text/html;charset=utf-8' }), fn);
      showNotice('Watermarked licensed payroll HTML downloaded.');
    } catch {
      showNotice('Network error while preparing licensed download.');
    } finally {
      setBusyHtml(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {!isLicensed && (
        <div className="hidden print:block mb-4 border-b-2 border-[#8B5E1A] pb-2 text-center text-xs font-bold uppercase tracking-widest text-[#8B5E1A]">
          Trial Version — Philippine Salary &amp; Payroll Pro by The Idea Shelf
        </div>
      )}

      {/* Header */}
      <div className="no-print flex flex-wrap items-start justify-between gap-4 border-b border-[#E5E7EB] dark:border-gray-800 pb-6">
        <div className="flex items-start gap-4 min-w-0">
          <div className="hidden h-[68px] w-[68px] shrink-0 items-center justify-center rounded-md bg-[#F4F4F5] p-1.5 sm:flex dark:bg-[#1F1F23]">
            <img src={payrollImg.src} alt={payrollImg.alt} className="h-full w-full object-contain" />
          </div>
          <div className="min-w-0">
            <button type="button" onClick={onBack} className="inline-flex items-center gap-1 text-xs text-[#6B7280] hover:text-[#111827] dark:hover:text-white">
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to BusinessShelf
            </button>
            <div className="mt-1 flex flex-wrap items-center gap-2.5">
              <h1 className="font-serif text-3xl font-semibold text-[#111827] dark:text-white">Philippine Payroll Pro</h1>
              {isLicensed ? (
                <span className="inline-flex items-center gap-1 rounded-md border border-line-hover bg-[#F4F4F5] dark:bg-[#27272A] px-2 py-0.5 text-[11px] font-semibold text-accent-ink dark:text-[#E4E4E7]">
                  <ShieldCheck className="h-3 w-3" />
                  {ownerPreviewTrial ? 'Trial Preview' : isAdmin ? 'Owner Full Access' : 'Licensed Full Edition'}
                </span>
              ) : (
                <span className="rounded-md border border-[#E9A84A]/60 bg-[#FDF0D5] dark:bg-[#E9A84A]/15 px-2 py-0.5 text-[11px] font-semibold text-[#8B5E1A] dark:text-[#F4C97D]">
                  Free Web Trial ({state.employees.length}/{MAX_TRIAL_EMPLOYEES} employees)
                </span>
              )}
            </div>
            <p className="mt-1 text-xs text-[#6B7280] dark:text-gray-400">
              Multi-employee payroll register, editable SSS/PhilHealth/Pag-IBIG/TRAIN reference rates, 13th month tracking, and printable payslips.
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
              Unlock Full (PHP {PAYROLL_PRICE_PHP})
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setState(createSamplePayrollState());
              showNotice('Loaded sample 3-employee payroll.');
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E7EB] dark:border-gray-700 bg-[#FAF9F6] dark:bg-[#18181B] px-3 py-2 text-xs font-medium hover:border-line-hover"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Sample
          </button>
        </div>
      </div>

      {/* Reference Rate Reminder */}
      <div className="no-print mt-4 rounded-md border border-amber-200 dark:border-amber-900 bg-amber-50/75 dark:bg-amber-950/20 px-4 py-2.5 text-xs text-amber-900 dark:text-amber-200">
        <strong>Statutory Rate Notice:</strong> SSS, PhilHealth, Pag-IBIG, and BIR TRAIN tables ship with editable reference values. Always confirm the latest agency circulars before formal remittances or tax filings.
      </div>

      {notice && (
        <div className="no-print mt-3 rounded-md border border-line-hover bg-[#F4F4F5]/70 dark:bg-[#27272A] px-4 py-2.5 text-xs font-medium text-accent-ink dark:text-[#E4E4E7]">
          {notice}
        </div>
      )}

      {/* Tabs */}
      <div className="no-print mt-5 flex flex-wrap gap-2 border-b border-[#E5E7EB] dark:border-gray-800 pb-3">
        {(
          [
            ['register', `Payroll Register (${state.employees.length})`],
            ['payslips', 'Batch Payslips'],
            ['thirteenth', '13th Month Pay'],
            ['rates', 'Editable Rate Tables'],
            ['exports', 'Export & Offline HTML'],
          ] as Array<[PayrollTab, string]>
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

      {/* TAB: REGISTER */}
      {tab === 'register' && (
        <div className="mt-6 space-y-6">
          <div className="no-print grid gap-3 sm:grid-cols-3">
            <input
              value={state.companyName}
              onChange={(e) => setState((p) => ({ ...p, companyName: e.target.value }))}
              placeholder="Business / Company Name"
              className="rounded-lg border border-[#E5E7EB] dark:border-gray-700 bg-white dark:bg-[#18181B] px-3 py-2 text-sm"
            />
            <input
              value={state.cutoffLabel}
              onChange={(e) => setState((p) => ({ ...p, cutoffLabel: e.target.value }))}
              placeholder="Cutoff Period Label"
              className="rounded-lg border border-[#E5E7EB] dark:border-gray-700 bg-white dark:bg-[#18181B] px-3 py-2 text-sm"
            />
            <select
              value={state.payFrequency}
              onChange={(e) => setState((p) => ({ ...p, payFrequency: e.target.value as 'semi-monthly' | 'monthly' }))}
              className="rounded-lg border border-[#E5E7EB] dark:border-gray-700 bg-white dark:bg-[#18181B] px-3 py-2 text-sm"
            >
              <option value="semi-monthly">Semi-Monthly (2x / month)</option>
              <option value="monthly">Monthly (1x / month)</option>
            </select>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-md border border-[#E5E7EB] dark:border-gray-800 bg-[#FAF9F6] dark:bg-[#18181B] p-4">
              <p className="text-xs text-[#6B7280]">Total Gross Pay</p>
              <p className="mt-1 font-mono text-xl font-semibold text-[#111827] dark:text-white tabular-nums">{fmtPhp(totals.gross)}</p>
            </div>
            <div className="rounded-md border border-[#E5E7EB] dark:border-gray-800 bg-[#FAF9F6] dark:bg-[#18181B] p-4">
              <p className="text-xs text-[#6B7280]">Gov&apos;t Contributions (EE)</p>
              <p className="mt-1 font-mono text-xl font-semibold text-[#9A6820] dark:text-[#E9A84A] tabular-nums">{fmtPhp(totals.sss + totals.ph + totals.pi)}</p>
            </div>
            <div className="rounded-md border border-[#E5E7EB] dark:border-gray-800 bg-[#FAF9F6] dark:bg-[#18181B] p-4">
              <p className="text-xs text-[#6B7280]">Withholding Tax</p>
              <p className="mt-1 font-mono text-xl font-semibold text-[#111827] dark:text-white tabular-nums">{fmtPhp(totals.tax)}</p>
            </div>
            <div className="rounded-md border border-[#E5E7EB] dark:border-gray-800 bg-[#FAF9F6] dark:bg-[#18181B] p-4">
              <p className="text-xs text-[#6B7280]">Total Net Payroll</p>
              <p className="mt-1 font-mono text-xl font-semibold text-accent-ink tabular-nums">{fmtPhp(totals.net)}</p>
            </div>
          </div>

          <div className="overflow-x-auto rounded-lg border border-[#E5E7EB] dark:border-gray-800 bg-white dark:bg-[#18181B]">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#111827] text-white">
                <tr>
                  <th className="px-3 py-2.5">Employee</th>
                  <th className="px-2 py-2.5">Monthly Basic</th>
                  <th className="px-2 py-2.5">OT Hrs</th>
                  <th className="px-2 py-2.5">Absent (d)</th>
                  <th className="px-2 py-2.5">Allow.</th>
                  <th className="px-2 py-2.5 text-right">Gross</th>
                  <th className="px-2 py-2.5 text-right">SSS/PH/PI</th>
                  <th className="px-2 py-2.5 text-right">W/Tax</th>
                  <th className="px-2 py-2.5 text-right">Net Pay</th>
                  <th className="no-print px-2 py-2.5" />
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB] dark:divide-gray-800">
                {rows.map((r) => (
                  <tr key={r.employee.id} className="hover:bg-[#F4F4F5]/60 dark:hover:bg-gray-800/40">
                    <td className="px-3 py-2.5">
                      <p className="font-semibold text-[#111827] dark:text-white">{r.employee.name}</p>
                      <p className="text-[11px] text-[#6B7280]">{r.employee.role}</p>
                    </td>
                    <td className="px-2 py-2.5">
                      <input
                        type="number"
                        value={r.employee.monthlySalary}
                        onChange={(e) => updateEmployeeField(r.employee.id, 'monthlySalary', Math.max(0, Number(e.target.value) || 0))}
                        className="w-24 rounded border border-[#E5E7EB] dark:border-gray-700 bg-transparent px-1.5 py-1 font-mono text-xs"
                      />
                    </td>
                    <td className="px-2 py-2.5">
                      <input
                        type="number"
                        step="0.5"
                        value={r.employee.overtimeHours}
                        onChange={(e) => updateEmployeeField(r.employee.id, 'overtimeHours', Math.max(0, Number(e.target.value) || 0))}
                        className="w-16 rounded border border-[#E5E7EB] dark:border-gray-700 bg-transparent px-1.5 py-1 font-mono text-xs"
                      />
                    </td>
                    <td className="px-2 py-2.5">
                      <input
                        type="number"
                        step="0.5"
                        value={r.employee.absentDays}
                        onChange={(e) => updateEmployeeField(r.employee.id, 'absentDays', Math.max(0, Number(e.target.value) || 0))}
                        className="w-16 rounded border border-[#E5E7EB] dark:border-gray-700 bg-transparent px-1.5 py-1 font-mono text-xs"
                      />
                    </td>
                    <td className="px-2 py-2.5">
                      <input
                        type="number"
                        value={r.employee.allowancesPeriod}
                        onChange={(e) => updateEmployeeField(r.employee.id, 'allowancesPeriod', Math.max(0, Number(e.target.value) || 0))}
                        className="w-20 rounded border border-[#E5E7EB] dark:border-gray-700 bg-transparent px-1.5 py-1 font-mono text-xs"
                      />
                    </td>
                    <td className="px-2 py-2.5 text-right font-mono tabular-nums">{fmtPhp(r.grossPay)}</td>
                    <td className="px-2 py-2.5 text-right font-mono tabular-nums">{fmtPhp(r.sss + r.philHealth + r.pagIbig)}</td>
                    <td className="px-2 py-2.5 text-right font-mono tabular-nums">{fmtPhp(r.withholdingTax)}</td>
                    <td className="px-2 py-2.5 text-right font-mono font-semibold text-accent-ink tabular-nums">{fmtPhp(r.netPay)}</td>
                    <td className="no-print px-2 py-2.5 text-right">
                      <button type="button" onClick={() => removeEmployee(r.employee.id)} className="rounded p-1 text-[#6B7280] hover:text-rose-600" aria-label={`Remove ${r.employee.name}`}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <form onSubmit={handleAddEmployee} className="no-print flex flex-wrap items-end gap-3 rounded-lg border border-[#E5E7EB] dark:border-gray-800 bg-[#FAF9F6] dark:bg-[#18181B] p-4">
            <div className="min-w-[160px] flex-1">
              <label className="text-[11px] font-medium text-[#6B7280]">Employee Name *</label>
              <input value={empName} onChange={(e) => setEmpName(e.target.value)} placeholder="Juan Dela Cruz" className="mt-1 w-full rounded-lg border border-[#E5E7EB] dark:border-gray-700 bg-white dark:bg-[#09090B] px-3 py-1.5 text-sm" />
            </div>
            <div className="min-w-[130px] flex-1">
              <label className="text-[11px] font-medium text-[#6B7280]">Role</label>
              <input value={empRole} onChange={(e) => setEmpRole(e.target.value)} placeholder="Position" className="mt-1 w-full rounded-lg border border-[#E5E7EB] dark:border-gray-700 bg-white dark:bg-[#09090B] px-3 py-1.5 text-sm" />
            </div>
            <div className="w-32">
              <label className="text-[11px] font-medium text-[#6B7280]">Monthly Salary</label>
              <input type="number" value={empSalary} onChange={(e) => setEmpSalary(e.target.value)} className="mt-1 w-full rounded-lg border border-[#E5E7EB] dark:border-gray-700 bg-white dark:bg-[#09090B] px-3 py-1.5 font-mono text-sm" />
            </div>
            <button type="submit" className="inline-flex items-center gap-1.5 rounded-lg bg-accent-fill px-4 py-2 text-xs font-semibold text-white hover:bg-accent-fill-hover whitespace-nowrap">
              <Plus className="h-3.5 w-3.5" />
              {!isLicensed && state.employees.length >= MAX_TRIAL_EMPLOYEES ? 'Unlock Unlimited Staff' : 'Add Employee'}
            </button>
          </form>
        </div>
      )}

      {/* TAB: BATCH PAYSLIPS */}
      {tab === 'payslips' && (
        <div className="mt-6 space-y-5">
          <div className="no-print flex items-center justify-between">
            <p className="text-xs text-[#6B7280]">
              {isLicensed ? 'Clean printable payslip cards ready for PDF or paper distribution.' : 'Trial payslips print with a trial watermark. Unlock Full Edition for clean employee payslips.'}
            </p>
            <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1.5 rounded-lg bg-[#111827] dark:bg-accent-fill px-4 py-2 text-xs font-semibold text-white">
              <Printer className="h-3.5 w-3.5" />
              Print Batch Payslips
            </button>
          </div>
          <div className="grid gap-5 md:grid-cols-2">
            {rows.map((r) => (
              <div key={r.employee.id} className="rounded-lg border border-[#E5E7EB] dark:border-gray-800 bg-white dark:bg-[#18181B] p-5 text-xs break-inside-avoid">
                {!isLicensed && (
                  <p className="mb-2 rounded border border-dashed border-[#E9A84A] bg-[#FDF0D5]/60 px-2 py-1 text-center text-[10px] font-semibold uppercase tracking-wider text-[#8B5E1A]">
                    Trial Payslip Watermark
                  </p>
                )}
                <div className="flex justify-between border-b border-[#E5E7EB] dark:border-gray-800 pb-3">
                  <div>
                    <p className="font-serif text-base font-semibold text-[#111827] dark:text-white">{state.companyName}</p>
                    <p className="text-[#6B7280]">{state.cutoffLabel}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-[#111827] dark:text-white">{r.employee.name}</p>
                    <p className="text-[#6B7280]">{r.employee.role}</p>
                  </div>
                </div>
                <div className="mt-3 space-y-1.5">
                  <div className="flex justify-between"><span>Basic Pay ({state.payFrequency})</span><span className="font-mono">{fmtPhp(r.basicPeriod)}</span></div>
                  <div className="flex justify-between"><span>Overtime ({r.employee.overtimeHours} hrs)</span><span className="font-mono">{fmtPhp(r.overtimePay)}</span></div>
                  <div className="flex justify-between"><span>Allowances</span><span className="font-mono">{fmtPhp(r.allowances)}</span></div>
                  <div className="flex justify-between text-rose-700 dark:text-rose-400"><span>Absences / Undertime</span><span className="font-mono">- {fmtPhp(r.leaveDeduction + r.undertimeDeduction)}</span></div>
                  <div className="flex justify-between border-t border-[#E5E7EB] dark:border-gray-800 pt-1.5 font-semibold"><span>Gross Pay</span><span className="font-mono">{fmtPhp(r.grossPay)}</span></div>
                  <div className="flex justify-between"><span>SSS (EE)</span><span className="font-mono">- {fmtPhp(r.sss)}</span></div>
                  <div className="flex justify-between"><span>PhilHealth (EE)</span><span className="font-mono">- {fmtPhp(r.philHealth)}</span></div>
                  <div className="flex justify-between"><span>Pag-IBIG (EE)</span><span className="font-mono">- {fmtPhp(r.pagIbig)}</span></div>
                  <div className="flex justify-between"><span>Withholding Tax</span><span className="font-mono">- {fmtPhp(r.withholdingTax)}</span></div>
                  <div className="flex justify-between"><span>Other Deductions</span><span className="font-mono">- {fmtPhp(r.otherDeductions)}</span></div>
                  <div className="flex justify-between border-t-2 border-[#111827] dark:border-gray-600 pt-2 text-sm font-bold text-accent-ink">
                    <span>Net Take-Home Pay</span>
                    <span className="font-mono">{fmtPhp(r.netPay)}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB: 13TH MONTH PAY */}
      {tab === 'thirteenth' && (
        <div className="mt-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-serif text-xl font-semibold text-[#111827] dark:text-white">13th Month Pay Accrual</h2>
              <p className="text-xs text-[#6B7280]">Computed as (Monthly Basic Salary × Months Worked) ÷ 12. Tax-exempt threshold reference: {fmtPhp(state.rates.thirteenthMonthTaxExemptCap)}.</p>
            </div>
            <p className="font-mono text-lg font-semibold text-accent-ink">Total: {fmtPhp(totals.thirteenth)}</p>
          </div>
          <div className="overflow-x-auto rounded-lg border border-[#E5E7EB] dark:border-gray-800 bg-white dark:bg-[#18181B]">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#111827] text-white">
                <tr>
                  <th className="px-4 py-2.5">Employee</th>
                  <th className="px-4 py-2.5">Monthly Basic</th>
                  <th className="px-4 py-2.5">Months Worked (0–12)</th>
                  <th className="px-4 py-2.5 text-right">Accrued 13th Month</th>
                  <th className="px-4 py-2.5 text-right">Est. Taxable Excess</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB] dark:divide-gray-800">
                {rows.map((r) => (
                  <tr key={r.employee.id}>
                    <td className="px-4 py-2.5 font-semibold">{r.employee.name}</td>
                    <td className="px-4 py-2.5 font-mono">{fmtPhp(r.employee.monthlySalary)}</td>
                    <td className="px-4 py-2.5">
                      <input
                        type="number"
                        min={0}
                        max={12}
                        step="0.5"
                        value={r.employee.monthsWorkedThisYear}
                        onChange={(e) => updateEmployeeField(r.employee.id, 'monthsWorkedThisYear', Math.min(12, Math.max(0, Number(e.target.value) || 0)))}
                        className="w-20 rounded border border-[#E5E7EB] dark:border-gray-700 bg-transparent px-2 py-1 font-mono"
                      />
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono font-semibold text-accent-ink">{fmtPhp(r.thirteenthMonthAccrued)}</td>
                    <td className="px-4 py-2.5 text-right font-mono">{fmtPhp(r.thirteenthMonthTaxable)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: EDITABLE RATE TABLES */}
      {tab === 'rates' && (
        <div className="mt-6 max-w-2xl rounded-lg border border-[#E5E7EB] dark:border-gray-800 bg-[#FAF9F6] dark:bg-[#18181B] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-serif text-xl font-semibold text-[#111827] dark:text-white">
              <Settings2 className="h-4 w-4 text-accent-ink" />
              Editable Statutory Rate Assumptions
            </h2>
            <button
              type="button"
              onClick={() => setState((p) => ({ ...p, rates: { ...DEFAULT_RATE_CONFIG } }))}
              className="text-xs font-semibold text-accent-ink hover:underline"
            >
              Reset defaults
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 text-xs">
            {(
              [
                ['sssEmployeeRate', 'SSS Employee Rate (decimal, e.g. 0.05 = 5%)'],
                ['sssMscCap', 'SSS Monthly Salary Credit Cap (PHP)'],
                ['philHealthTotalRate', 'PhilHealth Total Rate (decimal, e.g. 0.05 = 5%)'],
                ['philHealthCap', 'PhilHealth Salary Ceiling (PHP)'],
                ['pagIbigEmployeeCap', 'Pag-IBIG Employee Monthly Cap (PHP)'],
                ['workingDaysPerMonth', 'Working Days / Month (for daily rate)'],
                ['overtimeMultiplier', 'Regular OT Multiplier (default 1.25)'],
                ['thirteenthMonthTaxExemptCap', '13th Month Tax-Exempt Cap (PHP)'],
              ] as Array<[keyof typeof DEFAULT_RATE_CONFIG, string]>
            ).map(([key, label]) => (
              <label key={key} className="block">
                <span className="text-[#6B7280]">{label}</span>
                <input
                  type="number"
                  step="any"
                  value={state.rates[key]}
                  onChange={(e) => setState((p) => ({ ...p, rates: { ...p.rates, [key]: Number(e.target.value) || 0 } }))}
                  className="mt-1 w-full rounded-lg border border-[#E5E7EB] dark:border-gray-700 bg-white dark:bg-[#09090B] px-3 py-1.5 font-mono text-sm"
                />
              </label>
            ))}
          </div>
        </div>
      )}

      {/* TAB: EXPORTS */}
      {tab === 'exports' && (
        <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <button type="button" onClick={handleExportExcel} className="flex flex-col items-start gap-1.5 rounded-lg border border-[#E5E7EB] dark:border-gray-800 bg-[#FAF9F6] dark:bg-[#18181B] p-5 text-left hover:border-line-hover">
            <div className="flex w-full items-center justify-between">
              <FileSpreadsheet className="h-5 w-5 text-accent-ink" />
              {!isLicensed && <Lock className="h-3.5 w-3.5 text-[#9A6820]" />}
            </div>
            <span className="text-sm font-semibold text-[#111827] dark:text-white">Export Excel (.xlsx)</span>
            <span className="text-[11px] text-[#6B7280]">Payroll register &amp; 13th month workbook</span>
          </button>

          <button type="button" onClick={handleExportCsv} className="flex flex-col items-start gap-1.5 rounded-lg border border-[#E5E7EB] dark:border-gray-800 bg-[#FAF9F6] dark:bg-[#18181B] p-5 text-left hover:border-line-hover">
            <div className="flex w-full items-center justify-between">
              <Download className="h-5 w-5 text-accent-ink" />
              {!isLicensed && <Lock className="h-3.5 w-3.5 text-[#9A6820]" />}
            </div>
            <span className="text-sm font-semibold text-[#111827] dark:text-white">Export CSV</span>
            <span className="text-[11px] text-[#6B7280]">Spreadsheet-ready register download</span>
          </button>

          <div className="flex flex-col items-start gap-1.5 rounded-lg border border-[#E5E7EB] dark:border-gray-800 bg-[#FAF9F6] dark:bg-[#18181B] p-5">
            <div className="flex w-full items-center justify-between">
              <Upload className="h-5 w-5 text-accent-ink" />
              {!isLicensed && <Lock className="h-3.5 w-3.5 text-[#9A6820]" />}
            </div>
            <span className="text-sm font-semibold text-[#111827] dark:text-white">JSON Backup / Restore</span>
            <div className="mt-1 flex gap-3 text-[11px]">
              <button
                type="button"
                onClick={() => {
                  if (!isLicensed) {
                    requestUnlock('JSON backup requires Payroll Calculator Pro.');
                    return;
                  }
                  triggerDownload(new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' }), 'ph-payroll-backup.json');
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
            className="flex flex-col items-start gap-1.5 rounded-lg border border-line-hover bg-[#F4F4F5]/55 dark:bg-[#27272A] p-5 text-left hover:border-line-hover disabled:opacity-60"
          >
            <div className="flex w-full items-center justify-between">
              <FileCode className="h-5 w-5 text-accent-ink" />
              {!isLicensed && <Lock className="h-3.5 w-3.5 text-[#9A6820]" />}
            </div>
            <span className="text-sm font-semibold text-[#111827] dark:text-white">
              {busyHtml ? 'Preparing Copy…' : 'Offline HTML Copy'}
            </span>
            <span className="text-[11px] text-accent-ink dark:text-[#E4E4E7]">
              Watermarked register &amp; payslips stamped with your email &amp; order ID
            </span>
          </button>
        </div>
      )}

      {/* Subtle footer helper */}
      <p className="no-print mt-8 flex items-center gap-1.5 text-[11px] text-[#6B7280]">
        <Calculator className="h-3.5 w-3.5" />
        All payroll records stay private in your browser&apos;s local storage.
      </p>

      <AppCopilotDrawer
        appId="payroll-pro"
        title="Payroll Pro Copilot"
        subtitle="SSS · PhilHealth · Pag-IBIG · BIR TRAIN Scenarios"
        user={user}
        quickPrompts={[
          'Simulate ₱45,000/mo semi-monthly payroll',
          'Estimate 13th month & BIR tax for ₱60,000/mo',
          'Add a ₱32,000/mo Clinic Nurse scenario',
        ]}
        getWorkspaceState={() => ({
          payFrequency: state.payFrequency,
          employees: state.employees,
        })}
        onApplyProposedChange={(change) => {
          if (change.kind === 'add_payroll_employee' && change.payload.employee && typeof change.payload.employee === 'object') {
            if (!isLicensed && state.employees.length >= MAX_TRIAL_EMPLOYEES) {
              requestUnlock(`Free web trial is limited to ${MAX_TRIAL_EMPLOYEES} employees. Unlock Payroll Pro for unlimited staff.`);
              return;
            }
            const emp = change.payload.employee as PayrollEmployee;
            setState((prev) => ({
              ...prev,
              employees: [...prev.employees, emp],
            }));
            showNotice(`Added ${emp.name} to payroll register.`);
          }
        }}
        onRequestUnlock={(reason) => requestUnlock(reason)}
      />

      <SoftwareLicenseModal
        open={licenseModalOpen}
        onClose={() => setLicenseModalOpen(false)}
        user={user}
        onSignIn={onSignIn}
        productId={PAYROLL_PRODUCT_ID}
        productTitle="Philippine Salary & Payroll Pro"
        packageName="Payroll Calculator Pro"
        pricePhp={PAYROLL_PRICE_PHP}
        reason={unlockReason}
        perks={[
          'Unlimited employees & departments',
          'Batch clean unwatermarked payslips & register printouts',
          'Multi-sheet Excel (.xlsx), CSV & JSON backup/restore',
          '13th month accrual & editable SSS/PhilHealth/Pag-IBIG rates',
          'Server-verified offline HTML copy stamped with your email & order ID',
          'Lifetime web access across devices via Google sign-in',
        ]}
      />
    </div>
  );
}
