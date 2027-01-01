import React from 'react';
import { ArrowRight, ChevronRight, ExternalLink } from 'lucide-react';
import { ALL_TOOLS, TOOL_CATEGORIES } from '../data/tools';
import { getToolRichContent } from '../data/toolContent';
import type { ToolCategoryId, ToolDefinition } from '../lib/types';

interface ToolBreadcrumbsProps {
  tool: ToolDefinition;
  onNavigateHome: () => void;
  onNavigateTools: () => void;
  onNavigateCategory: (cat: ToolCategoryId) => void;
}

export function ToolBreadcrumbs({
  tool,
  onNavigateHome,
  onNavigateTools,
  onNavigateCategory,
}: ToolBreadcrumbsProps) {
  const catMeta = TOOL_CATEGORIES.find((c) => c.id === tool.category);
  const content = getToolRichContent(tool.slug);

  return (
    <div className="mx-auto max-w-[1040px] px-4 pt-6 sm:px-6">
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
          href="/tools"
          onClick={(e) => {
            if (!e.metaKey && !e.ctrlKey && e.button === 0) {
              e.preventDefault();
              onNavigateTools();
            }
          }}
          className="hover:text-[#111827] dark:hover:text-[#FAFAFA]"
        >
          Tools
        </a>
        {catMeta && (
          <>
            <ChevronRight className="h-3.5 w-3.5" />
            <a
              href={`/tools/category/${catMeta.id}`}
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey && e.button === 0) {
                  e.preventDefault();
                  onNavigateCategory(catMeta.id);
                }
              }}
              className="hover:text-[#111827] dark:hover:text-[#FAFAFA]"
            >
              {catMeta.name}
            </a>
          </>
        )}
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="font-medium text-[#111827] dark:text-[#FAFAFA]" aria-current="page">
          {tool.name}
        </span>
      </nav>
      {content && (
        <h1 className="mt-2.5 text-[24px] sm:text-[30px] font-semibold tracking-tight text-[#111827] dark:text-[#FAFAFA]">
          {content.h1}
        </h1>
      )}
    </div>
  );
}

interface ToolRichContentSectionProps {
  tool: ToolDefinition;
  onOpenTool: (tool: ToolDefinition) => void;
  onNavigateCategory: (cat: ToolCategoryId) => void;
}

