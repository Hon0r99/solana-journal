# Redesign spec — per screen

Screen-by-screen redesign against the design system in `docs/design-system.md`. The phased
rollout (files, order, dependencies, acceptance criteria) is in
`docs/redesign-migration-plan.md`.

> **Status:** spec only — no refactoring yet, awaiting review. Component names in brackets
> (e.g. `[TradeRow]`) refer to the design-system components. Where a component already exists
> in the repo it is refactored, not created (see the migration plan).

---

## Screen 1 — Dashboard (`/dashboard`)

**Current problems:** flat stat cards with no hierarchy; journaling rate buried as a third
stat instead of a call to action; repeated plain-text "Add reflection" CTAs feel like spam;
template launchers feel disconnected; recent reflections underdeveloped; "last synced" in an
awkward spot.

**New layout (top → bottom):**

1. **Page header** — left: `<h1>This week</h1>` with a `text-caption` date range below
   ("May 18 – May 24"). Right: simplified sync indicator "Synced 2 min ago" with a subtle dot
   (`text-caption text-zinc-400`); click → manual refresh (still rate-limited).
2. **Hero stat — Realized P/L** — full-width (or 2-col grid spanning 2 cols). Label
   "Realized P/L this week", massive `text-display` value colored via `--positive`/
   `--negative`, comparison "−$1,501.91 vs last week" with a subtle arrow.
3. **Secondary stats row** — two equal `[StatCard]`s: "Trades this week — 13 swaps" and
   "Journaling rate — 8% (1 of 13)". The journaling-rate card gets a subtle amber border when
   the rate < 50% — this is the metric to improve.
4. **Reflection action zone** (most important block) — `[Card]` with `amber-50/30`
   background + `amber-200` border. Header "Trades needing reflection" + count badge; copy
   "Reflecting takes 30 seconds. Find patterns over time." 3–5 most recent unjournaled trades
   as `[TradeRow]`s. **No per-row button** — amber dot on the left, full row clickable, a
   primary "Reflect on this trade" button revealed on hover. Footer link "View all
   unjournaled trades →" (`/journal?journaled=false`). Empty state: "All caught up. Nice
   work." with a check icon.
5. **Quick start templates** — `<h2>Start a journal entry</h2>` + subtitle "Templates
   matching your trading style". Horizontal scroll-friendly row of template **cards** (not
   buttons): name (`text-h3`), small description (caption), trade count, large click target.
   Show 3–4 most relevant (trading style + recently used). "+ Create custom template" as a
   dashed-border card at the end.
6. **Recent reflections** — `<h2>Recent reflections</h2>` + "View all →" (`/journal`). Last
   3–5 journaled trades as `[TradeRow]`s with the note preview (first line of thesis) in
   italic zinc-700. Visually distinct from the needs-reflection zone — these are completed.

---

## Screen 2 — Journal (`/journal`)

**Current problems:** filter bar collapsed/easy to miss; all days have equal weight (today
doesn't stand out); "0 journaled" days feel depressing; no week separators; no timeline
metaphor.

**New layout:**

1. **Page header** — `<h1>Journal</h1>` + subtitle "Your trading history, day by day". Right:
   single-select pill chips "All", "Needs reflection", "Last 7 days", "Last 30 days".
2. **Filter bar (always visible)** — a row below the header with inline controls (not
   collapsed): tag selector, template selector, P/L direction toggle. Active filters shown as
   removable chips; "Clear all" link when any are active.
3. **Timeline** — container with a left `border-l border-zinc-200` (offset) as a time spine.
   Faded "Week of May 18 – 24" divider at week boundaries. Per day: sticky `[DayHeader]`
   ("Today" / "Yesterday" for recent days), then `[TradeRow]`s. If a day has 0 journaled
   trades and is older than 3 days, show a subtle "Reflect on this day" link at the bottom
   that quick-adds the day's biggest trade. Bottom: "Load 30 more days of history" button,
   disabled at the 6-month cap with "History limited to 6 months."
4. **Empty states** — no trades in range: `[EmptyState]` with "Adjust filters". Newly synced
   wallet: warm onboarding empty state "Your first trade is waiting to be journaled" linking
   to the oldest trade.

---

## Screen 3 — Trade reflection (`/trade/[id]`)

**The central artifact. It should feel like writing in a quality journal.**

**Current problems:** generic "Trade reflection" title; metadata is a dense accounting table,
not a readable summary; default-looking form controls; invisible "Saved" indicator; thesis
field has no example; post-trade section collapsed under pre-trade with no separation; tags
input not visible.

**New layout:**

1. **Top bar** — "← Back to journal" (`Button variant="ghost" size="sm"`, `ArrowLeft` icon).
   Right: "Saved 2s ago" with a check icon (`text-caption text-zinc-500`).
2. **Summary card** (narrative, **not** a key-value table) — `[Card]` with `p-8`:

   ```
   [Date/time, large]                 [PnL hero, very large, colored]
   Fri, May 22 · 09:01 GMT            -$333.09
                                      -3.822 SOL (-6.2%)
   You sold 4.08M RETARDATIDE for 5.28 SOL on pump.fun · 3h hold
   [tag chips inline]  [+ Add tag pill]
   ```
   Date/time left, PnL right; a natural sentence describing what happened; tag chips + "+ Add
   tag" at the bottom. (Note: per `docs/decisions.md`, the journal shows $/SOL realized P/L;
   a % is only shown where a real cost basis exists — don't fabricate one.)
3. **Template selector** (subtle, thin row) — `Template:` label + Select dropdown; muted note
   "Switching templates may discard current values". (The "Saved" indicator lives in the top
   bar, not here.)
4. **Before the trade** — `<h2>Before the trade</h2>` + caption "Reconstruct your thinking.
   Be honest." Fields rendered from the template via `[FormField]`; all textareas auto-grow
   with generous min-height. Placeholders are real examples, e.g. for "Long-term thesis":
   "What's your edge here? Why this token over alternatives? E.g. 'Solana DePIN narrative
   gaining traction, this is one of 3 protocols with shipping product'". Optional small "Tip"
   cards inline on the first 1–2 empty fields.
5. **After the trade** — `<h2>After the trade</h2>` + caption "Did your plan work?". Same
   pattern. The last field "Lesson" gets a slightly more prominent treatment (left-border
   accent, slight background tint).
6. **Optional metadata** (collapsible, below post-trade) — screenshot upload (drag-drop, max
   3 images), external link field, related-trades linking. (Screenshots depend on R2, which
   is deferred — see `docs/decisions.md`; keep the UI gated until the bucket exists.)
7. **Bottom bar** (fixed on long forms) — left: "Last saved: 2s ago"; right: `Button
   variant="ghost"` Delete reflection + `Button` Done (back to journal).
8. **Mobile** — stack everything; auto-grow textareas are critical; hero number `text-h1`
   instead of `text-display`; tap targets ≥ 44px.

---

## Screen 4 — Tags overview (`/tags`)

1. **Page header** — `<h1>Tags</h1>` + subtitle "Patterns by category".
2. **Tag list** — 2–3 column grid of cards: tag name (title), # trades, aggregate PnL (large,
   colored), win rate, comparison "vs your average: +12%" with a subtle arrow. Sort dropdown:
   Most used / Highest PnL / Lowest PnL / Most recent.
