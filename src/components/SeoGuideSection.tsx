import { useState } from 'react';
import { Check, Share2 } from 'lucide-react';
import { getSeoGuide } from '../data/seoGuides';
import { trackEvent } from '../lib/analytics';

interface SeoGuideSectionProps {
  idOrSlug: string;
  shareLabel?: string;
}

export function SeoGuideSection({ idOrSlug, shareLabel }: SeoGuideSectionProps) {
  const [copied, setCopied] = useState(false);
  const guide = getSeoGuide(idOrSlug);

  const handleCopyShare = async () => {
    if (typeof window === 'undefined') return;
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      trackEvent('share_link_copied', { page_id: idOrSlug });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  if (!guide) {
    return (
      <div className="mt-8 flex justify-end no-print">
        <button
          type="button"
          onClick={handleCopyShare}
          className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#E5E7EB] bg-[#FFFFFF] px-3.5 text-[12px] font-medium text-[#6B7280] hover:border-line-hover hover:text-[#111827] dark:border-[#27272A] dark:bg-[#18181B] dark:text-[#A1A1AA] dark:hover:text-[#FAFAFA]"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Share2 className="h-3.5 w-3.5" />}
          {copied ? 'Link copied!' : shareLabel || 'Copy direct link'}
        </button>
      </div>
    );
  }

  return (
    <section
      aria-label="Guide and Frequently Asked Questions"
      className="mt-10 rounded-[6px] border border-[#E5E7EB] bg-[#FFFFFF] p-6 sm:p-8 dark:border-[#27272A] dark:bg-[#18181B]"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h2 className="text-[18px] font-semibold tracking-[-0.015em] text-[#111827] dark:text-[#FAFAFA]">
          {guide.guideHeading}
        </h2>
        <button
          type="button"
          onClick={handleCopyShare}
          className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md border border-[#E5E7EB] bg-[#FAF9F6] px-3 text-[12px] font-medium text-[#6B7280] hover:border-line-hover hover:text-[#111827] dark:border-[#27272A] dark:bg-[#1F1F23] dark:text-[#A1A1AA] dark:hover:text-[#FAFAFA] no-print"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Share2 className="h-3.5 w-3.5" />}
          {copied ? 'Link copied!' : shareLabel || 'Share link'}
        </button>
      </div>

      <p className="mt-3 text-[14px] leading-[1.65] text-[#4B5563] dark:text-[#D4D4D8]">
        {guide.summary}
      </p>

      {guide.keyPoints.length > 0 && (
        <ul className="mt-4 list-disc space-y-1.5 pl-5 text-[13px] leading-[1.6] text-[#6B7280] dark:text-[#A1A1AA]">
          {guide.keyPoints.map((point, idx) => (
            <li key={idx}>{point}</li>
          ))}
        </ul>
      )}

      {guide.faqs.length > 0 && (
        <div className="mt-6 border-t border-[#E5E7EB] pt-5 dark:border-[#27272A]">
          <h3 className="text-[14px] font-semibold text-[#111827] dark:text-[#FAFAFA]">
            Frequently Asked Questions
          </h3>
          <dl className="mt-3 divide-y divide-[#E5E7EB] dark:divide-[#27272A]">
            {guide.faqs.map((faq, idx) => (
              <div key={idx} className="py-3 first:pt-1 last:pb-0">
                <dt className="text-[13px] font-semibold text-[#111827] dark:text-[#FAFAFA]">
                  {faq.question}
                </dt>
                <dd className="mt-1 text-[13px] leading-[1.6] text-[#6B7280] dark:text-[#A1A1AA]">
                  {faq.answer}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </section>
  );
}
