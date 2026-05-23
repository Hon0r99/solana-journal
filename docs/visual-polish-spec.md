# Visual Polish Pass — Comprehensive Spec

> **Status (2026-05-23):** Captured. Phased into `docs/redesign-migration-plan.md` as
> Phases 9 (Sprint 1), 10 (Sprint 2), 11 (Sprint 3) — they continue the redesign phase
> numbering (Phase 8 was the last existing phase, and it lives in that file, not
> `docs/migration-plan.md`, which is the unrelated tracker→journal *data* migration).
> Sprint 1 is implemented first; Sprints 2 and 3 pause for review.

## Context

Following the initial redesign, the product looks good but several elements still feel "almost there" rather than polished. This document lists every visual issue that needs fixing, with concrete solutions. Group fixes by sprint to avoid scope creep.

After reading this, Claude Code should:

1. Save this document as `docs/visual-polish-spec.md`
2. Update the phased rollout to add three new phases for these fixes
3. Implement Sprint 1 first (highest impact / lowest effort)
4. Pause between sprints for review
5. Read the frontend-design skill before generating UI code

## Design principles for this pass

These principles guide every decision below. When in doubt during implementation, fall back to these:

**1. Restraint over decoration.** When a color is too loud, mute it. When a text is too long, shorten it. When a section is empty, hide it.

**2. Premium financial feel.** Reference: Mercury, Stripe, Linear. Anti-reference: typical crypto dashboards.

**3. Information density without clutter.** Show what matters. Hide what doesn't. Group what's related.

**4. The journal is the product.** Anything that distracts from reflection (raw data dumps, technical metadata, redundant CTAs) is a problem.

**5. Premium price needs premium feel.** Product is positioned at $10-15/month. Every screen must justify that.

---

## Sprint 1 — Critical fixes (one day, maximum impact)

These are short, mechanical fixes with disproportionate impact on perceived quality. Do them first.

### Fix 1.1: PnL color desaturation

**Problem:** Current red/green colors are too bright (likely `text-red-500` / `text-green-500`). They look like traffic-light alerts, not financial figures.

**Solution:** Replace globally:

```
text-red-500   → text-rose-600
text-red-600   → text-rose-600
text-green-500 → text-emerald-600
text-green-600 → text-emerald-600
```

For larger hero numbers (display size on trade reflection), use slightly darker:

```
text-rose-700 (negative hero)
text-emerald-700 (positive hero)
```

These colors are still clearly red/green but read as "serious financial" not "panic alarm."

