# Decisions

This file is a running log of non-obvious architectural and product decisions made while
building Solana Trading Journal. The goal is that anyone (including future-us) can
understand *why* the codebase is shaped the way it is, not just *what* it does.

**When to add an entry:** whenever you make a non-obvious choice — picking one approach
over a reasonable alternative, accepting a trade-off, working around a constraint, or
deferring something on purpose. Trivial or self-explanatory choices don't need an entry.

**Format:** newest entries at the top. Each entry:

```
## YYYY-MM-DD — Short title

**Context:** what problem or question prompted the decision.
**Decision:** what we chose.
**Why:** the reasoning and the alternatives we rejected.
**Consequences:** what this makes easier or harder later.
```

---

## 2026-05-23 — `cn()` must teach tailwind-merge the custom design-system tokens

**Context:** the trade-row PnL never looked dominant despite being `text-h3` (18px/600) in the
source. Measuring the rendered element showed **16px / weight 400** and a className of
`tabular-nums text-negative` — `text-h3` had been **stripped**. Root cause: `cn()` is
`twMerge(clsx(...))`, and tailwind-merge (v3) doesn't know our Tailwind v4 `@theme` tokens
(`text-h3`, `text-positive`, …). It lumped `text-h3` and `text-negative` into one "text-*"
conflict group and kept only the last one. This silently hit **every** `cn()` that combined a
custom size token with a custom color token — also the trade-reflection hero (mobile fell back
to 16px because `text-h1` was dropped while the `sm:text-display` variant survived).
**Decision:** extend tailwind-merge via `extendTailwindMerge` so the custom type-scale tokens are
registered in the `font-size` class-group and the semantic colors in `text-color`. Size and color
are then independent and both survive. One change in `lib/utils.ts` fixes every call site.
**Why:** the alternative (inline styles or moving size onto parent wrappers per component) is
piecemeal and fragile; standard size classes (`text-xl`) don't exist here because `@theme`
replaced the default scale. *Verified by re-measuring:* row PnL now 18px/600, mobile hero 32px,
desktop hero 48px.
**Consequences:** any *new* custom `text-*` token added to `@theme` must also be added to the
`cn()` class-group lists, or it can be stripped when combined with another `text-*` class.

## 2026-05-23 — Sync indicator becomes a manual (rate-limited) "Sync now" trigger

**Context:** visual-polish Fix 3.4 wants the "Synced Xh ago" indicator to be actionable. This
conflicts with the original "Passive sync, **no manual refresh button**" constraint (chosen to
bound Helius free-tier usage).
**Decision:** make the dashboard sync indicator a clickable "Sync now" button — but only when
**stale** (>2h), routing through the existing **rate-limited** `POST /api/sync` (≤1/hour), with
a toast on the result. **Rejected** the spec's auto-sync-on-dashboard-open (>1h): it would
multiply Helius calls per session and most directly undermines the passive-sync constraint.
The daily cron + first-login sync stay the primary refresh.
**Why:** the actionable indicator is a real UX win and the trigger already existed internally;
gating it on staleness + the 1/hour limit keeps Helius usage bounded, so the reversal is narrow.
The user approved this trade-off (2026-05-23).
**Consequences:** `CLAUDE.md`'s sync constraint updated to "manual refresh allowed but bounded."
`SyncIndicator` is now a client component (`app/(app)/dashboard/components/sync-indicator.tsx`).

## 2026-05-23 — Visual polish pass: Positions out of nav, "Solana Journal", no Save button

**Context:** a post-redesign QA (`docs/visual-polish-spec.md`, phased as redesign Phases 9–11)
flagged three product-shaping calls beyond pure styling.
**Decisions:**
- **Drop "Positions" from primary navigation.** Removed from the header user menu; reachable
  from a Settings "Data" card and a subtle dashboard footer link. The page stays live at
  `/positions`. *Why:* Positions is a portfolio/tracker view; promoting it contradicts the
  "reflection-first journal, not a tracker" positioning the whole pivot rests on. *Rejected:*
  deleting the page (power users still want it), or leaving it in nav (dilutes positioning).
- **Display name "Solana Journal" (was "Solana Trading Journal").** Display-only — header, page
  `<title>`, and email subjects/from-name; the DB, code identifiers, and internal name are
  unchanged. *Why:* the long name was visually unbalanced against the nav, and "Trading" is
  redundant when every screen is full of trades. *Consequence:* a single later rename (e.g. to a
  final brand) touches the same handful of display strings; placeholder until then.
