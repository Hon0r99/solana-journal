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

## Sequencing notes

- 1 → 2 are prerequisites for everything; do them first and in order.
- 3 (dashboard) and 4 (trade page) are the two highest-value screens — prioritize after the
  foundation, in that order.
- 5/6/7 are independent of each other once 1–2 land and can be parallelized or reordered by
  priority.
- 8 runs continuously; fold each screen's empty/loading/error states in as that screen ships
  rather than saving them all for the end.
