import { GUARDRAIL_TEMPLATES } from '../data/seed';
import { calculateModelCost, evaluateCardGuardrails, getModelById } from './rules';
import type { FeatureCard, FeatureGuardrail, Project, PromptVersion, WorkspaceData } from '../types/domain';

export interface BailoModelCardExport {
  schemaVersion: string;
  source: 'PromptLedger';
  inspiredBy: 'https://github.com/gchq/Bailo';
  exportedAt: string;
  metadata: {
    overview: {
      name: string;
      slug: string;
      project: string;
      role: string;
      status: string;
      owner: string;
      summary: string;
      tags: string[];
    };
    modelRuntime: {
      provider: string;
      modelId: string;
      thinkingLevel: string;
      maxContextTokens: number | null;
      cacheEnabled: boolean;
      cacheHitRate: number;
      structuredOutput: boolean;
      storeEnabled: boolean;
      usesParallelTools: boolean;
      usesContinuation: boolean;
    };
    activePrompt: {
      versionNumber: number;
      label: string;
      changeNote: string;
      systemPrompt: string;
      userTemplate: string;
    } | null;
    costEstimate: {
      avgInputTokens: number;
      avgOutputTokens: number;
      monthlyRequests: number;
      perRequestUsd: number;
      monthlyTotalUsd: number;
      monthlyCacheSavingsUsd: number;
    } | null;
    guardrails: {
      liveCriticalIssues: Array<{ code: string; message: string }>;
      checklist: Array<{
        id: string;
        title: string;
        status: string;
        note: string;
      }>;
    };
  };
}

export function buildBailoCardExport(
  project: Project,
  card: FeatureCard,
  prompts: PromptVersion[],
  guardrails: FeatureGuardrail[],
): BailoModelCardExport {
  const model = getModelById(card.modelId);
  const activePrompt = prompts
    .filter((p) => p.featureCardId === card.id)
    .sort((a, b) => b.versionNumber - a.versionNumber)
    .find((p) => p.isActive);
  const cardGuardrails = guardrails.filter((g) => g.featureCardId === card.id);
  const cost = model ? calculateModelCost(model, card) : null;
  const criticalIssues = evaluateCardGuardrails(card)
    .filter((i) => i.severity === 'critical')
    .map((i) => ({ code: i.code, message: i.messageEn }));

  return {
    schemaVersion: 'bailo-compatible/v1',
    source: 'PromptLedger',
    inspiredBy: 'https://github.com/gchq/Bailo',
    exportedAt: new Date().toISOString(),
    metadata: {
      overview: {
        name: card.name,
        slug: card.slug,
        project: project.name,
        role: card.roleType,
        status: card.status,
        owner: card.ownerName,
        summary: card.notes || project.description,
        tags: project.tags,
      },
      modelRuntime: {
        provider: model?.provider ?? 'unknown',
        modelId: card.modelId,
        thinkingLevel: card.thinkingLevel,
        maxContextTokens: model?.maxContextTokens ?? null,
        cacheEnabled: card.cacheEnabled,
        cacheHitRate: card.cacheHitRate,
        structuredOutput: card.structuredOutput,
        storeEnabled: card.storeEnabled,
        usesParallelTools: card.usesParallelTools,
        usesContinuation: card.usesContinuation,
      },
      activePrompt: activePrompt
        ? {
            versionNumber: activePrompt.versionNumber,
            label: activePrompt.label,
            changeNote: activePrompt.changeNote,
            systemPrompt: activePrompt.systemPrompt,
            userTemplate: activePrompt.userTemplate,
          }
        : null,
      costEstimate: cost
        ? {
            avgInputTokens: card.avgInputTokens,
            avgOutputTokens: card.avgOutputTokens,
            monthlyRequests: card.monthlyRequests,
            perRequestUsd: Number(cost.perRequestUsd.toFixed(6)),
            monthlyTotalUsd: Number(cost.monthlyTotalUsd.toFixed(2)),
            monthlyCacheSavingsUsd: Number(cost.monthlySavingsUsd.toFixed(2)),
          }
        : null,
      guardrails: {
        liveCriticalIssues: criticalIssues,
        checklist: cardGuardrails.map((g) => {
          const tpl = g.templateId ? GUARDRAIL_TEMPLATES.find((t) => t.id === g.templateId) : undefined;
          return {
            id: g.templateId ?? g.id,
            title: tpl?.titleEn ?? g.customTitle ?? 'Custom Check',
            status: g.status,
            note: g.note,
          };
        }),
      },
    },
  };
}

export function exportWorkspaceAsBailoJson(workspace: WorkspaceData): string {
  const cards: BailoModelCardExport[] = [];
  for (const card of workspace.cards) {
    const project = workspace.projects.find((p) => p.id === card.projectId);
    if (!project) continue;
    cards.push(buildBailoCardExport(project, card, workspace.prompts, workspace.guardrails));
  }
  return JSON.stringify(
    {
      schemaVersion: 'bailo-compatible-bundle/v1',
      source: 'PromptLedger',
      inspiredBy: 'https://github.com/gchq/Bailo',
      exportedAt: new Date().toISOString(),
      modelCardCount: cards.length,
      modelCards: cards,
    },
    null,
    2,
  );
}
