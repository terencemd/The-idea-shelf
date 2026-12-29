import test from 'node:test';
import assert from 'node:assert/strict';
import { listAgentSkills, loadAgentSkill } from './skillLoader.ts';
import { matchZeroCostFaq, SHELF_ASSISTANT_AGENT } from './shelfAssistant.ts';
import { runAgent } from './runtime.ts';
import type { AgentStepRunner } from './types.ts';

test('skillLoader discovers all 4 ShelfAssistant skills and blocks path traversal', () => {
  const skills = listAgentSkills('shelf-assistant');
  const names = skills.map((s) => s.name).sort();
  assert.deepEqual(names, [
    'ph-quick-calculators',
    'qrph-payments-and-credits',
    'support-triage',
    'tool-discovery',
  ]);

  const loaded = loadAgentSkill('shelf-assistant', 'qrph-payments-and-credits');
  assert.ok(loaded);
  assert.match(loaded.body, /QR Ph/);

  // Confirm PR #2 integrity-checker skills continue loading via shared skillLoader
  const integritySkills = listAgentSkills('integrity-checker').map((s) => s.name).sort();
  assert.deepEqual(integritySkills, ['ai-stylometry-review', 'plagiarism-verification']);

  const toolDiscovery = loadAgentSkill('shelf-assistant', 'tool-discovery');
  assert.ok(toolDiscovery);
  assert.match(toolDiscovery.body, /Crossref, arXiv, Wikipedia/);
  assert.match(toolDiscovery.body, /SERPER_API_KEY/);
  assert.match(toolDiscovery.body, /Turnitin/);
  assert.match(toolDiscovery.body, /deterministic stylometry/i);

  assert.equal(loadAgentSkill('shelf-assistant', '../config'), null);
  assert.equal(loadAgentSkill('../other', 'tool-discovery'), null);
});

test('search_catalog surfaces plagiarism-screening and ai-writing-detection as live free tools with integrity status', async () => {
  const searchTool = SHELF_ASSISTANT_AGENT.tools.find((t) => t.name === 'search_catalog');
  assert.ok(searchTool);

  const res = (await searchTool.execute(
    { query: 'plagiarism ai detector', type: 'tool', limit: 6 },
    { agentId: 'shelf-assistant', auth: null, loadedSkills: new Set<string>(), emitAction: () => {} },
  )) as {
    data: {
      tools: Array<{ id: string; status: string; rawStatus: string; permanentlyFree: boolean; statusNote?: string }>;
      integrityCheckerStatus?: { serperConfigured: boolean; activeIndexes: string[]; scopeDisclaimer: string };
    };
  };

  const plag = res.data.tools.find((t) => t.id === 'plagiarism-screening');
  const aiDet = res.data.tools.find((t) => t.id === 'ai-writing-detection');
  assert.ok(plag, 'Expected plagiarism-screening in search results');
  assert.equal(plag.status, 'live');
  assert.equal(plag.rawStatus, 'working');
  assert.equal(plag.permanentlyFree, true);
  assert.match(plag.statusNote || '', /Crossref, arXiv, Wikipedia/);
  assert.ok(aiDet, 'Expected ai-writing-detection in search results');
  assert.equal(aiDet.status, 'live');
  assert.equal(aiDet.rawStatus, 'working');
  assert.equal(aiDet.permanentlyFree, true);
  assert.ok(res.data.integrityCheckerStatus, 'Expected live integrityCheckerStatus payload');
  assert.ok(res.data.integrityCheckerStatus.activeIndexes.some((idx) => idx.includes('Crossref')));
  assert.match(res.data.integrityCheckerStatus.scopeDisclaimer, /Turnitin/);
});

test('matchZeroCostFaq answers simple static FAQs at zero cost and bypasses dynamic intents', () => {
  const qrFaq = matchZeroCostFaq('Paano magbayad via GCash?');
  assert.ok(qrFaq);
  assert.match(qrFaq.reply, /QR Ph/);

  const pricingFaq = matchZeroCostFaq('Credit packages?');
  assert.ok(pricingFaq);
  assert.match(pricingFaq.reply, /PHP 99/);

  // Dynamic / personalized queries must go to the agent
  assert.equal(matchZeroCostFaq('Check my orders and downloads'), null);
  assert.equal(matchZeroCostFaq('Compute my 13th month pay for 30000'), null);
  assert.equal(matchZeroCostFaq('Hanap ng tool para mag-merge ng PDF'), null);
});

