# CLAUDE.md — Solana Trading Journal

Condensed working context for this project. Loaded every session. Full details live in `docs/`.

## What this is

A web SaaS **reflection-first trading journal** for Solana traders. It auto-imports
on-chain swap transactions (via Helius), calculates realized PnL with FIFO accounting, and
turns **every trade into a note**. The core mental model: each trade is something to
reflect on — a pre-trade thesis and a post-trade lesson, captured through templates per
trading style, navigable by tags that surface behavioral patterns. The product helps
traders get *better*, not just count PnL.

This is a **pivot** from a plain PnL tracker — a saturated space (Axiom, Photon, GMGN,
CoinStats, Zerion, the defunct Step Finance) — into a journal that fills a gap no one in
Solana addresses. Inspired by Edgewonk / Tradesnote / JournalPlus in traditional markets,
but native to on-chain data.

- **Target user:** Solana trader who wants to improve, not just see numbers — willing to
  pay a premium for a tool that drives reflection.
- **Pricing:** $10/month or $99/year (lifetime $149 optional later) — premium positioning
  justifies the price; the journal is the value, not the tracker.
- **Nature:** indie product, MVP++ scope, fast iteration, no team. Goal: $500/month MRR
  (50 paying users) within 3 months; $1.5–2k MRR within 6 months; near-zero operating cost.
- **Tagline:** "Every trade, a note. Every note, a lesson."
- **Positioning:** "The reflection-first trading journal for Solana."
- **North-star metric (track from day 1):** journaling rate — % of trades with notes. If
  users don't journal, the product isn't working (they're just using it as a tracker).
  Target: 30%+ of trades journaled within 30 days of signup for active users.

## Tech stack

- **Framework:** Next.js 15 (App Router)
- **Hosting / backend:** Cloudflare Workers via OpenNext (`@opennextjs/cloudflare`) +
  Workers Static Assets. Reach the `DB` binding and secrets through
  `getCloudflareContext()`. (Chosen over `@cloudflare/next-on-pages` — see
  `docs/decisions.md`.)
- **Database:** Cloudflare D1 (SQLite)
- **File storage:** Cloudflare R2 — trade screenshots only. New binding; the screenshot
  feature is optional/low-priority, so the R2 bucket can come later (flag before wiring).
- **Auth:** custom magic link (email + signed token), **no passwords ever**
- **Payments:** Stripe Payment Links (monthly $10, yearly $99) + webhook
- **Email:** Resend (magic links + payment confirmations)
- **External APIs:** Helius (tx parsing, free tier), Jupiter Price API (token prices, free)
- **UI:** shadcn/ui + Tailwind CSS
- **Charts:** Recharts
- **Analytics:** PostHog free tier (1M events/mo) or self-hosted Umami
- **Forms:** react-hook-form + zod
- **Package manager:** pnpm

Every service is chosen to run on a free tier. The only fixed cost is the domain (~$12/yr).

## Core constraints

- **Free tier first.** Respect: Cloudflare Workers 100k req/day, D1 5M reads/100k writes
  per day, Helius 100k calls/month, Resend 3000 emails/month.
- **History scope: 30 days, expandable to 6 months.** Initial sync pulls the last 30 days.
  Users can extend in 30-day steps from `/journal` up to a **6-month hard cap** — never
  beyond. (Replaces the old "last 1000 transactions" rule. A journal is forward-looking;
  unbounded history is not the product.)
- **Cache aggressively.** All Helius calls cached in D1 ≥24h. Never call Helius for the
  same wallet+timerange twice.
- **Passive sync; manual refresh allowed but bounded.** First-login sync + a daily background
  cron per user remain the *primary* refresh. The "last synced" indicator doubles as a manual
  "Sync now" trigger (`POST /api/sync`, rate-limited to 1/hour, surfaced only when stale).
  **No** auto-sync on page open — keep Helius usage bounded. (Updated 2026-05-23: reverses the
  earlier "no manual refresh button" stance — see `docs/decisions.md`.)
- **No premature optimization.** MVP++. No complex state management, no microservices,
  no over-abstraction.
- **No password auth, ever.** Magic link only.
- **Mobile-friendly, with one exception.** Most users on desktop, so mostly desktop-first —
  **but the trade/note page must work well on mobile** (journaling on the go is a primary
  use case): large touch targets, autosave so progress is never lost.
- **No real-time updates.** No websockets, no SSE.

## Conventions

### Code style
- TypeScript strict mode.
- No `any` unless absolutely necessary — and only with a comment explaining why.
- `interface` for objects, `type` for unions.
- Server Components by default; `'use client'` only when interactivity is needed.
- Server Actions for mutations; Route Handlers for standard HTTP semantics (webhooks,
  public APIs).
- `zod` for all server-side input validation.
- All async functions return typed results — no bare promises.

### Database
- All schema changes via numbered SQL migrations in `/migrations`.
- Migrations are never modified after being applied.
- Always parameterized queries (`db.prepare(...).bind(...)`).
- No ORMs in MVP — raw SQL with typed wrappers.

### Folder organization
- Page-specific components live next to the page (`app/(app)/dashboard/components/...`).
- Reusable components in `/components` — journal UI in `/components/journal/`, template UI
  in `/components/templates/`.
- Pure logic (PnL calc, parsers) in `/lib`.
- Each API client (Helius, Jupiter, Stripe) in its own subfolder in `/lib`.

### Journal features (notes, templates, tags)
- **A trade has at most one note** — `trade_notes.trade_id` is unique; `trades.note_id`
  and `trades.has_note` are denormalized pointers for fast filtering.
- **Notes are always editable.** No "submit final" state. The trade/note page autosaves
  ~2s after the last change; an explicit Save button exists for clarity.
- **Templates define the note form** via a `fields` JSON array (field id/label/type/section/
  options). Field types: `text`, `text_short`, `number`, `select`, `multiselect`, `boolean`,
  `date`. Sections: `pre` (before the trade) / `post` (after).
- **Answers are stored as JSON** keyed by field id, split into `pre_trade_data` /
  `post_trade_data`. Don't add a column per field.
- **System templates are immutable.** The 4 pre-built templates have `user_id = NULL`,
  `is_system = TRUE`, and cannot be edited or deleted. Editing one creates a user-owned copy.
- **Data integrity:** deleting a user-created template sets `trade_notes.template_id = NULL`
  (never deletes notes). Deleting a tag removes `trade_note_tags` rows only. System
  templates can't be deleted.

### Testing
- Unit tests **only** for: PnL calculation (FIFO) and transaction parsing
  (Helius response → trade record).
- No tests for UI components, glue code, or trivial CRUD — this includes note/template/tag
  CRUD and the template form rendering.
- Use vitest.

## Rules

### Don't do without asking
- Don't add new dependencies without flagging first.
- Don't introduce new patterns/conventions without flagging.
- Don't add features outside MVP++ scope, even if "it would be easy".
- Don't optimize prematurely.
- Don't refactor working code unless explicitly asked.
- Don't add abstractions until there's a second use case.
- Don't add error tracking, monitoring, or observability tools in MVP (PostHog basic is
  enough).

