# CLAUDE.md — Solana Trading Journal

Condensed working context for this project. Loaded every session. Full details live in `docs/`.

## What this is

A web SaaS that lets Solana traders track realized PnL, win rate, and trade history by
connecting their wallet address. It parses on-chain swap transactions (via Helius),
calculates PnL using FIFO accounting, and shows everything in a clean dashboard. Users can
add notes to individual trades.

- **Target user:** retail Solana trader with no easy way to see real PnL across swaps
  without spreadsheets or expensive tools (CoinTracker).
- **Pricing:** $5/month or $29 lifetime — intentionally cheap to maximize conversion.
- **Nature:** indie product, MVP scope, fast iteration, no team. Goal: $500/month MRR
  within 6 months at near-zero operating cost.
- **Tagline:** "See your real Solana PnL. Stop guessing."

## Tech stack

- **Framework:** Next.js 15 (App Router)
- **Hosting / backend:** Cloudflare Workers via OpenNext (`@opennextjs/cloudflare`) +
  Workers Static Assets. Reach the `DB` binding and secrets through
  `getCloudflareContext()`. (Chosen over `@cloudflare/next-on-pages` — see
  `docs/decisions.md`.)
- **Database:** Cloudflare D1 (SQLite)
- **Auth:** custom magic link (email + signed token), **no passwords ever**
- **Payments:** Stripe Payment Links (monthly $5, lifetime $29) + webhook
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
- **Cache aggressively.** All Helius calls cached in D1 ≥24h. Never call Helius for the
  same wallet+timerange twice.
- **No premature optimization.** MVP. No complex state management, no microservices,
  no over-abstraction.
- **No password auth, ever.** Magic link only.
- **Mobile-friendly, not mobile-first.** Most users on desktop; mobile should work.
- **No real-time updates.** Manual refresh only. No websockets, no SSE.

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
- Reusable components in `/components`.
- Pure logic (PnL calc, parsers) in `/lib`.
- Each API client (Helius, Jupiter, Stripe) in its own subfolder in `/lib`.

### Testing
- Unit tests **only** for: PnL calculation (FIFO) and transaction parsing
  (Helius response → trade record).
- No tests for UI components, glue code, or trivial CRUD.
- Use vitest.

## Rules

### Don't do without asking
- Don't add new dependencies without flagging first.
- Don't introduce new patterns/conventions without flagging.
- Don't add features outside MVP scope, even if "it would be easy".
- Don't optimize prematurely.
- Don't refactor working code unless explicitly asked.
- Don't add abstractions until there's a second use case.
- Don't add error tracking, monitoring, or observability tools in MVP (PostHog basic is
  enough).

### Always do
- Commit logical chunks with clear messages.
- Update `docs/decisions.md` when making non-obvious architectural choices.
- Update `docs/external-apis.md` when adding or changing API integrations.
- Keep this `CLAUDE.md` updated as conventions evolve.

## Current MVP scope (v1.0)

**Must have:** landing page with pricing · email + wallet onboarding · magic link auth ·
initial sync of up to 1000 recent txs · dashboard (total realized PnL USD, win rate, total
trades, best/worst trade, PnL-over-time chart for last 90 days) · trades list with filters
(token, date range, profit/loss) · trade detail with editable note · manual refresh
(rate-limited 1/hour) · Stripe payments (monthly + lifetime) · 7-day trial · settings page ·
basic error handling and empty states · mobile-responsive.

**NOT in MVP:** multi-wallet · multi-chain · CEX integration · tax reports / CSV export ·
AI insights · price alerts · social features · notifications · mobile app · token-to-token
swap PnL (SOL/stablecoin-paired only) · unrealized PnL on positions (v1.1) · cost basis
adjustments / manual entry · Phantom connect (address input only).

See `docs/roadmap.md` for the post-MVP roadmap.

## Branding & design

- Tone: straightforward, no crypto-bro slang, no hype. Treat the user as an intelligent
  adult who wants honest data.
- Design feel: clean, data-dense, slightly serious. Inspired by Linear, Plaid, Mercury —
  NOT typical crypto sites (no gradient mess, neon, animated coins).
- Colors: mostly neutral (zinc/slate), green-500-ish for positive PnL, red-500-ish for
  negative. Default shadcn theme as starting point.

## Docs index

- `docs/architecture.md` — data model, file structure, core flows, PnL logic.
- `docs/implementation-plan.md` — phased, step-by-step build order (what we work through).
- `docs/roadmap.md` — MVP scope and post-MVP versions.
- `docs/decisions.md` — running log of non-obvious architectural decisions.
- `docs/external-apis.md` — Helius, Jupiter, Stripe, Resend integration details.
