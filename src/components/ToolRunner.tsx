import { ArrowLeft, Bookmark, BookmarkCheck, Info } from 'lucide-react';
import type { DigitalProduct, ToolDefinition } from '../lib/types';
import { TOOL_CATEGORIES } from '../data/tools';
import { getProductImage } from '../data/productImages';
import { PdfToolWorkspace } from './tools/PdfTools';
import { ImageToolWorkspace } from './tools/ImageTools';
import { CalculatorWorkspace } from './tools/CalculatorTools';
import { DesignBusinessWorkspace } from './tools/DesignBusinessTools';
import { AiAndOcrWorkspace } from './tools/AiAndOcrTools';
import { FreeConverterWorkspace } from './tools/FreeConverterTools';
import { LiveCurrencyConverter, LocalSimilarityWorkspace } from './tools/SimilarityAndFxTools';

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
  const relatedTools = allTools
    .filter((t) => t.id !== tool.id && (tool.relatedToolIds?.includes(t.id) || t.category === tool.category))
    .slice(0, 4);
  const relatedProducts = products.filter((p) => tool.relatedProductIds?.includes(p.id) || p.relatedToolIds.includes(tool.id)).slice(0, 2);

  const handleSuccess = () => onSuccessfulUse(tool);

  const renderWorkspace = () => {
    if (tool.id === 'plagiarism-screening') return <LocalSimilarityWorkspace />;
    if (tool.id === 'currency-converter') return <LiveCurrencyConverter />;

    if (tool.status === 'requires_provider') {
      return (
        <div className="rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/20 p-6">
          <div className="flex items-start gap-3">
            <Info className="mt-0.5 h-5 w-5 shrink-0 text-[#8B5E1A] dark:text-[#E9A84A]" />
            <div className="space-y-1.5 text-sm">
              <p className="font-semibold text-[#17243B] dark:text-white">External provider required — currently disabled</p>
              <p className="text-[#475467] dark:text-slate-300">
                {tool.statusNote ||
                  'This tool requires a licensed external conversion or verification provider before it can be enabled for live use.'}
              </p>
              <p className="text-xs text-[#667085] dark:text-slate-400">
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
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <button
        type="button"
        onClick={onBack}
        className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-[#667085] hover:text-[#17243B] dark:text-slate-400 dark:hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Tools
      </button>

      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E5E7EB] dark:border-slate-800 pb-6">
        <div className="max-w-2xl">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#667085] dark:text-slate-400">
            <span>{category?.name}</span>
            <span aria-hidden="true">·</span>
            <span>{tool.processingMethod === 'browser' ? 'Runs locally' : tool.processingMethod === 'formula' ? 'Deterministic formula' : tool.processingMethod === 'ai' ? 'AI-assisted' : 'External provider'}</span>
            <span aria-hidden="true">·</span>
            <span>{tool.outputFormat}</span>
          </div>
          <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-[#17243B] dark:text-white sm:text-4xl">
            {tool.name}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#475467] dark:text-slate-300">{tool.description}</p>
        </div>

        <div className="flex flex-col items-end gap-2">
          <div className="text-right text-xs text-[#667085] dark:text-slate-400">
            {tool.permanentlyFree ? (
              <span className="font-semibold text-[#147D78]">Permanently Free</span>
            ) : (
              <span>
                Cost: <strong className="text-[#17243B] dark:text-white tabular-nums">{tool.creditCost} credit{tool.creditCost > 1 ? 's' : ''}</strong>
                {tool.freeTrialEligible && freeUsesRemaining > 0 && ` · ${freeUsesRemaining} free use${freeUsesRemaining > 1 ? 's' : ''} left`}
                {creditBalance > 0 && ` · ${creditBalance} wallet`}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => onToggleFavorite(tool.id)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E7EB] dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-[#475467] dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            {isFavorite ? <BookmarkCheck className="h-4 w-4 text-[#147D78]" /> : <Bookmark className="h-4 w-4" />}
            {isFavorite ? 'Saved' : 'Save tool'}
          </button>
        </div>
      </div>

      {tool.statusNote && tool.status !== 'requires_provider' && (
        <div className="mt-5 text-xs text-[#667085] dark:text-slate-400">
          Note: {tool.statusNote}
        </div>
      )}

      <div className="mt-8 rounded-2xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-[#131C2D] p-6 sm:p-8">
        {renderWorkspace()}
      </div>

      {relatedProducts.length > 0 && (
        <section className="mt-10 border-t border-[#E4DAC7] dark:border-slate-800 pt-8">
          <h2 className="font-serif text-xl font-semibold text-[#17243B] dark:text-white">Related on Digital Store</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {relatedProducts.map((p) => {
              const img = getProductImage(p.id, p.name);
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onOpenProduct(p)}
                  className="group flex items-center gap-4 rounded-2xl border border-[#E4DAC7] dark:border-slate-800 bg-[#FCF8EF] dark:bg-[#131C2D] p-3.5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-[#147D78]/70"
                >
                  <div className="aspect-[4/3] w-28 shrink-0 overflow-hidden rounded-xl border border-[#E4DAC7]/70 dark:border-slate-700 bg-[#FCF1DD] dark:bg-[#F5E9D3] p-1">
                    <img
                      src={img.src}
                      alt={img.alt}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full rounded-lg object-contain transition-transform duration-300 group-hover:-translate-y-0.5"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="text-xs text-[#5F6878] dark:text-slate-400">{p.category} · {p.status === 'draft' ? 'Draft preview' : `PHP ${p.pricePhp.toLocaleString()}`}</span>
                    <p className="mt-0.5 font-semibold text-[#17243B] dark:text-white group-hover:text-[#147D78]">{p.name}</p>
                    <p className="mt-1 text-xs text-[#475467] dark:text-slate-300 line-clamp-2">{p.tagline}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      <section className="mt-10 border-t border-[#E5E7EB] dark:border-slate-800 pt-8">
        <h2 className="font-serif text-xl font-semibold text-[#17243B] dark:text-white">Related Tools</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {relatedTools.map((rt) => (
            <button
              key={rt.id}
              type="button"
              onClick={() => onOpenTool(rt)}
              className="flex flex-col items-start border-b border-[#E5E7EB] dark:border-slate-800 py-3 text-left hover:text-[#147D78]"
            >
              <span className="text-xs text-[#667085]">{rt.permanentlyFree ? 'Free' : `${rt.creditCost} credit${rt.creditCost > 1 ? 's' : ''}`}</span>
              <span className="mt-0.5 text-sm font-semibold text-[#17243B] dark:text-white">{rt.name}</span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
