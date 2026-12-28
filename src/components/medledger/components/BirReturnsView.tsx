import React, { useMemo, useState } from 'react';
import { Check, ClipboardPaste, Copy, Download, ExternalLink, Info, Printer } from 'lucide-react';
import { AppState, BirFormType, FilingRecord, FilingStatus, Quarter } from '../types/tax';
import {
  REGIME_LABELS,
  buildBirFormBoxes,
  computeAnnualSummary,
  computeYearQuarterlyBreakdown,
  generateDraftXml,
  generateSawtCsv,
} from '../lib/taxEngine';
import { parseBirConfirmationEmail } from '../lib/emailParser';
import { downloadTextFile, formatDateShort, formatPHP } from '../lib/formatters';

interface BirReturnsViewProps {
  state: AppState;
  taxYear: number;
  selectedForm: BirFormType;
  selectedPeriod: 'Q1' | 'Q2' | 'Q3' | 'Q4' | 'ANNUAL';
  onSelectForm: (form: BirFormType, period: 'Q1' | 'Q2' | 'Q3' | 'Q4' | 'ANNUAL') => void;
  onSaveFiling: (record: FilingRecord) => void;
  canExport?: boolean;
  onRequireUpgrade?: (reason: string) => void;
}

const EPAYMENT_CHANNELS = [
  { name: 'LandBank Link.BizPortal', url: 'https://www.lbp-eservices.com/egps/portal/index.jsp', desc: 'Zero or low fee bank & BancNet payments' },
  { name: 'DBP PayTax Online', url: 'https://www.dbppaytax.com/', desc: 'Authorized government bank payment channel' },
  { name: 'MyEG Philippines', url: 'https://www.myeg.ph/', desc: 'Supports GCash, Maya, cards, & e-wallets' },
  { name: 'BIR eBIRForms Portal', url: 'https://www.bir.gov.ph/ebirforms', desc: 'Official Offline eBIRForms Package download' },
];

