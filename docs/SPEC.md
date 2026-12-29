# Product Specification (`docs/SPEC.md`)

## 1. Goal

Build a clean, bilingual (`en` primary / `tr` secondary) **AI Model & Prompt Registry** where a solo developer or small studio can answer in 10 seconds:

- *Which model and `thinking_level` run in each AI feature of my product?*
- *Which prompt version is live right now, and what changed since `v(n-1)`?*
- *What does this feature cost per 1M tokens and per month (with/without caching)?*
- *Are any Gemini 4 HTTP 400 traps or missing guardrails exposed before I ship?*

## 2. Target Users

1. **Portfolio Visitor (No Login):** Opens `ledger.bugragormus.dev`, lands directly on a populated demo workspace, inspects cards, diffs, guardrails, and calculator, and can experiment safely in a `localStorage` sandbox.
2. **Solo Developer / Indie Studio (GitHub Login):** Creates projects and AI feature cards, tracks prompt revisions, runs pre-ship checks, compares costs, and exports/imports JSON backups.

## 3. v1 Scope

### In Scope (v1)
- Instant unauthenticated **Demo Workspace** (pre-seeded with 2 realistic projects, 6 feature cards, versioned prompts, and 1 intentional HTTP 400 warning so the value is obvious in 5 seconds).
- **Sandbox edits** for logged-out visitors (`localStorage`) + clear prompt to sign in with GitHub to persist to cloud.
- **GitHub OAuth** login via Cloudflare Worker (`HttpOnly` signed session cookie).
- **Projects → Feature / Agent Cards CRUD** (name, slug, role, model, `thinking_level`, status, cache/structured output/store/parallel tools flags, avg tokens, monthly requests, notes).
- **Prompt Version History & Diff** (create new version, change note, unified + side-by-side diff between any two versions, one-click Activate).
- **Live Rule Engine (HTTP 400 & Best Practices):** Instant inline warnings when invalid configs are chosen (e.g., `carbon` + `XHIGH`).
- **Guardrails Checklist:** Pre-built Gemini 4 + general AI guardrails + ability to add custom checks per card.
- **Cost Calculator & Model Comparison:** Per-card and global 1M-token & monthly cost estimator with cache hit-rate simulation and side-by-side comparison bar chart.
- **EN / TR Language Switcher** (`en` primary, `tr` secondary) + **Dark / Light Theme**.
- **JSON Export / Import** for zero lock-in portability.

### Out of Scope (v1)
- Live LLM API execution / prompt eval runner (avoids storing user API keys in v1).
- Enterprise RBAC, multi-stage approval workflows, audit trails.
- Real-time webhooks / Slack notifications.
- Bailo-compatible JSON export (planned for **v1.1**).

## 4. Screens & Routes

| Route | Purpose |
| :--- | :--- |
| `/` | Overview dashboard (KPI strip, projects, recent risks, quick entry into demo) |
| `/projects/:slug` | Project registry (searchable table + card grid toggle, filters by model/status/risk) |
| `/projects/:slug/cards/:cardSlug` | Feature Card detail with 4 tabs: **Overview**, **Prompts & Diff**, **Guardrails**, **Cost & Compare** |
| `/calculator` | Global Model Matrix & 1M-Token Cost Calculator |
| `/settings` | Account (GitHub login/logout), Language (`EN/TR`), Theme (`Light/Dark`), Export/Import JSON, Reset Demo |

## 5. Acceptance Criteria

- [ ] Landing page displays populated demo data immediately with zero login wall.
- [ ] All UI text works cleanly in both English and Turkish with zero missing keys (`tsc --noEmit` enforces parity).
- [ ] Light and dark modes both pass contrast readability checks suitable for screen recording.
- [ ] Diff viewer clearly highlights additions and deletions in unified and side-by-side modes.
- [ ] Selecting `gemini-4-carbon` + `XHIGH` triggers a critical HTTP 400 warning immediately.
- [ ] Cost calculator updates accurately on token/request/cache changes and passes unit tests.
- [ ] Exported JSON can be re-imported cleanly without data loss.
