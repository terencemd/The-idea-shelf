import { useEffect, useState } from 'react';
import { CheckCircle2, Copy, QrCode, X } from 'lucide-react';
import { CREDIT_PACKAGES } from '../data/content';
import {
  addDoc,
  collection,
  db,
  doc,
  getDoc,
  handleFirestoreError,
  OperationType,
  type User,
} from '../lib/firebase';
import type { QrPhConfig } from '../lib/types';

interface PaywallModalProps {
  open: boolean;
  onClose: () => void;
  onExploreFree: () => void;
  user: User | null;
  onSignIn: () => void;
  initialPackageId?: string;
  headline?: string;
  onOrderSubmitted?: () => void;
}

export function PaywallModal({
  open,
  onClose,
  onExploreFree,
  user,
  onSignIn,
  initialPackageId,
  headline,
  onOrderSubmitted,
}: PaywallModalProps) {
  const [selectedPkg, setSelectedPkg] = useState(initialPackageId || 'plus');
  const [qrConfig, setQrConfig] = useState<QrPhConfig | null>(null);
  const [loadingConfig, setLoadingConfig] = useState(false);
  const [orderRef, setOrderRef] = useState<string>('');
  const [referenceNumber, setReferenceNumber] = useState('');
  const [senderName, setSenderName] = useState('');
  const [notes, setNotes] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submittedOrderRef, setSubmittedOrderRef] = useState<string | null>(null);
  const [copiedRef, setCopiedRef] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open && initialPackageId) {
      setSelectedPkg(initialPackageId);
    }
  }, [open, initialPackageId]);

  useEffect(() => {
    if (!open) return;
    setSubmittedOrderRef(null);
    setStatusMsg(null);
    setErrorMsg(null);
    setReferenceNumber('');
    setNotes('');
    setLoadingConfig(true);

    getDoc(doc(db, 'siteConfig', 'qrph'))
      .then((snap) => {
        if (snap.exists()) {
          setQrConfig(snap.data() as QrPhConfig);
        } else {
          setQrConfig(null);
        }
      })
      .catch(() => {
        setQrConfig(null);
      })
      .finally(() => setLoadingConfig(false));
  }, [open]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    fetch('/api/payments/qrph/reference', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ packageId: selectedPkg }),
    })
      .then((r) => r.json())
      .then((d) => {
        if (!cancelled && typeof d.orderRef === 'string') {
          setOrderRef(d.orderRef);
        }
      })
      .catch(() => {
        // Leave blank; server endpoint is retried on submit if needed
      });
    return () => {
      cancelled = true;
    };
  }, [open, selectedPkg]);

  if (!open) return null;

  const pkg = CREDIT_PACKAGES.find((p) => p.id === selectedPkg) || CREDIT_PACKAGES[2];
  const qrReady = Boolean(qrConfig && qrConfig.enabled && qrConfig.qrImageDataUrl);

  const handleCopyRef = async () => {
    if (!orderRef) return;
    try {
      await navigator.clipboard.writeText(orderRef);
      setCopiedRef(true);
      setTimeout(() => setCopiedRef(false), 1800);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const handleSubmitClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);

    if (!user) {
      setErrorMsg('Please sign in with Google before submitting your payment reference.');
      return;
    }
    if (!user.emailVerified) {
      setErrorMsg('Please use a verified Google account email before submitting a payment order.');
      return;
    }
    if (!qrReady) {
      setErrorMsg('QR Ph checkout is not yet active.');
      return;
    }

    const cleanRef = referenceNumber.trim().slice(0, 80);
    if (cleanRef.length < 4) {
      setErrorMsg('Enter the reference number from your GCash, Maya, or banking app (at least 4 characters).');
      return;
    }

    setBusy(true);
    try {
      let finalOrderRef = orderRef;
      if (!/^TIS-\d{4}-[A-Z0-9]{8}$/.test(finalOrderRef)) {
        const refRes = await fetch('/api/payments/qrph/reference', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ packageId: pkg.id }),
        });
        const refData = await refRes.json();
        if (!refRes.ok || !refData.orderRef) {
          throw new Error('Could not initialize an order reference. Please try again.');
        }
        finalOrderRef = refData.orderRef;
        setOrderRef(finalOrderRef);
      }

      const payload: Record<string, unknown> = {
        orderRef: finalOrderRef,
        userId: user.uid,
        userEmail: (user.email || '').slice(0, 200),
        packageId: pkg.id,
        packageName: pkg.name.slice(0, 40),
        amountPhp: pkg.pricePhp,
        credits: pkg.credits,
        paymentMethod: 'qrph',
        referenceNumber: cleanRef,
        status: 'pending_verification',
        createdAt: new Date().toISOString(),
      };

      const cleanSender = senderName.trim().slice(0, 120);
      if (cleanSender) payload.senderName = cleanSender;

      const cleanNotes = notes.trim().slice(0, 500);
      if (cleanNotes) payload.notes = cleanNotes;

      await addDoc(collection(db, 'paymentOrders'), payload);
      setSubmittedOrderRef(finalOrderRef);
      setStatusMsg(
        `Submitted for owner verification. Credits (${pkg.credits}) are added only after we confirm your transfer in our account.`,
      );
      setReferenceNumber('');
      setNotes('');
      if (onOrderSubmitted) onOrderSubmitted();
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.CREATE, 'paymentOrders');
      } catch {
        setErrorMsg('Could not submit your payment reference right now. Please double-check your details and try again.');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <div className="relative max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-[#E5E7EB] dark:border-slate-700 bg-white dark:bg-[#131C2D] p-6 sm:p-8 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded p-1.5 text-[#667085] hover:bg-slate-100 dark:hover:bg-slate-800"
          aria-label="Close"
        >
          <X className="h-5 w-5" />
        </button>

        <h2 className="font-serif text-2xl font-semibold text-[#17243B] dark:text-white pr-8">
          {headline || "Buy ToolShelf Credits via QR Ph"}
        </h2>
        <p className="mt-1.5 text-sm text-[#475467] dark:text-slate-300">
          No monthly subscription. Credits do not expire. Scan our QR Ph code using GCash, Maya, or any Philippine banking app.
        </p>

        {/* Step 1: Select Credit Package */}
        <div className="mt-5 grid gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
          {CREDIT_PACKAGES.map((item) => {
            const active = selectedPkg === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSelectedPkg(item.id);
                  setSubmittedOrderRef(null);
                  setStatusMsg(null);
                  setErrorMsg(null);
                }}
                className={`flex flex-col items-start rounded-xl border p-3 text-left transition-colors ${
                  active
                    ? 'border-[#147D78] bg-[#147D78]/5'
                    : 'border-[#E5E7EB] dark:border-slate-700 hover:border-[#147D78]/50'
                }`}
              >
                <div className="flex w-full items-center justify-between gap-1">
                  <span className="text-xs font-semibold text-[#17243B] dark:text-white">{item.name}</span>
                  {item.recommended && <span className="text-[10px] font-semibold text-[#147D78]">Best</span>}
                </div>
                <p className="mt-1.5 font-mono text-base font-semibold text-[#17243B] dark:text-white tabular-nums">
                  PHP {item.pricePhp}
                </p>
                <p className="text-[11px] text-[#667085] tabular-nums">{item.credits} credits</p>
              </button>
            );
          })}
        </div>

        {/* Step 2: QR Ph Payment & Verification Form */}
        {submittedOrderRef ? (
          <div className="mt-6 rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50/70 dark:bg-emerald-950/30 p-5">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#147D78]" />
              <div>
                <h3 className="text-sm font-semibold text-[#17243B] dark:text-white">
                  Payment submitted for verification ({submittedOrderRef})
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#475467] dark:text-slate-300">
                  {statusMsg} You can track your order status anytime inside My Shelf.
                </p>
              </div>
            </div>
          </div>
        ) : loadingConfig ? (
          <div className="mt-6 rounded-xl border border-[#E5E7EB] dark:border-slate-800 p-6 text-center text-sm text-[#667085]">
            Loading QR Ph payment details…
          </div>
        ) : !qrReady ? (
          <div className="mt-6 rounded-xl border border-amber-200 dark:border-amber-900 bg-amber-50/70 dark:bg-amber-950/20 p-5">
            <div className="flex items-start gap-3">
              <QrCode className="mt-0.5 h-5 w-5 shrink-0 text-[#8B5E1A] dark:text-[#E9A84A]" />
              <div>
                <h3 className="text-sm font-semibold text-[#17243B] dark:text-white">
                  QR Ph code not yet uploaded
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#475467] dark:text-slate-300">
                  QR Ph checkout is paused until the owner uploads their QR Ph code in Admin → QR Ph Payments. Please check back shortly or continue using all permanently free tools.
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-6 grid gap-6 border-t border-[#E5E7EB] dark:border-slate-800 pt-6 md:grid-cols-12">
            {/* Left: Owner QR Code */}
            <div className="flex flex-col items-center rounded-xl border border-[#E5E7EB] dark:border-slate-700 bg-[#FAF9F6] dark:bg-[#0E1522] p-4 text-center md:col-span-5">
              <div className="w-full max-w-[220px] overflow-hidden rounded-lg border border-[#E5E7EB] bg-white p-2">
                <img
                  src={qrConfig?.qrImageDataUrl}
                  alt={`QR Ph code for ${qrConfig?.accountName || 'The Idea Shelf'}`}
                  className="aspect-square w-full object-contain"
                />
              </div>
              {qrConfig?.accountName && (
                <p className="mt-3 text-xs font-semibold text-[#17243B] dark:text-white">{qrConfig.accountName}</p>
              )}
              <p className="mt-1 font-mono text-lg font-semibold text-[#147D78] tabular-nums">
                PHP {pkg.pricePhp.toFixed(2)}
              </p>
              <p className="text-[11px] text-[#667085] tabular-nums">{pkg.name} · {pkg.credits} credits</p>
              {orderRef && (
                <button
                  type="button"
                  onClick={handleCopyRef}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-[#E5E7EB] dark:border-slate-700 bg-white dark:bg-[#131C2D] px-2.5 py-1 text-[11px] font-mono text-[#475467] dark:text-slate-300 hover:border-[#147D78]"
                >
                  {orderRef}
                  <Copy className="h-3 w-3" />
                  {copiedRef && <span className="font-sans text-[#147D78]">Copied</span>}
                </button>
              )}
              {qrConfig?.instructions && (
                <p className="mt-3 text-[11px] leading-relaxed text-[#667085] dark:text-slate-400">
                  {qrConfig.instructions}
                </p>
              )}
            </div>

            {/* Right: Submit Reference Form */}
            <form onSubmit={handleSubmitClaim} className="space-y-3.5 md:col-span-7">
              <div>
                <h3 className="text-sm font-semibold text-[#17243B] dark:text-white">
                  Submit payment reference for verification
                </h3>
                <p className="mt-0.5 text-xs text-[#667085]">
                  After transferring <strong className="tabular-nums">PHP {pkg.pricePhp.toFixed(2)}</strong> via QR Ph, enter your receipt reference number below. Credits are added only after manual confirmation.
                </p>
              </div>

              {!user ? (
                <div className="rounded-xl border border-[#E5E7EB] dark:border-slate-700 bg-[#FAF9F6] dark:bg-[#0E1522] p-4">
                  <p className="text-xs text-[#475467] dark:text-slate-300">
                    Sign in with Google so we can link this order to your account and add your credits once verified.
                  </p>
                  <button
                    type="button"
                    onClick={onSignIn}
                    className="mt-3 rounded-lg bg-[#17243B] dark:bg-[#147D78] px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
                  >
                    Sign in with Google
                  </button>
                </div>
              ) : (
                <>
                  <div>
                    <label className="text-xs font-medium text-[#475467] dark:text-slate-300">
                      GCash / Maya / Bank Reference Number *
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={80}
                      value={referenceNumber}
                      onChange={(e) => setReferenceNumber(e.target.value)}
                      placeholder="e.g. 1029 4857 1234"
                      className="mt-1 w-full rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 font-mono text-sm text-[#17243B] dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-[#475467] dark:text-slate-300">
                      Sender Name / Account (optional)
                    </label>
                    <input
                      type="text"
                      maxLength={120}
                      value={senderName}
                      onChange={(e) => setSenderName(e.target.value)}
                      placeholder="Name shown on your e-wallet/bank receipt"
                      className="mt-1 w-full rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 text-sm text-[#17243B] dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-[#475467] dark:text-slate-300">
                      Notes (optional)
                    </label>
                    <textarea
                      rows={2}
                      maxLength={500}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Optional bank/e-wallet app name or transfer time"
                      className="mt-1 w-full rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 text-sm text-[#17243B] dark:text-white"
                    />
                  </div>

                  {errorMsg && (
                    <p className="text-xs text-rose-600 dark:text-rose-400">{errorMsg}</p>
                  )}

                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full rounded-lg bg-[#147D78] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0F5C59] disabled:opacity-50"
                  >
                    {busy ? 'Submitting…' : `Submit Reference (PHP ${pkg.pricePhp})`}
                  </button>
                  <p className="text-[11px] text-[#667085]">
                    Order will stay <strong>Pending Verification</strong> until approved by the owner. Submitting a reference never unlocks credits automatically.
                  </p>
                </>
              )}
            </form>
          </div>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#E5E7EB] dark:border-slate-800 pt-4">
          <p className="text-xs text-[#667085]">Payment method: QR Ph (manual verification)</p>
          <button
            type="button"
            onClick={() => {
              onClose();
              onExploreFree();
            }}
            className="text-sm font-medium text-[#147D78] hover:underline whitespace-nowrap"
          >
            Explore Free Tools
          </button>
        </div>
      </div>
    </div>
  );
}