### Explicitly deferred — do NOT build in this version
These were considered and consciously pushed to later tiers (see `docs/roadmap.md`):
- Daily / weekly reflections and weekly reviews (Tier 2).
- Email reminders / nudges (Tier 2).
- AI features — weekly recap, "you sell winners too early" insights (Tier 2).
- Full-text search across notes (Tier 2) — *but* set up the FTS5 schema now (unused).
- Setup checklists (Tier 2).
- Multi-wallet, multi-chain, social/community, watchlist (Tier 4).
- Token-to-token swap PnL beyond MVP scope (SOL/stablecoin-paired only).
- Real-time notifications.

### Always do
- Commit logical chunks with clear messages.
- Update `docs/decisions.md` when making non-obvious architectural choices.
- Update `docs/external-apis.md` when adding or changing API integrations.
- Keep this `CLAUDE.md` updated as conventions evolve.

## Current scope (MVP++ / journal v1 — Tier 1)

**Must have:** landing page with new positioning + pricing ($10/mo, $99/yr) · email +
wallet onboarding · magic link auth · **3-screen onboarding flow** (what-this-is → trading
style → journal your first trade) · initial sync of last 30 days, expandable to 6 months ·
**this-week dashboard** (week PnL vs last week, # trades, journaling rate, "trades needing
reflection" prompts, quick template launchers, recent journaled trades) · **`/journal`
timeline** grouped by day with filters (tag, template, journaled, PnL direction) · **trade/
note page** — the central artifact: structured pre/post note from a template, tags,
optional screenshot + external link, autosave · **templates** (4 pre-built + custom builder)
· **tags** (`/tags`, `/tags/[tag]` with comparison stats; system-suggested tags seeded per
user) · positions page (kept, deprioritized) · passive sync + last-synced indicator ·
Stripe payments (monthly + yearly) · 7-day trial · settings (incl. trading style + JSON
export of notes) · error handling + empty states · mobile (note page especially).

**NOT in this version:** daily/weekly reflections · weekly reviews · email reminders · AI
recap / insights · note search (FTS5 schema only) · setup checklists · multi-wallet ·
multi-chain · CEX integration · tax reports / CSV export · price alerts · social/community ·
notifications · mobile app · token-to-token swap PnL (SOL/stablecoin-paired only) ·
unrealized PnL on positions · cost basis adjustments / manual entry · Phantom connect
(address input only) · "all-time" stats as primary metrics · best/worst trade cards.

See `docs/roadmap.md` for the tiered post-launch roadmap and `docs/migration-plan.md` for
how the existing tracker codebase evolves into this.

## Branding & design

- Positioning: "The reflection-first trading journal for Solana." Tagline: "Every trade, a
  note. Every note, a lesson."
- Tone: thoughtful, serious — treat the user as someone who wants to improve, not just
  count money. No crypto-bro slang, no hype.
- Design feel: still clean and data-dense (Linear / Plaid / Mercury), NOT typical crypto
  sites (no gradient mess, neon, animated coins) — but with more whitespace and reading
  comfort on the note pages. Notes should feel like writing in a quality notebook, not
  filling a form.
- Colors: neutrals (zinc/slate) + green-500-ish positive / red-500-ish negative PnL. Add
  one warm accent (amber-500-ish) for "needs reflection" prompts. Default shadcn theme base.

The full visual language (tokens, components, per-screen specs, phased rollout) lives in
`docs/design-system.md`, `docs/redesign-spec.md`, and `docs/redesign-migration-plan.md`.
Before writing any redesign UI code, read `/mnt/skills/public/frontend-design/SKILL.md`.

## Design system invariants

Non-negotiable rules for any UI work (full rationale + component specs in
`docs/design-system.md`):

1. **Inter only** (JetBrains Mono for monospace) — never system fonts.
2. **No plain text where a button belongs** — every non-navigation action is a `Button`.
3. **Primary and secondary actions must differ in visual weight** — clear hierarchy.
4. **`tabular-nums` on all financial numbers** — columns must align.
5. **Never render "—" for a missing value** — use empty states or context ("Position
   opened", "Not yet").
6. **Every clickable card has a hover state** (`hover:bg-zinc-50` / `hover:border-zinc-300`).
7. **Color is never the only signal** — Buy/Sell = icon + color; PnL = sign + color.
8. **Never overflow long numbers** — K/M/B suffixes + tooltip for the exact value.
9. **Mobile must work**, especially the trade reflection page.
10. **Loading states required** — skeletons matching the layout, no blank screens.
11. **All forms autosave** with visible "Saved" feedback — never lose input.
12. **No empty cards** — hide the section or show a proper empty state.

Stack notes: Tailwind v4 is CSS-first (tokens live in `app/globals.css` `@theme`, no JS
config); PnL/semantic colors go through `--positive`/`--negative`/`--warning`/`--brand`
tokens (indigo is `--brand`, since shadcn already owns `--accent`), not raw color classes. **Radix** (Select/Dropdown/Popover/Tooltip) and
**react-textarea-autosize** are **approved** (2026-05-23) for the redesign — installed at
Phase 1 start; this reverses the earlier "hand-rolled primitives, no Radix" stance. Any
*further* UI deps still need flagging.

## Docs index

- `docs/architecture.md` — data model, file structure, core flows, PnL logic.
- `docs/implementation-plan.md` — original phased build order for the tracker MVP (done).
- `docs/migration-plan.md` — steps that evolved the tracker codebase into the journal (done).
- `docs/roadmap.md` — tiered scope (Tier 1 MVP++ → Tier 4 someday/maybe).
- `docs/decisions.md` — running log of non-obvious architectural decisions.
- `docs/external-apis.md` — Helius, Jupiter, Stripe, Resend, R2 integration details.
- `docs/design-system.md` — visual language: tokens, components, the 12 invariants.
- `docs/redesign-spec.md` — per-screen redesign specs + migration-plan outline.
- `docs/redesign-migration-plan.md` — phased rollout of the visual redesign (per-file plan).
