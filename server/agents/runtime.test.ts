import test from 'node:test';
import assert from 'node:assert/strict';
import { z } from 'zod';
import {
  assertAgentBudget,
  getSpendSnapshot,
  recordAgentTokenSpend,
  updateSpendLimits,
} from '../gemini.ts';
import { runAgent, toGeminiFunctionDeclaration } from './runtime.ts';
import type { AgentDefinition, AgentStepRunner } from './types.ts';

test('toGeminiFunctionDeclaration converts Zod schema and strips unsupported keywords', () => {
  const decl = toGeminiFunctionDeclaration({
    name: 'sample_tool',
    description: 'Sample tool description',
    parameters: z.object({
      query: z.string().min(1),
      limit: z.number().int().min(1).max(10).optional(),
    }),
    async execute() {
      return { data: {} };
    },
  });

  assert.equal(decl.name, 'sample_tool');
  const schema = decl.parametersJsonSchema as Record<string, unknown>;
  assert.equal(schema.type, 'object');
  assert.equal('$schema' in schema, false);
  assert.equal('additionalProperties' in schema, false);
});

test('runAgent validates tool arguments with Zod and rejects invalid args before execution', async () => {
  let executedCount = 0;

  const agent: AgentDefinition = {
    id: 'test-zod',
    name: 'Test Zod Agent',
    systemPrompt: 'Test agent.',
    maxSteps: 4,
    tools: [
      {
        name: 'calc_double',
        description: 'Doubles a positive number.',
        parameters: z.object({ value: z.number().positive() }),
        async execute(args) {
          executedCount += 1;
          return {
            data: { doubled: args.value * 2 },
            actions: [{ type: 'open_tool', label: 'Open Calculator', payload: { toolId: 'word-counter' } }],
          };
        },
      },
    ],
  };

  let turn = 0;
  const stepRunner: AgentStepRunner = async (opts) => {
    turn += 1;
    if (turn === 1) {
      return {
        text: '',
        functionCalls: [{ name: 'calc_double', args: { value: -5 } }],
        usage: { inputTokens: 100, outputTokens: 20, estimatedCostPhp: 0.0027 },
      };
    }
    if (turn === 2) {
      // Verify the runtime sent an INVALID_ARGUMENTS response back to the model
      const serialized = JSON.stringify(opts.contents);
      assert.match(serialized, /INVALID_ARGUMENTS/);
      return {
        text: '',
        functionCalls: [{ name: 'calc_double', args: { value: 21 } }],
        usage: { inputTokens: 120, outputTokens: 20, estimatedCostPhp: 0.003 },
      };
    }
    return {
      text: 'The doubled value is 42.',
      functionCalls: [],
      usage: { inputTokens: 140, outputTokens: 15, estimatedCostPhp: 0.003 },
    };
  };

  const result = await runAgent(agent, {
    message: 'Double 21',
    stepRunner,
    silentLogs: true,
  });

  assert.equal(executedCount, 1);
  assert.equal(result.stoppedReason, 'completed');
  assert.equal(result.reply, 'The doubled value is 42.');
  assert.equal(result.tokenUsage.steps, 3);
  assert.equal(result.actions.length, 1);
  assert.equal(result.actions[0].type, 'open_tool');
  assert.equal(result.traces[0].ok, false);
  assert.equal(result.traces[0].errorCode, 'INVALID_ARGUMENTS');
  assert.equal(result.traces[1].ok, true);
});

