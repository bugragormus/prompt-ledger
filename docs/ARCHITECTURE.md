# Architecture (`docs/ARCHITECTURE.md`)

## 1. High-Level Topology

Everything runs on **Cloudflare** under a single domain (`ledger.bugragormus.dev`) — zero cold starts, \$0 free tier, no external Supabase project slot needed.

```text
Browser (React 19 SPA + Tailwind v4)
   │
   ├── Static Assets (HTML/JS/CSS) ──► Cloudflare Workers Static Assets
   │
   └── /api/* (JSON + HttpOnly Cookie) ──► Cloudflare Worker (Hono)
                                              │
                                              ├── Cloudflare D1 (SQLite)
                                              └── GitHub OAuth (token exchange)
```

### Dual Data Mode (Frontend Repository Layer)
The UI reads/writes through a clean storage interface (`src/lib/store/`):
1. **Demo / Sandbox Mode (no login):** Reads bundled/seeded demo data + persists user tweaks in `localStorage`. Works immediately on `npm run dev` and for portfolio visitors.
2. **Authenticated Mode (GitHub login):** Talks to `/api/*` backed by Cloudflare D1. Strict `owner_id` authorization on every write route.

## 2. D1 (SQLite) Schema

```sql
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  github_id TEXT UNIQUE NOT NULL,
  username TEXT NOT NULL,
  display_name TEXT,
  avatar_url TEXT,
  locale TEXT NOT NULL DEFAULT 'en',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS projects (
  id TEXT PRIMARY KEY,
  owner_id TEXT,
  name TEXT NOT NULL,
  slug TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  tags_json TEXT NOT NULL DEFAULT '[]',
  is_demo INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE,
  UNIQUE(owner_id, slug)
);

CREATE TABLE IF NOT EXISTS model_catalog (
  id TEXT PRIMARY KEY,
  provider TEXT NOT NULL,
  display_name TEXT NOT NULL,
  role_hint TEXT NOT NULL,
  default_thinking TEXT NOT NULL,
  supported_thinking_json TEXT NOT NULL,
  max_context_tokens INTEGER NOT NULL,
  max_output_tokens INTEGER NOT NULL,
  input_price_1m REAL NOT NULL,
  output_price_1m REAL NOT NULL,
  cached_input_price_1m REAL,
  cache_min_tokens INTEGER,
  notes_en TEXT NOT NULL DEFAULT '',
  notes_tr TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS feature_cards (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL,
  model_id TEXT NOT NULL,
  name TEXT NOT NULL,
  slug TEXT NOT NULL,
  role_type TEXT NOT NULL DEFAULT 'worker',
  thinking_level TEXT NOT NULL DEFAULT 'HIGH',
  status TEXT NOT NULL DEFAULT 'draft',
  cache_enabled INTEGER NOT NULL DEFAULT 0,
  structured_output INTEGER NOT NULL DEFAULT 1,
  store_enabled INTEGER NOT NULL DEFAULT 1,
  uses_parallel_tools INTEGER NOT NULL DEFAULT 0,
  avg_input_tokens INTEGER NOT NULL DEFAULT 4000,
  avg_output_tokens INTEGER NOT NULL DEFAULT 1000,
  monthly_requests INTEGER NOT NULL DEFAULT 10000,
  cache_hit_rate REAL NOT NULL DEFAULT 0.0,
  owner_name TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
  FOREIGN KEY (model_id) REFERENCES model_catalog(id),
  UNIQUE(project_id, slug)
);

CREATE TABLE IF NOT EXISTS prompt_versions (
  id TEXT PRIMARY KEY,
  feature_card_id TEXT NOT NULL,
  version_number INTEGER NOT NULL,
  label TEXT NOT NULL,
  system_prompt TEXT NOT NULL,
  user_template TEXT NOT NULL DEFAULT '',
  change_note TEXT NOT NULL DEFAULT '',
  is_active INTEGER NOT NULL DEFAULT 0,
  created_by TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (feature_card_id) REFERENCES feature_cards(id) ON DELETE CASCADE,
  UNIQUE(feature_card_id, version_number)
);

CREATE TABLE IF NOT EXISTS guardrail_templates (
  id TEXT PRIMARY KEY,
  category TEXT NOT NULL,
  severity TEXT NOT NULL,
  title_en TEXT NOT NULL,
  title_tr TEXT NOT NULL,
  description_en TEXT NOT NULL,
  description_tr TEXT NOT NULL,
  applies_to_models_json TEXT NOT NULL DEFAULT '[]'
);

CREATE TABLE IF NOT EXISTS feature_guardrails (
  id TEXT PRIMARY KEY,
  feature_card_id TEXT NOT NULL,
  template_id TEXT,
  custom_title TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  note TEXT NOT NULL DEFAULT '',
  checked_at TEXT,
  FOREIGN KEY (feature_card_id) REFERENCES feature_cards(id) ON DELETE CASCADE,
  FOREIGN KEY (template_id) REFERENCES guardrail_templates(id) ON DELETE SET NULL
);
```

## 3. API Routes (Hono Worker)

- `GET  /api/health` — Service + D1 health check
- `GET  /api/auth/me` — Current authenticated user or `null`
- `GET  /api/auth/github` — Redirect to GitHub OAuth
- `GET  /api/auth/github/callback` — Exchange code, upsert user, set signed `HttpOnly` cookie
- `POST /api/auth/logout` — Clear session cookie
- `GET  /api/models` — List `model_catalog`
- `GET  /api/demo` — Public read-only demo projects + cards + prompts + guardrails
- `GET  /api/projects` — List current user's projects *(auth)*
- `POST /api/projects` — Create project *(auth)*
- `PATCH /api/projects/:id` / `DELETE /api/projects/:id` *(auth + owner check)*
- `POST /api/projects/:id/cards` — Create feature card *(auth + owner check)*
- `PATCH /api/cards/:id` / `DELETE /api/cards/:id` *(auth + owner check)*
- `POST /api/cards/:id/prompts` — Create prompt version *(auth + owner check)*
- `POST /api/cards/:id/prompts/:promptId/activate` — Switch active version *(auth + owner check)*
- `PATCH /api/guardrails/:id` — Update check status/note *(auth + owner check)*
- `POST /api/cards/:id/guardrails` — Add custom guardrail *(auth + owner check)*
- `POST /api/import` — Import validated JSON workspace *(auth)*

## 4. Environment Variables & Secrets (Never Commit)

Local development uses `.dev.vars` (gitignored); production uses `wrangler secret put`:
- `GITHUB_CLIENT_ID`
- `GITHUB_CLIENT_SECRET`
- `SESSION_SECRET` (32+ byte random string for HMAC-SHA256 cookie signing)
- `APP_URL` (`https://ledger.bugragormus.dev` in prod)
