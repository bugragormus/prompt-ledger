import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { GUARDRAIL_TEMPLATES, MODEL_CATALOG } from '../data/seed';
import { slugify } from '../lib/rules';
import { loadWorkspace, resetWorkspace, saveWorkspace } from '../lib/storage';
import type {
  FeatureCard,
  FeatureGuardrail,
  GuardrailStatus,
  Project,
  PromptVersion,
  RoleType,
  ThinkingLevel,
  WorkspaceData,
} from '../types/domain';

interface CreateProjectInput {
  name: string;
  description: string;
  tags: string[];
}

interface CreateCardInput {
  projectId: string;
  name: string;
  modelId: string;
  roleType: RoleType;
  thinkingLevel: ThinkingLevel;
  avgInputTokens: number;
  avgOutputTokens: number;
  monthlyRequests: number;
  ownerName: string;
}

interface CreatePromptInput {
  featureCardId: string;
  label: string;
  systemPrompt: string;
  userTemplate: string;
  changeNote: string;
  activate?: boolean;
}

interface WorkspaceContextValue {
  data: WorkspaceData;
  createProject: (input: CreateProjectInput) => Project;
  deleteProject: (projectId: string) => void;
  createCard: (input: CreateCardInput) => FeatureCard;
  updateCard: (cardId: string, patch: Partial<FeatureCard>) => void;
  deleteCard: (cardId: string) => void;
  createPromptVersion: (input: CreatePromptInput) => PromptVersion;
  activatePromptVersion: (cardId: string, promptId: string) => void;
  updateGuardrail: (guardrailId: string, status: GuardrailStatus, note?: string) => void;
  addCustomGuardrail: (cardId: string, title: string) => void;
  importWorkspace: (next: WorkspaceData) => void;
  resetDemo: () => void;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

function uniqueSlug(existingSlugs: string[], base: string): string {
  const s = slugify(base);
  if (!existingSlugs.includes(s)) return s;
  let i = 2;
  while (existingSlugs.includes(`${s}-${i}`)) i += 1;
  return `${s}-${i}`;
}

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<WorkspaceData>(() => loadWorkspace());

  useEffect(() => {
    saveWorkspace(data);
  }, [data]);

  const createProject = useCallback((input: CreateProjectInput): Project => {
    const now = new Date().toISOString();
    const project: Project = {
      id: `proj-${crypto.randomUUID().slice(0, 8)}`,
      name: input.name.trim(),
      slug: uniqueSlug(
        data.projects.map((p) => p.slug),
        input.name,
      ),
      description: input.description.trim(),
      tags: input.tags,
      isDemo: false,
      createdAt: now,
      updatedAt: now,
    };
    setData((prev) => ({
      ...prev,
      projects: [project, ...prev.projects],
    }));
    return project;
  }, [data.projects]);

  const deleteProject = useCallback((projectId: string) => {
    setData((prev) => {
      const cardIds = new Set(prev.cards.filter((c) => c.projectId === projectId).map((c) => c.id));
      return {
        ...prev,
        projects: prev.projects.filter((p) => p.id !== projectId),
        cards: prev.cards.filter((c) => c.projectId !== projectId),
        prompts: prev.prompts.filter((p) => !cardIds.has(p.featureCardId)),
        guardrails: prev.guardrails.filter((g) => !cardIds.has(g.featureCardId)),
      };
    });
  }, []);

  const createCard = useCallback((input: CreateCardInput): FeatureCard => {
    const now = new Date().toISOString();
    const projectCards = data.cards.filter((c) => c.projectId === input.projectId);
    const card: FeatureCard = {
      id: `card-${crypto.randomUUID().slice(0, 8)}`,
      projectId: input.projectId,
      modelId: input.modelId,
      name: input.name.trim(),
      slug: uniqueSlug(
        projectCards.map((c) => c.slug),
        input.name,
      ),
      roleType: input.roleType,
      thinkingLevel: input.thinkingLevel,
      usesThinkingBudget: false,
      status: 'draft',
      cacheEnabled: false,
      structuredOutput: true,
      storeEnabled: input.roleType === 'planner',
      usesParallelTools: false,
      usesContinuation: false,
      avgInputTokens: Math.max(0, input.avgInputTokens),
      avgOutputTokens: Math.max(0, input.avgOutputTokens),
      monthlyRequests: Math.max(0, input.monthlyRequests),
      cacheHitRate: 0,
      ownerName: input.ownerName.trim() || 'Solo Dev',
      notes: '',
      updatedAt: now,
    };

    const initialPrompt: PromptVersion = {
      id: `pmt-${crypto.randomUUID().slice(0, 8)}`,
      featureCardId: card.id,
      versionNumber: 1,
      label: 'v1-initial',
      systemPrompt: `You are responsible for: ${card.name}.\nFollow the instructions strictly and return structured output.`,
      userTemplate: '{{input}}',
      changeNote: 'Initial prompt created with card.',
      isActive: true,
      createdAt: now,
    };

    const model = MODEL_CATALOG.find((m) => m.id === card.modelId);
    const relevantTemplates = GUARDRAIL_TEMPLATES.filter(
      (t) => t.appliesToModels.length === 0 || (model && t.appliesToModels.includes(model.id)),
    ).slice(0, 3);

    const starterGuardrails: FeatureGuardrail[] = relevantTemplates.map((tpl) => ({
      id: `gr-${crypto.randomUUID().slice(0, 8)}`,
      featureCardId: card.id,
      templateId: tpl.id,
      customTitle: null,
      status: 'pending',
      note: '',
      checkedAt: null,
    }));

    setData((prev) => ({
      ...prev,
      cards: [card, ...prev.cards],
      prompts: [...prev.prompts, initialPrompt],
      guardrails: [...prev.guardrails, ...starterGuardrails],
    }));

    return card;
  }, [data.cards]);

