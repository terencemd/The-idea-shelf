import { useEffect, useMemo, useState } from 'react';
import JSZip from 'jszip';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Download,
  Lock,
  Monitor,
  QrCode,
  RotateCcw,
  Smartphone,
  Sparkles,
  X,
} from 'lucide-react';
import {
  ADMIN_EMAIL,
  addDoc,
  collection,
  db,
  doc,
  getDoc,
  handleFirestoreError,
  OperationType,
  type User,
} from '../../lib/firebase';
import type { ProductEntitlement, QrPhConfig } from '../../lib/types';
import { TEMPLATE_META, type TemplateCustomization, type TemplateId } from './types';
import { generateTemplateHtml, generateTemplateReadme } from './templateGenerators';

interface TemplateStudioAppProps {
  initialTemplateId: TemplateId;
  user: User | null;
  onSignIn: () => void;
  onBack: () => void;
  onSelectTemplate?: (id: TemplateId) => void;
}

const ONE_TIME_DOWNLOAD_STORAGE_KEY = 'tis_template_downloaded_v1';

const ACCENT_PRESETS: Record<TemplateId, string[]> = {
  'clinic-website-template': ['#0B4F4A', '#17243B', '#1D4ED8', '#3F6212'],
  'airbnb-website-template': ['#9A4D2E', '#2F4858', '#5B4B3A', '#1E3A5F'],
  'dental-studio-template': ['#2A6F72', '#3B5998', '#4A6B5D', '#6D4C7D'],
};

function loadDownloadedMap(): Record<string, string> {
  try {
    const raw = localStorage.getItem(ONE_TIME_DOWNLOAD_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, string>) : {};
  } catch {
    return {};
  }
}

