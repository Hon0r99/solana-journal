# Design system — Solana Trading Journal

The visual language for the product: tokens, components, and the non-negotiable rules.
Per-screen redesign specs live in `docs/redesign-spec.md`; the phased rollout lives in
`docs/redesign-migration-plan.md`.

> **Status:** spec only. No code has been refactored against this yet — the migration plan
> is awaiting review. When implementation starts (Phase 1), read
> `/mnt/skills/public/frontend-design/SKILL.md` first.

## Why we're doing this

The current UI is functionally complete but reads like an unstyled admin panel. This system
brings it to the level expected from a premium product — the league we benchmark against is
Linear, Plaid, and Mercury, not crypto trading terminals.

---

## Design philosophy

This is a **reflection-focused trading journal for serious Solana traders**. The UI must
communicate three qualities:

- **Calm seriousness.** Trading is emotional; the product is the antidote — a calm place to
  reflect. No bright colors, no dopamine triggers, no celebration of wins or shame on losses.
  Restraint everywhere.
- **Reading comfort.** Notes are the central artifact. Pages with notes should feel like
  reading and writing in a quality notebook. Typography, whitespace, and line length matter.
- **Data clarity without noise.** Numbers inform reflection, they don't impress. Highlight
  what matters; mute what doesn't. Hierarchy is everything.

**Anti-references — what we are NOT:**

- Not Axiom / Photon / GMGN trading terminals — loud and aggressive.
- Not generic crypto dashboards with neon and gradients.
- Not consumer fitness apps with badges and streaks.
- Not Notion — too plain, no domain personality.

**Direct references:**

- **Linear** — color discipline, typography, calm.
- **Plaid** — financial seriousness without being cold.
- **Mercury** — premium fintech feel.
- **Day One** — reading/writing-focused journal feel.
- **Stripe Docs** — readable, hierarchical, restrained.

---

## Stack fit (read before implementing)

This system is written against the project's actual stack. Where the source design doc
assumed a generic shadcn/Tailwind setup, these are the local realities:

- **Tailwind v4, CSS-first.** There is **no `tailwind.config.js`**. All theme extension
  happens in `@theme` blocks inside `app/globals.css`. "Add a Tailwind token" means add a
  CSS variable / `@theme` entry, not edit a JS config. (See `docs/decisions.md` →
  "Tailwind v4 + shadcn".)
- **Semantic color tokens already exist.** `app/globals.css` defines `--positive` (oklch
  green) and `--negative` (oklch red), plus the shadcn zinc base (`--background`,
  `--foreground`, `--border`, `--primary`, …). The redesign **maps onto these tokens** rather
  than scattering raw `emerald-600`/`rose-600` classes everywhere: keep `--positive` /
  `--negative` for PnL (utilities `text-positive` / `text-negative`), and **add** `--warning`
  (amber) and `--brand` (indigo). **Note:** indigo is `--brand`, **not** `--accent` — shadcn
  already owns `--accent` (the zinc-100 hover background used by `outline`/`ghost` buttons),
  so reusing it would break hovers. This keeps existing usages working and gives one place to
  tune the palette. Raw Tailwind utilities are fine for one-off neutrals (zinc) and the amber
  shades (`amber-50/200/700`), but PnL/brand colors go through tokens.
- **UI primitives are hand-rolled to avoid Radix.** Only `button`, `input`, `label` exist in
  `components/ui/`, written with `cva` + `cn` (decision: "UI primitives hand-rolled" to keep
  the MVP off Radix). This system needs **Card, Badge, Textarea, Select, FormField** too.
  Card/Badge/Textarea/FormField can stay hand-rolled. **Select, Dropdown, Popover, Tooltip**
  (used by the header user menu, template selector, sort dropdowns, and long-number tooltips)
  use **Radix** — approved 2026-05-23, installed at Phase 1 start (this consciously reverses
  the earlier "hand-rolled, no Radix" decision).
- **Fonts are not wired yet.** `app/layout.tsx` uses the platform default. Inter +
  JetBrains Mono come in via `next/font/google` (built into Next, no new dependency).
- **Autosize textareas** use `react-textarea-autosize` (approved 2026-05-23, installed at
  Phase 1 start).
