import { useEffect, useState } from 'react';
import { Check, CheckCircle2, Copy, Globe, Lock, QrCode, X } from 'lucide-react';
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
import type { LicensedProductId, PaymentMethod, PayPalConfig, QrPhConfig } from '../lib/types';
import { PayPalPaymentCard, resolvePayPalConfig } from './PayPalPaymentCard';
import { trackAddToCart, trackBeginCheckout } from '../lib/analytics';

export interface SoftwareLicenseModalProps {
  open: boolean;
  onClose: () => void;
  user: User | null;
  onSignIn: () => void;
  productId: LicensedProductId;
  productTitle: string;
  packageName: string; // max 40 chars for Firestore rule
  pricePhp: number;
  perks: string[];
  reason?: string;
}

export function SoftwareLicenseModal({
  open,
  onClose,
  user,
  onSignIn,
  productId,
  productTitle,
  packageName,
  pricePhp,
  perks,
  reason,
}: SoftwareLicenseModalProps) {
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('qrph');
  const [qrConfig, setQrConfig] = useState<QrPhConfig | null>(null);
  const [paypalConfig, setPaypalConfig] = useState<PayPalConfig | null>(null);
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
    const item = {
      item_id: productId,
      item_name: productTitle,
      item_category: 'Digital Product',
      price: pricePhp,
    };
    trackAddToCart(item);
    trackBeginCheckout(item, paymentMethod);
    setSubmittedRef(null);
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

    fetch('/api/payments/qrph/reference', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ packageId: productId }),
    })
      .then((r) => r.json())
      .then((d) => {
        if (typeof d.orderRef === 'string') setOrderRef(d.orderRef);
      })
      .catch(() => {});
  }, [open, productId]);

  if (!open) return null;

  const qrReady = Boolean(qrConfig && qrConfig.enabled && qrConfig.qrImageDataUrl);
  const effectivePaypal = resolvePayPalConfig(paypalConfig);
  const paypalReady = Boolean(effectivePaypal.enabled && effectivePaypal.paypalMeUrl);
  const activeMethodReady = paymentMethod === 'paypal' ? paypalReady : qrReady;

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
      setErrorMsg(
        paymentMethod === 'paypal'
          ? 'Enter your PayPal Transaction ID or receipt reference number.'
          : 'Enter your GCash, Maya, or bank receipt reference number.',
      );
      return;
    }

    setBusy(true);
    try {
      let finalRef = orderRef;
      if (!/^TIS-\d{4}-[A-Z0-9]{8}$/.test(finalRef)) {
        const res = await fetch('/api/payments/qrph/reference', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ packageId: productId }),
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
        packageId: productId,
        packageName: packageName.slice(0, 40),
        amountPhp: pricePhp,
        credits: 0,
        paymentMethod,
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
        setErrorMsg(`Could not submit your ${productTitle} order right now. Please try again.`);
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
          aria-label="Close"
          className="absolute right-4 top-4 rounded-[4px] p-1.5 text-[#6B7280] hover:bg-[#F4F4F5] dark:text-[#A1A1AA] dark:hover:bg-[#1F1F23]"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2 text-[12px] font-semibold text-accent-ink dark:text-[#FAFAFA]">
          <Lock className="h-3.5 w-3.5" />
          One-time full license · No subscription
        </div>
        <h2 className="mt-1 pr-8 text-[24px] font-bold tracking-[-0.02em] text-[#111827] sm:text-[28px] dark:text-[#FAFAFA]">
          Unlock {productTitle}
        </h2>
        {reason && (
          <p className="mt-2 rounded-md border border-[#FBE3CE] bg-[#FFF3E9] px-3 py-2 text-[12px] font-medium text-[#9A4B16] dark:border-[#543B2E] dark:bg-[#392920] dark:text-[#FFC498]">
            {reason}
          </p>
        )}

        <div className="mt-4 grid gap-2 text-[13px] text-[#6B7280] sm:grid-cols-2 dark:text-[#A1A1AA]">
          {perks.map((perk) => (
            <div key={perk} className="flex items-start gap-2">
              <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent-ink dark:text-[#FAFAFA]" />
              <span>{perk}</span>
            </div>
          ))}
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

        {submittedRef ? (
          <div className="mt-6 rounded-lg border border-[#D2F2E2] bg-[#EAF9F1] p-5 dark:border-[#2C4B3F] dark:bg-[#1E312A]">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#1C7450] dark:text-[#8EE0BA]" />
              <div className="text-[12px] leading-relaxed">
                <p className="text-[14px] font-semibold text-[#111827] dark:text-[#FAFAFA]">
                  Order submitted for verification ({submittedRef})
                </p>
                <p className="mt-1 text-[#6B7280] dark:text-[#A1A1AA]">
                  Once we confirm your <strong>PHP {pricePhp.toLocaleString()}</strong> {paymentMethod === 'paypal' ? 'PayPal' : 'QR Ph'} payment, your license and download will unlock automatically under <strong>{user?.email}</strong>. Track status anytime inside <strong>My Shelf</strong>.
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
              <div className="text-[12px]">
                <p className="text-[14px] font-semibold text-[#111827] dark:text-[#FAFAFA]">
                  {paymentMethod === 'paypal' ? 'PayPal checkout is currently paused' : 'QR Ph checkout not yet configured'}
                </p>
                <p className="mt-1 text-[#6B7280] dark:text-[#A1A1AA]">
                  {paymentMethod === 'paypal'
                    ? 'Please switch to QR Ph or check back shortly.'
                    : 'Please upload your QR Ph code in Admin → Payments, or switch to PayPal (International) above.'}
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-6 grid gap-6 border-t border-[#E5E7EB] pt-6 md:grid-cols-12 dark:border-[#27272A]">
            <div className="flex flex-col items-center rounded-lg border border-[#E5E7EB] bg-[#FAF9F6] p-4 text-center md:col-span-5 dark:border-[#27272A] dark:bg-[#1F1F23]">
              {paymentMethod === 'paypal' ? (
                <div className="w-full text-left">
                  <PayPalPaymentCard config={paypalConfig} amountPhp={pricePhp} orderRef={orderRef} />
                </div>
              ) : (
                <>
                  <div className="w-full max-w-[210px] overflow-hidden rounded-md border border-[#E5E7EB] bg-white p-2">
                    <img
                      src={qrConfig?.qrImageDataUrl}
                      alt={`QR Ph code for ${qrConfig?.accountName || 'The Idea Shelf'}`}
                      className="aspect-square w-full object-contain"
                    />
                  </div>
                  {qrConfig?.accountName && (
                    <p className="mt-2.5 text-[12px] font-semibold text-[#111827] dark:text-[#FAFAFA]">{qrConfig.accountName}</p>
                  )}
                  <p className="mt-1 font-mono text-[20px] font-semibold text-accent-ink tabular-nums dark:text-[#FAFAFA]">
                    PHP {pricePhp.toLocaleString()}.00
                  </p>
                  <p className="text-[11px] text-[#6B7280] dark:text-[#A1A1AA]">{packageName} · One-time</p>
                </>
              )}
              {orderRef && (
                <button
                  type="button"
                  onClick={handleCopy}
                  className="mt-2.5 inline-flex items-center gap-1.5 rounded-[4px] border border-[#E5E7EB] bg-[#FFFFFF] px-2.5 py-1 font-mono text-[11px] text-[#6B7280] dark:border-[#27272A] dark:bg-[#18181B] dark:text-[#A1A1AA]"
                >
                  {orderRef}
                  <Copy className="h-3 w-3" />
                  {copiedRef && <span className="font-sans text-accent-ink dark:text-[#FAFAFA]">Copied</span>}
                </button>
              )}
              {paymentMethod === 'qrph' && qrConfig?.instructions && (
                <p className="mt-2.5 text-[11px] leading-relaxed text-[#6B7280] dark:text-[#A1A1AA]">{qrConfig.instructions}</p>
              )}
            </div>

            <form onSubmit={handleSubmit} className="space-y-3 md:col-span-7">
              <div>
                <h3 className="text-[14px] font-semibold text-[#111827] dark:text-[#FAFAFA]">
                  {paymentMethod === 'paypal' ? 'Submit PayPal Transaction ID' : 'Submit QR Ph payment reference'}
                </h3>
                <p className="mt-0.5 text-[12px] text-[#6B7280] dark:text-[#A1A1AA]">
                  {paymentMethod === 'paypal'
                    ? `Scan the PayPal QR code or click Pay with PayPal / Card to pay PHP ${pricePhp.toLocaleString()}.00, then enter your PayPal Transaction ID below.`
                    : `Transfer PHP ${pricePhp.toLocaleString()}.00 via GCash, Maya, or any PH bank app, then enter your reference number below.`}
                </p>
              </div>
              {!user ? (
                <div className="rounded-md border border-[#E5E7EB] bg-[#FAF9F6] p-4 dark:border-[#27272A] dark:bg-[#1F1F23]">
                  <p className="text-[12px] text-[#6B7280] dark:text-[#A1A1AA]">
                    Sign in with Google so your permanent license and download are tied to your verified email.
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
                  <p className="text-[12px] text-[#6B7280] dark:text-[#A1A1AA]">
                    License will be issued to: <strong className="text-[#111827] dark:text-[#FAFAFA]">{user.email}</strong>
                  </p>
                  <input
                    required
                    maxLength={80}
                    value={referenceNumber}
                    onChange={(e) => setReferenceNumber(e.target.value)}
                    placeholder={
                      paymentMethod === 'paypal'
                        ? 'PayPal Transaction ID / Receipt Number *'
                        : 'GCash / Maya / Bank Reference Number *'
                    }
                    className="h-10 w-full rounded-md border border-[#E5E7EB] bg-[#FAF9F6] px-3 font-mono text-[13px] text-[#111827] outline-none focus:border-accent-ink dark:border-[#27272A] dark:bg-[#1F1F23] dark:text-[#FAFAFA]"
                  />
                  <input
                    maxLength={120}
                    value={senderName}
                    onChange={(e) => setSenderName(e.target.value)}
                    placeholder={
                      paymentMethod === 'paypal'
                        ? 'PayPal sender name or email (optional)'
                        : 'Sender name on receipt (optional)'
                    }
                    className="h-10 w-full rounded-md border border-[#E5E7EB] bg-[#FAF9F6] px-3 text-[13px] text-[#111827] outline-none focus:border-accent-ink dark:border-[#27272A] dark:bg-[#1F1F23] dark:text-[#FAFAFA]"
                  />
                  <textarea
                    rows={2}
                    maxLength={500}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder={
                      paymentMethod === 'paypal'
                        ? 'Optional currency sent (e.g., USD amount) or transfer note'
                        : 'Optional bank/e-wallet app name or transfer time'
                    }
                    className="w-full rounded-md border border-[#E5E7EB] bg-[#FAF9F6] px-3 py-2 text-[13px] text-[#111827] outline-none focus:border-accent-ink dark:border-[#27272A] dark:bg-[#1F1F23] dark:text-[#FAFAFA]"
                  />
                  {errorMsg && <p className="text-[12px] text-[#B03931] dark:text-[#FFA39D]">{errorMsg}</p>}
                  <button
                    type="submit"
                    disabled={busy}
                    className="h-11 w-full rounded-md bg-accent-fill px-4 text-[13px] font-semibold text-white hover:bg-accent-fill-hover disabled:opacity-50 dark:bg-[#FAFAFA] dark:text-[#09090B]"
                  >
                    {busy ? 'Submitting…' : `Submit ${paymentMethod === 'paypal' ? 'PayPal' : 'QR Ph'} Order (PHP ${pricePhp.toLocaleString()})`}
                  </button>
                  <p className="text-[11px] text-[#6B7280] dark:text-[#A1A1AA]">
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
