# Roadmap

> **Pivot note (2026-05):** the product repositioned from a PnL tracker to a reflection-first
> journal. The tiers below replace the old v1.0/v1.1/v2.0 plan. The tracker MVP that already
> shipped (auth, Helius sync, FIFO PnL, dashboard, trades, positions, payments) is the
> foundation Tier 1 builds on — see `docs/migration-plan.md`.

## Tier 1 — MVP++ (this version, the journal)

The full journal-first product. Everything below ships before launch.

### Must have
- Landing page with new positioning + pricing ($10/mo, $99/yr).
- Email + wallet onboarding, magic link auth.
- **3-screen onboarding flow:** what-this-is → trading style → journal your first trade
  (pre-populated from the largest recent win).
- Initial sync of the **last 30 days**, expandable in 30-day steps to a **6-month** cap.
- **This-week dashboard:** week PnL (vs last week), # trades, journaling rate, "trades
  needing reflection" prompts, quick template launchers, recent journaled trades.
- **`/journal` timeline** grouped by day, with filters (tag, template, journaling status,
  PnL direction) and a "Revenge?" pattern badge.
- **Trade/note page** (`/trade/[id]`) — the central artifact: structured pre/post note from
  a template, tags, optional screenshot + external link, autosave.
- **Templates:** 4 pre-built (per trading style) + a custom template builder.
- **Tags:** `/tags` and `/tags/[tag]` with comparison stats; system-suggested tags seeded
  per user on onboarding.
- Positions page (kept, deprioritized).
- Passive sync + "last synced" indicator (no manual refresh button).
- Stripe payments (monthly + yearly), 7-day trial.
- Settings: email, wallet, subscription, trading style, JSON export of notes, danger zone.
- Error handling + empty states; mobile (note page especially).
- **FTS5 note-search schema set up but unused** (so Tier 2 search is just wiring).

### Explicitly NOT in Tier 1 (deferred — see lower tiers)
Daily/weekly reflections · weekly reviews · email reminders · AI recap/insights · note
search · setup checklists · multi-wallet · multi-chain · CEX integration · tax reports / CSV
export · price alerts · social/community · notifications · mobile app · token-to-token swap
PnL · unrealized PnL on positions · cost basis adjustments / manual entry · Phantom connect ·
"all-time" stats as primary metrics · best/worst trade cards.

## Tier 2 — Reflection depth (1–2 months post-launch)
- Daily reflections.
- Weekly reviews.
- Email reminders / nudges to journal.
- AI weekly recap (summarize the week's trades + patterns).
- Full-text search across notes (wire up the FTS5 schema from Tier 1).
- Setup checklists.

## Tier 3 — Sharing & behavior (3–6 months)
- Trade card sharing (export a trade + note as a shareable card).
- Mood / emotion tracking.
- Behavioral heatmap.
- Monthly / quarterly reviews.

## Tier 4 — Someday / maybe
- Multi-wallet (combine wallets under one account).
- Multi-chain.
- Watchlist with pre-trade thesis (journal *before* entering).
- Social / community features.

## Success metrics (revised for premium pricing)

- **MVP launch goal:** 10 paying users in the first 2 weeks at $10/mo (proof people pay a
  premium for a journal, not just a tracker).
- **3-month goal:** 50 paying users (~$500 MRR).
- **6-month goal:** 150–200 paying users (~$1,500–2,000 MRR).
- **12-month stretch:** 400+ paying users ($4,000+ MRR).

**North-star product metric (track from day 1):** journaling rate per user (% of trades with
notes). If users don't journal, the product isn't working — they're treating it as a
tracker. Target: **30%+ of trades journaled within 30 days** of signup for active users.

**Reassessment trigger:** if at 3 months we're well under target on either paying users or
journaling rate, reassess positioning, onboarding friction, and price.
