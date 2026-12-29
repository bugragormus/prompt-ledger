import { describe, expect, it } from 'vitest';
import { MODEL_CATALOG } from '../data/seed';
import { calculateModelCost, evaluateCardGuardrails, slugify } from './rules';
import { exportWorkspaceJson, parseImportWorkspaceJson } from './storage';
import { INITIAL_DEMO_DATA } from '../data/seed';
import type { FeatureCard } from '../types/domain';

const baseCard: FeatureCard = {
  id: 'c-1',
  projectId: 'p-1',
  modelId: 'gemini-4-carbon',
  name: 'Architecture Review',
  slug: 'architecture-review',
  roleType: 'deep_job',
  thinkingLevel: 'HIGH',
  usesThinkingBudget: false,
  status: 'testing',
  cacheEnabled: false,
  structuredOutput: true,
  storeEnabled: true,
  usesParallelTools: false,
  usesContinuation: false,
  avgInputTokens: 10000,
  avgOutputTokens: 2000,
  monthlyRequests: 1000,
  cacheHitRate: 0,
  ownerName: 'Test',
  notes: '',
  updatedAt: '2026-12-29T00:00:00.000Z',
};

describe('evaluateCardGuardrails', () => {
  it('flags XHIGH on gemini-4-carbon as critical HTTP_400', () => {
    const issues = evaluateCardGuardrails({ ...baseCard, thinkingLevel: 'XHIGH' });
    expect(issues.some((i) => i.code === 'HTTP_400' && i.severity === 'critical')).toBe(true);
  });

  it('flags legacy thinking_budget as critical HTTP_400', () => {
    const issues = evaluateCardGuardrails({ ...baseCard, usesThinkingBudget: true });
    expect(issues.some((i) => i.id === 'rule-thinking-budget' && i.severity === 'critical')).toBe(true);
  });

  it('flags MINIMAL thinking level on all Gemini 4 models', () => {
    const issues = evaluateCardGuardrails({ ...baseCard, modelId: 'gemini-4-hydrogen', thinkingLevel: 'MINIMAL' });
    expect(issues.some((i) => i.id === 'rule-minimal-level' && i.severity === 'critical')).toBe(true);
  });

  it('warns when cache is enabled below 4,096 tokens', () => {
    const issues = evaluateCardGuardrails({ ...baseCard, cacheEnabled: true, avgInputTokens: 2048 });
    expect(issues.some((i) => i.code === 'CACHE_MIN' && i.severity === 'warning')).toBe(true);
  });

  it('returns no critical issues for valid Carbon HIGH config', () => {
    const issues = evaluateCardGuardrails(baseCard);
    expect(issues.filter((i) => i.severity === 'critical')).toHaveLength(0);
  });
});

describe('calculateModelCost', () => {
  it('calculates Neon monthly cost with and without cache savings', () => {
    const neon = MODEL_CATALOG.find((m) => m.id === 'gemini-4-neon')!;
    const noCache = calculateModelCost(neon, {
      avgInputTokens: 10000,
      avgOutputTokens: 2000,
      monthlyRequests: 100, // 1M in, 0.2M out
      cacheEnabled: false,
      cacheHitRate: 0,
    });
    expect(noCache.monthlyInputUsd).toBeCloseTo(3.0, 5);
    expect(noCache.monthlyOutputUsd).toBeCloseTo(3.0, 5);
    expect(noCache.monthlyTotalUsd).toBeCloseTo(6.0, 5);

    const withCache = calculateModelCost(neon, {
      avgInputTokens: 10000,
      avgOutputTokens: 2000,
      monthlyRequests: 100,
      cacheEnabled: true,
      cacheHitRate: 0.5,
    });
    expect(withCache.monthlySavingsUsd).toBeCloseTo(1.425, 5);
    expect(withCache.monthlyTotalUsd).toBeCloseTo(4.575, 5);
  });

  it('does not apply cache discount when input is below 4,096 tokens', () => {
    const neon = MODEL_CATALOG.find((m) => m.id === 'gemini-4-neon')!;
    const result = calculateModelCost(neon, {
      avgInputTokens: 2000,
      avgOutputTokens: 500,
      monthlyRequests: 500,
      cacheEnabled: true,
      cacheHitRate: 0.8,
    });
    expect(result.monthlySavingsUsd).toBe(0);
  });
});

describe('slugify & JSON round-trip', () => {
  it('slugifies titles cleanly', () => {
    expect(slugify('Task Planner & Verifier!')).toBe('task-planner-verifier');
  });

  it('exports and imports workspace JSON losslessly', () => {
    const json = exportWorkspaceJson(INITIAL_DEMO_DATA);
    const parsed = parseImportWorkspaceJson(json);
    expect(parsed.error).toBeUndefined();
    expect(parsed.data?.projects.length).toBe(INITIAL_DEMO_DATA.projects.length);
    expect(parsed.data?.cards.length).toBe(INITIAL_DEMO_DATA.cards.length);
  });
});
