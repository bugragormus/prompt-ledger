import type { FeatureCard, GuardrailStatus, WorkspaceData } from '../types/domain';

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
  await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
}

export async function apiFetchWorkspace(): Promise<WorkspaceData | null> {
  const res = await fetch('/api/workspace', { credentials: 'include' });
  if (!res.ok) return null;
  return (await res.json()) as WorkspaceData;
}

export async function apiCreateProject(body: {
  id: string;
  name: string;
  slug: string;
  description: string;
  tags: string[];
}): Promise<void> {
  await fetch('/api/projects', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

export async function apiDeleteProject(projectId: string): Promise<void> {
  await fetch(`/api/projects/${encodeURIComponent(projectId)}`, {
    method: 'DELETE',
    credentials: 'include',
  });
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
  await fetch(`/api/projects/${encodeURIComponent(projectId)}/cards`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

export async function apiPatchCard(cardId: string, patch: Partial<FeatureCard>): Promise<void> {
  await fetch(`/api/cards/${encodeURIComponent(cardId)}`, {
    method: 'PATCH',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch),
  });
}

export async function apiDeleteCard(cardId: string): Promise<void> {
  await fetch(`/api/cards/${encodeURIComponent(cardId)}`, {
    method: 'DELETE',
    credentials: 'include',
  });
}

export async function apiCreatePrompt(
  cardId: string,
  body: { label: string; systemPrompt: string; userTemplate: string; changeNote: string; activate: boolean },
): Promise<void> {
  await fetch(`/api/cards/${encodeURIComponent(cardId)}/prompts`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

export async function apiActivatePrompt(cardId: string, promptId: string): Promise<void> {
  await fetch(`/api/cards/${encodeURIComponent(cardId)}/prompts/${encodeURIComponent(promptId)}/activate`, {
    method: 'POST',
    credentials: 'include',
  });
}

export async function apiPatchGuardrail(guardrailId: string, status: GuardrailStatus, note?: string): Promise<void> {
  await fetch(`/api/guardrails/${encodeURIComponent(guardrailId)}`, {
    method: 'PATCH',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status, note }),
  });
}

export async function apiAddCustomGuardrail(cardId: string, customTitle: string): Promise<void> {
  await fetch(`/api/cards/${encodeURIComponent(cardId)}/guardrails`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ customTitle }),
  });
}
