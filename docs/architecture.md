# Architecture

Data model, file structure, core flows, and PnL logic for Solana Trading Journal.

> **Pivot note (2026-05):** the product moved from a PnL *tracker* to a reflection-first
> *journal*. The trades/PnL/auth/payments foundation stays; the journal data model (notes,
> templates, tags) and the page set are new. See `docs/decisions.md` for the rationale and
> `docs/migration-plan.md` for the step-by-step codebase evolution.

## Data model

The schema is split between **kept** tables (built for the tracker, mostly unchanged),
**modified** tables (new columns), and **new** tables (the journal). All schema changes are
numbered SQL migrations in `/migrations`. Numeric amounts/prices are stored as `TEXT` to
preserve precision; timestamps are ISO-8601 `TEXT` (UTC).

### Kept (unchanged)
- `magic_links`, `sessions` — auth.
- `positions` — cached FIFO result per token.
- `sync_jobs` — last sync per wallet.
- `helius_cache` (migration 0002), `sol_price_daily` (0003), `token_metadata` (0005) —
  external-API caches.

### Modified: `users`
Existing fields stay (`id`, `email`, `wallet_address`, subscription columns, timestamps).
Add:

| column | type | notes |
| --- | --- | --- |
| `trading_style` | text | `memecoin_sniper` \| `swing_trader` \| `dca_accumulator` \| `news_trader` \| `mixed` \| null |
| `onboarding_completed_at` | timestamp | nullable — null ⇒ user still in onboarding |

### Modified: `trades`
All existing columns stay (including the legacy free-text `note` column — see migration
plan; it is *not* the structured note). Add:

