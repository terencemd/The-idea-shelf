import { useEffect, useState } from 'react';
import { Upload } from 'lucide-react';
import { getProductImage } from '../data/productImages';
import {
  ADMIN_EMAIL,
  collection,
  db,
  doc,
  getDoc,
  getDocs,
  handleFirestoreError,
  limit,
  OperationType,
  query,
  runTransaction,
  setDoc,
  updateDoc,
  type User,
} from '../lib/firebase';
import type { DigitalProduct, PaymentOrder, QrPhConfig, ToolDefinition } from '../lib/types';

interface IntegrationItem {
  id: string;
  name: string;
  category: string;
  status: string;
  mode?: string;
  note: string;
  requiredEnvVars: string[];
}

interface SpendInfo {
  dailyPhp: number;
  monthlyPhp: number;
  dailyBudgetPhp: number;
  monthlyBudgetPhp: number;
  callsToday: number;
  inputTokensToday: number;
  outputTokensToday: number;
  model: string;
  configured: boolean;
}

interface RateTableItem {
  id: string;
  name: string;
  effectiveDate: string;
  sourceUrl: string;
  dateVerified: string;
  status: string;
  note: string;
}

const AUTOPILOT_CONTROLS = [
  'AI customer support',
  'QR Ph manual verification queue',
  'Order fulfillment',
  'Digital product delivery',
  'Credit allocation (upon owner approval)',
  'Failed-service credit restoration',
  'Payment reconciliation',
  'Email notifications',
  'Product recommendations',
  'Marketing automation',
  'SEO suggestions',
  'Daily business reports (8:00 AM PHT)',
  'Weekly business reports (Monday)',
  'Monthly financial reports (1st of month)',
  'API cost protection',
  'Abuse monitoring',
  'Temporary file cleanup',
  'Automated maintenance',
];

