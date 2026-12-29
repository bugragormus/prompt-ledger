# Session Handoff (`docs/HANDOFF.md`)

> Update this file at the end of every session so the next agent/chat can pick up in seconds.

## Last Updated
2026-12-29

## Current State
- **Phase:** Phase 0 — Foundation & Documentation
- **GitHub Repo:** `https://github.com/bugragormus/prompt-ledger` (Public, created)
- **Live Domain Target:** `https://ledger.bugragormus.dev`
- **Architecture Locked:** Cloudflare Workers Static Assets + Hono API + **Cloudflare D1 (SQLite)** + GitHub OAuth (Supabase skipped due to free-tier project slot limit).
- **Documentation:** Core `.md` files created (`AGENTS.md`, `README.md`, `docs/SPEC.md`, `docs/ARCHITECTURE.md`, `docs/DESIGN_SYSTEM.md`, `docs/DECISIONS.md`, `docs/TASKS.md`, `docs/HANDOFF.md`, `CONTRIBUTING.md`, `LICENSE`).

## Exact Next Step
1. Scaffold Vite + React 19 + TypeScript + Tailwind CSS v4 inside `/Users/bugragormus/Desktop/business/Bailo`.
2. Commit and push Phase 0 to `origin main`.
3. Begin **Phase 1** (design tokens, EN/TR i18n, layout shell) — optionally inspect `bugragormus.dev` / `oncue` / `indistock` / `taketrace` visually before locking final CSS tokens.

## Open Questions / Notes
- Need GitHub OAuth App credentials (`GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`) only when entering **Phase 4** (demo/sandbox mode works without them).
- Cloudflare D1 database binding and DNS route for `ledger.bugragormus.dev` will be configured in **Phase 4 / Phase 5**.
