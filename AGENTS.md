# PromptLedger — Agent Instructions (`AGENTS.md`)

This file is the **single entry point** for any AI agent or developer continuing work in a new chat or session. Read this before writing code.

## Quick Context

- **Product:** **PromptLedger** — Lightweight AI Model & Prompt Registry for small teams and indie developers.
- **Inspiration:** [GCHQ Bailo](https://github.com/gchq/Bailo) (ML governance), distilled into a fast, zero-bloat tool you can understand in 2 minutes.
- **Live target:** `https://ledger.bugragormus.dev`
- **Repository:** `https://github.com/bugragormus/prompt-ledger` (Public, MIT)
- **Languages:** English (`en`, primary) and Turkish (`tr`, secondary). Every UI string MUST exist in both.

## First Steps in Any New Session

1. Read `docs/HANDOFF.md` (current status + exact next step).
2. Read `docs/TASKS.md` (what is `[x]`, `[/]`, `[ ]`).
3. Only read `docs/SPEC.md`, `docs/ARCHITECTURE.md`, or `docs/DESIGN_SYSTEM.md` as needed for the current task.
4. At the end of your session, update `docs/TASKS.md` and `docs/HANDOFF.md`.

## Tech Stack (Locked — See `docs/DECISIONS.md`)

- **Frontend:** React 19 + Vite + TypeScript + Tailwind CSS v4 + Radix/shadcn primitives + `lucide-react` + `diff` + `recharts` + `zod`
- **Backend / API:** Cloudflare Workers + Hono (`/api/*`) + Static Assets
- **Database:** **Cloudflare D1 (SQLite)** *(chosen over Supabase because the owner's free Supabase project limit is full)*
- **Auth:** GitHub OAuth via Worker + signed `HttpOnly` session cookie (demo mode works without login!)
- **Hosting:** Cloudflare subdomain `ledger.bugragormus.dev`
- **Tests:** Vitest (unit tests for cost calculator, guardrail rules, diff helpers)

## Non-Negotiable Rules & Constraints

### 1. Zero Enterprise Bloat
- No RBAC matrices, approval chains, compliance committees, or bloated forms.
- A solo dev or small studio must understand the dashboard within 2 minutes.
- Visitors MUST be able to inspect the populated demo workspace **without logging in** (`localStorage` sandbox edits allowed, persisted saves require GitHub login).

### 2. Zero AI Slop UI (`docs/DESIGN_SYSTEM.md`)
- Benchmark quality: `oncue.bugragormus.dev`, `indistock.bugragormus.dev`, `bugragormus.dev`, `taketrace.bugragormus.dev`.
- **Forbidden:** neon purple/cyan gradient blobs, excessive glassmorphism, emoji-heavy copy, heavy drop-shadows, tiny `<12px` body text.
- **Required:** true Light + Dark mode via CSS variables, crisp `1px` hairline borders, `tabular-nums` monospace for versions/prices/tokens/model IDs, high readability for screen recordings.

### 3. Bilingual Discipline (`en` primary, `tr` secondary)
- Never hardcode user-visible strings directly inside React components.
- Put every string in `src/i18n/en.ts` and `src/i18n/tr.ts`.
- Keep TypeScript types derived from `en.ts` so missing Turkish translations fail typecheck (`tsc --noEmit`).

### 4. Gemini 4 Domain Rules (Built Into Seed Data & Guardrails)
Source: Google Cloud Docs (Dec 2026). Always keep these accurate:

| Model ID | Default Thinking | Supported Levels | Shared Budget | Price (1M in / out) |
| :--- | :---: | :---: | :---: | :---: |
| `gemini-4-neon` | `HIGH` | `LOW` → `XHIGH` | 1,048,576 | `$3.00 / $15.00` (`$0.15` cached) |
| `gemini-4-hydrogen` | `HIGH` | `LOW` → `XHIGH` | 1,048,576 | `$1.50 / $7.50` |
| `gemini-4-carbon` | `MEDIUM` | `LOW` → `HIGH` *(no `XHIGH`!)* | 1,048,576 | `$4.00 / $20.00` |

HTTP 400 checks that the guardrail engine MUST flag live:
- Using `thinking_budget` or `MINIMAL` on any Gemini 4 model → HTTP 400.
- Passing `XHIGH` to `gemini-4-carbon` → HTTP 400.
- Parallel tool calls (Hydrogen): only the first `functionCall` carries `thought_signature`; all calls stay in one model turn and responses return in one user turn matching `id`, `name`, and order.
- Continuation stability (Carbon): changing `model`, `system_instruction`, function declarations, `thinking_level`, or built-in tools between continuation segments → HTTP 400.
- Implicit caching activates on prefixes ≥ `4,096` tokens (`global`, `us`, `eu`).

### 5. Security & Secrets
- **Never commit** `.env`, `.dev.vars`, OAuth client secrets, session secrets, or real private product prompts.
- Always keep public repo (`bugragormus/prompt-ledger`) safe to inspect.
- Validate all API inputs with `zod` and use parameterized D1 queries only.

## Standard Commands (once scaffolded)

```bash
npm install
npm run dev          # Local Vite dev server (demo/sandbox mode works immediately)
npm run typecheck    # tsc --noEmit
npm run test         # vitest run
npm run build        # Production build
npx wrangler dev     # Local Worker + D1 preview (when backend phase is active)
```

## Documentation Map

- `docs/SPEC.md` — Scope, screens, v1 in/out, acceptance criteria
- `docs/ARCHITECTURE.md` — Cloudflare Workers + D1 SQL schema, API routes, Auth flow
- `docs/DESIGN_SYSTEM.md` — Color tokens, typography, screen-recording readability, anti-slop checklist
- `docs/DECISIONS.md` — Architecture Decision Records (ADR)
- `docs/TASKS.md` — Live task checklist
- `docs/HANDOFF.md` — Latest session summary & next step