- **Remove the explicit "Save reflection" button; autosave is the source of truth.** The trade
  page already autosaves ~2s after the last edit; a visible Save button implied nothing persisted
  until clicked — false, and anxiety-inducing. The sticky bar now shows a save-status indicator +
  conditional "Delete reflection" + a "Done" button that just routes back to `/journal`. *Why:*
  honor invariant #11 (autosave with visible feedback) and stop the button from contradicting it.
  *Rejected:* keeping Save "for reassurance" (it does the opposite). The `saveNote` action and the
  manual `doSave()` path stay (used by autosave); only the button is gone.
**Also (not a product decision, but recorded):** Fix 1.1 (PnL desaturation) is implemented by
retuning the `--positive`/`--negative` tokens to emerald-600/rose-600 and **adding**
`--positive-strong`/`--negative-strong` (emerald-700/rose-700) for hero numbers — staying on
tokens per invariant #4/#7 rather than the spec's literal `text-rose-600` find/replace.
**Consequences:** the polish phases live in `docs/redesign-migration-plan.md` (Phases 9–11),
continuing the redesign numbering; `migration-plan.md` (data migration) is untouched.

## 2026-05-23 — Visual redesign: design system + premium direction

**Context:** the journal is functionally complete but the UI reads like an unstyled admin
panel — below the bar for a premium ($10/mo) product. Captured a full design system
(`docs/design-system.md`), per-screen specs (`docs/redesign-spec.md`), and a phased rollout
(`docs/redesign-migration-plan.md`). Implementation is **not** started — plan is under review.
**Decisions:**
- **Inter (+ JetBrains Mono for data) via `next/font/google`.** A neutral, highly legible
  workhorse that signals seriousness without personality noise; mono is reserved for
  addresses/hashes/timestamps where alignment matters. *Rejected:* system font stack (reads
  generic/admin-panel), a display/branded typeface (fights the "calm, restrained" goal).
- **Restrained palette: zinc neutrals + minimal semantic accents only.** PnL is the only
  place color carries meaning (`--positive` green, `--negative` red), amber for "needs
  reflection", indigo for links/focus. The **primary button stays zinc-900, not indigo** —
  restraint over a colored CTA. No gradients, near-flat shadows, no saturated decoration.
  *Why:* the product is the emotional antidote to trading; dopamine-bait coloring undermines
  it. *Rejected:* a branded accent everywhere, colored backgrounds for PnL.
- **Map semantic colors onto CSS tokens, not raw classes.** The source doc used
  `emerald-600`/`rose-600` literals; we route PnL/semantic colors through
  `--positive`/`--negative` (already in `globals.css`) and **add** `--warning` (amber) +
  `--brand` (indigo). Indigo is `--brand`, **not** `--accent` — shadcn already uses `--accent`
  for the zinc hover background (outline/ghost buttons), so reusing it would break hovers. One
  place to tune, and existing usages keep working. Consistent with Tailwind v4 CSS-first (no
  JS config).
- **Journal-first visual treatment.** The trade/note page is the central artifact and gets
  notebook-grade reading comfort (wider whitespace, narrative summary card instead of a
  key-value table, larger body type, autosize textareas, example-rich placeholders that
  double as education). Dense data treatment is reserved for the dashboard/timeline.
- **Explicit anti-references.** We are *not* Axiom/Photon/GMGN terminals (loud), generic
  crypto dashboards (neon/gradients), fitness apps (badges/streaks), or Notion (no domain
  personality). Direct references: Linear, Plaid, Mercury, Day One, Stripe Docs. Recorded so
  future UI calls have a fixed compass.
**Dependencies (flagged → approved 2026-05-23):** **Radix** (Select/Dropdown/Popover/Tooltip)
and **`react-textarea-autosize`** are approved, to be installed at Phase 1 start. Adding Radix
consciously reverses the earlier "UI primitives hand-rolled to avoid Radix" decision — we
accept Radix for accessible overlays/menus rather than reimplementing them. The fallbacks
(styled native `<select>`, CSS details menu, `useAutosize`/`field-sizing`) are no longer
needed but recorded in case of a future trim. Any *further* UI deps (e.g. a Phase 8 toast
lib) still need their own sign-off.
**Consequences:** several existing components (`stat-card`, `trade-row`, `day-group`,
`note-form`, `field-input`, `tag-input`) are refactors, not new builds. New `components/ui`
primitives (Card, Badge, Textarea, FormField, Select) get added. `migration-plan.md` (the
tracker→journal data migration) is left intact; the visual rollout lives in its own
`redesign-migration-plan.md`. The 12 invariants are mirrored into `CLAUDE.md`.