| column | type | notes |
| --- | --- | --- |
| `note_id` | uuid | FK → `trade_notes.id`, nullable |
| `template_id` | uuid | FK → `templates.id`, nullable (template used for this trade's note) |
| `has_note` | boolean | default false — denormalized for fast "needs reflection" filtering |

### New: `templates`
Both pre-built (system) and user-created templates.

| column | type | notes |
| --- | --- | --- |
| `id` | uuid | primary key |
| `user_id` | uuid | FK → `users.id`, **nullable** — null ⇒ system template, visible to all |
| `name` | text | |
| `trading_style` | text | the style this template is associated with, nullable |
| `is_system` | boolean | true for the 4 pre-built ones, false for user-created |
| `fields` | json | array of field definitions (see below) |
| `created_at`, `updated_at` | timestamp | |

`fields` JSON — array of:
```json
{
  "id": "thesis",
  "label": "Why this trade",
  "type": "text",
  "section": "pre",
  "required": false,
  "placeholder": "What's your thesis?",
  "options": ["a", "b"],
  "suffix": "x"
}
```
Field types: `text` (textarea), `text_short` (single-line), `number`, `select` (single),
`multiselect`, `boolean`, `date`. `section` is `pre` or `post`. `options` only for
select/multiselect; `suffix`/`placeholder` optional.

### New: `trade_notes`
The structured note attached to a trade. **One note per trade.**

| column | type | notes |
| --- | --- | --- |
| `id` | uuid | primary key |
| `user_id` | uuid | FK → `users.id` |
| `trade_id` | uuid | FK → `trades.id`, **unique** (one note per trade) |
| `template_id` | uuid | FK → `templates.id`, nullable (which template was used) |
| `pre_trade_data` | json | answers to pre-section fields, keyed by field id |
| `post_trade_data` | json | answers to post-section fields, keyed by field id |
| `screenshot_url` | text | nullable — R2 URL if a screenshot was attached |
| `external_link` | text | nullable — link to news/tweet that influenced the trade |
| `created_at`, `updated_at` | timestamp | |

### New: `tags`
Per-user tags.

| column | type | notes |
| --- | --- | --- |
| `id` | uuid | primary key |
| `user_id` | uuid | FK → `users.id` — tags are per-user |
| `name` | text | |
| `color` | text | optional hex color for UI |
| `is_system_suggested` | boolean | for pre-suggested tags |
| `created_at` | timestamp | |

System-suggested tags are **created per user on onboarding** (not seeded globally):
`planned`, `fomo`, `revenge`, `dca`, `news`, `signal`, `panic-sell`, `diamond-hands`,
`snipe`, `lesson`.

### New: `trade_note_tags`
Many-to-many between notes and tags.

| column | type | notes |
| --- | --- | --- |
| `note_id` | uuid | FK → `trade_notes.id` |
| `tag_id` | uuid | FK → `tags.id` |
| — | — | primary key: `(note_id, tag_id)` |

### New: note search (FTS5) — schema only
Set up a D1 FTS5 virtual table over note text now, **unused in this version** (search is a
Tier 2 feature). Indexing it later only needs wiring, not a migration.

### Indexes
- `trades(user_id, block_time DESC)` — journal timeline (the existing ascending index works;
  SQLite scans it backwards).
- `trades(user_id, has_note)` — "needs reflection" queries.
- `trade_notes(trade_id)` unique, `trade_note_tags(tag_id)`, `tags(user_id)`,
  `templates(user_id)`.

### Data integrity rules
- A trade has **at most one** note (`trade_notes.trade_id` unique).
- Deleting a **user-created** template ⇒ set `trade_notes.template_id = NULL` for affected
  notes. Never delete the notes.
- Deleting a **tag** ⇒ remove `trade_note_tags` rows only. Don't touch notes.
- **System templates cannot be deleted or edited.** Editing one creates a user-owned copy.
- Backward compat: existing users with trades synced beyond 30 days keep them — don't
  delete; just don't fetch more on future syncs. New columns default null/false.

## Pre-built templates (system templates)

Seeded into `templates` with `user_id = NULL`, `is_system = TRUE`. The full field
definitions are the source of truth in the seed migration — summary here:

- **Memecoin Snipe** (`memecoin_sniper`) — pre: source, why_this_one, target_multiplier (x),
  hard_stop_pct (%), max_hold_time, conviction (1–5). post: what_went_different.
- **Swing Trade** (`swing_trader`) — pre: setup_type (breakout/pullback/reversal/range/trend
  continuation), confluence, target_price, stop_loss, expected_hold, risk_reward. post:
  followed_plan (yes/partial/no), lesson.
- **DCA / Accumulator** (`dca_accumulator`) — pre: token_thesis, dca_step,
  conviction_at_level (1–5), average_entry_so_far, next_trigger. post: outcome_vs_thesis.
- **News Play** (`news_trader`) — pre: catalyst, external_link_field, why_reacts,
  edge_timing (early/on-time/late), target_window, stop_if_disproven. post: news_played_out.

Mixed/undecided users default to the **Swing Trade** template.

## Core flows

### Onboarding flow (new)
Triggered after magic-link verification for users with `onboarding_completed_at IS NULL`.
Onboarding routes are auth-required but do **not** require completed onboarding.

1. **Screen 1 — What this is.** "This isn't just a tracker. It's a journal." Three bullets
   (notes per trade, find patterns through reflection, templates make it fast). CTA → next.
2. **Screen 2 — Trading style.** Single-select of 5 styles. On select: set
   `users.trading_style`, create the system-suggested tags for this user, and mark the
   style-matched template as the user's pinned/favorite (a UI concept).
3. **Screen 3 — Journal first trade.** In parallel, kick off the initial 30-day sync. Once
   it completes (or after a short skeleton wait), find the user's **largest winning trade**
   in the last 30 days, pre-populate the style-matched template (Swing Trade if Mixed), and
   prompt "Journal this one — takes 30 seconds." User fills it or skips. On submit/skip: set
   `onboarding_completed_at`, redirect to `/dashboard`.
   - **Fresh wallet (no trades in 30 days):** skip screen 3 → dashboard with a "No trades
     yet — your journal is ready when you make your first trade" empty state.

### Daily usage flow
1. User opens app → `/dashboard` (this-week focus + reflection prompts).
2. From any trade → `/trade/[id]` (the note page).
3. From `/journal` → full timeline by day.
4. From `/tags/[tag]` → all trades with that tag + aggregate stats.

### Adding a note to a trade
1. Click "Add note" / "Journal this trade" anywhere → `/trade/[id]`.
2. See auto-populated trade metadata + a template selector (defaults to most-used or
   style-matched) + collapsible "Before the trade" / "After the trade" sections + tags input
   + optional screenshot + optional external link.
3. Inputs **autosave ~2s** after the last change (Save button still present). On save: write
   `trade_notes`, set `trades.note_id` + `trades.has_note = true`. Toast "Saved".
4. Always editable later; no final-submit. Changing template mid-edit warns that fields not
   in the new template will be lost (confirm first).

### Loading more history
1. Initial sync = last 30 days.
2. `/journal` shows "Load 30 more days" when at the end of the loaded range.
3. Each click extends by 30 days, up to a **6-month** total. Beyond that: "History limited
   to 6 months — journals are forward-looking tools."

### Sync flow
1. Triggered on first login (initial 30-day sync) or by a daily background cron (incremental
   per user).
2. Helius enhanced-transactions call **bounded by date** (`before` / `until`).
3. Parse swap-only transactions → `trades`.
4. Recalculate positions for affected tokens (FIFO).
5. Update `sync_jobs.last_synced_at`.

### Payment flow (implemented; disabled during the beta)
7-day trial → Stripe Payment Link (monthly or yearly) → webhook updates subscription status.

## Pages and routes

### Marketing
- `/` — landing (new positioning) · `/pricing` — plan cards linked to the Stripe Payment Links.

### Onboarding
- `/start` — email + wallet input (existing) · `/auth/verify` — magic link landing
  (existing) · `/onboarding` — new 3-screen flow.

### App (auth-required)
- `/dashboard` — this-week focus + reflection prompts.
- `/journal` — timeline of all trades by day (replaces `/trades`).
- `/trade/[id]` — trade detail / note page, the central artifact (replaces `/trades/[id]`).
- `/positions` — current holdings (kept, deprioritized).
- `/tags` — list of the user's tags with counts · `/tags/[tag]` — trades + aggregate stats.
- `/templates` — manage templates · `/templates/[id]/edit` — template builder.
- `/settings` — email, wallet, subscription, trading style, data export, danger zone.

### API
- `/api/auth/magic-link` (POST) · `/api/auth/logout` (POST)
- `/api/sync` (POST, rate-limited; internal trigger, no UI refresh button)
- `/api/trades` (GET, list with filters)
- `/api/trades/[id]/note` (PUT, save/update note)
- `/api/templates` (GET list, POST create) · `/api/templates/[id]` (PUT update, DELETE — only
  user-created)
- `/api/tags` (GET, POST)
- `/api/onboarding/style` (POST) · `/api/onboarding/complete` (POST)
- `/api/stripe/webhook` (POST)

> **Convention note:** existing pages favor Server Actions + server-component filtering over
> route handlers (see the Phase 6 decision in `docs/decisions.md`). The routes above are the
> *logical* endpoints; whether each lands as a Server Action or a Route Handler follows that
> convention (mutations → Server Actions; webhooks/public APIs → Route Handlers). The
> migration plan picks the concrete shape per endpoint.

## Detailed page specs

### `/dashboard`
- **This Week:** PnL (with +/- vs last week), # trades, journaling rate (X of Y journaled).
- **Trades needing reflection** (only if any unnoted): up to 5 recent trades without notes,
  each a card (token, PnL, time, "Add 30-sec reflection"). If all journaled: "All caught up."
- **Start a journal entry:** buttons for the user's top 2–3 templates (by recent use, or
  style-matched if no history).
