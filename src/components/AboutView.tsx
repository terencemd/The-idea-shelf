import React from 'react';
import { ArrowRight, Globe2, ShieldCheck, Sparkles, Wrench } from 'lucide-react';
import { ALL_TOOLS } from '../data/tools';
import { INITIAL_PRODUCTS } from '../data/products';

interface AboutViewProps {
  onNavigate: (view: 'tools' | 'store' | 'studyshelf' | 'businessshelf' | 'resources' | 'pricing') => void;
}

export function AboutView({ onNavigate }: AboutViewProps) {
  const linkProps = (view: 'tools' | 'store' | 'studyshelf' | 'businessshelf' | 'resources' | 'pricing', href: string) => ({
    href,
    onClick: (e: React.MouseEvent<HTMLAnchorElement>) => {
      if (!e.metaKey && !e.ctrlKey && e.button === 0) {
        e.preventDefault();
        onNavigate(view);
      }
    },
  });

  return (
    <div className="mx-auto max-w-[920px] px-4 py-10 sm:px-6">
      <header className="border-b border-[#E5E7EB] pb-6 dark:border-[#27272A]">
        <p className="font-mono text-[11px] uppercase tracking-wider text-accent-ink dark:text-[#A1A1AA]">
          About · theideashelfph.com
        </p>
        <h1 className="mt-2 text-[28px] sm:text-[36px] font-semibold tracking-tight text-[#111827] dark:text-[#FAFAFA]">
          Practical Software, Tools &amp; References — Built in the Philippines
        </h1>
        <p className="mt-3 max-w-[65ch] text-[15px] leading-relaxed text-[#6B7280] dark:text-[#A1A1AA]">
          The Idea Shelf PH brings together {ALL_TOOLS.length} everyday browser utilities, Philippine statutory calculators, medical education resources, and {INITIAL_PRODUCTS.length} thoughtfully crafted digital products—with local-first privacy and zero mandatory subscriptions.
        </p>
      </header>

      <div className="mt-8 grid gap-5 sm:grid-cols-2">
        <div className="rounded-lg border border-[#E5E7EB] bg-[#FFFFFF] p-5 dark:border-[#27272A] dark:bg-[#18181B]">
          <Wrench className="h-5 w-5 text-accent-ink dark:text-[#FAFAFA]" />
          <h2 className="mt-3 text-[16px] font-semibold text-[#111827] dark:text-[#FAFAFA]">
            Built for Real Daily Work
          </h2>
          <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#6B7280] dark:text-[#A1A1AA]">
            From Filipino physicians reconciling Form 2307 credits in MedLedger and medical graduates preparing for the PLE in MedBoard QBank, to clinic managers scheduling rosters in ShiftCraft and landlords computing submeter bills in Rentfolio.
          </p>
        </div>

        <div className="rounded-lg border border-[#E5E7EB] bg-[#FFFFFF] p-5 dark:border-[#27272A] dark:bg-[#18181B]">
          <ShieldCheck className="h-5 w-5 text-accent-ink dark:text-[#FAFAFA]" />
          <h2 className="mt-3 text-[16px] font-semibold text-[#111827] dark:text-[#FAFAFA]">
            Local-First Privacy &amp; Honest Pricing
          </h2>
          <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#6B7280] dark:text-[#A1A1AA]">
            Most browser utilities run directly on your device without uploading sensitive files. Digital Store apps and PDF ebooks use transparent one-time unlocks—try live demos or sample PDFs before spending a peso.
          </p>
        </div>

        <div className="rounded-lg border border-[#E5E7EB] bg-[#FFFFFF] p-5 dark:border-[#27272A] dark:bg-[#18181B]">
          <Globe2 className="h-5 w-5 text-accent-ink dark:text-[#FAFAFA]" />
          <h2 className="mt-3 text-[16px] font-semibold text-[#111827] dark:text-[#FAFAFA]">
            Philippines &amp; International Checkout
          </h2>
          <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#6B7280] dark:text-[#A1A1AA]">
            Philippine buyers can pay via QR Ph (GCash, Maya, and local banks), while international customers can unlock products using PayPal or debit/credit cards. Every order is verified directly by the owner.
          </p>
        </div>

        <div className="rounded-lg border border-[#E5E7EB] bg-[#FFFFFF] p-5 dark:border-[#27272A] dark:bg-[#18181B]">
          <Sparkles className="h-5 w-5 text-accent-ink dark:text-[#FAFAFA]" />
          <h2 className="mt-3 text-[16px] font-semibold text-[#111827] dark:text-[#FAFAFA]">
            Deterministic Engines + Assisted Copilots
          </h2>
          <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#6B7280] dark:text-[#A1A1AA]">
            Tax, payroll, submeter, and biostatistics numbers are always computed deterministically in code—never guessed—with optional AI copilots available to help interpret results and draft checklists.
          </p>
        </div>
      </div>

      <section className="mt-10 rounded-lg border border-[#E5E7EB] bg-[#FAF9F6] p-6 dark:border-[#27272A] dark:bg-[#18181B]">
        <h2 className="text-[17px] font-semibold text-[#111827] dark:text-[#FAFAFA]">Explore The Idea Shelf PH</h2>
        <div className="mt-4 flex flex-wrap gap-3">
          <a
            {...linkProps('store', '/store')}
            className="inline-flex h-10 items-center gap-2 rounded-md bg-accent-fill px-4 text-[13px] font-semibold text-white hover:bg-accent-fill-hover dark:bg-[#FAFAFA] dark:text-[#09090B]"
          >
            Digital Store
            <ArrowRight className="h-3.5 w-3.5" />
          </a>
          <a
            {...linkProps('tools', '/tools')}
            className="inline-flex h-10 items-center rounded-md border border-[#E5E7EB] bg-[#FFFFFF] px-4 text-[13px] font-medium text-[#111827] hover:border-line-hover dark:border-[#27272A] dark:bg-[#09090B] dark:text-[#FAFAFA]"
          >
            All {ALL_TOOLS.length} Online Tools
          </a>
          <a
            {...linkProps('studyshelf', '/studyshelf')}
            className="inline-flex h-10 items-center rounded-md border border-[#E5E7EB] bg-[#FFFFFF] px-4 text-[13px] font-medium text-[#111827] hover:border-line-hover dark:border-[#27272A] dark:bg-[#09090B] dark:text-[#FAFAFA]"
          >
            StudyShelf
          </a>
          <a
            {...linkProps('businessshelf', '/businessshelf')}
            className="inline-flex h-10 items-center rounded-md border border-[#E5E7EB] bg-[#FFFFFF] px-4 text-[13px] font-medium text-[#111827] hover:border-line-hover dark:border-[#27272A] dark:bg-[#09090B] dark:text-[#FAFAFA]"
          >
            BusinessShelf
          </a>
          <a
            {...linkProps('resources', '/resources')}
            className="inline-flex h-10 items-center rounded-md border border-[#E5E7EB] bg-[#FFFFFF] px-4 text-[13px] font-medium text-[#111827] hover:border-line-hover dark:border-[#27272A] dark:bg-[#09090B] dark:text-[#FAFAFA]"
          >
            Resources &amp; Guides
          </a>
        </div>
      </section>
    </div>
  );
}
