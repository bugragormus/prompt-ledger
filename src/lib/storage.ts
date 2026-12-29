import { INITIAL_DEMO_DATA } from '../data/seed';
import { WorkspaceDataSchema, type WorkspaceData } from '../types/domain';

const STORAGE_KEY = 'prompt_ledger_workspace_v1';

export function loadWorkspace(): WorkspaceData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(INITIAL_DEMO_DATA);
    const parsed = WorkspaceDataSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) return structuredClone(INITIAL_DEMO_DATA);
    return parsed.data;
  } catch {
    return structuredClone(INITIAL_DEMO_DATA);
  }
}

export function saveWorkspace(data: WorkspaceData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors in restricted browsing modes.
  }
}

export function resetWorkspace(): WorkspaceData {
  const fresh = structuredClone(INITIAL_DEMO_DATA);
  saveWorkspace(fresh);
  return fresh;
}

export function exportWorkspaceJson(data: WorkspaceData): string {
  const payload: WorkspaceData = {
    ...data,
    version: 1,
    exportedAt: new Date().toISOString(),
  };
  return JSON.stringify(payload, null, 2);
}

export function parseImportWorkspaceJson(raw: string): { data?: WorkspaceData; error?: string } {
  try {
    const parsed = WorkspaceDataSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) {
      return { error: parsed.error.issues[0]?.message ?? 'Invalid JSON schema' };
    }
    return { data: parsed.data };
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Invalid JSON syntax' };
  }
}
