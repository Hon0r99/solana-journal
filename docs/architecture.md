# Architecture

Data model, file structure, core flows, and PnL logic for Solana Trading Journal.

## Data model (initial schema)

These are the core tables. Write proper numbered SQL migrations for them in `/migrations`.

### `users`
| column | type | notes |
| --- | --- | --- |
| `id` | uuid | primary key |
| `email` | text | unique |
| `wallet_address` | text | the user's Solana wallet |
| `subscription_status` | text | `trial` \| `active` \| `cancelled` \| `expired` |
| `subscription_type` | text | `monthly` \| `lifetime` \| null |
| `stripe_customer_id` | text | nullable |
| `trial_ends_at` | timestamp | |
| `subscription_ends_at` | timestamp | nullable |
| `created_at` | timestamp | |
| `updated_at` | timestamp | |

### `magic_links`
| column | type | notes |
| --- | --- | --- |
| `id` | uuid | |
| `email` | text | |
| `token` | text | hashed |
| `expires_at` | timestamp | 15 min from creation |
| `used_at` | timestamp | nullable |
| `created_at` | timestamp | |

### `sessions`
| column | type | notes |
| --- | --- | --- |
| `id` | uuid | |
| `user_id` | uuid | foreign key → `users.id` |
| `token` | text | hashed, stored in httpOnly cookie |
| `expires_at` | timestamp | 30 days |
| `created_at` | timestamp | |

### `trades` (parsed swap transactions)
| column | type | notes |
| --- | --- | --- |
| `id` | uuid | |
| `user_id` | uuid | foreign key → `users.id` |
| `wallet_address` | text | |
| `transaction_signature` | text | unique per wallet |
| `block_time` | timestamp | |
| `dex` | text | `jupiter` \| `raydium` \| `orca` |
| `token_in_mint` | text | |
| `token_in_symbol` | text | nullable |
| `token_in_amount` | numeric | |
| `token_in_decimals` | integer | |
| `token_out_mint` | text | |
| `token_out_symbol` | text | nullable |
| `token_out_amount` | numeric | |
| `token_out_decimals` | integer | |
| `sol_price_usd_at_time` | numeric | nullable — fetched from Jupiter at parse time |
| `raw_data` | json | raw Helius response, for debugging |
| `note` | text | nullable — user's note on the trade |
| `created_at` | timestamp | |

### `positions` (result of FIFO calculation, cached)
| column | type | notes |
| --- | --- | --- |
| `id` | uuid | |
| `user_id` | uuid | foreign key → `users.id` |
| `token_mint` | text | |
| `token_symbol` | text | |
| `total_bought_amount` | numeric | |
| `total_sold_amount` | numeric | |
| `current_holding` | numeric | |
| `realized_pnl_usd` | numeric | |
| `realized_pnl_sol` | numeric | |
| `average_buy_price_usd` | numeric | |
| `last_calculated_at` | timestamp | |

### `sync_jobs` (track last sync per wallet)
| column | type | notes |
| --- | --- | --- |
| `id` | uuid | |
| `wallet_address` | text | |
| `last_signature` | text | oldest tx signature already parsed |
| `last_synced_at` | timestamp | |
| `status` | text | `pending` \| `syncing` \| `completed` \| `failed` |

## Core flows

### Onboarding flow
1. User lands on `/` (landing page).
2. Clicks "Track my wallet".
3. Goes to `/start` — form with: email, wallet address.
4. Submits → server creates pending user, sends magic link to email.
5. User clicks link → `/auth/verify?token=...` → server validates, creates session,
   redirects to `/dashboard`.
6. Dashboard shows loading state while initial sync runs in background.
7. First sync: fetch last 1000 transactions for the wallet, parse swaps, calculate
   positions, populate database.
8. Once sync completes, dashboard renders with data.

### Daily usage flow
1. User logs in via magic link (only when session expired).
2. Lands on `/dashboard`.
3. Sees: total realized PnL (USD), win rate, total trades, best/worst trade, PnL chart
   over time.
4. Can navigate to `/trades` for the full list, click any trade to view details and add a
   note.
5. Can navigate to `/positions` to see current holdings with unrealized PnL.
6. Manual refresh button triggers re-sync (max once per hour per user, hard rate limit).

### Payment flow
1. New user gets a 7-day free trial automatically.
2. Trial expires → dashboard shows a paywall card with two CTAs: "$5/month" or
   "$29 lifetime".
3. Click → Stripe Payment Link with `client_reference_id=user_id` and `customer_email`
   prefilled.
