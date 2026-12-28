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
} from '../lib/firebase';
import type { LicensedProductId, QrPhConfig } from '../lib/types';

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
        setErrorMsg(`Could not submit your ${productTitle} order right now. Please try again.`);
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
          aria-label="Close"
          className="absolute right-4 top-4 rounded-[8px] p-1.5 text-[#62677A] hover:bg-[#F3F4F8] dark:text-[#B8BDCA] dark:hover:bg-[#292C33]"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2 text-[12px] font-semibold text-[#5146D8] dark:text-[#A7A2FF]">
          <Lock className="h-3.5 w-3.5" />
          One-time full license · No subscription
        </div>
        <h2 className="mt-1 pr-8 text-[24px] font-bold tracking-[-0.02em] text-[#202339] sm:text-[28px] dark:text-[#F4F5F8]">
          Unlock {productTitle}
        </h2>
        {reason && (
          <p className="mt-2 rounded-[10px] border border-[#FBE3CE] bg-[#FFF3E9] px-3 py-2 text-[12px] font-medium text-[#9A4B16] dark:border-[#543B2E] dark:bg-[#392920] dark:text-[#FFC498]">
            {reason}
          </p>
        )}

        <div className="mt-4 grid gap-2 text-[13px] text-[#62677A] sm:grid-cols-2 dark:text-[#B8BDCA]">
          {perks.map((perk) => (
            <div key={perk} className="flex items-start gap-2">
              <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#5146D8] dark:text-[#A7A2FF]" />
              <span>{perk}</span>
            </div>
          ))}
        </div>

        {submittedRef ? (
          <div className="mt-6 rounded-[14px] border border-[#D2F2E2] bg-[#EAF9F1] p-5 dark:border-[#2C4B3F] dark:bg-[#1E312A]">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#1C7450] dark:text-[#8EE0BA]" />
              <div className="text-[12px] leading-relaxed">
                <p className="text-[14px] font-semibold text-[#202339] dark:text-[#F4F5F8]">
                  Order submitted for verification ({submittedRef})
                </p>
                <p className="mt-1 text-[#62677A] dark:text-[#B8BDCA]">
                  Once we confirm your <strong>PHP {pricePhp.toLocaleString()}</strong> QR Ph transfer, your license and watermarked offline download will unlock automatically under <strong>{user?.email}</strong>. Track status anytime inside <strong>My Shelf</strong>.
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
              <div className="text-[12px]">
                <p className="text-[14px] font-semibold text-[#202339] dark:text-[#F4F5F8]">QR Ph checkout not yet configured</p>
                <p className="mt-1 text-[#62677A] dark:text-[#B8BDCA]">
                  Please upload your QR Ph code in <strong>Admin → QR Ph Payments</strong> to accept paid licenses.
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-6 grid gap-6 border-t border-[#E8E9F0] pt-6 md:grid-cols-12 dark:border-[#353842]">
            <div className="flex flex-col items-center rounded-[14px] border border-[#E8E9F0] bg-[#FAFAFC] p-4 text-center md:col-span-5 dark:border-[#353842] dark:bg-[#292C33]">
              <div className="w-full max-w-[210px] overflow-hidden rounded-[10px] border border-[#E8E9F0] bg-white p-2">
                <img
                  src={qrConfig?.qrImageDataUrl}
                  alt={`QR Ph code for ${qrConfig?.accountName || 'The Idea Shelf'}`}
                  className="aspect-square w-full object-contain"
                />
              </div>
              {qrConfig?.accountName && (
                <p className="mt-2.5 text-[12px] font-semibold text-[#202339] dark:text-[#F4F5F8]">{qrConfig.accountName}</p>
              )}
              <p className="mt-1 font-mono text-[20px] font-semibold text-[#5146D8] tabular-nums dark:text-[#A7A2FF]">
                PHP {pricePhp.toLocaleString()}.00
              </p>
              <p className="text-[11px] text-[#62677A] dark:text-[#B8BDCA]">{packageName} · One-time</p>
              {orderRef && (
                <button
                  type="button"
                  onClick={handleCopy}
                  className="mt-2.5 inline-flex items-center gap-1.5 rounded-[8px] border border-[#E8E9F0] bg-[#FFFFFF] px-2.5 py-1 font-mono text-[11px] text-[#62677A] dark:border-[#353842] dark:bg-[#22242A] dark:text-[#B8BDCA]"
                >
                  {orderRef}
                  <Copy className="h-3 w-3" />
                  {copiedRef && <span className="font-sans text-[#5146D8] dark:text-[#A7A2FF]">Copied</span>}
                </button>
              )}
              {qrConfig?.instructions && (
                <p className="mt-2.5 text-[11px] leading-relaxed text-[#62677A] dark:text-[#B8BDCA]">{qrConfig.instructions}</p>
              )}
            </div>

            <form onSubmit={handleSubmit} className="space-y-3 md:col-span-7">
              <div>
                <h3 className="text-[14px] font-semibold text-[#202339] dark:text-[#F4F5F8]">Submit QR Ph payment reference</h3>
                <p className="mt-0.5 text-[12px] text-[#62677A] dark:text-[#B8BDCA]">
                  Transfer <strong>PHP {pricePhp.toLocaleString()}.00</strong> via GCash, Maya, or any PH bank app, then enter your reference number below.
                </p>
              </div>
              {!user ? (
                <div className="rounded-[12px] border border-[#E8E9F0] bg-[#FAFAFC] p-4 dark:border-[#353842] dark:bg-[#292C33]">
                  <p className="text-[12px] text-[#62677A] dark:text-[#B8BDCA]">
                    Sign in with Google so your permanent license and watermarked download are tied to your verified email.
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
                  <p className="text-[12px] text-[#62677A] dark:text-[#B8BDCA]">
                    License will be issued to: <strong className="text-[#202339] dark:text-[#F4F5F8]">{user.email}</strong>
                  </p>
                  <input
                    required
                    maxLength={80}
                    value={referenceNumber}
                    onChange={(e) => setReferenceNumber(e.target.value)}
                    placeholder="GCash / Maya / Bank Reference Number *"
                    className="h-10 w-full rounded-[10px] border border-[#E8E9F0] bg-[#FAFAFC] px-3 font-mono text-[13px] text-[#202339] outline-none focus:border-[#5146D8] dark:border-[#353842] dark:bg-[#292C33] dark:text-[#F4F5F8]"
                  />
                  <input
                    maxLength={120}
                    value={senderName}
                    onChange={(e) => setSenderName(e.target.value)}
                    placeholder="Sender name on receipt (optional)"
                    className="h-10 w-full rounded-[10px] border border-[#E8E9F0] bg-[#FAFAFC] px-3 text-[13px] text-[#202339] outline-none focus:border-[#5146D8] dark:border-[#353842] dark:bg-[#292C33] dark:text-[#F4F5F8]"
                  />
                  <textarea
                    rows={2}
                    maxLength={500}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Optional bank/e-wallet app name or transfer time"
                    className="w-full rounded-[10px] border border-[#E8E9F0] bg-[#FAFAFC] px-3 py-2 text-[13px] text-[#202339] outline-none focus:border-[#5146D8] dark:border-[#353842] dark:bg-[#292C33] dark:text-[#F4F5F8]"
                  />
                  {errorMsg && <p className="text-[12px] text-[#B03931] dark:text-[#FFA39D]">{errorMsg}</p>}
                  <button
                    type="submit"
                    disabled={busy}
                    className="h-11 w-full rounded-[10px] bg-[#5146D8] px-4 text-[13px] font-semibold text-white hover:bg-[#4237C4] disabled:opacity-50 dark:bg-[#A7A2FF] dark:text-[#17181C]"
                  >
                    {busy ? 'Submitting…' : `Submit Order (PHP ${pricePhp.toLocaleString()})`}
                  </button>
                  <p className="text-[11px] text-[#62677A] dark:text-[#B8BDCA]">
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
