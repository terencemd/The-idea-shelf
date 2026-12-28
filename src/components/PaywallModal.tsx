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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#202339]/40 p-4 backdrop-blur-[2px] dark:bg-black/65">
      <div className="relative max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-[20px] border border-[#E8E9F0] bg-[#FFFFFF] p-6 shadow-2xl sm:p-8 dark:border-[#353842] dark:bg-[#22242A]">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-[8px] p-1.5 text-[#62677A] hover:bg-[#F3F4F8] dark:text-[#B8BDCA] dark:hover:bg-[#292C33]"
          aria-label="Close"
        >
          <X className="h-5 w-5" />
        </button>

        <h2 className="pr-8 text-[22px] font-bold tracking-[-0.02em] text-[#202339] sm:text-[26px] dark:text-[#F4F5F8]">
          {headline || 'Buy ToolShelf credits via QR Ph'}
        </h2>
        <p className="mt-1.5 text-[14px] text-[#62677A] dark:text-[#B8BDCA]">
          No subscription. Credits do not expire. Scan our QR Ph code with GCash, Maya, or any Philippine bank app.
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
                className={`flex flex-col items-start rounded-[12px] border p-3 text-left transition-colors ${
                  active
                    ? 'border-[#5146D8] bg-[#5146D8]/5 dark:border-[#A7A2FF] dark:bg-[#A7A2FF]/10'
                    : 'border-[#E8E9F0] bg-[#FAFAFC] hover:border-[#5146D8]/40 dark:border-[#353842] dark:bg-[#292C33]'
                }`}
              >
                <div className="flex w-full items-center justify-between gap-1">
                  <span className="text-[12px] font-semibold text-[#202339] dark:text-[#F4F5F8]">{item.name}</span>
                  {item.recommended && (
                    <span className="text-[10px] font-semibold text-[#5146D8] dark:text-[#A7A2FF]">Best</span>
                  )}
                </div>
                <p className="mt-1.5 font-mono text-[15px] font-semibold text-[#202339] tabular-nums dark:text-[#F4F5F8]">
                  PHP {item.pricePhp}
                </p>
                <p className="text-[11px] text-[#62677A] tabular-nums dark:text-[#B8BDCA]">{item.credits} credits</p>
              </button>
            );
          })}
        </div>

        {/* Step 2: QR Ph Payment & Verification Form */}
        {submittedOrderRef ? (
          <div className="mt-6 rounded-[14px] border border-[#D2F2E2] bg-[#EAF9F1] p-5 dark:border-[#2C4B3F] dark:bg-[#1E312A]">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#1C7450] dark:text-[#8EE0BA]" />
              <div>
                <h3 className="text-[14px] font-semibold text-[#202339] dark:text-[#F4F5F8]">
                  Payment submitted for verification ({submittedOrderRef})
                </h3>
                <p className="mt-1 text-[12px] leading-relaxed text-[#62677A] dark:text-[#B8BDCA]">
                  {statusMsg} You can track your order status anytime inside My Shelf.
                </p>
              </div>
            </div>
          </div>
        ) : loadingConfig ? (
          <div className="mt-6 rounded-[14px] border border-[#E8E9F0] p-6 text-center text-[13px] text-[#62677A] dark:border-[#353842] dark:text-[#B8BDCA]">
            Loading QR Ph payment details…
          </div>
        ) : !qrReady ? (
          <div className="mt-6 rounded-[14px] border border-[#FBE3CE] bg-[#FFF3E9] p-5 dark:border-[#543B2E] dark:bg-[#392920]">
            <div className="flex items-start gap-3">
              <QrCode className="mt-0.5 h-5 w-5 shrink-0 text-[#A4521C] dark:text-[#FFB783]" />
              <div>
                <h3 className="text-[14px] font-semibold text-[#202339] dark:text-[#F4F5F8]">
                  QR Ph code not yet uploaded
                </h3>
                <p className="mt-1 text-[12px] leading-relaxed text-[#62677A] dark:text-[#B8BDCA]">
                  QR Ph checkout is paused until the owner uploads their QR Ph code in Admin → QR Ph Payments. Please check back shortly or continue using permanently free tools.
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-6 grid gap-6 border-t border-[#E8E9F0] pt-6 md:grid-cols-12 dark:border-[#353842]">
            {/* Left: Owner QR Code */}
            <div className="flex flex-col items-center rounded-[14px] border border-[#E8E9F0] bg-[#FAFAFC] p-4 text-center md:col-span-5 dark:border-[#353842] dark:bg-[#292C33]">
              <div className="w-full max-w-[220px] overflow-hidden rounded-[10px] border border-[#E8E9F0] bg-white p-2">
                <img
                  src={qrConfig?.qrImageDataUrl}
                  alt={`QR Ph code for ${qrConfig?.accountName || 'The Idea Shelf'}`}
                  className="aspect-square w-full object-contain"
                />
              </div>
              {qrConfig?.accountName && (
                <p className="mt-3 text-[12px] font-semibold text-[#202339] dark:text-[#F4F5F8]">{qrConfig.accountName}</p>
              )}
              <p className="mt-1 font-mono text-[18px] font-semibold text-[#5146D8] tabular-nums dark:text-[#A7A2FF]">
                PHP {pkg.pricePhp.toFixed(2)}
              </p>
              <p className="text-[11px] text-[#62677A] tabular-nums dark:text-[#B8BDCA]">
                {pkg.name} · {pkg.credits} credits
              </p>
              {orderRef && (
                <button
                  type="button"
                  onClick={handleCopyRef}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-[8px] border border-[#E8E9F0] bg-[#FFFFFF] px-2.5 py-1 font-mono text-[11px] text-[#62677A] hover:border-[#5146D8]/40 dark:border-[#353842] dark:bg-[#22242A] dark:text-[#B8BDCA]"
                >
                  {orderRef}
                  <Copy className="h-3 w-3" />
                  {copiedRef && <span className="font-sans text-[#5146D8] dark:text-[#A7A2FF]">Copied</span>}
                </button>
              )}
              {qrConfig?.instructions && (
                <p className="mt-3 text-[11px] leading-relaxed text-[#62677A] dark:text-[#B8BDCA]">
                  {qrConfig.instructions}
                </p>
              )}
            </div>

            {/* Right: Submit Reference Form */}
            <form onSubmit={handleSubmitClaim} className="space-y-3.5 md:col-span-7">
              <div>
                <h3 className="text-[14px] font-semibold text-[#202339] dark:text-[#F4F5F8]">
                  Submit payment reference for verification
                </h3>
                <p className="mt-0.5 text-[12px] text-[#62677A] dark:text-[#B8BDCA]">
                  After transferring <strong className="tabular-nums">PHP {pkg.pricePhp.toFixed(2)}</strong> via QR Ph, enter your receipt reference number below. Credits are added after manual confirmation.
                </p>
              </div>

              {!user ? (
                <div className="rounded-[12px] border border-[#E8E9F0] bg-[#FAFAFC] p-4 dark:border-[#353842] dark:bg-[#292C33]">
                  <p className="text-[12px] text-[#62677A] dark:text-[#B8BDCA]">
                    Sign in with Google so we can link this order to your account and add your credits once verified.
                  </p>
                  <button
                    type="button"
                    onClick={onSignIn}
                    className="mt-3 h-9 rounded-[10px] bg-[#5146D8] px-4 text-[12px] font-semibold text-white hover:bg-[#4237C4] dark:bg-[#A7A2FF] dark:text-[#17181C]"
                  >
                    Sign in with Google
                  </button>
                </div>
              ) : (
                <>
                  <div>
                    <label className="text-[12px] font-medium text-[#62677A] dark:text-[#B8BDCA]">
                      GCash / Maya / Bank Reference Number *
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={80}
                      value={referenceNumber}
                      onChange={(e) => setReferenceNumber(e.target.value)}
                      placeholder="e.g. 1029 4857 1234"
                      className="mt-1 h-10 w-full rounded-[10px] border border-[#E8E9F0] bg-[#FAFAFC] px-3 font-mono text-[13px] text-[#202339] outline-none focus:border-[#5146D8] dark:border-[#353842] dark:bg-[#292C33] dark:text-[#F4F5F8]"
                    />
                  </div>
                  <div>
                    <label className="text-[12px] font-medium text-[#62677A] dark:text-[#B8BDCA]">
                      Sender Name / Account (optional)
                    </label>
                    <input
                      type="text"
                      maxLength={120}
                      value={senderName}
                      onChange={(e) => setSenderName(e.target.value)}
                      placeholder="Name shown on your e-wallet/bank receipt"
                      className="mt-1 h-10 w-full rounded-[10px] border border-[#E8E9F0] bg-[#FAFAFC] px-3 text-[13px] text-[#202339] outline-none focus:border-[#5146D8] dark:border-[#353842] dark:bg-[#292C33] dark:text-[#F4F5F8]"
                    />
                  </div>
                  <div>
                    <label className="text-[12px] font-medium text-[#62677A] dark:text-[#B8BDCA]">
                      Notes (optional)
                    </label>
                    <textarea
                      rows={2}
                      maxLength={500}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Optional bank/e-wallet app name or transfer time"
                      className="mt-1 w-full rounded-[10px] border border-[#E8E9F0] bg-[#FAFAFC] px-3 py-2 text-[13px] text-[#202339] outline-none focus:border-[#5146D8] dark:border-[#353842] dark:bg-[#292C33] dark:text-[#F4F5F8]"
                    />
                  </div>

                  {errorMsg && (
                    <p className="text-[12px] text-[#B03931] dark:text-[#FFA39D]">{errorMsg}</p>
                  )}

                  <button
                    type="submit"
                    disabled={busy}
                    className="h-11 w-full rounded-[10px] bg-[#5146D8] px-4 text-[13px] font-semibold text-white hover:bg-[#4237C4] disabled:opacity-50 dark:bg-[#A7A2FF] dark:text-[#17181C]"
                  >
                    {busy ? 'Submitting…' : `Submit Reference (PHP ${pkg.pricePhp})`}
                  </button>
                  <p className="text-[11px] text-[#62677A] dark:text-[#B8BDCA]">
                    Order stays <strong>Pending verification</strong> until approved by the owner. Submitting a reference never unlocks credits automatically.
                  </p>
                </>
              )}
            </form>
          </div>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#E8E9F0] pt-4 dark:border-[#353842]">
          <p className="text-[12px] text-[#62677A] dark:text-[#B8BDCA]">Payment method: QR Ph (manual verification)</p>
          <button
            type="button"
            onClick={() => {
              onClose();
              onExploreFree();
            }}
            className="text-[13px] font-semibold text-[#5146D8] hover:underline whitespace-nowrap dark:text-[#A7A2FF]"
          >
            Explore free tools
          </button>
        </div>
      </div>
    </div>
  );
}
