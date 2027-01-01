import { useEffect, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Clock,
  Loader2,
  Play,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Upload,
} from 'lucide-react';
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
import type { DigitalProduct, PaymentOrder, PayPalConfig, QrPhConfig, ToolDefinition } from '../lib/types';
import { DEFAULT_PAYPAL_CONFIG } from './PayPalPaymentCard';
import { AdminSeoPanel } from './AdminSeoPanel';

type OpsMode = 'daily_brief' | 'qrph_triage' | 'rate_watchdog' | 'site_health' | 'full_autopilot';

interface OpsApprovalItem {
  id: string;
  title: string;
  reason: string;
  category: string;
  recommendedAction: string;
  status: 'pending' | 'approved' | 'dismissed';
  createdAt: string;
  createdBy?: string;
}

interface OpsRunResult {
  mode: OpsMode;
  reportMarkdown: string;
  alertsCount: number;
  generatedAt: string;
  persistedToFirestore: boolean;
  approvalsCreated: OpsApprovalItem[];
  toolCallsUsed: string[];
  skillsLoaded: string[];
  stoppedReason: string;
}

interface PersistedOpsRun {
  id: string;
  mode: OpsMode;
  summaryMarkdown: string;
  alertsCount: number;
  generatedAt: string;
  triggeredBy?: string;
  persistedToFirestore?: boolean;
}

const OPS_MODE_BUTTONS: Array<{ mode: OpsMode; label: string; desc: string }> = [
  { mode: 'daily_brief', label: 'Daily Brief', desc: 'QR Ph queue, tickets, reviews & AI spend' },
  { mode: 'qrph_triage', label: 'QR Ph Queue Triage', desc: 'Stale (>24h), duplicates & amount checks' },
  { mode: 'rate_watchdog', label: 'PH Rate Watchdog', desc: 'BIR, SSS, PhilHealth & Pag-IBIG audit' },
  { mode: 'site_health', label: 'Site Health Audit', desc: 'Endpoints, FX, Crossref & integrations' },
  { mode: 'full_autopilot', label: 'Full Autopilot', desc: 'Run all checks in one sweep' },
];

