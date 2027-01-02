import React from 'react';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  ChevronRight,
  HeartPulse,
  Lock,
  ShoppingBag,
} from 'lucide-react';
import {
  HEALTH_ARTICLES,
  HEALTH_CATEGORY_ICON_SRC,
  HEALTH_DISCLAIMER,
  HEALTH_EVIDENCE_STANDARD,
  HEALTH_HUB_SEO,
  HEALTH_STANDARDS_SEO,
  HEALTH_TOOLS,
  getHealthArticle,
  getHealthTool,
  getHealthToolIconSrc,
  type HealthArticleMeta,
  type HealthToolMeta,
} from '../../data/health/healthCatalog';
import { HealthCalculatorWorkspace } from './HealthCalculators';

function HealthToolIcon({
  slug,
  size = 44,
  className = '',
  priority = false,
}: {
  slug: string;
  size?: number;
  className?: string;
  priority?: boolean;
}) {
  return (
    <img
      src={getHealthToolIconSrc(slug)}
      alt=""
      aria-hidden="true"
      width={size}
      height={size}
      loading={priority ? 'eager' : 'lazy'}
      decoding="async"
      className={`shrink-0 select-none object-contain ${className}`}
      style={{ width: size, height: size }}
    />
  );
}

interface HealthSectionViewProps {
  mode: 'hub' | 'tool' | 'article' | 'standards';
  slug?: string | null;
  onNavigateHome: () => void;
  onNavigateHealthHub: () => void;
  onOpenHealthTool: (slug: string) => void;
  onOpenHealthArticle: (slug: string) => void;
  onOpenHealthStandards: () => void;
  onNavigateStore: () => void;
}

function ResearchSourceCard({ onOpenStandards }: { onOpenStandards: () => void }) {
  return (
    <aside className="rounded-md border border-[#E5E7EB] bg-[#FAF9F6] p-4 text-[12.5px] dark:border-[#27272A] dark:bg-[#18181B]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-semibold text-[#111827] dark:text-[#FAFAFA]">
          {HEALTH_EVIDENCE_STANDARD.title}
        </p>
        <span className="font-mono text-[11px] text-[#6B7280] dark:text-[#A1A1AA]">
          Updated {HEALTH_EVIDENCE_STANDARD.lastUpdated}
        </span>
      </div>
      <p className="mt-1.5 leading-relaxed text-[#4B5563] dark:text-[#D4D4D8]">
        {HEALTH_EVIDENCE_STANDARD.summary}
      </p>
      <a
        href="/health/standards"
        onClick={(e) => {
          if (!e.metaKey && !e.ctrlKey && e.button === 0) {
            e.preventDefault();
            onOpenStandards();
          }
        }}
        className="mt-2 inline-flex items-center gap-1 font-medium text-[#111827] underline dark:text-[#FAFAFA]"
      >
        Read our health content standards &amp; research citations
        <ArrowRight className="h-3.5 w-3.5" />
      </a>
    </aside>
  );
}

