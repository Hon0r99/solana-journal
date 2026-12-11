# Implementation plan

> **Historical (tracker MVP).** This is the original phased build order for the PnL tracker,
> which shipped (Phases 0–10 done; Phase 11 deploy pending). The product has since pivoted to
> a reflection-first journal — for the current work, see **`docs/migration-plan.md`**. Kept
> here for reference on how the foundation was built.

The step-by-step build order for the MVP. We work **one phase at a time, top to bottom**.
Each step is sized to be implemented, verified, and committed on its own.

**How we work each step**
1. Implement the listed files.
2. Verify (the "Verify" line — build, unit test, or manual check).
3. Commit a logical chunk with a clear message.
4. Tick the box, move to the next step.

**Ordering logic:** auth gates the app → ingestion brings data in → FIFO turns data into PnL
→ sync wires it together → the UI displays it → payments gate access → deploy.
Phases 2 and 3 (parser, FIFO) are pure, unit-tested logic with no infra dependency, so they
can be pulled earlier if we'd rather de-risk the core math first.

Legend: `[ ]` todo · `[~]` in progress · `[x]` done.

---

## Phase 0 — Shared foundation
*Goal: the primitives every later phase needs.*

- [x] `lib/ids.ts` — id generation (`crypto.randomUUID()`, available on Workers).
- [x] `lib/crypto.ts` — token generation + keyed (HMAC-SHA256) token hashing (Web Crypto).
- [ ] `lib/money.ts` — **deferred to Phase 2/3.** Nothing consumes it yet; the
      BigInt-vs-decimal call is better made against the real parser/FIFO code.
- [x] `lib/constants.ts` — known mints (SOL, USDC, USDT) + DEX program IDs (verify the
      latter against Helius responses in Phase 2).
- [x] `lib/db/queries.ts` — typed-wrapper pattern + user/magic-link/session helpers.
- [x] *(added)* `lib/validation.ts` (zod), `lib/email.ts` (Resend), `components/ui`
      (button/input/label, hand-rolled, no Radix).
- **Verify:** ✅ `pnpm typecheck` + `pnpm build` clean.
- **Commit:** `feat: shared lib foundation (ids, crypto, money, db queries)`

## Phase 1 — Auth (magic link + sessions)
*Goal: a working passwordless login loop. Nothing else is reachable without it.*

- [x] `/start` form — react-hook-form + zod (email + Solana address validation).
- [x] `lib/auth/magic-link.ts` — create (hashed token, 15-min expiry) + verify (mark used).
- [x] `lib/auth/session.ts` — create session (hashed token, httpOnly cookie, 30 days),
      `getCurrentUser()`.
- [x] `POST /api/auth/magic-link` — zod-validate, upsert pending user with 7-day trial,
      store magic link, email it via Resend (dev fallback logs the link when no key).
- [x] Resend email template for the magic link.
- [x] `GET /auth/verify` — validate token → create session → redirect `/dashboard`.
- [x] `POST /api/auth/logout` — clear cookie + delete session row.
- [x] `app/(app)/layout.tsx` — enforce auth (`force-dynamic`; redirect to `/start`).
- **Verify:** ✅ live loop tested via curl against local D1 — signup writes user,
      verify sets the cookie + redirects, gate blocks `/dashboard` without it, token is
      single-use, logout revokes server-side.
- **Commit:** a few chunks (`feat: onboarding form`, `feat: magic-link auth`, `feat: sessions`)

## Phase 2 — Transaction ingestion (Helius)
*Goal: pull a wallet's swaps and turn raw transactions into trade records.*

- [x] Migration `0002` — Helius response cache (keyed by wallet + cursor, `''` = first page).
- [x] `lib/helius/types.ts` — enhanced-transactions types (modeled around `events.swap`).
- [x] `lib/helius/client.ts` — `fetchTransactionsPage` (cached ≥24h per wallet+cursor) +
      `fetchRecentTransactions` (paginates with `before` up to a max count).
- [x] `lib/helius/parser.ts` — `parseSwap`: maps `events.swap` → trade rows; ignores failed
      txs, non-jupiter/raydium/orca sources, non-quote (token-to-token), and ambiguous
      multi-leg swaps.
- [x] `lib/helius/parser.test.ts` — 8 unit tests (buy/sell, stablecoin, all skip cases).
- **Verify:** ✅ `pnpm test` (8/8), typecheck + build clean, migration applies locally.
      ⏳ Live fetch against a real wallet still pending a real `HELIUS_API_KEY` in `.dev.vars`.
- **Commit:** `feat: helius client + caching`, `feat: swap parser + tests`

## Phase 3 — PnL engine (FIFO)
*Goal: the most important business logic — turn trades into realized PnL + positions.*