function renderInlineMarkdown(line: string) {
  const parts = line.split(/(\*\*[^*]+\*\*|`[^`]+`|https?:\/\/[^\s)]+)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return <strong key={idx} className="font-semibold text-[#17243B] dark:text-white">{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return <code key={idx} className="rounded bg-[#F3F4F8] dark:bg-slate-800 px-1 py-0.5 font-mono text-[11px]">{part.slice(1, -1)}</code>;
    }
    if (/^https?:\/\//.test(part)) {
      return (
        <a key={idx} href={part} target="_blank" rel="noreferrer" className="text-[#147D78] underline hover:opacity-80 break-all">
          {part}
        </a>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

function OpsMarkdownView({ content }: { content: string }) {
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  return (
    <div className="space-y-1.5 text-sm leading-relaxed text-[#344054] dark:text-slate-200">
      {lines.map((raw, i) => {
        const line = raw.trimEnd();
        if (!line.trim()) return <div key={i} className="h-1.5" />;
        if (line.startsWith('### ')) {
          return <h4 key={i} className="pt-2 text-sm font-semibold text-[#17243B] dark:text-white">{renderInlineMarkdown(line.slice(4))}</h4>;
        }
        if (line.startsWith('## ')) {
          return <h3 key={i} className="pt-2.5 text-base font-semibold text-[#17243B] dark:text-white">{renderInlineMarkdown(line.slice(3))}</h3>;
        }
        if (line.startsWith('# ')) {
          return <h2 key={i} className="pt-1 font-serif text-lg font-semibold text-[#17243B] dark:text-white">{renderInlineMarkdown(line.slice(2))}</h2>;
        }
        if (/^[-*•]\s+/.test(line)) {
          return (
            <div key={i} className="flex items-start gap-2 pl-2">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#147D78]" />
              <span>{renderInlineMarkdown(line.replace(/^[-*•]\s+/, ''))}</span>
            </div>
          );
        }
        return <p key={i}>{renderInlineMarkdown(line)}</p>;
      })}
    </div>
  );
}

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
  const [tab, setTab] = useState<'overview' | 'qrph' | 'ai' | 'autopilot' | 'seo' | 'integrations' | 'tools' | 'products' | 'rates'>('overview');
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

  // PayPal (International) config state
  const [paypalEnabled, setPaypalEnabled] = useState(DEFAULT_PAYPAL_CONFIG.enabled);
  const [paypalEmail, setPaypalEmail] = useState(DEFAULT_PAYPAL_CONFIG.paypalEmail);
  const [paypalMeUrl, setPaypalMeUrl] = useState(DEFAULT_PAYPAL_CONFIG.paypalMeUrl);
  const [paypalAccountName, setPaypalAccountName] = useState(DEFAULT_PAYPAL_CONFIG.accountName);
  const [paypalInstructions, setPaypalInstructions] = useState(DEFAULT_PAYPAL_CONFIG.instructions);
  const [paypalSaveMsg, setPaypalSaveMsg] = useState<string | null>(null);
  const [paypalSaving, setPaypalSaving] = useState(false);

  const [orders, setOrders] = useState<PaymentOrder[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [orderActionMsg, setOrderActionMsg] = useState<string | null>(null);
  const [actionOrderId, setActionOrderId] = useState<string | null>(null);

  // Owner Ops Agent (Autopilot) & Approval Inbox state
  const [opsBusyMode, setOpsBusyMode] = useState<OpsMode | null>(null);
  const [opsActiveResult, setOpsActiveResult] = useState<OpsRunResult | null>(null);
  const [opsHistory, setOpsHistory] = useState<PersistedOpsRun[]>([]);
  const [opsError, setOpsError] = useState<string | null>(null);
  const [approvals, setApprovals] = useState<OpsApprovalItem[]>([]);
  const [approvalsLoading, setApprovalsLoading] = useState(false);

  const isAuthorizedAdmin = Boolean(user && user.email?.toLowerCase() === ADMIN_EMAIL && user.emailVerified);

  const loadOpsAndApprovals = async () => {
    if (!user) return;
    setApprovalsLoading(true);
    try {
      const [idToken, approvalsSnap] = await Promise.all([
        user.getIdToken().catch(() => ''),
        getDocs(query(collection(db, 'approvalRequests'), limit(50))).catch(() => null),
      ]);

      if (approvalsSnap) {
        const items: OpsApprovalItem[] = approvalsSnap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<OpsApprovalItem, 'id'>),
        }));
        items.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
        setApprovals(items);
      }

      if (idToken) {
        const res = await fetch('/api/admin/agents/ops/runs', {
          headers: { Authorization: `Bearer ${idToken}` },
        });
        if (res.ok) {
          const data = (await res.json()) as { runs?: PersistedOpsRun[] };
          setOpsHistory(Array.isArray(data.runs) ? data.runs : []);
        }
      }
    } catch {
      // Non-blocking ops history read
    } finally {
      setApprovalsLoading(false);
    }
  };

  const loadQrPhAndOrders = async () => {
    setOrdersLoading(true);
    try {
      const [cfgSnap, ppSnap, ordersSnap] = await Promise.all([
        getDoc(doc(db, 'siteConfig', 'qrph')).catch(() => null),
        getDoc(doc(db, 'siteConfig', 'paypal')).catch(() => null),
        getDocs(query(collection(db, 'paymentOrders'), limit(50))),
      ]);
      if (cfgSnap && cfgSnap.exists()) {
        const cfg = cfgSnap.data() as QrPhConfig;
        setQrEnabled(Boolean(cfg.enabled));
        setQrAccountName(cfg.accountName || '');
        setQrInstructions(cfg.instructions || '');
        setQrImageDataUrl(cfg.qrImageDataUrl || '');
      }
      if (ppSnap && ppSnap.exists()) {
        const pp = ppSnap.data() as PayPalConfig;
        setPaypalEnabled(Boolean(pp.enabled));
        setPaypalEmail(pp.paypalEmail || DEFAULT_PAYPAL_CONFIG.paypalEmail);
        setPaypalMeUrl(pp.paypalMeUrl || '');
        setPaypalAccountName(pp.accountName || DEFAULT_PAYPAL_CONFIG.accountName);
        setPaypalInstructions(pp.instructions || DEFAULT_PAYPAL_CONFIG.instructions);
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
    loadOpsAndApprovals();
  }, [isAuthorizedAdmin]);

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <h1 className="font-serif text-3xl font-semibold text-[#111827] dark:text-white">AI Command Center</h1>
        <p className="mt-3 text-sm text-[#6B7280]">Sign in with the verified owner account to access administration, autopilot controls, and integration diagnostics.</p>
        <button type="button" onClick={onSignIn} className="mt-6 rounded-lg bg-[#111827] px-5 py-2.5 text-sm font-semibold text-white">Sign in with Google</button>
      </div>
    );
  }

  if (!isAuthorizedAdmin) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <h1 className="font-serif text-2xl font-semibold text-[#111827] dark:text-white">Administrator access required</h1>
        <p className="mt-2 text-sm text-[#6B7280]">Signed in as {user.email}. This dashboard is restricted strictly to the verified platform owner.</p>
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

  const runOpsAgent = async (mode: OpsMode) => {
    if (!user || opsBusyMode) return;
    setOpsBusyMode(mode);
    setOpsError(null);
    try {
      const idToken = await user.getIdToken();
      const res = await fetch('/api/admin/agents/ops/run', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({ mode }),
      });
      const data = await res.json();
      if (!res.ok) {
        setOpsError(data.error || 'Ops Agent run failed.');
        return;
      }
      setOpsActiveResult(data as OpsRunResult);
      await loadOpsAndApprovals();
    } catch {
      setOpsError('Unable to reach Owner Ops Agent endpoint.');
    } finally {
      setOpsBusyMode(null);
    }
  };

  const updateApprovalStatus = async (requestId: string, nextStatus: 'approved' | 'dismissed') => {
    try {
      await updateDoc(doc(db, 'approvalRequests', requestId), {
        status: nextStatus,
        reviewedAt: new Date().toISOString(),
        reviewedBy: user?.email || ADMIN_EMAIL,
      });
      setApprovals((prev) =>
        prev.map((item) => (item.id === requestId ? { ...item, status: nextStatus } : item)),
      );
    } catch {
      setOpsError('Could not update approval request status right now.');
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

  const handleSavePayPalConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setPaypalSaving(true);
    setPaypalSaveMsg(null);
    const cleanEmail = paypalEmail.trim().slice(0, 200);
    const cleanMeUrl = paypalMeUrl.trim().slice(0, 300);
    if (cleanMeUrl && !/^https:\/\/(www\.)?paypal\.(me|com)\//i.test(cleanMeUrl)) {
      setPaypalSaveMsg('PayPal.me URL must start with https://paypal.me/ or https://www.paypal.com/');
      setPaypalSaving(false);
      return;
    }
    try {
      await setDoc(doc(db, 'siteConfig', 'paypal'), {
        enabled: paypalEnabled && Boolean(cleanMeUrl || cleanEmail),
        paypalEmail: cleanEmail,
        paypalMeUrl: cleanMeUrl,
        accountName: paypalAccountName.trim().slice(0, 120),
        instructions: paypalInstructions.trim().slice(0, 1000),
        updatedAt: new Date().toISOString(),
        updatedBy: (user?.email || '').slice(0, 200),
      });
      setPaypalSaveMsg('PayPal (International) settings saved and live for checkout.');
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.WRITE, 'siteConfig/paypal');
      } catch {
        setPaypalSaveMsg('Could not save PayPal settings. Verify admin permissions and URL format.');
      }
    } finally {
      setPaypalSaving(false);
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
      if (order.userEmail && user) {
        user
          .getIdToken()
          .then((idToken) =>
            fetch('/api/admin/orders/notify-verified', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${idToken}`,
              },
              body: JSON.stringify({
                buyerEmail: order.userEmail,
                referenceCode: order.referenceNumber || order.orderRef,
                itemLabel: order.packageName,
                creditsAdded: isSoftwareLicense ? 0 : order.credits,
              }),
            }),
          )
          .catch(() => {});
      }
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
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E5E7EB] dark:border-gray-800 pb-6">
        <div>
          <p className="text-xs text-[#6B7280]">Private Administrator Console · Asia/Manila</p>
          <h1 className="mt-1 font-serif text-3xl font-semibold text-[#111827] dark:text-white">AI Command Center</h1>
        </div>
        <button
          type="button"
          onClick={() => setMasterAiPaused((p) => !p)}
          className={`rounded-lg px-4 py-2 text-xs font-semibold whitespace-nowrap ${
            masterAiPaused ? 'bg-amber-600 text-white' : 'border border-[#E5E7EB] dark:border-gray-700 text-[#111827] dark:text-white'
          }`}
        >
          {masterAiPaused ? 'Discretionary AI Paused — Resume' : 'Pause Discretionary AI'}
        </button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          ['overview', 'Overview'],
          ['qrph', `Payments${pendingOrders.length ? ` (${pendingOrders.length})` : ''}`],
          ['ai', 'AI Briefs'],
          ['autopilot', 'Autopilot'],
          ['seo', 'SEO & Resources'],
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
                ? 'bg-[#111827] dark:bg-accent-fill text-white'
                : 'border border-[#E5E7EB] dark:border-gray-700 text-[#6B7280] dark:text-gray-300 hover:border-line-hover'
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
              <div key={label} className="rounded-md border border-[#E5E7EB] dark:border-gray-800 bg-white dark:bg-[#18181B] p-5">
                <p className="text-xs text-[#6B7280]">{label}</p>
                <p className="mt-1 font-mono text-2xl font-semibold text-[#111827] dark:text-white tabular-nums">{val}</p>
                <p className="mt-1 text-xs text-[#6B7280]">{sub}</p>
              </div>
            ))}
          </div>

          <section className="rounded-md border border-[#E5E7EB] dark:border-gray-800 bg-white dark:bg-[#18181B] p-6">
            <h2 className="font-serif text-xl font-semibold text-[#111827] dark:text-white">Automatic API Spending Protection</h2>
            <p className="mt-1 text-xs text-[#6B7280]">Initial safeguards: PHP 100/day · PHP 1,500/month. Never auto-upgrades capacity.</p>
            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              <div>
                <p className="text-xs text-[#6B7280]">Today (Est. PHP)</p>
                <p className="font-mono text-lg font-semibold tabular-nums">PHP {(spend?.dailyPhp || 0).toFixed(2)} / {spend?.dailyBudgetPhp || 100}</p>
              </div>
              <div>
                <p className="text-xs text-[#6B7280]">This Month (Est. PHP)</p>
                <p className="font-mono text-lg font-semibold tabular-nums">PHP {(spend?.monthlyPhp || 0).toFixed(2)} / {spend?.monthlyBudgetPhp || 1500}</p>
              </div>
              <div>
                <p className="text-xs text-[#6B7280]">AI Calls Today</p>
                <p className="font-mono text-lg font-semibold tabular-nums">{spend?.callsToday || 0}</p>
              </div>
            </div>
            <div className="mt-5 flex flex-wrap items-end gap-3">
              <div>
                <label className="text-xs text-[#6B7280]">Daily Limit (PHP)</label>
                <input type="number" value={dailyLimitInput} onChange={(e) => setDailyLimitInput(Number(e.target.value))} className="mt-1 block w-32 rounded-lg border border-[#D4D4D8] dark:border-gray-700 bg-transparent px-3 py-1.5 text-sm tabular-nums" />
              </div>
              <div>
                <label className="text-xs text-[#6B7280]">Monthly Limit (PHP)</label>
                <input type="number" value={monthlyLimitInput} onChange={(e) => setMonthlyLimitInput(Number(e.target.value))} className="mt-1 block w-32 rounded-lg border border-[#D4D4D8] dark:border-gray-700 bg-transparent px-3 py-1.5 text-sm tabular-nums" />
              </div>
              <button type="button" onClick={saveBudget} className="rounded-lg bg-accent-fill px-4 py-2 text-xs font-semibold text-white">Save Limits</button>
            </div>
          </section>
        </div>
      )}

      {tab === 'qrph' && (
        <div className="space-y-8">
          <form
            onSubmit={handleSaveQrConfig}
            className="grid gap-6 rounded-md border border-[#E5E7EB] dark:border-gray-800 bg-white dark:bg-[#18181B] p-6 lg:grid-cols-12"
          >
            <div className="space-y-4 lg:col-span-7">
              <div>
                <h2 className="font-serif text-xl font-semibold text-[#111827] dark:text-white">Your QR Ph Checkout Code</h2>
                <p className="mt-1 text-xs text-[#6B7280]">
                  Upload your QR Ph image from GCash, Maya, or your Philippine bank. Images are resized locally to fit securely in Firestore.
                </p>
              </div>

              <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-[#111827] dark:text-white">
                <input
                  type="checkbox"
                  checked={qrEnabled}
                  onChange={(e) => setQrEnabled(e.target.checked)}
                  className="h-4 w-4 accent-accent-ink"
                />
                Enable QR Ph checkout on the site
              </label>

              <div>
                <label className="text-xs font-medium text-[#6B7280]">Account / Merchant Display Name</label>
                <input
                  type="text"
                  maxLength={120}
                  value={qrAccountName}
                  onChange={(e) => setQrAccountName(e.target.value)}
                  placeholder="e.g. The Idea Shelf / Juan Dela Cruz"
                  className="mt-1 w-full rounded-lg border border-[#D4D4D8] dark:border-gray-700 bg-white dark:bg-[#09090B] px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-[#6B7280]">Payment Instructions</label>
                <textarea
                  rows={3}
                  maxLength={1000}
                  value={qrInstructions}
                  onChange={(e) => setQrInstructions(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#D4D4D8] dark:border-gray-700 bg-white dark:bg-[#09090B] p-3 text-sm"
                />
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#D4D4D8] dark:border-gray-700 px-4 py-2 text-xs font-semibold hover:border-line-hover">
                  <Upload className="h-3.5 w-3.5" />
                  {qrImageDataUrl ? 'Replace QR Ph Image' : 'Upload QR Ph Image'}
                  <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handleQrFileChange} className="hidden" />
                </label>
                <button
                  type="submit"
                  disabled={qrSaving}
                  className="rounded-lg bg-accent-fill px-4 py-2 text-xs font-semibold text-white hover:bg-accent-fill-hover disabled:opacity-50"
                >
                  {qrSaving ? 'Saving…' : 'Save QR Ph Settings'}
                </button>
              </div>
              {qrSaveMsg && <p className="text-xs text-accent-ink">{qrSaveMsg}</p>}
            </div>

            <div className="flex flex-col items-center justify-center rounded-md border border-[#E5E7EB] dark:border-gray-800 bg-[#FAF9F6] dark:bg-[#09090B] p-5 lg:col-span-5">
              {qrImageDataUrl ? (
                <div className="w-full max-w-[230px] overflow-hidden rounded-lg border border-[#E5E7EB] bg-white p-2">
                  <img src={qrImageDataUrl} alt="Uploaded QR Ph preview" className="aspect-square w-full object-contain" />
                </div>
              ) : (
                <p className="text-center text-xs text-[#6B7280]">No QR Ph image uploaded yet.</p>
              )}
              {qrAccountName && <p className="mt-3 text-xs font-semibold text-[#111827] dark:text-white">{qrAccountName}</p>}
            </div>
          </form>

          {/* PayPal (International) Settings */}
          <form
            onSubmit={handleSavePayPalConfig}
            className="space-y-4 rounded-md border border-[#E5E7EB] dark:border-gray-800 bg-white dark:bg-[#18181B] p-6"
          >
            <div>
              <h2 className="font-serif text-xl font-semibold text-[#111827] dark:text-white">
                PayPal (International) Settings
              </h2>
              <p className="mt-1 text-xs text-[#6B7280]">
                Allows international buyers to pay via PayPal (cards or PayPal balance) and submit their PayPal Transaction ID for your manual verification below.
              </p>
            </div>
            <label className="flex items-center gap-2 text-sm font-medium text-[#111827] dark:text-white">
              <input
                type="checkbox"
                checked={paypalEnabled}
                onChange={(e) => setPaypalEnabled(e.target.checked)}
                className="accent-accent-ink"
              />
              Enable PayPal (International) checkout
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="text-xs font-medium text-[#6B7280]">PayPal Receiving Email (internal / optional)</label>
                <input
                  type="email"
                  maxLength={200}
                  value={paypalEmail}
                  onChange={(e) => setPaypalEmail(e.target.value)}
                  placeholder="Optional — never shown to buyers"
                  className="mt-1 w-full rounded-lg border border-[#D4D4D8] dark:border-gray-700 bg-white dark:bg-[#09090B] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-[#6B7280]">PayPal Payment Link / PayPal.me URL</label>
                <input
                  type="url"
                  maxLength={300}
                  value={paypalMeUrl}
                  onChange={(e) => setPaypalMeUrl(e.target.value)}
                  placeholder="https://www.paypal.com/ncp/payment/..."
                  className="mt-1 w-full rounded-lg border border-[#D4D4D8] dark:border-gray-700 bg-white dark:bg-[#09090B] px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-[#6B7280]">Account Display Name</label>
              <input
                type="text"
                maxLength={120}
                value={paypalAccountName}
                onChange={(e) => setPaypalAccountName(e.target.value)}
                placeholder="The Idea Shelf"
                className="mt-1 w-full rounded-lg border border-[#D4D4D8] dark:border-gray-700 bg-white dark:bg-[#09090B] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-[#6B7280]">Buyer Instructions</label>
              <textarea
                rows={2}
                maxLength={1000}
                value={paypalInstructions}
                onChange={(e) => setPaypalInstructions(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#D4D4D8] dark:border-gray-700 bg-white dark:bg-[#09090B] px-3 py-2 text-sm"
              />
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={paypalSaving}
                className="rounded-lg bg-accent-fill px-4 py-2 text-xs font-semibold text-white hover:bg-accent-fill-hover disabled:opacity-50"
              >
                {paypalSaving ? 'Saving…' : 'Save PayPal Settings'}
              </button>
              {paypalSaveMsg && <p className="text-xs text-accent-ink">{paypalSaveMsg}</p>}
            </div>
          </form>

          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-serif text-xl font-semibold text-[#111827] dark:text-white">Payment Verification Queue</h2>
                <p className="text-xs text-[#6B7280]">
                  Always confirm receipt in your GCash/Maya/bank app (QR Ph) or PayPal inbox before clicking Approve. Approving atomically adds credits or issues a Full License / PDF entitlement.
                </p>
              </div>
              <button
                type="button"
                onClick={loadQrPhAndOrders}
                className="rounded-lg border border-[#E5E7EB] dark:border-gray-700 px-3 py-1.5 text-xs font-medium hover:border-line-hover"
              >
                Refresh Queue
              </button>
            </div>
            {orderActionMsg && <p className="text-xs font-medium text-accent-ink">{orderActionMsg}</p>}
            {ordersLoading ? (
              <p className="text-sm text-[#6B7280]">Loading orders…</p>
            ) : orders.length === 0 ? (
              <p className="rounded-md border border-[#E5E7EB] dark:border-gray-800 bg-white dark:bg-[#18181B] p-5 text-sm text-[#6B7280]">
                No payment submissions yet.
              </p>
            ) : (
              <div className="overflow-x-auto rounded-md border border-[#E5E7EB] dark:border-gray-800 bg-white dark:bg-[#18181B]">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#E5E7EB] dark:border-gray-800 text-[#6B7280]">
                    <tr>
                      <th className="px-4 py-2.5">Order Ref</th>
                      <th className="px-4 py-2.5">Method</th>
                      <th className="px-4 py-2.5">Customer</th>
                      <th className="px-4 py-2.5">Package</th>
                      <th className="px-4 py-2.5">Amount</th>
                      <th className="px-4 py-2.5">Ref / Txn ID</th>
                      <th className="px-4 py-2.5">Sender</th>
                      <th className="px-4 py-2.5">Status</th>
                      <th className="px-4 py-2.5">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5E7EB] dark:divide-gray-800">
                    {orders.map((o) => (
                      <tr key={o.id}>
                        <td className="px-4 py-2.5 font-mono text-[#111827] dark:text-white">{o.orderRef}</td>
                        <td className="px-4 py-2.5">
                          <span
                            className={`inline-flex rounded px-2 py-0.5 text-[10px] font-semibold uppercase ${
                              o.paymentMethod === 'paypal'
                                ? 'bg-[#E8F4FD] text-[#005EA6] dark:bg-[#0070BA]/20 dark:text-[#7CC4FA]'
                                : 'bg-[#F4F4F5] text-[#374151] dark:bg-[#27272A] dark:text-[#D4D4D8]'
                            }`}
                          >
                            {o.paymentMethod === 'paypal' ? 'PayPal' : 'QR Ph'}
                          </span>
                        </td>
                        <td className="px-4 py-2.5">{o.userEmail}</td>
                        <td className="px-4 py-2.5">
                          {o.credits === 0 ? (
                            <span className="font-medium text-accent-ink">{o.packageName}</span>
                          ) : (
                            `${o.packageName} (${o.credits} cr)`
                          )}
                        </td>
                        <td className="px-4 py-2.5 font-mono tabular-nums">PHP {o.amountPhp.toFixed(2)}</td>
                        <td className="px-4 py-2.5 font-mono">{o.referenceNumber}</td>
                        <td className="px-4 py-2.5 text-[#6B7280]">{o.senderName || '—'}</td>
                        <td className="px-4 py-2.5 font-medium capitalize">
                          <span
                            className={
                              o.status === 'verified'
                                ? 'text-accent-ink'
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
                                className="rounded bg-accent-fill px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-accent-fill-hover disabled:opacity-50"
                              >
                                Approve
                              </button>
                              <button
                                type="button"
                                disabled={actionOrderId === o.id}
                                onClick={() => handleRejectOrder(o)}
                                className="rounded border border-[#D4D4D8] dark:border-gray-700 px-2.5 py-1 text-[11px] font-medium hover:text-rose-600 disabled:opacity-50"
                              >
                                Reject
                              </button>
                            </div>
                          ) : (
                            <span className="text-[#6B7280]">Reviewed</span>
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
              <button key={m} type="button" onClick={() => setAiModule(m)} className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold capitalize ${aiModule === m ? 'bg-accent-fill text-white' : 'border border-[#E5E7EB] dark:border-gray-700'}`}>
                Shelf {m}
              </button>
            ))}
          </div>
          <textarea rows={4} value={aiPrompt} onChange={(e) => setAiPrompt(e.target.value)} className="w-full rounded-md border border-[#D4D4D8] dark:border-gray-700 bg-white dark:bg-[#09090B] p-3 text-sm" />
          <button type="button" onClick={runAiBrief} disabled={aiBusy} className="rounded-lg bg-[#111827] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
            {aiBusy ? 'Generating…' : `Generate Shelf ${aiModule} Brief`}
          </button>
          {aiOutput && (
            <div className="whitespace-pre-wrap rounded-md border border-[#E5E7EB] dark:border-gray-800 bg-white dark:bg-[#18181B] p-5 text-sm leading-relaxed">
              {aiOutput}
            </div>
          )}
        </div>
      )}

      {tab === 'autopilot' && (
        <div className="space-y-6">
          {/* Owner Ops Agent One-Click Triggers */}
          <section className="rounded-md border border-[#E5E7EB] dark:border-gray-800 bg-white dark:bg-[#18181B] p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 text-base font-semibold text-[#111827] dark:text-white">
                  <Sparkles className="h-4 w-4 text-accent-ink" />
                  Owner Ops Agent (Autopilot)
                </h2>
                <p className="mt-1 text-xs text-[#6B7280]">
                  Runs read-only triage, endpoint health probes, and PH rate-table checks. Never auto-approves QR Ph payments; risky actions route to your Approval Inbox below.
                </p>
              </div>
              <button
                type="button"
                onClick={loadOpsAndApprovals}
                disabled={approvalsLoading}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4D4D8] dark:border-gray-700 px-3 py-1.5 text-xs font-medium text-[#111827] dark:text-gray-200 hover:border-accent-ink disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${approvalsLoading ? 'animate-spin' : ''}`} />
                Refresh Reports & Inbox
              </button>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
              {OPS_MODE_BUTTONS.map((btn) => {
                const isRunning = opsBusyMode === btn.mode;
                return (
                  <button
                    key={btn.mode}
                    type="button"
                    disabled={Boolean(opsBusyMode)}
                    onClick={() => runOpsAgent(btn.mode)}
                    className={`flex flex-col items-start gap-1 rounded-xl border p-3 text-left transition-colors disabled:opacity-50 ${
                      btn.mode === 'full_autopilot'
                        ? 'border-[#17243B] bg-[#17243B] text-white hover:bg-[#1F314F] dark:border-[#147D78] dark:bg-[#147D78]'
                        : 'border-[#E5E7EB] bg-[#FAF9F6] text-[#17243B] hover:border-[#147D78] dark:border-slate-700 dark:bg-[#0E1522] dark:text-white'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                      {isRunning ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3 w-3" />}
                      {isRunning ? 'Running…' : btn.label}
                    </span>
                    <span className={`text-[11px] leading-snug ${btn.mode === 'full_autopilot' ? 'text-slate-200' : 'text-[#667085] dark:text-slate-400'}`}>
                      {btn.desc}
                    </span>
                  </button>
                );
              })}
            </div>

            {opsError && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-200">
                {opsError}
              </div>
            )}

            {/* Active or Selected Ops Report */}
            {opsActiveResult && (
              <div className="space-y-3 rounded-xl border border-[#E5E7EB] dark:border-slate-700 bg-[#FAF9F6] dark:bg-[#0E1522] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E7EB] dark:border-slate-800 pb-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-[#17243B] px-2 py-0.5 font-mono text-[11px] font-semibold uppercase text-white">
                      {opsActiveResult.mode.replace(/_/g, ' ')}
                    </span>
                    <span className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${opsActiveResult.alertsCount > 0 ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300' : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'}`}>
                      {opsActiveResult.alertsCount} alert{opsActiveResult.alertsCount === 1 ? '' : 's'}
                    </span>
                    {opsActiveResult.approvalsCreated.length > 0 && (
                      <span className="rounded-md bg-indigo-100 px-2 py-0.5 text-[11px] font-semibold text-indigo-800 dark:bg-indigo-950/50 dark:text-indigo-200">
                        +{opsActiveResult.approvalsCreated.length} added to Approval Inbox
                      </span>
                    )}
                  </div>
                  <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#667085]">
                    <Clock className="h-3 w-3" />
                    {new Date(opsActiveResult.generatedAt).toLocaleString('en-PH', { timeZone: 'Asia/Manila' })} PHT
                  </span>
                </div>

                <OpsMarkdownView content={opsActiveResult.reportMarkdown} />

                {(opsActiveResult.toolCallsUsed.length > 0 || opsActiveResult.skillsLoaded.length > 0) && (
                  <div className="flex flex-wrap items-center gap-1.5 border-t border-[#E5E7EB] dark:border-slate-800 pt-3 text-[11px]">
                    <span className="font-semibold text-[#667085]">Tools invoked:</span>
                    {Array.from(new Set(opsActiveResult.toolCallsUsed)).map((toolName) => (
                      <span key={toolName} className="rounded bg-white dark:bg-slate-800 border border-[#E5E7EB] dark:border-slate-700 px-2 py-0.5 font-mono text-[#344054] dark:text-slate-300">
                        {toolName}
                      </span>
                    ))}
                    {opsActiveResult.skillsLoaded.length > 0 && (
                      <>
                        <span className="ml-2 font-semibold text-[#667085]">Skills:</span>
                        {opsActiveResult.skillsLoaded.map((sk) => (
                          <span key={sk} className="rounded bg-[#147D78]/10 px-2 py-0.5 font-mono text-[#147D78]">
                            {sk}
                          </span>
                        ))}
                      </>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Persisted Recent Runs Switcher */}
            {opsHistory.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-semibold text-[#667085]">Recent Saved Ops Reports</p>
                <div className="flex flex-wrap gap-2">
                  {opsHistory.map((run) => (
                    <button
                      key={run.id}
                      type="button"
                      onClick={() =>
                        setOpsActiveResult({
                          mode: run.mode,
                          reportMarkdown: run.summaryMarkdown,
                          alertsCount: run.alertsCount,
                          generatedAt: run.generatedAt,
                          persistedToFirestore: Boolean(run.persistedToFirestore),
                          approvalsCreated: [],
                          toolCallsUsed: [],
                          skillsLoaded: [],
                          stoppedReason: 'completed',
                        })
                      }
                      className="inline-flex items-center gap-2 rounded-lg border border-[#E5E7EB] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-1.5 text-xs hover:border-[#147D78]"
                    >
                      <Activity className="h-3.5 w-3.5 text-[#147D78]" />
                      <span className="font-medium capitalize text-[#17243B] dark:text-white">{run.mode.replace(/_/g, ' ')}</span>
                      <span className="font-mono text-[11px] text-[#667085]">
                        {run.alertsCount} alerts · {run.generatedAt ? new Date(run.generatedAt).toLocaleDateString('en-PH') : ''}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* Approval Inbox (/approvalRequests) */}
          <section className="rounded-xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-[#131C2D] p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-[#17243B] dark:text-white">
                <ShieldAlert className="h-4 w-4 text-[#E9A84A]" />
                Approval Inbox ({approvals.filter((a) => a.status === 'pending').length} pending)
              </h3>
              <span className="text-xs text-[#667085]">Items filed by Owner Ops Agent for your decision</span>
            </div>

            {approvals.length === 0 ? (
              <p className="text-xs text-[#667085]">No approval requests yet. Run any Ops Agent check above to inspect queues, PH rates, or site health.</p>
            ) : (
              <div className="divide-y divide-[#E5E7EB] dark:divide-slate-800">
                {approvals.slice(0, 15).map((item) => (
                  <div key={item.id} className="flex flex-wrap items-start justify-between gap-3 py-3 text-xs">
                    <div className="max-w-2xl space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-[#17243B] dark:text-white">{item.title}</span>
                        <span className="rounded bg-[#F3F4F8] dark:bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] uppercase text-[#667085]">
                          {item.category}
                        </span>
                        <span className={`rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                          item.status === 'pending'
                            ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300'
                            : item.status === 'approved'
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
                              : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                        }`}>
                          {item.status}
                        </span>
                      </div>
                      <p className="text-[#475467] dark:text-slate-300">{item.reason}</p>
                      <p className="text-[#147D78]">Recommended: {item.recommendedAction}</p>
                    </div>
                    {item.status === 'pending' ? (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => updateApprovalStatus(item.id, 'approved')}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#147D78] px-2.5 py-1 text-[11px] font-semibold text-white hover:opacity-90"
                        >
                          <CheckCircle2 className="h-3 w-3" />
                          Mark Reviewed
                        </button>
                        <button
                          type="button"
                          onClick={() => updateApprovalStatus(item.id, 'dismissed')}
                          className="rounded-lg border border-[#D0D5DD] dark:border-slate-700 px-2.5 py-1 text-[11px] font-medium text-[#667085] hover:text-rose-600"
                        >
                          Dismiss
                        </button>
                      </div>
                    ) : (
                      <span className="text-[11px] text-[#667085]">Reviewed</span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Existing Platform Autopilot Controls Matrix */}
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
        </div>
      )}

      {tab === 'integrations' && (
        <div className="divide-y divide-[#E5E7EB] dark:divide-gray-800 rounded-md border border-[#E5E7EB] dark:border-gray-800 bg-white dark:bg-[#18181B]">
          {integrations.map((it) => (
            <div key={it.id} className="flex flex-wrap items-start justify-between gap-3 px-5 py-4 text-sm">
              <div className="max-w-2xl">
                <p className="font-semibold text-[#111827] dark:text-white">{it.name}</p>
                <p className="mt-0.5 text-xs text-[#6B7280]">{it.note}</p>
                {it.requiredEnvVars.length > 0 && (
                  <p className="mt-1 font-mono text-[11px] text-[#6B7280]">Env: {it.requiredEnvVars.join(', ')}</p>
                )}
              </div>
              <span className="text-xs font-semibold capitalize text-accent-ink">
                {it.status.replace(/_/g, ' ')}
              </span>
            </div>
          ))}
        </div>
      )}

      {tab === 'tools' && (
        <div className="space-y-4">
          <input value={toolFilter} onChange={(e) => setToolFilter(e.target.value)} placeholder="Filter 111 tools…" className="w-full max-w-sm rounded-lg border border-[#D4D4D8] dark:border-gray-700 bg-white dark:bg-[#09090B] px-3 py-2 text-sm" />
          <div className="overflow-x-auto rounded-md border border-[#E5E7EB] dark:border-gray-800 bg-white dark:bg-[#18181B]">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E5E7EB] dark:border-gray-800 text-[#6B7280]">
                <tr>
                  <th className="px-4 py-2.5">#</th>
                  <th className="px-4 py-2.5">Tool</th>
                  <th className="px-4 py-2.5">Category</th>
                  <th className="px-4 py-2.5">Method</th>
                  <th className="px-4 py-2.5">Price</th>
                  <th className="px-4 py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB] dark:divide-gray-800">
                {filteredTools.map((t) => (
                  <tr key={t.id}>
                    <td className="px-4 py-2.5 tabular-nums text-[#6B7280]">{t.number}</td>
                    <td className="px-4 py-2.5 font-medium text-[#111827] dark:text-white">{t.name}</td>
                    <td className="px-4 py-2.5 capitalize text-[#6B7280]">{t.category}</td>
                    <td className="px-4 py-2.5 capitalize text-[#6B7280]">{t.processingMethod}</td>
                    <td className="px-4 py-2.5 tabular-nums">{t.permanentlyFree ? 'Free' : `${t.creditCost} cr`}</td>
                    <td className="px-4 py-2.5 capitalize text-accent-ink">{t.status.replace(/_/g, ' ')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'products' && (
        <div className="divide-y divide-[#E5E7EB] rounded-lg border border-[#E5E7EB] bg-[#FFFFFF] dark:divide-[#27272A] dark:border-[#27272A] dark:bg-[#18181B]">
          {products.map((p) => {
            const img = getProductImage(p.id, p.name);
            return (
              <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-sm">
                <div className="flex min-w-0 items-center gap-3.5">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-md bg-[#F4F4F5] p-1 dark:bg-[#1F1F23]">
                    <img
                      src={img.src}
                      alt={img.alt}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-contain"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-[#111827] dark:text-[#FAFAFA]">{p.name}</p>
                    <p className="text-xs text-[#6B7280] dark:text-[#A1A1AA]">{p.category} · {p.division} · Sales mode: {p.salesMode}</p>
                  </div>
                </div>
                <div className="text-right text-xs">
                  <p className="font-mono font-semibold text-[#111827] tabular-nums dark:text-[#FAFAFA]">PHP {p.pricePhp.toLocaleString()}</p>
                  {p.externalUrl ? (
                    <a
                      href={p.externalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-accent-ink hover:underline"
                    >
                      Live linked app ↗
                    </a>
                  ) : p.id === 'shiftcraft' ||
                    p.id === 'rentfolio' ||
                    p.id === 'ph-salary-payroll-pro' ||
                    p.id === 'research-stats-pro' ||
                    p.id === 'med-board-qbank' ? (
                    <p className="font-medium text-accent-ink">Interactive web app + QR Ph license</p>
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
            <div key={r.id} className="rounded-md border border-[#E5E7EB] dark:border-gray-800 bg-white dark:bg-[#18181B] p-5 text-sm">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <p className="font-semibold text-[#111827] dark:text-white">{r.name}</p>
                <span className="text-xs font-medium text-[#8B5E1A] dark:text-[#E9A84A]">{r.status.replace(/_/g, ' ')}</span>
              </div>
              <p className="mt-1 text-xs text-[#6B7280]">Effective: {r.effectiveDate} · Last verified: {r.dateVerified}</p>
              <p className="mt-2 text-xs text-[#6B7280] dark:text-gray-300">{r.note}</p>
              <a href={r.sourceUrl} target="_blank" rel="noreferrer" className="mt-2 inline-block text-xs font-medium text-accent-ink hover:underline">
                Official source link
              </a>
            </div>
          ))}
        </div>
      )}
      {tab === 'seo' && <AdminSeoPanel user={user} />}
    </div>
  );
}
