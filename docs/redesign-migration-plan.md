# Redesign migration plan

How the existing journal UI evolves into the design system in `docs/design-system.md` (screen
specs in `docs/redesign-spec.md`). This covers the **visual** redesign only — it is separate
from `docs/migration-plan.md`, which records the (completed) tracker→journal data migration.

> **Status (2026-05-23): COMPLETE — Phases 1–8 SHIPPED.** The full visual redesign landed
> across the dashboard, trade reflection page, journal timeline, tags, templates, settings,
> navigation, plus polish (loading skeletons, toasts, error/empty/404 states) — verified live
> (authed) on desktop + mobile, with typecheck, production build, and 41/41 tests green.
> Approved deps installed: Radix, react-textarea-autosize, and sonner (toasts). Indigo accent
> is the `--brand` token (shadcn owns `--accent`). **Consciously skipped** (out of redesign
> scope): a settings "Sync" section (passive sync is surfaced on the dashboard), a
> delete-account "danger zone" (needs new backend — flag before building), journal date-range
> pills (needs a date filter not in the data layer), and the auth/onboarding flows
> (`/start`, `/onboarding`) which were never part of the 7-screen spec. Toasts cover
> fire-and-forget actions; note autosave keeps its inline indicator.
>
> **Follow-up (2026-05-23): visual polish pass.** A second-look QA found details still reading
> "almost there." Captured in `docs/visual-polish-spec.md` and phased below as **Phase 9**
> (Sprint 1 — critical fixes), **Phase 10** (Sprint 2 — UX refinement), **Phase 11** (Sprint 3
> — polish & edge cases). These continue the redesign numbering (they belong here, with Phases
> 1–8, not in `migration-plan.md`, which is the unrelated data migration). **All shipped**
> (Phases 9–11), each reviewed and approved by the user before the next; a final pre-launch
> pass (**Phase 12 / Sprint 4**) followed from the user's launch review, verified live against a
> seeded logged-in session on desktop + mobile.

## Conventions for this plan

- Each phase lists **files to create/modify**, **dependencies** on prior phases, **complexity**
  (low/medium/high), and **acceptance criteria**.
- Phases 1–3 have a full per-file/per-task breakdown (per the brief). Phases 4–8 are scoped at
  the task level; expand each into a per-file checklist at the start of that phase.
- **Tailwind v4 is CSS-first** — there is no `tailwind.config.js`. "Add a token" = edit
  `@theme`/`:root` in `app/globals.css`.
- **Approved dependencies (2026-05-23).** Both were flagged per CLAUDE.md and **approved** —
  install at the start of Phase 1 (not before):
  - **Radix UI** (`@radix-ui/react-select`, `-dropdown-menu`, `-popover`, `-tooltip`) for the
    Select, the header user menu, sort dropdowns, and long-number tooltips. This consciously
    reverses the earlier "UI primitives hand-rolled to avoid Radix" decision
    (`docs/decisions.md`).
  - **`react-textarea-autosize`** for auto-growing reflection textareas.
- **Still to flag:** any *further* deps (e.g. a toast lib in Phase 8) need their own sign-off.
- **Do not change behavior or data flow.** Server actions, `journal-data.ts`/`tags-data.ts`/
  `stats.ts`, and the autosave logic stay; this is presentation. Keep typecheck + the 41 unit
  tests green throughout.

---

## Phase 1 — Design foundation ✅ DONE (2026-05-23)

**Goal:** tokens, fonts, and base primitives exist so every later phase composes from them.
**Dependencies:** none. **Complexity:** medium.

> **Shipped** in `feat(design): Phase 1 — design foundation`. All acceptance criteria met:
> Inter/JetBrains wired, zinc-50 page bg, `--warning`/`--brand` tokens + type scale in
> `globals.css`, new Card/Badge/Textarea/FormField/Select primitives, Button/Input updated.
> Verified by typecheck, 41/41 tests, production build, and a visual pass of all primitives.

**Files to create/modify:**

- `app/layout.tsx` — add `Inter` + `JetBrains_Mono` via `next/font/google` as `--font-sans` /
  `--font-mono`; put both `.variable`s on `<html>`, `font-sans` on `<body>`. (No new dep —
  `next/font` is built in.)