- [x] `lib/money.ts` — `rawToNumber` (base-unit string → number); PnL math uses f64.
- [x] `lib/jupiter/client.ts` + `lib/jupiter/prices.ts` — current USD prices + SOL/USD.
      ⚠️ Jupiter has **no historical** endpoint; SOL/USD-at-trade-time sourcing is an open
      Phase 4 decision. Current-price 1h cache deferred (no consumer until v1.1 unrealized).
- [x] `lib/pnl/fifo.ts` — pure FIFO → realized PnL (USD + SOL), remaining lots, holding,
      weighted avg cost. Uncovered sells (buy predates window) ignored for PnL.
- [x] `lib/pnl/aggregator.ts` — `tradeToAssetEvent` (SOL/stablecoin valuation) +
      `aggregatePositions` (group by mint, run FIFO). Pure; Phase 4 upserts the rows.
- [x] `lib/pnl/fifo.test.ts` + `lib/pnl/aggregator.test.ts` — 12 tests (multiple lots,
      partial fills, dust, sell-no-buy, oversell, SOL- vs USDC-paired, grouping).
- **Verify:** ✅ `pnpm test` (20/20 total), typecheck + build clean.
- **Commit:** `feat: jupiter prices`, `feat: FIFO PnL engine + tests`

## Phase 4 — Sync orchestration
*Goal: wire ingestion + PnL together behind one trigger.*

- [x] CoinGecko historical SOL/USD client (`lib/coingecko`) + permanent per-date D1 cache
      (migration `0003`, `sol_price_daily`). Optional `COINGECKO_API_KEY` (works keyless).
- [x] `lib/sync/sync-wallet.ts` — `syncWallet`: fetch (cached) → parse → enrich with
      CoinGecko SOL/USD per block date → batch insert (dedup on wallet+signature) →
      recompute all positions → `sync_jobs` status transitions.
- [x] `POST /api/sync` — auth, rate limit (1/hour via `sync_jobs.last_synced_at`),
      concurrency guard (409 if already syncing), clean 500 on failure.
- [x] Initial sync triggered in the background (`ctx.waitUntil`) on first login in
      `/auth/verify` (also retries after a failed sync).
- **Verify:** ✅ live: 401 without auth, login triggers a background sync that creates the
      `sync_jobs` row (`syncing → failed` without a Helius key), concurrency guard returns
      409. Typecheck/build/tests clean; migration applies. ⏳ happy path (parse→insert→
      positions) needs real `HELIUS_API_KEY` (+ optional `COINGECKO_API_KEY`).

## Phase 5 — Dashboard
*Goal: show the numbers. First screen with real data.*

- [x] Extended FIFO to emit per-sell realized PnL (`realizedSells`) + `aggregateRealizedSells`
      — needed for win rate, best/worst, and the time series. Stats computed on read
      (`dashboard/stats.ts`), no schema change.
- [x] Stats: realized PnL (USD + SOL), win rate, total trades, best/worst trade.
- [x] `StatCard` (replaces the pnl-card/win-rate-card placeholders), `recent-trades` wired
      to real trades, `pnl-chart` (Recharts area chart, cumulative PnL last 90 days, client).
- [x] States: syncing / empty / failed; `RefreshButton` → `POST /api/sync` (handles 429/409).
- [x] `lib/format.ts` — display helpers (USD, signed USD/SOL, %, amount, address).
- **Verify:** ✅ live — populated dashboard renders correct FIFO numbers from D1
      (+$30.00 realized, 100% win rate), states render; tests 23/23, typecheck + build clean.
- **Commit:** `feat: dashboard stats + chart`

## Phase 6 — Trades list, detail, notes
*Goal: browse and annotate trades.*

- [x] `/trades` — server component, table + filters by token (symbol/mint), date range,
      and profit/loss, all via URL search params (GET form; no JS needed). Per-trade
      realized P/L from `aggregateRealizedSells`. (No `GET /api/trades` route — the page
      filters server-side; the stub was removed.)
- [x] `/trades/[id]` — detail view (legs, DEX, SOL price, realized P/L, Solscan link).
- [x] Editable note via **Server Action** (`saveTradeNote`, zod-validated, ownership in the
      query's WHERE) + client `NoteEditor`. (No `PATCH` route — convention prefers Server
      Actions for mutations; the stub was removed.)
- [x] `lib/format.ts` `formatLeg` shared across recent-trades, list, and detail.
- **Verify:** ✅ live — list shows correct per-trade P/L (+$30 / −$20), profit/loss + token
      filters return the right rows, detail renders P/L + existing note. Tests 23/23,
      typecheck + build clean.
- **Commit:** `feat: trades list + filters`, `feat: trade detail + notes`

## Phase 7 — Positions
*Goal: current holdings. (Unrealized PnL is deferred to v1.1.)*