## 2026-05-23 — Journal migration: implementation choices

**Context:** building the journal pivot on the existing tracker codebase (see
`docs/migration-plan.md`). A few non-obvious calls made while implementing.
**Decisions:**
- **Migrations ordered by FK dependency, not the plan's listing order.** New tables
  (`templates` 0006, `trade_notes` 0007, `tags`/join 0008) come *before* the `users`/`trades`
  column adds (0009) that reference them, so `ADD COLUMN ... REFERENCES` resolves. Seed
  (0010) and FTS5 (0011, unused) follow. `sync_jobs.window_days` is 0012.
- **System templates seeded in SQL (0010) with stable `sys_*` ids; field defs live in the
  DB.** `lib/notes/system-templates.ts` keeps only the id↔style mapping, not a second copy
  of the fields — avoids drift. The note form renders from whatever `fields` JSON a template
  row carries.
- **Note answers stored as JSON (`pre_trade_data`/`post_trade_data`), keyed by field id.**
  No column-per-field, so templates evolve without migrations. Answers are coerced to the
  field's type and empties dropped on save (`lib/notes/serialize.ts`).
- **History window persisted on `sync_jobs.window_days`, grown-only.** `completeSyncJob` uses
  `MAX(window_days, ?)` so a routine 30-day recent sync never shrinks a window the user
  expanded via "Load more". `fetchTransactionsSince` paginates back to a date cutoff with a
  page cap.
- **Journal shows $/SOL realized P/L, no %.** `aggregateRealizedSells` exposes P/L but not
  cost basis, so a percent would be fabricated. Omitted rather than guessed.
- **Yearly billing stored as a recurring subscription, not a new `subscription_type`.**
  `subscription_type` stays `monthly`|`lifetime` (monthly = "recurring"); the renewal date
  reflects the real interval. Avoids a `users`-table CHECK rebuild and a Stripe
  interval lookup in the webhook. Settings shows a generic "Active subscription".
- **Daily sync via a bearer-protected endpoint (`/api/cron/sync`), not an OpenNext
  `scheduled` handler.** A Cloudflare Cron Trigger / external scheduler hits the URL daily.
  Simpler and testable without custom worker-entry wiring; revisit if we want native cron.
- **R2 screenshots deferred.** The `trade_notes.screenshot_url` column exists but no upload
  UI/bucket yet — it needs a bucket binding the user provisions. Lowest-priority Tier 1 item.
**Consequences:** the only new pure logic with a test is the revenge detector; everything
else is CRUD/glue (per CLAUDE.md, untested). Tests stay 41/41. FTS5 table is empty until
Tier 2 wires search.

## 2026-05-23 — Pivot: PnL tracker → reflection-first journal

**Context:** the tracker MVP works, but "another Solana PnL tracker" sits in a saturated
space (Axiom, Photon, GMGN, CoinStats, Zerion, the defunct Step Finance) with no defensible
wedge. There is, however, no reflection-first *journal* native to Solana — the Edgewonk /
Tradesnote / JournalPlus category from traditional markets has no on-chain equivalent.
**Decision:** reposition the product around the mental model **"every trade is a note."** The
trade/note page becomes the central artifact; the tracker becomes the data layer underneath
it. Concretely:
- **Pivot from tracker to journal.** Keep the foundation (Helius sync, FIFO PnL, auth,
  payments). Add structured notes, per-style templates, and tags. Dashboard shifts from
  all-time stats to *this week + journaling status*; the flat trades table becomes a
  day-grouped timeline.
  *Why:* differentiation and a real reason to pay — reflection drives improvement, which a
  PnL number alone doesn't. The north-star metric becomes journaling rate, not PnL accuracy.
- **History limit: 30 days, expandable to a 6-month cap** (was "last 1000 transactions").
  *Why:* a journal is forward-looking; unbounded history isn't the value, and a bounded
  window keeps Helius usage low and the timeline focused. The 6-month wall is a product
  stance, not just a cost guard.
- **Post-trade-only journaling in this version.** Notes are filled after the fact (the trade
  already happened on-chain); no pre-trade thesis on positions the user hasn't entered yet.
  *Why:* pre-trade journaling needs a watchlist/intent layer we don't have — deferred to
  Tier 4. The pre/post *sections* on a note are both filled retrospectively for now.