- `app/globals.css` —
  - Add `--font-sans` / `--font-mono` to the `@theme` mapping so `font-sans`/`font-mono`
    resolve to the next/font variables.
  - Add semantic tokens: keep `--positive`/`--negative`; **add** `--warning` (amber) and
    `--brand` (indigo — named `--brand`, not `--accent`, which shadcn already uses for hover
    backgrounds), exposed via `@theme inline` as `--color-warning`/`--color-brand` so
    `text-warning`/`text-brand` work. PnL/brand colors go through tokens, not raw
    `emerald/rose/indigo` classes (Stack fit).
  - Add the **type scale** as `@theme --text-*` font sizes (`display`, `h1`, `h2`, `h3`,
    `body`, `body-sm`, `caption`, `micro`) with the line-height/weight/tracking from the
    table. Verify `text-display` … `text-micro` render.
  - Confirm `tabular-nums` is available (Tailwind utility — no setup) and the focus-ring
    maps to `--brand`.
- `components/ui/card.tsx` — **new.** Hand-rolled Card + (optional) CardHeader/CardContent
  per spec (`rounded-lg border border-zinc-200 bg-white p-6`, accent-border variant).
- `components/ui/badge.tsx` — **new.** `cva` variants: neutral / positive / negative /
  warning / tag.
- `components/ui/textarea.tsx` — **new.** Styled textarea; wire autosize per the dep decision
  above.
- `components/ui/form-field.tsx` — **new.** Label + hint + slot + error wrapper for
  `react-hook-form` (deps already installed).
- `components/ui/select.tsx` — **new.** Build with Radix (approved). (Used in Phases 4–7.)
- `components/ui/button.tsx` — **modify.** Reconcile variants to spec: `default` =
  `bg-zinc-900`, plus `outline` / `ghost` / `link`; sizes `sm` / `default` / `lg`.
- `components/ui/input.tsx` — **modify.** Align border/focus to the FormField input spec.

**Acceptance criteria:**

- A scratch page can render every type-scale token, all Badge variants, Card (all variants),
  styled Input/Textarea/FormField, and primary/outline/ghost/link Buttons, all in Inter.
- No platform/system font is visible anywhere (check the network tab loads Inter).
- `pnpm typecheck` clean; `pnpm test` still 41/41; existing pages render unbroken.
- Radix + `react-textarea-autosize` installed (both approved 2026-05-23).

---

## Phase 2 — Reusable components

**Goal:** the shared building blocks the screens compose from.
**Dependencies:** Phase 1. **Complexity:** medium.

**Files to create/modify:**

- `components/dashboard/stat-card.tsx` — **refactor** to the StatCard spec (label / large
  value / comparison line; primary vs secondary sizing; `tabular-nums`; PnL via tokens).
- `components/journal/trade-row.tsx` — **refactor** to the three-zone TradeRow: left
  (time + direction badge + token), middle (swap detail with K/M/B number clamping + note
  preview), right (PnL with "Position opened" instead of "—", % + hold time). Amber dot for
  needs-reflection, hover-revealed "Reflect on this trade", full-row click, hover bg. Shared
  by `/journal`, `/dashboard`, `/tags/[tag]`.
- `components/journal/day-group.tsx` — **refactor**; extract a `DayHeader` (sticky, journaled
  count + day PnL, "Today"/"Yesterday", week-boundary divider). Keep `DayGroup` as the
  list wrapper.
- `components/ui/empty-state.tsx` — **new.** Dashed card + icon circle + title + description +
  optional action.
- `components/ui/tag-chip.tsx` — **new** (or fold into `badge.tsx` `tag` variant). Removable
  variant for active filters.
- `components/templates/template-card.tsx` — **new.** Used by the dashboard quick-start row
  and `/templates`: name, system badge, style, field counts, trade count, last used, hover
  action.
- Add a number-formatting helper (e.g. `lib/format.ts` or extend an existing util) for
  K/M/B suffixing + exact-value tooltip, if one doesn't already exist.

**Acceptance criteria:**

- Each component renders in isolation against representative data (a buy with no PnL, a sell
  with a loss, a 10+ digit memecoin amount, a journaled vs unjournaled trade).
- TradeRow obeys invariants #5 (no "—"), #7 (icon + color), #8 (no overflow).
- Typecheck clean; tests green; no screen regressions (components are drop-in compatible).

---

## Phase 3 — Dashboard redesign

**Goal:** `/dashboard` matches Screen 1.
**Dependencies:** Phases 1–2. **Complexity:** medium.

**Files to create/modify:**

