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
- [x] Implement Light/Dark CSS variable theme + toggle (zero-slop tokens)
- [x] Implement type-safe EN (primary) / TR (secondary) i18n provider + header switcher
- [x] Build clean app shell (top bar, sidebar, mobile drawer, breadcrumbs)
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
- [ ] Create D1 database + `migrations/0001_init.sql` + `seed.sql`
- [ ] Build Hono Worker (`/api/*`) + `zod` validation + parameterized D1 queries
- [ ] Wire GitHub OAuth + HMAC-signed `HttpOnly` session cookie
- [ ] Connect frontend API repository mode when authenticated

## Phase 5 — QA & Deployment
- [x] Unit tests (`vitest`) for cost calculator, guardrail rules, slugify, JSON round-trip (9/9 passing)
- [x] `npm run typecheck` + `npm run build` clean pass
- [ ] Visual & screen-recording readability check in browser (Light/Dark, EN/TR)
- [ ] Deploy to `ledger.bugragormus.dev` via Cloudflare Workers & verify live
