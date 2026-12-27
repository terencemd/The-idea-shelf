import { useEffect, useState } from 'react';
import { Check, CheckCircle2, Copy, Lock, QrCode, X } from 'lucide-react';
import {
  addDoc,
  collection,
  db,
  doc,
  getDoc,
  handleFirestoreError,
  OperationType,
  type User,
} from '../../lib/firebase';
import type { QrPhConfig } from '../../lib/types';

export const RENTFOLIO_PRICE_PHP = 1490;

interface RentfolioLicenseModalProps {
  open: boolean;
  onClose: () => void;
  user: User | null;
  onSignIn: () => void;
  reason?: string;
}

export function RentfolioLicenseModal({ open, onClose, user, onSignIn, reason }: RentfolioLicenseModalProps) {
  const [qrConfig, setQrConfig] = useState<QrPhConfig | null>(null);
  const [loadingConfig, setLoadingConfig] = useState(false);
  const [orderRef, setOrderRef] = useState('');
  const [referenceNumber, setReferenceNumber] = useState('');
  const [senderName, setSenderName] = useState('');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const [copiedRef, setCopiedRef] = useState(false);

  useEffect(() => {
    if (!open) return;
    setSubmittedRef(null);
    setErrorMsg(null);
    setReferenceNumber('');
    setNotes('');
    setLoadingConfig(true);

    getDoc(doc(db, 'siteConfig', 'qrph'))
      .then((snap) => setQrConfig(snap.exists() ? (snap.data() as QrPhConfig) : null))
      .catch(() => setQrConfig(null))
      .finally(() => setLoadingConfig(false));

    fetch('/api/payments/qrph/reference', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ packageId: 'rentfolio' }),
    })
      .then((r) => r.json())
      .then((d) => {
        if (typeof d.orderRef === 'string') setOrderRef(d.orderRef);
      })
      .catch(() => {});
  }, [open]);

  if (!open) return null;

  const qrReady = Boolean(qrConfig && qrConfig.enabled && qrConfig.qrImageDataUrl);

  const handleCopy = async () => {
    if (!orderRef) return;
    try {
      await navigator.clipboard.writeText(orderRef);
      setCopiedRef(true);
      setTimeout(() => setCopiedRef(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!user) {
      setErrorMsg('Sign in with Google before submitting your payment reference.');
      return;
    }
    if (!user.emailVerified) {
      setErrorMsg('Please use a verified Google account email.');
      return;
    }
    const cleanRef = referenceNumber.trim().slice(0, 80);
    if (cleanRef.length < 4) {
      setErrorMsg('Enter your GCash, Maya, or bank receipt reference number.');
      return;
    }

    setBusy(true);
    try {
      let finalRef = orderRef;
      if (!/^TIS-\d{4}-[A-Z0-9]{8}$/.test(finalRef)) {
        const res = await fetch('/api/payments/qrph/reference', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ packageId: 'rentfolio' }),
        });
        const data = await res.json();
        if (!res.ok || !data.orderRef) throw new Error('Could not generate order reference.');
        finalRef = data.orderRef;
        setOrderRef(finalRef);
      }

      const payload: Record<string, unknown> = {
        orderRef: finalRef,
        userId: user.uid,
        userEmail: (user.email || '').slice(0, 200),
        packageId: 'rentfolio',
        packageName: 'Rentfolio Full License',
        amountPhp: RENTFOLIO_PRICE_PHP,
        credits: 0,
        paymentMethod: 'qrph',
        referenceNumber: cleanRef,
        status: 'pending_verification',
        createdAt: new Date().toISOString(),
      };
      if (senderName.trim()) payload.senderName = senderName.trim().slice(0, 120);
      if (notes.trim()) payload.notes = notes.trim().slice(0, 500);

      await addDoc(collection(db, 'paymentOrders'), payload);
      setSubmittedRef(finalRef);
      setReferenceNumber('');
      setNotes('');
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.CREATE, 'paymentOrders');
      } catch {
        setErrorMsg('Could not submit your Rentfolio order right now. Please try again.');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs">
      <div className="relative max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-[#E4DAC7] dark:border-slate-700 bg-[#FAF4E8] dark:bg-[#131C2D] p-6 sm:p-8 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-4 top-4 rounded-lg p-1.5 text-[#5F6878] hover:bg-black/5 dark:hover:bg-slate-800"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2 text-xs font-semibold text-[#147D78]">
          <Lock className="h-3.5 w-3.5" />
          One-Time Full License · No Subscription
        </div>
        <h2 className="mt-1 font-serif text-2xl sm:text-3xl font-semibold text-[#17243B] dark:text-white pr-8">
          Unlock Rentfolio Full Edition
        </h2>
        {reason && (
          <p className="mt-1.5 rounded-lg border border-[#E9A84A]/50 bg-[#FDF0D5] dark:bg-[#E9A84A]/15 px-3 py-2 text-xs font-medium text-[#8B5E1A] dark:text-[#F4C97D]">
            {reason}
          </p>
        )}

        <div className="mt-4 grid gap-2 sm:grid-cols-2 text-xs text-[#475467] dark:text-slate-300">
          {[
            'Unlimited properties, buildings & rental units',
            'Quarterly (3 Mos) & Annual (12 Mos) ledger summaries',
            'Formatted Excel (.xlsx), CSV & JSON backup/restore',
            'Clean unwatermarked tenant billing statements',
            'Server-verified offline HTML download stamped with your email & order ID',
            'Lifetime web access across devices when signed in with Google',
          ].map((perk) => (
            <div key={perk} className="flex items-start gap-2">
              <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#147D78]" />
              <span>{perk}</span>
            </div>
          ))}
        </div>

        {submittedRef ? (
          <div className="mt-6 rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50/80 dark:bg-emerald-950/30 p-5">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#147D78]" />
              <div className="text-xs leading-relaxed">
                <p className="text-sm font-semibold text-[#17243B] dark:text-white">
                  Order submitted for verification ({submittedRef})
                </p>
                <p className="mt-1 text-[#475467] dark:text-slate-300">
                  Once we confirm your <strong>PHP {RENTFOLIO_PRICE_PHP.toLocaleString()}</strong> QR Ph transfer, your Rentfolio license and licensed offline download will unlock automatically under <strong>{user?.email}</strong>. Track status anytime inside <strong>My Shelf</strong>.
                </p>
              </div>
            </div>
          </div>
        ) : loadingConfig ? (
          <div className="mt-6 rounded-xl border border-[#E4DAC7] dark:border-slate-800 p-6 text-center text-sm text-[#5F6878]">
            Loading QR Ph payment details…
          </div>
        ) : !qrReady ? (
          <div className="mt-6 rounded-xl border border-amber-200 dark:border-amber-900 bg-amber-50/80 dark:bg-amber-950/20 p-5">
            <div className="flex items-start gap-3">
              <QrCode className="mt-0.5 h-5 w-5 shrink-0 text-[#8B5E1A] dark:text-[#E9A84A]" />
              <div className="text-xs">
                <p className="text-sm font-semibold text-[#17243B] dark:text-white">QR Ph checkout not yet configured</p>
                <p className="mt-1 text-[#475467] dark:text-slate-300">
                  Please upload your QR Ph code in <strong>Admin → QR Ph Payments</strong> to accept paid Rentfolio licenses.
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-6 grid gap-6 border-t border-[#E4DAC7] dark:border-slate-800 pt-6 md:grid-cols-12">
            <div className="flex flex-col items-center rounded-xl border border-[#E4DAC7] dark:border-slate-700 bg-white dark:bg-[#0E1522] p-4 text-center md:col-span-5">
              <div className="w-full max-w-[210px] overflow-hidden rounded-lg border border-[#E4DAC7] bg-white p-2">
                <img
                  src={qrConfig?.qrImageDataUrl}
                  alt={`QR Ph code for ${qrConfig?.accountName || 'The Idea Shelf'}`}
                  className="aspect-square w-full object-contain"
                />
              </div>
              {qrConfig?.accountName && <p className="mt-2.5 text-xs font-semibold text-[#17243B] dark:text-white">{qrConfig.accountName}</p>}
              <p className="mt-1 font-mono text-xl font-semibold text-[#147D78] tabular-nums">PHP {RENTFOLIO_PRICE_PHP.toLocaleString()}.00</p>
              <p className="text-[11px] text-[#5F6878]">Rentfolio Full License · One-time</p>
              {orderRef && (
                <button
                  type="button"
                  onClick={handleCopy}
                  className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg border border-[#E4DAC7] dark:border-slate-700 bg-[#FAF4E8] dark:bg-[#131C2D] px-2.5 py-1 font-mono text-[11px]"
                >
                  {orderRef}
                  <Copy className="h-3 w-3" />
                  {copiedRef && <span className="font-sans text-[#147D78]">Copied</span>}
                </button>
              )}
              {qrConfig?.instructions && (
                <p className="mt-2.5 text-[11px] leading-relaxed text-[#5F6878]">{qrConfig.instructions}</p>
              )}
            </div>

            <form onSubmit={handleSubmit} className="space-y-3 md:col-span-7">
              <div>
                <h3 className="text-sm font-semibold text-[#17243B] dark:text-white">Submit QR Ph Payment Reference</h3>
                <p className="mt-0.5 text-xs text-[#5F6878]">
                  Transfer <strong>PHP {RENTFOLIO_PRICE_PHP.toLocaleString()}.00</strong> via GCash, Maya, or any PH bank app, then enter your reference number below.
                </p>
              </div>
              {!user ? (
                <div className="rounded-xl border border-[#E4DAC7] dark:border-slate-700 bg-white dark:bg-[#0E1522] p-4">
                  <p className="text-xs text-[#475467] dark:text-slate-300">
                    Sign in with Google so your permanent Rentfolio license and watermarked download are tied strictly to your verified email.
                  </p>
                  <button
                    type="button"
                    onClick={onSignIn}
                    className="mt-3 rounded-lg bg-[#17243B] dark:bg-[#147D78] px-4 py-2 text-xs font-semibold text-white"
                  >
                    Sign in with Google
                  </button>
                </div>
              ) : (
                <>
                  <p className="text-[11px] text-[#5F6878]">
                    License will be issued to: <strong className="text-[#17243B] dark:text-white">{user.email}</strong>
                  </p>
                  <input
                    required
                    maxLength={80}
                    value={referenceNumber}
                    onChange={(e) => setReferenceNumber(e.target.value)}
                    placeholder="GCash / Maya / Bank Reference Number *"
                    className="w-full rounded-lg border border-[#D8CCB7] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 font-mono text-sm"
                  />
                  <input
                    maxLength={120}
                    value={senderName}
                    onChange={(e) => setSenderName(e.target.value)}
                    placeholder="Sender name on receipt (optional)"
                    className="w-full rounded-lg border border-[#D8CCB7] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 text-sm"
                  />
                  <textarea
                    rows={2}
                    maxLength={500}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Optional bank/e-wallet app name or transfer time"
                    className="w-full rounded-lg border border-[#D8CCB7] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 text-sm"
                  />
                  {errorMsg && <p className="text-xs text-rose-600 dark:text-rose-400">{errorMsg}</p>}
                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full rounded-lg bg-[#147D78] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0F5C59] disabled:opacity-50"
                  >
                    {busy ? 'Submitting…' : `Submit Order (PHP ${RENTFOLIO_PRICE_PHP.toLocaleString()})`}
                  </button>
                  <p className="text-[11px] text-[#5F6878]">
                    Access unlocks only after manual owner confirmation inside Admin.
                  </p>
                </>
              )}
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