- `app/(app)/dashboard/page.tsx` — **modify** layout to: page header (This week + date range
  + sync indicator), hero P/L, secondary stats row, reflection action zone, quick-start
  templates, recent reflections. Reuse `stats.ts` math; do not change queries.
- `app/(app)/dashboard/stats.ts` — **modify only if** the page needs a value it doesn't
  already return (e.g. recent journaled trades, recent unjournaled trades, journaling-rate
  fields). Keep server-side; no client data fetching.
- New page-local components under `app/(app)/dashboard/components/` (per the folder
  convention): `reflection-zone.tsx` (amber card + TradeRow list + empty "All caught up"),
  `quick-start-templates.tsx` (horizontal TemplateCard row + "create custom" dashed card),
  `recent-reflections.tsx` (journaled TradeRow list), `sync-indicator.tsx` (replaces the old
  refresh affordance with "Synced N min ago", rate-limited click).
- Uses `[StatCard]`, `[TradeRow]`, `[TemplateCard]`, `[Card]`, `[EmptyState]` from Phases 1–2.

**Acceptance criteria:**

- Hero P/L uses `text-display` + tokens; journaling-rate card shows the amber border when
  rate < 50%.
- Reflection zone shows max 3–5 rows with the amber-dot/hover-button pattern (no repeated
  plain-text CTAs) and a proper empty state.
- "View all unjournaled" links to `/journal?journaled=false`; "View all" → `/journal`.
- Renders correctly for a brand-new wallet (everything empty) and a busy week. Mobile usable.
- Typecheck clean; tests green.

---

## Phase 4 — Trade reflection page (`/trade/[id]`)

**Goal:** Screen 3 — the highest-priority screen after the dashboard.
**Dependencies:** Phases 1–2 (Select from Phase 1, autosize Textarea).
**Complexity:** high.

**Tasks:** narrative summary card (not a table); subtle template selector row; Before/After
sections via `note-form.tsx`/`field-input.tsx` refactored to `[FormField]` + autosize
textareas with real-example placeholders; "Lesson" field accent; tags input in the summary
card (`tag-input.tsx` refactor); top-bar + fixed bottom-bar autosave indicators wired to the
existing autosave action; collapsible optional metadata (external link now; screenshot UI
gated until R2 exists); full mobile pass (hero → `text-h1`, ≥44px targets).

**Files:** `app/(app)/trade/[id]/page.tsx`, `components/templates/note-form.tsx`,
`components/templates/field-input.tsx`, `components/templates/tag-input.tsx`; keep
`app/(app)/trade/[id]/actions.ts` behavior unchanged.

