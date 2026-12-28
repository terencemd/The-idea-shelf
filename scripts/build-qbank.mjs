import fs from 'node:fs';
import path from 'node:path';

/**
 * Deterministic PRNG (Mulberry32) so question IDs, option shuffling,
 * and distractor choices stay completely stable across rebuilds.
 */
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashStr(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function shuffleWithRng(arr, rng) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function normalize(s) {
  return String(s || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

/**
 * Pick 3 distinct distractors from the pool, avoiding exact/normalized collisions with correct answer.
 * Prefers distractors from the same group (if provided) so options are plausible and board-realistic.
 */
function pickDistractors(correct, pool, sameGroupPool, rng) {
  const correctNorm = normalize(correct);
  const seen = new Set([correctNorm]);
  const chosen = [];

  const candidates = [
    ...shuffleWithRng(sameGroupPool || [], rng),
    ...shuffleWithRng(pool || [], rng),
  ];

  for (const cand of candidates) {
    const c = String(cand || '').trim();
    const cn = normalize(c);
    if (!c || seen.has(cn)) continue;
    // Also skip trivial substring overlaps for short strings
    seen.add(cn);
    chosen.push(c);
    if (chosen.length === 3) break;
  }

  return chosen;
}

function buildQuestion({
  id,
  subject,
  topic,
  difficulty,
  pattern,
  stem,
  correct,
  distractors,
  explanation,
  pearl,
  reference,
  rng,
}) {
  const uniqueChoices = [];
  const seen = new Set();
  for (const opt of [correct, ...distractors]) {
    const clean = String(opt || '').trim();
    const key = normalize(clean);
    if (clean && !seen.has(key)) {
      seen.add(key);
      uniqueChoices.push(clean);
    }
  }
  if (uniqueChoices.length < 4) return null;

  const trimmed = uniqueChoices.slice(0, 4);
  const shuffled = shuffleWithRng(trimmed, rng);
  const answerIndex = shuffled.findIndex((x) => normalize(x) === normalize(correct));
  if (answerIndex < 0) return null;

  return {
    id,
    subject,
    topic,
    difficulty,
    pattern,
    stem: String(stem).trim(),
    choices: shuffled,
    answerIndex,
    explanation: String(explanation).trim(),
    pearl: String(pearl || '').trim(),
    reference: String(reference || 'PLE High-Yield Board Review').trim(),
  };
}

/**
 * Compiles one subject module into >= 150 unique, validated MCQs.
 *
 * A subject module exports:
 * - meta: { id, name, shortName, day, description, weight, highYieldTopics }
 * - vignettes: Array<{ topic, difficulty, pattern, stem, choices, answerIndex, explanation, pearl, reference }>
 * - concepts: Array<{
 *     id, name, group, topic, difficulty, pattern?,
 *     vignette?, finding?, mechanism?, diagnosis?, management?, complication?, pearl?, reference?
 *   }>
 * - templates: Array<{
 *     angleKey, field, diff?, pattern?, requires?: string[],
 *     stem: (c) => string,
 *     answer: (c) => string,
 *     distractorFrom: (c) => string,
 *     explanation: (c) => string,
 *     pearl?: (c) => string
 *   }>
 */
function compileSubject(mod) {
  const { meta, vignettes = [], concepts = [], templates = [] } = mod;
  const rng = mulberry32(hashStr(meta.id + '_ple_v1'));
  const questions = [];
  const seenStems = new Set();
  let seq = 1;

  // 1. Add handcrafted standalone clinical vignette MCQs first (highest realism & priority)
  for (const v of vignettes) {
    const stemNorm = normalize(v.stem);
    if (seenStems.has(stemNorm)) continue;
    const correct = v.choices[v.answerIndex];
    const distractors = v.choices.filter((_, i) => i !== v.answerIndex);
    const q = buildQuestion({
      id: `${meta.id}-${String(seq).padStart(3, '0')}`,
      subject: meta.id,
      topic: v.topic,
      difficulty: v.difficulty || 'Core',
      pattern: v.pattern || 'Clinical Vignette',
      stem: v.stem,
      correct,
      distractors,
      explanation: v.explanation,
      pearl: v.pearl || '',
      reference: v.reference || meta.defaultRef,
      rng,
    });
    if (q) {
      seenStems.add(stemNorm);
      questions.push(q);
      seq++;
    }
  }

  // 2. Build pools per template distractor function across all concepts and per group
  for (const tpl of templates) {
    const validConcepts = concepts.filter((c) => {
      if (tpl.requires && !tpl.requires.every((k) => Boolean(c[k]))) return false;
      const ans = tpl.answer(c);
      return Boolean(ans && String(ans).trim());
    });

    const fullPool = validConcepts.map((c) => tpl.distractorFrom(c)).filter(Boolean);
    const groupPools = new Map();
    for (const c of validConcepts) {
      const g = c.group || 'default';
      if (!groupPools.has(g)) groupPools.set(g, []);
      const dv = tpl.distractorFrom(c);
      if (dv) groupPools.get(g).push(dv);
    }

    for (const c of validConcepts) {
      const stem = tpl.stem(c);
      const stemNorm = normalize(stem);
      if (!stem || seenStems.has(stemNorm)) continue;

      const correct = tpl.answer(c);
      const sameGroupPool = groupPools.get(c.group || 'default') || [];
      const distractors = pickDistractors(correct, fullPool, sameGroupPool, rng);
      if (distractors.length < 3) continue;

      const q = buildQuestion({
        id: `${meta.id}-${String(seq).padStart(3, '0')}`,
        subject: meta.id,
        topic: c.topic,
        difficulty: tpl.diff ? tpl.diff(c) : c.difficulty || 'Core',
        pattern: tpl.pattern || c.pattern || '1.5-Step Concept',
        stem,
        correct,
        distractors,
        explanation: tpl.explanation(c),
        pearl: tpl.pearl ? tpl.pearl(c) : c.pearl || '',
        reference: c.reference || meta.defaultRef,
        rng,
      });
      if (q) {
        seenStems.add(stemNorm);
        questions.push(q);
        seq++;
      }
    }
  }

  // 3. Optional extra direct pairs (mod.directPairs) if provided for extra precision
  for (const dp of mod.directPairs || []) {
    const stemNorm = normalize(dp.stem);
    if (seenStems.has(stemNorm)) continue;
    const pool = (mod.directPairs || []).map((x) => x.answer);
    const sameGroup = (mod.directPairs || []).filter((x) => x.group === dp.group).map((x) => x.answer);
    const distractors = dp.distractors && dp.distractors.length >= 3
      ? dp.distractors
      : pickDistractors(dp.answer, pool, sameGroup, rng);
    const q = buildQuestion({
      id: `${meta.id}-${String(seq).padStart(3, '0')}`,
      subject: meta.id,
      topic: dp.topic,
      difficulty: dp.difficulty || 'Foundational',
      pattern: dp.pattern || 'Recall Pattern',
      stem: dp.stem,
      correct: dp.answer,
      distractors,
      explanation: dp.explanation,
      pearl: dp.pearl || '',
      reference: dp.reference || meta.defaultRef,
      rng,
    });
    if (q) {
      seenStems.add(stemNorm);
      questions.push(q);
      seq++;
    }
  }

  // Verify answer index distribution and counts
  const answerDist = [0, 0, 0, 0];
  const diffDist = {};
  const patternDist = {};
  const topicSet = new Set();
  for (const q of questions) {
    answerDist[q.answerIndex]++;
    diffDist[q.difficulty] = (diffDist[q.difficulty] || 0) + 1;
    patternDist[q.pattern] = (patternDist[q.pattern] || 0) + 1;
    topicSet.add(q.topic);
  }

  return {
    meta: {
      id: meta.id,
      name: meta.name,
      shortName: meta.shortName,
      day: meta.day,
      description: meta.description,
      questionCount: questions.length,
      topics: [...topicSet].sort(),
      difficultyCounts: diffDist,
      patternCounts: patternDist,
      defaultRef: meta.defaultRef,
      highYieldFocus: meta.highYieldFocus,
    },
    questions,
    answerDist,
  };
}

async function main() {
  const dataDir = path.resolve('scripts/qbank-data');
  const outDir = path.resolve('public/qbank');
  fs.mkdirSync(outDir, { recursive: true });

  const order = [
    'anatomy',
    'biochemistry',
    'microbiology',
    'physiology',
    'legal-medicine',
    'pathology',
    'pharmacology',
    'surgery',
    'internal-medicine',
    'ob-gyn',
    'pediatrics',
    'preventive-medicine',
  ];

  const indexSummary = [];
  let grandTotal = 0;
  let hasError = false;

  for (const slug of order) {
    const modPath = path.join(dataDir, `${slug}.mjs`);
    if (!fs.existsSync(modPath)) {
      console.error(`MISSING subject module: ${modPath}`);
      hasError = true;
      continue;
    }
    const imported = await import(`file://${modPath}`);
    const mod = imported.default;
    const compiled = compileSubject(mod);
    const outPath = path.join(outDir, `${slug}.json`);
    fs.writeFileSync(
      outPath,
      JSON.stringify({ meta: compiled.meta, questions: compiled.questions }),
      'utf8',
    );
    indexSummary.push(compiled.meta);
    grandTotal += compiled.questions.length;
    const flag = compiled.questions.length < 150 ? ' [BELOW 150!]' : ' [OK]';
    console.log(
      `${slug.padEnd(21)} ${String(compiled.questions.length).padStart(3)} qs  ans=[${compiled.answerDist.join(',')}]  topics=${compiled.meta.topics.length}${flag}`,
    );
    if (compiled.questions.length < 150) hasError = true;
  }

  // Write TypeScript index summary so the UI knows all 12 subjects & exact counts without loading 1,800 qs upfront
  const tsContent = `// Auto-generated by scripts/build-qbank.mjs — do not edit manually.
import type { QBankSubjectMeta } from '../components/qbank/qbankTypes';

export const QBANK_TOTAL_QUESTIONS = ${grandTotal};

export const QBANK_SUBJECTS: QBankSubjectMeta[] = ${JSON.stringify(indexSummary, null, 2)};
`;
  fs.mkdirSync(path.resolve('src/data'), { recursive: true });
  fs.writeFileSync(path.resolve('src/data/qbankIndex.ts'), tsContent, 'utf8');
  console.log(`\nTOTAL QUESTIONS: ${grandTotal} across ${indexSummary.length} subjects.`);
  if (hasError) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