- **Several "new" components already exist** as functional-but-unstyled versions and will be
  **refactored**, not created from scratch: `components/journal/trade-row.tsx`,
  `components/journal/day-group.tsx`, `components/journal/filter-bar.tsx`,
  `components/dashboard/stat-card.tsx`, `components/templates/note-form.tsx`,
  `field-input.tsx`, `tag-input.tsx`.
- **`lucide-react` is already installed** (`^1.16.0`) — the only icon library we use.

---

## Tokens

### Typography

Primary font **Inter** via `next/font/google`; **JetBrains Mono** for token addresses,
transaction hashes, timestamps, and any data that benefits from a monospaced layout.

```ts
// app/layout.tsx
import { Inter, JetBrains_Mono } from "next/font/google";

const inter = Inter({ subsets: ["latin"], variable: "--font-sans", display: "swap" });
const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});
// apply `${inter.variable} ${jetbrainsMono.variable}` on <html>, set font-sans on <body>
```

**Type scale** (defined as `@theme` font-size utilities in `globals.css`):

| Token          | Size            | Line height | Weight | Tracking | Use case                       |
| -------------- | --------------- | ----------- | ------ | -------- | ------------------------------ |
| `text-display` | 48px / 3rem     | 1.1         | 600    | -0.02em  | Hero numbers (this week's PnL) |
| `text-h1`      | 32px / 2rem     | 1.2         | 600    | -0.02em  | Page titles                    |
| `text-h2`      | 24px / 1.5rem   | 1.3         | 600    | -0.01em  | Section titles                 |
| `text-h3`      | 18px / 1.125rem | 1.4         | 600    | 0        | Subsection / card titles       |
| `text-body`    | 15px / .9375rem | 1.55        | 400    | 0        | Default body                   |
| `text-body-sm` | 14px / .875rem  | 1.5         | 400    | 0        | Secondary body                 |
| `text-caption` | 13px / .8125rem | 1.45        | 400    | 0        | Labels, metadata               |
| `text-micro`   | 12px / .75rem   | 1.4         | 500    | 0.01em   | Badges, tags, timestamps       |

- **Tabular numerals for all financial figures:** apply `tabular-nums` (`font-feature-settings:
  "tnum"`). Critical — without it, columns of PnL don't align.
- **Default text colors:** `text-zinc-900` primary, `text-zinc-500` secondary,
  `text-zinc-400` tertiary/disabled.

### Color palette

Foundation is the **neutral zinc scale** with **minimal semantic accents**.

**Neutrals:**

- `bg-zinc-50` — page background
- `bg-white` — card background
- `border-zinc-200` — default border (1px)
- `border-zinc-300` — input border (slightly stronger)
- `text-zinc-900` / `700` / `500` / `400` — primary / secondary heading / labels / tertiary
- `bg-zinc-100` — row hover / subtle surfaces

**Semantic colors** (sparingly, never decoration — routed through tokens, see Stack fit):

- **Positive (gain)** → `--positive` (≈ `emerald-600`). Numbers only — never as a fill or
  background.
- **Negative (loss)** → `--negative` (≈ `rose-600`). Same rule.
- **Warning (needs reflection)** → `--warning` (≈ `amber-700` text, `amber-50` bg,
  `amber-200` border). The only semantic color allowed as a subtle background.
- **Brand (links, focus rings)** → `--brand` (≈ `indigo-600`; utility `text-brand` /
  `ring-brand`). Note: the **primary filled button is zinc-900, not indigo** (see Button) —
  indigo is for links and focus, restraint over a colored primary. (Named `--brand` because
  shadcn's `--accent` is the zinc hover background.)

**Forbidden:**

- No gradients anywhere.
- No drop shadows beyond `shadow-sm` and a single `shadow-md` for popovers.
- No bright/saturated colors outside the semantic palette above.
- No emoji as design elements (fine inside user content).
- No icons more decorated than Lucide outline icons.

### Spacing scale

Tailwind defaults, used consistently:

| Token   | px   | Use case                                      |
| ------- | ---- | --------------------------------------------- |
| `gap-1` | 4px  | Inside a badge; tightly related text          |
| `gap-2` | 8px  | Label ↔ value                                 |
| `gap-3` | 12px | Between rows in a list                        |
| `gap-4` | 16px | Between form fields                           |
| `gap-6` | 24px | Between cards within a section                |
| `gap-8` | 32px | Between sections on a page                    |
| `gap-12`| 48px | Above/below major page sections               |

- **Page padding:** `px-6 md:px-8 py-8` on the outer container.
- **Card padding:** `p-6` default, `p-8` for content-heavy cards (e.g. trade summary).

### Borders & radii

- Cards: `rounded-lg` (8px). Inputs/buttons/badges: `rounded-md` (6px). Hero/modal-like:
  `rounded-xl` (12px). Status badges & tag chips: `rounded-full`.
- Default border: `border border-zinc-200`.
- Focus ring: `ring-2 ring-brand/50 ring-offset-1 ring-offset-background` (via `--brand`).

### Elevation

Minimal: `shadow-sm` on cards (near-flat); `shadow-md` on popovers/dropdowns/modal panels.
No shadows on inputs, buttons, or rows.

### Iconography

- `lucide-react` exclusively.
- Sizes: 16px (`h-4 w-4`) inline, 20px (`h-5 w-5`) standalone, 14px (`h-3.5 w-3.5`) in
  badges.
- Color inherits from text; never colored independently. Stroke width default (2).

### Layout containers

- Single content column: `max-w-6xl` (1152px). Two-column / sidebar: `max-w-7xl`. All
  centered with `mx-auto`.

---

## Components

### Card

```tsx
<div className="rounded-lg border border-zinc-200 bg-white p-6">{children}</div>
```

Variants:

- **Default** — as above.
- **With header** — `border-b border-zinc-200 p-6 pb-4` header block, then `p-6 pt-4` body.
- **Accent border** (needs-reflection zones) — `border-amber-200 bg-amber-50/50`.

### StatCard

Dashboard primary metrics. Structure: small caption label (zinc-500) → large value
(`text-display` or `text-h1`) → optional comparison line with up/down indicator.

```tsx
<div className="rounded-lg border border-zinc-200 bg-white p-6">
  <div className="text-caption text-zinc-500">Realized P/L this week</div>
  <div className="mt-2 text-display tabular-nums text-negative">-$1,946.60</div>
  <div className="mt-2 text-body-sm text-zinc-500">
    <span className="text-zinc-700">-$1,501.91</span> vs last week
  </div>
</div>
```

Hierarchy when multiple on a page: **primary** stat `text-display`, spans 2 grid columns;
**secondary** stats `text-h1`, span 1 each.

> Already exists as `components/dashboard/stat-card.tsx` — refactor to this spec.

### Button

shadcn-style `components/ui/button.tsx` (hand-rolled, `cva`). Variants:

- `default` — primary action: `bg-zinc-900 text-white hover:bg-zinc-800` (**not indigo** —
  keep restrained).
- `outline` — secondary: `border-zinc-300 hover:bg-zinc-50`.
- `ghost` — tertiary: `hover:bg-zinc-100`.
- `link` — navigational secondary: `text-indigo-600 hover:underline`.

Sizes: `sm` (`h-8 px-3 text-sm`), `default` (`h-10 px-4`), `lg` (`h-12 px-6`, hero only).

> **Rule:** "Add reflection" must be a `Button variant="outline" size="sm"`, never plain
> text — it's the most repeated CTA in the product.

### Badge

Tags, status, buy/sell direction:

```tsx
<span className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-micro font-medium">
  {children}
</span>
```

Variants: `neutral` (`border-zinc-200 bg-zinc-50 text-zinc-700`), `positive`
(`emerald-200/50/700`), `negative` (`rose-200/50/700`), `warning` (`amber-200/50/700`),
`tag` (`indigo-200/50/700`).

### TradeRow

The most-repeated component — dashboard "needs reflection", Journal timeline, Tag detail.
Three zones:

**Left** (time + direction + token): time `text-caption text-zinc-500 font-mono
tabular-nums`; direction badge ⬆ Buy / ⬇ Sell (icon **and** color); token symbol `text-body
font-medium text-zinc-900`; optional token-type badge (memecoin/major).

**Middle** (swap details): `from amount + symbol → to amount + symbol`, `text-body-sm
text-zinc-500`. Format big numbers with separators; clamp long memecoin amounts to 3
significant digits + suffix (e.g. "4.08M RETARDATIDE"). If a note exists, show the first
line of thesis/summary in italic zinc-700 below. If not, the row gets the reflection
affordance (see below).

**Right** (PnL): value `text-h3 tabular-nums`, `--positive`/`--negative`. For buys with no
realized PnL show "Position opened" in `text-caption text-zinc-400` (never "—"). Below: %
change `text-caption`; sub-row hold time for closing trades ("3h hold").

```
grid grid-cols-[180px_1fr_140px] gap-6 items-center  // desktop
py-4 px-6 · hover:bg-zinc-50 transition · border-b border-zinc-100 (none on last)
full row clickable → trade detail
```

> **Anti-spam rule:** do not repeat an "Add reflection" button on every row. Use a soft
> **amber dot** on the left of rows needing reflection, and reveal the button on hover.
> Limit visible CTAs to 2–3 at once.
>
> Already exists as `components/journal/trade-row.tsx` — refactor to this spec.

### DayHeader (Journal timeline)

```tsx
<div className="sticky top-0 z-10 border-b border-zinc-200 bg-zinc-50/95 backdrop-blur px-6 py-3">
  <div className="flex items-baseline justify-between">
    <h2 className="text-h3 text-zinc-900">Fri, May 22, 2026</h2>
    <div className="flex items-center gap-4 text-caption text-zinc-500">
      <span>1/6 journaled</span>
      <span className="tabular-nums text-negative font-medium">-$2,214.30</span>
    </div>
  </div>
</div>
```

Use "Today" / "Yesterday" instead of dates for recent days. Insert a thin reduced-opacity
"Week of May 18–24" divider at week boundaries.

> `components/journal/day-group.tsx` exists — extract/refactor the header to this spec.

### EmptyState

```tsx
<div className="rounded-lg border border-dashed border-zinc-300 bg-white p-12 text-center">
  <div className="mx-auto mb-4 flex h-10 w-10 items-center justify-center rounded-full bg-zinc-100">
    {/* lucide icon, h-5 w-5 text-zinc-400 */}
  </div>
  <h3 className="text-h3 text-zinc-900">{title}</h3>
  <p className="mx-auto mt-2 max-w-md text-body text-zinc-500">{description}</p>
  {action && <div className="mt-6">{action}</div>}
</div>
```

### FormField

`react-hook-form` + `zod`. Structure:

```tsx
<div className="space-y-2">
  <label className="text-body-sm font-medium text-zinc-900">{label}</label>
  {hint && <p className="text-caption text-zinc-500">{hint}</p>}
  {input}
  {error && <p className="text-caption text-negative">{error}</p>}
</div>
```

- **Inputs:** `h-10 px-3 rounded-md border border-zinc-300 bg-white text-body
  focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100`. Placeholders are **real
  examples**, not "Enter text" — e.g. "Bought because of partnership rumor with team X".
- **Textarea:** `min-h-[100px]`, **auto-resize** (see Stack fit for the dep decision), same
  border, larger default font (`text-body` 15px) to invite writing.
- **Select:** Radix-backed shadcn Select with the same border treatment (Radix approved).
- Placeholders in the reflection form are part of the education — they teach the user what to
  write.

---

## Critical implementation rules (invariants)

These are not suggestions. They are mirrored in `CLAUDE.md` → "Design system invariants".

1. **Never use system fonts.** Inter only (JetBrains Mono for monospace).
2. **Never use plain text where a button belongs.** Every non-navigation action is a
   `Button`.
3. **Never give primary and secondary actions the same visual weight.** Hierarchy must be
   clear.
4. **Always use `tabular-nums` for financial numbers.** Columns won't align otherwise.
5. **Never display "—" for missing values.** Use empty states or contextual text ("Position
   opened", "Not yet").
6. **Every clickable card surface has a hover state** — subtle: `hover:bg-zinc-50` or
   `hover:border-zinc-300`.
7. **Never use color as the only indicator.** Buy/Sell = icon + color; PnL = sign + color.
8. **Never overflow long numbers.** Memecoin amounts can be 10+ digits — format with K/M/B
   suffixes and a tooltip for the exact value.
9. **Mobile must work**, especially the trade reflection page (journaling on the go is a
   primary use case).
10. **Loading states required.** No blank screens — skeletons matching the layout.
11. **All forms autosave** with subtle "Saved" feedback. Never lose user input.
12. **Avoid empty cards.** Hide a section with no content or show a proper empty state —
    never a card with just a title.