export function HealthSectionView({
  mode,
  slug,
  onNavigateHome,
  onNavigateHealthHub,
  onOpenHealthTool,
  onOpenHealthArticle,
  onOpenHealthStandards,
  onNavigateStore,
}: HealthSectionViewProps) {
  // 1. STANDARDS PAGE (/health/standards)
  if (mode === 'standards') {
    return (
      <div className="mx-auto max-w-[920px] px-4 py-8 sm:px-6">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-[12px] text-[#6B7280] dark:text-[#A1A1AA]">
          <a href="/" onClick={(e) => { if (!e.metaKey && !e.ctrlKey && e.button === 0) { e.preventDefault(); onNavigateHome(); } }} className="hover:text-[#111827] dark:hover:text-[#FAFAFA]">Home</a>
          <ChevronRight className="h-3.5 w-3.5" />
          <a href="/health" onClick={(e) => { if (!e.metaKey && !e.ctrlKey && e.button === 0) { e.preventDefault(); onNavigateHealthHub(); } }} className="hover:text-[#111827] dark:hover:text-[#FAFAFA]">Health &amp; Wellness</a>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="font-medium text-[#111827] dark:text-[#FAFAFA]" aria-current="page">Content Standards</span>
        </nav>

        <header className="mt-4 border-b border-[#E5E7EB] pb-6 dark:border-[#27272A]">
          <p className="font-mono text-[11px] uppercase tracking-wider text-accent-ink dark:text-[#A1A1AA]">
            Methodology · Published Research · Local Privacy
          </p>
          <h1 className="mt-1.5 text-[26px] sm:text-[34px] font-semibold tracking-tight text-[#111827] dark:text-[#FAFAFA]">
            {HEALTH_STANDARDS_SEO.h1}
          </h1>
          <p className="mt-2.5 text-[14.5px] leading-relaxed text-[#4B5563] dark:text-[#D4D4D8]">
            Every calculator and educational guide in the Health &amp; Wellness section of The Idea Shelf PH is built strictly from published peer-reviewed studies, international clinical consensus guidelines, and official Philippine nutrition reference tables.
          </p>
        </header>

        <div className="mt-8 space-y-6 text-[14px] leading-[1.75] text-[#374151] dark:text-[#D4D4D8]">
          <section className="rounded-md border border-[#E5E7EB] bg-[#FFFFFF] p-5 dark:border-[#27272A] dark:bg-[#18181B]">
            <h2 className="text-[18px] font-semibold text-[#111827] dark:text-[#FAFAFA]">
              1. Primary Published Research &amp; Clinical Sources
            </h2>
            <p className="mt-2">
              We do not invent cutoffs, nutrition figures, or screening rules. Formulas and educational reference ranges cite published peer-reviewed literature and authoritative guidelines:
            </p>
            <ul className="mt-3 list-disc space-y-1.5 pl-5">
              <li><strong>World Health Organization (WHO) &amp; WHO Western Pacific Region (WPRO):</strong> Adult protein RDA baselines and Asia-Pacific BMI cutoffs (23.0 overweight, 25.0 obese Class I).</li>
              <li><strong>American Heart Association (AHA) / American College of Cardiology (ACC):</strong> Adult blood pressure categories (Whelton et al., 2017/updated guidelines).</li>
              <li><strong>American Diabetes Association (ADA) &amp; ACOG/POGS:</strong> Carbohydrate exchange conventions (15 g = 1 choice) and gestational diabetes risk/OGTT screening schedules.</li>
              <li><strong>National Kidney Foundation (NKF KDOQI):</strong> Clinical Practice Guideline for Nutrition in Chronic Kidney Disease (potassium &amp; phosphorus reference tiers).</li>
              <li><strong>PROT-AGE Study Group (Bauer et al., 2013), ESPEN (Deutz et al., 2014), &amp; ISSN:</strong> Protein intake ranges for active adults, age 50+ sarcopenia prevention, and midlife muscle retention.</li>
              <li><strong>STRAW+10 Collaborative Group (Harlow et al., 2012) &amp; International PCOS Guideline (Teede et al., 2023):</strong> Reproductive aging staging and evidence-based PCOS self-monitoring principles.</li>
              <li><strong>DOST-FNRI Philippine Food Composition Tables (PhilFCT) &amp; USDA FoodData Central:</strong> Reference carbohydrate, fiber, potassium, and phosphorus estimates for Filipino foods.</li>
            </ul>
          </section>

          <section className="rounded-md border border-[#E5E7EB] bg-[#FFFFFF] p-5 dark:border-[#27272A] dark:bg-[#18181B]">
            <h2 className="text-[18px] font-semibold text-[#111827] dark:text-[#FAFAFA]">
              2. Not Medical Advice Policy
            </h2>
            <p className="mt-2">{HEALTH_DISCLAIMER}</p>
            <p className="mt-2">
              All calculator outputs are framed as educational estimates and reference ranges—never as clinical diagnoses, prescriptions, or treatment directives. Individual targets (especially in chronic kidney disease, pregnancy, diabetes on insulin, or hypertension) must always be individualized by your licensed healthcare provider or Registered Nutritionist-Dietitian (RND).
            </p>
          </section>

          <section className="rounded-md border border-[#E5E7EB] bg-[#FFFFFF] p-5 dark:border-[#27272A] dark:bg-[#18181B]">
            <h2 className="text-[18px] font-semibold text-[#111827] dark:text-[#FAFAFA]">
              3. Client-Side Privacy Guarantee
            </h2>
            <p className="mt-2">
              All Health &amp; Wellness calculators run 100% inside your web browser. None of your body measurements, blood pressure readings, food plates, or PCOS cycle logs are sent to our servers or stored in cloud databases.
            </p>
          </section>
        </div>
      </div>
    );
  }

  // 2. SUPPORTING ARTICLE PAGE (/health/articles/:slug)
  if (mode === 'article' && slug) {
    const article: HealthArticleMeta | null = getHealthArticle(slug);
    if (!article) return null;
    const pairedTool = getHealthTool(article.calculatorSlug);

    return (
      <article className="mx-auto max-w-[860px] px-4 py-8 sm:px-6">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-[12px] text-[#6B7280] dark:text-[#A1A1AA]">
          <a href="/" onClick={(e) => { if (!e.metaKey && !e.ctrlKey && e.button === 0) { e.preventDefault(); onNavigateHome(); } }} className="hover:text-[#111827] dark:hover:text-[#FAFAFA]">Home</a>
          <ChevronRight className="h-3.5 w-3.5" />
          <a href="/health" onClick={(e) => { if (!e.metaKey && !e.ctrlKey && e.button === 0) { e.preventDefault(); onNavigateHealthHub(); } }} className="hover:text-[#111827] dark:hover:text-[#FAFAFA]">Health &amp; Wellness</a>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="font-medium text-[#111827] dark:text-[#FAFAFA]" aria-current="page">{article.title}</span>
        </nav>

        <header className="mt-4 border-b border-[#E5E7EB] pb-6 dark:border-[#27272A]">
          <p className="font-mono text-[11px] uppercase tracking-wider text-accent-ink dark:text-[#A1A1AA]">
            Health Guide · {article.readingTimeMinutes} min read · Updated {article.updatedAt}
          </p>
          <h1 className="mt-1.5 text-[26px] sm:text-[34px] font-semibold tracking-tight text-[#111827] dark:text-[#FAFAFA]">
            {article.title}
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-[#4B5563] dark:text-[#D4D4D8]">{article.excerpt}</p>

          {pairedTool && (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#E5E7EB] bg-[#FAF9F6] p-4 dark:border-[#27272A] dark:bg-[#18181B]">
              <div className="flex items-center gap-3">
                <HealthToolIcon slug={pairedTool.slug} size={40} priority />
                <div>
                  <p className="text-[12px] font-semibold text-[#111827] dark:text-[#FAFAFA]">
                    Interactive Companion Tool (Free)
                  </p>
                  <p className="text-[12.5px] text-[#6B7280] dark:text-[#A1A1AA]">{pairedTool.name}</p>
                </div>
              </div>
              <a
                href={`/health/${pairedTool.slug}`}
                onClick={(e) => {
                  if (!e.metaKey && !e.ctrlKey && e.button === 0) {
                    e.preventDefault();
                    onOpenHealthTool(pairedTool.slug);
                  }
                }}
                className="inline-flex h-9 items-center gap-1.5 rounded-md bg-accent-fill px-4 text-[12.5px] font-semibold text-white hover:bg-accent-fill-hover dark:bg-[#FAFAFA] dark:text-[#09090B]"
              >
                Open Calculator
                <ArrowRight className="h-3.5 w-3.5" />
              </a>
            </div>
          )}
        </header>

        <div className="mt-6">
          <ResearchSourceCard onOpenStandards={onOpenHealthStandards} />
        </div>

        <div className="mt-8 space-y-8">
          {article.sections.map((sec, idx) => (
            <section key={idx} className="space-y-3">
              <h2 className="text-[21px] font-semibold tracking-tight text-[#111827] dark:text-[#FAFAFA]">
                {sec.h2}
              </h2>
              {sec.paragraphs.map((p, pIdx) => (
                <p key={pIdx} className="text-[15px] leading-[1.8] text-[#374151] dark:text-[#D4D4D8]">
                  {p}
                </p>
              ))}
              {sec.subsections && (
                <div className="mt-3 space-y-4 pl-0 sm:pl-2">
                  {sec.subsections.map((sub, sIdx) => (
                    <div key={sIdx} className="rounded-md border border-[#E5E7EB] bg-[#FFFFFF] p-4 dark:border-[#27272A] dark:bg-[#18181B]">
                      <h3 className="text-[16px] font-semibold text-[#111827] dark:text-[#FAFAFA]">{sub.h3}</h3>
                      <p className="mt-1.5 text-[14px] leading-[1.7] text-[#4B5563] dark:text-[#D4D4D8]">{sub.body}</p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          ))}
        </div>

        <div className="mt-8 flex items-start gap-2.5 rounded-md border border-[#FDE68A] bg-[#FFFBEB] p-4 text-[13px] text-[#92400E] dark:border-[#78350F] dark:bg-[#451A03]/40 dark:text-[#FDE68A]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <p>{HEALTH_DISCLAIMER}</p>
        </div>

        {pairedTool && (
          <div className="mt-8 border-t border-[#E5E7EB] pt-6 dark:border-[#27272A]">
            <a
              href={`/health/${pairedTool.slug}`}
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey && e.button === 0) {
                  e.preventDefault();
                  onOpenHealthTool(pairedTool.slug);
                }
              }}
              className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#111827] underline dark:text-[#FAFAFA]"
            >
              Try the {pairedTool.name} →
            </a>
          </div>
        )}
      </article>
    );
  }

  // 3. INDIVIDUAL CALCULATOR PAGE (/health/:slug)
  if (mode === 'tool' && slug) {
    const tool: HealthToolMeta | null = getHealthTool(slug);
    if (!tool) return null;
    const pairedArticle = getHealthArticle(tool.articleSlug);
    const relatedTools = tool.relatedSlugs
      .map((s) => getHealthTool(s))
      .filter((t): t is HealthToolMeta => Boolean(t));

    return (
      <div className="mx-auto max-w-[1040px] px-4 py-8 sm:px-6">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-[12px] text-[#6B7280] dark:text-[#A1A1AA]">
          <a href="/" onClick={(e) => { if (!e.metaKey && !e.ctrlKey && e.button === 0) { e.preventDefault(); onNavigateHome(); } }} className="hover:text-[#111827] dark:hover:text-[#FAFAFA]">Home</a>
          <ChevronRight className="h-3.5 w-3.5" />
          <a href="/health" onClick={(e) => { if (!e.metaKey && !e.ctrlKey && e.button === 0) { e.preventDefault(); onNavigateHealthHub(); } }} className="hover:text-[#111827] dark:hover:text-[#FAFAFA]">Health &amp; Wellness</a>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="font-medium text-[#111827] dark:text-[#FAFAFA]" aria-current="page">{tool.name}</span>
        </nav>

        <header className="mt-4 flex flex-wrap items-start gap-4 border-b border-[#E5E7EB] pb-6 dark:border-[#27272A]">
          <HealthToolIcon slug={tool.slug} size={52} priority className="mt-0.5" />
          <div className="min-w-0 flex-1 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-[12px]">
              <span className="font-semibold text-[#15803D] dark:text-[#4ADE80]">Free</span>
              <span aria-hidden="true" className="text-[#9CA3AF]">·</span>
              <span className="text-[#6B7280] dark:text-[#A1A1AA]">{tool.shortTag}</span>
              <span aria-hidden="true" className="text-[#9CA3AF]">·</span>
              <span className="inline-flex items-center gap-1 text-[#6B7280] dark:text-[#A1A1AA]">
                <Lock className="h-3 w-3" /> Runs locally in browser
              </span>
            </div>
            <h1 className="mt-1.5 text-[24px] sm:text-[30px] font-semibold tracking-tight text-[#111827] dark:text-[#FAFAFA]">
              {tool.h1}
            </h1>
            <p className="mt-1.5 text-[14px] leading-relaxed text-[#4B5563] dark:text-[#D4D4D8]">
              {tool.description}
            </p>
          </div>
        </header>

        {/* Interactive Calculator Workspace */}
        <div className="mt-6 rounded-[6px] border border-[#E5E7EB] bg-[#FFFFFF] p-5 sm:p-7 dark:border-[#27272A] dark:bg-[#18181B]">
          <HealthCalculatorWorkspace slug={tool.slug} />
        </div>

        {/* Published Research Summary */}
        <div className="mt-8">
          <ResearchSourceCard onOpenStandards={onOpenHealthStandards} />
        </div>

        {/* About This Tool & Published References */}
        <section className="mt-8 space-y-4 border-t border-[#E5E7EB] pt-8 dark:border-[#27272A]">
          <h2 className="text-[20px] font-semibold tracking-tight text-[#111827] dark:text-[#FAFAFA]">
            About This Tool &amp; Methodology
          </h2>
          {tool.methodology.map((p, i) => (
            <p key={i} className="max-w-[78ch] text-[14.5px] leading-[1.75] text-[#374151] dark:text-[#D4D4D8]">
              {p}
            </p>
          ))}
          <div className="rounded-md border border-[#E5E7EB] bg-[#FFFFFF] p-4 dark:border-[#27272A] dark:bg-[#18181B]">
            <h3 className="text-[14px] font-semibold text-[#111827] dark:text-[#FAFAFA]">
              Published Research &amp; Clinical References Used
            </h3>
            <ul className="mt-2 space-y-1.5 text-[13px] text-[#4B5563] dark:text-[#D4D4D8]">
              {tool.references.map((r, i) => (
                <li key={i}>
                  <strong className="text-[#111827] dark:text-[#FAFAFA]">{r.name}:</strong> {r.note}
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Paired Guide Cross-Link */}
        {pairedArticle && (
          <section className="mt-8 rounded-md border border-[#E5E7EB] bg-[#FAF9F6] p-5 dark:border-[#27272A] dark:bg-[#18181B]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase text-[#6B7280] dark:text-[#A1A1AA]">
                  <BookOpen className="h-3.5 w-3.5" /> Companion Guide
                </p>
                <h2 className="mt-1 text-[17px] font-semibold text-[#111827] dark:text-[#FAFAFA]">
                  {pairedArticle.title}
                </h2>
                <p className="mt-1 text-[13px] text-[#6B7280] dark:text-[#A1A1AA]">{pairedArticle.excerpt}</p>
              </div>
              <a
                href={`/health/articles/${pairedArticle.slug}`}
                onClick={(e) => {
                  if (!e.metaKey && !e.ctrlKey && e.button === 0) {
                    e.preventDefault();
                    onOpenHealthArticle(pairedArticle.slug);
                  }
                }}
                className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md border border-[#E5E7EB] bg-[#FFFFFF] px-4 text-[13px] font-semibold text-[#111827] hover:border-line-hover dark:border-[#3F3F46] dark:bg-[#09090B] dark:text-[#FAFAFA]"
              >
                Read guide
                <ArrowRight className="h-3.5 w-3.5" />
              </a>
            </div>
          </section>
        )}

        {/* FAQs */}
        <section className="mt-8 space-y-3 border-t border-[#E5E7EB] pt-8 dark:border-[#27272A]">
          <h2 className="text-[19px] font-semibold text-[#111827] dark:text-[#FAFAFA]">
            Frequently Asked Questions
          </h2>
          {tool.faqs.map((f, i) => (
            <div key={i} className="rounded-md border border-[#E5E7EB] bg-[#FFFFFF] p-4 dark:border-[#27272A] dark:bg-[#18181B]">
              <h3 className="text-[14.5px] font-semibold text-[#111827] dark:text-[#FAFAFA]">{f.question}</h3>
              <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#4B5563] dark:text-[#A1A1AA]">{f.answer}</p>
            </div>
          ))}
        </section>

        {/* Related Health Tools */}
        <section className="mt-10 border-t border-[#E5E7EB] pt-8 dark:border-[#27272A]">
          <h2 className="text-[18px] font-semibold text-[#111827] dark:text-[#FAFAFA]">
            Related Health &amp; Wellness Tools
          </h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {relatedTools.map((rt) => (
              <a
                key={rt.slug}
                href={`/health/${rt.slug}`}
                onClick={(e) => {
                  if (!e.metaKey && !e.ctrlKey && e.button === 0) {
                    e.preventDefault();
                    onOpenHealthTool(rt.slug);
                  }
                }}
                className="shelf-card flex flex-col rounded-[6px] border border-[#E5E7EB] bg-[#FFFFFF] p-4 hover:border-line-hover dark:border-[#27272A] dark:bg-[#18181B]"
              >
                <div className="flex items-center justify-between gap-2">
                  <HealthToolIcon slug={rt.slug} size={36} className="shelf-icon" />
                  <span className="font-mono text-[11px] font-semibold text-[#15803D] dark:text-[#4ADE80]">Free</span>
                </div>
                <p className="mt-2.5 text-[14.5px] font-semibold text-[#111827] dark:text-[#FAFAFA]">{rt.name}</p>
                <p className="mt-1 line-clamp-2 text-[12.5px] text-[#6B7280] dark:text-[#A1A1AA]">{rt.description}</p>
              </a>
            ))}
          </div>
        </section>
      </div>
    );
  }

  // 4. CATEGORY LANDING PAGE (/health)
  return (
    <div className="mx-auto max-w-[1200px] px-4 py-10 sm:px-6">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-[12px] text-[#6B7280] dark:text-[#A1A1AA]">
        <a href="/" onClick={(e) => { if (!e.metaKey && !e.ctrlKey && e.button === 0) { e.preventDefault(); onNavigateHome(); } }} className="hover:text-[#111827] dark:hover:text-[#FAFAFA]">Home</a>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="font-medium text-[#111827] dark:text-[#FAFAFA]" aria-current="page">Health &amp; Wellness</span>
      </nav>

      <header className="mt-4 flex flex-wrap items-end justify-between gap-4 border-b border-[#E5E7EB] pb-6 dark:border-[#27272A]">
        <div className="flex items-start gap-4 max-w-3xl">
          <img
            src={HEALTH_CATEGORY_ICON_SRC}
            alt=""
            aria-hidden="true"
            width={56}
            height={56}
            loading="eager"
            decoding="async"
            className="hidden sm:block mt-1 shrink-0 select-none object-contain"
            style={{ width: 56, height: 56 }}
          />
          <div>
            <div className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-accent-ink dark:text-[#A1A1AA]">
              <HeartPulse className="h-4 w-4 sm:hidden" />
              <span>{HEALTH_TOOLS.length} Free Browser Tools · Published Research Reference</span>
            </div>
            <h1 className="mt-1.5 text-[26px] sm:text-[34px] font-semibold tracking-[-0.02em] text-[#111827] dark:text-[#FAFAFA]">
              {HEALTH_HUB_SEO.h1}
            </h1>
            <p className="mt-2 text-[14.5px] leading-relaxed text-[#6B7280] dark:text-[#A1A1AA]">
              {HEALTH_HUB_SEO.intro}
            </p>
          </div>
        </div>
        <a
          href="/health/standards"
          onClick={(e) => {
            if (!e.metaKey && !e.ctrlKey && e.button === 0) {
              e.preventDefault();
              onOpenHealthStandards();
            }
          }}
          className="text-[13px] font-medium text-[#111827] underline dark:text-[#FAFAFA]"
        >
          Our health content standards →
        </a>
      </header>

      {/* 8 Calculators Card Grid — mirrors main Tools directory card layout */}
      <section className="mt-8" aria-label="Health and wellness calculators">
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4 sm:gap-4">
          {HEALTH_TOOLS.map((t) => (
            <a
              key={t.slug}
              href={`/health/${t.slug}`}
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey && e.button === 0) {
                  e.preventDefault();
                  onOpenHealthTool(t.slug);
                }
              }}
              className="shelf-card flex h-full flex-col items-start rounded-[6px] border border-[#E5E7EB] bg-[#FFFFFF] p-4 sm:p-5 text-left hover:border-line-hover dark:border-[#27272A] dark:bg-[#18181B] dark:hover:border-[#3F3F46]"
            >
              <HealthToolIcon slug={t.slug} size={44} className="shelf-icon" />
              <h2 className="mt-3 text-[15px] font-semibold leading-snug text-[#111827] dark:text-[#FAFAFA]">
                {t.name}
              </h2>
              <p className="mt-1.5 flex-1 text-[12.5px] leading-[1.5] text-[#6B7280] dark:text-[#A1A1AA]">
                {t.description}
              </p>
              <div className="mt-3.5 flex w-full items-center justify-between gap-2 text-[12px]">
                <span className="truncate font-medium text-[#6B7280] dark:text-[#A1A1AA]">
                  {t.shortTag}
                </span>
                <span className="shrink-0 font-mono font-semibold text-[#15803D] tabular-nums dark:text-[#4ADE80]">
                  Free
                </span>
              </div>
            </a>
          ))}
        </div>
      </section>

      {/* Supporting Guides Grid */}
      <section className="mt-12 border-t border-[#E5E7EB] pt-10 dark:border-[#27272A]" aria-label="Supporting health guides">
        <h2 className="text-[20px] font-semibold tracking-tight text-[#111827] dark:text-[#FAFAFA]">
          Evidence-Based Philippine Health Guides
        </h2>
        <p className="mt-1 text-[13.5px] text-[#6B7280] dark:text-[#A1A1AA]">
          Plain-language reference guides compiled from published studies and paired with each calculator above.
        </p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {HEALTH_ARTICLES.map((a) => (
            <a
              key={a.slug}
              href={`/health/articles/${a.slug}`}
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey && e.button === 0) {
                  e.preventDefault();
                  onOpenHealthArticle(a.slug);
                }
              }}
              className="shelf-card flex h-full flex-col rounded-[6px] border border-[#E5E7EB] bg-[#FFFFFF] p-4 hover:border-line-hover dark:border-[#27272A] dark:bg-[#18181B]"
            >
              <span className="font-mono text-[11px] text-[#6B7280] dark:text-[#A1A1AA]">
                Guide · {a.readingTimeMinutes} min read
              </span>
              <h3 className="mt-1.5 text-[14.5px] font-semibold leading-snug text-[#111827] dark:text-[#FAFAFA]">
                {a.title}
              </h3>
              <p className="mt-1.5 flex-1 line-clamp-3 text-[12.5px] text-[#6B7280] dark:text-[#A1A1AA]">
                {a.excerpt}
              </p>
            </a>
          ))}
        </div>
      </section>

      {/* Store Hook: Digital Editions Coming Soon */}
      <section className="mt-12 border-t border-[#E5E7EB] pt-10 dark:border-[#27272A]">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-[6px] border border-[#E5E7EB] bg-[#FFFFFF] p-6 dark:border-[#27272A] dark:bg-[#18181B]">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-accent-ink dark:text-[#A1A1AA]">
              <ShoppingBag className="h-3.5 w-3.5" /> Digital Store
            </span>
            <h2 className="mt-1 text-[18px] font-semibold text-[#111827] dark:text-[#FAFAFA]">
              Digital editions coming soon
            </h2>
            <p className="mt-1 text-[13.5px] text-[#6B7280] dark:text-[#A1A1AA]">
              Printable Filipino renal-diet meal planners, PCOS kitchen workbooks, and midlife nutrition trackers are being prepared for the Digital Store (one-time PHP unlock, no subscriptions).
            </p>
          </div>
          <a
            href="/store"
            onClick={(e) => {
              if (!e.metaKey && !e.ctrlKey && e.button === 0) {
                e.preventDefault();
                onNavigateStore();
              }
            }}
            className="inline-flex h-10 shrink-0 items-center gap-2 rounded-md border border-[#E5E7EB] bg-[#FAF9F6] px-4 text-[13px] font-semibold text-[#111827] hover:border-line-hover dark:border-[#3F3F46] dark:bg-[#09090B] dark:text-[#FAFAFA]"
          >
            Browse Digital Store
            <ArrowRight className="h-4 w-4" />
          </a>
        </div>
      </section>
    </div>
  );
}
