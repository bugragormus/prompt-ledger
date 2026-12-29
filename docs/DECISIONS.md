# Architecture Decision Records (`docs/DECISIONS.md`)

## ADR-001 — Original Name: PromptLedger (`ledger.bugragormus.dev`)
- **Date:** 2026-12-29
- **Status:** Accepted
- **Context:** The app is inspired by GCHQ's open-source Bailo, but targets small teams and indie developers with a different stack and scope.
- **Decision:** Use the original name **PromptLedger** with clear attribution (*"Inspired by GCHQ Bailo"*) to avoid trademark/brand confusion.

## ADR-002 — Hosting on Cloudflare Subdomain (Over Cloud Run)
- **Date:** 2026-12-29
- **Status:** Accepted
- **Context:** Comparing Google Cloud Run vs Cloudflare subdomain under the owner's existing `bugragormus.dev` domain.
- **Decision:** Host on Cloudflare Workers Static Assets at `ledger.bugragormus.dev`. Zero cold starts, \$0 free tier, unified DNS/portfolio ecosystem with `oncue`, `indistock`, and `taketrace`.

## ADR-003 — Cloudflare D1 (SQLite) Over Supabase
- **Date:** 2026-12-29
- **Status:** Accepted
- **Context:** Supabase free-tier project slots are already full on the owner's account.
- **Decision:** Use **Cloudflare D1 (SQLite)** paired with a lightweight **Hono Worker** API and signed `HttpOnly` GitHub OAuth session cookies. Zero extra free-tier quota limits, relational SQL foreign keys fit the domain cleanly, and JSON Export/Import eliminates lock-in.

## ADR-004 — Vite + React 19 SPA (Over Full SSR Framework)
- **Date:** 2026-12-29
- **Status:** Accepted
- **Context:** PromptLedger is primarily an interactive registry/dashboard tool, not a content/SEO blog.
- **Decision:** Use React 19 + Vite + TypeScript + Tailwind CSS v4 served as static assets from Cloudflare Workers. Fastest build times, zero SSR adapter friction, clean separation from `/api/*`.

## ADR-005 — Independent Public Repo (MIT), Not a Fork of `gchq/Bailo`
- **Date:** 2026-12-29
- **Status:** Accepted
- **Decision:** Create `bugragormus/prompt-ledger` as a public MIT repository from scratch. Contribute directly to `gchq/Bailo` separately via focused issues/PRs (and consider a Bailo-compatible JSON export in v1.1).

## ADR-006 — Bilingual Architecture (`en` Primary, `tr` Secondary)
- **Date:** 2026-12-29
- **Status:** Accepted
- **Decision:** Type-safe translation dictionaries (`src/i18n/en.ts` and `src/i18n/tr.ts`) enforced by TypeScript so missing keys fail compilation.
