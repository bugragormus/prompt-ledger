# PromptLedger

> Lightweight **AI Model & Prompt Registry** for small teams and indie developers — inspired by [GCHQ Bailo](https://github.com/gchq/Bailo).

Track which **model**, **`thinking_level`**, **prompt version**, **guardrail status**, and **estimated cost** power every AI feature in your product — in one clean, zero-bloat panel.

- **Live:** [`https://ledger.bugragormus.dev`](https://ledger.bugragormus.dev)
- **Languages:** English (primary) & Türkçe
- **License:** MIT

## Why PromptLedger?

GCHQ's **Bailo** is a great open-source ML governance platform, but full enterprise governance (MongoDB stacks, approval committees, RBAC) is overkill for solo founders and small studios shipping multi-agent AI apps.

PromptLedger keeps the **useful core** — model cards, versioned prompts, cost clarity, and pre-ship guardrails — and removes the enterprise bloat:

1. **Projects → AI Feature / Agent Cards** — See every AI feature, role (`planner`, `worker`, `deep_job`, `router`), model, and status at a glance.
2. **Prompt Version History & Diff** — Compare any two prompt versions side-by-side or unified, and promote a version with one click.
3. **Model + `thinking_level` + Cost Calculator** — Compare 1M-token & monthly costs (including cached prefixes) across `gemini-4-neon`, `gemini-4-hydrogen`, `gemini-4-carbon`, and custom models.
4. **Pre-Ship Guardrails (HTTP 400 Pitfalls)** — Live warnings for Gemini 4 HTTP 400 traps (`thinking_budget`, `MINIMAL`, `XHIGH` on Carbon, parallel tool `thought_signature`, continuation stability, caching thresholds, structured output).
5. **Instant Demo Mode** — Explore a realistic pre-seeded workspace without signing in. Test edits in a local sandbox.

## Architecture

- **Frontend:** React 19, Vite, TypeScript, Tailwind CSS v4, `lucide-react`, `diff`, `recharts`, `zod`
- **Edge API & Hosting:** Cloudflare Workers + Hono + Static Assets (`ledger.bugragormus.dev`)
- **Database:** Cloudflare D1 (SQLite)
- **Auth:** GitHub OAuth with signed `HttpOnly` session cookies

## Local Development

> Currently in **Phase 0 (Foundation & Documentation)**. Commands below activate once scaffolding is complete.

```bash
npm install
npm run dev
```

## Documentation

- [`AGENTS.md`](./AGENTS.md) — Rules & context entry point for AI agents and contributors
- [`docs/SPEC.md`](./docs/SPEC.md) — v1 specification & screen list
- [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) — Cloudflare D1 schema, API routes & auth
- [`docs/DESIGN_SYSTEM.md`](./docs/DESIGN_SYSTEM.md) — Visual standards & anti-slop rules
- [`docs/DECISIONS.md`](./docs/DECISIONS.md) — Architecture Decision Records
- [`docs/TASKS.md`](./docs/TASKS.md) — Live progress tracker
- [`docs/HANDOFF.md`](./docs/HANDOFF.md) — Session handoff notes

---

## Türkçe Özet

**PromptLedger**, GCHQ'nun açık kaynak **Bailo** (ML governance) projesinden ilham alan ama küçük ekipler ve indie geliştiriciler için tasarlanmış hafif bir **AI Model & Prompt Registry** web uygulamasıdır. Birden fazla AI özelliği içeren projelerde hangi özellikte hangi modelin, hangi `thinking_level` ayarının, hangi prompt sürümünün, hangi guardrail kontrollerinin ve tahmini maliyetin çalıştığını tek bir temiz panelde takip etmenizi sağlar.
