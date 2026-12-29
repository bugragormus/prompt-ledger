import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { GUARDRAIL_TEMPLATES, INITIAL_DEMO_DATA, MODEL_CATALOG } from '../data/seed';
import {
  apiActivatePrompt,
  apiAddCustomGuardrail,
  apiCreateCard,
  apiCreateCustomModel,
  apiCreateProject,
  apiCreatePrompt,
  apiDeleteCard,
  apiDeleteCustomModel,
  apiDeleteProject,
  apiFetchWorkspace,
  apiImportWorkspace,
  apiLogout,
  apiPatchCard,
  apiPatchGuardrail,
  apiPatchPromptEval,
  fetchAuthMe,
  type AuthUser,
} from '../lib/api';
import { slugify } from '../lib/rules';
import { loadWorkspace, resetWorkspace, saveWorkspace } from '../lib/storage';
import type {
  EvalStatus,
  FeatureCard,
  FeatureGuardrail,
  GuardrailStatus,
  ModelSpec,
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
  evalStatus?: EvalStatus;
  evalScore?: number | null;
  evalNote?: string;
}

interface CreateCustomModelInput {
  id: string;
  provider: string;
  displayName: string;
  inputPrice1m: number;
  outputPrice1m: number;
  maxContextTokens: number;
}

export interface SyncToast {
  type: 'error' | 'info';
  message: string;
}

