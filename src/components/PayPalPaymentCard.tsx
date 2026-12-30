import { useEffect, useState } from 'react';
import { ExternalLink, Globe } from 'lucide-react';
import type { PayPalConfig } from '../lib/types';

export const DEFAULT_PAYPAL_CONFIG: PayPalConfig = {
  enabled: true,
  paypalEmail: '',
  paypalMeUrl: 'https://www.paypal.com/ncp/payment/C52ZM4G25HJ88',
  accountName: 'The Idea Shelf',
  instructions:
    'Scan the PayPal QR code or click "Pay with PayPal / Card" to pay the exact PHP amount via PayPal or international debit/credit card, include your Order Reference in the note, then submit your PayPal Transaction ID.',
  updatedAt: '',
};

export function resolvePayPalConfig(raw: PayPalConfig | null): PayPalConfig {
  if (!raw) return DEFAULT_PAYPAL_CONFIG;
  return {
    ...DEFAULT_PAYPAL_CONFIG,
    ...raw,
    paypalEmail: (raw.paypalEmail || '').trim(),
    paypalMeUrl: (raw.paypalMeUrl || DEFAULT_PAYPAL_CONFIG.paypalMeUrl).trim(),
    accountName: (raw.accountName || DEFAULT_PAYPAL_CONFIG.accountName).trim(),
    instructions: (raw.instructions || DEFAULT_PAYPAL_CONFIG.instructions).trim(),
  };
}

interface PayPalPaymentCardProps {
  config: PayPalConfig | null;
  amountPhp: number;
  orderRef: string;
}

export function PayPalPaymentCard({ config, amountPhp, orderRef }: PayPalPaymentCardProps) {
  const effective = resolvePayPalConfig(config);
  const [usdEstimate, setUsdEstimate] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/tools/currency-rates?base=PHP')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (cancelled || !d?.rates?.USD) return;
        const usd = amountPhp * Number(d.rates.USD);
        if (Number.isFinite(usd) && usd > 0) {
          setUsdEstimate(usd.toFixed(2));
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [amountPhp]);

  if (!effective.enabled || !effective.paypalMeUrl) {
    return (
      <div className="mt-4 rounded-md border border-[#E5E7EB] bg-[#FFFFFF] p-4 text-center text-[13px] text-[#6B7280] dark:border-[#27272A] dark:bg-[#18181B] dark:text-[#A1A1AA]">
        PayPal checkout is currently paused by the owner. Please use QR Ph or check back shortly.
      </div>
    );
  }

  const isPayPalMe = /^https:\/\/(www\.)?paypal\.me\//i.test(effective.paypalMeUrl);
  const paypalLink = isPayPalMe
    ? `${effective.paypalMeUrl.replace(/\/+$/, '')}/${amountPhp}PHP`
    : effective.paypalMeUrl;

  return (
    <div className="mt-4 space-y-3">
      <div className="rounded-md border border-[#E5E7EB] bg-[#FFFFFF] p-4 dark:border-[#27272A] dark:bg-[#18181B]">
        <div className="flex items-center gap-2 text-[12px] font-semibold text-[#111827] dark:text-[#FAFAFA]">
          <Globe className="h-4 w-4 text-accent-ink dark:text-[#FAFAFA]" />
          <span>PayPal &amp; International Cards</span>
        </div>

        <div className="mx-auto mt-3 w-full max-w-[170px] overflow-hidden rounded-md border border-[#E5E7EB] bg-white p-2">
          <img
            src="/paypal-qr.png"
            alt="PayPal QR code for The Idea Shelf"
            className="aspect-square w-full object-contain"
          />
        </div>
        <p className="mt-1.5 text-center text-[11px] text-[#6B7280] dark:text-[#A1A1AA]">
          Scan with your phone or click below to pay
        </p>

        <a
          href={paypalLink}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-2.5 inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-md bg-[#0070BA] px-3 text-[12px] font-semibold text-white hover:bg-[#005EA6]"
        >
          Pay with PayPal / Card
          <ExternalLink className="h-3.5 w-3.5" />
        </a>

        <div className="mt-3 rounded-[4px] border border-[#E5E7EB] bg-[#FAF9F6] px-3 py-2 text-[12px] dark:border-[#27272A] dark:bg-[#1F1F23]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[#6B7280] dark:text-[#A1A1AA]">Enter exact amount</span>
            <strong className="font-mono text-[#111827] tabular-nums dark:text-[#FAFAFA]">
              PHP {amountPhp.toLocaleString()}
              {usdEstimate ? ` (~USD ${usdEstimate})` : ''}
            </strong>
          </div>
          {orderRef && (
            <p className="mt-1 text-[11px] text-[#6B7280] dark:text-[#A1A1AA]">
              Include <strong className="font-mono text-[#111827] dark:text-[#FAFAFA]">{orderRef}</strong> in your PayPal note.
            </p>
          )}
        </div>
      </div>

      {effective.instructions && (
        <p className="text-[12px] leading-relaxed text-[#6B7280] dark:text-[#A1A1AA]">
          {effective.instructions}
        </p>
      )}
    </div>
  );
}
