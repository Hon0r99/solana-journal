# Solana Trading Journal

> See your real Solana PnL. Stop guessing.

A web SaaS that lets Solana traders track realized PnL, win rate, and trade history by
connecting their wallet address. It parses on-chain swap transactions via Helius,
calculates PnL using FIFO accounting, and shows it all in a clean dashboard.

Indie product, MVP scope, built to run entirely on free tiers (only fixed cost is the
domain, ~$12/year).

## Tech stack

Next.js 15 (App Router) · Cloudflare Pages + Workers · Cloudflare D1 (SQLite) · custom
magic-link auth · Stripe Payment Links · Resend · Helius + Jupiter APIs · shadcn/ui +
Tailwind · Recharts · vitest · pnpm.

## Local development

> The app is not scaffolded yet — these steps describe the intended setup.

```bash
pnpm install
cp .env.example .env.local   # fill in the keys below
pnpm dev
```

### Required environment variables

| Variable | Used by |
| --- | --- |
| `HELIUS_API_KEY` | Helius transaction parsing |
| `RESEND_API_KEY` | magic link + payment emails |
| `STRIPE_WEBHOOK_SECRET` | verify Stripe webhook signatures |
| `MAGIC_LINK_SIGNING_SECRET` | sign/verify magic link tokens |

(Jupiter Price API needs no key.)

### Database (Cloudflare D1)

```bash
# apply migrations locally
pnpm wrangler d1 migrations apply <DB_NAME> --local
```

## Deployment

Hosted on Cloudflare Pages, with Route Handlers running on Cloudflare Workers via OpenNext
/ `@cloudflare/next-on-pages`. Configuration lives in `wrangler.toml`.

```bash
# apply migrations to the remote D1 database
pnpm wrangler d1 migrations apply <DB_NAME> --remote
# build + deploy
pnpm run deploy
```

Stripe Payment Links and the webhook endpoint (`/api/stripe/webhook`) are configured in
the Stripe dashboard.

## Documentation

- [`CLAUDE.md`](CLAUDE.md) — condensed spec: tech stack, conventions, rules, MVP scope.
- [`docs/architecture.md`](docs/architecture.md) — data model, file structure, core flows,
  PnL logic.
- [`docs/roadmap.md`](docs/roadmap.md) — MVP scope and post-MVP versions.
- [`docs/decisions.md`](docs/decisions.md) — log of non-obvious architectural decisions.
- [`docs/external-apis.md`](docs/external-apis.md) — Helius, Jupiter, Stripe, Resend
  integration details.
