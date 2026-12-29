import type { FeatureCard, ModelSpec } from '../types/domain';
import { MODEL_CATALOG } from '../data/seed';

export interface LiveIssue {
  id: string;
  severity: 'critical' | 'warning' | 'info';
  code: string;
  messageEn: string;
  messageTr: string;
}

export function getModelById(modelId: string, catalog: ModelSpec[] = MODEL_CATALOG): ModelSpec | undefined {
  return catalog.find((m) => m.id === modelId);
}

/**
 * Evaluates a FeatureCard configuration against real Gemini 4 API constraints
 * and best practices, returning live issues before deployment.
 */
export function evaluateCardGuardrails(card: FeatureCard, catalog: ModelSpec[] = MODEL_CATALOG): LiveIssue[] {
  const issues: LiveIssue[] = [];
  const model = getModelById(card.modelId, catalog);
  const isGemini4 = card.modelId.startsWith('gemini-4-');

  if (isGemini4 && card.usesThinkingBudget) {
    issues.push({
      id: 'rule-thinking-budget',
      severity: 'critical',
      code: 'HTTP_400',
      messageEn: 'Gemini 4 rejects thinking_budget with HTTP 400. Use thinking_level instead.',
      messageTr: 'Gemini 4 modellerinde thinking_budget HTTP 400 hatası verir. Yerine thinking_level kullanın.',
    });
  }

  if (isGemini4 && card.thinkingLevel === 'MINIMAL') {
    issues.push({
      id: 'rule-minimal-level',
      severity: 'critical',
      code: 'HTTP_400',
      messageEn: 'MINIMAL thinking level returns HTTP 400 on all Gemini 4 models. Choose LOW, MEDIUM, or HIGH.',
      messageTr: 'MINIMAL thinking seviyesi tüm Gemini 4 modellerinde HTTP 400 döndürür. LOW, MEDIUM veya HIGH seçin.',
    });
  }

  if (isGemini4 && model && card.thinkingLevel !== 'MINIMAL' && !model.supportedThinkingLevels.includes(card.thinkingLevel)) {
    issues.push({
      id: 'rule-unsupported-thinking',
      severity: 'critical',
      code: 'HTTP_400',
      messageEn: `${model.displayName} does not support ${card.thinkingLevel}. Supported: ${model.supportedThinkingLevels.join(', ')}.`,
      messageTr: `${model.displayName}, ${card.thinkingLevel} seviyesini desteklemez. Desteklenenler: ${model.supportedThinkingLevels.join(', ')}.`,
    });
  }

  if (card.usesParallelTools) {
    issues.push({
      id: 'rule-parallel-tools',
      severity: 'info',
      code: 'TOOL_SIG',
      messageEn: 'Parallel tools enabled: replay thought_signature on the first functionCall and keep response order identical.',
      messageTr: 'Paralel tool açık: thought_signature yalnızca ilk functionCall’da taşınır; yanıt sırasını ve ID’leri koruyun.',
    });
  }

  if (card.usesContinuation) {
    issues.push({
      id: 'rule-continuation-lock',
      severity: 'warning',
      code: 'LONG_DECODE',
      messageEn: 'Long decode continuation active: keep model, system_instruction, tools, and thinking_level frozen across segments.',
      messageTr: 'Long decode continuation aktif: segmentler arasında model, system_instruction, tools ve thinking_level sabit kalmalı.',
    });
  }

  if (card.cacheEnabled && model?.cacheMinTokens && card.avgInputTokens < model.cacheMinTokens) {
    issues.push({
      id: 'rule-cache-threshold',
      severity: 'warning',
      code: 'CACHE_MIN',
      messageEn: `Implicit caching requires prefixes ≥ ${model.cacheMinTokens.toLocaleString('en-US')} tokens (current avg input: ${card.avgInputTokens.toLocaleString('en-US')}).`,
      messageTr: `Implicit caching en az ${model.cacheMinTokens.toLocaleString('tr-TR')} token prefix ister (mevcut ortalama: ${card.avgInputTokens.toLocaleString('tr-TR')}).`,
    });
  }

  if (card.roleType === 'worker' && !card.structuredOutput) {
    issues.push({
      id: 'rule-worker-schema',
      severity: 'warning',
      code: 'SCHEMA',
      messageEn: 'Worker roles should enable structured JSON output (response_schema) for reliable downstream verification.',
      messageTr: 'Worker rolleri güvenilir doğrulama için structured JSON output (response_schema) açmalıdır.',
    });
  }

  return issues;
}

export interface CostBreakdown {
  modelId: string;
  displayName: string;
  inputPer1m: number;
  outputPer1m: number;
  perRequestUsd: number;
  monthlyInputUsd: number;
  monthlyOutputUsd: number;
  monthlyTotalUsd: number;
  monthlySavingsUsd: number;
}

export interface CostInput {
  avgInputTokens: number;
  avgOutputTokens: number;
  monthlyRequests: number;
  cacheHitRate: number; // 0 to 1
  cacheEnabled: boolean;
}

export function calculateModelCost(model: ModelSpec, input: CostInput): CostBreakdown {
  const safeInput = Math.max(0, input.avgInputTokens);
  const safeOutput = Math.max(0, input.avgOutputTokens);
  const safeRequests = Math.max(0, input.monthlyRequests);
  const effectiveHitRate =
    input.cacheEnabled &&
    model.cachedInputPrice1m !== null &&
    (model.cacheMinTokens === null || safeInput >= model.cacheMinTokens)
      ? Math.min(1, Math.max(0, input.cacheHitRate))
      : 0;

  const totalInputTokens = safeInput * safeRequests;
  const totalOutputTokens = safeOutput * safeRequests;

  const uncachedInputUsd = (totalInputTokens / 1_000_000) * model.inputPrice1m;
  const cachedPrice = model.cachedInputPrice1m ?? model.inputPrice1m;
  const monthlyInputUsd =
    ((totalInputTokens * (1 - effectiveHitRate)) / 1_000_000) * model.inputPrice1m +
    ((totalInputTokens * effectiveHitRate) / 1_000_000) * cachedPrice;
  const monthlyOutputUsd = (totalOutputTokens / 1_000_000) * model.outputPrice1m;
  const monthlyTotalUsd = monthlyInputUsd + monthlyOutputUsd;
  const perRequestUsd = safeRequests > 0 ? monthlyTotalUsd / safeRequests : 0;

  return {
    modelId: model.id,
    displayName: model.displayName,
    inputPer1m: model.inputPrice1m,
    outputPer1m: model.outputPrice1m,
    perRequestUsd,
    monthlyInputUsd,
    monthlyOutputUsd,
    monthlyTotalUsd,
    monthlySavingsUsd: Math.max(0, uncachedInputUsd - monthlyInputUsd),
  };
}

export function formatUsd(value: number): string {
  if (value === 0) return '$0.00';
  if (value < 0.01) return `$${value.toFixed(4)}`;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatCompactNumber(value: number, locale: 'en' | 'tr'): string {
  return new Intl.NumberFormat(locale === 'tr' ? 'tr-TR' : 'en-US', {
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(value);
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '') || `item-${Date.now().toString(36)}`;
}