test('runAgent enforces maxSteps loop cap and returns stoppedReason max_steps', async () => {
  const agent: AgentDefinition = {
    id: 'test-loop',
    name: 'Loop Test Agent',
    systemPrompt: 'Loop test.',
    maxSteps: 3,
    tools: [
      {
        name: 'ping',
        description: 'Returns pong.',
        parameters: z.object({}),
        async execute() {
          return { data: { pong: true } };
        },
      },
    ],
  };

  let calls = 0;
  const stepRunner: AgentStepRunner = async () => {
    calls += 1;
    return {
      text: '',
      functionCalls: [{ name: 'ping', args: {} }],
      usage: { inputTokens: 50, outputTokens: 10, estimatedCostPhp: 0.001 },
    };
  };

  const result = await runAgent(agent, {
    message: 'Keep pinging',
    stepRunner,
    silentLogs: true,
  });

  assert.equal(calls, 3);
  assert.equal(result.tokenUsage.steps, 3);
  assert.equal(result.stoppedReason, 'max_steps');
  assert.equal(result.toolCallsUsed.length, 3);
});

test('runAgent blocks requiresAuth tools when unauthenticated and emits open_myshelf action', async () => {
  let handlerCalled = false;
  const agent: AgentDefinition = {
    id: 'test-auth',
    name: 'Auth Test Agent',
    systemPrompt: 'Auth test.',
    maxSteps: 4,
    tools: [
      {
        name: 'get_secret_orders',
        description: 'Reads user orders.',
        parameters: z.object({}),
        requiresAuth: true,
        async execute() {
          handlerCalled = true;
          return { data: { orders: [] } };
        },
      },
    ],
  };

  let turn = 0;
  const stepRunner: AgentStepRunner = async () => {
    turn += 1;
    if (turn === 1) {
      return {
        text: '',
        functionCalls: [{ name: 'get_secret_orders', args: {} }],
        usage: { inputTokens: 80, outputTokens: 15, estimatedCostPhp: 0.002 },
      };
    }
    return {
      text: 'Please sign in with Google on My Shelf first.',
      functionCalls: [],
      usage: { inputTokens: 100, outputTokens: 18, estimatedCostPhp: 0.0025 },
    };
  };

  const result = await runAgent(agent, {
    message: 'Check my orders',
    auth: null,
    stepRunner,
    silentLogs: true,
  });

  assert.equal(handlerCalled, false);
  assert.equal(result.stoppedReason, 'completed');
  assert.equal(result.traces[0].errorCode, 'AUTH_REQUIRED');
  assert.equal(result.actions.some((a) => a.type === 'open_myshelf'), true);
});

test('server/gemini.ts spend accounting updates snapshot and halts agent when daily budget is exceeded', async () => {
  const before = getSpendSnapshot();
  const originalDaily = before.dailyBudgetPhp;
  const originalMonthly = before.monthlyBudgetPhp;

  try {
    const stepSpend = recordAgentTokenSpend(1000, 500);
    const after = getSpendSnapshot();
    assert.equal(after.callsToday, before.callsToday + 1);
    assert.equal(after.inputTokensToday, before.inputTokensToday + 1000);
    assert.equal(after.outputTokensToday, before.outputTokensToday + 500);
    assert.ok(stepSpend.estimatedCostPhp > 0);
    assert.ok(after.dailyPhp >= before.dailyPhp + stepSpend.estimatedCostPhp - 1e-9);

    // Lower daily budget to 0 so assertAgentBudget throws DAILY_AI_BUDGET_EXCEEDED
    updateSpendLimits(0, originalMonthly);

    const agent: AgentDefinition = {
      id: 'test-budget',
      name: 'Budget Test Agent',
      systemPrompt: 'Budget test.',
      maxSteps: 4,
      tools: [],
    };

    const budgetRunner: AgentStepRunner = async () => {
      assertAgentBudget(0.05);
      return {
        text: 'Should not reach',
        functionCalls: [],
        usage: { inputTokens: 10, outputTokens: 10, estimatedCostPhp: 0.001 },
      };
    };

    const result = await runAgent(agent, {
      message: 'Hello',
      stepRunner: budgetRunner,
      silentLogs: true,
    });

    assert.equal(result.stoppedReason, 'budget_exceeded');
    assert.equal(result.tokenUsage.steps, 0);
  } finally {
    updateSpendLimits(originalDaily, originalMonthly);
  }
});