- **Recent activity:** 5 most recent journaled trades with a preview of the thesis/pre text.

### `/journal` (timeline)
URL filters: `?tag=`, `?template=`, `?journaled=false`, `?pnl=positive|negative`.
- Collapsible filter bar (tags, templates, journaling status, PnL direction).
- "Load more history" at the end of the range.
- Per day: day header (date, day PnL, # trades, # journaled) → trades newest-first. Each
  trade row: time, direction badge (🟢/🔴), token, PnL ($/%), note preview (first ~150 chars)
  or "Add reflection — 30 sec" CTA, tag chips, template name, and a **"Revenge?" warning
  badge** when the pattern matches (trade made within 2h of a losing trade, size > 1.5× usual).
- Empty states: no trades in range / no trades match filters.

### `/trade/[id]` — the central artifact
- **Header card:** token in/out (amounts + symbols), realized PnL ($ + SOL + %), date/time,
  DEX, hold duration (if a closing trade).
- **Template selector:** dropdown of user + style-matched system templates; default =
  most-recently-used or style-matched.
- **Note form:** collapsible "Before the trade" (pre fields) + "After the trade" (post
  fields), rendered from the template's field definitions.
- **Tags input:** autocomplete over user + system-suggested tags; multi-select chips; create
  new inline.
- **Optional:** screenshot upload (R2), external link.
- **Bottom:** "Save reflection" (always visible), delete reflection (if note exists), "View
  raw trade data" expandable.
- **Behavior:** autosave ~2s after last change; toast on save; template change warns about
  field loss. **Must work well on mobile.**

### `/tags` and `/tags/[tag]`
- `/tags`: each tag with trade count + aggregate PnL; sort by most used / highest PnL /
  lowest PnL / most recent.
- `/tags/[tag]`: header stats (# trades, total PnL, win rate with this tag), a comparison
  line ("Your average across all trades: X. With this tag: Y."), and the trade list (reuse
  the `/journal` trade row component).

### `/templates` and `/templates/[id]/edit`
- `/templates`: 4 system templates first (with a "system" badge), then custom; each shows
  name, # fields, # trades using it. "Create new template" button.
- `/templates/[id]/edit`: name, optional trading_style, a reorderable list of field cards
  (label, type, section, options, drag handle, delete), "Add field", Save/Cancel. Editing a
  system template creates a user-owned copy.

### `/settings`
Sections: Account (email, change email) · Wallet (change wallet — warns it clears history) ·
Subscription (status, cancel, change plan) · Trading style (change preferred style) · Data
(export all notes as JSON) · Danger zone (delete account).

## PnL calculation logic

This is the most important business logic in the product. Get it right. **Unchanged by the
pivot.**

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
  price in USD at the time of trade (CoinGecko historical, cached per date; see
  `docs/external-apis.md`).
- **Token-to-token swaps not involving SOL or stablecoin** → out of scope (deferred); the
  parser skips them.
- **Failed transactions** → ignore.
- **Very small trades (dust)** → still count them, but make sure they don't break UI display.

### MVP simplification
Realized PnL on **SOL-paired and stablecoin-paired** trades only (swaps against SOL, USDC,
USDT). Token-to-token swaps stay deferred.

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
│   │   ├── journal/page.tsx            # timeline (was trades/)
│   │   ├── trade/[id]/page.tsx         # note page (was trades/[id])
│   │   ├── positions/page.tsx
│   │   ├── tags/page.tsx
│   │   ├── tags/[tag]/page.tsx
│   │   ├── templates/page.tsx
│   │   ├── templates/[id]/edit/page.tsx
│   │   ├── settings/page.tsx
│   │   └── layout.tsx                  # auth check
│   ├── onboarding/page.tsx             # 3-screen flow
│   ├── start/page.tsx                  # onboarding form (email + wallet)
│   ├── auth/verify/route.ts            # magic link validation
│   └── api/
│       ├── auth/{magic-link,logout}/route.ts
│       ├── sync/route.ts
│       ├── trades/route.ts             # list (if a public/programmatic API is needed)
│       ├── trades/[id]/note/route.ts   # PUT note (or Server Action — see convention note)
│       ├── templates/route.ts
│       ├── templates/[id]/route.ts
│       ├── tags/route.ts
│       ├── onboarding/{style,complete}/route.ts
│       └── stripe/webhook/route.ts
├── components/
│   ├── ui/                             # shadcn-style primitives
│   ├── dashboard/                      # this-week cards, reflection prompts
│   ├── journal/                        # day group, trade row, filter bar, revenge badge
│   ├── templates/                      # template form renderer, field builder, picker
│   └── shared/
├── lib/
│   ├── db/{schema.ts,queries.ts}
│   ├── helius/{client,parser,types}.ts
│   ├── jupiter/{client,prices,tokens}.ts
│   ├── coingecko/{client,prices}.ts
│   ├── pnl/{fifo,aggregator}.ts
│   ├── notes/                          # template field schema, note (de)serialize, validation
│   ├── auth/{magic-link,session}.ts
│   ├── sync/sync-wallet.ts
│   └── stripe/webhook.ts
├── migrations/                         # 0001..0005 done; journal migrations are 0006+
├── docs/                               # architecture, roadmap, decisions, external-apis,
│                                       #   implementation-plan, migration-plan
├── CLAUDE.md
├── README.md
├── wrangler.toml
├── package.json
└── tsconfig.json
```
