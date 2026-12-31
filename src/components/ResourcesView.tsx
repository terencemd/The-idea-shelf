import React from 'react';
import { ArrowLeft, ArrowRight, BookOpen, Calendar, Clock } from 'lucide-react';
import type { Article, DigitalProduct } from '../lib/types';
import { INITIAL_PRODUCTS } from '../data/products';

interface ResourcesViewProps {
  articles: Article[];
  loading?: boolean;
  selectedSlug?: string | null;
  onOpenArticle: (slug: string) => void;
  onBackToResources: () => void;
  onOpenProduct: (product: DigitalProduct) => void;
  onNavigateStore: () => void;
  onNavigateTools: () => void;
}

function renderInlineLinks(text: string, onOpenProduct: (p: DigitalProduct) => void): React.ReactNode {
  const parts = text.split(/(\[[^\]]+\]\([^)]+\))/g);
  return parts.map((part, idx) => {
    const match = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (!match) {
      // Bold support **text**
      const boldParts = part.split(/(\*\*[^*]+\*\*)/g);
      return (
        <React.Fragment key={idx}>
          {boldParts.map((bp, bIdx) =>
            bp.startsWith('**') && bp.endsWith('**') ? (
              <strong key={bIdx} className="font-semibold text-[#111827] dark:text-[#FAFAFA]">
                {bp.slice(2, -2)}
              </strong>
            ) : (
              bp
            ),
          )}
        </React.Fragment>
      );
    }
    const [, label, href] = match;
    const isProductLink = href.startsWith('/products/');
    const productSlug = isProductLink ? href.slice('/products/'.length) : '';
    const matchedProduct = isProductLink
      ? INITIAL_PRODUCTS.find((p) => p.slug === productSlug || p.id === productSlug)
      : undefined;

    return (
      <a
        key={idx}
        href={href}
        onClick={(e) => {
          if (matchedProduct && !e.metaKey && !e.ctrlKey && e.button === 0) {
            e.preventDefault();
            onOpenProduct(matchedProduct);
          }
        }}
        className="font-medium text-accent-ink underline underline-offset-2 hover:opacity-80 dark:text-[#FAFAFA]"
      >
        {label}
      </a>
    );
  });
}

function renderArticleContent(content: string, onOpenProduct: (p: DigitalProduct) => void) {
  const blocks = content.split(/\n{2,}/);
  return blocks.map((raw, i) => {
    const block = raw.trim();
    if (!block) return null;
    if (block.startsWith('## ')) {
      return (
        <h2 key={i} className="mt-8 text-[20px] font-semibold tracking-tight text-[#111827] dark:text-[#FAFAFA]">
          {block.slice(3)}
        </h2>
      );
    }
    if (block.startsWith('### ')) {
      return (
        <h3 key={i} className="mt-6 text-[16px] font-semibold text-[#111827] dark:text-[#FAFAFA]">
          {block.slice(4)}
        </h3>
      );
    }
    if (block.startsWith('> ')) {
      return (
        <blockquote
          key={i}
          className="mt-5 rounded-md border-l-2 border-accent-ink bg-[#FAF9F6] px-4 py-3 text-[13.5px] leading-relaxed text-[#4B5563] dark:border-[#FAFAFA] dark:bg-[#18181B] dark:text-[#D4D4D8]"
        >
          {renderInlineLinks(block.replace(/^>\s?/gm, ''), onOpenProduct)}
        </blockquote>
      );
    }
    const lines = block.split('\n');
    if (lines.every((l) => /^[-*]\s+/.test(l.trim()))) {
      return (
        <ul key={i} className="mt-4 list-disc space-y-2 pl-5 text-[15px] leading-[1.7] text-[#374151] dark:text-[#D4D4D8]">
          {lines.map((l, li) => (
            <li key={li}>{renderInlineLinks(l.trim().replace(/^[-*]\s+/, ''), onOpenProduct)}</li>
          ))}
        </ul>
      );
    }
    if (lines.every((l) => /^\d+\.\s+/.test(l.trim()))) {
      return (
        <ol key={i} className="mt-4 list-decimal space-y-2 pl-5 text-[15px] leading-[1.7] text-[#374151] dark:text-[#D4D4D8]">
          {lines.map((l, li) => (
            <li key={li}>{renderInlineLinks(l.trim().replace(/^\d+\.\s+/, ''), onOpenProduct)}</li>
          ))}
        </ol>
      );
    }
    return (
      <p key={i} className="mt-4 text-[15px] leading-[1.75] text-[#374151] dark:text-[#D4D4D8]">
        {renderInlineLinks(block, onOpenProduct)}
      </p>
    );
  });
}

