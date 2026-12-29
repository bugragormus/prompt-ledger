# Session Handoff (`docs/HANDOFF.md`)

> Update this file at the end of every session so the next agent/chat can pick up in seconds.

## Last Updated
2026-12-29

## Current State
- **Phase:** Live on Cloudflare Workers (`https://ledger.bugragormus.dev`).
- **GitHub Repo:** `https://github.com/bugragormus/prompt-ledger` (Public, MIT)
- **Cloudflare Resources:**
  - Worker: `prompt-ledger` (Version `80eecade-2c71-49b9-ae59-73e8ded848f2`, custom domain `ledger.bugragormus.dev`)
  - D1 Database: `prompt-ledger-db` (`EEUR`, `0001_init.sql` + `seed.sql` applied)
  - Secret configured: `SESSION_SECRET`
- **Remaining Owner Action:** Create GitHub OAuth App & add `GITHUB_CLIENT_ID` + `GITHUB_CLIENT_SECRET` with `wrangler secret put`.

## Exact Next Step
1. Owner creates GitHub OAuth App:
   - Homepage URL: `https://ledger.bugragormus.dev`
   - Authorization callback URL: `https://ledger.bugragormus.dev/api/auth/github/callback`
2. Owner runs:
   ```bash
   npx wrangler secret put GITHUB_CLIENT_ID
   npx wrangler secret put GITHUB_CLIENT_SECRET
   ```
3. Run full live E2E & visual QA pass (demo mode, Light/Dark, EN/TR, GitHub login, D1 CRUD, diff, cost calculator).