interface WorkspaceContextValue {
  data: WorkspaceData;
  allModels: ModelSpec[];
  user: AuthUser | null;
  authConfigured: boolean;
  isCloudMode: boolean;
  syncToast: SyncToast | null;
  dismissToast: () => void;
  importDemoToCloud: () => Promise<void>;
  signOut: () => Promise<void>;
  createProject: (input: CreateProjectInput) => Project;
  deleteProject: (projectId: string) => void;
  createCard: (input: CreateCardInput) => FeatureCard;
  updateCard: (cardId: string, patch: Partial<FeatureCard>) => void;
  deleteCard: (cardId: string) => void;
  createPromptVersion: (input: CreatePromptInput) => PromptVersion;
  updatePromptEval: (promptId: string, patch: { evalStatus: EvalStatus; evalScore: number | null; evalNote: string }) => void;
  activatePromptVersion: (cardId: string, promptId: string) => void;
  updateGuardrail: (guardrailId: string, status: GuardrailStatus, note?: string) => void;
  addCustomGuardrail: (cardId: string, title: string) => void;
  addCustomModel: (input: CreateCustomModelInput) => void;
  deleteCustomModel: (modelId: string) => void;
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
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authConfigured, setAuthConfigured] = useState(false);
  const [syncToast, setSyncToast] = useState<SyncToast | null>(null);

  const isCloudMode = Boolean(user);

  const dismissToast = useCallback(() => setSyncToast(null), []);

  const reportSyncError = useCallback((err: unknown) => {
    const message = err instanceof Error ? err.message : 'Cloud sync failed';
    setSyncToast({ type: 'error', message });
  }, []);

  const runSync = useCallback(
    (task: Promise<void>) => {
      void task.catch(reportSyncError);
    },
    [reportSyncError],
  );

  useEffect(() => {
    let active = true;
    (async () => {
      const me = await fetchAuthMe();
      if (!active || !me) return;
      setAuthConfigured(me.authConfigured);
      if (me.user) {
        setUser(me.user);
        try {
          const cloud = await apiFetchWorkspace();
          if (active) setData(cloud);
        } catch (err) {
          if (active) reportSyncError(err);
        }
      }
    })();
    return () => {
      active = false;
    };
  }, [reportSyncError]);

  useEffect(() => {
    if (!isCloudMode) saveWorkspace(data);
  }, [data, isCloudMode]);

  const signOut = useCallback(async () => {
    try {
      await apiLogout();
    } catch (err) {
      reportSyncError(err);
    }
    setUser(null);
    setData(loadWorkspace());
  }, [reportSyncError]);

  const importDemoToCloud = useCallback(async () => {
    try {
      await apiImportWorkspace(INITIAL_DEMO_DATA);
      const fresh = await apiFetchWorkspace();
      setData(fresh);
      setSyncToast({ type: 'info', message: 'Demo projects imported to D1 cloud.' });
    } catch (err) {
      reportSyncError(err);
      throw err;
    }
  }, [reportSyncError]);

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
    if (isCloudMode) {
      runSync(
        apiCreateProject({
          id: project.id,
          name: project.name,
          slug: project.slug,
          description: project.description,
          tags: project.tags,
        }),
      );
    }
    return project;
  }, [data.projects, isCloudMode, runSync]);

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
    if (isCloudMode) runSync(apiDeleteProject(projectId));
  }, [isCloudMode, runSync]);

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
      evalStatus: 'untested',
      evalScore: null,
      evalNote: '',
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
    if (isCloudMode) {
      runSync(
        apiCreateCard(card.projectId, {
          id: card.id,
          modelId: card.modelId,
          name: card.name,
          slug: card.slug,
          roleType: card.roleType,
          thinkingLevel: card.thinkingLevel,
          avgInputTokens: card.avgInputTokens,
          avgOutputTokens: card.avgOutputTokens,
          monthlyRequests: card.monthlyRequests,
          ownerName: card.ownerName,
        }),
      );
    }

    return card;
  }, [data.cards, isCloudMode, runSync]);

  const updateCard = useCallback((cardId: string, patch: Partial<FeatureCard>) => {
    const now = new Date().toISOString();
    setData((prev) => ({
      ...prev,
      cards: prev.cards.map((c) => (c.id === cardId ? { ...c, ...patch, updatedAt: now } : c)),
    }));
    if (isCloudMode) runSync(apiPatchCard(cardId, patch));
  }, [isCloudMode, runSync]);

  const deleteCard = useCallback((cardId: string) => {
    setData((prev) => ({
      ...prev,
      cards: prev.cards.filter((c) => c.id !== cardId),
      prompts: prev.prompts.filter((p) => p.featureCardId !== cardId),
      guardrails: prev.guardrails.filter((g) => g.featureCardId !== cardId),
    }));
    if (isCloudMode) runSync(apiDeleteCard(cardId));
  }, [isCloudMode, runSync]);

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
        evalStatus: input.evalStatus ?? 'untested',
        evalScore: input.evalScore ?? null,
        evalNote: input.evalNote?.trim() ?? '',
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
      if (isCloudMode) {
        runSync(
          apiCreatePrompt(input.featureCardId, {
            label: prompt.label,
            systemPrompt: prompt.systemPrompt,
            userTemplate: prompt.userTemplate,
            changeNote: prompt.changeNote,
            activate: shouldActivate,
            evalStatus: prompt.evalStatus,
            evalScore: prompt.evalScore,
            evalNote: prompt.evalNote,
          }),
        );
      }

      return prompt;
    },
    [data.prompts, isCloudMode, runSync],
  );

  const updatePromptEval = useCallback(
    (promptId: string, patch: { evalStatus: EvalStatus; evalScore: number | null; evalNote: string }) => {
      setData((prev) => ({
        ...prev,
        prompts: prev.prompts.map((p) => (p.id === promptId ? { ...p, ...patch } : p)),
      }));
      if (isCloudMode) runSync(apiPatchPromptEval(promptId, patch));
    },
    [isCloudMode, runSync],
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
    if (isCloudMode) runSync(apiActivatePrompt(cardId, promptId));
  }, [isCloudMode, runSync]);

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
    if (isCloudMode) runSync(apiPatchGuardrail(guardrailId, status, note));
  }, [isCloudMode, runSync]);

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
    if (isCloudMode) runSync(apiAddCustomGuardrail(cardId, clean));
  }, [isCloudMode, runSync]);

  const importWorkspace = useCallback(
    (next: WorkspaceData) => {
      if (isCloudMode) {
        runSync(
          (async () => {
            await apiImportWorkspace(next);
            const fresh = await apiFetchWorkspace();
            setData(fresh);
          })(),
        );
      } else {
        setData(next);
      }
    },
    [isCloudMode, runSync],
  );

  const resetDemo = useCallback(() => {
    setData(resetWorkspace());
  }, []);

  const allModels = useMemo<ModelSpec[]>(() => {
    const custom = data.customModels ?? [];
    const builtInIds = new Set(MODEL_CATALOG.map((m) => m.id));
    return [...MODEL_CATALOG, ...custom.filter((m) => !builtInIds.has(m.id))];
  }, [data.customModels]);

  const addCustomModel = useCallback(
    (input: CreateCustomModelInput) => {
      const cleanId = input.id.trim().toLowerCase().replace(/[^a-z0-9._-]/g, '-');
      if (!cleanId) return;
      const spec: ModelSpec = {
        id: cleanId,
        provider: input.provider.trim().toLowerCase() || 'custom',
        displayName: input.displayName.trim() || cleanId,
        roleHint: 'custom',
        defaultThinking: 'MEDIUM',
        supportedThinkingLevels: ['LOW', 'MEDIUM', 'HIGH'],
        maxContextTokens: Math.max(1024, input.maxContextTokens),
        maxOutputTokens: 16384,
        inputPrice1m: Math.max(0, input.inputPrice1m),
        outputPrice1m: Math.max(0, input.outputPrice1m),
        cachedInputPrice1m: null,
        cacheMinTokens: null,
        notesEn: 'Custom model added by workspace owner.',
        notesTr: 'Çalışma alanı sahibi tarafından eklenen özel model.',
        isCustom: true,
      };
      setData((prev) => ({
        ...prev,
        customModels: [...(prev.customModels ?? []).filter((m) => m.id !== cleanId), spec],
      }));
      if (isCloudMode) {
        runSync(
          apiCreateCustomModel({
            id: spec.id,
            provider: spec.provider,
            displayName: spec.displayName,
            inputPrice1m: spec.inputPrice1m,
            outputPrice1m: spec.outputPrice1m,
            maxContextTokens: spec.maxContextTokens,
          }),
        );
      }
    },
    [isCloudMode, runSync],
  );

  const deleteCustomModel = useCallback(
    (modelId: string) => {
      setData((prev) => ({
        ...prev,
        customModels: (prev.customModels ?? []).filter((m) => m.id !== modelId),
      }));
      if (isCloudMode) runSync(apiDeleteCustomModel(modelId));
    },
    [isCloudMode, runSync],
  );

  const value = useMemo<WorkspaceContextValue>(
    () => ({
      data,
      allModels,
      user,
      authConfigured,
      isCloudMode,
      syncToast,
      dismissToast,
      importDemoToCloud,
      signOut,
      createProject,
      deleteProject,
      createCard,
      updateCard,
      deleteCard,
      createPromptVersion,
      updatePromptEval,
      activatePromptVersion,
      updateGuardrail,
      addCustomGuardrail,
      addCustomModel,
      deleteCustomModel,
      importWorkspace,
      resetDemo,
    }),
    [
      data,
      allModels,
      user,
      authConfigured,
      isCloudMode,
      syncToast,
      dismissToast,
      importDemoToCloud,
      signOut,
      createProject,
      deleteProject,
      createCard,
      updateCard,
      deleteCard,
      createPromptVersion,
      updatePromptEval,
      activatePromptVersion,
      updateGuardrail,
      addCustomGuardrail,
      addCustomModel,
      deleteCustomModel,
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