3. **Empty state** — "No tags yet. Tags appear here as you label your trade reflections."

---

## Screen 5 — Tag detail (`/tags/[tag]`)

1. **Page header** — `<h1>#fomo</h1>` + a stats row: # trades, total PnL, win rate, avg PnL,
   vs your overall.
2. **Insight banner** (only when meaningful, > 5 trades) — subtle card, e.g. "Your #fomo
   trades have a 32% win rate vs your overall 47%. Notice this pattern."
3. **Trade list** — shared `[TradeRow]`, grouped by day or flat depending on count.

---

## Screen 6 — Templates (`/templates`)

1. **Page header** — `<h1>Templates</h1>` + subtitle "Your reflection structures". Right:
   `Button` "Create custom template".
2. **Template list** — 2-column grid of cards: name + "system" badge if pre-built; trading
   style if associated; # of fields (pre + post broken out); # of trades using it; last-used
   date; on hover "Edit" ("Use as starting point" for system templates — editing a system
   template forks a user copy, per `docs/decisions.md`).

---

## Screen 7 — Settings (`/settings`)

Clean, sectioned, divided by horizontal rules:

1. **Account** — email + inline "Change email".
2. **Wallet** — address + copy button + "Change wallet" (warns about data clearing).
3. **Subscription** — plan, billing cycle, cancel link.
4. **Trading style** — radio group (5 options), save inline.
5. **Sync** — last sync time, manual refresh, "Load older history".
6. **Export** — "Export all reflections as JSON".
7. **Danger zone** — bordered red card with "Delete account" (requires confirmation).

---

## Header / navigation

**Replace the current top nav with:**

- Left: logo (text mark "Solana Trading Journal", smaller; swap to a wordmark when named).
- Center: primary nav — **Dashboard**, **Journal** only.
- Right: user menu (avatar/initial) → dropdown with **Tags**, **Templates**, **Settings**,
  **Sign out**. (Dropdown uses Radix — approved.)

**Mobile:**

- Hamburger collapses the primary nav.
- Bottom tab bar: Dashboard / Journal / + (new reflection) / Settings.

---

## Migration plan outline (8 phases)

Full per-file detail, dependencies, complexity, and acceptance criteria are in
`docs/redesign-migration-plan.md`. Summary:

1. **Design foundation** — fonts (Inter/JetBrains Mono), `@theme` tokens in `globals.css`
   (colors, spacing, type scale), base primitives (Card, Badge, Textarea, FormField, Radix
   Select), global CSS.
2. **Reusable components** — refactor/build StatCard, TradeRow, DayHeader, EmptyState,
   Badge/tag chips, Template card.
3. **Dashboard redesign** — hero PnL, secondary stats, reflection action zone, quick
   templates, recent reflections.
4. **Trade reflection page** — summary card, template selector, before/after sections with
   autosize textareas, tags input, visible autosave, mobile.
5. **Journal timeline** — day headers, week separators, always-visible filter bar, load
   more, shared TradeRow.
6. **Tags & Templates** — `/tags`, `/tags/[tag]`, `/templates`, `/templates/[id]/edit`.
7. **Settings + header + nav** — sectioned settings, simplified primary nav + user-menu
   dropdown, mobile nav.
8. **Polish** — empty states, loading skeletons, error states, toasts, mobile QA.
