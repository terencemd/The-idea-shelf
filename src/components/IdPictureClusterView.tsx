import React from 'react';
import { ArrowRight, CheckCircle2, ChevronRight, ExternalLink, Printer, ShieldAlert, Sparkles } from 'lucide-react';
import { ID_PICTURE_HUB_SEO, ID_PICTURE_SPECS, type IdPicturePresetConfig, type IdPictureSpecPage } from '../data/idPictureSpecs';

interface IdPictureClusterViewProps {
  spec: IdPictureSpecPage | null;
  onNavigateHome: () => void;
  onNavigateHub: () => void;
  onOpenSpec: (slug: string) => void;
  onLaunchMakerWithPreset: (preset?: IdPicturePresetConfig, specSlug?: string) => void;
}

export function IdPictureClusterView({
  spec,
  onNavigateHome,
  onNavigateHub,
  onOpenSpec,
  onLaunchMakerWithPreset,
}: IdPictureClusterViewProps) {
  if (!spec) {
    return (
      <div className="mx-auto max-w-[1120px] px-4 py-8 sm:px-6">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-[12px] text-[#6B7280] dark:text-[#A1A1AA]">
          <a
            href="/"
            onClick={(e) => {
              if (!e.metaKey && !e.ctrlKey && e.button === 0) {
                e.preventDefault();
                onNavigateHome();
              }
            }}
            className="hover:text-[#111827] dark:hover:text-[#FAFAFA]"
          >
            Home
          </a>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="font-medium text-[#111827] dark:text-[#FAFAFA]" aria-current="page">
            ID Picture Specs &amp; Presets
          </span>
        </nav>

        <header className="mt-4 border-b border-[#E5E7EB] pb-6 dark:border-[#27272A]">
          <p className="font-mono text-[11px] uppercase tracking-wider text-accent-ink dark:text-[#A1A1AA]">
            Philippine Photo Requirements Hub · 300 DPI Browser Maker
          </p>
          <h1 className="mt-1.5 text-[28px] sm:text-[34px] font-semibold tracking-tight text-[#111827] dark:text-[#FAFAFA]">
            {ID_PICTURE_HUB_SEO.h1}
          </h1>
          <p className="mt-3 max-w-[76ch] text-[14.5px] leading-[1.7] text-[#4B5563] dark:text-[#D4D4D8]">
            {ID_PICTURE_HUB_SEO.intro}
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <a
              href="/tools/id-picture-maker"
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey && e.button === 0) {
                  e.preventDefault();
                  onLaunchMakerWithPreset();
                }
              }}
              className="inline-flex h-10 items-center gap-2 rounded-md bg-[#111827] px-4 text-[13px] font-semibold text-white hover:bg-[#1F2937] dark:bg-[#FAFAFA] dark:text-[#09090B] dark:hover:bg-[#E4E4E7]"
            >
              <Sparkles className="h-4 w-4" />
              Open ID Picture Maker
              <ArrowRight className="h-4 w-4" />
            </a>
          </div>
        </header>

        <section className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-label="ID picture requirement guides">
          {ID_PICTURE_SPECS.map((item) => (
            <div
              key={item.slug}
              className="flex flex-col rounded-md border border-[#E5E7EB] bg-[#FFFFFF] p-5 dark:border-[#27272A] dark:bg-[#18181B]"
            >
              <span className="font-mono text-[11px] text-[#6B7280] dark:text-[#A1A1AA]">
                {item.specs.dimensions} · {item.specs.pixelsAt300Dpi.split(' ')[0]}px
              </span>
              <h2 className="mt-1.5 text-[17px] font-semibold text-[#111827] dark:text-[#FAFAFA]">
                <a
                  href={`/id-picture/${item.slug}`}
                  onClick={(e) => {
                    if (!e.metaKey && !e.ctrlKey && e.button === 0) {
                      e.preventDefault();
                      onOpenSpec(item.slug);
                    }
                  }}
                  className="hover:underline"
                >
                  {item.shortLabel}
                </a>
              </h2>
              <p className="mt-1.5 flex-1 text-[13px] leading-relaxed text-[#6B7280] dark:text-[#A1A1AA]">
                {item.summary}
              </p>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#F3F4F6] pt-3 dark:border-[#27272A]">
                <a
                  href={`/id-picture/${item.slug}`}
                  onClick={(e) => {
                    if (!e.metaKey && !e.ctrlKey && e.button === 0) {
                      e.preventDefault();
                      onOpenSpec(item.slug);
                    }
                  }}
                  className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#111827] hover:underline dark:text-[#FAFAFA]"
                >
                  Read specs
                  <ArrowRight className="h-3.5 w-3.5" />
                </a>
                <button
                  type="button"
                  onClick={() => onLaunchMakerWithPreset(item.preset, item.slug)}
                  className="rounded border border-[#E5E7EB] px-2.5 py-1 text-[12px] font-medium text-[#111827] hover:bg-[#F9FAFB] dark:border-[#3F3F46] dark:text-[#FAFAFA] dark:hover:bg-[#27272A]"
                >
                  Load preset →
                </button>
              </div>
            </div>
          ))}
        </section>

        <section className="mt-10 overflow-x-auto rounded-md border border-[#E5E7EB] bg-[#FFFFFF] dark:border-[#27272A] dark:bg-[#18181B]">
          <table className="w-full border-collapse text-left text-[13px]">
            <thead className="bg-[#FAF9F6] text-[12px] font-semibold text-[#111827] dark:bg-[#1F1F23] dark:text-[#FAFAFA]">
              <tr>
                <th className="border-b border-[#E5E7EB] px-4 py-2.5 dark:border-[#27272A]">Requirement</th>
                <th className="border-b border-[#E5E7EB] px-4 py-2.5 dark:border-[#27272A]">Physical Size</th>
                <th className="border-b border-[#E5E7EB] px-4 py-2.5 dark:border-[#27272A]">Pixels @ 300 DPI</th>
                <th className="border-b border-[#E5E7EB] px-4 py-2.5 dark:border-[#27272A]">Background</th>
                <th className="border-b border-[#E5E7EB] px-4 py-2.5 dark:border-[#27272A]">Name Tag</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB] text-[#374151] dark:divide-[#27272A] dark:text-[#D4D4D8]">
              {ID_PICTURE_SPECS.map((item) => (
                <tr key={item.slug}>
                  <td className="px-4 py-2.5 font-medium">
                    <a
                      href={`/id-picture/${item.slug}`}
                      onClick={(e) => {
                        if (!e.metaKey && !e.ctrlKey && e.button === 0) {
                          e.preventDefault();
                          onOpenSpec(item.slug);
                        }
                      }}
                      className="text-[#111827] underline dark:text-[#FAFAFA]"
                    >
                      {item.shortLabel}
                    </a>
                  </td>
                  <td className="px-4 py-2.5">{item.specs.dimensions}</td>
                  <td className="px-4 py-2.5 font-mono text-[12px]">{item.specs.pixelsAt300Dpi}</td>
                  <td className="px-4 py-2.5">{item.specs.background}</td>
                  <td className="px-4 py-2.5">{item.specs.nameTagRule}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
    );
  }

  const siblings = ID_PICTURE_SPECS.filter((s) => s.slug !== spec.slug);

  return (
    <div className="mx-auto max-w-[1040px] px-4 py-8 sm:px-6">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-[12px] text-[#6B7280] dark:text-[#A1A1AA]">
        <a
          href="/"
          onClick={(e) => {
            if (!e.metaKey && !e.ctrlKey && e.button === 0) {
              e.preventDefault();
              onNavigateHome();
            }
          }}
          className="hover:text-[#111827] dark:hover:text-[#FAFAFA]"
        >
          Home
        </a>
        <ChevronRight className="h-3.5 w-3.5" />
        <a
          href="/id-picture"
          onClick={(e) => {
            if (!e.metaKey && !e.ctrlKey && e.button === 0) {
              e.preventDefault();
              onNavigateHub();
            }
          }}
          className="hover:text-[#111827] dark:hover:text-[#FAFAFA]"
        >
          ID Picture Specs
        </a>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="font-medium text-[#111827] dark:text-[#FAFAFA]" aria-current="page">
          {spec.shortLabel}
        </span>
      </nav>

      <header className="mt-4 border-b border-[#E5E7EB] pb-6 dark:border-[#27272A]">
        <p className="font-mono text-[11px] uppercase tracking-wider text-accent-ink dark:text-[#A1A1AA]">
          {spec.issuingBody}
        </p>
        <h1 className="mt-1.5 text-[26px] sm:text-[32px] font-semibold tracking-tight text-[#111827] dark:text-[#FAFAFA]">
          {spec.h1}
        </h1>
        <p className="mt-3 max-w-[76ch] text-[14.5px] leading-[1.7] text-[#4B5563] dark:text-[#D4D4D8]">
          {spec.summary}
        </p>

        {/* One-Click Preset Launcher */}
        <div className="mt-5 flex flex-wrap items-center gap-3 rounded-md border border-[#E5E7EB] bg-[#FAF9F6] p-4 dark:border-[#27272A] dark:bg-[#18181B]">
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-semibold text-[#111827] dark:text-[#FAFAFA]">
              One-Click Preset: {spec.shortLabel}
            </p>
            <p className="text-[12px] text-[#6B7280] dark:text-[#A1A1AA]">
              Loads {spec.specs.dimensions}, {spec.specs.background}, A4 300 DPI sheet ({spec.preset.copies} copies) straight into the ID Picture Maker.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onLaunchMakerWithPreset(spec.preset, spec.slug)}
            className="inline-flex h-10 shrink-0 items-center gap-2 rounded-md bg-[#111827] px-4 text-[13px] font-semibold text-white hover:bg-[#1F2937] dark:bg-[#FAFAFA] dark:text-[#09090B] dark:hover:bg-[#E4E4E7]"
          >
            <Sparkles className="h-4 w-4" />
            Make {spec.shortLabel} Photo Now
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Official Requirement Quote */}
      <section className="mt-8 rounded-md border border-[#E5E7EB] bg-[#FFFFFF] p-5 dark:border-[#27272A] dark:bg-[#18181B]">
        <h2 className="text-[16px] font-semibold text-[#111827] dark:text-[#FAFAFA]">
          Official Requirement — {spec.issuingBody}
        </h2>
        <blockquote className="mt-2.5 border-l-2 border-[#111827] pl-4 text-[14px] italic leading-relaxed text-[#374151] dark:border-[#FAFAFA] dark:text-[#D4D4D8]">
          “{spec.officialQuote}”
        </blockquote>
        <p className="mt-3 text-[12px] text-[#6B7280] dark:text-[#A1A1AA]">
          Verified source:{' '}
          <a
            href={spec.officialUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-medium text-[#111827] underline dark:text-[#FAFAFA]"
          >
            {spec.officialSourceLabel}
            <ExternalLink className="h-3 w-3" />
          </a>
        </p>
      </section>

      {/* Exact Specifications Table */}
      <section className="mt-8">
        <h2 className="text-[20px] font-semibold tracking-tight text-[#111827] dark:text-[#FAFAFA]">
          Exact Specifications Checklist
        </h2>
        <dl className="mt-3 grid gap-3 sm:grid-cols-2">
          {[
            ['Dimensions', spec.specs.dimensions],
            ['Pixel Size (300 DPI)', spec.specs.pixelsAt300Dpi],
            ['Background', spec.specs.background],
            ['Resolution / DPI', spec.specs.dpi],
            ['Name Tag Rule', spec.specs.nameTagRule],
            ['Attire & Grooming', spec.specs.attireRule],
            ['Photo Freshness', spec.specs.validity],
          ].map(([label, val]) => (
            <div
              key={label}
              className="rounded-md border border-[#E5E7EB] bg-[#FFFFFF] p-4 dark:border-[#27272A] dark:bg-[#18181B]"
            >
              <dt className="text-[11px] font-semibold uppercase tracking-wide text-[#6B7280] dark:text-[#A1A1AA]">
                {label}
              </dt>
              <dd className="mt-1 text-[13.5px] font-medium text-[#111827] dark:text-[#FAFAFA]">{val}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* A4 300 DPI Print Sheet Explanation */}
      <section className="mt-8 rounded-md border border-[#E5E7EB] bg-[#FAF9F6] p-5 dark:border-[#27272A] dark:bg-[#18181B]">
        <div className="flex items-center gap-2">
          <Printer className="h-4 w-4 text-[#111827] dark:text-[#FAFAFA]" />
          <h2 className="text-[18px] font-semibold text-[#111827] dark:text-[#FAFAFA]">
            Printable A4 Sheet Guide (300 DPI)
          </h2>
        </div>
        <p className="mt-2 text-[14px] leading-[1.7] text-[#374151] dark:text-[#D4D4D8]">
          {spec.printSheetExplanation}
        </p>
      </section>

      {/* Common Rejections */}
      <section className="mt-8">
        <div className="flex items-center gap-2">
          <ShieldAlert className="h-4 w-4 text-[#B45309] dark:text-[#FBBF24]" />
          <h2 className="text-[18px] font-semibold text-[#111827] dark:text-[#FAFAFA]">
            Common Reasons {spec.shortLabel} Photos Get Rejected
          </h2>
        </div>
        <ul className="mt-3 space-y-2 text-[14px] text-[#374151] dark:text-[#D4D4D8]">
          {spec.commonRejections.map((item, idx) => (
            <li key={idx} className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#6B7280]" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* FAQs */}
      <section className="mt-8 space-y-3">
        <h2 className="text-[18px] font-semibold text-[#111827] dark:text-[#FAFAFA]">
          Frequently Asked Questions
        </h2>
        {spec.faqs.map((f, i) => (
          <div
            key={i}
            className="rounded-md border border-[#E5E7EB] bg-[#FFFFFF] p-4 dark:border-[#27272A] dark:bg-[#18181B]"
          >
            <h3 className="text-[14.5px] font-semibold text-[#111827] dark:text-[#FAFAFA]">{f.question}</h3>
            <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#4B5563] dark:text-[#A1A1AA]">{f.answer}</p>
          </div>
        ))}
      </section>

      {/* Cross-links to all sibling ID photo pages */}
      <nav aria-label="Other Philippine ID photo specs" className="mt-10 border-t border-[#E5E7EB] pt-8 dark:border-[#27272A]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[17px] font-semibold text-[#111827] dark:text-[#FAFAFA]">
            Other Philippine ID Photo Guides
          </h2>
          <a
            href="/id-picture"
            onClick={(e) => {
              if (!e.metaKey && !e.ctrlKey && e.button === 0) {
                e.preventDefault();
                onNavigateHub();
              }
            }}
            className="text-[13px] font-medium text-[#111827] underline dark:text-[#FAFAFA]"
          >
            All ID Photo Specs →
          </a>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {siblings.map((s) => (
            <a
              key={s.slug}
              href={`/id-picture/${s.slug}`}
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey && e.button === 0) {
                  e.preventDefault();
                  onOpenSpec(s.slug);
                }
              }}
              className="rounded-md border border-[#E5E7EB] bg-[#FFFFFF] p-3.5 hover:border-line-hover dark:border-[#27272A] dark:bg-[#18181B]"
            >
              <p className="text-[14px] font-semibold text-[#111827] dark:text-[#FAFAFA]">{s.shortLabel}</p>
              <p className="mt-0.5 font-mono text-[11px] text-[#6B7280] dark:text-[#A1A1AA]">{s.specs.dimensions}</p>
            </a>
          ))}
        </div>
      </nav>
    </div>
  );
}
