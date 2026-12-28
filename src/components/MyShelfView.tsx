import { useEffect, useState } from 'react';
import {
  addDoc,
  collection,
  db,
  doc,
  getDoc,
  getDocs,
  handleFirestoreError,
  limit,
  OperationType,
  query,
  where,
  type User,
} from '../lib/firebase';
import type { DigitalProduct, PaymentOrder, ProductEntitlement, ToolDefinition } from '../lib/types';
import { ProductIllustration, ToolIcon } from './ShelfAssets';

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
  onOpenPayrollPro?: () => void;
  onOpenStatsPro?: () => void;
  onOpenMedBoardQBank?: () => void;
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
  onOpenPayrollPro,
  onOpenStatsPro,
  onOpenMedBoardQBank,
}: MyShelfProps) {
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketMessage, setTicketMessage] = useState('');
  const [ticketStatus, setTicketStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [paymentOrders, setPaymentOrders] = useState<PaymentOrder[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [shiftcraftLicense, setShiftcraftLicense] = useState<ProductEntitlement | null>(null);
  const [rentfolioLicense, setRentfolioLicense] = useState<ProductEntitlement | null>(null);
  const [payrollLicense, setPayrollLicense] = useState<ProductEntitlement | null>(null);
  const [statsLicense, setStatsLicense] = useState<ProductEntitlement | null>(null);
  const [qbankLicense, setQbankLicense] = useState<ProductEntitlement | null>(null);

  useEffect(() => {
    if (!user) {
      setPaymentOrders([]);
      setShiftcraftLicense(null);
      setRentfolioLicense(null);
      setPayrollLicense(null);
      setStatsLicense(null);
      setQbankLicense(null);
      return;
    }
    let cancelled = false;
    setOrdersLoading(true);
    const q = query(collection(db, 'paymentOrders'), where('userId', '==', user.uid), limit(25));
    const readActive = (snap: { exists: () => boolean; data: () => unknown } | null): ProductEntitlement | null => {
      if (!snap || !snap.exists()) return null;
      const data = snap.data() as ProductEntitlement;
      return data.status === 'active' ? data : null;
    };
    Promise.all([
      getDocs(q),
      getDoc(doc(db, 'productEntitlements', `${user.uid}_shiftcraft`)).catch(() => null),
      getDoc(doc(db, 'productEntitlements', `${user.uid}_rentfolio`)).catch(() => null),
      getDoc(doc(db, 'productEntitlements', `${user.uid}_ph-salary-payroll-pro`)).catch(() => null),
      getDoc(doc(db, 'productEntitlements', `${user.uid}_research-stats-pro`)).catch(() => null),
      getDoc(doc(db, 'productEntitlements', `${user.uid}_med-board-qbank`)).catch(() => null),
    ])
      .then(([snap, shfSnap, rntSnap, paySnap, rstSnap, mbqSnap]) => {
        if (cancelled) return;
        const rows: PaymentOrder[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<PaymentOrder, 'id'>),
        }));
        rows.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
        setPaymentOrders(rows);
        setShiftcraftLicense(readActive(shfSnap));
        setRentfolioLicense(readActive(rntSnap));
        setPayrollLicense(readActive(paySnap));
        setStatsLicense(readActive(rstSnap));
        setQbankLicense(readActive(mbqSnap));
      })
      .catch(() => {
        if (!cancelled) {
          setPaymentOrders([]);
          setShiftcraftLicense(null);
          setRentfolioLicense(null);
          setPayrollLicense(null);
          setStatsLicense(null);
          setQbankLicense(null);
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
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <h1 className="text-[32px] font-bold tracking-[-0.025em] text-[#202339] dark:text-[#F4F5F8]">My Shelf</h1>
        <p className="mt-3 text-[15px] leading-relaxed text-[#62677A] dark:text-[#B8BDCA]">
          Sign in with Google to save your favorite tools, track credits, access licensed software, and manage support requests.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={onSignIn}
            className="h-11 rounded-[10px] bg-[#5146D8] px-5 text-[14px] font-semibold text-white hover:bg-[#4237C4] dark:bg-[#A7A2FF] dark:text-[#17181C]"
          >
            Sign in with Google
          </button>
          <button
            type="button"
            onClick={onOpenPaywall}
            className="h-11 rounded-[10px] border border-[#E8E9F0] bg-[#FFFFFF] px-5 text-[14px] font-medium text-[#202339] hover:border-[#5146D8]/40 dark:border-[#353842] dark:bg-[#22242A] dark:text-[#F4F5F8]"
          >
            View Credit Packages
          </button>
        </div>
        <p className="mt-4 text-[12px] text-[#62677A] dark:text-[#B8BDCA]">
          Guest balance: {freeUsesRemaining} free eligible tool use{freeUsesRemaining === 1 ? '' : 's'} left.
        </p>
      </div>
    );
  }

  const savedToolObjects = allTools.filter((t) => favorites.includes(t.id));
  const recentToolObjects = recentTools
    .map((id) => allTools.find((t) => t.id === id))
    .filter((t): t is ToolDefinition => Boolean(t));
  const wishlistObjects = products.filter((p) => wishlist.includes(p.id));
  const activeLicenseCount =
    (shiftcraftLicense ? 1 : 0) +
    (rentfolioLicense ? 1 : 0) +
    (payrollLicense ? 1 : 0) +
    (statsLicense ? 1 : 0) +
    (qbankLicense ? 1 : 0);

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
      setTicketStatus('Support ticket submitted. We will review it shortly.');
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

  const licensedRows = [
    shiftcraftLicense && {
      key: 'shiftcraft',
      name: 'ShiftCraft',
      license: shiftcraftLicense,
      note: 'Open ShiftCraft to export Excel/CSV/JSON or download your offline HTML copy.',
      action: onOpenShiftCraft,
      actionLabel: 'Open ShiftCraft',
    },
    rentfolioLicense && {
      key: 'rentfolio',
      name: 'Rentfolio',
      license: rentfolioLicense,
      note: 'Open Rentfolio to export Excel/CSV/JSON or download your offline HTML copy.',
      action: onOpenRentfolio,
      actionLabel: 'Open Rentfolio',
    },
    payrollLicense && {
      key: 'ph-salary-payroll-pro',
      name: 'Philippine Payroll Pro',
      license: payrollLicense,
      note: 'Open Payroll Pro for unlimited employees, exports, and your offline HTML register.',
      action: onOpenPayrollPro,
      actionLabel: 'Open Payroll Pro',
    },
    statsLicense && {
      key: 'research-stats-pro',
      name: 'Research Statistics Pro',
      license: statsLicense,
      note: 'Open Research Stats Pro for unlimited CSV rows, ANOVA, Chi-Square, and APA HTML reports.',
      action: onOpenStatsPro,
      actionLabel: 'Open Stats Pro',
    },
    qbankLicense && {
      key: 'med-board-qbank',
      name: 'Medical Board Exam Question Bank',
      license: qbankLicense,
      note: 'Open the full 1,935-question PLE bank, timed mock simulations, and printable study sheets.',
      action: onOpenMedBoardQBank,
      actionLabel: 'Open QBank',
    },
  ].filter(Boolean) as Array<{
    key: string;
    name: string;
    license: ProductEntitlement;
    note: string;
    action?: () => void;
    actionLabel: string;
  }>;

  return (
    <div className="mx-auto max-w-[1120px] space-y-10 px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E8E9F0] pb-6 dark:border-[#353842]">
        <div>
          <p className="text-[12px] font-medium text-[#62677A] dark:text-[#B8BDCA]">Personal dashboard</p>
          <h1 className="mt-1 text-[28px] font-bold tracking-[-0.025em] text-[#202339] sm:text-[32px] dark:text-[#F4F5F8]">
            {user.displayName ? `Hi, ${user.displayName}` : 'My Shelf'}
          </h1>
          <p className="mt-0.5 text-[13px] text-[#62677A] dark:text-[#B8BDCA]">{user.email}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenPaywall}
            className="h-10 rounded-[10px] bg-[#5146D8] px-4 text-[13px] font-semibold text-white hover:bg-[#4237C4] dark:bg-[#A7A2FF] dark:text-[#17181C]"
          >
            Buy Credits
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="h-10 rounded-[10px] border border-[#E8E9F0] bg-[#FFFFFF] px-4 text-[13px] font-medium text-[#202339] hover:border-[#5146D8]/40 dark:border-[#353842] dark:bg-[#22242A] dark:text-[#F4F5F8]"
          >
            Sign Out
          </button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 gap-6 border-b border-[#E8E9F0] pb-8 sm:grid-cols-4 dark:border-[#353842]">
        <div>
          <p className="text-[12px] text-[#62677A] dark:text-[#B8BDCA]">Credit balance</p>
          <p className="mt-1 font-mono text-[24px] font-semibold text-[#202339] tabular-nums dark:text-[#F4F5F8]">
            {creditBalance}
          </p>
        </div>
        <div>
          <p className="text-[12px] text-[#62677A] dark:text-[#B8BDCA]">Free uses left</p>
          <p className="mt-1 font-mono text-[24px] font-semibold text-[#5146D8] tabular-nums dark:text-[#A7A2FF]">
            {freeUsesRemaining} / 3
          </p>
        </div>
        <div>
          <p className="text-[12px] text-[#62677A] dark:text-[#B8BDCA]">Active licenses</p>
          <p className="mt-1 font-mono text-[24px] font-semibold text-[#202339] tabular-nums dark:text-[#F4F5F8]">
            {activeLicenseCount}
          </p>
        </div>
        <div>
          <p className="text-[12px] text-[#62677A] dark:text-[#B8BDCA]">Saved tools</p>
          <p className="mt-1 font-mono text-[24px] font-semibold text-[#202339] tabular-nums dark:text-[#F4F5F8]">
            {savedToolObjects.length}
          </p>
        </div>
      </div>

      {/* Saved & Recent Tools with Custom Miniature Icons */}
      <div className="grid gap-10 lg:grid-cols-2">
        <section>
          <h2 className="text-[18px] font-bold text-[#202339] dark:text-[#F4F5F8]">Favorite tools</h2>
          {savedToolObjects.length === 0 ? (
            <p className="mt-3 text-[13px] text-[#62677A] dark:text-[#B8BDCA]">
              Save any tool from its workspace to keep it pinned here.
            </p>
          ) : (
            <div className="mt-3 divide-y divide-[#E8E9F0] dark:divide-[#353842]">
              {savedToolObjects.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onOpenTool(t)}
                  className="flex w-full items-center gap-3 py-3 text-left text-[14px] hover:text-[#5146D8] dark:hover:text-[#A7A2FF]"
                >
                  <ToolIcon tool={t} size={36} />
                  <span className="min-w-0 flex-1 truncate font-medium text-[#202339] dark:text-[#F4F5F8]">{t.name}</span>
                  <span className="shrink-0 font-mono text-[12px] text-[#62677A] tabular-nums dark:text-[#B8BDCA]">
                    {t.permanentlyFree ? 'Free' : `${t.creditCost} cr`}
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>

        <section>
          <h2 className="text-[18px] font-bold text-[#202339] dark:text-[#F4F5F8]">Recently used</h2>
          {recentToolObjects.length === 0 ? (
            <p className="mt-3 text-[13px] text-[#62677A] dark:text-[#B8BDCA]">
              Tools you complete will appear here for quick access.
            </p>
          ) : (
            <div className="mt-3 divide-y divide-[#E8E9F0] dark:divide-[#353842]">
              {recentToolObjects.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onOpenTool(t)}
                  className="flex w-full items-center gap-3 py-3 text-left text-[14px] hover:text-[#5146D8] dark:hover:text-[#A7A2FF]"
                >
                  <ToolIcon tool={t} size={36} />
                  <span className="min-w-0 flex-1 truncate font-medium text-[#202339] dark:text-[#F4F5F8]">{t.name}</span>
                  <span className="shrink-0 text-[12px] text-[#62677A] dark:text-[#B8BDCA]">{t.outputFormat}</span>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* QR Ph Credit Orders */}
      <section className="border-t border-[#E8E9F0] pt-8 dark:border-[#353842]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-[18px] font-bold text-[#202339] dark:text-[#F4F5F8]">QR Ph payment history</h2>
          <button
            type="button"
            onClick={onOpenPaywall}
            className="text-[13px] font-semibold text-[#5146D8] hover:underline dark:text-[#A7A2FF]"
          >
            + Buy more credits
          </button>
        </div>
        {ordersLoading ? (
          <p className="mt-3 text-[13px] text-[#62677A] dark:text-[#B8BDCA]">Loading payment orders…</p>
        ) : paymentOrders.length === 0 ? (
          <p className="mt-3 text-[13px] text-[#62677A] dark:text-[#B8BDCA]">No QR Ph orders submitted yet.</p>
        ) : (
          <div className="mt-4 overflow-x-auto rounded-[14px] border border-[#E8E9F0] bg-[#FFFFFF] dark:border-[#353842] dark:bg-[#22242A]">
            <table className="w-full text-left text-[12px]">
              <thead className="border-b border-[#E8E9F0] text-[#62677A] dark:border-[#353842] dark:text-[#B8BDCA]">
                <tr>
                  <th className="px-4 py-3 font-medium">Order Ref</th>
                  <th className="px-4 py-3 font-medium">Package</th>
                  <th className="px-4 py-3 font-medium">Amount</th>
                  <th className="px-4 py-3 font-medium">QR Ph Ref #</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Submitted</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8E9F0] dark:divide-[#353842]">
                {paymentOrders.map((order) => (
                  <tr key={order.id}>
                    <td className="px-4 py-3 font-mono text-[#202339] dark:text-[#F4F5F8]">{order.orderRef}</td>
                    <td className="px-4 py-3 text-[#202339] dark:text-[#F4F5F8]">
                      {order.packageId === 'shiftcraft' ||
                      order.packageId === 'rentfolio' ||
                      order.packageId === 'ph-salary-payroll-pro' ||
                      order.packageId === 'research-stats-pro' ||
                      order.packageId === 'med-board-qbank' ? (
                        <span className="font-medium text-[#5146D8] dark:text-[#A7A2FF]">
                          {order.packageName} (Full License)
                        </span>
                      ) : (
                        `${order.packageName} (${order.credits} cr)`
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono tabular-nums text-[#202339] dark:text-[#F4F5F8]">
                      PHP {order.amountPhp.toFixed(2)}
                    </td>
                    <td className="px-4 py-3 font-mono text-[#62677A] dark:text-[#B8BDCA]">{order.referenceNumber}</td>
                    <td className="px-4 py-3 font-medium capitalize">
                      <span
                        className={
                          order.status === 'verified'
                            ? 'text-[#1C7450] dark:text-[#8EE0BA]'
                            : order.status === 'rejected'
                              ? 'text-[#B03931] dark:text-[#FFA39D]'
                              : 'text-[#9A4B16] dark:text-[#FFC498]'
                        }
                      >
                        {order.status.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-[#62677A] dark:text-[#B8BDCA]">
                      {order.createdAt ? new Date(order.createdAt).toLocaleDateString() : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Licensed Software & Wishlist */}
      <section className="border-t border-[#E8E9F0] pt-8 dark:border-[#353842]">
        <h2 className="text-[18px] font-bold text-[#202339] dark:text-[#F4F5F8]">Licensed software &amp; wishlist</h2>
        {licensedRows.length > 0 ? (
          <div className="mt-4 space-y-3">
            {licensedRows.map((row) => (
              <div
                key={row.key}
                className="flex flex-wrap items-center justify-between gap-4 rounded-[14px] border border-[#E8E9F0] bg-[#FFFFFF] p-4 dark:border-[#353842] dark:bg-[#22242A]"
              >
                <div className="flex min-w-0 items-center gap-4">
                  <div className="flex h-[68px] w-[68px] shrink-0 items-center justify-center rounded-[12px] bg-[#F3F4F8] dark:bg-[#292C33]">
                    <ProductIllustration product={row.key} size={56} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold text-[#1C7450] dark:text-[#8EE0BA]">Active license</p>
                    <h3 className="text-[16px] font-semibold text-[#202339] dark:text-[#F4F5F8]">{row.name}</h3>
                    <p className="mt-0.5 font-mono text-[11px] text-[#62677A] dark:text-[#B8BDCA]">
                      License: {row.license.licenseId} · Order: {row.license.orderRef}
                    </p>
                    <p className="mt-1 text-[12px] text-[#62677A] dark:text-[#B8BDCA]">{row.note}</p>
                  </div>
                </div>
                {row.action && (
                  <button
                    type="button"
                    onClick={row.action}
                    className="h-10 rounded-[10px] bg-[#5146D8] px-4 text-[13px] font-semibold text-white hover:bg-[#4237C4] dark:bg-[#A7A2FF] dark:text-[#17181C] whitespace-nowrap"
                  >
                    {row.actionLabel}
                  </button>
                )}
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-2 text-[13px] text-[#62677A] dark:text-[#B8BDCA]">
            No active software licenses yet. Try ShiftCraft, Rentfolio, Payroll Pro, or Research Stats Pro in the browser, or verify a QR Ph purchase to unlock full offline downloads.
          </p>
        )}

        {wishlistObjects.length > 0 && (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {wishlistObjects.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onOpenProduct(p)}
                className="shelf-card flex items-center gap-3.5 rounded-[14px] border border-[#E8E9F0] bg-[#FFFFFF] p-4 text-left hover:border-[#5146D8]/35 dark:border-[#353842] dark:bg-[#22242A]"
              >
                <div className="flex h-[68px] w-[68px] shrink-0 items-center justify-center rounded-[10px] bg-[#F3F4F8] dark:bg-[#292C33]">
                  <ProductIllustration product={p} size={54} className="shelf-icon" />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-medium text-[#62677A] dark:text-[#B8BDCA]">{p.category}</p>
                  <p className="mt-0.5 truncate text-[14px] font-semibold text-[#202339] dark:text-[#F4F5F8]">{p.name}</p>
                  <p className="mt-0.5 font-mono text-[12px] text-[#62677A] tabular-nums dark:text-[#B8BDCA]">
                    PHP {p.pricePhp.toLocaleString()}
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Support Ticket Form */}
      <section className="border-t border-[#E8E9F0] pt-8 dark:border-[#353842]">
        <h2 className="text-[18px] font-bold text-[#202339] dark:text-[#F4F5F8]">Submit a support ticket</h2>
        <form onSubmit={submitTicket} className="mt-4 max-w-xl space-y-3">
          <input
            value={ticketSubject}
            onChange={(e) => setTicketSubject(e.target.value)}
            placeholder="Subject"
            className="h-11 w-full rounded-[10px] border border-[#E8E9F0] bg-[#FFFFFF] px-3.5 text-[14px] text-[#202339] outline-none focus:border-[#5146D8] dark:border-[#353842] dark:bg-[#22242A] dark:text-[#F4F5F8]"
          />
          <textarea
            rows={4}
            value={ticketMessage}
            onChange={(e) => setTicketMessage(e.target.value)}
            placeholder="Describe your question, order reference, or issue…"
            className="w-full rounded-[10px] border border-[#E8E9F0] bg-[#FFFFFF] p-3.5 text-[14px] text-[#202339] outline-none focus:border-[#5146D8] dark:border-[#353842] dark:bg-[#22242A] dark:text-[#F4F5F8]"
          />
          {ticketStatus && <p className="text-[12px] font-medium text-[#5146D8] dark:text-[#A7A2FF]">{ticketStatus}</p>}
          <button
            type="submit"
            disabled={busy}
            className="h-10 rounded-[10px] bg-[#5146D8] px-5 text-[13px] font-semibold text-white hover:bg-[#4237C4] disabled:opacity-50 dark:bg-[#A7A2FF] dark:text-[#17181C]"
          >
            {busy ? 'Submitting…' : 'Send Support Ticket'}
          </button>
        </form>
      </section>
    </div>
  );
}
