# Migration plan — tracker → journal

> **Status (2026-05-23): IMPLEMENTED.** All sections below shipped across migrations
> 0006–0012 and the journal pages/components, verified by typecheck + build + tests (41) and
> a live smoke test against local D1. **Deferred:** R2 screenshot upload (column exists, no
> bucket/UI yet) and FTS5-backed note search (schema seeded, unused — Tier 2). The daily
> sync landed as a bearer-protected `/api/cron/sync` endpoint rather than an OpenNext
> `scheduled` handler. See `docs/decisions.md` for the implementation choices.

How to evolve the existing tracker codebase into the reflection-first journal (Tier 1 in
`docs/roadmap.md`). This is the **what and in what order**; it does not contain code.

**Guiding rules**
- Reuse the foundation. Helius sync, FIFO PnL, auth, sessions, payments, and the existing
  caches all stay. The journal is *added on top*, not a rewrite.
- Migrations are append-only and numbered. The last applied migration is `0005`, so journal
  migrations start at **`0006`**. Never edit an applied migration.
- Backward compatible. Existing rows keep working; new columns default null/false. Don't
  delete data that's already synced beyond 30 days.
- Follow existing conventions (`docs/decisions.md`): mutations as **Server Actions**,
  webhooks/programmatic reads as **Route Handlers**, server-component filtering via URL
  params, parameterized raw SQL with typed wrappers, zod validation.
- **Flag before adding:** new dependencies and new infra (see "New infra & dependencies").

---

## 1. Database migrations (start at 0006)

Each new table gets its own migration; the `trades`/`users` column adds can share one.

- **`0006_journal_columns.sql`** — `ALTER TABLE`s:
  - `users`: add `trading_style TEXT` (nullable) and `onboarding_completed_at TEXT`
    (nullable).
  - `trades`: add `note_id TEXT` (FK → `trade_notes.id`, nullable), `template_id TEXT` (FK →
    `templates.id`, nullable), `has_note INTEGER NOT NULL DEFAULT 0` (SQLite boolean).
  - Note: SQLite `ADD COLUMN ... REFERENCES` is allowed only with a NULL default — fine here.
  - Add index `idx_trades_user_has_note ON trades (user_id, has_note)`.
    (The existing `idx_trades_user_block_time` covers the timeline; SQLite scans it backwards
    for `DESC`, so no new index is needed for ordering.)
- **`0007_templates.sql`** — `templates` table (`user_id` nullable for system templates,
  `is_system`, `fields` JSON, timestamps). Index `templates(user_id)`.
- **`0008_trade_notes.sql`** — `trade_notes` table with `trade_id` **UNIQUE** (one note per
  trade), `pre_trade_data`/`post_trade_data` JSON, `screenshot_url`, `external_link`,
  timestamps.
- **`0009_tags.sql`** — `tags` table (per-user) + `trade_note_tags` join
  (`PRIMARY KEY (note_id, tag_id)`). Index `trade_note_tags(tag_id)`.
- **`0010_seed_system_templates.sql`** — insert the 4 system templates (`user_id = NULL`,
  `is_system = 1`) with their `fields` JSON exactly as specified in `docs/architecture.md`
  (Memecoin Snipe, Swing Trade, DCA/Accumulator, News Play). This is the source of truth for
  the seeded field definitions.
- **`0011_note_search_fts.sql`** — FTS5 virtual table over note text. **Schema only, unused
  this version** (search is Tier 2). Setting it up now means Tier 2 is wiring, not a
  migration during a release.

System-suggested **tags are created per user in app code on onboarding**, not seeded by a
migration (they belong to a user). Keep the canonical list in a constant.

After migrations, extend `lib/db/schema.ts` with the new row types (`TemplateRow`,
`TradeNoteRow`, `TagRow`, `TradeNoteTagRow`) and the new `users`/`trades` columns, plus a
`TradingStyle` union and a `TemplateField` type for the `fields` JSON.

### Legacy `trades.note`
The old free-text `note` column stays for backward compatibility. Decide at build time:
- **Keep + surface** existing legacy notes read-only, OR
- **One-time backfill:** for any trade with a non-null `note`, create a `trade_notes` row
  (e.g. store the text under a `post_trade_data.legacy_note` field), set `note_id`/`has_note`.
  Recommended if any real users already wrote notes. Do it as a data step, not a schema
  change.

---

## 2. Pages to add

Under `app/(app)/` unless noted.

- **`onboarding/page.tsx`** (`app/onboarding/`, auth-required, does *not* require completed
  onboarding) — the 3-screen flow (what-this-is → trading style → journal first trade).
