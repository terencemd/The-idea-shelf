import React, { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, Clock, RefreshCw, Search, XCircle } from 'lucide-react';

interface OrderStatusData {
  found: boolean;
  referenceCode: string;
  status?: 'pending' | 'verified' | 'rejected';
  itemLabel?: string;
  amountPhp?: number;
  createdAt?: string;
  verifiedAt?: string;
}

interface OrderStatusViewProps {
  initialRef: string;
  onNavigateHome: () => void;
  onNavigateMyShelf: () => void;
  onLookupRef: (ref: string) => void;
}

export function OrderStatusView({
  initialRef,
  onNavigateHome,
  onNavigateMyShelf,
  onLookupRef,
}: OrderStatusViewProps) {
  const [refInput, setRefInput] = useState(initialRef);
  const [data, setData] = useState<OrderStatusData | null>(null);
  const [loading, setLoading] = useState(false);

  const fetchStatus = async (ref: string) => {
    const cleaned = ref.trim();
    if (!cleaned) return;
    setLoading(true);
    try {
      const resp = await fetch(`/api/orders/status/${encodeURIComponent(cleaned)}`);
      const json = (await resp.json()) as OrderStatusData;
      setData(json);
    } catch {
      setData({ found: false, referenceCode: cleaned });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setRefInput(initialRef);
    if (initialRef) {
      fetchStatus(initialRef);
    }
  }, [initialRef]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = refInput.trim();
    if (!cleaned) return;
    onLookupRef(cleaned);
    fetchStatus(cleaned);
  };

  return (
    <div className="mx-auto max-w-[720px] px-4 py-10 sm:px-6">
      <button
        type="button"
        onClick={onNavigateHome}
        className="mb-5 inline-flex items-center gap-1.5 text-[13px] font-medium text-[#6B7280] hover:text-[#111827] dark:text-[#A1A1AA] dark:hover:text-[#FAFAFA]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Home
      </button>

      <h1 className="text-[26px] font-semibold tracking-tight text-[#111827] dark:text-[#FAFAFA]">
        Check QR Ph / PayPal Order Status
      </h1>
      <p className="mt-1.5 text-[14px] text-[#6B7280] dark:text-[#A1A1AA]">
        Enter the reference number you submitted at checkout. Orders are usually verified within <strong>1–4 hours</strong> (8:00 AM – 10:00 PM PHT).
      </p>

      <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280]" />
          <input
            type="text"
            value={refInput}
            onChange={(e) => setRefInput(e.target.value)}
            placeholder="e.g. 9012345678901 or PayPal Transaction ID"
            className="h-10 w-full rounded-md border border-[#D1D5DB] bg-[#FFFFFF] pl-9 pr-3 font-mono text-[13px] text-[#111827] outline-none focus:border-[#111827] dark:border-[#3F3F46] dark:bg-[#18181B] dark:text-[#FAFAFA]"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-[#111827] px-5 text-[13px] font-semibold text-white hover:bg-[#1F2937] disabled:opacity-50 dark:bg-[#FAFAFA] dark:text-[#09090B]"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          Check Status
        </button>
      </form>

      {data && (
        <div className="mt-6 rounded-md border border-[#E5E7EB] bg-[#FFFFFF] p-6 dark:border-[#27272A] dark:bg-[#18181B]">
          {!data.found ? (
            <div className="space-y-2">
              <p className="text-[15px] font-semibold text-[#111827] dark:text-[#FAFAFA]">
                Reference <code className="font-mono">{data.referenceCode}</code> not found yet
              </p>
              <p className="text-[13.5px] text-[#6B7280] dark:text-[#A1A1AA]">
                Double-check the exact reference number you submitted, or sign in to{' '}
                <button type="button" onClick={onNavigateMyShelf} className="font-medium text-[#111827] underline dark:text-[#FAFAFA]">
                  My Shelf
                </button>{' '}
                to see your personal order history.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-[12px] text-[#6B7280] dark:text-[#A1A1AA]">
                  Ref: {data.referenceCode}
                </span>
                {data.status === 'verified' ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DCFCE7] px-3 py-1 text-[12px] font-semibold text-[#15803D]">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Verified &amp; Unlocked
                  </span>
                ) : data.status === 'rejected' ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FEE2E2] px-3 py-1 text-[12px] font-semibold text-[#B91C1C]">
                    <XCircle className="h-3.5 w-3.5" />
                    Needs Clarification / Rejected
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FEF3C7] px-3 py-1 text-[12px] font-semibold text-[#B45309]">
                    <Clock className="h-3.5 w-3.5" />
                    Pending Manual Verification
                  </span>
                )}
              </div>

              <dl className="grid gap-3 border-t border-[#E5E7EB] pt-4 text-[13.5px] sm:grid-cols-2 dark:border-[#27272A]">
                <div>
                  <dt className="text-[11px] uppercase tracking-wide text-[#6B7280]">Item</dt>
                  <dd className="mt-0.5 font-medium text-[#111827] dark:text-[#FAFAFA]">
                    {data.itemLabel || 'Credit Pack / Digital License'}
                  </dd>
                </div>
                {typeof data.amountPhp === 'number' && (
                  <div>
                    <dt className="text-[11px] uppercase tracking-wide text-[#6B7280]">Amount</dt>
                    <dd className="mt-0.5 font-mono font-medium text-[#111827] dark:text-[#FAFAFA]">
                      PHP {data.amountPhp.toLocaleString()}
                    </dd>
                  </div>
                )}
                {data.createdAt && (
                  <div>
                    <dt className="text-[11px] uppercase tracking-wide text-[#6B7280]">Submitted</dt>
                    <dd className="mt-0.5 text-[#374151] dark:text-[#D4D4D8]">
                      {new Date(data.createdAt).toLocaleString('en-PH', { timeZone: 'Asia/Manila' })} PHT
                    </dd>
                  </div>
                )}
                {data.verifiedAt && (
                  <div>
                    <dt className="text-[11px] uppercase tracking-wide text-[#6B7280]">Verified</dt>
                    <dd className="mt-0.5 text-[#15803D] dark:text-[#4ADE80]">
                      {new Date(data.verifiedAt).toLocaleString('en-PH', { timeZone: 'Asia/Manila' })} PHT
                    </dd>
                  </div>
                )}
              </dl>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={onNavigateMyShelf}
                  className="inline-flex h-9 items-center rounded-md bg-[#111827] px-4 text-[13px] font-semibold text-white hover:bg-[#1F2937] dark:bg-[#FAFAFA] dark:text-[#09090B]"
                >
                  Go to My Shelf →
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
