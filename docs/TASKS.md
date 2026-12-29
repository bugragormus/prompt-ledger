# Tasks (`docs/TASKS.md`)

Legend: `[ ]` pending · `[/]` in progress · `[x]` done

## Phase 0 — Foundation & Documentation
- [x] Plan v1 architecture, data model, screens, design system, and open-source strategy
- [x] Update DB/Auth decision from Supabase to Cloudflare D1 + Hono Worker
- [x] Create public GitHub repo (`bugragormus/prompt-ledger`)
- [x] Write comprehensive `.md` documentation (`AGENTS.md`, `README.md`, `docs/*`, `CONTRIBUTING.md`, `LICENSE`)
- [x] Scaffold Vite + React 19 + TypeScript + Tailwind v4 project
- [x] Initial commit & push to `main`

## Phase 1 — Design System, Layout & i18n
- [x] Implement Light/Dark CSS variable theme + toggle (zero-slop tokens, IBM Plex Sans + JetBrains Mono)
- [x] Implement type-safe EN (primary) / TR (secondary) i18n provider + header switcher
- [x] Build clean app shell (top bar, sidebar, mobile drawer, breadcrumbs, auth status)
- [ ] Visually calibrate tokens against `bugragormus.dev` / `oncue` / `indistock` / `taketrace`

## Phase 2 — Core Domain, Seed Data & Rules
- [x] Define TypeScript types & `zod` schemas for Project, FeatureCard, PromptVersion, Guardrail, ModelCatalog
- [x] Seed Gemini 4 models (`neon`, `hydrogen`, `carbon`) + HTTP 400 guardrail templates
- [x] Build live guardrail / HTTP 400 rule evaluator + cost calculator utilities
- [x] Build realistic demo dataset (2 projects, 5 feature cards, versioned prompts, 1 intentional HTTP 400 risk)
- [x] Implement `localStorage` sandbox repository layer + JSON Export/Import

## Phase 3 — UI Screens
- [x] Dashboard overview (`/`) with KPI strip, projects, open risks, Create Project modal
- [x] Project detail registry (`/projects/:slug`) with table/card toggle, filters & Create Card modal
- [x] Feature Card detail (`/projects/:slug/cards/:cardSlug`)
  - [x] Overview & Config (with live HTTP 400 banner & flags)
  - [x] Prompts & Diff (unified / side-by-side + new version + one-click Activate)
  - [x] Guardrails Checklist (preset + custom items)
  - [x] Cost & Compare (monthly estimator + Recharts bar chart)
- [x] Global Model Matrix & 1M Token Cost Calculator (`/calculator`)
- [x] Settings (`/settings`) — EN/TR, Light/Dark, Export/Import JSON, Reset Demo

## Phase 4 — Cloudflare D1 & GitHub OAuth
- [x] Add `wrangler.jsonc` (observability + traces enabled, SPA static assets, D1 binding)
- [x] Write `migrations/0001_init.sql` & `migrations/seed.sql`
- [x] Build Hono Worker (`/api/*`) with `zod` validation & parameterized D1 queries
- [x] Implement GitHub OAuth + CSRF state cookie + HMAC-SHA256 `HttpOnly` session cookie
- [x] Wire frontend cloud sync API client (`src/lib/api.ts`) + auth button in `AppShell`

## Phase 5 — QA & Deployment
- [x] Unit tests (`vitest`) for cost calculator, guardrail rules, slugify, JSON round-trip (9/9 passing)
- [x] `npm run typecheck` (frontend + worker) & `npm run build` clean pass
- [x] Provision remote D1 DB (`wrangler d1 create`), apply migration & seed, set `SESSION_SECRET`
- [x] Create GitHub OAuth App & add `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET` via `wrangler secret put`
- [x] Visual & end-to-end QA pass (0 console errors, 0 HTTP errors, Light/Dark & EN/TR verified)
- [x] Deploy to `ledger.bugragormus.dev` via Cloudflare Workers & verify `/api/health` + `/api/auth/me` (`authConfigured: true`)
