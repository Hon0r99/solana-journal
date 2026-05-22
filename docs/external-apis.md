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
- **Pagination:** yes — use the `before` parameter to paginate older transactions.
- **Caching:** every successful response cached in D1 for **24h minimum**. Never call
  Helius for the same wallet+timerange combination twice.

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

## Stripe

- **Used for:** payments.
- **Setup:** two Payment Links created manually in the Stripe dashboard
  (monthly $5, lifetime $29). Each link includes `client_reference_id=user_id` and a
  prefilled `customer_email`.
- **Webhook endpoint:** `/api/stripe/webhook`.
- **Webhook events to handle:**
  - `checkout.session.completed`
  - `customer.subscription.deleted`
  - `customer.subscription.updated`
- **Security:** webhook secret stored in an env variable. **Verify the signature on every
  request.**

## Resend

- **Used for:** magic link emails, payment confirmation emails, and (future) weekly
  digest.
- **Auth:** API key in env variable.
- **Rate limit (free tier):** 3000 emails/month, 100/day.

## Free-tier budget summary

| Service | Limit | Mitigation |
| --- | --- | --- |
| Cloudflare Workers | 100k requests/day | server-render, avoid chatty endpoints |
| Cloudflare D1 | 5M reads/day, 100k writes/day | cache reads, batch writes |
| Helius | 100k calls/month, 10 RPS | 24h D1 cache, never repeat wallet+timerange |
| Jupiter Price | generous | 1h cache (current), permanent (historical) |
| Resend | 3000/month, 100/day | transactional only in MVP |
