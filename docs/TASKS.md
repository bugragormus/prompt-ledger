# Tasks (`docs/TASKS.md`)

Legend: `[ ]` pending · `[/]` in progress · `[x]` done

## Phase 0 — Foundation & Documentation
- [x] Plan v1 architecture, data model, screens, design system, and open-source strategy
- [x] Update DB/Auth decision from Supabase to Cloudflare D1 + Hono Worker
- [x] Create public GitHub repo (`bugragormus/prompt-ledger`)
- [/] Write comprehensive `.md` documentation (`AGENTS.md`, `README.md`, `docs/*`, `CONTRIBUTING.md`, `LICENSE`)
- [ ] Scaffold Vite + React 19 + TypeScript + Tailwind v4 project
- [ ] Initial commit & push to `main`

## Phase 1 — Design System, Layout & i18n
- [ ] Visually calibrate tokens with `bugragormus.dev` / `oncue` / `indistock` / `taketrace`
- [ ] Implement Light/Dark CSS variable theme + toggle
- [ ] Implement type-safe EN (primary) / TR (secondary) i18n provider + header switcher
- [ ] Build clean app shell (top bar, collapsible sidebar, breadcrumb, responsive drawer)

## Phase 2 — Core Domain, Seed Data & Rules
- [ ] Define TypeScript types & `zod` schemas for Project, FeatureCard, PromptVersion, Guardrail, ModelCatalog
- [ ] Seed Gemini 4 models (`neon`, `hydrogen`, `carbon`) + HTTP 400 guardrail templates
- [ ] Build live guardrail / HTTP 400 rule evaluator + cost calculator utilities
- [ ] Build realistic demo dataset (2 projects, 6 feature cards, versioned prompts, 1 intentional HTTP 400 risk)
- [ ] Implement `localStorage` sandbox repository layer + JSON Export/Import

## Phase 3 — UI Screens
- [ ] Dashboard overview (`/`) with KPI strip, projects, open risks
- [ ] Project detail registry (`/projects/:slug`) with table/card toggle & filters
- [ ] Feature Card detail (`/projects/:slug/cards/:cardSlug`)
  - [ ] Overview & Config (with live HTTP 400 banner)
  - [ ] Prompts & Diff (unified / side-by-side + one-click Activate)
  - [ ] Guardrails Checklist (preset + custom items)
  - [ ] Cost & Compare (monthly estimator + bar chart)
- [ ] Global Model Matrix & 1M Token Cost Calculator (`/calculator`)
- [ ] Settings (`/settings`) — Account, EN/TR, Theme, Export/Import JSON, Reset Demo

## Phase 4 — Cloudflare D1 & GitHub OAuth
- [ ] Create D1 database + `migrations/0001_init.sql` + `seed.sql`
- [ ] Build Hono Worker (`/api/*`) + `zod` validation + parameterized D1 queries
- [ ] Wire GitHub OAuth + HMAC-signed `HttpOnly` session cookie
- [ ] Connect frontend API repository mode when authenticated

## Phase 5 — QA & Deployment
- [ ] Unit tests (`vitest`) for cost calculator, guardrail rules, diff helpers, JSON import/export
- [ ] `npm run typecheck` + `npm run build` clean pass
- [ ] Visual & screen-recording readability check (Light/Dark, EN/TR)
- [ ] Deploy to `ledger.bugragormus.dev` via Cloudflare Workers & verify live
