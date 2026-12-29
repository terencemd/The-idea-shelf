// Deterministic NLP, similarity, stylometry, and open-source academic/web lookup tools
// Zero fabricated scores: every overlap metric and source citation is computed from retrieved text.

export interface SimilarityMetrics {
  wordsA: number;
  wordsB: number;
  sharedUniqueWords: number;
  jaccardPct: number;
  containmentPct: number;
  phraseOverlapPct: number;
  matchedPhrases: string[];
}

export interface SourceMatch {
  id: string;
  sourceType: 'web' | 'crossref' | 'arxiv' | 'wikipedia' | 'reference_text';
  title: string;
  url: string;
  authors?: string;
  year?: number | string;
  doi?: string;
  excerpt: string;
  similarityPct: number;
  jaccardPct: number;
  matchedPhrases: string[];
}

export interface StylometricSignal {
  metric: string;
  value: string;
  interpretation: 'human-typical' | 'mixed' | 'ai-leaning';
  detail: string;
  weightPoints: number;
}

export interface FlaggedSentence {
  index: number;
  text: string;
  signalLevel: 'low' | 'moderate' | 'elevated';
  reasons: string[];
}

export interface StylometryReport {
  wordCount: number;
  sentenceCount: number;
  paragraphCount: number;
  avgSentenceLength: number;
  sentenceLengthStdDev: number;
  burstiness: number;
  mattr: number;
  trigramRepetitionPct: number;
  aiClicheDensityPer100: number;
  aiClicheMatches: Array<{ phrase: string; count: number }>;
  stylometricIndex: number | null;
  likelihoodBand: 'insufficient_text' | 'low' | 'moderate' | 'elevated';
  signalBreakdown: StylometricSignal[];
  flaggedSentences: FlaggedSentence[];
  caveats: string[];
}

const STOPWORDS = new Set([
  'the', 'be', 'to', 'of', 'and', 'a', 'in', 'that', 'have', 'i', 'it', 'for', 'not', 'on', 'with',
  'he', 'as', 'you', 'do', 'at', 'this', 'but', 'his', 'by', 'from', 'they', 'we', 'say', 'her',
  'she', 'or', 'an', 'will', 'my', 'one', 'all', 'would', 'there', 'their', 'what', 'so', 'up',
  'out', 'if', 'about', 'who', 'get', 'which', 'go', 'me', 'when', 'make', 'can', 'like', 'time',
  'no', 'just', 'him', 'know', 'take', 'into', 'year', 'your', 'good', 'some', 'could', 'them',
  'see', 'other', 'than', 'then', 'now', 'look', 'only', 'come', 'its', 'over', 'think', 'also',
  'back', 'after', 'use', 'two', 'how', 'our', 'work', 'first', 'well', 'way', 'even', 'new',
  'want', 'because', 'any', 'these', 'give', 'day', 'most', 'us', 'is', 'are', 'was', 'were',
  'been', 'being', 'has', 'had', 'does', 'did', 'such', 'through', 'between', 'may', 'might',
  'must', 'shall', 'should', 'very', 'more', 'much', 'many', 'ang', 'ng', 'mga', 'sa', 'na',
  'at', 'ay', 'ito', 'iyon', 'para', 'kung', 'pero', 'dahil', 'hindi', 'oo',
]);

// Curated high-frequency LLM stock phrases and boilerplate transitions
const AI_CLICHE_PHRASES: string[] = [
  'delve into',
  'delves into',
  'delving into',
  'in today\'s fast-paced',
  'in today\'s rapidly evolving',
  'in an era of',
  'it is important to note',
  'it is worth noting',
  'it\'s worth noting',
  'serves as a testament',
  'a testament to',
  'tapestry of',
  'rich tapestry',
  'navigating the complexities',
  'navigate the complexities',
  'underscores the importance',
  'plays a pivotal role',
  'plays a crucial role',
  'pivotal role in',
  'comprehensive overview',
  'fostering a sense of',
  'in the realm of',
  'sheds light on',
  'shed light on',
  'a multifaceted approach',
  'multifaceted nature',
  'ever-evolving landscape',
  'rapidly evolving landscape',
  'landscape of',
  'harness the power of',
  'unlock the potential',
  'pave the way for',
  'embark on a journey',
  'game-changer',
  'paradigm shift',
  'holistic approach',
  'seamless integration',
  'cutting-edge',
  'robust framework',
  'leveraging',
  'furthermore,',
  'moreover,',
  'additionally,',
  'consequently,',
  'in conclusion,',
  'ultimately,',
  'notably,',
  'overall,',
  'to summarize,',
  'in summary,',
];

