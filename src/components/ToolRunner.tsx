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
        <div className="rounded-[12px] border border-[#FBE3CE] bg-[#FFF3E9] p-5 dark:border-[#543B2E] dark:bg-[#392920]">
          <div className="flex items-start gap-3">
            <Info className="mt-0.5 h-5 w-5 shrink-0 text-[#A4521C] dark:text-[#FFB783]" />
            <div className="space-y-1.5 text-[14px]">
              <p className="font-semibold text-[#202339] dark:text-[#F4F5F8]">External provider required</p>
              <p className="text-[#62677A] dark:text-[#B8BDCA]">
                {tool.statusNote ||
                  'This tool requires a licensed external conversion or verification provider before it can be enabled for live use.'}
              </p>
              <p className="text-[12px] text-[#62677A] dark:text-[#B8BDCA]">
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
        className="mb-5 inline-flex items-center gap-1.5 text-[13px] font-medium text-[#62677A] transition-colors hover:text-[#202339] dark:text-[#B8BDCA] dark:hover:text-[#F4F5F8]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Tools
      </button>

      {/* Tool Workspace Header with Custom Icon */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E8E9F0] pb-6 dark:border-[#353842]">
        <div className="flex items-start gap-4 max-w-2xl">
          <ToolIcon tool={tool} size={56} priority className="mt-0.5 hidden sm:block" />
          <ToolIcon tool={tool} size={44} priority className="mt-0.5 sm:hidden" />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-[#62677A] dark:text-[#B8BDCA]">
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
            <h1 className="mt-1 text-[26px] font-bold tracking-[-0.025em] text-[#202339] sm:text-[32px] dark:text-[#F4F5F8]">
              {tool.name}
            </h1>
            <p className="mt-1.5 text-[14px] leading-[1.55] text-[#62677A] dark:text-[#B8BDCA]">{tool.description}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 sm:flex-col sm:items-end sm:gap-2">
          <div className="text-[12px] text-[#62677A] dark:text-[#B8BDCA]">
            {tool.permanentlyFree ? (
              <span className="font-semibold text-[#1C7450] dark:text-[#8EE0BA]">Free to use</span>
            ) : (
              <span>
                <strong className="font-mono text-[#202339] tabular-nums dark:text-[#F4F5F8]">
                  {tool.creditCost} credit{tool.creditCost > 1 ? 's' : ''}
                </strong>
                {tool.freeTrialEligible && freeUsesRemaining > 0 && ` · ${freeUsesRemaining} free left`}
                {creditBalance > 0 && ` · ${creditBalance} balance`}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => onToggleFavorite(tool.id)}
            className={`inline-flex h-9 items-center gap-1.5 rounded-[10px] border px-3 text-[13px] font-medium transition-colors ${
              isFavorite
                ? 'border-[#5146D8]/40 bg-[#5146D8]/10 text-[#5146D8] dark:border-[#A7A2FF]/45 dark:bg-[#A7A2FF]/15 dark:text-[#A7A2FF]'
                : 'border-[#E8E9F0] bg-[#FFFFFF] text-[#202339] hover:border-[#5146D8]/35 dark:border-[#353842] dark:bg-[#22242A] dark:text-[#F4F5F8]'
            }`}
          >
            {isFavorite ? <BookmarkCheck className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
            {isFavorite ? 'Saved' : 'Save tool'}
          </button>
        </div>
      </div>

      {tool.statusNote && tool.status !== 'requires_provider' && (
        <div className="mt-4 text-[12px] text-[#62677A] dark:text-[#B8BDCA]">
          Note: {tool.statusNote}
        </div>
      )}

      {/* Primary Interactive Tool Workspace */}
      <div className="mt-6 rounded-[16px] border border-[#E8E9F0] bg-[#FFFFFF] p-5 sm:p-7 dark:border-[#353842] dark:bg-[#22242A]">
        {renderWorkspace()}
      </div>

      {relatedProducts.length > 0 && (
        <section className="mt-10 border-t border-[#E8E9F0] pt-8 dark:border-[#353842]">
          <h2 className="text-[18px] font-bold text-[#202339] dark:text-[#F4F5F8]">Related on Digital Store</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {relatedProducts.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onOpenProduct(p)}
                className="shelf-card flex items-center gap-4 rounded-[14px] border border-[#E8E9F0] bg-[#FFFFFF] p-4 text-left hover:border-[#5146D8]/35 dark:border-[#353842] dark:bg-[#22242A] dark:hover:border-[#A7A2FF]/45"
              >
                <div className="flex h-[76px] w-[76px] shrink-0 items-center justify-center rounded-[10px] bg-[#F3F4F8] dark:bg-[#292C33]">
                  <ProductIllustration product={p} size={60} className="shelf-icon" />
                </div>
                <div className="min-w-0 flex-1">
                  <span className="text-[12px] font-medium text-[#62677A] dark:text-[#B8BDCA]">
                    {p.category} ·{' '}
                    {p.externalUrl ||
                    p.id === 'shiftcraft' ||
                    p.id === 'rentfolio' ||
                    p.id === 'ph-salary-payroll-pro' ||
                    p.id === 'research-stats-pro' ||
                    p.id === 'med-board-qbank' ||
                    p.id === 'medledger'
                      ? `PHP ${p.pricePhp.toLocaleString()}`
                      : 'In preparation'}
                  </span>
                  <p className="mt-0.5 text-[15px] font-semibold text-[#202339] dark:text-[#F4F5F8]">{p.name}</p>
                  <p className="mt-0.5 line-clamp-2 text-[12px] text-[#62677A] dark:text-[#B8BDCA]">{p.tagline}</p>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      <section className="mt-10 border-t border-[#E8E9F0] pt-8 dark:border-[#353842]">
        <h2 className="text-[18px] font-bold text-[#202339] dark:text-[#F4F5F8]">Related tools</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {relatedTools.map((rt) => (
            <button
              key={rt.id}
              type="button"
              onClick={() => onOpenTool(rt)}
              className="shelf-card flex items-center gap-3 rounded-[12px] border border-[#E8E9F0] bg-[#FFFFFF] p-3.5 text-left hover:border-[#5146D8]/35 dark:border-[#353842] dark:bg-[#22242A] dark:hover:border-[#A7A2FF]/45"
            >
              <ToolIcon tool={rt} size={36} className="shelf-icon" />
              <div className="min-w-0">
                <p className="truncate text-[13px] font-semibold text-[#202339] dark:text-[#F4F5F8]">{rt.name}</p>
                <p className="font-mono text-[11px] text-[#62677A] tabular-nums dark:text-[#B8BDCA]">
                  {rt.permanentlyFree ? 'Free' : `${rt.creditCost} cr`}
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
