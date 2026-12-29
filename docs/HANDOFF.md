# Session Handoff (`docs/HANDOFF.md`)

> Update this file at the end of every session so the next agent/chat can pick up in seconds.

## Last Updated
2026-12-29

## Current State
- **Phase:** Phases 0–4 code complete (Frontend + Cloudflare Worker + D1 schema + GitHub OAuth ready).
- **GitHub Repo:** `https://github.com/bugragormus/prompt-ledger` (Public, MIT)
- **Live Domain Target:** `https://ledger.bugragormus.dev`
- **Verification:**
  - `npm run typecheck` (frontend + `tsconfig.worker.json`) → pass (0 errors)
  - `npm run build` → pass (`dist/` built in ~1.4s)
  - Full visual & live E2E test pass deferred by owner until after Phase 5 setup/deploy.

## Exact Next Step (Phase 5 — Cloudflare Provision & Deploy)
1. Create remote D1 database: `npx wrangler d1 create prompt-ledger-db` and paste `database_id` into `wrangler.jsonc`.
2. Apply remote schema & seed:
   ```bash
   npm run cf:db:migrate:remote
   npm run cf:db:seed:remote
   ```
3. Set secrets (when GitHub OAuth App is created with callback `https://ledger.bugragormus.dev/api/auth/github/callback`):
   ```bash
   npx wrangler secret put GITHUB_CLIENT_ID
   npx wrangler secret put GITHUB_CLIENT_SECRET
   npx wrangler secret put SESSION_SECRET
   ```
4. Bind custom domain route `ledger.bugragormus.dev` in Cloudflare & run `npm run cf:deploy`.
5. Run full visual + functional + E2E QA pass (EN/TR, Light/Dark, GitHub login, D1 CRUD, diff, cost calculator).
