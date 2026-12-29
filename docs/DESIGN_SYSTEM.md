# Design System (`docs/DESIGN_SYSTEM.md`)

## 1. Visual Standard

PromptLedger must feel like a precision engineering tool — aligned with the craft standard of:
- `bugragormus.dev`
- `oncue.bugragormus.dev`
- `indistock.bugragormus.dev`
- `taketrace.bugragormus.dev`

## 2. Anti-Slop Checklist (Strictly Enforced)

- [ ] **No** purple/pink/cyan neon gradient blobs or glowing backgrounds.
- [ ] **No** gratuitous glassmorphism (`backdrop-blur` only sparingly on modals/sticky headers if needed).
- [ ] **No** emoji clutter in UI labels, buttons, or empty states — use crisp monochrome `lucide-react` icons.
- [ ] **No** heavy drop shadows — differentiate surfaces with tone shifts + `1px` hairline borders.
- [ ] **No** sub-`12px` body text — everything must remain crisp during screen recordings (1080p/1440p).
- [ ] **No** fake/filler marketing copy — concise, utilitarian labels.

## 3. Typography

- **UI / Headings:** `IBM Plex Sans` — crisp optical legibility, full Turkish glyph support, tight tracking on display titles (`-0.02em`).
- **Technical Values:** `JetBrains Mono` (or `Geist Mono`) with `font-variant-numeric: tabular-nums` for:
  - Model IDs (`gemini-4-neon`, `gemini-4-hydrogen`, `gemini-4-carbon`)
  - Thinking levels (`LOW`, `MEDIUM`, `HIGH`, `XHIGH`)
  - Versions (`v1`, `v2`, `v3`)
  - Token counts & prices (`1,048,576`, `$3.00`, `$15.00`)
- **Scale:**
  - Page title: `24px / 600`
  - Section title: `16px / 600`
  - Body / table row: `14px / 400–500`
  - Badges / metadata: `12px / 500`

## 4. Color System (CSS Variables — Light & Dark)

Neutral, high-contrast surfaces with **one restrained accent** + semantic status colors:

### Light Mode
- `--bg-canvas`: `#F7F8FA`
- `--bg-surface`: `#FFFFFF`
- `--bg-subtle`: `#F0F2F5`
- `--border`: `#E2E6EC`
- `--text-primary`: `#111827`
- `--text-secondary`: `#4B5563`
- `--text-muted`: `#6B7280`
- `--accent`: `#0F172A` (clean ink accent) / interactive link `#2563EB`

### Dark Mode
- `--bg-canvas`: `#0B0D11`
- `--bg-surface`: `#12151B`
- `--bg-subtle`: `#181C24`
- `--border`: `#232833`
- `--text-primary`: `#F3F4F6`
- `--text-secondary`: `#A1A8B3`
- `--text-muted`: `#6E7785`
- `--accent`: `#F3F4F6` / interactive link `#60A5FA`

### Semantic Status
- `production` / `pass`: Emerald (`#059669` light / `#34D399` dark)
- `testing` / `warning`: Amber (`#D97706` light / `#FBBF24` dark)
- `draft` / `skip`: Neutral Slate
- `critical` / `http400` / `fail`: Rose/Red (`#DC2626` light / `#F87171` dark)

## 5. Layout Rules

- Clean top bar (`56px`): Brand + breadcrumb + `EN | TR` toggle + theme toggle + auth button.
- Collapsible slim sidebar (`232px` desktop, drawer on mobile).
- Max readable content width `1280px` with generous breathing room (`24px`–`32px` padding).
- Responsive down to tablet/mobile without horizontal overflow on main tables (scroll container where needed).