- **Premium pricing: $10/mo, $99/yr** (was $5/mo, $29 lifetime). *Why:* a journal that
  improves trading is worth more than a stat viewer; cheap pricing signals "commodity
  tracker." Fewer, higher-intent users beats a race to the bottom. Lifetime $149 optional
  later.
- **Pre-built + custom templates** (4 system templates with `user_id = NULL`, plus a
  user-facing builder), with answers stored as `fields`/`*_data` JSON rather than a column
  per field. *Why:* trading styles differ enough that one form fits no one, but a fully
  freeform editor on day one is over-build. Four opinionated starters cover the common styles
  and double as onboarding scaffolding; JSON storage keeps the schema stable as templates
  evolve. Editing a system template forks a user-owned copy so the shared ones stay immutable.
**Why (overall):** turn a me-too tracker into a category-defining tool with a clear willing-
to-pay audience, at the same near-zero operating cost.
**Consequences:** new tables (`templates`, `trade_notes`, `tags`, `trade_note_tags`) and new
columns on `users`/`trades`; route renames (`/trades` → `/journal`, `/trades/[id]` →
`/trade/[id]`); the manual refresh button is dropped for passive sync; new infra to flag —
an **R2 bucket** for screenshots and a **daily cron** for incremental sync. The legacy
free-text `trades.note` column is kept for backward compatibility (optionally backfilled into
`trade_notes`). Full evolution steps in `docs/migration-plan.md`; tiered scope in
`docs/roadmap.md`.

## 2026-05-23 — Parser: balance-change fallback for all DEXes (pump.fun, Meteora)

**Context:** Helius only fills `events.swap` for a few DEXes (Jupiter/Raydium/Orca). Real
wallets trade mostly on pump.fun (PUMP_AMM) and Meteora, which arrive as `type: "SWAP"`
with **no** `events.swap` — so the original parser saw almost nothing (8 of ~145 swaps on
the test wallet).
**Decision:** keep the `events.swap` path, and add a fallback that derives the swap legs
from the wallet's **net balance changes** (`accountData[].nativeBalanceChange` +
`tokenBalanceChanges` where `userAccount === wallet`). Wrapped SOL folds into native (it
nets to ~0). A clean swap = exactly one negative leg (sold) + one positive leg (bought);
anything else is skipped. `normalizeDex(source)` maps any source to a label, and migration
`0004` drops the `dex` CHECK so all DEXes can be stored.
**Why:** the data is already in the Helius response we fetch — **zero extra API cost**.
This is the single highest-impact change for real PnL.
**Consequences:** the SOL leg is *net of fees/rent* (minor noise, arguably more honest);
token-to-token swaps with no SOL/stable leg are still skipped (need historical token
prices — deferred); `raw_data` storage grows with the higher trade volume (candidate to
trim later).
**Verified live:** re-syncing the test wallet jumped 8 → 145 trades (pumpfun 123, meteora
14, raydium 8); dashboard shows realized PnL +$128.58, 69% win rate, best +$953.50, worst
−$2,735.59 — real round-trip PnL where before it was $0.

## 2026-05-23 — Real-data verification findings (Helius + CoinGecko)

**Context:** first end-to-end run against a real wallet with real API keys.
**Findings & decisions:**
- **CoinGecko free tier only serves the past 365 days** of history (error 10012). Older
  dates previously threw and failed the whole sync. Fixed: `getSolPriceUsdOnDate` now
  catches and returns null (graceful), so the sync completes and only the USD value of
  too-old / rate-limited trades degrades to 0.
- **Confirmed working on real data:** a real wallet synced 1000 txs (10 Helius pages,
  cached), parsed 8 Raydium swaps into trades, enriched with real SOL prices, computed
  positions, and rendered the dashboard (8 trades).
- **Observed limitation (not a bug):** that wallet's 8 parsed swaps were all *sells*
  (token→SOL) with no matching buys in the synced window, so realized PnL was $0
  (uncovered-sell behavior). This reflects MVP scope: only the recent ~1000 txs, only
  Jupiter/Raydium/Orca, only SOL/stablecoin-paired (no pump.fun/Meteora/token-to-token).
  Meaningful PnL needs a wallet/period where buy+sell of the same token both fall in scope.
  Candidates to improve coverage later: deeper history sync (v1.1), more DEXes,
  token-to-token (v1.1).

## 2026-05-23 — Trades: server-component filtering + Server Action notes (Phase 6)

