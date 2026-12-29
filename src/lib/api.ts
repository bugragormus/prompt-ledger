import type { EvalStatus, FeatureCard, GuardrailStatus, WorkspaceData } from '../types/domain';

export interface AuthUser {
  id: string;
  username: string;
  displayName: string | null;
  avatarUrl: string | null;
}

export interface AuthMeResponse {
  user: AuthUser | null;
  authConfigured: boolean;
}

async function assertOk(res: Response, fallback: string): Promise<void> {
  if (res.ok) return;
  let detail = '';
  try {
    const body = (await res.json()) as { error?: unknown };
    if (typeof body.error === 'string') detail = body.error;
  } catch {
    // ignore non-JSON error body
  }
  throw new Error(detail ? `${fallback}: ${detail}` : `${fallback} (HTTP ${res.status})`);
}

export async function fetchAuthMe(): Promise<AuthMeResponse | null> {
  try {
    const res = await fetch('/api/auth/me', { credentials: 'include' });
    if (!res.ok) return null;
    return (await res.json()) as AuthMeResponse;
  } catch {
    return null;
  }
}

export async function apiLogout(): Promise<void> {
  const res = await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
  await assertOk(res, 'Logout failed');
}

export async function apiFetchWorkspace(): Promise<WorkspaceData> {
  const res = await fetch('/api/workspace', { credentials: 'include' });
  await assertOk(res, 'Failed to load workspace');
  return (await res.json()) as WorkspaceData;
}

export async function apiCreateProject(body: {
  id: string;
  name: string;
  slug: string;
  description: string;
  tags: string[];
}): Promise<void> {
  const res = await fetch('/api/projects', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  await assertOk(res, 'Failed to create project');
}

export async function apiDeleteProject(projectId: string): Promise<void> {
  const res = await fetch(`/api/projects/${encodeURIComponent(projectId)}`, {
    method: 'DELETE',
    credentials: 'include',
  });
  await assertOk(res, 'Failed to delete project');
}

export async function apiCreateCard(
  projectId: string,
  body: {
    id: string;
    modelId: string;
    name: string;
    slug: string;
    roleType: FeatureCard['roleType'];
    thinkingLevel: FeatureCard['thinkingLevel'];
    avgInputTokens: number;
    avgOutputTokens: number;
    monthlyRequests: number;
    ownerName: string;
  },
): Promise<void> {
  const res = await fetch(`/api/projects/${encodeURIComponent(projectId)}/cards`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  await assertOk(res, 'Failed to create card');
}

export async function apiPatchCard(cardId: string, patch: Partial<FeatureCard>): Promise<void> {
  const res = await fetch(`/api/cards/${encodeURIComponent(cardId)}`, {
    method: 'PATCH',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch),
  });
  await assertOk(res, 'Failed to save card changes');
}

export async function apiDeleteCard(cardId: string): Promise<void> {
  const res = await fetch(`/api/cards/${encodeURIComponent(cardId)}`, {
    method: 'DELETE',
    credentials: 'include',
  });
  await assertOk(res, 'Failed to delete card');
}

export async function apiCreatePrompt(
  cardId: string,
  body: {
    label: string;
    systemPrompt: string;
    userTemplate: string;
    changeNote: string;
    activate: boolean;
    evalStatus?: EvalStatus;
    evalScore?: number | null;
    evalNote?: string;
  },
): Promise<void> {
  const res = await fetch(`/api/cards/${encodeURIComponent(cardId)}/prompts`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  await assertOk(res, 'Failed to create prompt version');
}

export async function apiPatchPromptEval(
  promptId: string,
  body: { evalStatus: EvalStatus; evalScore: number | null; evalNote: string },
): Promise<void> {
  const res = await fetch(`/api/prompts/${encodeURIComponent(promptId)}`, {
    method: 'PATCH',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  await assertOk(res, 'Failed to update prompt eval');
}

export async function apiCreateCustomModel(body: {
  id: string;
  provider: string;
  displayName: string;
  inputPrice1m: number;
  outputPrice1m: number;
  maxContextTokens: number;
}): Promise<void> {
  const res = await fetch('/api/models', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  await assertOk(res, 'Failed to add custom model');
}

export async function apiDeleteCustomModel(modelId: string): Promise<void> {
  const res = await fetch(`/api/models/${encodeURIComponent(modelId)}`, {
    method: 'DELETE',
    credentials: 'include',
  });
  await assertOk(res, 'Failed to delete custom model');
}

export async function apiActivatePrompt(cardId: string, promptId: string): Promise<void> {
  const res = await fetch(
    `/api/cards/${encodeURIComponent(cardId)}/prompts/${encodeURIComponent(promptId)}/activate`,
    {
      method: 'POST',
      credentials: 'include',
    },
  );
  await assertOk(res, 'Failed to activate prompt version');
}

export async function apiPatchGuardrail(
  guardrailId: string,
  status: GuardrailStatus,
  note?: string,
): Promise<void> {
  const res = await fetch(`/api/guardrails/${encodeURIComponent(guardrailId)}`, {
    method: 'PATCH',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status, note }),
  });
  await assertOk(res, 'Failed to update guardrail');
}

export async function apiAddCustomGuardrail(cardId: string, customTitle: string): Promise<void> {
  const res = await fetch(`/api/cards/${encodeURIComponent(cardId)}/guardrails`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ customTitle }),
  });
  await assertOk(res, 'Failed to add custom guardrail');
}

export async function apiImportWorkspace(data: WorkspaceData): Promise<void> {
  const res = await fetch('/api/import', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  await assertOk(res, 'Failed to import workspace into cloud');
}