export const BirReturnsView: React.FC<BirReturnsViewProps> = ({
  state,
  taxYear,
  selectedForm,
  selectedPeriod,
  onSelectForm,
  onSaveFiling,
  canExport = true,
  onRequireUpgrade,
}) => {
  const annual = useMemo(() => computeAnnualSummary(state, taxYear), [state, taxYear]);
  const quarterly = useMemo(() => computeYearQuarterlyBreakdown(state, taxYear), [state, taxYear]);
  const boxes = useMemo(
    () => buildBirFormBoxes(state, taxYear, selectedForm, selectedPeriod),
    [state, taxYear, selectedForm, selectedPeriod]
  );

  const filingId = `${taxYear}-${selectedForm}-${selectedPeriod}`;
  const existingFiling = state.filings.find((f) => f.id === filingId);

  const defaultPayable = useMemo(() => {
    if (selectedForm === '2550Q' && selectedPeriod !== 'ANNUAL') {
      const q = Number(selectedPeriod.replace('Q', ''));
      return quarterly.find((x) => x.quarter === q)?.netVatPayable2550Q ?? 0;
    }
    if (selectedForm === '2551Q' && selectedPeriod !== 'ANNUAL') {
      const q = Number(selectedPeriod.replace('Q', ''));
      return quarterly.find((x) => x.quarter === q)?.percentageTax2551QDue ?? 0;
    }
    if (selectedForm === '1701Q' && selectedPeriod !== 'ANNUAL') {
      const q = Number(selectedPeriod.replace('Q', ''));
      return quarterly.find((x) => x.quarter === q)?.quarterlyIncomeTaxPayable ?? 0;
    }
    return annual.finalAnnualIncomeTaxPayable;
  }, [selectedForm, selectedPeriod, quarterly, annual]);

  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [status, setStatus] = useState<FilingStatus>(existingFiling?.status || 'upcoming');
  const [amountPaid, setAmountPaid] = useState<number>(existingFiling?.amountPaid ?? Math.round(defaultPayable * 100) / 100);
  const [dateFiled, setDateFiled] = useState(existingFiling?.dateFiled || new Date().toISOString().slice(0, 10));
  const [birConfirmationNo, setBirConfirmationNo] = useState(existingFiling?.birConfirmationNo || '');
  const [paymentChannel, setPaymentChannel] = useState(existingFiling?.paymentChannel || 'GCash / Maya');
  const [paymentRef, setPaymentRef] = useState(existingFiling?.paymentRef || '');
  const [notes, setNotes] = useState(existingFiling?.notes || '');
  const [savedToast, setSavedToast] = useState(false);
  const [pasteOpen, setPasteOpen] = useState(false);
  const [rawEmailText, setRawEmailText] = useState('');
  const [parseFeedback, setParseFeedback] = useState('');
  const pendingParsedRef = React.useRef<ReturnType<typeof parseBirConfirmationEmail> | null>(null);

  // Sync form editor whenever switching form/period (unless carrying freshly extracted email values)
  React.useEffect(() => {
    const rec = state.filings.find((f) => f.id === filingId);
    const parsed = pendingParsedRef.current;
    pendingParsedRef.current = null;
    if (parsed) {
      setStatus(parsed.status || rec?.status || 'filed');
      setAmountPaid(parsed.amountPaid !== undefined ? parsed.amountPaid : (rec?.amountPaid ?? Math.round(defaultPayable * 100) / 100));
      setDateFiled(parsed.dateFiled || rec?.dateFiled || new Date().toISOString().slice(0, 10));
      setBirConfirmationNo(parsed.birConfirmationNo || rec?.birConfirmationNo || '');
      setPaymentChannel(parsed.paymentChannel || rec?.paymentChannel || 'GCash / Maya');
      setPaymentRef(parsed.paymentRef || rec?.paymentRef || '');
      setNotes(rec?.notes || '');
      setSavedToast(false);
      return;
    }
    setStatus(rec?.status || 'upcoming');
    setAmountPaid(rec?.amountPaid ?? Math.round(defaultPayable * 100) / 100);
    setDateFiled(rec?.dateFiled || new Date().toISOString().slice(0, 10));
    setBirConfirmationNo(rec?.birConfirmationNo || '');
    setPaymentChannel(rec?.paymentChannel || 'GCash / Maya');
    setPaymentRef(rec?.paymentRef || '');
    setNotes(rec?.notes || '');
    setSavedToast(false);
  }, [filingId, state.filings, defaultPayable]);

  function copyValue(key: string, text: string) {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopiedKey(key);
    setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1500);
  }

  function handleCopyAll() {
    const text = boxes.map((b) => `${b.item} (${b.label}): ${b.copyValue}`).join('\n');
    copyValue('ALL', text);
  }

  function handleDownloadXml() {
    if (!canExport) {
      onRequireUpgrade?.(
        'eBIRForms XML draft downloads require a full MedLedger license (PHP 1,199 one-time via QR Ph).'
      );
      return;
    }
    const xml = generateDraftXml(state, taxYear, selectedForm, selectedPeriod);
    downloadTextFile(`MedLedger_${selectedForm}_${taxYear}_${selectedPeriod}_Draft.xml`, xml, 'application/xml;charset=utf-8;');
  }

  function handleDownloadSawt() {
    if (!canExport) {
      onRequireUpgrade?.(
        'SAWT 2307 CSV exports require a full MedLedger license (PHP 1,199 one-time via QR Ph).'
      );
      return;
    }
    const q: Quarter | 'ALL' = selectedPeriod === 'ANNUAL' ? 'ALL' : (Number(selectedPeriod.replace('Q', '')) as Quarter);
    const csv = generateSawtCsv(state.certificates2307, state.profile.tin, taxYear, q);
    downloadTextFile(`MedLedger_SAWT_2307_${taxYear}_${selectedPeriod}.csv`, csv);
  }

  function handleSaveRecord(e: React.FormEvent) {
    e.preventDefault();
    onSaveFiling({
      id: filingId,
      taxYear,
      form: selectedForm,
      period: selectedPeriod,
      status,
      amountPaid: Math.max(0, Number(amountPaid) || 0),
      dateFiled: dateFiled || undefined,
      datePaid: status === 'paid' ? dateFiled || undefined : undefined,
      birConfirmationNo: birConfirmationNo.trim() || undefined,
      paymentChannel: paymentChannel.trim() || undefined,
      paymentRef: paymentRef.trim() || undefined,
      notes: notes.trim() || undefined,
    });
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 3000);
  }

  function handleExtractEmail() {
    const parsed = parseBirConfirmationEmail(rawEmailText);
    if (parsed.matchedFields.length === 0) {
      setParseFeedback('No BIR confirmation fields detected. Try pasting the full email body or receipt text.');
      return;
    }

    // If the email explicitly names a different form/period, jump to it and preserve parsed fields
    if (parsed.form && parsed.period) {
      const normalizedPeriod = parsed.form === '1701A' || parsed.form === '1701' ? 'ANNUAL' : parsed.period;
      if (parsed.form !== selectedForm || normalizedPeriod !== selectedPeriod) {
        pendingParsedRef.current = parsed;
        onSelectForm(parsed.form, normalizedPeriod);
        setParseFeedback(`Switched to ${parsed.form} (${normalizedPeriod}) & extracted: ${parsed.matchedFields.join(' · ')}. Review and click Save Filing Record.`);
        return;
      }
    }

    if (parsed.status) setStatus(parsed.status);
    if (parsed.dateFiled) setDateFiled(parsed.dateFiled);
    if (parsed.birConfirmationNo) setBirConfirmationNo(parsed.birConfirmationNo);
    if (parsed.paymentChannel) setPaymentChannel(parsed.paymentChannel);
    if (parsed.paymentRef) setPaymentRef(parsed.paymentRef);
    if (parsed.amountPaid !== undefined) setAmountPaid(parsed.amountPaid);

    setParseFeedback(`Extracted: ${parsed.matchedFields.join(' · ')}. Review and click Save Filing Record.`);
  }

  const annualFormChoice = annual.recommendedAnnualForm;

  return (
    <div className="space-y-6">
      {/* Honest BIR Automatic Filing Transparency Notice */}
      <section className="no-print rounded-xl border border-slate-200 bg-white p-5 flex items-start gap-3">
        <Info className="h-4 w-4 text-teal-700 mt-0.5 shrink-0" aria-hidden="true" />
        <div className="text-xs leading-relaxed text-slate-600">
          <p className="font-semibold text-slate-900">About direct automatic filing to BIR</p>
          <p className="mt-1">
            The BIR does not provide a public API for standalone or offline apps to auto-submit forms 1701Q, 2551Q, or 1701A/1701 directly — only accredited Tax Software Providers (TSPs) or the official Offline eBIRForms Package may transmit returns. MedLedger PH automates every step up to submission: cumulative math, exact BIR box mapping, one-click value copy, XML draft archiving, Form 2307 SAWT CSV export, and printable worksheets.
          </p>
        </div>
      </section>

      {/* Form & Period Selector */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-lg bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => onSelectForm('1701Q', selectedPeriod === 'ANNUAL' || selectedPeriod === 'Q4' ? 'Q1' : selectedPeriod)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer ${
                selectedForm === '1701Q' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              1701Q (Quarterly IT)
            </button>
            <button
              type="button"
              onClick={() =>
                onSelectForm(
                  state.profile.isVatRegistered ? '2550Q' : '2551Q',
                  selectedPeriod === 'ANNUAL' ? 'Q1' : selectedPeriod
                )
              }
              className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer ${
                selectedForm === '2550Q' || selectedForm === '2551Q'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {state.profile.isVatRegistered ? '2550Q (12% VAT)' : '2551Q (3% Pct.)'}
            </button>
            <button
              type="button"
              onClick={() => onSelectForm(annualFormChoice, 'ANNUAL')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer ${
                selectedForm === '1701A' || selectedForm === '1701' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {annualFormChoice} (Annual)
            </button>
          </div>

          {selectedForm === '1701Q' && (
            <div className="inline-flex items-center rounded-lg bg-slate-100 p-1">
              {(['Q1', 'Q2', 'Q3'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => onSelectForm('1701Q', p)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer ${
                    selectedPeriod === p ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          )}

          {(selectedForm === '2551Q' || selectedForm === '2550Q') && (
            <div className="inline-flex items-center rounded-lg bg-slate-100 p-1">
              {(['Q1', 'Q2', 'Q3', 'Q4'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => onSelectForm(selectedForm, p)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer ${
                    selectedPeriod === p ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopyAll}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
          >
            {copiedKey === 'ALL' ? <Check className="h-3.5 w-3.5 text-emerald-700" /> : <Copy className="h-3.5 w-3.5" />}
            {copiedKey === 'ALL' ? 'Copied' : 'Copy All Fields'}
          </button>
          <button
            type="button"
            onClick={handleDownloadSawt}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            SAWT CSV
          </button>
          <button
            type="button"
            onClick={handleDownloadXml}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            XML Draft
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-teal-800 whitespace-nowrap cursor-pointer"
          >
            <Printer className="h-3.5 w-3.5" />
            Print / PDF
          </button>
        </div>
      </div>

      {/* Main Split: Printable Box Sheet + Filing Log */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <section className="print-sheet lg:col-span-2 rounded-xl border border-slate-200 bg-white overflow-hidden">
          {!canExport && (
            <div className="hidden print:block border-b border-amber-300 bg-amber-50 px-6 py-2 text-[11px] font-semibold uppercase tracking-wider text-amber-900">
              MedLedger PH — Free Trial Print Preview · Unlock full license (PHP 1,199) at The Idea Shelf
            </div>
          )}
          <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                BIR Form {selectedForm} Worksheet · {selectedPeriod} {taxYear}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                {REGIME_LABELS[state.profile.regime]} · Ready for entry into Offline eBIRForms Package
              </p>
            </div>
            <span className="font-mono text-xs text-slate-500">TIN {state.profile.tin || 'Not configured'}</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-medium text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-6 py-2.5 w-36">BIR Box / Item</th>
                  <th className="px-4 py-2.5">Field Description</th>
                  <th className="px-4 py-2.5 text-right">Value to Enter</th>
                  <th className="no-print px-5 py-2.5 text-right w-16">Copy</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {boxes.map((box) => (
                  <tr key={`${box.item}-${box.label}`} className={box.highlight ? 'bg-teal-50/60' : 'hover:bg-slate-50/60'}>
                    <td className="px-6 py-3 font-mono text-xs text-slate-600 whitespace-nowrap">{box.item}</td>
                    <td className="px-4 py-3">
                      <p className={`text-xs ${box.highlight ? 'font-semibold text-slate-900' : 'text-slate-700'}`}>
                        {box.label}
                      </p>
                      {box.note && <p className="text-[11px] text-amber-800 mt-0.5">{box.note}</p>}
                    </td>
                    <td
                      className={`px-4 py-3 text-right font-mono tabular-nums whitespace-nowrap ${
                        box.highlight ? 'text-sm font-semibold text-teal-800' : 'text-xs text-slate-900'
                      }`}
                    >
                      {box.value}
                    </td>
                    <td className="no-print px-5 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => copyValue(box.item, box.copyValue)}
                        className="inline-flex items-center justify-center rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                        aria-label={`Copy ${box.item}`}
                      >
                        {copiedKey === box.item ? (
                          <Check className="h-3.5 w-3.5 text-emerald-700" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Right column: Filing Tracker + 3-Step Submission Guide */}
        <div className="no-print space-y-6">
          <section className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">Record Filing &amp; Payment</h3>
                <p className="mt-1 text-xs text-slate-500">
                  Logging paid 1701Q amounts automatically deducts them from later quarterly and annual returns.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setPasteOpen((o) => !o);
                  setParseFeedback('');
                }}
                className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-teal-700 hover:bg-teal-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ClipboardPaste className="h-3 w-3" aria-hidden="true" />
                {pasteOpen ? 'Hide Paste' : 'Paste Email'}
              </button>
            </div>

            {pasteOpen && (
              <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50/70 p-3 space-y-2">
                <label htmlFor="bir-email-paste" className="block text-[11px] font-medium text-slate-700">
                  Paste raw BIR confirmation email or GCash/Maya/LandBank receipt text
                </label>
                <textarea
                  id="bir-email-paste"
                  rows={4}
                  value={rawEmailText}
                  onChange={(e) => setRawEmailText(e.target.value)}
                  placeholder="Example: Your return (1701Q, Q4 2026) has been received. Confirmation #: TRRC-2026-Q4-48219. Amount Paid: PHP 10,431.00 via GCash. Ref #: GC-8841920."
                  className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15"
                />
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={handleExtractEmail}
                    disabled={!rawEmailText.trim()}
                    className="rounded-md bg-teal-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-teal-800 disabled:opacity-40 cursor-pointer"
                  >
                    Extract Details
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRawEmailText('');
                      setParseFeedback('');
                    }}
                    className="text-xs text-slate-500 hover:text-slate-800 cursor-pointer"
                  >
                    Clear
                  </button>
                </div>
                {parseFeedback && (
                  <p className="text-[11px] leading-snug text-teal-800">{parseFeedback}</p>
                )}
              </div>
            )}

            <form onSubmit={handleSaveRecord} className="mt-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Status</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as FilingStatus)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15"
                  >
                    <option value="upcoming">Upcoming</option>
                    <option value="prepared">Prepared</option>
                    <option value="filed">Filed (Email Recv’d)</option>
                    <option value="paid">Paid &amp; Complete</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Date Filed</label>
                  <input
                    type="date"
                    value={dateFiled}
                    onChange={(e) => setDateFiled(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-2.5 py-2 text-xs text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Actual Amount Paid (PHP)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={amountPaid}
                  onChange={(e) => setAmountPaid(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-mono tabular-nums text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">BIR Email Confirmation #</label>
                <input
                  type="text"
                  value={birConfirmationNo}
                  onChange={(e) => setBirConfirmationNo(e.target.value)}
                  placeholder="e.g. TRRC-2026-Q4-..."
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-mono text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Payment Channel</label>
                  <input
                    type="text"
                    value={paymentChannel}
                    onChange={(e) => setPaymentChannel(e.target.value)}
                    placeholder="GCash / LandBank"
                    className="w-full rounded-lg border border-slate-200 px-2.5 py-2 text-xs text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Payment Ref #</label>
                  <input
                    type="text"
                    value={paymentRef}
                    onChange={(e) => setPaymentRef(e.target.value)}
                    placeholder="Ref / OR #"
                    className="w-full rounded-lg border border-slate-200 px-2.5 py-2 text-xs font-mono text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Notes</label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Optional filing remark"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15"
                />
              </div>

              <button
                type="submit"
                className="w-full rounded-lg bg-slate-900 py-2 text-xs font-medium text-white hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Save Filing Record
              </button>

              {savedToast && (
                <p className="text-center text-xs font-medium text-emerald-700">
                  Saved to local filing log.
                </p>
              )}
            </form>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-5">
            <h3 className="text-sm font-semibold text-slate-900">3-Step eBIRForms Checklist</h3>
            <ol className="mt-3 space-y-2 text-xs text-slate-600 list-decimal list-inside leading-relaxed">
              <li>Open the official <strong>Offline eBIRForms Package</strong> and select Form <strong>{selectedForm}</strong>.</li>
              <li>Copy each box value from the worksheet above, click <strong>Validate</strong>, then click <strong>Submit / Final Copy</strong>.</li>
              <li>Save the BIR email confirmation and pay tax due (if any) via an authorized ePayment channel below.</li>
            </ol>

            <div className="mt-4 pt-4 border-t border-slate-100 space-y-2">
              {EPAYMENT_CHANNELS.map((ch) => (
                <a
                  key={ch.name}
                  href={ch.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-start justify-between gap-2 text-xs group"
                >
                  <div>
                    <span className="font-medium text-slate-800 group-hover:text-teal-700">{ch.name}</span>
                    <span className="block text-[11px] text-slate-500">{ch.desc}</span>
                  </div>
                  <ExternalLink className="h-3.5 w-3.5 text-slate-400 group-hover:text-teal-700 shrink-0 mt-0.5" aria-hidden="true" />
                </a>
              ))}
            </div>
          </section>
        </div>
      </div>

      {/* Saved Filing History */}
      {state.filings.filter((f) => f.taxYear === taxYear).length > 0 && (
        <section className="no-print rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="px-6 py-3.5 border-b border-slate-200">
            <h3 className="text-sm font-semibold text-slate-900">Logged Filing History ({taxYear})</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-6 py-2.5 font-medium">Return</th>
                  <th className="px-4 py-2.5 font-medium">Status</th>
                  <th className="px-4 py-2.5 font-medium">Date Filed</th>
                  <th className="px-4 py-2.5 font-medium">Confirmation #</th>
                  <th className="px-4 py-2.5 font-medium">Channel</th>
                  <th className="px-6 py-2.5 font-medium text-right">Amount Paid</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {state.filings
                  .filter((f) => f.taxYear === taxYear)
                  .map((f) => (
                    <tr key={f.id} className="hover:bg-slate-50/60">
                      <td className="px-6 py-3 font-mono font-medium text-slate-900">
                        {f.form} · {f.period}
                      </td>
                      <td className="px-4 py-3 capitalize font-medium text-slate-700">{f.status}</td>
                      <td className="px-4 py-3 font-mono text-slate-600 tabular-nums">{f.dateFiled ? formatDateShort(f.dateFiled) : '—'}</td>
                      <td className="px-4 py-3 font-mono text-slate-700">{f.birConfirmationNo || '—'}</td>
                      <td className="px-4 py-3 text-slate-600">{f.paymentChannel || '—'}</td>
                      <td className="px-6 py-3 text-right font-mono tabular-nums font-medium text-slate-900">{formatPHP(f.amountPaid)}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
};
