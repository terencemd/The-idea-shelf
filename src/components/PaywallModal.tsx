import { useEffect, useState } from 'react';
import { CheckCircle2, Copy, Globe, QrCode, X } from 'lucide-react';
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
import type { PaymentMethod, PayPalConfig, QrPhConfig } from '../lib/types';
import { PayPalPaymentCard, resolvePayPalConfig } from './PayPalPaymentCard';
import {
  trackAddToCart,
  trackBeginCheckout,
  trackCheckoutReferenceSubmitted,
  trackCreditPackClicked,
} from '../lib/analytics';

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
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('qrph');
  const [qrConfig, setQrConfig] = useState<QrPhConfig | null>(null);
  const [paypalConfig, setPaypalConfig] = useState<PayPalConfig | null>(null);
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

    Promise.all([
      getDoc(doc(db, 'siteConfig', 'qrph')).catch(() => null),
      getDoc(doc(db, 'siteConfig', 'paypal')).catch(() => null),
    ])
      .then(([qrSnap, ppSnap]) => {
        const qr = qrSnap && qrSnap.exists() ? (qrSnap.data() as QrPhConfig) : null;
        const pp = ppSnap && ppSnap.exists() ? (ppSnap.data() as PayPalConfig) : null;
        setQrConfig(qr);
        setPaypalConfig(pp);
        const qrIsReady = Boolean(qr && qr.enabled && qr.qrImageDataUrl);
        if (!qrIsReady && resolvePayPalConfig(pp).enabled) {
          setPaymentMethod('paypal');
        }
      })
      .finally(() => setLoadingConfig(false));
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const currentPkg = CREDIT_PACKAGES.find((p) => p.id === selectedPkg) || CREDIT_PACKAGES[2];
    const item = {
      item_id: currentPkg.id,
      item_name: `${currentPkg.name} (${currentPkg.credits} Credits)`,
      item_category: 'Credits',
      price: currentPkg.pricePhp,
    };
    trackAddToCart(item);
    trackBeginCheckout(item, paymentMethod);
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
  const effectivePaypal = resolvePayPalConfig(paypalConfig);
  const paypalReady = Boolean(effectivePaypal.enabled && effectivePaypal.paypalMeUrl);
  const activeMethodReady = paymentMethod === 'paypal' ? paypalReady : qrReady;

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
    if (!activeMethodReady) {
      setErrorMsg(
        paymentMethod === 'paypal'
          ? 'PayPal checkout is currently paused.'
          : 'QR Ph checkout is not yet active.',
      );
      return;
    }

    const cleanRef = referenceNumber.trim().slice(0, 80);
    if (cleanRef.length < 4) {
      setErrorMsg(
        paymentMethod === 'paypal'
          ? 'Enter your PayPal Transaction ID (at least 4 characters).'
          : 'Enter the reference number from your GCash, Maya, or banking app (at least 4 characters).',
      );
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
        paymentMethod,
        referenceNumber: cleanRef,
        status: 'pending_verification',
        createdAt: new Date().toISOString(),
      };

      const cleanSender = senderName.trim().slice(0, 120);
      if (cleanSender) payload.senderName = cleanSender;

      const cleanNotes = notes.trim().slice(0, 500);
      if (cleanNotes) payload.notes = cleanNotes;

      await addDoc(collection(db, 'paymentOrders'), payload);
      trackCheckoutReferenceSubmitted({
        packageId: pkg.id,
        paymentMethod,
        valuePhp: pkg.pricePhp,
      });
      setSubmittedOrderRef(cleanRef || finalOrderRef);
      setStatusMsg(
        `Submitted for owner verification. Usually verified within 1–4 hours (8 AM – 10 PM PHT). Credits (${pkg.credits}) are added once we confirm your transfer.`,
      );
      // Fire non-blocking confirmation email (gracefully no-ops in dry-run if Resend keys unset)
      user
        .getIdToken()
        .then((idToken) =>
          fetch('/api/orders/notify-submitted', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${idToken}`,
            },
            body: JSON.stringify({
              referenceCode: cleanRef || finalOrderRef,
              itemLabel: `${pkg.name} Pack (${pkg.credits} credits)`,
              amountPhp: pkg.pricePhp,
            }),
          }),
        )
        .catch(() => {});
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#111827]/40 p-4 dark:bg-black/65">
      <div className="relative max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-lg border border-[#E5E7EB] bg-[#FFFFFF] p-6 shadow-sm sm:p-8 dark:border-[#27272A] dark:bg-[#18181B]">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-[4px] p-1.5 text-[#6B7280] hover:bg-[#F4F4F5] dark:text-[#A1A1AA] dark:hover:bg-[#1F1F23]"
          aria-label="Close"
        >
          <X className="h-5 w-5" />
        </button>

        <h2 className="pr-8 text-[22px] font-bold tracking-[-0.02em] text-[#111827] sm:text-[26px] dark:text-[#FAFAFA]">
          {headline || 'Buy ToolShelf credits'}
        </h2>
        <p className="mt-1.5 text-[14px] text-[#6B7280] dark:text-[#A1A1AA]">
          No subscription. Credits do not expire. Pay via QR Ph (GCash, Maya, PH banks) or PayPal (International).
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
                className={`flex flex-col items-start rounded-md border p-3 text-left transition-colors ${
                  active
                    ? 'border-accent-ink bg-[#F4F4F5] dark:border-[#FAFAFA] dark:bg-[#27272A]'
                    : 'border-[#E5E7EB] bg-[#FAF9F6] hover:border-line-hover dark:border-[#27272A] dark:bg-[#1F1F23]'
                }`}
              >
                <div className="flex w-full items-center justify-between gap-1">
                  <span className="text-[12px] font-semibold text-[#111827] dark:text-[#FAFAFA]">{item.name}</span>
                  {item.recommended && (
                    <span className="text-[10px] font-semibold text-accent-ink dark:text-[#FAFAFA]">Best</span>
                  )}
                </div>
                <p className="mt-1.5 font-mono text-[15px] font-semibold text-[#111827] tabular-nums dark:text-[#FAFAFA]">
                  PHP {item.pricePhp}
                </p>
                <p className="text-[11px] text-[#6B7280] tabular-nums dark:text-[#A1A1AA]">{item.credits} credits</p>
                <p className="mt-1 text-[10px] text-[#15803D] dark:text-[#4ADE80]">Usually verified in 1–4 hrs</p>
              </button>
            );
          })}
        </div>

        {/* Clear 3-Step Walkthrough + Where to Find Your Reference Number */}
        <div className="mt-4 rounded-md border border-[#E5E7EB] bg-[#FAF9F6] p-3.5 text-[12px] dark:border-[#27272A] dark:bg-[#1F1F23]">
          <p className="font-semibold text-[#111827] dark:text-[#FAFAFA]">How QR Ph Top-Up Works (3 Quick Steps)</p>
          <ol className="mt-1.5 grid gap-2 text-[#4B5563] sm:grid-cols-3 dark:text-[#D4D4D8]">
            <li><strong>1. Scan QR Ph</strong> using GCash, Maya, BPI, BDO, UnionBank, or SeaBank and send exact amount.</li>
            <li><strong>2. Copy Reference No.</strong> from your transfer receipt (see highlighted box below).</li>
            <li><strong>3. Paste &amp; Track</strong> below—usually verified within 1–4 hours (8 AM – 10 PM PHT).</li>
          </ol>
          <div className="mt-3 flex flex-wrap items-center gap-3 rounded border border-dashed border-[#D1D5DB] bg-[#FFFFFF] p-2.5 dark:border-[#3F3F46] dark:bg-[#18181B]">
            <svg width="132" height="58" viewBox="0 0 132 58" fill="none" aria-label="GCash or Maya receipt reference number location diagram" className="shrink-0">
              <rect x="1" y="1" width="130" height="56" rx="5" fill="#F9FAFB" stroke="#D1D5DB" />
              <text x="10" y="16" fontSize="8" fill="#6B7280" fontFamily="monospace">TRANSFER SUCCESS</text>
              <text x="10" y="28" fontSize="8" fill="#374151" fontFamily="monospace">Amount: PHP {pkg.pricePhp}.00</text>
              <rect x="7" y="34" width="118" height="17" rx="3" fill="#FEF3C7" stroke="#D97706" strokeWidth="1.2" />
              <text x="11" y="45" fontSize="8.5" fontWeight="bold" fill="#92400E" fontFamily="monospace">Ref No. 9012 3456 7890</text>
            </svg>
            <p className="flex-1 text-[11.5px] leading-relaxed text-[#4B5563] dark:text-[#A1A1AA]">
              Look at the bottom of your GCash, Maya, or bank receipt for <strong>Ref. No. / Reference Number</strong> (usually 10–13 digits or alphanumeric) and paste it below.
            </p>
          </div>
        </div>

        {/* Payment Method Switcher */}
        <div className="mt-5 grid grid-cols-2 gap-2 rounded-md border border-[#E5E7EB] bg-[#FAF9F6] p-1 dark:border-[#27272A] dark:bg-[#1F1F23]">
          <button
            type="button"
            onClick={() => {
              setPaymentMethod('qrph');
              setErrorMsg(null);
            }}
            className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-[4px] px-3 text-[12px] font-semibold transition-colors ${
              paymentMethod === 'qrph'
                ? 'bg-[#FFFFFF] text-[#111827] shadow-xs dark:bg-[#18181B] dark:text-[#FAFAFA]'
                : 'text-[#6B7280] hover:text-[#111827] dark:text-[#A1A1AA] dark:hover:text-[#FAFAFA]'
            }`}
          >
            <QrCode className="h-3.5 w-3.5" />
            QR Ph (Philippines)
          </button>
          <button
            type="button"
            onClick={() => {
              setPaymentMethod('paypal');
              setErrorMsg(null);
            }}
            className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-[4px] px-3 text-[12px] font-semibold transition-colors ${
              paymentMethod === 'paypal'
                ? 'bg-[#FFFFFF] text-[#111827] shadow-xs dark:bg-[#18181B] dark:text-[#FAFAFA]'
                : 'text-[#6B7280] hover:text-[#111827] dark:text-[#A1A1AA] dark:hover:text-[#FAFAFA]'
            }`}
          >
            <Globe className="h-3.5 w-3.5" />
            PayPal (International)
          </button>
        </div>

        {/* Step 2: Payment & Verification Form */}
        {submittedOrderRef ? (
          <div className="mt-6 rounded-lg border border-[#D2F2E2] bg-[#EAF9F1] p-5 dark:border-[#2C4B3F] dark:bg-[#1E312A]">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#1C7450] dark:text-[#8EE0BA]" />
              <div>
                <h3 className="text-[14px] font-semibold text-[#111827] dark:text-[#FAFAFA]">
                  Payment submitted for verification ({submittedOrderRef})
                </h3>
                <p className="mt-1.5 text-[12.5px] text-[#1C7450] dark:text-[#8EE0BA]">
                  Track your live status anytime at{' '}
                  <a
                    href={`/orders/${encodeURIComponent(submittedOrderRef)}`}
                    className="font-mono font-semibold underline"
                  >
                    /orders/{submittedOrderRef}
                  </a>
                </p>
                <p className="mt-1 text-[12px] leading-relaxed text-[#6B7280] dark:text-[#A1A1AA]">
                  {statusMsg} You can track your order status anytime inside My Shelf.
                </p>
              </div>
            </div>
          </div>
        ) : loadingConfig ? (
          <div className="mt-6 rounded-lg border border-[#E5E7EB] p-6 text-center text-[13px] text-[#6B7280] dark:border-[#27272A] dark:text-[#A1A1AA]">
            Loading payment details…
          </div>
        ) : !activeMethodReady ? (
          <div className="mt-6 rounded-lg border border-[#FBE3CE] bg-[#FFF3E9] p-5 dark:border-[#543B2E] dark:bg-[#392920]">
            <div className="flex items-start gap-3">
              <QrCode className="mt-0.5 h-5 w-5 shrink-0 text-[#A4521C] dark:text-[#FFB783]" />
              <div>
                <h3 className="text-[14px] font-semibold text-[#111827] dark:text-[#FAFAFA]">
                  {paymentMethod === 'paypal' ? 'PayPal checkout is currently paused' : 'QR Ph code not yet uploaded'}
                </h3>
                <p className="mt-1 text-[12px] leading-relaxed text-[#6B7280] dark:text-[#A1A1AA]">
                  {paymentMethod === 'paypal'
                    ? 'Please switch to QR Ph or continue using permanently free tools.'
                    : 'QR Ph checkout is paused until the owner uploads their QR Ph code in Admin → Payments. You can switch to PayPal (International) above or use permanently free tools.'}
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-6 grid gap-6 border-t border-[#E5E7EB] pt-6 md:grid-cols-12 dark:border-[#27272A]">
            {/* Left: QR Ph or PayPal Card */}
            <div className="flex flex-col items-center rounded-lg border border-[#E5E7EB] bg-[#FAF9F6] p-4 text-center md:col-span-5 dark:border-[#27272A] dark:bg-[#1F1F23]">
              {paymentMethod === 'paypal' ? (
                <div className="w-full text-left">
                  <PayPalPaymentCard config={paypalConfig} amountPhp={pkg.pricePhp} orderRef={orderRef} />
                </div>
              ) : (
                <>
                  <div className="w-full max-w-[220px] overflow-hidden rounded-md border border-[#E5E7EB] bg-white p-2">
                    <img
                      src={qrConfig?.qrImageDataUrl}
                      alt={`QR Ph code for ${qrConfig?.accountName || 'The Idea Shelf'}`}
                      className="aspect-square w-full object-contain"
                    />
                  </div>
                  {qrConfig?.accountName && (
                    <p className="mt-3 text-[12px] font-semibold text-[#111827] dark:text-[#FAFAFA]">{qrConfig.accountName}</p>
                  )}
                  <p className="mt-1 font-mono text-[18px] font-semibold text-accent-ink tabular-nums dark:text-[#FAFAFA]">
                    PHP {pkg.pricePhp.toFixed(2)}
                  </p>
                  <p className="text-[11px] text-[#6B7280] tabular-nums dark:text-[#A1A1AA]">
                    {pkg.name} · {pkg.credits} credits
                  </p>
                </>
              )}
              {orderRef && (
                <button
                  type="button"
                  onClick={handleCopyRef}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-[8px] border border-[#E5E7EB] bg-[#FFFFFF] px-2.5 py-1 font-mono text-[11px] text-[#6B7280] hover:border-line-hover dark:border-[#27272A] dark:bg-[#18181B] dark:text-[#A1A1AA]"
                >
                  {orderRef}
                  <Copy className="h-3 w-3" />
                  {copiedRef && <span className="font-sans text-accent-ink dark:text-[#FAFAFA]">Copied</span>}
                </button>
              )}
              {paymentMethod === 'qrph' && qrConfig?.instructions && (
                <p className="mt-3 text-[11px] leading-relaxed text-[#6B7280] dark:text-[#A1A1AA]">
                  {qrConfig.instructions}
                </p>
              )}
            </div>

            {/* Right: Submit Reference Form */}
            <form onSubmit={handleSubmitClaim} className="space-y-3.5 md:col-span-7">
              <div>
                <h3 className="text-[14px] font-semibold text-[#111827] dark:text-[#FAFAFA]">
                  {paymentMethod === 'paypal'
                    ? 'Submit PayPal Transaction ID for verification'
                    : 'Submit payment reference for verification'}
                </h3>
                <p className="mt-0.5 text-[12px] text-[#6B7280] dark:text-[#A1A1AA]">
                  {paymentMethod === 'paypal'
                    ? `Scan the PayPal QR code or click Pay with PayPal / Card to pay PHP ${pkg.pricePhp.toFixed(2)}, then enter your PayPal Transaction ID below.`
                    : `After transferring PHP ${pkg.pricePhp.toFixed(2)} via QR Ph, enter your receipt reference number below. Credits are added after manual confirmation.`}
                </p>
              </div>

              {!user ? (
                <div className="rounded-md border border-[#E5E7EB] bg-[#FAF9F6] p-4 dark:border-[#27272A] dark:bg-[#1F1F23]">
                  <p className="text-[12px] text-[#6B7280] dark:text-[#A1A1AA]">
                    Sign in with Google so we can link this order to your account and add your credits once verified.
                  </p>
                  <button
                    type="button"
                    onClick={onSignIn}
                    className="mt-3 h-9 rounded-md bg-accent-fill px-4 text-[12px] font-semibold text-white hover:bg-accent-fill-hover dark:bg-[#FAFAFA] dark:text-[#09090B]"
                  >
                    Sign in with Google
                  </button>
                </div>
              ) : (
                <>
                  <div>
                    <label className="text-[12px] font-medium text-[#6B7280] dark:text-[#A1A1AA]">
                      {paymentMethod === 'paypal'
                        ? 'PayPal Transaction ID *'
                        : 'GCash / Maya / Bank Reference Number *'}
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={80}
                      value={referenceNumber}
                      onChange={(e) => setReferenceNumber(e.target.value)}
                      placeholder={paymentMethod === 'paypal' ? 'e.g. 5TY12345AB678901C' : 'e.g. 1029 4857 1234'}
                      className="mt-1 h-10 w-full rounded-md border border-[#E5E7EB] bg-[#FAF9F6] px-3 font-mono text-[13px] text-[#111827] outline-none focus:border-accent-ink dark:border-[#27272A] dark:bg-[#1F1F23] dark:text-[#FAFAFA]"
                    />
                  </div>
                  <div>
                    <label className="text-[12px] font-medium text-[#6B7280] dark:text-[#A1A1AA]">
                      {paymentMethod === 'paypal'
                        ? 'PayPal Sender Name or Email (optional)'
                        : 'Sender Name / Account (optional)'}
                    </label>
                    <input
                      type="text"
                      maxLength={120}
                      value={senderName}
                      onChange={(e) => setSenderName(e.target.value)}
                      placeholder={
                        paymentMethod === 'paypal'
                          ? 'Name or email on your PayPal account'
                          : 'Name shown on your e-wallet/bank receipt'
                      }
                      className="mt-1 h-10 w-full rounded-md border border-[#E5E7EB] bg-[#FAF9F6] px-3 text-[13px] text-[#111827] outline-none focus:border-accent-ink dark:border-[#27272A] dark:bg-[#1F1F23] dark:text-[#FAFAFA]"
                    />
                  </div>
                  <div>
                    <label className="text-[12px] font-medium text-[#6B7280] dark:text-[#A1A1AA]">
                      Notes (optional)
                    </label>
                    <textarea
                      rows={2}
                      maxLength={500}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder={
                        paymentMethod === 'paypal'
                          ? 'Optional currency/USD amount sent or PayPal note'
                          : 'Optional bank/e-wallet app name or transfer time'
                      }
                      className="mt-1 w-full rounded-md border border-[#E5E7EB] bg-[#FAF9F6] px-3 py-2 text-[13px] text-[#111827] outline-none focus:border-accent-ink dark:border-[#27272A] dark:bg-[#1F1F23] dark:text-[#FAFAFA]"
                    />
                  </div>

                  {errorMsg && (
                    <p className="text-[12px] text-[#B03931] dark:text-[#FFA39D]">{errorMsg}</p>
                  )}

                  <button
                    type="submit"
                    disabled={busy}
                    className="h-11 w-full rounded-md bg-accent-fill px-4 text-[13px] font-semibold text-white hover:bg-accent-fill-hover disabled:opacity-50 dark:bg-[#FAFAFA] dark:text-[#09090B]"
                  >
                    {busy ? 'Submitting…' : `Submit ${paymentMethod === 'paypal' ? 'PayPal' : 'QR Ph'} Reference (PHP ${pkg.pricePhp})`}
                  </button>
                  <p className="text-[11px] text-[#6B7280] dark:text-[#A1A1AA]">
                    Order stays <strong>Pending verification</strong> until approved by the owner. Submitting a reference never unlocks credits automatically.
                  </p>
                </>
              )}
            </form>
          </div>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#E5E7EB] pt-4 dark:border-[#27272A]">
          <p className="text-[12px] text-[#6B7280] dark:text-[#A1A1AA]">
            Payment methods: QR Ph (PH) · PayPal (International) · Manual verification
          </p>
          <button
            type="button"
            onClick={() => {
              onClose();
              onExploreFree();
            }}
            className="text-[13px] font-semibold text-accent-ink hover:underline whitespace-nowrap dark:text-[#FAFAFA]"
          >
            Explore free tools
          </button>
        </div>
      </div>
    </div>
  );
}