function saveDownloadedMap(next: Record<string, string>) {
  try {
    localStorage.setItem(ONE_TIME_DOWNLOAD_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
}

export function TemplateStudioApp({
  initialTemplateId,
  user,
  onSignIn,
  onBack,
  onSelectTemplate,
}: TemplateStudioAppProps) {
  const [templateId, setTemplateId] = useState<TemplateId>(initialTemplateId);
  const [customByTemplate, setCustomByTemplate] = useState<Record<TemplateId, TemplateCustomization>>({
    'clinic-website-template': { ...TEMPLATE_META['clinic-website-template'].defaults },
    'airbnb-website-template': { ...TEMPLATE_META['airbnb-website-template'].defaults },
    'dental-studio-template': { ...TEMPLATE_META['dental-studio-template'].defaults },
  });
  const [viewport, setViewport] = useState<'desktop' | 'mobile'>('desktop');
  const [entitlement, setEntitlement] = useState<ProductEntitlement | null>(null);
  const [downloadedMap, setDownloadedMap] = useState<Record<string, string>>(() => loadDownloadedMap());
  const [notice, setNotice] = useState<string | null>(null);
  const [busyDownload, setBusyDownload] = useState(false);

  // Unlock modal state
  const [unlockOpen, setUnlockOpen] = useState(false);
  const [qrConfig, setQrConfig] = useState<QrPhConfig | null>(null);
  const [orderRef, setOrderRef] = useState('');
  const [referenceNumber, setReferenceNumber] = useState('');
  const [senderName, setSenderName] = useState('');
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const [orderError, setOrderError] = useState<string | null>(null);

  useEffect(() => {
    setTemplateId(initialTemplateId);
  }, [initialTemplateId]);

  const meta = TEMPLATE_META[templateId];
  const custom = customByTemplate[templateId];
  const isOwner = Boolean(user?.email && user.email.toLowerCase() === ADMIN_EMAIL.toLowerCase());
  const isLicensed = isOwner || entitlement?.status === 'active';
  const downloadKey = `${user?.uid || 'guest'}_${templateId}`;
  const alreadyDownloadedAt = downloadedMap[downloadKey];

  useEffect(() => {
    let cancelled = false;
    if (!user) {
      setEntitlement(null);
      return;
    }
    getDoc(doc(db, 'productEntitlements', `${user.uid}_${templateId}`))
      .then((snap) => {
        if (cancelled) return;
        if (snap.exists()) {
          const data = snap.data() as ProductEntitlement;
          setEntitlement(data.status === 'active' ? data : null);
        } else {
          setEntitlement(null);
        }
      })
      .catch(() => {
        if (!cancelled) setEntitlement(null);
      });
    return () => {
      cancelled = true;
    };
  }, [user, templateId]);

  const previewHtml = useMemo(
    () =>
      generateTemplateHtml(templateId, custom, {
        licensedTo: user?.email || undefined,
        orderRef: entitlement?.orderRef || (isOwner ? 'OWNER-PREVIEW' : undefined),
      }),
    [templateId, custom, user?.email, entitlement?.orderRef, isOwner]
  );

  function updateCustom(patch: Partial<TemplateCustomization>) {
    setCustomByTemplate((prev) => ({
      ...prev,
      [templateId]: { ...prev[templateId], ...patch },
    }));
  }

  function switchTemplate(next: TemplateId) {
    setTemplateId(next);
    onSelectTemplate?.(next);
    setNotice(null);
  }

  function openUnlockModal() {
    setUnlockOpen(true);
    setSubmittedRef(null);
    setOrderError(null);
    setReferenceNumber('');
    getDoc(doc(db, 'siteConfig', 'qrph'))
      .then((snap) => setQrConfig(snap.exists() ? (snap.data() as QrPhConfig) : null))
      .catch(() => setQrConfig(null));

    if (user) {
      fetch('/api/payments/qrph/reference', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ packageId: templateId }),
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (d?.orderRef) setOrderRef(d.orderRef);
        })
        .catch(() => setOrderRef(`TIS-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`));
    } else {
      setOrderRef(`TIS-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`);
    }
  }

  async function handleSubmitQrOrder(e: React.FormEvent) {
    e.preventDefault();
    if (!user) {
      onSignIn();
      return;
    }
    if (!referenceNumber.trim()) {
      setOrderError('Please enter your GCash / Maya / Bank QR Ph reference number.');
      return;
    }
    setSubmittingOrder(true);
    setOrderError(null);
    try {
      const refCode = orderRef || `TIS-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
      await addDoc(collection(db, 'paymentOrders'), {
        orderRef: refCode,
        userId: user.uid,
        userEmail: user.email || '',
        packageId: templateId,
        packageName: `${meta.title} (One-Time Download)`,
        amountPhp: meta.pricePhp,
        credits: 0,
        paymentMethod: 'qrph',
        referenceNumber: referenceNumber.trim(),
        senderName: senderName.trim() || user.displayName || '',
        status: 'pending_verification',
        createdAt: new Date().toISOString(),
      });
      setSubmittedRef(refCode);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'paymentOrders');
      setOrderError('Could not submit order. Please try again.');
    } finally {
      setSubmittingOrder(false);
    }
  }

  async function handleOneTimeDownload() {
    if (!isLicensed) {
      openUnlockModal();
      return;
    }
    if (alreadyDownloadedAt && !isOwner) {
      setNotice(`One-time download already redeemed on ${new Date(alreadyDownloadedAt).toLocaleDateString()}.`);
      return;
    }
    setBusyDownload(true);
    try {
      const zip = new JSZip();
      zip.file('index.html', previewHtml);
      zip.file('README.md', generateTemplateReadme(templateId, custom));
      const blob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${meta.filenameSlug}.zip`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      if (!isOwner) {
        const next = { ...downloadedMap, [downloadKey]: new Date().toISOString() };
        setDownloadedMap(next);
        saveDownloadedMap(next);
      }
      setNotice(`Downloaded ${meta.filenameSlug}.zip (index.html + README.md).`);
    } catch {
      setNotice('Could not generate template ZIP package.');
    } finally {
      setBusyDownload(false);
    }
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#FBF9F4] dark:bg-[#0D1420] text-[#17243B] dark:text-slate-100">
      {/* Studio Top Bar */}
      <div className="border-b border-[#E4DAC7] dark:border-slate-800 bg-white/95 dark:bg-[#111928]/95 backdrop-blur-sm sticky top-16 z-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4DAC7] dark:border-slate-700 px-3 py-1.5 text-xs font-semibold hover:bg-[#F5EFE2] dark:hover:bg-slate-800 cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back
            </button>

            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(TEMPLATE_META) as TemplateId[]).map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => switchTemplate(id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    templateId === id
                      ? 'bg-[#17243B] text-white dark:bg-[#147D78]'
                      : 'border border-[#E4DAC7] dark:border-slate-700 text-[#475467] dark:text-slate-300 hover:bg-[#F5EFE2] dark:hover:bg-slate-800'
                  }`}
                >
                  {TEMPLATE_META[id].title.replace(' Website Template', '')}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-lg border border-[#E4DAC7] dark:border-slate-700 p-0.5 bg-[#FBF9F4] dark:bg-slate-900">
              <button
                type="button"
                onClick={() => setViewport('desktop')}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer ${
                  viewport === 'desktop' ? 'bg-white dark:bg-slate-800 shadow-xs text-[#17243B] dark:text-white' : 'text-[#5F6878]'
                }`}
              >
                <Monitor className="h-3.5 w-3.5" />
                Desktop
              </button>
              <button
                type="button"
                onClick={() => setViewport('mobile')}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer ${
                  viewport === 'mobile' ? 'bg-white dark:bg-slate-800 shadow-xs text-[#17243B] dark:text-white' : 'text-[#5F6878]'
                }`}
              >
                <Smartphone className="h-3.5 w-3.5" />
                Mobile
              </button>
            </div>

            <button
              type="button"
              disabled={busyDownload || (Boolean(alreadyDownloadedAt) && !isOwner)}
              onClick={handleOneTimeDownload}
              className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold text-white transition-colors cursor-pointer disabled:opacity-50 ${
                isLicensed ? 'bg-[#147D78] hover:bg-[#0F5C59]' : 'bg-[#17243B] hover:opacity-90'
              }`}
            >
              {isLicensed ? <Download className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
              {alreadyDownloadedAt && !isOwner
                ? 'One-Time Download Used'
                : isLicensed
                  ? busyDownload
                    ? 'Packaging ZIP...'
                    : 'Download Template (.zip)'
                  : `Unlock One-Time Download (PHP ${meta.pricePhp.toLocaleString()})`}
            </button>
          </div>
        </div>
      </div>

      {notice && (
        <div className="mx-auto max-w-7xl px-4 sm:px-6 pt-4">
          <div className="rounded-lg border border-[#147D78]/35 bg-[#E1F3F2] dark:bg-[#147D78]/20 px-4 py-2.5 text-xs font-medium text-[#0F5C59] dark:text-[#A6E3DF] flex items-center justify-between">
            <span>{notice}</span>
            <button type="button" onClick={() => setNotice(null)} className="underline ml-4 cursor-pointer">
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Main Split: Customizer + Live Preview */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-[340px_minmax(0,1fr)] gap-6 items-start">
        <aside className="rounded-2xl border border-[#E4DAC7] dark:border-slate-800 bg-white dark:bg-[#131C2D] p-5 space-y-5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-[#147D78]">
                <Sparkles className="h-3.5 w-3.5" />
                Live Customizer
              </span>
              <button
                type="button"
                onClick={() => updateCustom({ ...meta.defaults })}
                className="inline-flex items-center gap-1 text-xs text-[#5F6878] hover:text-[#17243B] dark:hover:text-white cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
                Reset
              </button>
            </div>
            <h1 className="mt-1 font-serif text-xl font-semibold">{meta.title}</h1>
            <p className="mt-1 text-xs text-[#5F6878] dark:text-slate-400">{meta.subtitle}</p>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <label className="block font-semibold mb-1">Brand / Property / Clinic Name</label>
              <input
                type="text"
                value={custom.brandName}
                onChange={(e) => updateCustom({ brandName: e.target.value })}
                className="w-full rounded-lg border border-[#E4DAC7] dark:border-slate-700 bg-[#FBF9F4] dark:bg-slate-900 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block font-semibold mb-1">Tagline / Intro</label>
              <textarea
                rows={2}
                value={custom.tagline}
                onChange={(e) => updateCustom({ tagline: e.target.value })}
                className="w-full rounded-lg border border-[#E4DAC7] dark:border-slate-700 bg-[#FBF9F4] dark:bg-slate-900 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block font-semibold mb-1">Address / Location</label>
              <input
                type="text"
                value={custom.location}
                onChange={(e) => updateCustom({ location: e.target.value })}
                className="w-full rounded-lg border border-[#E4DAC7] dark:border-slate-700 bg-[#FBF9F4] dark:bg-slate-900 px-3 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
              <div>
                <label className="block font-semibold mb-1">Phone / Viber / WhatsApp</label>
                <input
                  type="text"
                  value={custom.phone}
                  onChange={(e) => updateCustom({ phone: e.target.value })}
                  className="w-full rounded-lg border border-[#E4DAC7] dark:border-slate-700 bg-[#FBF9F4] dark:bg-slate-900 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Email</label>
                <input
                  type="email"
                  value={custom.email}
                  onChange={(e) => updateCustom({ email: e.target.value })}
                  className="w-full rounded-lg border border-[#E4DAC7] dark:border-slate-700 bg-[#FBF9F4] dark:bg-slate-900 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold mb-1">Primary CTA Button Label</label>
              <input
                type="text"
                value={custom.primaryCta}
                onChange={(e) => updateCustom({ primaryCta: e.target.value })}
                className="w-full rounded-lg border border-[#E4DAC7] dark:border-slate-700 bg-[#FBF9F4] dark:bg-slate-900 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block font-semibold mb-1.5">Accent Color</label>
              <div className="flex items-center gap-2">
                {ACCENT_PRESETS[templateId].map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => updateCustom({ accentColor: hex })}
                    className={`h-7 w-7 rounded-full border-2 cursor-pointer ${
                      custom.accentColor.toLowerCase() === hex.toLowerCase()
                        ? 'border-[#17243B] dark:border-white scale-110'
                        : 'border-transparent'
                    }`}
                    style={{ backgroundColor: hex }}
                    aria-label={`Select color ${hex}`}
                  />
                ))}
                <input
                  type="color"
                  value={custom.accentColor}
                  onChange={(e) => updateCustom({ accentColor: e.target.value })}
                  className="h-7 w-9 rounded border border-[#E4DAC7] cursor-pointer"
                  aria-label="Custom accent color"
                />
              </div>
            </div>
          </div>

          <div className="border-t border-[#E4DAC7] dark:border-slate-800 pt-4">
            <p className="text-xs font-semibold mb-2">Included in One-Time ZIP</p>
            <ul className="space-y-1.5 text-xs text-[#475467] dark:text-slate-300">
              {meta.sections.map((s) => (
                <li key={s} className="flex items-start gap-2">
                  <Check className="h-3.5 w-3.5 text-[#147D78] shrink-0 mt-0.5" />
                  <span>{s}</span>
                </li>
              ))}
            </ul>
          </div>
        </aside>

        {/* Live Iframe Preview */}
        <section className="rounded-2xl border border-[#E4DAC7] dark:border-slate-800 bg-[#EFECE5] dark:bg-slate-900 p-3 sm:p-5">
          <div className="mb-3 flex items-center justify-between text-xs text-[#5F6878] dark:text-slate-400">
            <span>Interactive Preview · All buttons, tabs, lightboxes, and forms work live</span>
            <span className="font-mono">{viewport === 'desktop' ? '100% Desktop' : '390px Mobile'}</span>
          </div>
          <div className="flex justify-center">
            <iframe
              title={`${meta.title} Preview`}
              srcDoc={previewHtml}
              className={`bg-white rounded-xl border border-[#E4DAC7] shadow-sm transition-all duration-200 ${
                viewport === 'mobile' ? 'w-[390px] h-[740px]' : 'w-full h-[760px]'
              }`}
            />
          </div>
        </section>
      </div>

      {/* One-Time QR Ph Unlock Modal */}
      {unlockOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Unlock One-Time Template Download">
          <div className="w-full max-w-md rounded-2xl border border-[#E4DAC7] dark:border-slate-700 bg-white dark:bg-[#131C2D] p-6 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-serif text-xl font-semibold">Unlock One-Time Template Download</h2>
                <p className="text-xs text-[#5F6878] dark:text-slate-400 mt-1">
                  {meta.title} · One-time payment of <strong>PHP {meta.pricePhp.toLocaleString()}</strong> (no subscription).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setUnlockOpen(false)}
                className="rounded-lg p-1 text-[#5F6878] hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {submittedRef ? (
              <div className="mt-5 rounded-xl border border-[#147D78]/35 bg-[#E1F3F2] dark:bg-[#147D78]/20 p-4 text-xs space-y-2">
                <div className="flex items-center gap-2 font-semibold text-[#0F5C59] dark:text-[#A6E3DF]">
                  <CheckCircle2 className="h-4 w-4" />
                  Order Submitted ({submittedRef})
                </div>
                <p className="text-[#475467] dark:text-slate-300">
                  Once verified in Admin, your one-time ZIP download unlocks automatically under your account.
                </p>
              </div>
            ) : !user ? (
              <div className="mt-5 space-y-3 text-xs">
                <p className="text-[#475467] dark:text-slate-300">
                  Sign in with Google to link your one-time template license and download your customized ZIP package.
                </p>
                <button
                  type="button"
                  onClick={onSignIn}
                  className="w-full rounded-lg bg-[#147D78] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0F5C59] cursor-pointer"
                >
                  Sign In with Google
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmitQrOrder} className="mt-4 space-y-3 text-xs">
                {qrConfig?.qrImageDataUrl ? (
                  <div className="rounded-xl border border-[#E4DAC7] dark:border-slate-700 p-3 text-center bg-[#FBF9F4] dark:bg-slate-900">
                    <img src={qrConfig.qrImageDataUrl} alt="QR Ph" className="mx-auto h-40 w-40 object-contain rounded" />
                    <p className="mt-2 font-mono font-semibold">Order Ref: {orderRef}</p>
                  </div>
                ) : (
                  <div className="rounded-xl border border-[#E4DAC7] dark:border-slate-700 p-3 flex items-center gap-2 text-[#5F6878]">
                    <QrCode className="h-4 w-4 shrink-0" />
                    <span>Pay PHP {meta.pricePhp.toLocaleString()} via QR Ph and enter your reference below (Order Ref: {orderRef}).</span>
                  </div>
                )}

                <div>
                  <label className="block font-semibold mb-1">QR Ph / Bank Reference Number</label>
                  <input
                    type="text"
                    required
                    value={referenceNumber}
                    onChange={(e) => setReferenceNumber(e.target.value)}
                    placeholder="e.g., 9012 3456 7890"
                    className="w-full rounded-lg border border-[#E4DAC7] dark:border-slate-700 bg-[#FBF9F4] dark:bg-slate-900 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Sender Name (Optional)</label>
                  <input
                    type="text"
                    value={senderName}
                    onChange={(e) => setSenderName(e.target.value)}
                    placeholder="Account sender name"
                    className="w-full rounded-lg border border-[#E4DAC7] dark:border-slate-700 bg-[#FBF9F4] dark:bg-slate-900 px-3 py-2 text-sm"
                  />
                </div>

                {orderError && <p className="text-rose-600 font-medium">{orderError}</p>}

                <button
                  type="submit"
                  disabled={submittingOrder}
                  className="w-full rounded-lg bg-[#147D78] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0F5C59] cursor-pointer disabled:opacity-50"
                >
                  {submittingOrder ? 'Submitting...' : 'Submit QR Ph Payment for Verification'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