**Context:** the plan listed a `GET /api/trades` route and a `PATCH /api/trades/[id]/note`
route, but CLAUDE.md says "Server Actions for mutations, Route Handlers for webhooks /
public APIs."
**Decision:** the `/trades` list is a server component that filters via URL search params
(a plain GET form — works without JS); note editing is a Server Action (`saveTradeNote`).
Both 501 stub routes were removed.
**Why:** these are internal read/mutation, not public HTTP APIs — the route handlers would
have no consumer. This matches the stated conventions and avoids dead endpoints.
**Consequences:** no programmatic `/api/trades` for external callers (add later if needed).
Per-trade realized P/L is computed on read via `aggregateRealizedSells`; if the trades
list gets slow at scale, persist per-trade P/L (see the Phase 5 note).

## 2026-05-23 — PnL engine choices (Phase 3)

**Context:** implementing FIFO realized-PnL and the supporting price/number helpers.
**Decisions:**
- **f64 for PnL math (no decimal library).** Amounts convert from raw base-unit strings to
  `number` via `lib/money.ts`; PnL values are for reporting, not settlement, so f64's
  ~15-16 significant digits suffice. Revisit with a decimal lib only if precision bites.
- **Uncovered sells ignored for PnL.** When a sell exceeds known lots (the buy predates the
  ~1000-tx synced window), the excess realizes nothing rather than assuming a $0 cost basis
  (which would fabricate profit). Conservative; may revisit with deeper history sync (v1.1).
- **Quote-to-quote trades skipped** in aggregation (SOL↔stablecoin conversions have no
  trackable asset).
- **PnL split USD + SOL.** SOL-paired trades give exact SOL PnL from trade data; USD needs
  SOL/USD at trade time. Stablecoin-paired trades give exact USD; SOL needs the price.
- **Historical SOL/USD source = CoinGecko historical (decided 2026-05-23).** Jupiter is
  current-only, so SOL/USD at each trade's block time comes from CoinGecko's daily
  historical price (`/coins/solana/history?date=DD-MM-YYYY`), cached permanently per date
  in D1 (history doesn't change). Daily granularity is fine for valuation. Wiring lands in
  Phase 4 — note CoinGecko's free tier now needs a demo API key (flag the dep/key + the
  new cache migration at Phase 4 start).
**Consequences:** the FIFO engine takes `sol_price_usd_at_time` as input and is fully
unit-tested; Phase 4 must populate that field (pending the source decision above).

## 2026-05-23 — Helius ingestion choices (Phase 2)

**Context:** parsing on-chain swaps from the Helius enhanced transactions API.
**Decisions:**
- **Amounts stored as raw base-unit integer strings** + a separate `*_decimals` column
  (e.g. 1 SOL → `token_in_amount = "1000000000"`, `decimals = 9`). Exact, no float; the
  UI/PnL layer scales by `10^decimals`. This is what `money.ts` (Phase 3) will operate on.
- **Parser keys off `events.swap`** (Helius normalizes it from the swapper's perspective:
  inputs = sold, outputs = bought). Source string → `dex` enum.
- **MVP skips** (returns null): failed txs, sources other than Jupiter/Raydium/Orca,
  token-to-token swaps with no SOL/stablecoin leg, and ambiguous multi-leg swaps. These
  are conscious gaps — token-to-token PnL is a v1.1 item.
- **Cache key uses `''` for the first page** because SQLite treats NULLs as distinct in a
  UNIQUE index, which would defeat first-page dedup.
**Consequences:** untracked DEXes/token-to-token swaps simply won't appear yet. Live Helius
verification needs a real API key; the parser (the important logic) is unit-tested offline.

## 2026-05-23 — Auth & foundation choices (Phase 0/1)

**Context:** building passwordless auth and the shared lib foundation.
**Decisions:**
- **Token security:** generate a high-entropy random token, store only its
  HMAC-SHA256 hash (keyed by `MAGIC_LINK_SIGNING_SECRET`) in D1; the raw token lives in
  the email link / session cookie. Same pattern for magic links and sessions. A DB read
  alone can't produce a usable token.
- **UI primitives hand-rolled:** `components/ui/{button,input,label}` are written with
  `cva` + `cn`, not pulled via the shadcn CLI, to avoid adding Radix dependencies for the
  MVP. Same shadcn-style pattern; swap to full shadcn components later if we need Radix.
