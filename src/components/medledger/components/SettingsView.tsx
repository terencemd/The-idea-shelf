import React, { useRef, useState } from 'react';
import { Check, Download, RotateCcw, Trash2, Upload } from 'lucide-react';
import { AppState, CompensationSummary2316, DoctorProfile, TaxRegime, TaxpayerType } from '../types/tax';
import { REGIME_LABELS } from '../lib/taxEngine';
import { downloadTextFile, formatTinInput } from '../lib/formatters';
import { parseBackupJson } from '../lib/storage';
import { PWAInstallButton } from './PWAInstallButton';
import { ConfirmDialog } from './ConfirmDialog';

interface SettingsViewProps {
  state: AppState;
  taxYear: number;
  onUpdateProfile: (profile: DoctorProfile) => void;
  onSaveComp2316: (entry: CompensationSummary2316) => void;
  onImportState: (newState: AppState) => void;
  onLoadSample: () => void;
  onClearAll: () => void;
  canExport?: boolean;
  onRequireUpgrade?: (reason: string) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  state,
  taxYear,
  onUpdateProfile,
  onSaveComp2316,
  onImportState,
  onLoadSample,
  onClearAll,
  canExport = true,
  onRequireUpgrade,
}) => {
  const [profile, setProfile] = useState<DoctorProfile>(state.profile);
  const [profileSaved, setProfileSaved] = useState(false);

  const existing2316 = state.comp2316.find((c) => c.taxYear === taxYear);
  const [compDraft, setCompDraft] = useState<CompensationSummary2316>(
    existing2316 || {
      taxYear,
      employerName: '',
      employerTin: '',
      grossCompensation: 0,
      nonTaxableBenefits: 0,
      mandatoryContributions: 0,
      taxWithheld2316: 0,
    }
  );
  const [compSaved, setCompSaved] = useState(false);
  const [importError, setImportError] = useState('');
  const [importSuccess, setImportSuccess] = useState('');
  const [confirmAction, setConfirmAction] = useState<'sample' | 'clear' | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    setProfile(state.profile);
  }, [state.profile]);

  React.useEffect(() => {
    const rec = state.comp2316.find((c) => c.taxYear === taxYear);
    setCompDraft(
      rec || {
        taxYear,
        employerName: '',
        employerTin: '',
        grossCompensation: 0,
        nonTaxableBenefits: 0,
        mandatoryContributions: 0,
        taxWithheld2316: 0,
      }
    );
  }, [state.comp2316, taxYear]);

  function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    onUpdateProfile(profile);
    setProfileSaved(true);
    setTimeout(() => setProfileSaved(false), 2500);
  }

  function handleSaveComp(e: React.FormEvent) {
    e.preventDefault();
    onSaveComp2316({ ...compDraft, taxYear });
    setCompSaved(true);
    setTimeout(() => setCompSaved(false), 2500);
  }

  function handleExportBackup() {
    if (!canExport) {
      onRequireUpgrade?.(
        'JSON backup export requires a full MedLedger license (PHP 1,199 one-time via QR Ph).'
      );
      return;
    }
    const json = JSON.stringify(state, null, 2);
    downloadTextFile(`MedLedger_PH_Backup_${new Date().toISOString().slice(0, 10)}.json`, json, 'application/json');
  }

  function handleFileImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError('');
    setImportSuccess('');
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = parseBackupJson(String(reader.result));
        onImportState(parsed);
        setImportSuccess('Backup restored successfully.');
      } catch (err) {
        setImportError(err instanceof Error ? err.message : 'Unable to parse backup JSON file.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  }

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Taxpayer Profile */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="pb-4 border-b border-slate-100">
          <h2 className="text-base font-semibold text-slate-900">Doctor &amp; BIR Registration Profile</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Stored strictly in this browser. Used to auto-fill BIR Form 1701Q, 2551Q, and 1701A/1701 worksheets.
          </p>
        </div>

        <form onSubmit={handleSaveProfile} className="mt-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Full Registered Name</label>
              <input
                type="text"
                value={profile.fullName}
                onChange={(e) => setProfile({ ...profile, fullName: e.target.value })}
                placeholder="Dr. Juan Dela Cruz, MD"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Medical Specialty</label>
              <input
                type="text"
                value={profile.specialty}
                onChange={(e) => setProfile({ ...profile, specialty: e.target.value })}
                placeholder="e.g. Pediatrics, Internal Medicine"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">TIN</label>
              <input
                type="text"
                value={profile.tin}
                onChange={(e) => setProfile({ ...profile, tin: formatTinInput(e.target.value) })}
                placeholder="000-000-000-000"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">RDO Code</label>
              <input
                type="text"
                maxLength={4}
                value={profile.rdoCode}
                onChange={(e) => setProfile({ ...profile, rdoCode: e.target.value.replace(/\D/g, '') })}
                placeholder="e.g. 033"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">ZIP Code</label>
              <input
                type="text"
                maxLength={5}
                value={profile.zipCode}
                onChange={(e) => setProfile({ ...profile, zipCode: e.target.value })}
                placeholder="1000"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Registered Clinic Address</label>
            <input
              type="text"
              value={profile.clinicAddress}
              onChange={(e) => setProfile({ ...profile, clinicAddress: e.target.value })}
              placeholder="Room / Suite, Building, Street, City"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Taxpayer Classification</label>
              <select
                value={profile.taxpayerType}
                onChange={(e) => setProfile({ ...profile, taxpayerType: e.target.value as TaxpayerType })}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15"
              >
                <option value="purely_professional">Purely Self-Employed / Professional</option>
                <option value="mixed_income">Mixed Income (Salary + Private Practice)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Active Tax Regime</label>
              <select
                value={profile.regime}
                onChange={(e) => setProfile({ ...profile, regime: e.target.value as TaxRegime })}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15"
              >
                {Object.entries(REGIME_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>{label}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-4 pt-1 border-t border-slate-100">
            <div className="flex flex-wrap items-center gap-6 pt-3">
              <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-900 cursor-pointer">
                <input
                  type="checkbox"
                  checked={profile.isVatRegistered}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setProfile({
                      ...profile,
                      isVatRegistered: checked,
                      vatPricingMode: profile.vatPricingMode || 'inclusive',
                      regime: checked && profile.regime === '8_percent' ? 'graduated_itemized' : profile.regime,
                    });
                  }}
                  className="h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-700"
                />
                Already VAT-Registered (12%)
              </label>

              {!profile.isVatRegistered && (
                <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={profile.has2551QExemption}
                    onChange={(e) => setProfile({ ...profile, has2551QExemption: e.target.checked })}
                    className="h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-700"
                  />
                  Exempt from 2551Q Percentage Tax
                </label>
              )}
            </div>

            {profile.isVatRegistered && (
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-slate-900">How are your logged Professional Fees entered?</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      VAT-registered doctors use Graduated Rates (OSD or Itemized) and file quarterly <strong>BIR Form 2550Q</strong> (monthly 2550M is abolished under TRAIN Law).
                    </p>
                  </div>
                  <div className="inline-flex items-center rounded-lg bg-slate-200/70 p-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => setProfile({ ...profile, vatPricingMode: 'inclusive' })}
                      className={`rounded-md px-3 py-1 text-xs font-medium whitespace-nowrap cursor-pointer ${
                        (profile.vatPricingMode || 'inclusive') === 'inclusive'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      VAT-Inclusive
                    </button>
                    <button
                      type="button"
                      onClick={() => setProfile({ ...profile, vatPricingMode: 'exclusive' })}
                      className={`rounded-md px-3 py-1 text-xs font-medium whitespace-nowrap cursor-pointer ${
                        profile.vatPricingMode === 'exclusive'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      VAT-Exclusive
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center gap-3 pt-3 border-t border-slate-100">
            <button
              type="submit"
              className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 transition-colors cursor-pointer"
            >
              Save Profile
            </button>
            {profileSaved && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                <Check className="h-3.5 w-3.5" /> Saved
              </span>
            )}
          </div>
        </form>
      </section>

      {/* Optional BIR Form 2316 Summary for Mixed-Income Doctors */}
      {profile.taxpayerType === 'mixed_income' && (
        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="pb-4 border-b border-slate-100">
            <h2 className="text-base font-semibold text-slate-900">BIR Form 2316 Summary ({taxYear})</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              For hospital-employed doctors filing Annual Form 1701. Combines compensation income with your private practice.
            </p>
          </div>

          <form onSubmit={handleSaveComp} className="mt-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Employer Name</label>
                <input
                  type="text"
                  value={compDraft.employerName}
                  onChange={(e) => setCompDraft({ ...compDraft, employerName: e.target.value })}
                  placeholder="e.g. Philippine General Hospital"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Employer TIN</label>
                <input
                  type="text"
                  value={compDraft.employerTin}
                  onChange={(e) => setCompDraft({ ...compDraft, employerTin: formatTinInput(e.target.value) })}
                  placeholder="000-000-000-000"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Gross Compensation</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={compDraft.grossCompensation || ''}
                  onChange={(e) => setCompDraft({ ...compDraft, grossCompensation: Number(e.target.value) })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono tabular-nums text-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Non-Taxable (13th Mo.)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={compDraft.nonTaxableBenefits || ''}
                  onChange={(e) => setCompDraft({ ...compDraft, nonTaxableBenefits: Number(e.target.value) })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono tabular-nums text-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">SSS / PhilHealth / HDMF</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={compDraft.mandatoryContributions || ''}
                  onChange={(e) => setCompDraft({ ...compDraft, mandatoryContributions: Number(e.target.value) })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono tabular-nums text-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Tax Withheld (2316)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={compDraft.taxWithheld2316 || ''}
                  onChange={(e) => setCompDraft({ ...compDraft, taxWithheld2316: Number(e.target.value) })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono tabular-nums text-slate-900"
                />
              </div>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="submit"
                className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 cursor-pointer"
              >
                Save Form 2316
              </button>
              {compSaved && (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                  <Check className="h-3.5 w-3.5" /> Saved
                </span>
              )}
            </div>
          </form>
        </section>
      )}

      {/* Offline Install + Backup */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-6">
        <div className="pb-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Install as Standalone Offline App</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Works without internet access. All computations and tax records remain on this device.
            </p>
          </div>
          <PWAInstallButton variant="panel" />
        </div>

        <div>
          <h3 className="text-sm font-semibold text-slate-900">Local Backup &amp; Data Management</h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Export a JSON snapshot regularly before clearing browser data or switching laptops.
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleExportBackup}
              className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-4 py-2 text-xs font-medium text-white hover:bg-teal-800 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              Export JSON Backup
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <Upload className="h-3.5 w-3.5" />
              Import Backup
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleFileImport}
              className="hidden"
            />

            <button
              type="button"
              onClick={() => setConfirmAction('sample')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Load Sample Ledger
            </button>

            <button
              type="button"
              onClick={() => setConfirmAction('clear')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-4 py-2 text-xs font-medium text-red-700 hover:bg-red-50 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear All Data
            </button>
          </div>

          {importError && <p className="mt-3 text-xs text-red-700">{importError}</p>}
          {importSuccess && <p className="mt-3 text-xs text-emerald-700">{importSuccess}</p>}
        </div>
      </section>

      <ConfirmDialog
        open={confirmAction === 'sample'}
        title="Load sample doctor ledger?"
        message="This will replace your current local entries with a realistic 2026 sample dataset for Dr. Clarissa M. Santos, MD."
        confirmLabel="Load Sample"
        onCancel={() => setConfirmAction(null)}
        onConfirm={() => {
          onLoadSample();
          setConfirmAction(null);
        }}
      />

      <ConfirmDialog
        open={confirmAction === 'clear'}
        title="Clear all local records?"
        message="This permanently removes your profile, income entries, expenses, Form 2307 certificates, and filing records from this browser. Export a backup first if needed."
        confirmLabel="Clear Everything"
        destructive
        onCancel={() => setConfirmAction(null)}
        onConfirm={() => {
          onClearAll();
          setConfirmAction(null);
        }}
      />
    </div>
  );
};