**Acceptance criteria:** autosave feedback visible (invariant #11); no field shows "—";
textareas grow; works one-handed on mobile; typecheck + tests green; no change to saved data
shape.

---

## Phase 5 — Journal timeline (`/journal`)

**Goal:** Screen 2. **Dependencies:** Phases 1–2 (TradeRow, DayHeader).
**Complexity:** medium.

**Tasks:** page header + single-select range pills; always-visible filter bar
(`filter-bar.tsx` refactor — tag/template/PnL controls + removable active-filter chips +
clear all); timeline spine + week-boundary dividers; sticky day headers with
"Today"/"Yesterday"; "Load 30 more days" with the 6-month cap state; empty/onboarding states.
URL-param filtering stays server-side (don't change `journal-data.ts` contracts).

**Files:** `app/(app)/journal/page.tsx`, `components/journal/filter-bar.tsx`,
`components/journal/day-group.tsx`; `journal-data.ts` only if a new field is required.

**Acceptance criteria:** filters reflect URL params and round-trip; cap state explained;
shared TradeRow identical to dashboard; typecheck + tests green.

---

## Phase 6 — Tags & Templates

**Goal:** Screens 4–6. **Dependencies:** Phases 1–2 (TradeRow, TemplateCard, Select for sort).
**Complexity:** medium.

**Tasks:** `/tags` card grid + sort dropdown + empty state; `/tags/[tag]` header stats row +
conditional insight banner (> 5 trades) + TradeRow list; `/templates` card grid (system badge,
field/trade counts, last used, hover action); restyle `/templates/[id]/edit` builder to the
form-field/Card system.

**Files:** `app/(app)/tags/page.tsx`, `app/(app)/tags/[tag]/page.tsx`,
`app/(app)/templates/page.tsx`, `app/(app)/templates/[id]/edit/page.tsx`,
`components/templates/template-builder.tsx`, `delete-template-button.tsx`; `tags-data.ts`
only if a new field is required.

**Acceptance criteria:** insight banner only when statistically meaningful; system templates
show "Use as starting point" (fork on edit, per decisions); typecheck + tests green.

---

## Phase 7 — Settings + header + nav

**Goal:** Screen 7 + global navigation. **Dependencies:** Phase 1 (user-menu dropdown uses
Radix). **Complexity:** medium.

**Tasks:** sectioned settings with dividers (account / wallet / subscription / trading style /
sync / export / danger zone) restyled to Card + FormField; new app header — left logo, center
Dashboard/Journal, right user-menu dropdown (Tags/Templates/Settings/Sign out); mobile
hamburger + bottom tab bar (Dashboard / Journal / + / Settings).

**Files:** `app/(app)/settings/page.tsx` and its form components
(`trading-style-form.tsx`, `wallet-form.tsx`, `billing-button.tsx`),
`app/(app)/layout.tsx` (the app shell/nav), `components/shared/logout-button.tsx`, a new
`components/shared/app-nav.tsx` (+ mobile variant).

**Acceptance criteria:** primary nav reduced to Dashboard/Journal; secondary routes reachable
from the user menu; mobile bottom tab bar works; danger zone requires confirmation; typecheck
+ tests green.

---

## Phase 8 — Polish ✅ DONE (2026-05-23)

**Goal:** the invariants hold everywhere. **Dependencies:** Phases 3–7.
**Complexity:** low–medium, spread out.

**Tasks:** empty states on every list/section (invariant #12); loading skeletons matching
each layout (invariant #10) — wire into the existing `loading.tsx` and add per-route ones;
error states (`error.tsx`); toast notifications for actions (pick/flag a toast approach —
sonner is the common shadcn choice, **new dep → flag**); full mobile QA across all screens;
verify every invariant in `docs/design-system.md`.

**Acceptance criteria:** no blank screens during fetches; no empty cards; consistent toasts;
mobile checked on dashboard, journal, and trade pages; a final pass against the 12 invariants.

---

## Phase 9 — Sprint 1: critical visual fixes ✅ DONE (2026-05-23)

> Shipped in `feat(design): Phase 9 — Sprint 1 visual polish` (8dfac27). typecheck clean,
> 41/41 tests, build green; PnL token values verified via computed styles; rename verified live.


**Goal:** the mechanical, high-impact fixes from `docs/visual-polish-spec.md` Sprint 1.
**Dependencies:** Phases 1–8 (everything shipped). **Complexity:** low. **Est:** ~1 day.
**Behavior/data:** unchanged — presentation + copy only. Keep typecheck + 41 tests + build green.

**Files to create/modify (by fix):**

- **1.1 PnL desaturation** — `app/globals.css`: retune `--positive` → emerald-600
  (`oklch(0.596 0.145 163.225)`), `--negative` → rose-600 (`oklch(0.586 0.253 17.585)`); **add**
  `--positive-strong` / `--negative-strong` (emerald-700 / rose-700) + expose via `@theme inline`
  as `--color-positive-strong` / `--color-negative-strong`. (Tokens, not raw classes — invariant
  #4/#7. The whole app inherits the calmer tone for free.) `.dark` retuned to the rose/emerald
  family for consistency though dark mode is unused.
- **1.6 hero strong tone** — `app/(app)/trade/[id]/page.tsx`: hero P/L uses
  `text-positive-strong` / `text-negative-strong` (depends on 1.1's new tokens).
- **1.2 drop Positions from nav** — `components/shared/user-menu.tsx` (remove the Positions
  item); `app/(app)/settings/page.tsx` (add a "Data" card linking to `/positions`);
  `app/(app)/dashboard/page.tsx` (subtle footer link). `/positions` keeps working; just unpromoted.
- **1.3 sticky save bar** — `components/templates/note-form.tsx`: drop the explicit
  "Save reflection" button (autosave is the source of truth), keep the sticky bar, rename
  "Delete" → "Delete reflection" (only when a note exists), add a "Done" button that routes to
  `/journal`.
- **1.4 remove raw-data dump** — `app/(app)/trade/[id]/page.tsx`: gate the "View raw trade data"
  `<details>` (incl. the Solscan link) behind `?debug=1`; not shown in normal navigation.
- **1.5 template descriptions** — `lib/notes/system-templates.ts` (add
  `SYSTEM_TEMPLATE_DESCRIPTIONS` map + a `descriptionForTemplate(id)` helper);
  `app/(app)/templates/page.tsx` (system cards show the description instead of the tautological
  trading-style subtitle); `app/(app)/dashboard/page.tsx` (pass description into quick-start
  `TemplateCard`s). `TemplateCard` already accepts a `description` prop. Selector dropdown left
  as-is (no room).
- **1.6 hero date alignment** — `app/(app)/trade/[id]/page.tsx`: date + time on one line with a
  mid-dot (`Fri, May 22 · 09:01 UTC`); promote the narrative summary line to full-strength
  foreground (drop the `/80`).
- **1.7 display rename** — `app/layout.tsx` (metadata title), `app/(app)/layout.tsx` +
  `app/(marketing)/layout.tsx` (header wordmark), `lib/email.ts` (from-name + subjects):
  "Solana Trading Journal" → **"Solana Journal"**. Display strings only; DB/code/internal name
  unchanged.

**Dependencies between fixes:** 1.6's hero color depends on 1.1's `*-strong` tokens. Otherwise
independent.

**Acceptance criteria (Sprint 1):**

- All PnL reads emerald/rose (calmer), hero uses the darker `-strong` tone; no raw red/green.
- "Positions" gone from header + user menu; reachable from Settings and a subtle dashboard link.
- Trade reflection has a sticky bottom bar with Delete (conditional) + Done; no explicit Save.
- Raw trade data only behind `?debug=1`.
- The 4 system templates show useful one-line descriptions, not their trading-style label.
- Summary card date/time on a single line; narrative summary at full foreground.
- "Solana Journal" in header, page title, and email subjects.
- `pnpm typecheck` clean; `pnpm test` 41/41; `pnpm build` succeeds.

---

## Phase 10 — Sprint 2: UX refinement ✅ DONE (2026-05-23)

> **Shipped** in `feat(design): Phase 10 — Sprint 2 UX refinement` (8dd617e). Two scope calls
> made with the user (2026-05-23): (1) **2.7 placeholders**
> shipped as **migration `0013`** enriching the seeded field JSON (placeholders are already a
> rendered field property — no code map, no schema change), applied to local D1; lightly
> reworded to stay apostrophe/quote-free per 0010's convention. (2) **2.1 `%` return + hold
> time deferred** — both need extending the unit-tested FIFO engine (per-sell cost basis +
> matched buy timestamps); the rest of the row polish (hover-only Reflect CTA, PnL dominance,
> no-PnL treatment) shipped without it. typecheck clean, 41/41 tests, build green; placeholders
> verified in local D1.

**Goal:** `docs/visual-polish-spec.md` Sprint 2. **Dependencies:** Phase 9. **Complexity:**
medium. **Est:** ~1 weekend. **Gate:** start only after the user reviews Sprint 1.

**Files to modify (by fix):**

- **2.1 trade-row layout** — `components/journal/trade-row.tsx` (three-zone grid, PnL dominant,
  token once, hover-only "Reflect", amber dot, `%`/hold-time when available). Shared row, so it
  flows to dashboard / journal / `/tags/[tag]`. *Note: the current row is already close — much of
  2.1/3.12 is partly in place; this is a tightening pass, plus a `formatPct`/hold-time addition
  in `lib/format.ts` + the row VM if needed (`app/(app)/journal/journal-data.ts`).*
- **2.2 reflection zone** — `app/(app)/dashboard/page.tsx` + the reflection section: counter
  display rule (`50+`/`100+` with exact-on-hover), helper-text copy, footer link as
  `Button variant="link"`.
- **2.3 recent reflections** — `app/(app)/dashboard/page.tsx`: explicit dividers, prominent note
  preview + inline tags (uses the shared row).
- **2.4 journal noise** — `components/journal/day-header.tsx` + `day-group.tsx` +
  `app/(app)/journal/page.tsx`: day-header depth hierarchy, week-boundary separators, no-PnL day
  summary ("All opening positions" / no `$0.00`), more header padding.
- **2.5 positions redesign** — `app/(app)/positions/page.tsx`: group into Active / Closed-with-PnL
  / Closed-no-PnL (collapsible), alpha badge, smaller text. May need a `getPositionsByUser` shape
  check in `lib/db/queries.ts` (read-only).
- **2.6 create-custom card** — `components/templates/template-card.tsx` usages on
  `app/(app)/templates/page.tsx` + `app/(app)/dashboard/page.tsx`: demote the dashed
  `NewTemplateCard` to a footer link.
- **2.7 field placeholders** — placeholders are educational; source of truth is the seeded field
  defs (`migrations/0010_seed_system_templates.sql`). Decide: a new migration to add
  `placeholder` per field, or a presentation-layer placeholder map keyed by template+field id
  consumed by `components/templates/field-input.tsx`. **Flag the approach before building**
  (migration vs. map).
- **2.8 tag input** — `components/templates/tag-input.tsx`: suggestion chips (existing +
  system-suggested), click-to-add, removable chips, type-to-create.

**Dependencies between fixes:** 2.2/2.3 depend on the 2.1 row treatment. The counter rule (2.2)
is the same helper Sprint 3 (3.5) generalizes — implement once.

**Acceptance criteria:** see `docs/visual-polish-spec.md` → "Sprint 2 done when". Typecheck +
tests + build green; shared TradeRow identical across dashboard/journal/tags.

---

## Phase 11 — Sprint 3: polish & edge cases ✅ DONE (2026-05-23)

> **Shipped.** Built on Phase 8 (Sonner, skeletons, empty/error states already in place),
> so this was a delta pass: **3.3** reflection-delete toast + **3.4** actionable, rate-limited
> "Sync now" indicator (new client component; the user approved reversing CLAUDE.md's "no manual
> refresh button" — `CLAUDE.md` + `docs/decisions.md` updated; **auto-sync-on-open NOT built**,
> per the Helius constraint); **3.5** `displayCount` on tag usage counts; **3.6** active-nav
> highlight (`components/shared/app-nav.tsx`); **3.8** microcopy (template-switch hint, external
> link hint, tag placeholder); **3.9/3.10** focus rings on the primary clickable rows/cards;
> **3.12** direction-icon color hints. Also hardened `note-form` so autosave/"Done" never
> persists an empty, template-only note (would falsely inflate the journaling-rate north-star
> metric). **Consciously not done:** **3.11** the `formatNumber(value,type)` *rewrite* — the
> existing `lib/format.ts` helpers already encode the rules; a wholesale refactor of working,
> widely-used formatters wasn't warranted (audited instead). **3.7** mobile QA relies on
> responsive classes already in place — not exercised live here (authed pages need a synced
> wallet). typecheck clean, 41/41 tests, build + lint green.

**Goal:** `docs/visual-polish-spec.md` Sprint 3. **Dependencies:** Phases 9–10. **Complexity:**
low–medium, spread out. **Est:** ~1 weekend. **Gate:** start only after the user reviews Sprint 2.

**Files / tasks (by fix):**

- **3.1 empty states** — audit every list/section across `dashboard`, `journal`, `tags`,
  `positions`, `templates` (`components/ui/empty-state.tsx` already exists); fill the specific
  copy from the spec.
- **3.2 loading skeletons** — extend the per-route `loading.tsx` files (+ `components/ui/skeleton.tsx`)
  so each mirrors its layout. (Phase 8 added some; this completes coverage.)
- **3.3 toasts** — sonner already installed (Phase 8). Wire the action toasts (delete reflection,
  template/tag CRUD, sync started/complete/failed) in the relevant client components.
- **3.4 sync indicator actionable** — `app/(app)/dashboard/page.tsx` `SyncIndicator`: green/amber
  by staleness, click → `POST /api/sync` (existing, rate-limited), spinner + toast; opportunistic
  auto-sync when stale.
- **3.5 counter display rule** — `lib/format.ts` `displayCount(n)`; apply to reflection counter,
  tag usage counts (`app/(app)/tags/page.tsx`), etc., with exact-on-hover.
- **3.6 header revisit** — `app/(app)/layout.tsx`, `components/shared/user-menu.tsx`,
  `components/shared/mobile-nav.tsx`: active-nav highlighting (border-bottom), avatar menu polish.
- **3.7 mobile QA** — every page at 375–414px (positions → stacked cards; trade hero → `text-h1`).
- **3.8 microcopy** — tighten the strings listed in the spec across the touched components.
- **3.9 hover / 3.10 focus audit** — ensure base `transition-colors` + `focus-visible` rings on
  all interactive elements (`components/ui/*`).
- **3.11 number formatting** — consolidate in `lib/format.ts` (token/USD/SOL/pct rules) and use
  everywhere; reconcile with existing `formatSignedUsd`/`formatCompactAmount`/`formatPct`.
- **3.12 direction icons** — `components/journal/trade-row.tsx`: lucide `ArrowDownLeft` (buy,
  emerald) / `ArrowUpRight` (sell, rose). *(Already lucide today; this adds the color hint.)*

**Acceptance criteria:** see `docs/visual-polish-spec.md` → "Sprint 3 done when". No blank
screens, no empty cards, consistent toasts, mobile checked; typecheck + tests + build green; a
final pass against the 12 invariants in `docs/design-system.md`.

---

## Phase 12 — Sprint 4: pre-launch polish ✅ DONE (2026-05-23)

**Goal:** the user's final pre-launch review (`docs/visual-polish-spec.md` is the base; the
review added a tight, scoped Sprint 4 list). **Dependencies:** Phases 9–11. **Complexity:** low.
**Verification:** done against a **seeded, logged-in local session** (test user + 9 trades across
two weeks) — screenshotted on desktop + mobile (375px). typecheck clean, 41/41 tests, build green.

**Fixed (real issues):**

- **Trade row hierarchy** — swap detail drops the redundant asset symbol and adds a subtle dex
  tail (`100 → 0.8 SOL · jupiter`). The PnL **wasn't actually `text-h3`** — `cn()`/tailwind-merge
  was silently stripping the custom size token, rendering it at 16px/400. **Fixed at the root**
  in `lib/utils.ts` (register the custom type-scale + color tokens with tailwind-merge — see
  `docs/decisions.md`); the row PnL is now `text-h3` + `font-semibold` + `*-strong` color
  (18px/600/emerald-700|rose-700, **measured**), clearly the dominant element. Same bug had
  shrunk the mobile reflection hero to 16px (now 32px). (`journal-data.ts` VM:
  `inLeg/outLeg/*Exact` → `swap/swapExact/dex`; `trade-row.tsx`; `lib/utils.ts`.)
- **Filter bar** — rewritten as compact, inline, **instant** Select dropdowns (no Apply button,
  no bordered box); still server-side filtering via URL params, just client-navigated.
  (`filter-bar.tsx` now a client component.)
- **Day headers** — drop the year for the current year (`Thu, May 21`, not `…, 2026`).
- **Tag chips** — applied (filled indigo `#tag ×`) vs suggested (ghost `+ tag`) now visually distinct.
- **Link colors** — indigo reserved for the one primary CTA per surface; settings/templates
  utility links demoted to zinc underline (Problem 9).
- **Hero minus** — U+2212 `−` instead of a hyphen in the trade-reflection hero.
- **Mobile** — trade-reflection summary card stacks (date over hero) on <sm so nothing orphans.
- **Wallet "Save"** — hidden entirely until the address changes (no disabled-button noise).
- **Polish** — template selector drops the `(system)` suffix; create-custom wording unified.

**Verified NOT bugs (stale screenshots from before Phases 10–11 shipped):**

- *"Reflect on this trade" on every row* — it is `opacity-0` hover-only (confirmed 0/5 visible).
- *Missing amber dots on some unjournaled rows* — every `!hasNote` row renders the dot.
- *Floating header on the trade page* — the global header is correctly `sticky top-0`; it stays
  pinned while content scrolls under it (the review's mid-scroll screenshot read as "floating").

**Also hardened (found while verifying):** `note-form` never persists an empty, template-only
note (autosave-after-delete / "Done" on an untouched trade) — protects the journaling-rate
north-star metric. (Shipped in Phase 11; re-confirmed live: tagging a trade flips it to journaled,
rate 0% → 14%.)

**Deliberately deferred / not done** (kept out of a pure-polish sprint): trade-row `%` return +
hold time (needs FIFO-engine changes — see Phase 10); `formatNumber` rewrite (existing helpers
already encode the rules); avatar initials from a user-set name (no name field yet).

---

## Sequencing notes

- 1 → 2 are prerequisites for everything; do them first and in order.
- 3 (dashboard) and 4 (trade page) are the two highest-value screens — prioritize after the
  foundation, in that order.
- 5/6/7 are independent of each other once 1–2 land and can be parallelized or reordered by
  priority.
- 8 runs continuously; fold each screen's empty/loading/error states in as that screen ships
  rather than saving them all for the end.
