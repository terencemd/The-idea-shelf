import { useEffect, useState } from 'react';
import { addDoc, collection, db, doc, getDoc, getDocs, handleFirestoreError, limit, OperationType, query, where, type User } from '../lib/firebase';
import type { DigitalProduct, PaymentOrder, ProductEntitlement, ToolDefinition } from '../lib/types';
import { getProductImage } from '../data/productImages';

interface MyShelfProps {
  user: User | null;
  creditBalance: number;
  freeUsesRemaining: number;
  favorites: string[];
  recentTools: string[];
  wishlist: string[];
  allTools: ToolDefinition[];
  products: DigitalProduct[];
  onSignIn: () => void;
  onSignOut: () => void;
  onOpenPaywall: () => void;
  onOpenTool: (tool: ToolDefinition) => void;
  onOpenProduct: (product: DigitalProduct) => void;
  onOpenShiftCraft?: () => void;
  onOpenRentfolio?: () => void;
}

export function MyShelfView({
  user,
  creditBalance,
  freeUsesRemaining,
  favorites,
  recentTools,
  wishlist,
  allTools,
  products,
  onSignIn,
  onSignOut,
  onOpenPaywall,
  onOpenTool,
  onOpenProduct,
  onOpenShiftCraft,
  onOpenRentfolio,
}: MyShelfProps) {
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketMessage, setTicketMessage] = useState('');
  const [ticketStatus, setTicketStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [paymentOrders, setPaymentOrders] = useState<PaymentOrder[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [shiftcraftLicense, setShiftcraftLicense] = useState<ProductEntitlement | null>(null);
  const [rentfolioLicense, setRentfolioLicense] = useState<ProductEntitlement | null>(null);

  useEffect(() => {
    if (!user) {
      setPaymentOrders([]);
      setShiftcraftLicense(null);
      setRentfolioLicense(null);
      return;
    }
    let cancelled = false;
    setOrdersLoading(true);
    const q = query(collection(db, 'paymentOrders'), where('userId', '==', user.uid), limit(25));
    Promise.all([
      getDocs(q),
      getDoc(doc(db, 'productEntitlements', `${user.uid}_shiftcraft`)).catch(() => null),
      getDoc(doc(db, 'productEntitlements', `${user.uid}_rentfolio`)).catch(() => null),
    ])
      .then(([snap, shfSnap, rntSnap]) => {
        if (cancelled) return;
        const rows: PaymentOrder[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<PaymentOrder, 'id'>),
        }));
        rows.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
        setPaymentOrders(rows);
        if (shfSnap && shfSnap.exists()) {
          const data = shfSnap.data() as ProductEntitlement;
          setShiftcraftLicense(data.status === 'active' ? data : null);
        } else {
          setShiftcraftLicense(null);
        }
        if (rntSnap && rntSnap.exists()) {
          const data = rntSnap.data() as ProductEntitlement;
          setRentfolioLicense(data.status === 'active' ? data : null);
        } else {
          setRentfolioLicense(null);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setPaymentOrders([]);
          setShiftcraftLicense(null);
          setRentfolioLicense(null);
        }
      })
      .finally(() => {
        if (!cancelled) setOrdersLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [user]);

  if (!user) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <h1 className="font-serif text-3xl font-semibold text-[#17243B] dark:text-white">My Shelf</h1>
        <p className="mt-3 text-sm text-[#475467] dark:text-slate-300">
          Sign in with Google to save your tools, manage credit packages, access purchased downloads, and track support tickets across devices.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <button type="button" onClick={onSignIn} className="rounded-lg bg-[#147D78] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0F5C59]">
            Sign in with Google
          </button>
          <button type="button" onClick={onOpenPaywall} className="rounded-lg border border-[#E5E7EB] dark:border-slate-700 px-5 py-2.5 text-sm font-medium">
            View Credit Packages
          </button>
        </div>
        <p className="mt-4 text-xs text-[#667085]">
          Guest balance: {freeUsesRemaining} complimentary eligible tool use{freeUsesRemaining === 1 ? '' : 's'} remaining.
        </p>
      </div>
    );
  }

  const savedToolObjects = allTools.filter((t) => favorites.includes(t.id));
  const recentToolObjects = recentTools
    .map((id) => allTools.find((t) => t.id === id))
    .filter((t): t is ToolDefinition => Boolean(t));
  const wishlistObjects = products.filter((p) => wishlist.includes(p.id));

  const submitTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (ticketSubject.trim().length < 3 || ticketMessage.trim().length < 5) {
      setTicketStatus('Please include a short subject and description.');
      return;
    }
    setBusy(true);
    setTicketStatus(null);
    try {
      await addDoc(collection(db, 'supportTickets'), {
        userId: user.uid,
        userEmail: user.email || '',
        subject: ticketSubject.trim().slice(0, 200),
        message: ticketMessage.trim().slice(0, 4000),
        status: 'open',
        createdAt: new Date().toISOString(),
      });
      setTicketSubject('');
      setTicketMessage('');
      setTicketStatus('Support ticket submitted. Our team will review it promptly.');
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.CREATE, 'supportTickets');
      } catch {
        setTicketStatus('Could not submit ticket right now. Ensure your account email is verified.');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5E7EB] dark:border-slate-800 pb-6">
        <div>
          <p className="text-xs text-[#667085]">Personal Dashboard</p>
          <h1 className="mt-1 font-serif text-3xl font-semibold text-[#17243B] dark:text-white">
            {user.displayName ? `Welcome, ${user.displayName}` : 'My Shelf'}
          </h1>
          <p className="mt-0.5 text-sm text-[#667085]">{user.email}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={onOpenPaywall} className="rounded-lg bg-[#147D78] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0F5C59]">
            Buy Credits
          </button>
          <button type="button" onClick={onSignOut} className="rounded-lg border border-[#E5E7EB] dark:border-slate-700 px-4 py-2 text-sm font-medium">
            Sign Out
          </button>
        </div>
      </div>

      {/* Wallet & Usage Strip */}
      <div className="grid gap-6 border-b border-[#E5E7EB] dark:border-slate-800 pb-8 sm:grid-cols-4">
        <div>
          <p className="text-xs text-[#667085]">Credit Balance</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-[#17243B] dark:text-white tabular-nums">{creditBalance}</p>
        </div>
        <div>
          <p className="text-xs text-[#667085]">Complimentary Uses Left</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-[#147D78] tabular-nums">{freeUsesRemaining} / 3</p>
        </div>
        <div>
          <p className="text-xs text-[#667085]">Purchased Products</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-[#17243B] dark:text-white tabular-nums">
            {(shiftcraftLicense ? 1 : 0) + (rentfolioLicense ? 1 : 0)}
          </p>
        </div>
        <div>
          <p className="text-xs text-[#667085]">Saved Tools</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-[#17243B] dark:text-white tabular-nums">{savedToolObjects.length}</p>
        </div>
      </div>

      {/* Saved & Recent Tools */}
      <div className="grid gap-10 lg:grid-cols-2">
        <section>
          <h2 className="font-serif text-xl font-semibold text-[#17243B] dark:text-white">Favorite Tools</h2>
          {savedToolObjects.length === 0 ? (
            <p className="mt-3 text-sm text-[#667085]">Save any tool from its workspace to keep it pinned here.</p>
          ) : (
            <div className="mt-3 divide-y divide-[#E5E7EB] dark:divide-slate-800">
              {savedToolObjects.map((t) => (
                <button key={t.id} type="button" onClick={() => onOpenTool(t)} className="flex w-full items-center justify-between py-3 text-left text-sm hover:text-[#147D78]">
                  <span className="font-medium text-[#17243B] dark:text-white">{t.name}</span>
                  <span className="text-xs text-[#667085]">{t.permanentlyFree ? 'Free' : `${t.creditCost} cr`}</span>
                </button>
              ))}
            </div>
          )}
        </section>

        <section>
          <h2 className="font-serif text-xl font-semibold text-[#17243B] dark:text-white">Recently Used Tools</h2>
          {recentToolObjects.length === 0 ? (
            <p className="mt-3 text-sm text-[#667085]">Your recently completed tools will appear here automatically.</p>
          ) : (
            <div className="mt-3 divide-y divide-[#E5E7EB] dark:divide-slate-800">
              {recentToolObjects.map((t) => (
                <button key={t.id} type="button" onClick={() => onOpenTool(t)} className="flex w-full items-center justify-between py-3 text-left text-sm hover:text-[#147D78]">
                  <span className="font-medium text-[#17243B] dark:text-white">{t.name}</span>
                  <span className="text-xs text-[#667085]">{t.outputFormat}</span>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* QR Ph Credit Orders */}
      <section className="border-t border-[#E5E7EB] dark:border-slate-800 pt-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-serif text-xl font-semibold text-[#17243B] dark:text-white">QR Ph Payment History</h2>
          <button type="button" onClick={onOpenPaywall} className="text-xs font-semibold text-[#147D78] hover:underline">
            + Buy more credits
          </button>
        </div>
        {ordersLoading ? (
          <p className="mt-3 text-sm text-[#667085]">Loading payment orders…</p>
        ) : paymentOrders.length === 0 ? (
          <p className="mt-3 text-sm text-[#667085]">No QR Ph credit orders submitted yet.</p>
        ) : (
          <div className="mt-4 overflow-x-auto rounded-xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-[#131C2D]">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E5E7EB] dark:border-slate-800 text-[#667085]">
                <tr>
                  <th className="px-4 py-2.5">Order Ref</th>
                  <th className="px-4 py-2.5">Package</th>
                  <th className="px-4 py-2.5">Amount</th>
                  <th className="px-4 py-2.5">QR Ph Ref #</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5">Submitted</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB] dark:divide-slate-800">
                {paymentOrders.map((order) => (
                  <tr key={order.id}>
                    <td className="px-4 py-2.5 font-mono text-[#17243B] dark:text-white">{order.orderRef}</td>
                    <td className="px-4 py-2.5">
                      {order.packageId === 'shiftcraft' || order.packageId === 'rentfolio' ? (
                        <span className="font-medium text-[#147D78]">{order.packageName} (Full License)</span>
                      ) : (
                        `${order.packageName} (${order.credits} cr)`
                      )}
                    </td>
                    <td className="px-4 py-2.5 font-mono tabular-nums">PHP {order.amountPhp.toFixed(2)}</td>
                    <td className="px-4 py-2.5 font-mono text-[#667085]">{order.referenceNumber}</td>
                    <td className="px-4 py-2.5 font-medium capitalize">
                      <span
                        className={
                          order.status === 'verified'
                            ? 'text-[#147D78]'
                            : order.status === 'rejected'
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-[#8B5E1A] dark:text-[#E9A84A]'
                        }
                      >
                        {order.status.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-[#667085]">
                      {order.createdAt ? new Date(order.createdAt).toLocaleDateString() : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Wishlist & Downloads */}
      <section className="border-t border-[#E5E7EB] dark:border-slate-800 pt-8">
        <h2 className="font-serif text-xl font-semibold text-[#17243B] dark:text-white">Licensed Software &amp; Wishlist</h2>
        {shiftcraftLicense || rentfolioLicense ? (
          <div className="mt-4 space-y-3">
            {shiftcraftLicense && (
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#147D78]/40 bg-[#E1F3F2]/50 dark:bg-[#147D78]/15 p-5">
                <div className="flex items-center gap-4 min-w-0">
                  <div className="aspect-[4/3] w-20 shrink-0 overflow-hidden rounded-lg border border-[#E4DAC7] bg-[#FCF1DD] p-1">
                    <img src={getProductImage('shiftcraft', 'ShiftCraft').src} alt={getProductImage('shiftcraft', 'ShiftCraft').alt} loading="lazy" className="h-full w-full rounded object-contain" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#147D78]">Active Full License</p>
                    <h3 className="font-serif text-lg font-semibold text-[#17243B] dark:text-white">ShiftCraft</h3>
                    <p className="mt-0.5 font-mono text-[11px] text-[#475467] dark:text-slate-300">
                      License: {shiftcraftLicense.licenseId} · Order: {shiftcraftLicense.orderRef}
                    </p>
                    <p className="mt-1 text-xs text-[#5F6878] dark:text-slate-400">
                      Open ShiftCraft to export Excel/CSV/JSON or download your watermarked standalone offline HTML copy.
                    </p>
                  </div>
                </div>
                {onOpenShiftCraft && (
                  <button type="button" onClick={onOpenShiftCraft} className="rounded-lg bg-[#147D78] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#0F5C59] whitespace-nowrap">
                    Open Full ShiftCraft
                  </button>
                )}
              </div>
            )}
            {rentfolioLicense && (
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#147D78]/40 bg-[#E1F3F2]/50 dark:bg-[#147D78]/15 p-5">
                <div className="flex items-center gap-4 min-w-0">
                  <div className="aspect-[4/3] w-20 shrink-0 overflow-hidden rounded-lg border border-[#E4DAC7] bg-[#FCF1DD] p-1">
                    <img src={getProductImage('rentfolio', 'Rentfolio').src} alt={getProductImage('rentfolio', 'Rentfolio').alt} loading="lazy" className="h-full w-full rounded object-contain" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#147D78]">Active Full License</p>
                    <h3 className="font-serif text-lg font-semibold text-[#17243B] dark:text-white">Rentfolio</h3>
                    <p className="mt-0.5 font-mono text-[11px] text-[#475467] dark:text-slate-300">
                      License: {rentfolioLicense.licenseId} · Order: {rentfolioLicense.orderRef}
                    </p>
                    <p className="mt-1 text-xs text-[#5F6878] dark:text-slate-400">
                      Open Rentfolio to export Excel/CSV/JSON or download your watermarked standalone offline HTML copy.
                    </p>
                  </div>
                </div>
                {onOpenRentfolio && (
                  <button type="button" onClick={onOpenRentfolio} className="rounded-lg bg-[#147D78] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#0F5C59] whitespace-nowrap">
                    Open Full Rentfolio
                  </button>
                )}
              </div>
            )}
          </div>
        ) : (
          <p className="mt-2 text-sm text-[#667085]">
            No active software licenses yet. Try ShiftCraft or Rentfolio free on the web, or verify a QR Ph purchase to unlock full access and watermarked offline downloads.
          </p>
        )}
        {wishlistObjects.length > 0 && (
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {wishlistObjects.map((p) => {
              const img = getProductImage(p.id, p.name);
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onOpenProduct(p)}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-[#E4DAC7] dark:border-slate-800 bg-[#FCF8EF] dark:bg-[#131C2D] text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-[#147D78]/70"
                >
                  <div className="aspect-[4/3] w-full overflow-hidden border-b border-[#E4DAC7]/70 dark:border-slate-800 bg-[#FCF1DD] dark:bg-[#F5E9D3] p-2">
                    <img
                      src={img.src}
                      alt={img.alt}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full rounded-lg object-contain transition-transform duration-300 group-hover:-translate-y-0.5"
                    />
                  </div>
                  <div className="p-4">
                    <p className="text-xs text-[#5F6878] dark:text-slate-400">{p.category}</p>
                    <p className="mt-1 font-semibold text-[#17243B] dark:text-white group-hover:text-[#147D78]">{p.name}</p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Support Ticket Form */}
      <section className="border-t border-[#E5E7EB] dark:border-slate-800 pt-8">
        <h2 className="font-serif text-xl font-semibold text-[#17243B] dark:text-white">Submit a Support Ticket</h2>
        <form onSubmit={submitTicket} className="mt-4 max-w-xl space-y-3">
          <input value={ticketSubject} onChange={(e) => setTicketSubject(e.target.value)} placeholder="Subject" className="w-full rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 text-sm" />
          <textarea rows={4} value={ticketMessage} onChange={(e) => setTicketMessage(e.target.value)} placeholder="Describe your question, order reference, or issue…" className="w-full rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] p-3 text-sm" />
          {ticketStatus && <p className="text-xs text-[#147D78]">{ticketStatus}</p>}
          <button type="submit" disabled={busy} className="rounded-lg bg-[#17243B] dark:bg-[#147D78] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
            {busy ? 'Submitting…' : 'Send Support Ticket'}
          </button>
        </form>
      </section>
    </div>
  );
}
