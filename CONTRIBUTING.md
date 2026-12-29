# Contributing to PromptLedger

Thank you for your interest in contributing to **PromptLedger**!

## Guidelines

1. Read [`AGENTS.md`](./AGENTS.md) and [`docs/SPEC.md`](./docs/SPEC.md) first so your change fits the zero-bloat philosophy.
2. Keep pull requests small and focused.
3. Every user-visible string must be added to **both** `src/i18n/en.ts` (primary) and `src/i18n/tr.ts` (secondary).
4. Respect [`docs/DESIGN_SYSTEM.md`](./docs/DESIGN_SYSTEM.md) (clean light/dark, accessible contrast, no clutter).
5. Before opening a PR, run:
   ```bash
   npm run typecheck
   npm run test
   npm run build
   ```

## Security

Never open issues or PRs containing real API keys, OAuth secrets, or private production prompts.