const FORMULAIC_OPENERS = [
  /^(furthermore|moreover|additionally|consequently|nevertheless|nonetheless|ultimately|notably|overall|importantly|significantly),/i,
  /^in (conclusion|summary|essence|addition|particular|contrast|general),/i,
  /^it is (important|worth|essential|crucial|evident|clear) to (note|mention|highlight|recognize|acknowledge)/i,
  /^this (highlights|underscores|demonstrates|illustrates|emphasizes|reflects) (the|how)/i,
  /^by (leveraging|embracing|adopting|implementing|fostering|utilizing)/i,
];

export function tokenizeWords(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[^a-z0-9'\s-]+/g, ' ')
    .split(/\s+/)
    .map((w) => w.replace(/^['-]+|['-]+$/g, ''))
    .filter((w) => w.length > 0);
}

export function splitSentences(text: string): string[] {
  const normalized = text.replace(/\r\n/g, '\n').trim();
  if (!normalized) return [];

  // Split on sentence punctuation or blank lines while avoiding common abbreviations
  const protectedText = normalized.replace(
    /\b(Dr|Mr|Mrs|Ms|Prof|Jr|Sr|vs|etc|e\.g|i\.e|al|Fig|No|Vol)\./gi,
    '$1<DOT>',
  );
  return protectedText
    .split(/(?<=[.!?])\s+|\n{2,}/)
    .map((s) => s.replace(/<DOT>/g, '.').replace(/\s+/g, ' ').trim())
    .filter((s) => s.length > 0);
}

export function extractShingles(words: string[], n = 4): string[] {
  if (words.length < n) return [];
  const shingles: string[] = [];
  for (let i = 0; i <= words.length - n; i += 1) {
    shingles.push(words.slice(i, i + n).join(' '));
  }
  return shingles;
}

export function computeTextSimilarity(textA: string, textB: string, shingleSize = 4): SimilarityMetrics {
  const wordsA = tokenizeWords(textA);
  const wordsB = tokenizeWords(textB);
  if (wordsA.length === 0 || wordsB.length === 0) {
    return {
      wordsA: wordsA.length,
      wordsB: wordsB.length,
      sharedUniqueWords: 0,
      jaccardPct: 0,
      containmentPct: 0,
      phraseOverlapPct: 0,
      matchedPhrases: [],
    };
  }

  const contentA = new Set(wordsA.filter((w) => w.length > 2 && !STOPWORDS.has(w)));
  const contentB = new Set(wordsB.filter((w) => w.length > 2 && !STOPWORDS.has(w)));
  const setA = contentA.size > 0 ? contentA : new Set(wordsA);
  const setB = contentB.size > 0 ? contentB : new Set(wordsB);

  let sharedUniqueWords = 0;
  for (const w of setA) {
    if (setB.has(w)) sharedUniqueWords += 1;
  }
  const unionSize = new Set([...setA, ...setB]).size;
  const jaccardPct = unionSize > 0 ? (sharedUniqueWords / unionSize) * 100 : 0;
  const containmentPct = setA.size > 0 ? (sharedUniqueWords / setA.size) * 100 : 0;

  const shinglesA = extractShingles(wordsA, shingleSize);
  const shinglesBSet = new Set(extractShingles(wordsB, shingleSize));

  const matchedWordIndices = new Set<number>();
  const matchedPhrasesSet = new Set<string>();
  for (let i = 0; i < shinglesA.length; i += 1) {
    const sh = shinglesA[i];
    if (shinglesBSet.has(sh)) {
      matchedPhrasesSet.add(sh);
      for (let k = i; k < i + shingleSize; k += 1) {
        matchedWordIndices.add(k);
      }
    }
  }

  const phraseOverlapPct = wordsA.length > 0 ? (matchedWordIndices.size / wordsA.length) * 100 : 0;

  return {
    wordsA: wordsA.length,
    wordsB: wordsB.length,
    sharedUniqueWords,
    jaccardPct: Number(jaccardPct.toFixed(1)),
    containmentPct: Number(containmentPct.toFixed(1)),
    phraseOverlapPct: Number(phraseOverlapPct.toFixed(1)),
    matchedPhrases: Array.from(matchedPhrasesSet).slice(0, 20),
  };
}

export function computeAggregateMatchedCoverage(sourceText: string, matches: SourceMatch[]): number {
  const words = tokenizeWords(sourceText);
  if (words.length < 4 || matches.length === 0) return 0;

  const allMatchedShingles = new Set<string>();
  for (const m of matches) {
    for (const p of m.matchedPhrases) {
      allMatchedShingles.add(p.toLowerCase());
    }
  }
  if (allMatchedShingles.size === 0) return 0;

  const covered = new Set<number>();
  for (let i = 0; i <= words.length - 4; i += 1) {
    const sh = words.slice(i, i + 4).join(' ');
    if (allMatchedShingles.has(sh)) {
      for (let k = i; k < i + 4; k += 1) covered.add(k);
    }
  }
  return Number(((covered.size / words.length) * 100).toFixed(1));
}

export function extractCheckableQueries(text: string, maxQueries = 4): string[] {
  const sentences = splitSentences(text);
  const scored = sentences
    .map((sentence) => {
      const words = tokenizeWords(sentence);
      if (words.length < 7) return null;
      const contentWords = words.filter((w) => w.length >= 4 && !STOPWORDS.has(w));
      const uniqueContent = new Set(contentWords).size;
      const properNouns = (sentence.match(/\b[A-Z][a-z]{2,}\b/g) || []).length;
      const hasNumberOrYear = /\b(19|20)\d{2}\b|\d+%/.test(sentence) ? 1.5 : 0;
      const lengthBonus = words.length >= 10 && words.length <= 32 ? 2 : 0.5;
      const score = uniqueContent * 1.2 + properNouns * 0.8 + hasNumberOrYear + lengthBonus;
      // Keep query concise for search APIs (first ~14 content-rich words)
      const trimmedQuery = sentence
        .replace(/[^\w\s'-]+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .split(' ')
        .slice(0, 14)
        .join(' ');
      return { query: trimmedQuery, score };
    })
    .filter((item): item is { query: string; score: number } => Boolean(item && item.query.length >= 25));

  scored.sort((a, b) => b.score - a.score);

  const selected: string[] = [];
  for (const item of scored) {
    if (selected.length >= maxQueries) break;
    const dup = selected.some((existing) => computeTextSimilarity(existing, item.query, 3).jaccardPct > 55);
    if (!dup) selected.push(item.query);
  }

  // Fallback for very short text without multiple long sentences
  if (selected.length === 0) {
    const fallback = text
      .replace(/[^\w\s'-]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .split(' ')
      .slice(0, 14)
      .join(' ');
    if (fallback.length >= 18) selected.push(fallback);
  }

  return selected;
}

function stripXmlTags(input: string): string {
  return input
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

export async function searchAcademicCrossref(queries: string[], sourceText: string): Promise<SourceMatch[]> {
  if (queries.length === 0) return [];
  const seenDois = new Set<string>();
  const matches: SourceMatch[] = [];

  await Promise.all(
    queries.slice(0, 3).map(async (q) => {
      try {
        const url = `https://api.crossref.org/works?query.bibliographic=${encodeURIComponent(q)}&rows=3`;
        const res = await fetch(url, {
          headers: { 'User-Agent': 'TheIdeaShelf/1.0 (IntegrityCheckerAgent)' },
          signal: AbortSignal.timeout(6500),
        });
        if (!res.ok) return;
        const data = (await res.json()) as {
          message?: {
            items?: Array<{
              DOI?: string;
              URL?: string;
              title?: string[];
              abstract?: string;
              author?: Array<{ given?: string; family?: string }>;
              issued?: { 'date-parts'?: number[][] };
            }>;
          };
        };

        for (const item of data.message?.items || []) {
          const doi = item.DOI || '';
          if (doi && seenDois.has(doi)) continue;
          const title = item.title?.[0]?.trim() || 'Untitled Crossref Record';
          const abstractText = item.abstract ? stripXmlTags(item.abstract) : '';
          const candidateCorpus = `${title} ${abstractText}`.trim();
          const sim = computeTextSimilarity(sourceText, candidateCorpus, 4);

          // Keep only genuinely relevant academic matches (avoid noisy single boilerplate 4-gram hits)
          const relevant =
            sim.matchedPhrases.length >= 2 ||
            (sim.matchedPhrases.length >= 1 && sim.jaccardPct >= 10) ||
            (abstractText.length > 60 && sim.jaccardPct >= 16);
          if (!relevant) continue;

          if (doi) seenDois.add(doi);
          const authors = (item.author || [])
            .slice(0, 3)
            .map((a) => [a.given, a.family].filter(Boolean).join(' '))
            .filter(Boolean)
            .join(', ');
          const year = item.issued?.['date-parts']?.[0]?.[0];

          matches.push({
            id: `crossref:${doi || title.slice(0, 32)}`,
            sourceType: 'crossref',
            title,
            url: item.URL || (doi ? `https://doi.org/${doi}` : 'https://search.crossref.org'),
            authors: authors || undefined,
            year,
            doi: doi || undefined,
            excerpt: (abstractText || title).slice(0, 280),
            similarityPct: Number(Math.max(sim.phraseOverlapPct, sim.jaccardPct).toFixed(1)),
            jaccardPct: sim.jaccardPct,
            matchedPhrases: sim.matchedPhrases,
          });
        }
      } catch {
        // Network timeout or provider hiccup; skip gracefully
      }
    }),
  );

  return matches.sort((a, b) => b.matchedPhrases.length - a.matchedPhrases.length || b.similarityPct - a.similarityPct).slice(0, 6);
}

export async function searchAcademicArxiv(queries: string[], sourceText: string): Promise<SourceMatch[]> {
  if (queries.length === 0) return [];
  const seenIds = new Set<string>();
  const matches: SourceMatch[] = [];

  await Promise.all(
    queries.slice(0, 2).map(async (q) => {
      try {
        const keywords = tokenizeWords(q)
          .filter((w) => w.length > 3 && !STOPWORDS.has(w))
          .slice(0, 5)
          .map((w) => `all:${encodeURIComponent(w)}`)
          .join('+AND+');
        if (!keywords) return;
        const url = `https://export.arxiv.org/api/query?search_query=${keywords}&max_results=3`;
        const res = await fetch(url, {
          headers: { 'User-Agent': 'TheIdeaShelf/1.0 (IntegrityCheckerAgent)' },
          signal: AbortSignal.timeout(5500),
        });
        if (!res.ok) return;
        const xml = await res.text();
        const entryBlocks = xml.match(/<entry>[\s\S]*?<\/entry>/g) || [];

        for (const block of entryBlocks) {
          const idMatch = block.match(/<id>([\s\S]*?)<\/id>/);
          const titleMatch = block.match(/<title>([\s\S]*?)<\/title>/);
          const summaryMatch = block.match(/<summary>([\s\S]*?)<\/summary>/);
          const publishedMatch = block.match(/<published>(\d{4})/);
          const authorMatches = Array.from(block.matchAll(/<name>([\s\S]*?)<\/name>/g)).map((m) => stripXmlTags(m[1]));

          const entryUrl = idMatch ? stripXmlTags(idMatch[1]) : '';
          if (!entryUrl || seenIds.has(entryUrl)) continue;
          const title = titleMatch ? stripXmlTags(titleMatch[1]) : 'arXiv Preprint';
          const summary = summaryMatch ? stripXmlTags(summaryMatch[1]) : '';
          const sim = computeTextSimilarity(sourceText, `${title} ${summary}`, 4);

          const relevant =
            sim.matchedPhrases.length >= 2 ||
            (sim.matchedPhrases.length >= 1 && sim.jaccardPct >= 10) ||
            (summary.length > 80 && sim.jaccardPct >= 16);
          if (!relevant) continue;

          seenIds.add(entryUrl);
          matches.push({
            id: `arxiv:${entryUrl}`,
            sourceType: 'arxiv',
            title,
            url: entryUrl,
            authors: authorMatches.slice(0, 3).join(', ') || undefined,
            year: publishedMatch ? Number(publishedMatch[1]) : undefined,
            excerpt: summary.slice(0, 280),
            similarityPct: Number(Math.max(sim.phraseOverlapPct, sim.jaccardPct).toFixed(1)),
            jaccardPct: sim.jaccardPct,
            matchedPhrases: sim.matchedPhrases,
          });
        }
      } catch {
        // Skip on timeout
      }
    }),
  );

  return matches.sort((a, b) => b.matchedPhrases.length - a.matchedPhrases.length || b.similarityPct - a.similarityPct).slice(0, 4);
}

export async function searchWikipediaSources(queries: string[], sourceText: string): Promise<SourceMatch[]> {
  if (queries.length === 0) return [];
  const candidateTitles = new Set<string>();

  await Promise.all(
    queries.slice(0, 3).map(async (q) => {
      try {
        const searchUrl =
          `https://en.wikipedia.org/w/api.php?action=query&list=search&srlimit=3&format=json&origin=*&srsearch=${encodeURIComponent(q)}`;
        const res = await fetch(searchUrl, {
          headers: { 'User-Agent': 'TheIdeaShelf/1.0 (IntegrityCheckerAgent)' },
          signal: AbortSignal.timeout(5500),
        });
        if (!res.ok) return;
        const data = (await res.json()) as {
          query?: { search?: Array<{ title?: string }> };
        };
        for (const hit of data.query?.search || []) {
          if (hit.title) candidateTitles.add(hit.title);
        }
      } catch {
        // Ignore timeout
      }
    }),
  );

  const titlesList = Array.from(candidateTitles).slice(0, 6);
  if (titlesList.length === 0) return [];

  const matches: SourceMatch[] = [];
  try {
    const extractUrl =
      `https://en.wikipedia.org/w/api.php?action=query&prop=extracts|info&inprop=url&explaintext=1&exchars=4000&format=json&origin=*&titles=${encodeURIComponent(titlesList.join('|'))}`;
    const res = await fetch(extractUrl, {
      headers: { 'User-Agent': 'TheIdeaShelf/1.0 (IntegrityCheckerAgent)' },
      signal: AbortSignal.timeout(6500),
    });
    if (!res.ok) return [];
    const data = (await res.json()) as {
      query?: {
        pages?: Record<
          string,
          { pageid?: number; title?: string; fullurl?: string; extract?: string }
        >;
      };
    };

    for (const page of Object.values(data.query?.pages || {})) {
      if (!page.title || !page.extract) continue;
      const sim = computeTextSimilarity(sourceText, page.extract, 4);
      const relevant = sim.matchedPhrases.length >= 1 || sim.jaccardPct >= 15;
      if (!relevant) continue;

      matches.push({
        id: `wikipedia:${page.pageid || page.title}`,
        sourceType: 'wikipedia',
        title: `Wikipedia: ${page.title}`,
        url: page.fullurl || `https://en.wikipedia.org/wiki/${encodeURIComponent(page.title.replace(/ /g, '_'))}`,
        excerpt: page.extract.slice(0, 280),
        similarityPct: Number(Math.max(sim.phraseOverlapPct, sim.jaccardPct).toFixed(1)),
        jaccardPct: sim.jaccardPct,
        matchedPhrases: sim.matchedPhrases,
      });
    }
  } catch {
    // Ignore timeout
  }

  return matches.sort((a, b) => b.matchedPhrases.length - a.matchedPhrases.length || b.similarityPct - a.similarityPct).slice(0, 5);
}

export function isSerperConfigured(): boolean {
  const key = (process.env.SERPER_API_KEY || '').trim();
  return Boolean(key && key !== 'MY_SERPER_API_KEY');
}

export function isSafePublicHttpUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '::1' ||
      host === '[::1]' ||
      host.endsWith('.local') ||
      host.endsWith('.internal') ||
      /^127\./.test(host) ||
      /^10\./.test(host) ||
      /^192\.168\./.test(host) ||
      /^169\.254\./.test(host) ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host) ||
      /^0\./.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

async function fetchPublicPagePlainText(url: string): Promise<string | null> {
  if (!isSafePublicHttpUrl(url)) return null;
  if (/\.(pdf|docx?|xlsx?|pptx?|zip|png|jpe?g|webp|mp4)(\?|$)/i.test(url)) return null;
  try {
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'TheIdeaShelf/1.0 (IntegrityCheckerAgent)',
        Accept: 'text/html,text/plain;q=0.9',
      },
      redirect: 'follow',
      signal: AbortSignal.timeout(3500),
    });
    if (!res.ok) return null;
    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    if (!contentType.includes('text/html') && !contentType.includes('text/plain')) return null;

    const raw = (await res.text()).slice(0, 60_000);
    const stripped = raw
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
      .replace(/<[^>]+>/g, ' ');
    return stripXmlTags(stripped).slice(0, 15_000);
  } catch {
    return null;
  }
}

export async function searchWebSerper(queries: string[], sourceText: string): Promise<SourceMatch[]> {
  if (!isSerperConfigured() || queries.length === 0) return [];
  const apiKey = (process.env.SERPER_API_KEY || '').trim();

  interface SerperOrganicItem {
    title?: string;
    link?: string;
    snippet?: string;
    date?: string;
  }

  const candidates = new Map<string, { title: string; link: string; snippet: string; date?: string }>();

  await Promise.all(
    queries.slice(0, 3).map(async (q) => {
      try {
        const res = await fetch('https://google.serper.dev/search', {
          method: 'POST',
          headers: {
            'X-API-KEY': apiKey,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ q, num: 5 }),
          signal: AbortSignal.timeout(6000),
        });
        if (!res.ok) return;
        const data = (await res.json()) as { organic?: SerperOrganicItem[] };
        for (const item of data.organic || []) {
          if (!item.link || !isSafePublicHttpUrl(item.link)) continue;
          if (!candidates.has(item.link)) {
            candidates.set(item.link, {
              title: (item.title || item.link).trim(),
              link: item.link,
              snippet: (item.snippet || '').trim(),
              date: item.date,
            });
          }
        }
      } catch {
        // Network timeout or quota error; fail gracefully
      }
    }),
  );

  // Pre-rank candidates by snippet overlap, then fetch full plain text for top 3 promising pages
  const ranked = Array.from(candidates.values())
    .map((c) => {
      const snippetSim = computeTextSimilarity(sourceText, `${c.title} ${c.snippet}`, 4);
      return { ...c, snippetSim };
    })
    .sort(
      (a, b) =>
        b.snippetSim.matchedPhrases.length - a.snippetSim.matchedPhrases.length ||
        b.snippetSim.jaccardPct - a.snippetSim.jaccardPct,
    )
    .slice(0, 6);

  const matches: SourceMatch[] = [];
  await Promise.all(
    ranked.map(async (item, idx) => {
      let corpus = `${item.title} ${item.snippet}`.trim();
      let excerpt = item.snippet || item.title;

      // Fetch full page text only for top 3 web candidates to keep latency low
      if (idx < 3) {
        const pageText = await fetchPublicPagePlainText(item.link);
        if (pageText && pageText.length > 150) {
          corpus = `${item.title} ${item.snippet} ${pageText}`;
        }
      }

      const sim = computeTextSimilarity(sourceText, corpus, 4);
      const relevant =
        sim.matchedPhrases.length >= 2 ||
        (sim.matchedPhrases.length >= 1 && sim.jaccardPct >= 10) ||
        sim.jaccardPct >= 18;
      if (!relevant) return;

      matches.push({
        id: `web:${item.link}`,
        sourceType: 'web',
        title: item.title,
        url: item.link,
        year: item.date,
        excerpt: excerpt.slice(0, 280),
        similarityPct: Number(Math.max(sim.phraseOverlapPct, sim.jaccardPct).toFixed(1)),
        jaccardPct: sim.jaccardPct,
        matchedPhrases: sim.matchedPhrases,
      });
    }),
  );

  return matches
    .sort((a, b) => b.matchedPhrases.length - a.matchedPhrases.length || b.similarityPct - a.similarityPct)
    .slice(0, 6);
}

export function compareReferenceDocument(
  sourceText: string,
  referenceText: string,
  label = 'User-Supplied Comparison Document',
): { metrics: SimilarityMetrics; match: SourceMatch | null } {
  const metrics = computeTextSimilarity(sourceText, referenceText, 4);
  if (metrics.wordsB === 0) return { metrics, match: null };

  const match: SourceMatch = {
    id: 'reference:user-doc',
    sourceType: 'reference_text',
    title: label,
    url: '',
    excerpt: referenceText.trim().slice(0, 280),
    similarityPct: Number(Math.max(metrics.phraseOverlapPct, metrics.containmentPct).toFixed(1)),
    jaccardPct: metrics.jaccardPct,
    matchedPhrases: metrics.matchedPhrases,
  };
  return { metrics, match };
}

function computeMattr(words: string[], windowSize = 50): number {
  if (words.length === 0) return 0;
  if (words.length <= windowSize) {
    return new Set(words).size / words.length;
  }
  let sum = 0;
  const windows = words.length - windowSize + 1;
  for (let i = 0; i < windows; i += 1) {
    const slice = words.slice(i, i + windowSize);
    sum += new Set(slice).size / windowSize;
  }
  return sum / windows;
}

export function analyzeStylometry(text: string): StylometryReport {
  const words = tokenizeWords(text);
  const sentences = splitSentences(text);
  const paragraphs = text
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  const wordCount = words.length;
  const sentenceCount = sentences.length;
  const paragraphCount = paragraphs.length;

  const sentenceLengths = sentences.map((s) => tokenizeWords(s).length).filter((n) => n > 0);
  const avgSentenceLength =
    sentenceLengths.length > 0
      ? sentenceLengths.reduce((acc, n) => acc + n, 0) / sentenceLengths.length
      : 0;

  const variance =
    sentenceLengths.length > 1
      ? sentenceLengths.reduce((acc, n) => acc + (n - avgSentenceLength) ** 2, 0) / sentenceLengths.length
      : 0;
  const sentenceLengthStdDev = Math.sqrt(variance);
  const burstiness = avgSentenceLength > 0 ? sentenceLengthStdDev / avgSentenceLength : 0;
  const mattr = computeMattr(words, 50);

  // 3-gram repetition rate
  const trigrams = extractShingles(words, 3);
  const trigramCounts = new Map<string, number>();
  for (const tri of trigrams) {
    trigramCounts.set(tri, (trigramCounts.get(tri) || 0) + 1);
  }
  let repeatedTrigrams = 0;
  for (const count of trigramCounts.values()) {
    if (count > 1) repeatedTrigrams += count - 1;
  }
  const trigramRepetitionPct = trigrams.length > 0 ? (repeatedTrigrams / trigrams.length) * 100 : 0;

  // Stock AI cliché & formulaic transition detection
  const lowerNormalized = text.toLowerCase().replace(/[\u2018\u2019]/g, "'");
  const aiClicheMatches: Array<{ phrase: string; count: number }> = [];
  let totalClicheHits = 0;
  for (const phrase of AI_CLICHE_PHRASES) {
    const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`\\b${escaped}`, 'gi');
    const found = lowerNormalized.match(regex);
    if (found && found.length > 0) {
      aiClicheMatches.push({ phrase, count: found.length });
      totalClicheHits += found.length;
    }
  }
  aiClicheMatches.sort((a, b) => b.count - a.count);
  const aiClicheDensityPer100 = wordCount > 0 ? (totalClicheHits / wordCount) * 100 : 0;

  // Formulaic sentence opener density
  let formulaicOpenerCount = 0;
  const flaggedSentences: FlaggedSentence[] = [];
  sentences.forEach((sentence, index) => {
    const sLower = sentence.toLowerCase().replace(/[\u2018\u2019]/g, "'");
    const sWords = tokenizeWords(sentence);
    const reasons: string[] = [];
    let pts = 0;

    if (FORMULAIC_OPENERS.some((rx) => rx.test(sentence.trim()))) {
      formulaicOpenerCount += 1;
      reasons.push('Starts with a formulaic transition or meta-framing opener');
      pts += 2;
    }

    const matchedInSentence = aiClicheMatches
      .filter((m) => sLower.includes(m.phrase))
      .map((m) => m.phrase);
    if (matchedInSentence.length >= 1) {
      reasons.push(`Contains stock LLM phrasing (${matchedInSentence.slice(0, 3).map((p) => `"${p}"`).join(', ')})`);
      pts += matchedInSentence.length >= 2 ? 3 : 1.5;
    }

    if (sWords.length >= 18 && sWords.length <= 28 && /—|;/.test(sentence) && matchedInSentence.length > 0) {
      reasons.push('Uniform medium-long clause rhythm paired with stock phrasing');
      pts += 1;
    }

    if (pts >= 2) {
      flaggedSentences.push({
        index,
        text: sentence,
        signalLevel: pts >= 4 ? 'elevated' : 'moderate',
        reasons,
      });
    }
  });

  const formulaicOpenerPct = sentenceCount > 0 ? (formulaicOpenerCount / sentenceCount) * 100 : 0;

  // Paragraph length uniformity (only meaningful with 3+ paragraphs)
  let paragraphCv: number | null = null;
  if (paragraphs.length >= 3) {
    const pLens = paragraphs.map((p) => tokenizeWords(p).length).filter((n) => n > 0);
    if (pLens.length >= 3) {
      const pMean = pLens.reduce((a, b) => a + b, 0) / pLens.length;
      const pSd = Math.sqrt(pLens.reduce((a, b) => a + (b - pMean) ** 2, 0) / pLens.length);
      paragraphCv = pMean > 0 ? pSd / pMean : null;
    }
  }

  const caveats = [
    'Stylometric analysis is probabilistic and cannot prove human or AI authorship.',
    'Formal academic, medical, legal, heavily edited, or ESL/Filipino-English prose can naturally show lower burstiness or structured transitions.',
    'Always combine automated indicators with draft history, citations, and human judgment.',
  ];

  // Require enough text for statistically meaningful stylometry
  if (wordCount < 45 || sentenceCount < 3) {
    return {
      wordCount,
      sentenceCount,
      paragraphCount,
      avgSentenceLength: Number(avgSentenceLength.toFixed(1)),
      sentenceLengthStdDev: Number(sentenceLengthStdDev.toFixed(1)),
      burstiness: Number(burstiness.toFixed(2)),
      mattr: Number(mattr.toFixed(2)),
      trigramRepetitionPct: Number(trigramRepetitionPct.toFixed(1)),
      aiClicheDensityPer100: Number(aiClicheDensityPer100.toFixed(2)),
      aiClicheMatches,
      stylometricIndex: null,
      likelihoodBand: 'insufficient_text',
      signalBreakdown: [
        {
          metric: 'Sample Size',
          value: `${wordCount} words (${sentenceCount} sentences)`,
          interpretation: 'mixed',
          detail: 'At least 45 words and 3 sentences are required before computing a stylometric index.',
          weightPoints: 0,
        },
      ],
      flaggedSentences: flaggedSentences.slice(0, 10),
      caveats,
    };
  }

  // Transparent weighted scoring (0–100) from real deterministic signals
  const signalBreakdown: StylometricSignal[] = [];

  // 1. Sentence-length burstiness (max 30 pts)
  const burstPoints = burstiness < 0.28 ? 28 : burstiness < 0.38 ? 19 : burstiness < 0.48 ? 10 : 3;
  signalBreakdown.push({
    metric: 'Sentence Burstiness (CV)',
    value: burstiness.toFixed(2),
    interpretation: burstiness < 0.35 ? 'ai-leaning' : burstiness < 0.48 ? 'mixed' : 'human-typical',
    detail:
      burstiness < 0.35
        ? 'Sentence lengths are unusually uniform, a frequent pattern in AI-generated text.'
        : burstiness < 0.48
          ? 'Moderately even sentence cadence; common in edited academic writing and AI drafts.'
          : 'Natural variation between short and long sentences.',
    weightPoints: burstPoints,
  });

  // 2. Stock AI phrase / transition density (max 32 pts)
  const clichePoints =
    aiClicheDensityPer100 >= 2.2
      ? 32
      : aiClicheDensityPer100 >= 1.2
        ? 23
        : aiClicheDensityPer100 >= 0.5
          ? 12
          : 2;
  signalBreakdown.push({
    metric: 'AI Stock Phrase Density',
    value: `${aiClicheDensityPer100.toFixed(2)} / 100 words (${totalClicheHits} hits)`,
    interpretation: aiClicheDensityPer100 >= 1.2 ? 'ai-leaning' : aiClicheDensityPer100 >= 0.5 ? 'mixed' : 'human-typical',
    detail:
      totalClicheHits > 0
        ? `Matched common LLM phrases/transitions: ${aiClicheMatches.slice(0, 5).map((m) => `"${m.phrase}"`).join(', ')}.`
        : 'No overrepresented LLM stock phrases detected.',
    weightPoints: clichePoints,
  });

  // 3. Formulaic opener rate (max 16 pts)
  const openerPoints = formulaicOpenerPct >= 30 ? 16 : formulaicOpenerPct >= 16 ? 10 : formulaicOpenerPct >= 8 ? 5 : 1;
  signalBreakdown.push({
    metric: 'Formulaic Sentence Openers',
    value: `${formulaicOpenerPct.toFixed(0)}% (${formulaicOpenerCount}/${sentenceCount})`,
    interpretation: formulaicOpenerPct >= 25 ? 'ai-leaning' : formulaicOpenerPct >= 12 ? 'mixed' : 'human-typical',
    detail:
      formulaicOpenerCount > 0
        ? 'Multiple sentences open with textbook discourse markers ("Furthermore,", "Moreover,", "It is important to note...").'
        : 'Varied, organic sentence openings.',
    weightPoints: openerPoints,
  });

  // 4. Lexical diversity (MATTR-50) & trigram repetition (max 12 pts)
  const lexPoints =
    mattr >= 0.72 && mattr <= 0.84 && trigramRepetitionPct < 4
      ? 9
      : trigramRepetitionPct >= 8
        ? 8
        : 4;
  signalBreakdown.push({
    metric: 'Lexical Diversity (MATTR-50)',
    value: `${mattr.toFixed(2)} · 3-gram repeat ${trigramRepetitionPct.toFixed(1)}%`,
    interpretation: lexPoints >= 8 ? 'mixed' : 'human-typical',
    detail:
      'Measures vocabulary richness across 50-word sliding windows alongside repeated 3-word phrases.',
    weightPoints: lexPoints,
  });

  // 5. Paragraph symmetry (max 10 pts)
  const paraPoints = paragraphCv !== null ? (paragraphCv < 0.22 ? 10 : paragraphCv < 0.38 ? 5 : 1) : 3;
  signalBreakdown.push({
    metric: 'Paragraph Length Symmetry',
    value: paragraphCv !== null ? `CV ${paragraphCv.toFixed(2)} (${paragraphCount} paras)` : `${paragraphCount} paragraph(s)`,
    interpretation: paragraphCv !== null && paragraphCv < 0.25 ? 'ai-leaning' : 'human-typical',
    detail:
      paragraphCv !== null && paragraphCv < 0.25
        ? 'Paragraphs are remarkably similar in word count, common in templated AI essays.'
        : 'Paragraph lengths vary naturally or sample has fewer than 3 paragraphs.',
    weightPoints: paraPoints,
  });

  const stylometricIndex = Math.min(
    100,
    Math.max(0, Math.round(signalBreakdown.reduce((sum, s) => sum + s.weightPoints, 0))),
  );
  const likelihoodBand: StylometryReport['likelihoodBand'] =
    stylometricIndex >= 65 ? 'elevated' : stylometricIndex >= 38 ? 'moderate' : 'low';

  return {
    wordCount,
    sentenceCount,
    paragraphCount,
    avgSentenceLength: Number(avgSentenceLength.toFixed(1)),
    sentenceLengthStdDev: Number(sentenceLengthStdDev.toFixed(1)),
    burstiness: Number(burstiness.toFixed(2)),
    mattr: Number(mattr.toFixed(2)),
    trigramRepetitionPct: Number(trigramRepetitionPct.toFixed(1)),
    aiClicheDensityPer100: Number(aiClicheDensityPer100.toFixed(2)),
    aiClicheMatches,
    stylometricIndex,
    likelihoodBand,
    signalBreakdown,
    flaggedSentences: flaggedSentences.slice(0, 12),
    caveats,
  };
}
