# Session Handoff (`docs/HANDOFF.md`)

> Update this file at the end of every session so the next agent/chat can pick up in seconds.

## Last Updated
2026-12-29

## Current State
- **Phase:** Phases 0–3 complete (frontend SPA + demo/sandbox mode working locally).
- **GitHub Repo:** `https://github.com/bugragormus/prompt-ledger` (Public, MIT)
- **Live Domain Target:** `https://ledger.bugragormus.dev`
- **Verification:**
  - `npm run typecheck` → pass (0 errors)
  - `npm run test` → 9/9 passing (`src/lib/rules.test.ts`)
  - `npm run build` → pass (`dist/` built in ~1.4s)
- **What's Working:**
  - Zero-login demo workspace with 2 projects, 5 AI feature cards, versioned prompts, and an intentional HTTP 400 demo warning (`gemini-4-carbon` + `XHIGH`).
  - Full CRUD in `localStorage` sandbox mode (Projects, Feature Cards, Prompt Versions, Custom Guardrails).
  - Unified & Side-by-Side prompt diff viewer + one-click Activate.
  - Live Gemini 4 HTTP 400 rule evaluator & cost calculator with cache savings simulation + Recharts comparison charts.
  - Type-safe EN (primary) / TR (secondary) switching & crisp Light/Dark mode.
  - JSON Export/Import & Reset Demo.

## Exact Next Step
1. Start local dev server (`npm run dev`) and inspect UI visually in browser (Light/Dark, EN/TR, mobile width). Optionally refine tokens to match `bugragormus.dev` / `oncue` / `indistock` / `taketrace`.
2. Enter **Phase 4**: create Cloudflare D1 schema (`migrations/0001_init.sql`), `wrangler.jsonc`, Hono Worker API (`/api/*`), and GitHub OAuth.
3. Enter **Phase 5**: deploy to `ledger.bugragormus.dev` via Cloudflare Workers and verify live.

## Open Questions / Notes
- GitHub OAuth App (`GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`) will be needed when wiring Phase 4 auth.
- Note: `recharts` 2.x emits a benign deprecation warning during `npm install` and produces an 836 kB main bundle; consider code-splitting charts with `React.lazy` in Phase 5.