export function AdminDashboard({
  user,
  allTools,
  products,
  onSignIn,
}: {
  user: User | null;
  allTools: ToolDefinition[];
  products: DigitalProduct[];
  onSignIn: () => void;
}) {
  const [tab, setTab] = useState<'overview' | 'qrph' | 'ai' | 'autopilot' | 'integrations' | 'tools' | 'products' | 'rates'>('overview');
  const [integrations, setIntegrations] = useState<IntegrationItem[]>([]);
  const [spend, setSpend] = useState<SpendInfo | null>(null);
  const [rates, setRates] = useState<RateTableItem[]>([]);
  const [toolFilter, setToolFilter] = useState('');
  const [aiModule, setAiModule] = useState<'finance' | 'marketing' | 'seo' | 'insights'>('finance');
  const [aiPrompt, setAiPrompt] = useState('Summarize current platform readiness and next actions based on live verified QR Ph orders.');
  const [aiOutput, setAiOutput] = useState('');
  const [aiBusy, setAiBusy] = useState(false);
  const [dailyLimitInput, setDailyLimitInput] = useState(100);
  const [monthlyLimitInput, setMonthlyLimitInput] = useState(1500);
  const [masterAiPaused, setMasterAiPaused] = useState(false);

  // QR Ph config & verification queue state
  const [qrEnabled, setQrEnabled] = useState(false);
  const [qrAccountName, setQrAccountName] = useState('');
  const [qrInstructions, setQrInstructions] = useState('Scan with GCash, Maya, or any PH banking app. Enter the exact amount and submit your reference number.');
  const [qrImageDataUrl, setQrImageDataUrl] = useState('');
  const [qrSaveMsg, setQrSaveMsg] = useState<string | null>(null);
  const [qrSaving, setQrSaving] = useState(false);
  const [orders, setOrders] = useState<PaymentOrder[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [orderActionMsg, setOrderActionMsg] = useState<string | null>(null);
  const [actionOrderId, setActionOrderId] = useState<string | null>(null);

  const isAuthorizedAdmin = Boolean(user && user.email?.toLowerCase() === ADMIN_EMAIL && user.emailVerified);

  const loadQrPhAndOrders = async () => {
    setOrdersLoading(true);
    try {
      const [cfgSnap, ordersSnap] = await Promise.all([
        getDoc(doc(db, 'siteConfig', 'qrph')),
        getDocs(query(collection(db, 'paymentOrders'), limit(50))),
      ]);
      if (cfgSnap.exists()) {
        const cfg = cfgSnap.data() as QrPhConfig;
        setQrEnabled(Boolean(cfg.enabled));
        setQrAccountName(cfg.accountName || '');
        setQrInstructions(cfg.instructions || '');
        setQrImageDataUrl(cfg.qrImageDataUrl || '');
      }
      const rows: PaymentOrder[] = ordersSnap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<PaymentOrder, 'id'>),
      }));
      rows.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
      setOrders(rows);
    } catch {
      // Leave current state untouched on read error
    } finally {
      setOrdersLoading(false);
    }
  };

  useEffect(() => {
    if (!isAuthorizedAdmin) return;
    fetch('/api/integrations/status')
      .then((r) => r.json())
      .then((d) => {
        setIntegrations(d.integrations || []);
        setSpend(d.spend || null);
        setRates(d.rateTables || []);
        if (d.spend) {
          setDailyLimitInput(d.spend.dailyBudgetPhp);
          setMonthlyLimitInput(d.spend.monthlyBudgetPhp);
        }
      })
      .catch(() => {});
    loadQrPhAndOrders();
  }, [isAuthorizedAdmin]);

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <h1 className="font-serif text-3xl font-semibold text-[#17243B] dark:text-white">AI Command Center</h1>
        <p className="mt-3 text-sm text-[#667085]">Sign in with the verified owner account to access administration, autopilot controls, and integration diagnostics.</p>
        <button type="button" onClick={onSignIn} className="mt-6 rounded-lg bg-[#17243B] px-5 py-2.5 text-sm font-semibold text-white">Sign in with Google</button>
      </div>
    );
  }

  if (!isAuthorizedAdmin) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <h1 className="font-serif text-2xl font-semibold text-[#17243B] dark:text-white">Administrator access required</h1>
        <p className="mt-2 text-sm text-[#667085]">Signed in as {user.email}. This dashboard is restricted strictly to the verified platform owner.</p>
      </div>
    );
  }

  const workingCount = allTools.filter((t) => t.status === 'working').length;
  const geminiCount = allTools.filter((t) => t.status === 'requires_gemini').length;
  const providerCount = allTools.filter((t) => t.status === 'requires_provider').length;
  const reviewCount = allTools.filter((t) => t.status === 'review_rate').length;

  const runAiBrief = async () => {
    setAiBusy(true);
    setAiOutput('');
    try {
      const res = await fetch('/api/admin/ai-brief', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ module: aiModule, prompt: aiPrompt }),
      });
      const data = await res.json();
      setAiOutput(res.ok ? data.output : data.message || data.error);
    } catch {
      setAiOutput('Unable to reach AI Command Center endpoint.');
    } finally {
      setAiBusy(false);
    }
  };

  const saveBudget = async () => {
    const res = await fetch('/api/admin/spend-limits', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ dailyBudgetPhp: Number(dailyLimitInput), monthlyBudgetPhp: Number(monthlyLimitInput) }),
    });
    const data = await res.json();
    if (res.ok && data.spend) setSpend(data.spend);
  };

  const verifiedOrders = orders.filter((o) => o.status === 'verified');
  const pendingOrders = orders.filter((o) => o.status === 'pending_verification');
  const verifiedRevenuePhp = verifiedOrders.reduce((sum, o) => sum + (o.amountPhp || 0), 0);

  const handleQrFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setQrSaveMsg(null);
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setQrSaveMsg('Please upload a PNG, JPG, or WebP image of your QR Ph code.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxSide = 560;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          setQrSaveMsg('Could not process image in browser.');
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

        let dataUrl = canvas.toDataURL('image/png');
        if (dataUrl.length > 260_000) {
          dataUrl = canvas.toDataURL('image/jpeg', 0.85);
        }
        if (dataUrl.length > 345_000) {
          dataUrl = canvas.toDataURL('image/jpeg', 0.7);
        }
        if (dataUrl.length > 349_000) {
          setQrSaveMsg('Image is still too large after compression. Please crop tighter around the QR code.');
          return;
        }
        setQrImageDataUrl(dataUrl);
        setQrSaveMsg('QR image ready. Click Save QR Ph Settings to publish.');
      };
      img.onerror = () => setQrSaveMsg('Could not decode that image file.');
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSaveQrConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setQrSaving(true);
    setQrSaveMsg(null);
    try {
      await setDoc(doc(db, 'siteConfig', 'qrph'), {
        enabled: qrEnabled && Boolean(qrImageDataUrl),
        accountName: qrAccountName.trim().slice(0, 120),
        instructions: qrInstructions.trim().slice(0, 1000),
        qrImageDataUrl,
        updatedAt: new Date().toISOString(),
        updatedBy: (user?.email || '').slice(0, 200),
      });
      setQrSaveMsg(
        qrEnabled && !qrImageDataUrl
          ? 'Saved, but disabled until you upload a QR Ph image.'
          : 'QR Ph settings saved and live for checkout.',
      );
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.WRITE, 'siteConfig/qrph');
      } catch {
        setQrSaveMsg('Could not save QR Ph settings. Verify admin permissions and image size.');
      }
    } finally {
      setQrSaving(false);
    }
  };

  const handleApproveOrder = async (order: PaymentOrder) => {
    setActionOrderId(order.id);
    setOrderActionMsg(null);
    const now = new Date().toISOString();
    const licenseMap: Record<string, { prefix: string; amountPhp: number }> = {
      shiftcraft: { prefix: 'SHF', amountPhp: 1290 },
      rentfolio: { prefix: 'RNT', amountPhp: 1490 },
      'ph-salary-payroll-pro': { prefix: 'PAY', amountPhp: 599 },
      'research-stats-pro': { prefix: 'RST', amountPhp: 499 },
      'med-board-qbank': { prefix: 'MBQ', amountPhp: 990 },
      'clinic-website-template': { prefix: 'CLN', amountPhp: 1990 },
      'airbnb-website-template': { prefix: 'AIR', amountPhp: 1490 },
      'dental-studio-template': { prefix: 'DNT', amountPhp: 1990 },
    };
    const licenseSpec = licenseMap[order.packageId];
    const isSoftwareLicense = Boolean(licenseSpec);
    const licensePrefix = licenseSpec?.prefix || 'SHF';
    const randBytes = new Uint8Array(4);
    crypto.getRandomValues(randBytes);
    const licenseSuffix = Array.from(randBytes)
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase();
    const generatedLicenseId = `${licensePrefix}-${new Date().getFullYear()}-${licenseSuffix}`;

    try {
      await runTransaction(db, async (tx) => {
        const orderRef = doc(db, 'paymentOrders', order.id);
        const orderSnap = await tx.get(orderRef);
        if (!orderSnap.exists()) throw new Error('Order record not found.');
        const currentOrder = orderSnap.data() as Omit<PaymentOrder, 'id'>;
        if (currentOrder.status !== 'pending_verification') {
          throw new Error('This order has already been processed.');
        }

        const currentSpec = licenseMap[currentOrder.packageId];
        if (currentSpec) {
          const prodId = currentOrder.packageId;
          tx.update(orderRef, {
            status: 'verified',
            verifiedAt: now,
            verifiedBy: (user?.email || '').slice(0, 200),
          });
          const entitlementRef = doc(db, 'productEntitlements', `${currentOrder.userId}_${prodId}`);
          tx.set(entitlementRef, {
            userId: currentOrder.userId,
            userEmail: currentOrder.userEmail.slice(0, 200),
            productId: prodId,
            orderId: order.id,
            orderRef: currentOrder.orderRef,
            licenseId: generatedLicenseId,
            amountPhp: currentSpec.amountPhp,
            status: 'active',
            issuedAt: now,
            issuedBy: (user?.email || '').slice(0, 200),
          });
        } else {
          const userRef = doc(db, 'users', currentOrder.userId);
          const userSnap = await tx.get(userRef);
          if (!userSnap.exists()) {
            throw new Error('Customer profile document not found.');
          }
          const currentCredits = Number(userSnap.data().creditBalance || 0);
          tx.update(orderRef, {
            status: 'verified',
            verifiedAt: now,
            verifiedBy: (user?.email || '').slice(0, 200),
          });
          tx.update(userRef, {
            creditBalance: currentCredits + currentOrder.credits,
            updatedAt: now,
          });
        }
      });
      setOrderActionMsg(
        isSoftwareLicense
          ? `Approved ${order.orderRef}. Issued ${order.packageName} (${generatedLicenseId}) to ${order.userEmail}.`
          : `Approved ${order.orderRef}. Added ${order.credits} credits to ${order.userEmail}.`,
      );
      await loadQrPhAndOrders();
    } catch (err) {
      setOrderActionMsg(err instanceof Error ? err.message : 'Could not approve order.');
    } finally {
      setActionOrderId(null);
    }
  };

  const handleRejectOrder = async (order: PaymentOrder) => {
    setActionOrderId(order.id);
    setOrderActionMsg(null);
    const now = new Date().toISOString();
    try {
      await updateDoc(doc(db, 'paymentOrders', order.id), {
        status: 'rejected',
        verifiedAt: now,
        verifiedBy: (user?.email || '').slice(0, 200),
      });
      setOrderActionMsg(`Marked ${order.orderRef} as rejected. No credits were added.`);
      await loadQrPhAndOrders();
    } catch (err) {
      setOrderActionMsg(err instanceof Error ? err.message : 'Could not reject order.');
    } finally {
      setActionOrderId(null);
    }
  };

  const filteredTools = allTools.filter((t) => t.name.toLowerCase().includes(toolFilter.toLowerCase()) || t.category.includes(toolFilter.toLowerCase()));

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E5E7EB] dark:border-slate-800 pb-6">
        <div>
          <p className="text-xs text-[#667085]">Private Administrator Console · Asia/Manila</p>
          <h1 className="mt-1 font-serif text-3xl font-semibold text-[#17243B] dark:text-white">AI Command Center</h1>
        </div>
        <button
          type="button"
          onClick={() => setMasterAiPaused((p) => !p)}
          className={`rounded-lg px-4 py-2 text-xs font-semibold whitespace-nowrap ${
            masterAiPaused ? 'bg-amber-600 text-white' : 'border border-[#E5E7EB] dark:border-slate-700 text-[#17243B] dark:text-white'
          }`}
        >
          {masterAiPaused ? 'Discretionary AI Paused — Resume' : 'Pause Discretionary AI'}
        </button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          ['overview', 'Overview'],
          ['qrph', `QR Ph Payments${pendingOrders.length ? ` (${pendingOrders.length})` : ''}`],
          ['ai', 'AI Briefs'],
          ['autopilot', 'Autopilot'],
          ['integrations', 'Integrations'],
          ['tools', `Tools (${allTools.length})`],
          ['products', `Products (${products.length})`],
          ['rates', 'PH Rate Tables'],
        ].map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id as typeof tab)}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
              tab === id
                ? 'bg-[#17243B] dark:bg-[#147D78] text-white'
                : 'border border-[#E5E7EB] dark:border-slate-700 text-[#475467] dark:text-slate-300 hover:border-[#147D78]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="space-y-8">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ['Verified Revenue (QR Ph)', `PHP ${verifiedRevenuePhp.toFixed(2)}`, `${verifiedOrders.length} verified · ${pendingOrders.length} pending`],
              ['Completed Orders', `${verifiedOrders.length}`, 'Zero fake records seeded'],
              ['Browser / Live Tools', `${workingCount} / ${allTools.length}`, `${reviewCount} rate-review · ${geminiCount} Gemini · ${providerCount} ext.`],
              [
                'Store Catalog',
                `${products.filter((p) => p.status === 'published' || Boolean(p.externalUrl) || p.id === 'shiftcraft' || p.id === 'rentfolio' || p.id === 'ph-salary-payroll-pro' || p.id === 'research-stats-pro' || p.id === 'med-board-qbank').length} / ${products.length} Live`,
                'Interactive & linked apps active',
              ],
            ].map(([label, val, sub]) => (
              <div key={label} className="rounded-xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-[#131C2D] p-5">
                <p className="text-xs text-[#667085]">{label}</p>
                <p className="mt-1 font-mono text-2xl font-semibold text-[#17243B] dark:text-white tabular-nums">{val}</p>
                <p className="mt-1 text-xs text-[#667085]">{sub}</p>
              </div>
            ))}
          </div>

          <section className="rounded-xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-[#131C2D] p-6">
            <h2 className="font-serif text-xl font-semibold text-[#17243B] dark:text-white">Automatic API Spending Protection</h2>
            <p className="mt-1 text-xs text-[#667085]">Initial safeguards: PHP 100/day · PHP 1,500/month. Never auto-upgrades capacity.</p>
            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              <div>
                <p className="text-xs text-[#667085]">Today (Est. PHP)</p>
                <p className="font-mono text-lg font-semibold tabular-nums">PHP {(spend?.dailyPhp || 0).toFixed(2)} / {spend?.dailyBudgetPhp || 100}</p>
              </div>
              <div>
                <p className="text-xs text-[#667085]">This Month (Est. PHP)</p>
                <p className="font-mono text-lg font-semibold tabular-nums">PHP {(spend?.monthlyPhp || 0).toFixed(2)} / {spend?.monthlyBudgetPhp || 1500}</p>
              </div>
              <div>
                <p className="text-xs text-[#667085]">AI Calls Today</p>
                <p className="font-mono text-lg font-semibold tabular-nums">{spend?.callsToday || 0}</p>
              </div>
            </div>
            <div className="mt-5 flex flex-wrap items-end gap-3">
              <div>
                <label className="text-xs text-[#667085]">Daily Limit (PHP)</label>
                <input type="number" value={dailyLimitInput} onChange={(e) => setDailyLimitInput(Number(e.target.value))} className="mt-1 block w-32 rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-transparent px-3 py-1.5 text-sm tabular-nums" />
              </div>
              <div>
                <label className="text-xs text-[#667085]">Monthly Limit (PHP)</label>
                <input type="number" value={monthlyLimitInput} onChange={(e) => setMonthlyLimitInput(Number(e.target.value))} className="mt-1 block w-32 rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-transparent px-3 py-1.5 text-sm tabular-nums" />
              </div>
              <button type="button" onClick={saveBudget} className="rounded-lg bg-[#147D78] px-4 py-2 text-xs font-semibold text-white">Save Limits</button>
            </div>
          </section>
        </div>
      )}

      {tab === 'qrph' && (
        <div className="space-y-8">
          <form
            onSubmit={handleSaveQrConfig}
            className="grid gap-6 rounded-xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-[#131C2D] p-6 lg:grid-cols-12"
          >
            <div className="space-y-4 lg:col-span-7">
              <div>
                <h2 className="font-serif text-xl font-semibold text-[#17243B] dark:text-white">Your QR Ph Checkout Code</h2>
                <p className="mt-1 text-xs text-[#667085]">
                  Upload your QR Ph image from GCash, Maya, or your Philippine bank. Images are resized locally to fit securely in Firestore.
                </p>
              </div>

              <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-[#17243B] dark:text-white">
                <input
                  type="checkbox"
                  checked={qrEnabled}
                  onChange={(e) => setQrEnabled(e.target.checked)}
                  className="h-4 w-4 accent-[#147D78]"
                />
                Enable QR Ph checkout on the site
              </label>

              <div>
                <label className="text-xs font-medium text-[#667085]">Account / Merchant Display Name</label>
                <input
                  type="text"
                  maxLength={120}
                  value={qrAccountName}
                  onChange={(e) => setQrAccountName(e.target.value)}
                  placeholder="e.g. The Idea Shelf / Juan Dela Cruz"
                  className="mt-1 w-full rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-[#667085]">Payment Instructions</label>
                <textarea
                  rows={3}
                  maxLength={1000}
                  value={qrInstructions}
                  onChange={(e) => setQrInstructions(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] p-3 text-sm"
                />
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#D0D5DD] dark:border-slate-700 px-4 py-2 text-xs font-semibold hover:border-[#147D78]">
                  <Upload className="h-3.5 w-3.5" />
                  {qrImageDataUrl ? 'Replace QR Ph Image' : 'Upload QR Ph Image'}
                  <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handleQrFileChange} className="hidden" />
                </label>
                <button
                  type="submit"
                  disabled={qrSaving}
                  className="rounded-lg bg-[#147D78] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F5C59] disabled:opacity-50"
                >
                  {qrSaving ? 'Saving…' : 'Save QR Ph Settings'}
                </button>
              </div>
              {qrSaveMsg && <p className="text-xs text-[#147D78]">{qrSaveMsg}</p>}
            </div>

            <div className="flex flex-col items-center justify-center rounded-xl border border-[#E5E7EB] dark:border-slate-800 bg-[#FAF9F6] dark:bg-[#0E1522] p-5 lg:col-span-5">
              {qrImageDataUrl ? (
                <div className="w-full max-w-[230px] overflow-hidden rounded-lg border border-[#E5E7EB] bg-white p-2">
                  <img src={qrImageDataUrl} alt="Uploaded QR Ph preview" className="aspect-square w-full object-contain" />
                </div>
              ) : (
                <p className="text-center text-xs text-[#667085]">No QR Ph image uploaded yet.</p>
              )}
              {qrAccountName && <p className="mt-3 text-xs font-semibold text-[#17243B] dark:text-white">{qrAccountName}</p>}
            </div>
          </form>

          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-serif text-xl font-semibold text-[#17243B] dark:text-white">Payment Verification Queue</h2>
                <p className="text-xs text-[#667085]">
                  Always confirm receipt in your GCash/Maya/bank app before clicking Approve. Approving atomically adds credits or issues a ShiftCraft / Rentfolio / Payroll Pro / Research Stats Pro Full License entitlement.
                </p>
              </div>
              <button
                type="button"
                onClick={loadQrPhAndOrders}
                className="rounded-lg border border-[#E5E7EB] dark:border-slate-700 px-3 py-1.5 text-xs font-medium hover:border-[#147D78]"
              >
                Refresh Queue
              </button>
            </div>
            {orderActionMsg && <p className="text-xs font-medium text-[#147D78]">{orderActionMsg}</p>}
            {ordersLoading ? (
              <p className="text-sm text-[#667085]">Loading orders…</p>
            ) : orders.length === 0 ? (
              <p className="rounded-xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-[#131C2D] p-5 text-sm text-[#667085]">
                No QR Ph payment submissions yet.
              </p>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-[#131C2D]">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#E5E7EB] dark:border-slate-800 text-[#667085]">
                    <tr>
                      <th className="px-4 py-2.5">Order Ref</th>
                      <th className="px-4 py-2.5">Customer</th>
                      <th className="px-4 py-2.5">Package</th>
                      <th className="px-4 py-2.5">Amount</th>
                      <th className="px-4 py-2.5">QR Ph Ref #</th>
                      <th className="px-4 py-2.5">Sender</th>
                      <th className="px-4 py-2.5">Status</th>
                      <th className="px-4 py-2.5">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5E7EB] dark:divide-slate-800">
                    {orders.map((o) => (
                      <tr key={o.id}>
                        <td className="px-4 py-2.5 font-mono text-[#17243B] dark:text-white">{o.orderRef}</td>
                        <td className="px-4 py-2.5">{o.userEmail}</td>
                        <td className="px-4 py-2.5">
                          {o.packageId === 'shiftcraft' ||
                          o.packageId === 'rentfolio' ||
                          o.packageId === 'ph-salary-payroll-pro' ||
                          o.packageId === 'research-stats-pro' ||
                          o.packageId === 'med-board-qbank' ? (
                            <span className="font-medium text-[#147D78]">{o.packageName} (Full License)</span>
                          ) : (
                            `${o.packageName} (${o.credits} cr)`
                          )}
                        </td>
                        <td className="px-4 py-2.5 font-mono tabular-nums">PHP {o.amountPhp.toFixed(2)}</td>
                        <td className="px-4 py-2.5 font-mono">{o.referenceNumber}</td>
                        <td className="px-4 py-2.5 text-[#667085]">{o.senderName || '—'}</td>
                        <td className="px-4 py-2.5 font-medium capitalize">
                          <span
                            className={
                              o.status === 'verified'
                                ? 'text-[#147D78]'
                                : o.status === 'rejected'
                                  ? 'text-rose-600 dark:text-rose-400'
                                  : 'text-[#8B5E1A] dark:text-[#E9A84A]'
                            }
                          >
                            {o.status.replace(/_/g, ' ')}
                          </span>
                        </td>
                        <td className="px-4 py-2.5">
                          {o.status === 'pending_verification' ? (
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                disabled={actionOrderId === o.id}
                                onClick={() => handleApproveOrder(o)}
                                className="rounded bg-[#147D78] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#0F5C59] disabled:opacity-50"
                              >
                                Approve
                              </button>
                              <button
                                type="button"
                                disabled={actionOrderId === o.id}
                                onClick={() => handleRejectOrder(o)}
                                className="rounded border border-[#D0D5DD] dark:border-slate-700 px-2.5 py-1 text-[11px] font-medium hover:text-rose-600 disabled:opacity-50"
                              >
                                Reject
                              </button>
                            </div>
                          ) : (
                            <span className="text-[#667085]">Reviewed</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}

      {tab === 'ai' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {(['finance', 'marketing', 'seo', 'insights'] as const).map((m) => (
              <button key={m} type="button" onClick={() => setAiModule(m)} className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold capitalize ${aiModule === m ? 'bg-[#147D78] text-white' : 'border border-[#E5E7EB] dark:border-slate-700'}`}>
                Shelf {m}
              </button>
            ))}
          </div>
          <textarea rows={4} value={aiPrompt} onChange={(e) => setAiPrompt(e.target.value)} className="w-full rounded-xl border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] p-3 text-sm" />
          <button type="button" onClick={runAiBrief} disabled={aiBusy} className="rounded-lg bg-[#17243B] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
            {aiBusy ? 'Generating…' : `Generate Shelf ${aiModule} Brief`}
          </button>
          {aiOutput && (
            <div className="whitespace-pre-wrap rounded-xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-[#131C2D] p-5 text-sm leading-relaxed">
              {aiOutput}
            </div>
          )}
        </div>
      )}

      {tab === 'autopilot' && (
        <div className="divide-y divide-[#E5E7EB] dark:divide-slate-800 rounded-xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-[#131C2D]">
          {AUTOPILOT_CONTROLS.map((name) => (
            <div key={name} className="flex items-center justify-between gap-4 px-5 py-3.5 text-sm">
              <span className="font-medium text-[#17243B] dark:text-white">{name}</span>
              <span className="text-xs font-medium text-[#667085]">
                {name.includes('Payment') || name.includes('Email') || name.includes('report')
                  ? 'Configuration Required'
                  : masterAiPaused && name.includes('AI')
                    ? 'Paused'
                    : 'Active'}
              </span>
            </div>
          ))}
        </div>
      )}

      {tab === 'integrations' && (
        <div className="divide-y divide-[#E5E7EB] dark:divide-slate-800 rounded-xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-[#131C2D]">
          {integrations.map((it) => (
            <div key={it.id} className="flex flex-wrap items-start justify-between gap-3 px-5 py-4 text-sm">
              <div className="max-w-2xl">
                <p className="font-semibold text-[#17243B] dark:text-white">{it.name}</p>
                <p className="mt-0.5 text-xs text-[#667085]">{it.note}</p>
                {it.requiredEnvVars.length > 0 && (
                  <p className="mt-1 font-mono text-[11px] text-[#667085]">Env: {it.requiredEnvVars.join(', ')}</p>
                )}
              </div>
              <span className="text-xs font-semibold capitalize text-[#147D78]">
                {it.status.replace(/_/g, ' ')}
              </span>
            </div>
          ))}
        </div>
      )}

      {tab === 'tools' && (
        <div className="space-y-4">
          <input value={toolFilter} onChange={(e) => setToolFilter(e.target.value)} placeholder="Filter 111 tools…" className="w-full max-w-sm rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 text-sm" />
          <div className="overflow-x-auto rounded-xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-[#131C2D]">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E5E7EB] dark:border-slate-800 text-[#667085]">
                <tr>
                  <th className="px-4 py-2.5">#</th>
                  <th className="px-4 py-2.5">Tool</th>
                  <th className="px-4 py-2.5">Category</th>
                  <th className="px-4 py-2.5">Method</th>
                  <th className="px-4 py-2.5">Price</th>
                  <th className="px-4 py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB] dark:divide-slate-800">
                {filteredTools.map((t) => (
                  <tr key={t.id}>
                    <td className="px-4 py-2.5 tabular-nums text-[#667085]">{t.number}</td>
                    <td className="px-4 py-2.5 font-medium text-[#17243B] dark:text-white">{t.name}</td>
                    <td className="px-4 py-2.5 capitalize text-[#667085]">{t.category}</td>
                    <td className="px-4 py-2.5 capitalize text-[#667085]">{t.processingMethod}</td>
                    <td className="px-4 py-2.5 tabular-nums">{t.permanentlyFree ? 'Free' : `${t.creditCost} cr`}</td>
                    <td className="px-4 py-2.5 capitalize text-[#147D78]">{t.status.replace(/_/g, ' ')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'products' && (
        <div className="divide-y divide-[#E8E9F0] rounded-[14px] border border-[#E8E9F0] bg-[#FFFFFF] dark:divide-[#353842] dark:border-[#353842] dark:bg-[#22242A]">
          {products.map((p) => {
            const img = getProductImage(p.id, p.name);
            return (
              <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-sm">
                <div className="flex min-w-0 items-center gap-3.5">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[10px] bg-[#F3F4F8] p-1 dark:bg-[#292C33]">
                    <img
                      src={img.src}
                      alt={img.alt}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-contain"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-[#202339] dark:text-[#F4F5F8]">{p.name}</p>
                    <p className="text-xs text-[#62677A] dark:text-[#B8BDCA]">{p.category} · {p.division} · Sales mode: {p.salesMode}</p>
                  </div>
                </div>
                <div className="text-right text-xs">
                  <p className="font-mono font-semibold text-[#202339] tabular-nums dark:text-[#F4F5F8]">PHP {p.pricePhp.toLocaleString()}</p>
                  {p.externalUrl ? (
                    <a
                      href={p.externalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-[#147D78] hover:underline"
                    >
                      Live linked app ↗
                    </a>
                  ) : p.id === 'shiftcraft' ||
                    p.id === 'rentfolio' ||
                    p.id === 'ph-salary-payroll-pro' ||
                    p.id === 'research-stats-pro' ||
                    p.id === 'med-board-qbank' ? (
                    <p className="font-medium text-[#147D78]">Interactive web app + QR Ph license</p>
                  ) : (
                    <p className="text-[#9A6820] dark:text-[#E9A84A]">Draft — upload real file to publish</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'rates' && (
        <div className="space-y-4">
          {rates.map((r) => (
            <div key={r.id} className="rounded-xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-[#131C2D] p-5 text-sm">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <p className="font-semibold text-[#17243B] dark:text-white">{r.name}</p>
                <span className="text-xs font-medium text-[#8B5E1A] dark:text-[#E9A84A]">{r.status.replace(/_/g, ' ')}</span>
              </div>
              <p className="mt-1 text-xs text-[#667085]">Effective: {r.effectiveDate} · Last verified: {r.dateVerified}</p>
              <p className="mt-2 text-xs text-[#475467] dark:text-slate-300">{r.note}</p>
              <a href={r.sourceUrl} target="_blank" rel="noreferrer" className="mt-2 inline-block text-xs font-medium text-[#147D78] hover:underline">
                Official source link
              </a>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
