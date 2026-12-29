export interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
  APP_URL: string;
  GITHUB_CLIENT_ID?: string;
  GITHUB_CLIENT_SECRET?: string;
  SESSION_SECRET?: string;
}

export interface SessionUser {
  id: string;
  username: string;
  displayName: string | null;
  avatarUrl: string | null;
}

export interface SessionPayload {
  user: SessionUser;
  exp: number;
}