4. After payment → Stripe webhook to `/api/stripe/webhook`.
5. Webhook updates `subscription_status='active'`, `subscription_type`, and dates.
6. User refreshes dashboard, paywall gone.

### Sync flow (background)
1. Triggered: on first login, on manual refresh, or by cron (once per day per user, on a
   staggered schedule to spread Helius API calls).
2. Fetch transactions from Helius newer than `sync_jobs.last_signature`.
3. For each transaction, detect if it's a swap (Jupiter / Raydium / Orca instruction).
4. Parse swap details: token in, token out, amounts.
5. Insert into `trades` table.
6. Recalculate positions for affected tokens using FIFO.
7. Update `sync_jobs.last_signature` and `last_synced_at`.

## PnL calculation logic

This is the most important business logic in the product. Get it right.

**Method: FIFO (First In, First Out).**

For each token mint a user has traded:
1. Sort all trades involving this token chronologically.
2. Maintain a stack of "lots", each lot = `{amount, cost_in_sol, cost_in_usd, timestamp}`.
3. On a **buy** (`token_out` == this token): push a new lot onto the stack.
4. On a **sell** (`token_in` == this token): pop from the front of the stack (oldest
   first), filling the sell amount across one or more lots. For each consumed lot:
   - `realized_pnl_lot = (sell_price - buy_price) * consumed_amount`
   - Sum these into the position's `realized_pnl_usd` and `realized_pnl_sol`.
5. After all trades processed:
   - Remaining lots = current holdings (used for unrealized PnL).
   - `current_holding = sum of remaining lot amounts`.
   - `average_buy_price = weighted average of remaining lot prices`.

### Edge cases to handle
- **Trade against SOL vs USDC vs other token** → need a consistent USD reference. Use SOL
  price in USD at the time of trade (from Jupiter Price API, fetched and stored at parse
  time).
- **Token-to-token swaps not involving SOL or stablecoin** → treat as a sell of
  `token_in` + a buy of `token_out`, both valued in USD at the time of the trade.
- **Failed transactions** → ignore.
- **Very small trades (dust)** → still count them, but make sure they don't break UI
  display.

### MVP simplification
Start with realized PnL only on **SOL-paired and stablecoin-paired** trades (token swaps
against SOL, USDC, USDT). Token-to-token swaps can be deferred to v1.1 if they introduce
complexity.

## File / folder structure

```
solana-trading-journal/
├── app/
│   ├── (marketing)/
│   │   ├── page.tsx                    # landing page
│   │   ├── pricing/page.tsx
│   │   └── layout.tsx
│   ├── (app)/
│   │   ├── dashboard/page.tsx
│   │   ├── trades/page.tsx
│   │   ├── trades/[id]/page.tsx
│   │   ├── positions/page.tsx
│   │   ├── settings/page.tsx
│   │   └── layout.tsx                  # auth check
│   ├── start/page.tsx                  # onboarding form
│   ├── auth/verify/route.ts            # magic link validation
│   └── api/
│       ├── auth/
│       │   ├── magic-link/route.ts
│       │   └── logout/route.ts
│       ├── sync/route.ts               # trigger wallet sync
│       ├── trades/route.ts             # list trades
│       ├── trades/[id]/note/route.ts   # update note
│       └── stripe/webhook/route.ts
├── components/
│   ├── ui/                             # shadcn components
│   ├── dashboard/
│   │   ├── pnl-card.tsx
│   │   ├── win-rate-card.tsx
│   │   ├── pnl-chart.tsx
│   │   └── recent-trades.tsx
│   └── shared/
├── lib/
│   ├── db/
│   │   ├── schema.ts                   # type definitions
│   │   └── queries.ts                  # db query functions
│   ├── helius/
│   │   ├── client.ts
│   │   ├── parser.ts                   # parse swap from raw tx
│   │   └── types.ts
│   ├── jupiter/
│   │   ├── client.ts
│   │   └── prices.ts
│   ├── pnl/
│   │   ├── fifo.ts                     # FIFO calculation
│   │   └── aggregator.ts               # aggregate to positions
│   ├── auth/
│   │   ├── magic-link.ts
│   │   └── session.ts
│   └── stripe/
│       └── webhook.ts
├── migrations/
│   ├── 0001_initial.sql
│   └── ...
├── docs/
│   ├── architecture.md
│   ├── roadmap.md
│   ├── decisions.md
│   └── external-apis.md
├── CLAUDE.md
├── README.md
├── wrangler.toml
├── package.json
└── tsconfig.json
```