- [x] `/positions` — table from the `positions` table: token, holding, avg buy price,
      realized P/L (sorted by realized P/L). `getPositionsByUser` query; `formatPrice` for
      sub-dollar tokens. Empty state + a note that unrealized PnL is coming later.
- **Verify:** ✅ live — holdings render with realized P/L per token (+$30 / −$20) and
      sub-dollar avg price ($0.000021). Typecheck + build clean.
- **Commit:** `feat: positions page`

## Phase 8 — Payments + trial gating
*Goal: gate the app behind the trial / subscription.*

- [x] Trial set at signup (7 days) — confirmed (Phase 1 `createUser`).
- [x] `lib/subscription.ts` `hasActiveAccess`; `(app)` layout gates ALL app pages — renders
      `Paywall` (header/sign-out kept) when trial expired / not active.
- [x] `Paywall` builds the two Stripe Payment Link URLs with `client_reference_id` +
      `prefilled_email` (links from env; graceful when unset).
- [x] `lib/stripe/webhook.ts` + `POST /api/stripe/webhook` — verify via
      `constructEventAsync` + `createSubtleCryptoProvider` (Workers); handle
      checkout.session.completed (→ activate, mode→type), subscription.updated (→ period),
      subscription.deleted (→ cancelled). User matched by `client_reference_id` /
      `stripe_customer_id`.
- [x] Payment confirmation email (Resend) on checkout completed.
- [x] Env: `STRIPE_SECRET_KEY`, `STRIPE_PAYMENT_LINK_MONTHLY/_LIFETIME`.
- **Verify:** ✅ live — expired trial shows the paywall; a hand-signed
      checkout.session.completed (valid sig → 200, bad sig → 400) flips the user to
      active/monthly and the paywall disappears. Typecheck + build + tests (23/23) clean.
- **Commit:** `feat: paywall + trial gating`, `feat: stripe webhook`

## Phase 9 — Settings
*Goal: let users manage their account.*

- [x] `/settings` — email (read-only), wallet form, subscription status (trial / monthly+
      renewal / lifetime).
- [x] Change wallet via Server Action: validate (zod), update wallet, wipe stale
      trades/positions/sync_job, trigger a fresh sync (`ctx.waitUntil`).
- [x] Cancel/manage subscription via Stripe billing portal (Server Action creates a portal
      session; shown for active monthly subscribers).
- **Verify:** ✅ settings page renders (email, wallet, trial status). Typecheck + build clean.
      Wallet-change / portal Server Actions typechecked (portal needs real Stripe; actions
      aren't curl-testable via the Next action protocol).
- **Commit:** `feat: settings page`

## Phase 10 — Polish
*Goal: make it feel finished.*

- [x] `app/(app)/loading.tsx` (skeleton) + `error.tsx` (retry) + global `not-found.tsx`.
      Per-page empty states already exist (dashboard/trades/positions).
- [x] Mobile: tables scroll horizontally (`overflow-x-auto` + min-width); nav wraps.
- [x] PostHog analytics (`posthog-js`, approved): client `PostHogProvider` with manual
      pageview capture; no-op when `NEXT_PUBLIC_POSTHOG_KEY` is unset.
- [x] Copy/a11y: labelled inputs, `aria-busy` on loading, button text — light pass.
- **Verify:** ✅ home/pricing 200 (provider doesn't break SSR), 404 returns 404,
      typecheck + build + tests (23/23) clean.
- **Commit:** `chore: empty states + polish`, `feat: analytics`

## Phase 11 — Deploy
*Goal: ship to production on Cloudflare.*

- [ ] `pnpm wrangler d1 create solana-trading-journal` → paste `database_id` into
      `wrangler.toml`; run `pnpm db:migrate:remote`.
- [ ] Set secrets: `wrangler secret put` for HELIUS_API_KEY, RESEND_API_KEY,
      STRIPE_WEBHOOK_SECRET, MAGIC_LINK_SIGNING_SECRET.
- [ ] Create the two Stripe Payment Links + the webhook endpoint in the Stripe dashboard.
- [ ] Daily staggered cron sync (Workers cron trigger). ⚠️ Cron handler with OpenNext needs
      a small bit of wiring — design when we get here.
- [ ] `pnpm deploy` (opennextjs-cloudflare build + deploy).
- [ ] Custom domain.
- [ ] End-to-end smoke test on production.
- **Verify:** full onboarding → sync → dashboard → payment flow works in production.
- **Commit:** `chore: production deploy config`

---

## Dependencies we may add later (flag before installing)
- A decimal library (Phase 0) — only if BigInt/manual handling proves clumsy.
- `posthog-js` (Phase 10) — analytics.
- `@solana/web3.js` — only if base58 address validation needs more than a length/charset check.

## Out of scope for this plan (post-MVP)
See `docs/roadmap.md`: token-to-token PnL, unrealized PnL, CSV export, multi-wallet,
Phantom connect, multi-chain, tax reports, AI insights.
