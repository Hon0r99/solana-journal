# Solana Trading Journal

> Every trade, a note. Every note, a lesson.

The reflection-first trading journal for Solana. It imports your on-chain swaps
automatically, calculates realized PnL with FIFO accounting, and turns every trade into a
note: a pre-trade thesis and a post-trade lesson, captured through templates for your
trading style and organized with tags that surface behavioral patterns. The goal is to
help traders get better, not just count PnL.

**Live (closed beta):** https://solana-trading-journal.pose1don-dance.workers.dev

<!-- Screenshots: replace the placeholders below with real images (e.g. docs/screenshots/*.png). -->
| Dashboard | Trade note |
| --- | --- |
| _Screenshot coming soon: this-week dashboard_ | _Screenshot coming soon: trade / note page_ |

## Features

- **Automatic trade import.** Paste a wallet address; swap transactions are fetched and
  parsed via Helius. The initial sync covers the last 7 days and can be extended in
  30-day steps up to a 6-month cap.
- **Realized PnL with FIFO accounting** for SOL- and stablecoin-paired swaps, with
  historical SOL/USD prices from CoinGecko and token symbols from Jupiter.
- **A note for every trade.** Each trade has one note with pre-trade and post-trade
  sections. The note page autosaves and is built to work on mobile.
- **Templates.** 4 built-in templates (memecoin snipe, swing trade, DCA accumulator, news
  play) plus a custom template builder. Built-in templates are read-only; editing one
  creates your own copy.
- **Tags with stats.** Tag notes, then compare each tag's win rate and PnL against your
  overall numbers (`/tags`, `/tags/[tag]`).
- **Journal timeline.** Trades grouped by day, filterable by tag, template, journaled
  status and PnL direction.
- **This-week dashboard.** Week PnL vs last week, trade count, journaling rate, and the
  trades still waiting for a reflection.
- **Magic-link auth.** Email only, no passwords.
- **Stripe subscription** (monthly or yearly via Stripe Payment Links, synced by a
  webhook) with a **7-day free trial**.
- **JSON export** of all notes from Settings.

> During the closed beta, new accounts get full access with no trial or billing, and the
> magic link is returned directly in the sign-in response instead of being emailed
> (`AUTH_MODE = "manual"` in `wrangler.toml`). Trial and Stripe billing are implemented
> and come back when the beta ends.

## Engineering notes

- **Tested where it matters.** Unit tests (vitest) cover FIFO PnL calculation
  (`lib/pnl/fifo.test.ts`, `lib/pnl/aggregator.test.ts`) and Helius transaction parsing
  (`lib/helius/parser.test.ts`), plus money math and a note helper: 5 test files in total.
  UI and CRUD code is deliberately left untested.
- **Built for the free tier.** Every service runs on a free plan: Cloudflare Workers + D1,
  Helius, Resend, CoinGecko, Jupiter. Helius responses are cached in D1 for at least 24 hours,
  so the same wallet and range is never fetched twice. Wallet sync runs in small, resumable
  chunks (one Helius page per request) to stay within the Workers free-plan CPU and
  subrequest limits (see [`docs/decisions.md`](docs/decisions.md)).
- **Raw SQL, no ORM.** Parameterized D1 queries behind typed wrappers; schema changes go
  through numbered SQL migrations in [`migrations/`](migrations).
- **Flexible notes without schema churn.** Templates define their fields as JSON, and
  answers are stored as JSON keyed by field id, so new fields need no new columns.

## Tech stack

Next.js 15 (App Router) · Cloudflare Workers via OpenNext (`@opennextjs/cloudflare`) ·
Cloudflare D1 (SQLite) · custom magic-link auth · Stripe Payment Links · Resend ·
Helius, CoinGecko and Jupiter APIs · shadcn/ui + Radix + Tailwind CSS v4 · Recharts ·
react-hook-form + zod · PostHog · vitest · pnpm.

## Local development

```bash
pnpm install
cp .env.example .env.local     # public build-time vars
cp .dev.vars.example .dev.vars # runtime secrets (gitignored)
pnpm db:migrate:local
pnpm dev
```

### Environment variables

Public build-time variables (`.env.local`, see `.env.example`):

| Variable | Required | Used by |
| --- | --- | --- |
| `NEXT_PUBLIC_APP_URL` | yes | base URL for magic-link callback URLs |
| `NEXT_PUBLIC_POSTHOG_KEY` | no | PostHog analytics (disabled when unset) |
| `NEXT_PUBLIC_POSTHOG_HOST` | no | PostHog host |

Runtime secrets (`.dev.vars` locally, `pnpm wrangler secret put <NAME>` in production; see
`.dev.vars.example`):

| Variable | Required | Used by |
| --- | --- | --- |
| `HELIUS_API_KEY` | yes | Helius transaction fetching |
| `MAGIC_LINK_SIGNING_SECRET` | yes | sign / verify magic-link tokens |
| `STRIPE_WEBHOOK_SECRET` | yes | verify Stripe webhook signatures |
| `STRIPE_SECRET_KEY` | no | Stripe SDK initialization |
| `STRIPE_PAYMENT_LINK_MONTHLY` | no | monthly subscription Payment Link URL |
| `STRIPE_PAYMENT_LINK_YEARLY` | no | yearly subscription Payment Link URL |
| `STRIPE_PAYMENT_LINK_LIFETIME` | no | optional one-time Payment Link URL |
| `RESEND_API_KEY` | when `AUTH_MODE = "email"` | magic-link and payment emails |
| `COINGECKO_API_KEY` | no | historical SOL/USD prices (avoids rate limits) |
| `CRON_SECRET` | no | bearer secret for the daily `GET /api/cron/sync` |

Plain vars and bindings in `wrangler.toml`:

| Name | Purpose |
| --- | --- |
| `AUTH_MODE` | `manual` (beta: link returned in the response) or `email` (sent via Resend) |
| `DB` | D1 database binding |
| `ASSETS` | static assets produced by the OpenNext build |

Jupiter needs no key.

### Tests

```bash
pnpm test
```

## Deployment

The app runs on Cloudflare Workers through OpenNext, with static assets served by Workers
Static Assets. Configuration lives in `wrangler.toml`. OpenNext was chosen over
`@cloudflare/next-on-pages`, which is in maintenance mode (see
[`docs/decisions.md`](docs/decisions.md)).

```bash
# apply migrations to the remote D1 database
pnpm db:migrate:remote
# build with OpenNext and deploy to Workers
pnpm run deploy
```

Stripe Payment Links and the webhook endpoint (`/api/stripe/webhook`) are configured in
the Stripe dashboard. The daily background sync is `GET /api/cron/sync`, called by a
scheduler with `Authorization: Bearer $CRON_SECRET`.

## Documentation

- [`CLAUDE.md`](CLAUDE.md): condensed spec covering tech stack, conventions, rules and scope.
- [`docs/architecture.md`](docs/architecture.md): data model, file structure, core flows,
  PnL logic.
- [`docs/roadmap.md`](docs/roadmap.md): tiered scope, from MVP to later versions.
- [`docs/decisions.md`](docs/decisions.md): log of non-obvious architectural decisions.
- [`docs/external-apis.md`](docs/external-apis.md): Helius, Jupiter, CoinGecko, Stripe,
  Resend integration details.
- [`docs/design-system.md`](docs/design-system.md): visual language and UI invariants.