export function ToolRichContentSection({
  tool,
  onOpenTool,
  onNavigateCategory,
}: ToolRichContentSectionProps) {
  const content = getToolRichContent(tool.slug);
  if (!content) return null;

  const catMeta = TOOL_CATEGORIES.find((c) => c.id === tool.category);
  const siblingTools = content.related
    .map((slug) => ALL_TOOLS.find((t) => t.slug === slug || t.id === slug))
    .filter((t): t is ToolDefinition => Boolean(t));

  return (
    <section
      className="mx-auto max-w-[1040px] px-4 pb-14 pt-6 sm:px-6"
      aria-label={`Guide and reference for ${tool.name}`}
    >
      <div className="space-y-10 border-t border-[#E5E7EB] pt-10 dark:border-[#27272A]">
        {/* Intro (300-500 words) */}
        <div className="space-y-4">
          <h2 className="text-[20px] font-semibold tracking-tight text-[#111827] dark:text-[#FAFAFA]">
            About {tool.name}
          </h2>
          {content.intro.map((para, idx) => (
            <p
              key={idx}
              className="max-w-[78ch] text-[14.5px] leading-[1.75] text-[#374151] dark:text-[#D4D4D8]"
            >
              {para}
            </p>
          ))}
        </div>

        {/* Numbered How-To Steps */}
        <div>
          <h2 className="text-[19px] font-semibold tracking-tight text-[#111827] dark:text-[#FAFAFA]">
            How to Use {tool.name} Step by Step
          </h2>
          <ol className="mt-4 list-decimal space-y-2.5 pl-5 text-[14.5px] leading-[1.65] text-[#374151] dark:text-[#D4D4D8]">
            {content.steps.map((step, idx) => (
              <li key={idx}>{step}</li>
            ))}
          </ol>
        </div>

        {/* Worked Philippine Example */}
        <div className="rounded-lg border border-[#E5E7EB] bg-[#FFFFFF] p-6 dark:border-[#27272A] dark:bg-[#18181B]">
          <p className="font-mono text-[11px] uppercase tracking-wider text-accent-ink dark:text-[#A1A1AA]">
            Worked Example
          </p>
          <h2 className="mt-1 text-[17px] font-semibold text-[#111827] dark:text-[#FAFAFA]">
            {content.example.title}
          </h2>
          <p className="mt-2 text-[14px] leading-relaxed text-[#6B7280] dark:text-[#A1A1AA]">
            {content.example.scenario}
          </p>
          <dl className="mt-4 grid gap-2.5 sm:grid-cols-2">
            {content.example.inputs.map((row) => (
              <div
                key={row.label}
                className="rounded-md border border-[#E5E7EB] bg-[#FAF9F6] px-3.5 py-2.5 dark:border-[#27272A] dark:bg-[#09090B]"
              >
                <dt className="text-[11.5px] text-[#6B7280] dark:text-[#A1A1AA]">{row.label}</dt>
                <dd className="mt-0.5 font-mono text-[13.5px] font-semibold text-[#111827] dark:text-[#FAFAFA]">
                  {row.value}
                </dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 rounded-md bg-[#FAF9F6] px-4 py-3 text-[13.5px] font-semibold text-[#111827] dark:bg-[#27272A] dark:text-[#FAFAFA]">
            {content.example.resultSummary}
          </p>
        </div>

        {/* Verified Reference Table */}
        {content.table && (
          <div>
            <h2 className="text-[19px] font-semibold tracking-tight text-[#111827] dark:text-[#FAFAFA]">
              {content.table.caption}
            </h2>
            <div className="mt-3 overflow-x-auto rounded-lg border border-[#E5E7EB] bg-[#FFFFFF] dark:border-[#27272A] dark:bg-[#18181B]">
              <table className="w-full border-collapse text-left text-[13px]">
                <thead>
                  <tr className="border-b border-[#E5E7EB] bg-[#FAF9F6] dark:border-[#27272A] dark:bg-[#1F1F23]">
                    {content.table.headers.map((h) => (
                      <th
                        key={h}
                        className="px-4 py-2.5 font-semibold text-[#111827] dark:text-[#FAFAFA] whitespace-nowrap"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7EB] dark:divide-[#27272A]">
                  {content.table.rows.map((row, rIdx) => (
                    <tr key={rIdx}>
                      {row.map((cell, cIdx) => (
                        <td
                          key={cIdx}
                          className={`px-4 py-2.5 text-[#374151] dark:text-[#D4D4D8] ${
                            cIdx === 0 ? 'font-medium text-[#111827] dark:text-[#FAFAFA]' : ''
                          }`}
                        >
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {content.table.sourceUrl && (
              <p className="mt-2 text-[12px] text-[#6B7280] dark:text-[#A1A1AA]">
                Official reference:{' '}
                <a
                  href={content.table.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-accent-ink hover:underline dark:text-[#FAFAFA]"
                >
                  {content.table.sourceLabel || content.table.sourceUrl}
                  <ExternalLink className="h-3 w-3" />
                </a>
              </p>
            )}
          </div>
        )}

        {/* 5-Question FAQ */}
        <div>
          <h2 className="text-[19px] font-semibold tracking-tight text-[#111827] dark:text-[#FAFAFA]">
            Frequently Asked Questions
          </h2>
          <div className="mt-4 divide-y divide-[#E5E7EB] rounded-lg border border-[#E5E7EB] bg-[#FFFFFF] dark:divide-[#27272A] dark:border-[#27272A] dark:bg-[#18181B]">
            {content.faq.map((item, idx) => (
              <div key={idx} className="p-4 sm:p-5">
                <h3 className="text-[14.5px] font-semibold text-[#111827] dark:text-[#FAFAFA]">
                  {item.question}
                </h3>
                <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#6B7280] dark:text-[#A1A1AA]">
                  {item.answer}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Sibling Internal Links */}
        {siblingTools.length > 0 && (
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-[18px] font-semibold tracking-tight text-[#111827] dark:text-[#FAFAFA]">
                More {catMeta?.name || 'Related'} Tools
              </h2>
              {catMeta && (
                <a
                  href={`/tools/category/${catMeta.id}`}
                  onClick={(e) => {
                    if (!e.metaKey && !e.ctrlKey && e.button === 0) {
                      e.preventDefault();
                      onNavigateCategory(catMeta.id);
                    }
                  }}
                  className="inline-flex items-center gap-1 text-[13px] font-medium text-accent-ink hover:underline dark:text-[#FAFAFA]"
                >
                  View all {catMeta.name} tools
                  <ArrowRight className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {siblingTools.map((rt) => (
                <a
                  key={rt.slug}
                  href={`/tools/${rt.slug}`}
                  onClick={(e) => {
                    if (!e.metaKey && !e.ctrlKey && e.button === 0) {
                      e.preventDefault();
                      onOpenTool(rt);
                    }
                  }}
                  className="flex flex-col rounded-md border border-[#E5E7EB] bg-[#FFFFFF] p-4 hover:border-line-hover dark:border-[#27272A] dark:bg-[#18181B]"
                >
                  <span className="text-[14px] font-semibold text-[#111827] dark:text-[#FAFAFA]">
                    {rt.name}
                  </span>
                  <span className="mt-1 text-[12.5px] leading-relaxed text-[#6B7280] dark:text-[#A1A1AA] line-clamp-2">
                    {rt.description}
                  </span>
                </a>
              ))}
            </div>
          </div>
        )}

        {(tool.slug === 'id-picture-maker' || tool.slug === 'passport-photo-formatter') && (
          <div className="border-t border-[#E5E7EB] pt-8 dark:border-[#27272A]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-[18px] font-semibold tracking-tight text-[#111827] dark:text-[#FAFAFA]">
                Official Philippine ID Photo Guides &amp; One-Click Presets
              </h2>
              <a
                href="/id-picture"
                className="inline-flex items-center gap-1 text-[13px] font-medium text-accent-ink hover:underline dark:text-[#FAFAFA]"
              >
                All ID Photo Specs
                <ArrowRight className="h-3.5 w-3.5" />
              </a>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {[
                { slug: 'prc-exam', label: 'PRC Exam 2×2 Photo', note: '600×600 px · White BG · Collar' },
                { slug: 'nbi-clearance', label: 'NBI & Police Clearance 2×2', note: 'Onsite rules + Form No. 5 / PNP' },
                { slug: 'passport-35x45mm', label: 'Passport 35×45 mm', note: 'ICAO / Schengen / Japan / DFA' },
                { slug: 'visa-2x2', label: 'US Visa 2×2 (DS-160)', note: '600×600 px · ≤240 KB · No glasses' },
                { slug: 'school-id', label: 'School ID (1×1 / 2×2)', note: 'Enrollment + optional name tag' },
                { slug: '1x1', label: '1×1 ID Picture', note: '300×300 px · 48 copies / A4' },
              ].map((spec) => (
                <a
                  key={spec.slug}
                  href={`/id-picture/${spec.slug}`}
                  className="flex flex-col rounded-md border border-[#E5E7EB] bg-[#FFFFFF] p-4 hover:border-line-hover dark:border-[#27272A] dark:bg-[#18181B]"
                >
                  <span className="text-[14px] font-semibold text-[#111827] dark:text-[#FAFAFA]">{spec.label}</span>
                  <span className="mt-1 font-mono text-[11.5px] text-[#6B7280] dark:text-[#A1A1AA]">{spec.note}</span>
                </a>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
