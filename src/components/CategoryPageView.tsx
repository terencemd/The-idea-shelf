import React from 'react';
import { ArrowRight, ChevronRight } from 'lucide-react';
import { TOOL_CATEGORIES } from '../data/tools';
import { getCategorySeoContent, getToolsForCategory } from '../data/toolContent';
import type { ToolCategoryId, ToolDefinition } from '../lib/types';

interface CategoryPageViewProps {
  categoryId: ToolCategoryId;
  onNavigateHome: () => void;
  onNavigateTools: () => void;
  onNavigateCategory: (cat: ToolCategoryId) => void;
  onOpenTool: (tool: ToolDefinition) => void;
}

export function CategoryPageView({
  categoryId,
  onNavigateHome,
  onNavigateTools,
  onNavigateCategory,
  onOpenTool,
}: CategoryPageViewProps) {
  const seo = getCategorySeoContent(categoryId);
  const tools = getToolsForCategory(categoryId);
  if (!seo) return null;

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
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="font-medium text-[#111827] dark:text-[#FAFAFA]" aria-current="page">
          {seo.name}
        </span>
      </nav>

      <header className="mt-4 border-b border-[#E5E7EB] pb-6 dark:border-[#27272A]">
        <p className="font-mono text-[11px] uppercase tracking-wider text-accent-ink dark:text-[#A1A1AA]">
          Category · {tools.length} Tools
        </p>
        <h1 className="mt-1.5 text-[28px] sm:text-[34px] font-semibold tracking-tight text-[#111827] dark:text-[#FAFAFA]">
          {seo.h1}
        </h1>
        <div className="mt-3 space-y-2.5 max-w-[76ch] text-[14.5px] leading-[1.7] text-[#4B5563] dark:text-[#D4D4D8]">
          {seo.intro.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
      </header>

      <section className="mt-8" aria-label={`${seo.name} tools directory`}>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {tools.map((tool) => (
            <a
              key={tool.slug}
              href={`/tools/${tool.slug}`}
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey && e.button === 0) {
                  e.preventDefault();
                  onOpenTool(tool);
                }
              }}
              className="shelf-card flex h-full flex-col rounded-md border border-[#E5E7EB] bg-[#FFFFFF] p-5 hover:border-line-hover dark:border-[#27272A] dark:bg-[#18181B]"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] text-[#6B7280] dark:text-[#A1A1AA]">
                  {tool.outputFormat}
                </span>
                <span className="rounded bg-[#FAF9F6] px-2 py-0.5 font-mono text-[11px] font-medium text-[#111827] dark:bg-[#27272A] dark:text-[#FAFAFA]">
                  {tool.permanentlyFree ? 'Free' : `${tool.creditCost} cr`}
                </span>
              </div>
              <h2 className="mt-2 text-[16px] font-semibold text-[#111827] dark:text-[#FAFAFA]">
                {tool.name}
              </h2>
              <p className="mt-1.5 flex-1 text-[13px] leading-relaxed text-[#6B7280] dark:text-[#A1A1AA]">
                {tool.description}
              </p>
              <span className="mt-4 inline-flex items-center gap-1 text-[12.5px] font-semibold text-accent-ink dark:text-[#FAFAFA]">
                Open tool
                <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </a>
          ))}
        </div>
      </section>

      <section className="mt-12 border-t border-[#E5E7EB] pt-8 dark:border-[#27272A]" aria-label="Other tool categories">
        <h2 className="text-[17px] font-semibold text-[#111827] dark:text-[#FAFAFA]">
          Explore Other Categories
        </h2>
        <div className="mt-4 flex flex-wrap gap-2.5">
          {TOOL_CATEGORIES.filter((c) => c.id !== categoryId).map((cat) => (
            <a
              key={cat.id}
              href={`/tools/category/${cat.id}`}
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey && e.button === 0) {
                  e.preventDefault();
                  onNavigateCategory(cat.id);
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#E5E7EB] bg-[#FFFFFF] px-3.5 py-2 text-[13px] font-medium text-[#111827] hover:border-line-hover dark:border-[#27272A] dark:bg-[#18181B] dark:text-[#FAFAFA]"
            >
              {cat.name}
            </a>
          ))}
        </div>
      </section>
    </div>
  );
}