  const updateCard = useCallback((cardId: string, patch: Partial<FeatureCard>) => {
    const now = new Date().toISOString();
    setData((prev) => ({
      ...prev,
      cards: prev.cards.map((c) => (c.id === cardId ? { ...c, ...patch, updatedAt: now } : c)),
    }));
  }, []);

  const deleteCard = useCallback((cardId: string) => {
    setData((prev) => ({
      ...prev,
      cards: prev.cards.filter((c) => c.id !== cardId),
      prompts: prev.prompts.filter((p) => p.featureCardId !== cardId),
      guardrails: prev.guardrails.filter((g) => g.featureCardId !== cardId),
    }));
  }, []);

  const createPromptVersion = useCallback(
    (input: CreatePromptInput): PromptVersion => {
      const existing = data.prompts.filter((p) => p.featureCardId === input.featureCardId);
      const nextVersion = existing.reduce((max, p) => Math.max(max, p.versionNumber), 0) + 1;
      const now = new Date().toISOString();
      const shouldActivate = input.activate !== false;

      const prompt: PromptVersion = {
        id: `pmt-${crypto.randomUUID().slice(0, 8)}`,
        featureCardId: input.featureCardId,
        versionNumber: nextVersion,
        label: input.label.trim() || `v${nextVersion}`,
        systemPrompt: input.systemPrompt,
        userTemplate: input.userTemplate,
        changeNote: input.changeNote.trim(),
        isActive: shouldActivate,
        createdAt: now,
      };

      setData((prev) => ({
        ...prev,
        prompts: [
          ...prev.prompts.map((p) =>
            shouldActivate && p.featureCardId === input.featureCardId ? { ...p, isActive: false } : p,
          ),
          prompt,
        ],
        cards: prev.cards.map((c) => (c.id === input.featureCardId ? { ...c, updatedAt: now } : c)),
      }));

      return prompt;
    },
    [data.prompts],
  );

  const activatePromptVersion = useCallback((cardId: string, promptId: string) => {
    const now = new Date().toISOString();
    setData((prev) => ({
      ...prev,
      prompts: prev.prompts.map((p) =>
        p.featureCardId === cardId ? { ...p, isActive: p.id === promptId } : p,
      ),
      cards: prev.cards.map((c) => (c.id === cardId ? { ...c, updatedAt: now } : c)),
    }));
  }, []);

  const updateGuardrail = useCallback((guardrailId: string, status: GuardrailStatus, note?: string) => {
    const now = new Date().toISOString();
    setData((prev) => ({
      ...prev,
      guardrails: prev.guardrails.map((g) =>
        g.id === guardrailId
          ? {
              ...g,
              status,
              note: note !== undefined ? note : g.note,
              checkedAt: status === 'pending' ? null : now,
            }
          : g,
      ),
    }));
  }, []);

  const addCustomGuardrail = useCallback((cardId: string, title: string) => {
    const clean = title.trim();
    if (!clean) return;
    const item: FeatureGuardrail = {
      id: `gr-${crypto.randomUUID().slice(0, 8)}`,
      featureCardId: cardId,
      templateId: null,
      customTitle: clean,
      status: 'pending',
      note: '',
      checkedAt: null,
    };
    setData((prev) => ({
      ...prev,
      guardrails: [...prev.guardrails, item],
    }));
  }, []);

  const importWorkspace = useCallback((next: WorkspaceData) => {
    setData(next);
  }, []);

  const resetDemo = useCallback(() => {
    setData(resetWorkspace());
  }, []);

  const value = useMemo<WorkspaceContextValue>(
    () => ({
      data,
      createProject,
      deleteProject,
      createCard,
      updateCard,
      deleteCard,
      createPromptVersion,
      activatePromptVersion,
      updateGuardrail,
      addCustomGuardrail,
      importWorkspace,
      resetDemo,
    }),
    [
      data,
      createProject,
      deleteProject,
      createCard,
      updateCard,
      deleteCard,
      createPromptVersion,
      activatePromptVersion,
      updateGuardrail,
      addCustomGuardrail,
      importWorkspace,
      resetDemo,
    ],
  );

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error('useWorkspace must be used within WorkspaceProvider');
  return ctx;
}
