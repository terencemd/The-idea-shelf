import assert from 'node:assert/strict';
import { loadSkill } from '../server/agents/skillLoader.ts';
import {
  analyzeStylometry,
  compareReferenceDocument,
  isSafePublicHttpUrl,
} from '../server/agents/tools/integrityTools.ts';
import {
  getIntegrityCheckerStatus,
  runIntegrityCheckerAgent,
} from '../server/agents/integrityCheckerAgent.ts';

async function main() {
  // 1. Skills load cleanly
  const s1 = loadSkill('integrity-checker', 'plagiarism-verification');
  const s2 = loadSkill('integrity-checker', 'ai-stylometry-review');
  assert.ok(s1 && s1.body.includes('Zero Fabrication'), 'plagiarism skill missing');
  assert.ok(s2 && s2.body.includes('Never Claim Definitive Proof'), 'stylometry skill missing');

  // 2. SSRF URL guard for Serper full-page fetch
  assert.equal(isSafePublicHttpUrl('https://example.com/article'), true);
  assert.equal(isSafePublicHttpUrl('http://localhost:3000/secret'), false);
  assert.equal(isSafePublicHttpUrl('http://127.0.0.1/admin'), false);
  assert.equal(isSafePublicHttpUrl('http://169.254.169.254/latest/meta-data/'), false);
  assert.equal(isSafePublicHttpUrl('file:///etc/passwd'), false);

  // 3. Status endpoint reports Crossref/arXiv/Wikipedia-only disclaimer when SERPER_API_KEY is unset
  const status = getIntegrityCheckerStatus();
  if (!process.env.SERPER_API_KEY) {
    assert.equal(status.serperConfigured, false);
    assert.ok(status.scopeDisclaimer.includes('Crossref, arXiv, and Wikipedia'));
  }

  // 4. Short text returns insufficient_text (never fakes a score)
  const shortRep = analyzeStylometry('Short sample only ten words here.');
  assert.equal(shortRep.likelihoodBand, 'insufficient_text');
  assert.equal(shortRep.stylometricIndex, null);

  // 5. AI-cliché uniform prose scores elevated
  const aiText = `In today's rapidly evolving landscape of digital healthcare, artificial intelligence plays a pivotal role in transforming clinical decision-making. Furthermore, it is important to note that automated diagnostic workflows underscore the importance of robust frameworks and seamless integration across hospital departments.

Moreover, navigating the complexities of modern patient records requires a multifaceted approach that fosters a sense of trust among practitioners. In conclusion, harnessing the power of these cutting-edge systems serves as a testament to how technology can pave the way for better outcomes.`;

  const aiRep = analyzeStylometry(aiText);
  assert.equal(
    aiRep.likelihoodBand,
    'elevated',
    `Expected elevated band, got ${aiRep.likelihoodBand} (${aiRep.stylometricIndex})`,
  );
  assert.ok(aiRep.aiClicheMatches.length >= 6, 'Expected >= 6 stock phrase hits');
  assert.ok(aiRep.flaggedSentences.length >= 2, 'Expected >= 2 flagged sentences');

  // 6. Varied human prose scores low
  const humanText = `We tried the new shift roster last Tuesday. Honestly? Half the nurses hated the 6 AM handoff at first because jeepney traffic along Osmena Boulevard gets terrible right around 5:30. By Friday though, two senior residents told me their post-call fatigue dropped noticeably after we stopped stacking consecutive weekend nights. Still needs tweaking before January.`;
  const humanRep = analyzeStylometry(humanText);
  assert.equal(
    humanRep.likelihoodBand,
    'low',
    `Expected low band, got ${humanRep.likelihoodBand} (${humanRep.stylometricIndex})`,
  );

  // 7. Reference document comparison catches exact overlap
  const refComp = compareReferenceDocument(
    'The Transformer model architecture relies entirely on an attention mechanism to draw global dependencies between input and output.',
    'We propose a new simple network architecture, the Transformer, relying entirely on an attention mechanism to draw global dependencies between input and output.',
  );
  assert.ok(refComp.metrics.matchedPhrases.length >= 5, 'Expected exact phrase matches');
  assert.ok(refComp.metrics.phraseOverlapPct > 40, 'Expected >40% phrase overlap');

  // 8. Full end-to-end agent run
  const report = await runIntegrityCheckerAgent({
    text: aiText,
    mode: 'both',
    referenceText: 'Automated diagnostic workflows underscore the importance of robust frameworks across hospital departments.',
    includeOpenSources: true,
    includeAiReview: true,
  });

  assert.equal(report.skillsLoaded.length, 2);
  assert.ok(report.trace.length >= 6, 'Expected >= 6 trace steps');
  assert.ok(report.plagiarism && report.plagiarism.matches.length >= 1, 'Expected at least reference match');
  if (!process.env.SERPER_API_KEY) {
    assert.equal(report.plagiarism.fullWebSearchEnabled, false);
    assert.ok(report.plagiarism.scopeNote.includes('Disclaimer'));
    assert.ok(report.trace.some((t) => t.tool === 'search_web_serper' && t.status === 'skipped'));
  }
  assert.ok(report.aiContent && report.aiContent.stylometricIndex !== null);
  assert.ok(report.synthesis.executiveSummary.length > 20);

  console.log('ALL INTEGRITY AGENT TESTS PASSED!');
  console.log(
    JSON.stringify(
      {
        serperConfigured: status.serperConfigured,
        fullWebSearchEnabled: report.plagiarism.fullWebSearchEnabled,
        scopeNote: report.plagiarism.scopeNote,
        aiIndex: aiRep.stylometricIndex,
        humanIndex: humanRep.stylometricIndex,
        traceSteps: report.trace.map((t) => `${t.tool}:${t.status}(${t.durationMs}ms)`),
      },
      null,
      2,
    ),
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