export function ResourcesView({
  articles,
  loading = false,
  selectedSlug,
  onOpenArticle,
  onBackToResources,
  onOpenProduct,
  onNavigateStore,
  onNavigateTools,
}: ResourcesViewProps) {
  const publishedArticles = articles.filter((a) => a.status === 'published');

  if (selectedSlug) {
    const article = publishedArticles.find((a) => a.slug === selectedSlug);
    if (!article) {
      return (
        <div className="mx-auto max-w-[820px] px-4 py-14 sm:px-6">
          <button
            type="button"
            onClick={onBackToResources}
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#6B7280] hover:text-[#111827] dark:text-[#A1A1AA] dark:hover:text-[#FAFAFA]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Resources
          </button>
          <h1 className="mt-6 text-[26px] font-semibold tracking-tight text-[#111827] dark:text-[#FAFAFA]">
            Article not found
          </h1>
          <p className="mt-2 text-[14px] text-[#6B7280] dark:text-[#A1A1AA]">
            This guide may still be in draft review or may have moved.
          </p>
        </div>
      );
    }

    const relatedProducts = article.relatedProductIds
      .map((id) => INITIAL_PRODUCTS.find((p) => p.id === id))
      .filter((p): p is DigitalProduct => Boolean(p));

    return (
      <article className="mx-auto max-w-[820px] px-4 py-10 sm:px-6">
        <button
          type="button"
          onClick={onBackToResources}
          className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#6B7280] hover:text-[#111827] dark:text-[#A1A1AA] dark:hover:text-[#FAFAFA]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Resources
        </button>

        <header className="mt-6 border-b border-[#E5E7EB] pb-6 dark:border-[#27272A]">
          <p className="font-mono text-[11px] uppercase tracking-wider text-accent-ink dark:text-[#A1A1AA]">
            {article.category}
          </p>
          <h1 className="mt-2 text-[28px] sm:text-[34px] font-semibold leading-[1.2] tracking-tight text-[#111827] dark:text-[#FAFAFA]">
            {article.title}
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-[#6B7280] dark:text-[#A1A1AA]">
            {article.excerpt}
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-4 text-[12px] text-[#6B7280] dark:text-[#A1A1AA]">
            <span>By {article.author}</span>
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5" />
              {article.publishedAt || article.updatedAt}
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />
              {article.readingTimeMinutes} min read
            </span>
          </div>
        </header>

        {article.featuredImage && (
          <div className="mt-6 overflow-hidden rounded-lg border border-[#E5E7EB] bg-[#FFFFFF] dark:border-[#27272A] dark:bg-[#18181B]">
            <img
              src={article.featuredImage}
              alt={article.title}
              width={1200}
              height={630}
              loading="lazy"
              className="max-h-[340px] w-full object-contain p-4"
            />
          </div>
        )}

        <div className="mt-6">{renderArticleContent(article.content, onOpenProduct)}</div>

        {relatedProducts.length > 0 && (
          <section className="mt-12 border-t border-[#E5E7EB] pt-8 dark:border-[#27272A]">
            <h2 className="text-[18px] font-semibold text-[#111827] dark:text-[#FAFAFA]">
              Related Tools &amp; Products
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {relatedProducts.map((p) => (
                <a
                  key={p.id}
                  href={`/products/${p.slug}`}
                  onClick={(e) => {
                    if (!e.metaKey && !e.ctrlKey && e.button === 0) {
                      e.preventDefault();
                      onOpenProduct(p);
                    }
                  }}
                  className="flex flex-col rounded-lg border border-[#E5E7EB] bg-[#FFFFFF] p-4 hover:border-line-hover dark:border-[#27272A] dark:bg-[#18181B]"
                >
                  <span className="font-mono text-[11px] text-[#6B7280] dark:text-[#A1A1AA]">
                    {p.division} · PHP {p.pricePhp.toLocaleString()}
                  </span>
                  <span className="mt-1 text-[15px] font-semibold text-[#111827] dark:text-[#FAFAFA]">
                    {p.name}
                  </span>
                  <span className="mt-1 text-[13px] text-[#6B7280] dark:text-[#A1A1AA]">{p.tagline}</span>
                </a>
              ))}
            </div>
          </section>
        )}
      </article>
    );
  }

  return (
    <div className="mx-auto max-w-[1040px] px-4 py-10 sm:px-6">
      <header className="border-b border-[#E5E7EB] pb-6 dark:border-[#27272A]">
        <p className="font-mono text-[11px] uppercase tracking-wider text-accent-ink dark:text-[#A1A1AA]">
          The Idea Shelf PH · Resource Center
        </p>
        <h1 className="mt-2 text-[28px] sm:text-[34px] font-semibold tracking-tight text-[#111827] dark:text-[#FAFAFA]">
          Practical Guides &amp; Playbooks
        </h1>
        <p className="mt-2 max-w-[64ch] text-[15px] text-[#6B7280] dark:text-[#A1A1AA]">
          Actionable tutorials on Philippine physician taxation, PLE exam preparation, clinic duty rosters, submeter rental billing, and structured radiology reporting.
        </p>
      </header>

      {loading ? (
        <p className="mt-8 text-[14px] text-[#6B7280] dark:text-[#A1A1AA]">Loading published guides…</p>
      ) : publishedArticles.length === 0 ? (
        <div className="mt-8 rounded-lg border border-[#E5E7EB] bg-[#FFFFFF] p-8 dark:border-[#27272A] dark:bg-[#18181B]">
          <BookOpen className="h-6 w-6 text-accent-ink dark:text-[#FAFAFA]" />
          <h2 className="mt-3 text-[18px] font-semibold text-[#111827] dark:text-[#FAFAFA]">
            Guides are currently in editorial review
          </h2>
          <p className="mt-2 max-w-[56ch] text-[14px] text-[#6B7280] dark:text-[#A1A1AA]">
            New practical playbooks on Philippine BIR physician taxes, PLE prep, clinic scheduling, and landlord billing are being finalized. In the meantime, explore our live tools and Digital Store.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <a
              href="/store"
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey && e.button === 0) {
                  e.preventDefault();
                  onNavigateStore();
                }
              }}
              className="inline-flex h-10 items-center gap-2 rounded-md bg-accent-fill px-4 text-[13px] font-semibold text-white hover:bg-accent-fill-hover dark:bg-[#FAFAFA] dark:text-[#09090B]"
            >
              Browse Digital Store
              <ArrowRight className="h-3.5 w-3.5" />
            </a>
            <a
              href="/tools"
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey && e.button === 0) {
                  e.preventDefault();
                  onNavigateTools();
                }
              }}
              className="inline-flex h-10 items-center gap-2 rounded-md border border-[#E5E7EB] bg-[#FFFFFF] px-4 text-[13px] font-medium text-[#111827] hover:border-line-hover dark:border-[#27272A] dark:bg-[#18181B] dark:text-[#FAFAFA]"
            >
              Explore 111 Online Tools
            </a>
          </div>
        </div>
      ) : (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {publishedArticles.map((article) => (
            <a
              key={article.id}
              href={`/resources/${article.slug}`}
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey && e.button === 0) {
                  e.preventDefault();
                  onOpenArticle(article.slug);
                }
              }}
              className="shelf-card flex h-full flex-col rounded-lg border border-[#E5E7EB] bg-[#FFFFFF] p-5 hover:border-line-hover dark:border-[#27272A] dark:bg-[#18181B]"
            >
              <span className="font-mono text-[11px] uppercase tracking-wider text-accent-ink dark:text-[#A1A1AA]">
                {article.category} · {article.readingTimeMinutes} min read
              </span>
              <h2 className="mt-2 text-[17px] font-semibold leading-snug text-[#111827] dark:text-[#FAFAFA]">
                {article.title}
              </h2>
              <p className="mt-2 flex-1 text-[13.5px] leading-relaxed text-[#6B7280] dark:text-[#A1A1AA]">
                {article.excerpt}
              </p>
              <span className="mt-4 inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-accent-ink dark:text-[#FAFAFA]">
                Read guide
                <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
