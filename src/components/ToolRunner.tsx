import { ArrowLeft, Bookmark, BookmarkCheck, Info } from 'lucide-react';
import type { DigitalProduct, ToolDefinition } from '../lib/types';
import { CATEGORY_THEMES } from '../lib/assetRegistry';
import { TOOL_CATEGORIES } from '../data/tools';
import { ProductIllustration, ToolIcon } from './ShelfAssets';
import { PdfToolWorkspace } from './tools/PdfTools';
import { ImageToolWorkspace } from './tools/ImageTools';
import { CalculatorWorkspace } from './tools/CalculatorTools';
import { DesignBusinessWorkspace } from './tools/DesignBusinessTools';
import { AiAndOcrWorkspace } from './tools/AiAndOcrTools';
import { FreeConverterWorkspace } from './tools/FreeConverterTools';
import { LiveCurrencyConverter } from './tools/SimilarityAndFxTools';
import { IntegrityCheckerWorkspace } from './tools/IntegrityCheckerWorkspace';

interface ToolRunnerProps {
  tool: ToolDefinition;
  allTools: ToolDefinition[];
  products: DigitalProduct[];
  isFavorite: boolean;
  freeUsesRemaining: number;
  creditBalance: number;
  onToggleFavorite: (toolId: string) => void;
  onBack: () => void;
  onOpenTool: (tool: ToolDefinition) => void;
  onOpenProduct: (product: DigitalProduct) => void;
  onSuccessfulUse: (tool: ToolDefinition) => Promise<boolean>;
}

const PDF_IDS = new Set([
  'merge-pdf',
  'split-pdf',
  'compress-pdf',
  'jpg-to-pdf',
  'rotate-pdf',
  'organize-pdf',
  'add-pdf-watermark',
  'sign-pdf',
  'add-page-numbers',
  'scan-to-pdf',
]);

const FREE_CONVERTER_IDS = new Set([
  'pdf-to-jpg',
  'extract-text-from-pdf',
  'pdf-to-word',
  'word-to-pdf',
  'excel-to-pdf',
]);

const IMAGE_IDS = new Set([
  'id-picture-maker',
  'passport-photo-formatter',
  'background-remover',
  'signature-extractor',
  'image-compressor',
  'image-resizer',
  'image-format-converter',
  'photo-enhancer',
  'photo-collage-maker',
  'poster-tiling-tool',
  'product-photo-editor',
  'face-blur-tool',
  'image-watermark-tool',
]);

const DESIGN_BUSINESS_IDS = new Set([
  'word-counter',
  'text-to-speech',
  'text-case-converter',
  'password-generator',
  'random-name-picker',
  'qr-code-generator',
  'barcode-generator',
  'color-palette-generator',
  'font-pairing-tool',
  'apa-citation-generator',
  'reference-checker',
  'inventory-spreadsheet-generator',
  'invoice-generator',
  'quotation-generator',
  'payslip-generator',
  'certificate-template-maker',
  'business-card-maker',
  'invitation-maker',
]);