test('ShelfAssistant agent executes load_skill + search_catalog + run_verified_calculator with actions', async () => {
  let turn = 0;
  const stepRunner: AgentStepRunner = async (opts) => {
    turn += 1;
    if (turn === 1) {
      return {
        text: '',
        functionCalls: [
          { name: 'load_skill', args: { skillName: 'ph-quick-calculators' } },
          {
            name: 'run_verified_calculator',
            args: { calculator: '13th_month', inputs: { monthlySalary: 36000, monthsWorked: 10 } },
          },
          { name: 'search_catalog', args: { query: 'sahod', type: 'tool', limit: 2 } },
        ],
        usage: { inputTokens: 200, outputTokens: 50, estimatedCostPhp: 0.006 },
      };
    }

    const serialized = JSON.stringify(opts.contents);
    assert.match(serialized, /"thirteenthMonthPayPhp":30000/);
    assert.match(serialized, /philippine-salary-calculator/);

    return {
      text: 'Your estimated 13th month pay for 10 months at PHP 36,000/month is PHP 30,000.00 (tax-exempt under the PHP 90,000 BIR cap).',
      functionCalls: [],
      usage: { inputTokens: 320, outputTokens: 40, estimatedCostPhp: 0.0072 },
    };
  };

  const result = await runAgent(SHELF_ASSISTANT_AGENT, {
    message: 'Magkano ang 13th month pay ko kung 36000 ang sahod ko for 10 months?',
    stepRunner,
    silentLogs: true,
  });

  assert.equal(result.stoppedReason, 'completed');
  assert.deepEqual(result.skillsLoaded, ['ph-quick-calculators']);
  assert.ok(result.toolCallsUsed.includes('run_verified_calculator'));
  assert.ok(result.toolCallsUsed.includes('search_catalog'));
  assert.ok(result.actions.some((a) => a.type === 'open_tool' && a.payload.toolId === '13th-month-pay-calculator'));
});

test('ShelfAssistant verified calculators compute PH salary and electricity cost deterministically', async () => {
  const calcTool = SHELF_ASSISTANT_AGENT.tools.find((t) => t.name === 'run_verified_calculator');
  assert.ok(calcTool);

  const ctx = {
    agentId: 'shelf-assistant',
    auth: null,
    loadedSkills: new Set<string>(),
    emitAction: () => {},
  };

  const salaryRes = (await calcTool.execute(
    { calculator: 'ph_salary_estimate', inputs: { monthlySalary: 50000, frequency: 'monthly' } },
    ctx,
  )) as { data: Record<string, unknown>; actions?: Array<{ payload: Record<string, unknown> }> };

  assert.equal(salaryRes.data.sssEmployeePhp, 1750);
  assert.equal(salaryRes.data.philHealthEmployeePhp, 1250);
  assert.equal(salaryRes.data.pagIbigEmployeePhp, 200);
  assert.equal(salaryRes.data.birWithholdingTaxPhp, 4568.4);
  assert.equal(salaryRes.data.netPayPeriodPhp, 42231.6);
  assert.equal(salaryRes.actions?.[0]?.payload.toolId, 'philippine-salary-calculator');

  const elecRes = (await calcTool.execute(
    { calculator: 'electricity_cost', inputs: { watts: 1000, hoursPerDay: 8, daysPerMonth: 30, ratePerKwh: 12.5 } },
    ctx,
  )) as { data: Record<string, unknown>; actions?: Array<{ payload: Record<string, unknown> }> };

  assert.equal(elecRes.data.kwhPerDay, 8);
  assert.equal(elecRes.data.kwhPerMonth, 240);
  assert.equal(elecRes.data.costPerMonthPhp, 3000);
  assert.equal(elecRes.actions?.[0]?.payload.toolId, 'aircon-consumption-calculator');
});