> **Implementation note (this codebase):** PnL colors flow through the `--positive` /
> `--negative` CSS tokens (design-system invariant #4/#7), never raw `text-red-*` classes.
> So this fix changes the token *values* in `app/globals.css` to emerald-600 / rose-600,
> and adds `--positive-strong` / `--negative-strong` (emerald-700 / rose-700) for the hero.

**Files affected:** every trade row component, stat cards, trade reflection summary, journal day summary, positions page.

### Fix 1.2: Remove Positions from primary navigation

**Problem:** Positions page is a portfolio dashboard, not a journal feature. Having it in main nav contradicts the "this is a journal, not a tracker" positioning.

**Solution:**

- Remove "Positions" link from the top navigation
- Add it as a link inside Settings page under a "Data" section, or as direct URL access for power users
- Add a small inline link at the bottom of the dashboard: "Looking for your portfolio holdings? View positions →" (subtle, not prominent)
- Keep the page working at `/positions` — just don't promote it

This single change strengthens product positioning more than any feature.

### Fix 1.3: Sticky save bar on trade reflection

**Problem:** "Delete" and "Save reflection" buttons currently float between sections, overlapping the "After the trade" heading.

**Solution:** Convert to sticky bottom bar:

```tsx
<div className="sticky bottom-0 z-20 -mx-6 mt-12 border-t border-zinc-200 bg-white/95 backdrop-blur px-6 py-4">
  <div className="mx-auto flex max-w-3xl items-center justify-between">
    <div className="flex items-center gap-2 text-caption text-zinc-500">
      <CheckIcon className="h-4 w-4 text-emerald-600" />
      Saved 2s ago
    </div>
    <div className="flex items-center gap-3">
      <Button variant="ghost" size="sm">Delete reflection</Button>
      <Button variant="default">Done</Button>
    </div>
  </div>
</div>
```

Note: "Save reflection" button removed entirely. Autosave is already working — the explicit button creates the impression that nothing is saved until clicked. Replace with "Done" which simply navigates back to journal.

"Delete reflection" only visible if a note actually exists.

### Fix 1.4: Remove "View raw trade data" section

**Problem:** Expandable raw data dump at the bottom of trade reflection page. Premium products don't expose raw JSON to users.

**Solution:** Remove entirely from UI. If you need raw data access for debugging, add it behind a query parameter (`?debug=1`) that's not discoverable through normal navigation.

### Fix 1.5: Template descriptions rewrite

**Problem:** Current subtitles are tautological:

- "DCA / Accumulator" → "DCA / accumulator"
- "Memecoin Snipe" → "Memecoin sniper"
- "News Play" → "News / catalyst trader"
- "Swing Trade" → "Swing trader"

**Solution:** Replace with useful one-sentence descriptions:

| Template | New description |
|---|---|
| DCA / Accumulator | "For dollar-cost averaging into long-term positions" |
| Memecoin Snipe | "For early-stage memecoin entries with conviction-based exits" |
| News Play | "For trading around catalysts, partnerships, or breaking news" |
| Swing Trade | "For multi-day positions with defined entry and exit zones" |

Apply these in: templates page cards, dashboard quick-start row, template selector dropdown (if room).

### Fix 1.6: Hero PnL on trade reflection — date alignment

**Problem:** "Fri, May 22" and "09:01 UTC" are stacked on two lines, creating an awkward visual orphan.

**Solution:** Single line with mid-dot separator:

```
Fri, May 22 · 09:01 UTC
```

Style: `text-body text-zinc-700`. The hero number stays as is (big rose number on the right).

Below the summary line ("Sold 4.08M RETARDATIDE for 5.2771 SOL on pumpfun") — make sure this is `text-body text-zinc-900` not `text-zinc-500`. It's the natural-language summary; it should be prominent.

### Fix 1.7: Header — shorten product name display

**Problem:** "Solana Trading Journal" in header is longer than the navigation that follows. Looks unbalanced.

**Solution for now (since we haven't renamed yet):**

Use a two-line stacked wordmark on desktop:

```tsx
<div className="flex flex-col leading-tight">
  <span className="text-body font-semibold text-zinc-900">Solana</span>
  <span className="text-caption text-zinc-500">Trading Journal</span>
</div>
```

Or single-line abbreviated: just "Solana Journal" (drop "Trading") if shorter is preferred.

I'm choosing the latter — **"Solana Journal"** — because:

- It's shorter
- "Trading Journal" is redundant when the rest of the UI is full of trades
- "Solana Journal" still communicates what it is

Rename the displayed product name to **"Solana Journal"** in header, page titles, and email subjects. Internal product name (in DB, code) stays the same — this is display-only.

When/if you later choose a final product name (Almanac, etc.), this changes again.

---

## Sprint 2 — UX refinement (one weekend)

These changes improve usability significantly but require more thought per change.

### Fix 2.1: Trade row layout — new structure

**Problem:** Current trade row has weak hierarchy — PnL doesn't dominate, token name appears twice, swap details are dense.

**New structure** (desktop, mobile stacks vertically):

```
[180px]              [flexible]                      [140px]
TIME · DIR · TOKEN   4.08M → 11.93 SOL  on pump.fun   +$391.86
                     [optional thesis preview]         +6.2%
                     [tags as small chips]             3h hold
```

Concrete implementation:

```tsx
<div className="group grid grid-cols-[180px_1fr_160px] gap-6 items-start px-6 py-4 hover:bg-zinc-50 cursor-pointer">

  {/* Left zone — identity */}
  <div className="flex items-baseline gap-2">
    <span className="font-mono text-caption text-zinc-500 tabular-nums">07:49</span>
    <DirectionIcon direction={direction} />
    <span className="text-body font-medium text-zinc-900">{tokenSymbol}</span>
  </div>

  {/* Middle zone — context */}
  <div className="flex flex-col gap-1.5 min-w-0">
    <div className="text-body-sm text-zinc-500 truncate">
      <span className="tabular-nums">{formatAmount(amountIn)}</span> → <span className="tabular-nums">{formatAmount(amountOut)} {tokenOut}</span>
      <span className="text-zinc-400"> · {dex}</span>
    </div>
    {note?.thesisPreview && (
      <p className="text-body-sm italic text-zinc-700 line-clamp-1">{note.thesisPreview}</p>
    )}
    {tags.length > 0 && (
      <div className="flex gap-1.5 flex-wrap">
        {tags.map(t => <Badge key={t} variant="tag">#{t}</Badge>)}
      </div>
    )}
    {!hasNote && needsReflection && (
      <button className="opacity-0 group-hover:opacity-100 transition text-caption text-amber-700 font-medium">
        Reflect on this trade →
      </button>
    )}
  </div>

  {/* Right zone — outcome */}
  <div className="flex flex-col items-end gap-0.5">
    <span className="text-h3 tabular-nums font-semibold text-rose-600">-$333.09</span>
    <span className="text-caption text-zinc-500 tabular-nums">-6.2%</span>
    {holdTime && <span className="text-micro text-zinc-400">{holdTime}</span>}
  </div>
</div>
```

**Key changes:**

- Token name appears **once** (left zone). Middle zone shows the swap with simplified token reference.
- PnL is `text-h3` (18px semibold) instead of body text — dominant visual element on the right.
- Direction icon (`↗` for sell, `↙` for buy) inline with token, small.
- DEX name appears as subtle tail to swap detail (`· pumpfun`).
- "Reflect on this trade" only appears on hover (`opacity-0 group-hover:opacity-100`). On the left of the trade, show a small amber dot indicator if the trade lacks a note.
- Note preview shown italic when present.
- Tags shown as small chips.

For "Position opened" trades (buys without realized PnL): right zone shows `Position opened` as `text-caption text-zinc-400` instead of PnL.

For trades with no P/L info ("No P/L"): same treatment — `No P/L` in muted text.

**Amber dot indicator** for trades needing reflection: small dot `h-2 w-2 rounded-full bg-amber-500` positioned absolutely on left edge of row (where current orange dot is). Replaces the current dot, but more deliberate.

### Fix 2.2: Dashboard — "Trades needing reflection" reorganization

**Problems:**

- Count "142" is overwhelming
- Same row CTAs ("Reflect on this trade →") repeated 5+ times in a row look spammy

**Solutions:**

1. **Counter:**
   - If <10: show exact number
   - If 10-50: show exact number
   - If >50: show "50+" with hover tooltip showing exact
   - This keeps the number motivating, not paralyzing
2. **CTAs:**
   - Each row uses the new trade row layout from Fix 2.1
   - "Reflect on this trade →" only appears on hover (the row itself is clickable)
   - Left edge of unjournaled rows shows the amber dot indicator
3. **Helper text:**
   Change "Reflecting takes 30 seconds. Find patterns over time." to:
   "Each takes ~30 seconds. Click a trade to start."
4. **Footer link:**
   Keep "View all 142 unjournaled trades →" but style as `Button variant="link"` (indigo, underline on hover) rather than plain link. If number >50, change to "View all unjournaled trades →".

### Fix 2.3: Dashboard — "Recent reflections" needs visual separation

**Problem:** Recent reflections look like a single block; rows blur together.

**Solution:** Use the new trade row component (Fix 2.1) with explicit dividers between rows (`border-b border-zinc-100`). Note preview should be more prominent since these have notes — make the italic thesis preview the second line in each row.

For the tag chips on these rows — they should be visible inline, since the user has already attached them.

### Fix 2.4: Journal — reduce visual noise

**Problems:**

- 50+ rows with repeating "Reflect on this trade →" is fatiguing
- Day headers all look the same weight
- Week boundaries missing

**Solutions:**

1. **"Reflect" CTA** — same as Fix 2.1: hover-only, replaced by amber dot indicator on left.
2. **Day headers — emphasize recent:**
   - "Today" and "Yesterday" headers slightly larger and darker (`text-h3 text-zinc-900`)
   - Headers 2-7 days old: `text-body font-medium text-zinc-800`
   - Headers older than 7 days: `text-body text-zinc-600`
   - This creates a subtle "depth" effect as user scrolls into older history.
3. **Week separators:**
   Between days that cross a week boundary (Sunday → Monday), insert:
   ```tsx
   <div className="my-8 flex items-center gap-4">
     <div className="flex-1 border-t border-zinc-200" />
     <span className="text-caption text-zinc-400 uppercase tracking-wide">
       Week of May 18 – 24
     </span>
     <div className="flex-1 border-t border-zinc-200" />
   </div>
   ```
4. **Empty/no-PnL days:**
   Days with all "No P/L" or "Position opened" trades currently show "$0.00" in the day summary, which looks like loss. Change to:
   - If no closing trades: show "—" instead of "$0.00"
   - Or: "All opening positions" as text
5. **Day summary spacing:**
   Make the day header have more padding (`py-4` instead of `py-2`) to feel more like a section divider, not just a label.

### Fix 2.5: Positions page redesign

**Problem:** 50+ row flat table mostly filled with `$0.00`. Currently feels broken.

**Solution:** Group and filter aggressively.

**New structure:**

```
[Page header: "Positions" + subtitle]
[Filter chips: All | Active holdings | Closed | All-time top performers]
[Section: "Active positions" (count)]
  - Only rows where holding > 0
  - Sort by holding value descending
  - Show: token, holding amount, avg buy price, realized P/L (cumulative)
[Section: "Closed positions with realized P/L" (count)]
  - Only rows where holding = 0 AND realized_pnl != 0
  - Sort by abs(realized_pnl) descending
  - Show: token, last closed date, realized P/L
[Hidden by default: "Closed positions with no P/L" (count) — collapsible]
  - Position opened and closed but PnL is 0 or unknown
  - Expandable to show
```

**Page header includes:**

- Title "Positions"
- Subtitle: "Active holdings and realized P/L by token. Unrealized P/L coming in a later update."
- Subtle alpha-badge: "alpha — limited data accuracy on token-to-token swaps"

This page should feel like a deprioritized utility, not a main feature. Smaller text size overall (`text-body-sm` for table content instead of body).

### Fix 2.6: Templates page — "+ Create custom template" card

**Problem:** "+ Create custom template" appears in two places (dashboard quick-start and templates page), and both look like equal-weight options to actual templates.

**Solution:**

On templates page:

- Remove the dashed-border card from the main grid
- Move it to a single line at the bottom: "Need something else? **Create a custom template →**" with link styling

On dashboard quick-start:

- Same: remove the card from grid, add a footer link "Or create custom →"

This makes the system templates the clear primary option.

### Fix 2.7: Trade reflection — better field placeholders

**Problem:** Form fields have generic or no placeholders. Users don't know what to write.

**Solution:** Add example placeholders for each system template field:

**DCA / Accumulator template:**

- Long-term thesis: `What's your long-term conviction? E.g. "Solana DePIN narrative, this token has shipping product and growing TVL"`
- Which DCA step is this?: `1st of planned 5`
- Average entry so far: `$0.000045`
- Next DCA trigger: `If price drops 20% from here, or in 2 weeks if sideways`
- Outcome vs initial thesis: `Fill when the position is fully closed. Did your long-term thesis play out?`

**Memecoin Snipe template:**

- Source: `KOL X tweeted about it / Found in pump.fun new launches / Friend's recommendation`
- Why this one: `Strong team doxx, locked liquidity, organic chart`
- Target multiplier: `5`
- Hard stop %: `50`
- Max hold time: `48 hours`
- What went different: `Was planning to hold for 5x but exited at 2x when chart looked weak`

**Swing Trade template:**

- Setup type: (dropdown — no placeholder needed)
- Confluence factors: `Higher timeframe support, RSI oversold, narrative tailwind, low funding`
- Target price/zone: `$0.000120 - $0.000150 resistance zone`
- Stop loss level: `Below $0.000080 support`
- Risk:Reward: `1:3`
- Followed plan?: (select)
- Lesson: `What would you do differently next time?`

**News Play template:**

- Catalyst / news item: `Solana Foundation announces partnership with X`
- Link to news/tweet: `https://...`
- Why this token reacts: `Direct exposure to the partnership; in the same ecosystem`
- Target — until when news plays out: `24 hours, until major outlets pick up the story`
- Stop if news disproven: `If denial issued or token dumps >30%`
- Did news play out as expected?: `Yes/partially/no, plus what surprised you`

These placeholders are educational. They teach users what good journaling looks like.

### Fix 2.8: Trade reflection — "Tags" section improvement

**Problem:** Tags input has helpful description but the input itself is just a plain text box.

**Solution:** Make it a proper tag input:

- Show user's existing tags as suggestion chips below the input
- Show system-suggested tags (#fomo, #revenge, #planned, #news, #dca, #snipe, etc.) prominently
- User can click a suggestion chip to add it
- Once added, tag appears as a chip with × to remove
- Free typing also works: type "fomo" + enter creates/adds that tag

This converts a confusing text field into a quick visual selector.

---

## Sprint 3 — Polish & edge cases (one weekend)

Final pass to clean up loose ends.

### Fix 3.1: Empty states everywhere

Audit each page for empty states. Required ones:

**Dashboard:**

- No trades this week: "Quiet week. Your dashboard updates when you trade."
- All trades journaled: "All caught up. Nice work." with green checkmark icon
- No recent reflections: "Your reflections will appear here as you journal."

**Journal:**

- No trades in date range: "No trades match these filters." with "Clear filters" button
- New wallet, no trades yet: "Your trades will appear here once you make your first swap."
- All loaded history exhausted: "End of available history (6 months)."

**Tags:**

- No tags yet: "Tags appear here as you label your trade reflections."

**Positions:**

- No closed positions yet: Hide section
- No active holdings: "No active token holdings."

**Templates:**

- (Already handled in spec — the "Your templates" dashed card concept stays for the templates page bottom area)

### Fix 3.2: Loading states

Currently: blank screens during data fetches. Need skeleton loaders matching the layout.

For each main page, add a skeleton state that mirrors the structure:

- Dashboard: gray boxes for stat cards, gray rows for trade list
- Journal: gray day headers + gray trade rows
- Trade reflection: gray summary card + gray form fields

Use Tailwind's `animate-pulse` on `bg-zinc-200` blocks. Keep it subtle.

### Fix 3.3: Toast notifications

Currently autosave shows "Saved" inline. Add proper toast for other actions:

Required toasts:

- "Reflection deleted" (after delete in trade detail)
- "Template saved" / "Template deleted" (after edits)
- "Tag created" / "Tag removed"
- "Sync started" / "Sync complete · X new trades"
- "Sync failed — try again" (with retry button)

Use Sonner (shadcn-compatible toast library) — `npx shadcn add sonner`.

Position: bottom-right. Duration: 3 seconds for success, 5 for errors.

### Fix 3.4: Synced indicator improvements

**Problem:** "Synced 11h ago" is information without action.

**Solution:**

```tsx
<button
  onClick={triggerSync}
  className="inline-flex items-center gap-2 text-caption text-zinc-500 hover:text-zinc-900 transition"
>
  {isStale ? (
    <span className="h-2 w-2 rounded-full bg-amber-500" />
  ) : (
    <span className="h-2 w-2 rounded-full bg-emerald-500" />
  )}
  Synced {relativeTime}
  {isStale && <span className="text-amber-700">· Sync now</span>}
</button>
```

Rules:

- Green dot when synced <2h ago
- Amber dot when synced >2h ago with "· Sync now" CTA
- Clicking triggers manual sync (rate limited to 1/hour as planned)
- During sync: spinner replaces dot, text changes to "Syncing..."
- Show toast on completion

Also: auto-sync should run when user opens dashboard if last sync >1h ago. No user action needed.

### Fix 3.5: Counter display rules

**Problem:** "142" unjournaled trades is paralyzing.

**Solution:** Establish a counter display rule used everywhere:

```ts
function displayCount(n: number): string {
  if (n === 0) return "0"
  if (n < 50) return n.toString()
  if (n < 100) return "50+"
  if (n < 500) return "100+"
  return "500+"
}
```

Apply to:

- "Trades needing reflection" counter
- Tag usage counts (`used by 142 trades` → `used by 100+ trades`)
- Any other "large number of items" display

For tooltips/hover: show exact number when user hovers the capped display.

### Fix 3.6: Header revisit

Decisions for the new header:

**Desktop:**

```
[Solana Journal]  Dashboard  Journal              [Avatar]
                                                    ↓
                                                    [User menu]
                                                    Tags
                                                    Templates
                                                    Settings
                                                    ──────
                                                    Sign out
```

**Mobile:**

- Hamburger menu top-left, brand top-center, avatar top-right
- Hamburger opens drawer with all nav items + sign out

**Avatar styling:**

- `h-8 w-8 rounded-full bg-zinc-900 text-white flex items-center justify-center text-body-sm font-medium`
- Shows first initial of email
- Click → dropdown menu (Radix DropdownMenu)

**Active state for nav:**

- Current page: `text-zinc-900 font-medium` (currently appears not differentiated)
- Inactive: `text-zinc-500 hover:text-zinc-900 transition`
- Border-bottom under active item: 2px `bg-zinc-900`, positioned to align with header bottom border

### Fix 3.7: Mobile QA

Go through each page on iPhone-width viewport (375-414px) and verify:

**Dashboard:**

- Stat cards stack vertically (1 column instead of 2-3)
- Trade rows: time/direction/token on row 1, swap detail row 2, PnL right-aligned below or beside
- Templates row: horizontal scroll

**Journal:**

- Filter chips wrap or horizontal scroll
- Day headers stay sticky
- Trade rows readable, PnL stays right-aligned

**Trade reflection:**

- Summary card: PnL might need to be smaller (`text-h1` instead of display)
- Form fields full-width
- Sticky save bar at bottom

**Tags page:**

- Tag cards 1-column

**Templates page:**

- Template cards 1-column

**Positions:**

- Convert table to stacked cards on mobile (each token as a card with label/value pairs)

### Fix 3.8: Microcopy review

Pass through every text string in the UI and tighten:

- "Reflection takes 30 seconds. Find patterns over time." → "Each takes ~30 seconds. Click a trade to start."
- "Unrealized PnL on current holdings is coming in a later update." → keep but add it inside an alpha-badge styled element, not as standalone text
- "Switching templates may discard answers not in the new one." → "Changing template will clear unsupported fields."
- "Optional — a tweet, news article, or chart." → "Tweet, news article, or chart"
- Section helpers ("Reconstruct your thinking. Be honest.") → keep as is, these are good
- "Add a tag..." placeholder → "Add tag (e.g. fomo, planned)"

### Fix 3.9: Hover states audit

Every interactive element should have a clear hover state. Audit:

- Cards (clickable ones) — `hover:border-zinc-300 transition`
- Buttons — already from shadcn, verify
- Trade rows — `hover:bg-zinc-50 cursor-pointer`
- Tag chips — `hover:bg-indigo-100`
- Nav links — `hover:text-zinc-900`
- Template cards on dashboard/templates page — `hover:border-zinc-300 hover:shadow-sm transition`
- "Reflect on this trade →" link on hover state of row — already covered

Set a base transition rule for everything: `transition-colors duration-150`.

### Fix 3.10: Focus states

Every interactive element should have a visible focus state for keyboard users:

```css
focus-visible:ring-2
focus-visible:ring-indigo-500
focus-visible:ring-offset-2
focus-visible:ring-offset-zinc-50
focus-visible:outline-none
```

Apply to all interactive elements via base component styles.

### Fix 3.11: Number formatting consistency

Standardize across the app:

**Token amounts:**

- < 1000: full precision up to 4 decimals (`5.2771`)
- 1000-999,999: comma separators (`125,432`)
- ≥ 1,000,000: abbreviated with suffix (`4.08M`, `11.93B`)

**USD values:**

- Always 2 decimals with $ prefix (`$1,946.60`, `-$333.09`)
- Sign before $ for negatives (`-$333.09`)
- Sign before $ for positives in PnL context (`+$391.86`)

**SOL values:**

- 2-4 decimals depending on magnitude (`5.27 SOL`, `0.0042 SOL`)
- Never use suffix abbreviations

**Percentages:**

- Always 1 decimal with sign (`+6.2%`, `-12.3%`)

Implement as a utility function `formatNumber(value, type)` and use everywhere.

### Fix 3.12: Direction icons

**Problem:** Current "↗" / "↙" arrows are unclear at a glance (which is buy, which is sell?).

**Solution:** Use lucide-react icons with clearer mapping:

- **Buy:** `<ArrowDownLeft className="h-3.5 w-3.5 text-emerald-600" />` (incoming token)
- **Sell:** `<ArrowUpRight className="h-3.5 w-3.5 text-rose-600" />` (outgoing token)

Place icon between time and token symbol in trade row left zone. Color hints help skim-readability.

Don't go to text badges ("BUY" / "SELL" in colored pills) — that's too loud for a serious journal. Icons are enough.

---

## What I'm explicitly NOT changing

To stay focused, here's what stays as-is even though it could be improved:

- **No charts on dashboard.** Resist the urge to add a PnL line chart. Reflection-focused product means trade-level focus, not portfolio-overview focus. Add charts later if users request.
- **No animation flourishes.** Hover transitions yes. Page transitions, micro-interactions, fancy entrances — no. They cheapen the premium feel.
- **No dark mode.** Single light theme. Dark mode is +50% surface area for limited value at this stage. Defer.
- **No customizable dashboard.** Users can't reorder sections, hide cards, etc. Single opinionated layout.
- **No keyboard shortcuts UI.** They might exist (cmd+K eventually) but no shortcut hints scattered through UI for now.
- **No onboarding tooltips.** Don't add coachmarks or first-run tutorials. The product should teach itself through good defaults and microcopy.

---

## Acceptance criteria (how to know each sprint is done)

**Sprint 1 done when:**

- [ ] All red colors are rose, all green colors are emerald
- [ ] Positions not in primary nav
- [ ] Save bar is sticky bottom on trade reflection
- [ ] Raw trade data section removed
- [ ] Template descriptions are useful, not tautological
- [ ] Date/time on summary card on single line
- [ ] Header shows "Solana Journal" (or short form)

**Sprint 2 done when:**

- [ ] All trade rows use the new layout with PnL dominating
- [ ] "Reflect" CTA only appears on hover, replaced by amber dot indicator
- [ ] Counter display rules apply everywhere (`50+`, `100+`)
- [ ] Recent reflections section has proper row separation
- [ ] Day headers in Journal show depth hierarchy (recent darker)
- [ ] Week separators visible in Journal
- [ ] Positions page grouped into Active / Closed-with-PnL / Closed-no-PnL
- [ ] Template descriptions enriched with placeholders
- [ ] Tags input has chip-based suggestion UI

**Sprint 3 done when:**

- [ ] Every page has empty state
- [ ] Every page has loading skeleton
- [ ] Toast notifications work for key actions
- [ ] Synced indicator is actionable
- [ ] Active nav item visually highlighted
- [ ] Mobile QA passed on all main pages
- [ ] Microcopy tightened throughout
- [ ] Number formatting consistent
- [ ] Direction icons replaced with Lucide variants
- [ ] Hover and focus states audited

---

## Final instructions for Claude Code

1. Save this document to `docs/visual-polish-spec.md`
2. Update the phased rollout with three new phases (Phase 9, 10, 11, continuing after the
   existing Phase 8):
   - Phase 9: Sprint 1 — Critical visual fixes (1 day)
   - Phase 10: Sprint 2 — UX refinement (1 weekend)
   - Phase 11: Sprint 3 — Polish & edge cases (1 weekend)
   - For each phase, list specific files to modify, dependencies between fixes, and acceptance criteria.
3. Update `docs/decisions.md` with rationale for: dropping "Positions" from primary nav, renaming display to "Solana Journal", removing the explicit Save button on reflection.
4. Start Sprint 1 implementation immediately after creating these docs. Do all of Sprint 1 in one pass, then pause.
5. Before Sprint 2 and Sprint 3, stop and let me review the Sprint 1 result.
6. Read the frontend-design skill before writing any UI code.

When in doubt during implementation, default to restraint — quieter colors, less text, smaller numbers in counter displays, hidden CTAs revealed on hover. The product is positioned as a quality journal for serious traders. Quiet, confident UI matches that positioning.