export function ToolRunner({
  tool,
  allTools,
  products,
  isFavorite,
  freeUsesRemaining,
  creditBalance,
  onToggleFavorite,
  onBack,
  onOpenTool,
  onOpenProduct,
  onSuccessfulUse,
}: ToolRunnerProps) {
  const category = TOOL_CATEGORIES.find((c) => c.id === tool.category);
  const theme = CATEGORY_THEMES[tool.category];
  const relatedTools = allTools
    .filter((t) => t.id !== tool.id && (tool.relatedToolIds?.includes(t.id) || t.category === tool.category))
    .slice(0, 4);
  const relatedProducts = products
    .filter((p) => tool.relatedProductIds?.includes(p.id) || p.relatedToolIds.includes(tool.id))
    .slice(0, 2);

  const handleSuccess = () => onSuccessfulUse(tool);

  const renderWorkspace = () => {
    if (tool.id === 'plagiarism-screening') return <IntegrityCheckerWorkspace defaultMode="plagiarism" />;
    if (tool.id === 'ai-writing-detection') return <IntegrityCheckerWorkspace defaultMode="ai" />;
    if (tool.id === 'currency-converter') return <LiveCurrencyConverter />;

    if (tool.status === 'requires_provider') {
      return (
        <div className="rounded-md border border-[#FBE3CE] bg-[#FFF3E9] p-5 dark:border-[#543B2E] dark:bg-[#392920]">
          <div className="flex items-start gap-3">
            <Info className="mt-0.5 h-5 w-5 shrink-0 text-[#A4521C] dark:text-[#FFB783]" />
            <div className="space-y-1.5 text-[14px]">
              <p className="font-semibold text-[#111827] dark:text-[#FAFAFA]">External provider required</p>
              <p className="text-[#6B7280] dark:text-[#A1A1AA]">
                {tool.statusNote ||
                  'This tool requires a licensed external conversion or verification provider before it can be enabled for live use.'}
              </p>
              <p className="text-[12px] text-[#6B7280] dark:text-[#A1A1AA]">
                No credits or free uses are charged. We never simulate outputs or invent scores.
              </p>
            </div>
          </div>
        </div>
      );
    }

    if (FREE_CONVERTER_IDS.has(tool.id)) return <FreeConverterWorkspace tool={tool} onSuccess={handleSuccess} />;
    if (PDF_IDS.has(tool.id)) return <PdfToolWorkspace tool={tool} onSuccess={handleSuccess} />;
    if (IMAGE_IDS.has(tool.id)) return <ImageToolWorkspace tool={tool} onSuccess={handleSuccess} />;
    if (DESIGN_BUSINESS_IDS.has(tool.id)) return <DesignBusinessWorkspace tool={tool} onSuccess={handleSuccess} />;
    if (tool.processingMethod === 'ai') return <AiAndOcrWorkspace tool={tool} onSuccess={handleSuccess} />;
    return <CalculatorWorkspace tool={tool} />;
  };

  return (
    <div className="mx-auto max-w-[1040px] px-4 py-8 sm:px-6 sm:py-10">
      <button
        type="button"
        onClick={onBack}
        className="mb-5 inline-flex items-center gap-1.5 text-[13px] font-medium text-[#6B7280] transition-colors hover:text-[#111827] dark:text-[#A1A1AA] dark:hover:text-[#FAFAFA]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Tools
      </button>

      {/* Tool Workspace Header with Custom Icon */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E5E7EB] pb-6 dark:border-[#27272A]">
        <div className="flex items-start gap-4 max-w-2xl">
          <ToolIcon tool={tool} size={56} priority className="mt-0.5 hidden sm:block" />
          <ToolIcon tool={tool} size={44} priority className="mt-0.5 sm:hidden" />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-[#6B7280] dark:text-[#A1A1AA]">
              <span className={`font-semibold ${theme.textClass}`}>{category?.name}</span>
              <span aria-hidden="true">·</span>
              <span>
                {tool.processingMethod === 'browser'
                  ? 'Runs locally in browser'
                  : tool.processingMethod === 'formula'
                    ? 'Deterministic formula'
                    : tool.processingMethod === 'ai'
                      ? 'AI-assisted'
                      : 'External provider'}
              </span>
              <span aria-hidden="true">·</span>
              <span>Output: {tool.outputFormat}</span>
            </div>
            <h2 className="mt-1 text-[22px] font-semibold tracking-[-0.02em] text-[#111827] sm:text-[24px] dark:text-[#FAFAFA]">
              {tool.name}
            </h2>
            <p className="mt-1.5 text-[14px] leading-[1.55] text-[#6B7280] dark:text-[#A1A1AA]">{tool.description}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 sm:flex-col sm:items-end sm:gap-2">
          <div className="text-[12px] text-[#6B7280] tabular-nums dark:text-[#A1A1AA]">
            {tool.permanentlyFree ? (
              <span className="font-semibold text-[#15803D] dark:text-[#4ADE80]">Free to use</span>
            ) : (
              <span>
                <strong className="font-mono text-[#111827] tabular-nums dark:text-[#FAFAFA]">
                  {tool.creditCost} credit{tool.creditCost > 1 ? 's' : ''}
                </strong>
                {tool.freeTrialEligible && freeUsesRemaining > 0 && ` · ${freeUsesRemaining} free left`}
                {creditBalance > 0 && ` · ${creditBalance} balance`}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {(tool.slug === 'sss-contribution-calculator' ||
              tool.slug === '13th-month-pay-calculator' ||
              tool.slug === 'salary-calculator-philippines' ||
              tool.slug === 'philippine-gwa-calculator' ||
              tool.slug === 'electricity-submeter-calculator') && (
              <button
                type="button"
                onClick={() => {
                  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://theideashelfph.com';
                  const snippet = `<iframe src="${origin}/embed/${tool.slug}" width="100%" height="580" style="border:1px solid #E5E7EB;border-radius:8px;" loading="lazy" title="${tool.name} — The Idea Shelf PH"></iframe>`;
                  navigator.clipboard?.writeText(snippet).catch(() => {});
                  const btn = document.getElementById(`embed-copy-${tool.slug}`);
                  if (btn) {
                    const prev = btn.textContent;
                    btn.textContent = 'Embed code copied!';
                    setTimeout(() => {
                      btn.textContent = prev;
                    }, 1800);
                  }
                }}
                id={`embed-copy-${tool.slug}`}
                className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#E5E7EB] bg-[#FAF9F6] px-3 text-[12.5px] font-medium text-[#111827] hover:border-line-hover dark:border-[#27272A] dark:bg-[#1F1F23] dark:text-[#FAFAFA]"
              >
                Copy embed code
              </button>
            )}
            <button
              type="button"
              onClick={() => onToggleFavorite(tool.id)}
              className={`inline-flex h-9 items-center gap-1.5 rounded-md border px-3 text-[13px] font-medium transition-colors ${
                isFavorite
                  ? 'border-line-hover bg-[#F4F4F5] text-accent-ink dark:border-[#3F3F46] dark:bg-[#27272A] dark:text-[#FAFAFA]'
                  : 'border-[#E5E7EB] bg-[#FFFFFF] text-[#111827] hover:border-line-hover dark:border-[#27272A] dark:bg-[#18181B] dark:text-[#FAFAFA]'
              }`}
            >
              {isFavorite ? <BookmarkCheck className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
              {isFavorite ? 'Saved' : 'Save tool'}
            </button>
          </div>
        </div>
      </div>

      {tool.statusNote && tool.status !== 'requires_provider' && (
        <div className="mt-4 text-[12px] text-[#6B7280] dark:text-[#A1A1AA]">
          Note: {tool.statusNote}
        </div>
      )}

      {/* Primary Interactive Tool Workspace */}
      <div className="mt-6 min-h-[360px] rounded-[6px] border border-[#E5E7EB] bg-[#FFFFFF] p-5 sm:p-7 dark:border-[#27272A] dark:bg-[#18181B]">
        {renderWorkspace()}
      </div>

      {relatedProducts.length > 0 && (
        <section className="mt-10 border-t border-[#E5E7EB] pt-8 dark:border-[#27272A]">
          <h2 className="text-[18px] font-semibold tracking-[-0.02em] text-[#111827] dark:text-[#FAFAFA]">Related on Digital Store</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {relatedProducts.map((p) => (
              <a
                key={p.id}
                href={`/products/${p.slug}`}
                onClick={(e) => {
                  if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0) {
                    e.preventDefault();
                    onOpenProduct(p);
                  }
                }}
                className="shelf-card flex items-center gap-4 rounded-[6px] border border-[#E5E7EB] bg-[#FFFFFF] p-4 text-left hover:border-line-hover dark:border-[#27272A] dark:bg-[#18181B] dark:hover:border-[#3F3F46]"
              >
                <ProductIllustration product={p} size={52} className="shelf-icon shrink-0" />
                <div className="min-w-0 flex-1">
                  <span className="text-[12px] font-medium text-[#6B7280] dark:text-[#A1A1AA]">
                    {p.category} ·{' '}
                    {p.externalUrl ||
                    (p.status === 'published' && p.hasAttachedFile) ||
                    p.id === 'shiftcraft' ||
                    p.id === 'rentfolio' ||
                    p.id === 'ph-salary-payroll-pro' ||
                    p.id === 'research-stats-pro' ||
                    p.id === 'med-board-qbank' ||
                    p.id === 'medledger'
                      ? `PHP ${p.pricePhp.toLocaleString()}`
                      : 'In preparation'}
                  </span>
                  <p className="mt-0.5 text-[15px] font-semibold text-[#111827] dark:text-[#FAFAFA]">{p.name}</p>
                  <p className="mt-0.5 line-clamp-2 text-[12px] text-[#6B7280] dark:text-[#A1A1AA]">{p.tagline}</p>
                </div>
              </a>
            ))}
          </div>
        </section>
      )}

      <section className="mt-10 border-t border-[#E5E7EB] pt-8 dark:border-[#27272A]">
        <h2 className="text-[18px] font-bold text-[#111827] dark:text-[#FAFAFA]">Related tools</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {relatedTools.map((rt) => (
            <a
              key={rt.id}
              href={`/tools/${rt.slug}`}
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0) {
                  e.preventDefault();
                  onOpenTool(rt);
                }
              }}
              className="shelf-card flex items-center gap-3 rounded-md border border-[#E5E7EB] bg-[#FFFFFF] p-3.5 text-left hover:border-line-hover dark:border-[#27272A] dark:bg-[#18181B] dark:hover:border-[#3F3F46]"
            >
              <ToolIcon tool={rt} size={36} className="shelf-icon" />
              <div className="min-w-0">
                <p className="truncate text-[13px] font-semibold text-[#111827] dark:text-[#FAFAFA]">{rt.name}</p>
                <p className="font-mono text-[11px] text-[#6B7280] tabular-nums dark:text-[#A1A1AA]">
                  {rt.permanentlyFree ? 'Free' : `${rt.creditCost} cr`}
                </p>
              </div>
            </a>
          ))}
        </div>
      </section>
    </div>
  );
}