- **`journal/page.tsx`** — timeline grouped by day with URL filters
  (`?tag=&template=&journaled=&pnl=`) + "Load more history".
- **`tags/page.tsx`** and **`tags/[tag]/page.tsx`** — tag list + per-tag stats/comparison.
- **`templates/page.tsx`** and **`templates/[id]/edit/page.tsx`** — list + builder.

Onboarding gating: in `app/(app)/layout.tsx`, redirect users with
`onboarding_completed_at IS NULL` to `/onboarding` (keep the existing auth redirect to
`/start`).

## 3. Pages to refactor

- **`dashboard/page.tsx`** — from all-time stats to **this-week** focus: week PnL (vs last
  week), # trades, journaling rate, "trades needing reflection" prompts, quick template
  launchers, recent journaled trades. Reuse `dashboard/stats.ts` math but scope to the week
  and add a journaling-rate stat. Drop best/worst trade cards from the dashboard.
- **`trades/` → `journal/`** — replace the flat table with the day-grouped timeline + the new
  trade-row component. (Rename route; add a redirect from `/trades` if needed.)
- **`trades/[id]/` → `trade/[id]/`** — the biggest change: from a technical detail view to
  the **structured note page** (template selector, pre/post sections, tags, screenshot,
  external link, autosave). The legacy `note-editor.tsx` + `saveTradeNote` action are
  replaced by the template-driven note form + a `saveTradeNote`/`saveNote` action that writes
  `trade_notes` and updates `trades.note_id`/`has_note`. (Rename route; redirect `/trades/[id]`.)
- **`settings/page.tsx`** — add a **Trading style** selector and a **Data export** (notes as
  JSON) section. Keep existing email/wallet/subscription/danger sections.
- **`(marketing)/page.tsx`** and **`pricing/page.tsx`** — new positioning + tagline; prices
  $10/mo and $99/yr. Update the Stripe link env usage accordingly.

## 4. Pages to deprecate / de-emphasize

- **Manual refresh button** (`dashboard/refresh-button.tsx`) — remove from the UI; replace
  with a passive "last synced" indicator. The `POST /api/sync` endpoint stays as the internal
  trigger (first-login + cron).
