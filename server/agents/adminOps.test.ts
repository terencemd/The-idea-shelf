import test from 'node:test';
import assert from 'node:assert/strict';
import { listAgentSkills } from './skillLoader.ts';
import {
  listRecentOpsRuns,
  runAdminOpsAgent,
  verifySchedulerSecretHeader,
} from './adminOps.ts';
import { createAdminOpsTools } from './tools/adminOpsTools.ts';
import type { AgentStepRunner } from './types.ts';

test('admin-ops skillLoader discovers all 4 Owner Ops skills', () => {
  const skills = listAgentSkills('admin-ops');
  const names = skills.map((s) => s.name).sort();
  assert.deepEqual(names, [
    'daily-ops-brief',
    'ph-rate-watchdog',
    'qrph-queue-triage',
    'site-health-audit',
  ]);
});

test('verifySchedulerSecretHeader enforces timing-safe non-empty secret matching', () => {
  assert.equal(verifySchedulerSecretHeader('super-secret-123', 'super-secret-123'), true);
  assert.equal(verifySchedulerSecretHeader('wrong-secret-123', 'super-secret-123'), false);
  assert.equal(verifySchedulerSecretHeader('short', 'super-secret-123'), false);
  assert.equal(verifySchedulerSecretHeader('', ''), false);
  assert.equal(verifySchedulerSecretHeader('anything', undefined), false);
});

test('Admin Ops toolset contains all 9 required tools and strictly excludes any payment-approval tool', () => {
  const tools = createAdminOpsTools({
    getBearerToken: async () => null,
    triggeredBy: 'test',
    artifacts: { approvalsCreated: [], savedReport: null },
  });
  const names = tools.map((t) => t.name).sort();
  assert.deepEqual(names, [
    'check_site_endpoints',
    'create_approval_request',
    'get_ai_spend_and_integrations',
    'get_open_support_tickets',
    'get_pending_qrph_orders',
    'get_recent_product_reviews',
    'inspect_ph_rate_tables',
    'load_skill',
    'save_ops_report',
  ]);
  assert.equal(names.some((n) => /approve_order|credit_user|confirm_payment/i.test(n)), false);
});

test('runAdminOpsAgent runs rate_watchdog flow, files approval request, and persists ops report', async () => {
  let turn = 0;
  const stepRunner: AgentStepRunner = async (opts) => {
    turn += 1;
    if (turn === 1) {
      return {
        text: '',
        functionCalls: [
          { name: 'load_skill', args: { skillName: 'ph-rate-watchdog' } },
          { name: 'inspect_ph_rate_tables', args: {} },
        ],
        usage: { inputTokens: 180, outputTokens: 45, estimatedCostPhp: 0.005 },
      };
    }
    if (turn === 2) {
      const serialized = JSON.stringify(opts.contents);
      assert.match(serialized, /sss-2025/);
      assert.match(serialized, /philhealth-2025/);
      return {
        text: '',
        functionCalls: [
          {
            name: 'create_approval_request',
            args: {
              title: 'Verify SSS and PhilHealth 2026 circulars',
              reason: 'SSS and PhilHealth rate tables are marked review_recommended and last verified on 2026-01-15.',
              category: 'ph_rates',
              recommendedAction: 'Confirm latest SSS and PhilHealth circulars via official links in Admin -> PH Rate Tables.',
            },
          },
          {
            name: 'save_ops_report',
            args: {
              mode: 'rate_watchdog',
              summaryMarkdown: '## PH Rate Watchdog\n- Flagged `sss-2025` and `philhealth-2025` for owner review.',
              alertsCount: 2,
            },
          },
        ],
        usage: { inputTokens: 320, outputTokens: 90, estimatedCostPhp: 0.01 },
      };
    }
    return {
      text: 'PH Rate Watchdog complete: 2 tables flagged and added to your Approval Inbox.',
      functionCalls: [],
      usage: { inputTokens: 380, outputTokens: 30, estimatedCostPhp: 0.007 },
    };
  };

  const result = await runAdminOpsAgent({
    mode: 'rate_watchdog',
    adminIdToken: null,
    triggeredBy: 'unit_test',
    stepRunner,
    silentLogs: true,
  });

  assert.equal(result.stoppedReason, 'completed');
  assert.equal(result.mode, 'rate_watchdog');
  assert.equal(result.alertsCount, 2);
  assert.deepEqual(result.skillsLoaded, ['ph-rate-watchdog']);
  assert.equal(result.approvalsCreated.length, 1);
  assert.equal(result.approvalsCreated[0].category, 'ph_rates');
  assert.match(result.reportMarkdown, /PH Rate Watchdog/);

  const runs = await listRecentOpsRuns(null);
  assert.ok(runs.some((r) => r.id === 'ops_latest_rate_watchdog' && r.alertsCount === 2));
});
