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
import { trackPurchaseOnce } from '../lib/analytics';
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
  onOpenMedLedger?: () => void;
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
  onOpenMedLedger,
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
  const [medledgerLicense, setMedledgerLicense] = useState<ProductEntitlement | null>(null);
  const [radSketchLicense, setRadSketchLicense] = useState<ProductEntitlement | null>(null);
  const [phPhotosLicense, setPhPhotosLicense] = useState<ProductEntitlement | null>(null);
  const [phrasebookLicense, setPhrasebookLicense] = useState<ProductEntitlement | null>(null);
  const [downloadingEbookId, setDownloadingEbookId] = useState<string | null>(null);
  const [ebookDownloadMsg, setEbookDownloadMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      setPaymentOrders([]);
      setShiftcraftLicense(null);
      setRentfolioLicense(null);
      setPayrollLicense(null);
      setStatsLicense(null);
      setQbankLicense(null);
      setMedledgerLicense(null);
      setRadSketchLicense(null);
      setPhPhotosLicense(null);
      setPhrasebookLicense(null);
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
      getDoc(doc(db, 'productEntitlements', `${user.uid}_medledger`)).catch(() => null),
      getDoc(doc(db, 'productEntitlements', `${user.uid}_anatomy-sketchbook`)).catch(() => null),
      getDoc(doc(db, 'productEntitlements', `${user.uid}_philippines-we-once-knew`)).catch(() => null),
      getDoc(doc(db, 'productEntitlements', `${user.uid}_radiology-phrasebook`)).catch(() => null),
    ])
      .then(([snap, shfSnap, rntSnap, paySnap, rstSnap, mbqSnap, mdlSnap, rskSnap, pipSnap, rpbSnap]) => {
        if (cancelled) return;
        const rows: PaymentOrder[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<PaymentOrder, 'id'>),
        }));
        rows.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
        setPaymentOrders(rows);
        for (const order of rows) {
          if (order.status === 'verified' && order.orderRef) {
            trackPurchaseOnce({
              transactionId: order.orderRef,
              valuePhp: order.amountPhp,
              paymentMethod: order.paymentMethod,
              item: {
                item_id: order.packageId,
                item_name: order.packageName,
                item_category: order.credits > 0 ? 'Credits' : 'Digital Product',
                price: order.amountPhp,
              },
            });
          }
        }
        setShiftcraftLicense(readActive(shfSnap));
        setRentfolioLicense(readActive(rntSnap));
        setPayrollLicense(readActive(paySnap));
        setStatsLicense(readActive(rstSnap));
        setQbankLicense(readActive(mbqSnap));
        setMedledgerLicense(readActive(mdlSnap));
        setRadSketchLicense(readActive(rskSnap));
        setPhPhotosLicense(readActive(pipSnap));
        setPhrasebookLicense(readActive(rpbSnap));
      })
      .catch(() => {
        if (!cancelled) {
          setPaymentOrders([]);
          setShiftcraftLicense(null);
          setRentfolioLicense(null);
          setPayrollLicense(null);
          setStatsLicense(null);
          setQbankLicense(null);
          setMedledgerLicense(null);
          setRadSketchLicense(null);
          setPhPhotosLicense(null);
          setPhrasebookLicense(null);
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
      <div className="mx-auto max-w-[1120px] px-4 py-12 sm:px-6">
        <div className="max-w-lg">
          <h1 className="text-[24px] font-semibold tracking-[-0.02em] text-[#111827] sm:text-[28px] dark:text-[#FAFAFA]">My Shelf</h1>
          <p className="mt-2.5 text-[15px] leading-[1.5] text-[#6B7280] dark:text-[#A1A1AA]">
            Sign in with Google to save your favorite tools, track credits, access licensed software, and manage support requests.
          </p>
          <div className="mt-6 flex flex-wrap justify-start gap-3">
            <button
              type="button"
              onClick={onSignIn}
              className="h-10 rounded-md bg-accent-fill px-5 text-[13px] font-semibold text-white hover:bg-accent-fill-hover dark:bg-[#FAFAFA] dark:text-[#09090B]"
            >
              Sign in with Google
            </button>
            <button
              type="button"
              onClick={onOpenPaywall}
              className="h-10 rounded-md border border-[#E5E7EB] bg-[#FFFFFF] px-5 text-[13px] font-medium text-[#111827] hover:border-line-hover dark:border-[#27272A] dark:bg-[#18181B] dark:text-[#FAFAFA]"
            >
              View Credit Packages
            </button>
          </div>
          <p className="mt-4 text-[12px] text-[#6B7280] tabular-nums dark:text-[#A1A1AA]">
            Guest balance: {freeUsesRemaining} free eligible tool use{freeUsesRemaining === 1 ? '' : 's'} left.
          </p>
        </div>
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
    (qbankLicense ? 1 : 0) +
    (medledgerLicense ? 1 : 0) +
    (radSketchLicense ? 1 : 0) +
    (phPhotosLicense ? 1 : 0) +
    (phrasebookLicense ? 1 : 0);

  const handleDownloadEbook = async (productId: string, fileName: string) => {
    setDownloadingEbookId(productId);
    setEbookDownloadMsg(null);
    try {
      const idToken = await user.getIdToken();
      const res = await fetch(`/api/ebooks/${encodeURIComponent(productId)}/download`, {
        headers: { Authorization: `Bearer ${idToken}` },
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.error || 'Could not download this PDF right now.');
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      setEbookDownloadMsg(err instanceof Error ? err.message : 'Download failed. Please try again.');
    } finally {
      setDownloadingEbookId(null);
    }
  };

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
    medledgerLicense && {
      key: 'medledger',
      name: 'MedLedger',
      license: medledgerLicense,
      note: 'Open MedLedger for unlimited PF reconciliation, Form 2307 tracking, CSV/SAWT/XML exports, and clean BIR printouts.',
      action: onOpenMedLedger,
      actionLabel: 'Open MedLedger',
    },
    radSketchLicense && {
      key: 'anatomy-sketchbook',
      name: 'The Radiology Sketchbook',
      license: radSketchLicense,
      note: 'Full 150-page illustrated PDF edition (4.3 MB) prepared by a board-certified radiologist.',
      action: () => handleDownloadEbook('anatomy-sketchbook', 'The-Radiology-Sketchbook.pdf'),
      actionLabel: downloadingEbookId === 'anatomy-sketchbook' ? 'Downloading…' : 'Download PDF',
    },
    phPhotosLicense && {
      key: 'philippines-we-once-knew',
      name: 'Philippines in Photographs',
      license: phPhotosLicense,
      note: 'Full 49-page collector’s visual history PDF (6.4 MB).',
      action: () => handleDownloadEbook('philippines-we-once-knew', 'Philippines-in-Photographs.pdf'),
      actionLabel: downloadingEbookId === 'philippines-we-once-knew' ? 'Downloading…' : 'Download PDF',
    },
    phrasebookLicense && {
      key: 'radiology-phrasebook',
      name: 'The Radiology Reporting Phrasebook',
      license: phrasebookLicense,
      note: 'Full 13-page expanded clinical PDF (167 KB) prepared by a board-certified radiologist.',
      action: () => handleDownloadEbook('radiology-phrasebook', 'The-Radiology-Reporting-Phrasebook.pdf'),
      actionLabel: downloadingEbookId === 'radiology-phrasebook' ? 'Downloading…' : 'Download PDF',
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
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5E7EB] pb-6 dark:border-[#27272A]">
        <div>
          <p className="text-[12px] font-medium text-[#6B7280] dark:text-[#A1A1AA]">Personal dashboard</p>
          <h1 className="mt-1 text-[24px] font-semibold tracking-[-0.02em] text-[#111827] sm:text-[28px] dark:text-[#FAFAFA]">
            {user.displayName ? `Hi, ${user.displayName}` : 'My Shelf'}
          </h1>
          <p className="mt-0.5 text-[13px] text-[#6B7280] dark:text-[#A1A1AA]">{user.email}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenPaywall}
            className="h-10 rounded-md bg-accent-fill px-4 text-[13px] font-semibold text-white hover:bg-accent-fill-hover dark:bg-[#FAFAFA] dark:text-[#09090B]"
          >
            Buy Credits
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="h-10 rounded-md border border-[#E5E7EB] bg-[#FFFFFF] px-4 text-[13px] font-medium text-[#111827] hover:border-line-hover dark:border-[#27272A] dark:bg-[#18181B] dark:text-[#FAFAFA]"
          >
            Sign Out
          </button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 gap-6 border-b border-[#E5E7EB] pb-8 sm:grid-cols-4 dark:border-[#27272A]">
        <div>
          <p className="text-[12px] text-[#6B7280] dark:text-[#A1A1AA]">Credit balance</p>
          <p className="mt-1 font-mono text-[24px] font-semibold text-[#111827] tabular-nums dark:text-[#FAFAFA]">
            {creditBalance}
          </p>
        </div>
        <div>
          <p className="text-[12px] text-[#6B7280] dark:text-[#A1A1AA]">Free uses left</p>
          <p className="mt-1 font-mono text-[24px] font-semibold text-accent-ink tabular-nums dark:text-[#FAFAFA]">
            {freeUsesRemaining} / 10
          </p>
        </div>
        <div>
          <p className="text-[12px] text-[#6B7280] dark:text-[#A1A1AA]">Active licenses</p>
          <p className="mt-1 font-mono text-[24px] font-semibold text-[#111827] tabular-nums dark:text-[#FAFAFA]">
            {activeLicenseCount}
          </p>
        </div>
        <div>
          <p className="text-[12px] text-[#6B7280] dark:text-[#A1A1AA]">Saved tools</p>
          <p className="mt-1 font-mono text-[24px] font-semibold text-[#111827] tabular-nums dark:text-[#FAFAFA]">
            {savedToolObjects.length}
          </p>
        </div>
      </div>

      {/* Saved & Recent Tools with Custom Miniature Icons */}
      <div className="grid gap-10 lg:grid-cols-2">
        <section>
          <h2 className="text-[18px] font-bold text-[#111827] dark:text-[#FAFAFA]">Favorite tools</h2>
          {savedToolObjects.length === 0 ? (
            <p className="mt-3 text-[13px] text-[#6B7280] dark:text-[#A1A1AA]">
              Save any tool from its workspace to keep it pinned here.
            </p>
          ) : (
            <div className="mt-3 divide-y divide-[#E5E7EB] dark:divide-[#27272A]">
              {savedToolObjects.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onOpenTool(t)}
                  className="flex w-full items-center gap-3 py-3 text-left text-[14px] hover:text-accent-ink dark:hover:text-[#FAFAFA]"
                >
                  <ToolIcon tool={t} size={36} />
                  <span className="min-w-0 flex-1 truncate font-medium text-[#111827] dark:text-[#FAFAFA]">{t.name}</span>
                  <span className="shrink-0 font-mono text-[12px] text-[#6B7280] tabular-nums dark:text-[#A1A1AA]">
                    {t.permanentlyFree ? 'Free' : `${t.creditCost} cr`}
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>

        <section>
          <h2 className="text-[18px] font-bold text-[#111827] dark:text-[#FAFAFA]">Recently used</h2>
          {recentToolObjects.length === 0 ? (
            <p className="mt-3 text-[13px] text-[#6B7280] dark:text-[#A1A1AA]">
              Tools you complete will appear here for quick access.
            </p>
          ) : (
            <div className="mt-3 divide-y divide-[#E5E7EB] dark:divide-[#27272A]">
              {recentToolObjects.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onOpenTool(t)}
                  className="flex w-full items-center gap-3 py-3 text-left text-[14px] hover:text-accent-ink dark:hover:text-[#FAFAFA]"
                >
                  <ToolIcon tool={t} size={36} />
                  <span className="min-w-0 flex-1 truncate font-medium text-[#111827] dark:text-[#FAFAFA]">{t.name}</span>
                  <span className="shrink-0 text-[12px] text-[#6B7280] dark:text-[#A1A1AA]">{t.outputFormat}</span>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* QR Ph Credit Orders */}
      <section className="border-t border-[#E5E7EB] pt-8 dark:border-[#27272A]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-[18px] font-bold text-[#111827] dark:text-[#FAFAFA]">QR Ph payment history</h2>
          <button
            type="button"
            onClick={onOpenPaywall}
            className="text-[13px] font-semibold text-accent-ink hover:underline dark:text-[#FAFAFA]"
          >
            + Buy more credits
          </button>
        </div>
        {ordersLoading ? (
          <p className="mt-3 text-[13px] text-[#6B7280] dark:text-[#A1A1AA]">Loading payment orders…</p>
        ) : paymentOrders.length === 0 ? (
          <p className="mt-3 text-[13px] text-[#6B7280] dark:text-[#A1A1AA]">No QR Ph orders submitted yet.</p>
        ) : (
          <div className="mt-4 overflow-x-auto rounded-lg border border-[#E5E7EB] bg-[#FFFFFF] dark:border-[#27272A] dark:bg-[#18181B]">
            <table className="w-full text-left text-[12px]">
              <thead className="border-b border-[#E5E7EB] text-[#6B7280] dark:border-[#27272A] dark:text-[#A1A1AA]">
                <tr>
                  <th className="px-4 py-3 font-medium">Order Ref</th>
                  <th className="px-4 py-3 font-medium">Package</th>
                  <th className="px-4 py-3 font-medium">Amount</th>
                  <th className="px-4 py-3 font-medium">QR Ph Ref #</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Submitted</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB] dark:divide-[#27272A]">
                {paymentOrders.map((order) => (
                  <tr key={order.id}>
                    <td className="px-4 py-3 font-mono text-[#111827] dark:text-[#FAFAFA]">{order.orderRef}</td>
                    <td className="px-4 py-3 text-[#111827] dark:text-[#FAFAFA]">
                      {order.packageId === 'anatomy-sketchbook' ||
                      order.packageId === 'philippines-we-once-knew' ||
                      order.packageId === 'radiology-phrasebook' ? (
                        <span className="font-medium text-accent-ink dark:text-[#FAFAFA]">
                          {order.packageName} (Full PDF)
                        </span>
                      ) : order.packageId === 'shiftcraft' ||
                      order.packageId === 'rentfolio' ||
                      order.packageId === 'ph-salary-payroll-pro' ||
                      order.packageId === 'research-stats-pro' ||
                      order.packageId === 'med-board-qbank' ||
                      order.packageId === 'medledger' ? (
                        <span className="font-medium text-accent-ink dark:text-[#FAFAFA]">
                          {order.packageName} (Full License)
                        </span>
                      ) : (
                        `${order.packageName} (${order.credits} cr)`
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono tabular-nums text-[#111827] dark:text-[#FAFAFA]">
                      PHP {order.amountPhp.toFixed(2)}
                    </td>
                    <td className="px-4 py-3 font-mono text-[#6B7280] dark:text-[#A1A1AA]">{order.referenceNumber}</td>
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
                    <td className="px-4 py-3 text-[#6B7280] tabular-nums dark:text-[#A1A1AA]">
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
      <section className="border-t border-[#E5E7EB] pt-8 dark:border-[#27272A]">
        <h2 className="text-[18px] font-semibold tracking-[-0.02em] text-[#111827] dark:text-[#FAFAFA]">Licensed software, ebooks &amp; wishlist</h2>
        {ebookDownloadMsg && (
          <p className="mt-2 rounded-md border border-[#F2C6C2] bg-[#FDF2F2] px-3.5 py-2 text-[12px] font-medium text-[#B03931] dark:border-[#5C3130] dark:bg-[#331F20] dark:text-[#FFA39D]">
            {ebookDownloadMsg}
          </p>
        )}
        {licensedRows.length > 0 ? (
          <div className="mt-4 space-y-3">
            {licensedRows.map((row) => (
              <div
                key={row.key}
                className="flex flex-wrap items-center justify-between gap-4 rounded-[6px] border border-[#E5E7EB] bg-[#FFFFFF] p-4 dark:border-[#27272A] dark:bg-[#18181B]"
              >
                <div className="flex min-w-0 items-center gap-4">
                  <ProductIllustration product={row.key} size={48} className="shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold text-[#15803D] dark:text-[#4ADE80]">Active license</p>
                    <h3 className="text-[16px] font-semibold text-[#111827] dark:text-[#FAFAFA]">{row.name}</h3>
                    <p className="mt-0.5 font-mono text-[11px] text-[#6B7280] dark:text-[#A1A1AA]">
                      License: {row.license.licenseId} · Order: {row.license.orderRef}
                    </p>
                    <p className="mt-1 text-[12px] text-[#6B7280] dark:text-[#A1A1AA]">{row.note}</p>
                  </div>
                </div>
                {row.action && (
                  <button
                    type="button"
                    onClick={row.action}
                    className="h-10 rounded-md bg-accent-fill px-4 text-[13px] font-semibold text-white hover:bg-accent-fill-hover dark:bg-[#FAFAFA] dark:text-[#09090B] whitespace-nowrap"
                  >
                    {row.actionLabel}
                  </button>
                )}
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-2 text-[13px] text-[#6B7280] dark:text-[#A1A1AA]">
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
                className="shelf-card flex items-center gap-3.5 rounded-[6px] border border-[#E5E7EB] bg-[#FFFFFF] p-4 text-left hover:border-line-hover dark:border-[#27272A] dark:bg-[#18181B]"
              >
                <ProductIllustration product={p} size={48} className="shelf-icon shrink-0" />
                <div className="min-w-0">
                  <p className="text-[11px] font-medium text-[#6B7280] dark:text-[#A1A1AA]">{p.category}</p>
                  <p className="mt-0.5 truncate text-[14px] font-semibold text-[#111827] dark:text-[#FAFAFA]">{p.name}</p>
                  <p className="mt-0.5 font-mono text-[12px] text-[#6B7280] tabular-nums dark:text-[#A1A1AA]">
                    PHP {p.pricePhp.toLocaleString()}
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Support Ticket Form */}
      <section className="border-t border-[#E5E7EB] pt-8 dark:border-[#27272A]">
        <h2 className="text-[18px] font-bold text-[#111827] dark:text-[#FAFAFA]">Submit a support ticket</h2>
        <form onSubmit={submitTicket} className="mt-4 max-w-xl space-y-3">
          <input
            value={ticketSubject}
            onChange={(e) => setTicketSubject(e.target.value)}
            placeholder="Subject"
            className="h-11 w-full rounded-md border border-[#E5E7EB] bg-[#FFFFFF] px-3.5 text-[14px] text-[#111827] outline-none focus:border-accent-ink dark:border-[#27272A] dark:bg-[#18181B] dark:text-[#FAFAFA]"
          />
          <textarea
            rows={4}
            value={ticketMessage}
            onChange={(e) => setTicketMessage(e.target.value)}
            placeholder="Describe your question, order reference, or issue…"
            className="w-full rounded-md border border-[#E5E7EB] bg-[#FFFFFF] p-3.5 text-[14px] text-[#111827] outline-none focus:border-accent-ink dark:border-[#27272A] dark:bg-[#18181B] dark:text-[#FAFAFA]"
          />
          {ticketStatus && <p className="text-[12px] font-medium text-accent-ink dark:text-[#FAFAFA]">{ticketStatus}</p>}
          <button
            type="submit"
            disabled={busy}
            className="h-10 rounded-md bg-accent-fill px-5 text-[13px] font-semibold text-white hover:bg-accent-fill-hover disabled:opacity-50 dark:bg-[#FAFAFA] dark:text-[#09090B]"
          >
            {busy ? 'Submitting…' : 'Send Support Ticket'}
          </button>
        </form>
      </section>
    </div>
  );
}
