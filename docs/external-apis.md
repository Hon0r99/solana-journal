# External APIs

How Solana Trading Journal integrates with each third-party service: endpoints, auth,
rate limits, and caching strategy. Update this file whenever an integration is added or
changed.

Every service is on a free tier. Caching is not optional — it is what keeps us inside
those limits.

## Helius

- **Used for:** fetching parsed transactions for a wallet.
- **Endpoint:** `/v0/addresses/{address}/transactions` (enhanced transactions API).
- **Auth:** API key in env variable.
- **Rate limit (free tier):** 10 RPS, 100k requests/month.
- **History scope (journal pivot):** initial sync fetches the **last 30 days** only;
  `/journal` can extend in 30-day steps to a **6-month hard cap** — never beyond. This is
  much lower volume than the old "last 1000 transactions" rule, leaving plenty of free-tier
  headroom even with a daily incremental cron per user.
- **Pagination / bounding:** use `before` (older cursor) and `until` to bound a fetch to a
  date window rather than walking a fixed count. Incremental syncs fetch only what's newer
  than the last synced point.
- **Caching:** every successful response cached in D1 for **24h minimum**. Never call
  Helius for the same wallet+timerange combination twice.
- **Parsing note:** Helius only populates `events.swap` for some DEXes (Jupiter/Raydium/
  Orca). pump.fun/Meteora/etc. arrive as `type: "SWAP"` without it, so the parser falls
  back to net balance changes in `accountData` (see `docs/decisions.md`). No extra calls.

## Jupiter Price API

- **Used for:** current price of tokens (for unrealized PnL display) and historical
  SOL/USD price at trade time.
- **Endpoint:** `https://api.jup.ag/price/v2`
- **Auth:** none needed.
- **Rate limit:** generous, but still cache.
- **Caching:**
  - Current prices: **1h TTL**.
  - Historical at-trade-time prices: **permanent** (the price at a past block doesn't
    change — store it on the `trades` row at parse time via
    `sol_price_usd_at_time`).

## Jupiter Token Search (symbols)

- **Used for:** resolving asset mint → symbol/name (the swap parser only knows
  SOL/USDC/USDT). See `lib/jupiter/tokens.ts`.
- **Endpoint:** `GET https://lite-api.jup.ag/tokens/v2/search?query=<mints>` — **keyless**;
  accepts a comma-separated list of mints (batched, ~50 per call).
- **Caching:** **permanent** per mint in D1 (`token_metadata`); resolved symbols are stored
  on the trade rows at sync time. Resolution never blocks a sync (degrades to null).

## CoinGecko (historical SOL/USD)

- **Used for:** SOL/USD price at a trade's block date — needed to value SOL-paired trades
  in USD (Jupiter has no historical endpoint). Chosen 2026-05-23 (see `docs/decisions.md`).
- **Endpoint:** `GET /api/v3/coins/solana/history?date=DD-MM-YYYY&localization=false` →
  `market_data.current_price.usd`.
- **Auth:** optional demo API key via the `x-cg-demo-api-key` header
  (`COINGECKO_API_KEY`). Works keyless at low volume; a key avoids rate limits.
- **Rate limit (free/demo):** ~30 req/min, ~10k req/month.
- **365-day limit:** the free/demo tier only returns history within the **past 365 days**
  (older dates → error 10012 / HTTP 401). `getSolPriceUsdOnDate` swallows this and returns
  null, so trades older than a year get a null SOL price (USD value falls back to 0;
  SOL-denominated PnL stays exact) and the sync still completes.
- **Caching:** **permanent** per date in D1 (`sol_price_daily`) — history never changes.
  One fetch per unique trade date, ever.

## Stripe

- **Used for:** payments.
- **Setup:** two Payment Links created manually in the Stripe dashboard
  (**monthly $10, yearly $99**; lifetime $149 optional later). Each link includes
  `client_reference_id=user_id` and a prefilled `customer_email`. Both monthly and yearly
  are subscriptions (`mode=subscription`); map the price/interval to `subscription_type`.
- **Webhook endpoint:** `/api/stripe/webhook`.
- **Webhook events to handle:**
  - `checkout.session.completed`
  - `customer.subscription.deleted`
  - `customer.subscription.updated`
- **Security:** webhook secret stored in an env variable. **Verify the signature on every
  request** — on Workers use `constructEventAsync` + `Stripe.createSubtleCryptoProvider()`
  (the sync `constructEvent` needs Node crypto).
- **Env vars:** `STRIPE_WEBHOOK_SECRET`, `STRIPE_SECRET_KEY`, and the link URLs
  `STRIPE_PAYMENT_LINK_MONTHLY` / `STRIPE_PAYMENT_LINK_LIFETIME`. The app appends
  `client_reference_id` (user id) and `prefilled_email` to each link at render time.
- **Mapping:** `checkout.session.completed` carries `client_reference_id` (→ user). Monthly
  and yearly are both `mode=subscription`; distinguish them by the subscription's price /
  billing interval (→ `subscription_type`). If a lifetime ($149) link is added later it is
  `mode=payment`. Later subscription events are matched to the user via the stored
  `stripe_customer_id`.

## Resend

- **Used for:** magic link emails, payment confirmation emails, and (future) weekly
  digest.
- **Auth:** API key in env variable.
- **Rate limit (free tier):** 3000 emails/month, 100/day.

## Cloudflare R2 (trade screenshots) — new, optional

- **Used for:** storing optional screenshots attached to a trade note (`trade_notes
  .screenshot_url`). This is the only feature that needs object storage.
- **Status:** **new binding, not yet wired.** Flag before adding the bucket + binding to
  `wrangler.toml`. The screenshot upload is low-priority within Tier 1, so R2 can come last.
- **Access:** R2 binding via `getCloudflareContext()` (same pattern as the `DB` binding).
- **Free tier:** 10 GB storage, generous Class A/B operations; well within budget for
  occasional screenshots. Egress is free.
- **Notes:** generate a key per upload (e.g. `notes/{user_id}/{note_id}/{uuid}`), validate
  content type + size server-side, store the resulting URL on the note. Serve via a Worker
  route or a public/custom-domain bucket (decide at wiring time).

## Free-tier budget summary

| Service | Limit | Mitigation |
| --- | --- | --- |
| Cloudflare Workers | 100k requests/day | server-render, avoid chatty endpoints |
| Cloudflare D1 | 5M reads/day, 100k writes/day | cache reads, batch writes |
| Cloudflare R2 | 10 GB, free egress | small per-note screenshots only; optional feature |
| Helius | 100k calls/month, 10 RPS | 30-day initial / 6-month cap, 24h D1 cache, never repeat wallet+timerange |
| Jupiter Price | generous | 1h cache (current prices, when used) |
| CoinGecko | ~30/min, ~10k/month | permanent per-date cache; one fetch per trade date |
| Resend | 3000/month, 100/day | transactional only in MVP |
