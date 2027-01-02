/**
 * Free, zero-API-key fallback engines for core writing/translation tools.
 * Used automatically by /api/ai/tool whenever Gemini is unavailable or rate-limited,
 * so English <-> Tagalog Translator, Grammar Checker, and Text Summarizer keep working.
 */

export interface FreeFallbackResult {
  output: string;
  engine: string;
}

const FETCH_TIMEOUT_MS = 10_000;

async function fetchJsonWithTimeout(url: string, init?: RequestInit): Promise<any> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(url, { ...init, signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP_${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Splits text into chunks <= maxLen characters on sentence/newline boundaries.
 */
function chunkText(text: string, maxLen = 450): string[] {
  const paragraphs = text.split(/\n+/);
  const chunks: string[] = [];
  for (const para of paragraphs) {
    const trimmed = para.trim();
    if (!trimmed) continue;
    if (trimmed.length <= maxLen) {
      chunks.push(trimmed);
      continue;
    }
    const sentences = trimmed.match(/[^.!?]+[.!?]*\s*/g) || [trimmed];
    let current = '';
    for (const s of sentences) {
      if ((current + s).length > maxLen && current.trim()) {
        chunks.push(current.trim());
        current = s;
      } else {
        current += s;
      }
    }
    if (current.trim()) chunks.push(current.trim());
  }
  return chunks.slice(0, 12);
}

/**
 * Free no-API-key translation (Google Translate public gtx endpoint with MyMemory backup).
 */
async function runFreeTranslate(
  inputText: string,
  sourceLang: 'en' | 'tl',
  targetLang: 'en' | 'tl',
): Promise<FreeFallbackResult> {
  const chunks = chunkText(inputText, 450);

  // Primary free no-key engine: translate.googleapis.com gtx
  try {
    const outChunks: string[] = [];
    for (const chunk of chunks) {
      const params = new URLSearchParams({
        client: 'gtx',
        sl: sourceLang,
        tl: targetLang,
        dt: 't',
        q: chunk,
      });
      const data = await fetchJsonWithTimeout(
        `https://translate.googleapis.com/translate_a/single?${params.toString()}`,
      );
      if (!Array.isArray(data) || !Array.isArray(data[0])) {
        throw new Error('GTX_INVALID_RESPONSE');
      }
      const joined = data[0]
        .map((seg: unknown) => (Array.isArray(seg) && typeof seg[0] === 'string' ? seg[0] : ''))
        .join('')
        .trim();
      if (!joined) throw new Error('GTX_EMPTY');
      outChunks.push(joined);
    }
    return { output: outChunks.join('\n\n'), engine: 'translate-gtx-free' };
  } catch {
    // Backup free no-key engine: MyMemory
    const langpair = `${sourceLang}|${targetLang}`;
    const outChunks: string[] = [];
    for (const chunk of chunks) {
      const params = new URLSearchParams({
        q: chunk,
        langpair,
        de: 'support@theideashelfph.com',
      });
      const data = await fetchJsonWithTimeout(
        `https://api.mymemory.translated.net/get?${params.toString()}`,
      );
      const translated = data?.responseData?.translatedText;
      if (typeof translated !== 'string' || !translated.trim()) {
        throw new Error('MYMEMORY_EMPTY_RESPONSE');
      }
      outChunks.push(translated.trim());
    }
    return { output: outChunks.join('\n\n'), engine: 'mymemory-free' };
  }
}

/**
 * Free LanguageTool Public API (no API key required for English grammar/spelling checks).
 */
async function runLanguageToolGrammar(inputText: string): Promise<FreeFallbackResult> {
  const body = new URLSearchParams({
    text: inputText.slice(0, 10_000),
    language: 'en-US',
  });
  const data = await fetchJsonWithTimeout('https://api.languagetool.org/v2/check', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });

  const matches: Array<{
    offset: number;
    length: number;
    message: string;
    replacements?: Array<{ value: string }>;
  }> = Array.isArray(data?.matches) ? data.matches : [];

  if (matches.length === 0) {
    return {
      output: `Corrected Version:\n${inputText}\n\nKey Corrections:\n• No grammar or spelling issues detected.`,
      engine: 'languagetool-free',
    };
  }

  // Apply replacements from end to start so character offsets stay accurate
  let corrected = inputText;
  const sorted = [...matches].sort((a, b) => b.offset - a.offset);
  const notes: string[] = [];

  for (const m of sorted) {
    const replacement = m.replacements?.[0]?.value;
    if (typeof replacement === 'string') {
      const original = corrected.slice(m.offset, m.offset + m.length);
      corrected =
        corrected.slice(0, m.offset) + replacement + corrected.slice(m.offset + m.length);
      notes.unshift(`• "${original}" → "${replacement}" (${m.message})`);
    } else {
      notes.unshift(`• ${m.message}`);
    }
  }

  const bulletList = notes.slice(0, 15).join('\n');
  return {
    output: `Corrected Version:\n${corrected}\n\nKey Corrections:\n${bulletList}`,
    engine: 'languagetool-free',
  };
}

const STOP_WORDS = new Set([
  'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by', 'from',
  'as', 'is', 'are', 'was', 'were', 'be', 'been', 'being', 'have', 'has', 'had', 'do', 'does',
  'did', 'will', 'would', 'could', 'should', 'may', 'might', 'can', 'this', 'that', 'these',
  'those', 'it', 'its', 'they', 'them', 'their', 'we', 'our', 'you', 'your', 'i', 'me', 'my',
  'ang', 'ng', 'mga', 'sa', 'na', 'ay', 'at', 'para', 'kung', 'pero', 'dahil', 'ito', 'iyan',
]);

/**
 * Deterministic local extractive text summarizer (zero API keys, zero network calls).
 */
function runLocalExtractiveSummary(inputText: string, length: string): FreeFallbackResult {
  const cleaned = inputText.replace(/\s+/g, ' ').trim();
  const sentences = cleaned
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 15);

  if (sentences.length <= 2) {
    return {
      output: `Summary:\n${cleaned}\n\nKey Takeaways:\n• ${cleaned}`,
      engine: 'local-extractive-free',
    };
  }

  const freq = new Map<string, number>();
  for (const s of sentences) {
    const words = s.toLowerCase().match(/[a-z0-9]{3,}/g) || [];
    for (const w of words) {
      if (!STOP_WORDS.has(w)) {
        freq.set(w, (freq.get(w) || 0) + 1);
      }
    }
  }

  const scored = sentences.map((s, idx) => {
    const words = s.toLowerCase().match(/[a-z0-9]{3,}/g) || [];
    const contentWords = words.filter((w) => !STOP_WORDS.has(w));
    const tfScore =
      contentWords.reduce((sum, w) => sum + (freq.get(w) || 0), 0) /
      Math.max(1, contentWords.length);
    const positionBonus = idx === 0 ? 1.35 : idx === sentences.length - 1 ? 1.1 : 1.0;
    return { idx, sentence: s, score: tfScore * positionBonus };
  });

  const targetCount =
    length.toLowerCase() === 'short'
      ? Math.min(2, sentences.length)
      : length.toLowerCase() === 'detailed'
        ? Math.min(6, Math.max(3, Math.ceil(sentences.length * 0.45)))
        : Math.min(4, Math.max(2, Math.ceil(sentences.length * 0.3)));

  const top = [...scored]
    .sort((a, b) => b.score - a.score)
    .slice(0, targetCount)
    .sort((a, b) => a.idx - b.idx);

  const summary = top.map((t) => t.sentence).join(' ');
  const bullets = top.map((t) => `• ${t.sentence}`).join('\n');
  return {
    output: `Summary:\n${summary}\n\nKey Takeaways:\n${bullets}`,
    engine: 'local-extractive-free',
  };
}

/**
 * Attempts a free, zero-API-key fallback for supported tools.
 * Returns null if the tool requires a generative LLM.
 */
export async function runFreeToolFallback(
  toolId: string,
  inputText: string,
  options: Record<string, unknown> = {},
): Promise<FreeFallbackResult | null> {
  switch (toolId) {
    case 'english-to-tagalog':
      return runFreeTranslate(inputText, 'en', 'tl');
    case 'tagalog-to-english':
      return runFreeTranslate(inputText, 'tl', 'en');
    case 'grammar-checker':
      return runLanguageToolGrammar(inputText);
    case 'text-summarizer':
      return runLocalExtractiveSummary(
        inputText,
        typeof options.length === 'string' ? options.length : 'Balanced',
      );
    default:
      return null;
  }
}