- **`positions/page.tsx`** — keep, but deprioritize in nav (it's secondary to the journal).
- **All-time stats / best-worst cards** — removed as primary metrics (live only inside
  drill-downs if at all).

## 5. API / server actions to add

Shape each per the convention note in `docs/architecture.md` (mutation → Server Action;
programmatic read / webhook → Route Handler).

- **Notes:** `saveNote` / `deleteNote` Server Actions (write `trade_notes`, sync
  `trades.note_id`/`has_note`, autosave-friendly). `PUT /api/trades/[id]/note` only if a
  programmatic API is actually needed.
- **Templates:** list/create/update/delete. User-created only for delete; **system templates
  immutable**; editing a system template **forks a user copy**. On delete, set dependent
  `trade_notes.template_id = NULL`.
- **Tags:** list/create; attach/detach to a note (`trade_note_tags`); create-inline from the
  note page. On tag delete, remove `trade_note_tags` rows only.
- **Onboarding:** save trading style (also creates the per-user system-suggested tags + sets
  pinned template), and complete onboarding (sets `onboarding_completed_at`).
- **Sync:** extend `lib/sync/sync-wallet.ts` to be **date-bounded** (30-day initial; `before`/
  `until`) and to support "load 30 more days" up to the 6-month cap. Add the daily
  incremental cron (see infra below).
- **Settings:** trading-style update action; notes-export action/route (JSON).
- **Screenshots (optional/last):** an upload action/route writing to R2.

## 6. Components to add

- **`components/journal/`** — day group, trade row (time, direction badge, token, PnL, note
  preview / "add reflection" CTA, tag chips, template name, **"Revenge?" badge**), filter
  bar, "load more history" control. The trade row is shared by `/journal` and `/tags/[tag]`.
- **`components/templates/`** — template **form renderer** (renders a note form from a
  `fields` JSON array, all field types), **field builder** card (for the editor), template
  **picker** dropdown.
- **`components/dashboard/`** — this-week summary cards, reflection-prompt card, quick
  template launchers (extend the existing dashboard components; retire the old stat cards
  that surface all-time metrics).
- **`components/` (shared)** — tag input/autocomplete with chips, autosave indicator/toast.
- **`lib/notes/`** — template `fields` schema + zod, note (de)serialize for
  `pre_trade_data`/`post_trade_data`, the canonical system-suggested tag list, and the
  "revenge pattern" detector (trade within 2h of a loss, size > 1.5× usual).

## 7. New infra & dependencies (flag before adding)

- **R2 bucket + binding** (screenshots) — new Cloudflare binding in `wrangler.toml`.
  Optional/low-priority; can be the last thing wired.
- **Daily cron trigger** (incremental per-user sync) — Workers cron. Already flagged in the
  original Phase 11; with OpenNext the cron handler needs a small bit of wiring (design when
  building it).
- **Drag-and-drop library** for the template builder field reordering (e.g. `dnd-kit`) —
  *only if* a lightweight HTML5 drag or move up/down buttons won't do. Flag before adding.
- **Stripe** — recreate Payment Links for $10/mo + $99/yr (subscriptions) and update env link
  vars; webhook logic mostly stands (distinguish monthly vs yearly by interval).
- No other new runtime deps expected — notes/templates/tags are CRUD over D1, rendered with
  the existing shadcn-style primitives + react-hook-form + zod.

## 8. Suggested sequencing

Build in dependency order so each step is verifiable on its own:

1. **Migrations + schema types** (0006–0011) + extend `lib/db/schema.ts` and `queries.ts`.
2. **Templates** lib + system-template loading + `lib/notes/` (field schema, serialize).
3. **Trade/note page** (`/trade/[id]`) — the central artifact — with template form, tags,
   autosave. (Highest-value screen; do it early.)
4. **Journal timeline** (`/journal`) + trade row + filters + "load more history" (date-bounded
   sync).
5. **Tags pages** (`/tags`, `/tags/[tag]`) reusing the trade row.
6. **Dashboard refactor** (this-week + reflection prompts) + retire refresh button.
7. **Onboarding flow** (`/onboarding`) + gating in `(app)/layout.tsx` + per-user tag/template
   seeding.
8. **Templates management** (`/templates`, builder).
9. **Settings** additions (trading style, JSON export) + **marketing/pricing** refresh +
   Stripe price update.
10. **Daily cron** + (optional) **R2 screenshots**.
11. **Polish:** mobile pass on the note page, empty states, "revenge" badge, PostHog event for
    journaling rate.

## 9. Testing

Per CLAUDE.md, unit tests stay limited to **FIFO PnL** and **swap parsing** (both unchanged
by this pivot — keep them green). Note/template/tag CRUD and the template form renderer are
glue/CRUD → no unit tests. The one new piece of *pure logic* worth a test is the
**revenge-pattern detector** in `lib/notes/` (deterministic input → boolean); add a small
test there.

## 10. What explicitly does NOT change

Helius client + parser, CoinGecko price cache, Jupiter token resolution, FIFO engine +
aggregator, magic-link auth + sessions, Stripe webhook verification, the `positions`/
`sync_jobs`/cache tables. Touch these only where the date-bounded sync requires it.

---

## Phase 12 — Landing page build

> Status: in progress (2026-05-23). Full spec in `docs/landing-spec.md`.

The current `(marketing)/page.tsx` is a bare hero. Phase 12 replaces it with a full marketing
page that explains the product, differentiates from trackers/terminals, addresses
skepticism, and converts visitors into trial users. This is marketing UI only — no schema,
API, or data-model changes.

**Scope (one section at a time, screenshot + review after each):**

1. Hero refinement — two-column, refined subhead, primary/secondary CTA, product screenshot,
   subtle background treatment.
2. Problem / positioning — three-column "tracker vs dashboard vs journal".
3. How it works — 3 steps with real screenshots.
4. Features — alternating image/text rows (4–5 features) with real screenshots.
5. Who this is for / isn't — two-column qualify/disqualify list.
6. Pricing — monthly + annual cards (annual recommended), matching Stripe links.
7. FAQ — accordion, collapsed by default.
8. Final CTA.
9. Footer — brand / product / connect columns (placeholder social + legal links).

**Constraints:**
- Single light theme (no dark mode on the landing); page bg `bg-white`, sections alternate
  white / `bg-zinc-50`. Indigo (`--brand`) used sparingly.
- Reuses existing design tokens and `components/ui` primitives — no new runtime deps without
  flagging. Accordion can be hand-rolled (`<details>`) or Radix if a dep is approved.
- All imagery uses real product screenshots from the running app, served via Next `<Image>`
  from `public/` (new directory). Hero image preloaded; below-fold images lazy-loaded.
- Mobile-first responsive for every section. Target Lighthouse mobile ≥ 90.
- Follows `docs/design-system.md` invariants and `docs/landing-spec.md` "What NOT to include".