- **`(app)` segment is `force-dynamic`:** authenticated pages call `getCloudflareContext()`
  (sync) + `cookies()`, which can't run during static prerender. These pages are per-user
  anyway, so forcing dynamic is correct and fixes the build.
- **`money.ts` deferred** to Phase 2/3 (no consumer yet).
**Consequences:** all token hashing depends on `MAGIC_LINK_SIGNING_SECRET` being set
(local: `.dev.vars`). If we later adopt the shadcn CLI, reconcile the hand-rolled
components.

## 2026-05-23 — Cloudflare adapter: OpenNext (Workers), not next-on-pages

**Context:** the spec listed both `@opennextjs/cloudflare` (OpenNext) and
`@cloudflare/next-on-pages` as options for running Next.js on Cloudflare.
**Decision:** use OpenNext (`@opennextjs/cloudflare`), deploying to Cloudflare Workers
with Workers Static Assets. Build via `opennextjs-cloudflare build`.
**Why:** `@cloudflare/next-on-pages` is in maintenance mode (no new features) and
Cloudflare now officially recommends OpenNext for Next.js. OpenNext supports the Node.js
runtime and clean D1 bindings via `getCloudflareContext()`.
**Consequences:** hosting is Workers, not Pages — a small wording divergence from the spec.
`getCloudflareContext()` is the way to reach the `DB` binding and secrets. Local dev needs
`initOpenNextCloudflareForDev()` in `next.config.ts` and secrets in `.dev.vars`.

## 2026-05-23 — Store numeric amounts/prices as TEXT in D1

**Context:** token amounts, prices, and PnL are financial values; SQLite's only numeric
type is REAL (a 64-bit float), which loses precision.
**Decision:** store all amounts/prices/PnL as `TEXT` in D1; parse to a decimal type at the
edge where math happens. Timestamps are ISO-8601 `TEXT` (UTC).
**Why:** avoid silent float rounding errors in money math.
**Consequences:** code must parse/serialize these fields; row types in `lib/db/schema.ts`
type them as `string`.

## 2026-05-23 — Tailwind v4 + shadcn (zinc base), TypeScript pinned to 5.x

**Context:** scaffolding choices not pinned by the spec.
**Decision:** Tailwind CSS v4 (CSS-first config in `app/globals.css`, no JS config) with
shadcn "new-york" style and `zinc` base color, plus custom `--positive`/`--negative` PnL
tokens. Pin TypeScript to `^5.9` (not the freshly-released v6).
**Why:** Tailwind v4 + shadcn is the current default and matches the neutral/zinc branding.
TypeScript 6.0 shipped after Next 15.5 and broke CSS side-effect import typechecking; 5.x
is the version Next 15 officially supports.
**Consequences:** revisit the TS pin once Next has a release that officially supports v6.

## 2026-05-23 — Chunked, client-driven wallet sync (Cloudflare free-plan limits)

**Context:** the one-shot `syncWallet` (fetch all Helius pages → parse → enrich → insert →
re-read all trades → aggregate positions, in a single request) worked locally (Node) but
503'd on prod with "Worker exceeded CPU time limit". Cloudflare's **free plan** caps each
request at **10ms CPU** and **50 subrequests**. Measurement on prod showed pure parse and
pure FIFO aggregation of all 2512 trades each fit in one request — the killers were the
*cumulative* pipeline CPU (esp. re-reading trades with the huge `raw_data` column) plus the
~30 Helius pages + per-date CoinGecko + Jupiter calls exceeding 50 subrequests. Paid plan
($5/mo, raises limits) was declined.
**Decision:** sync one Helius page per request (`syncStep`), resumable via a new
`sync_jobs.cursor` (migration 0016), driven from the browser by `BackfillRunner` (in the
(app) layout) which loops `POST /api/sync/step` until done, then calls `POST /api/sync/aggregate`
once. Positions aggregation is its own request and reads trades **without** `raw_data`
(`getTradesForAggregation`). Initial window cut 30→7 days (extendable to 6mo via
`loadMoreHistory`, which now grows the window + resets the cursor). `/api/sync` = light
incremental `refreshRecent`; cron advances each wallet one page/refresh, bounded per run.
**Why:** keeps every request within 10ms CPU / 50 subrequests on the free plan; no paid tier.
**Consequences:** initial backfill of active wallets takes many small requests (shown via a
progress toast) and only progresses while the app is open or via the daily cron; positions
populate slightly after trades. `raw_data` is still stored (used by the trade-detail debug
view) but never read in bulk paths.
