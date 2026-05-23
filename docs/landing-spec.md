# Landing page spec — Solana Journal

> Saved from the product brief (2026-05-23). The build is tracked as **Phase 12** in
> `docs/migration-plan.md`. Before writing UI code, read the frontend-design skill and
> `docs/design-system.md`. Build section by section, screenshot each, pause for review.

## Context

Current landing is just a hero section. We need a full marketing page that explains the
product, builds trust, addresses skepticism, and converts visitors into trial users.

**Target visitor:** a Solana trader who is either (a) frustrated they can't see real PnL or
(b) curious about systematic journaling. They have 30–60 seconds of attention.

**Goal:** by the time they reach the bottom of the page, they understand what this is, why
it's different, and want to try it.

## Page structure (top to bottom)

### Section 1: Hero (current, refined)

Layout: Two-column on desktop, stack on mobile.

**Left column (60% width):**

- Eyebrow: "The reflection-first trading journal for Solana" (current, keep)
- H1: "Every trade, a note. Every note, a lesson." (current, keep)
- Subhead (replace current copy with):
  "Connect your wallet. We auto-import your swaps from Jupiter, Raydium, pump.fun and more.
  You add context — your thesis, your lessons, your tags. Find the patterns that cost you
  money. Get better, not just informed."
- CTAs:
  - Primary: `Start journaling` (current black button)
  - Secondary: `View pricing →` (current text link)
- Trust line under CTAs: `7-day free trial · No credit card · $10/month or $99/year`

**Right column (40% width):**

Product screenshot — the most important image on the page. Use the trade reflection page
screenshot — it shows the journal experience visually in one image. Subtle drop shadow,
slight tilt or browser frame. If trade reflection isn't visually striking enough, use the
dashboard screenshot with the "Trades needing reflection" section visible.

Background: subtle visual treatment behind hero — `bg-gradient-to-b from-zinc-50 to-white`
or a very subtle dotted pattern. Not loud, just enough to give the hero presence.

### Section 2: The problem (positioning)

Differentiates from Axiom, Photon, Step Finance, etc.

- Heading: "You have a tracker. You don't have a journal."
- Subhead: "Solana traders are drowning in data. Every tool shows your PnL. None of them ask
  why."

Three-column layout showing the difference:

```
[Trading terminals]          [Portfolio dashboards]       [Solana Journal]
Axiom, Photon, GMGN          Step Finance, Zerion         A reflection-first journal

Built for speed.             Built for snapshots.         Built for getting better.
You execute trades.          You see what you own.        You learn from every trade.

Shows you PnL.               Shows you balances.          Shows you patterns.

                                                          Notes, theses, lessons,
                                                          tags. Per trade. Forever.
```

Each column has a tiny lucide-react icon at top, title in `text-h3`, two short paragraphs in
`text-body-sm`. The Solana Journal column has a subtle indigo border/accent treatment. No
CTA in this section — let the message land.

### Section 3: How it works (3 steps)

- Heading: "Three steps from chaos to clarity"

Three-step horizontal layout (stack on mobile):

1. **Connect your wallet** — badge "1", screenshot of the wallet input screen.
   "Paste your Solana address. We pull your last 30 days of swaps from Jupiter, Raydium,
   Orca, pump.fun. No signatures, no permissions, read-only."
2. **Pick a template** — badge "2", screenshot of template selector / templates page.
   "DCA, snipe, news play, swing — pre-built reflection templates match your style. Or build
   your own."
3. **Reflect in 30 seconds** — badge "3", screenshot of trade reflection page (compact).
   "What was your thesis? What did you learn? Tag the pattern. Find your edge."

This section needs to be visual. Use real screenshots from the product.

### Section 4: Features (deep, with visuals)

Each feature gets its own row alternating left/right image alignment.

- Heading: "Built for traders who want to compound, not just gamble."

**Row 1 — Auto-import everything Solana** (left: dashboard with trades populating)
- H3: "Your real Solana PnL, finally"
- Body: "FIFO accounting across Jupiter, Raydium, Orca, pump.fun. Token-to-token, SOL pairs,
  stablecoins. The PnL number you actually want to see — not the one your trading terminal
  pretends to show."

**Row 2 — Templates that match how you trade** (right: template selector / 4 templates)
- H3: "Four templates. Or build your own."
- Body: "Memecoin sniper, DCA accumulator, news play, swing trade. Each template asks the
  questions that matter for that style. Customize fields, add your own. The structure makes
  journaling fast — 30 seconds, not 5 minutes."

**Row 3 — Tags that surface patterns** (left: #fomo / #revenge tag detail with PnL comparison)
- H3: "Find the trades that cost you money"
- Body: "Tag #fomo. Tag #revenge. Tag #planned. See your win rate by tag. Find the patterns
  text alone can't reveal — and trade fewer of them."

**Row 4 — Built around your wallet, not your terminal** (right: timeline / dashboard)
- H3: "Trade through any platform. Journal in one place."
- Body: "Axiom shows Axiom trades. Photon shows Photon trades. Your wallet shows everything.
  We sync from your wallet — so you see the whole picture, no matter where you click swap."

**Row 5 (optional)** — Recent reflections / journal timeline / week summaries — whatever
screenshot is most compelling visually.

### Section 5: Who this is for (and who it isn't)

- Heading: "Honest about who this helps."

Two-column layout.

**This is for you if...** (emerald checkmarks)
- You trade Solana actively — at least a few swaps per week
- You've made the same mistake twice and want to stop
- You believe edge comes from process, not luck
- You currently track trades in Notion, a spreadsheet, or your head
- You're tired of trading terminals that show PnL but not patterns

**This isn't for you if...** (zinc dashes)
- You only hold long-term — no swaps means no journal
- You want a portfolio tracker for balances and prices
- You trade across many chains — we're Solana-only for now
- You want automated AI to tell you what to trade
- You hate writing things down

Disqualifying the wrong audience builds credibility with the right one.

### Section 6: Pricing (open, no surprises)

- Heading: "Simple pricing. Cancel anytime."

Two pricing cards side by side, equal weight.

**Monthly** — "$10" big number, "per month" label. Bullets:
- Unlimited journal entries
- All 4 system templates
- Custom templates
- Tags and pattern analysis
- Auto-sync from your wallet
- 6 months of history
- JSON export
- CTA: `Start 7-day free trial`

**Annual** (recommended badge) — "$99" big number, "per year" label, tag "Save $21 vs
monthly". Same bullets. CTA: `Start 7-day free trial`.

Below cards: "No credit card required for trial. Cancel from settings in one click."

### Section 7: FAQ (accordion, collapsed by default)

- Heading: "Questions"

- **Do I need to connect my wallet with my private key?** No. We only need your public wallet
  address. We use it to fetch your transaction history via Helius. We can't sign
  transactions, move funds, or access your wallet in any way.
- **How is this different from Axiom or Photon?** Axiom and Photon are trading terminals —
  they show you PnL on trades you execute through them. We show you PnL across all your wallet
  activity, no matter where you swapped. We're also a journal, not just a tracker — you
  reflect on each trade and find your patterns.
- **How is this different from Step Finance or Zerion?** Step Finance shut down in February
  2026. Generic portfolio dashboards focus on balances and snapshots. Solana Journal focuses
  on per-trade reflection — every trade becomes a note with your thesis and lesson. Different
  mental model.
- **How accurate is the PnL calculation?** We use FIFO (first in, first out) accounting on
  SOL-paired and stablecoin-paired swaps. Token-to-token swaps are supported with USD
  valuation at the time of trade. This matches how most tax authorities calculate crypto PnL.
  Unrealized PnL on open positions is coming soon.
- **What DEXes are supported?** Jupiter (and anything routed through it), Raydium, Orca,
  pump.fun. If you use Phantom + Jupiter, you're fully covered.
- **Can I import older history?** We sync the last 30 days by default. You can load up to 6
  months from settings. Journaling is forward-looking — older trades are useful for context,
  not for active reflection.
- **Will this support Ethereum, Base, or other chains?** Not yet. We're focused on making
  this the best journal for Solana traders first. Multi-chain may come later if it doesn't
  dilute the product.
- **What happens if I cancel?** Your account stays active until the end of your billing
  period. You can export all your reflections as JSON anytime. We never lock your data behind
  a subscription.
- **Is my data private?** Your wallet address is public on-chain. Your journal notes are yours
  alone — stored encrypted in our database and never shared. You can export and delete
  everything from settings.
- **Is there a free version?** 7-day free trial — no credit card. After that, $10/month or
  $99/year. We don't have a permanent free tier because reflection works only with consistent
  practice, and free users typically don't form that habit.

### Section 8: Final CTA

- Heading: "Stop guessing. Start journaling."
- Subhead: "Your real Solana PnL and the patterns behind it — in one place. Free for 7 days."
- One primary button: `Start free trial`
- Tiny text below: "$10/month or $99/year after trial. Cancel anytime."

### Section 9: Footer

3 columns on desktop, stack on mobile.

- **Brand:** "Solana Journal" wordmark + tagline "Reflection-first trading journal for
  Solana."
- **Product:** Pricing (anchor), Login (link to /start).
- **Connect:** Twitter/X (placeholder `href="#"`, non-clickable visually, no "coming soon"),
  Terms of Service (placeholder), Privacy Policy (placeholder).
- Bottom row: `© 2026 Solana Journal` in `text-caption text-zinc-400`.

## Visual design rules (specific to landing)

- **Width:** Hero and most sections `max-w-5xl mx-auto`. Full-width-feeling sections
  ("How it works") can use `max-w-6xl`.
- **Vertical rhythm:** each section `py-16 md:py-24`. Generous whitespace = premium.
- **Typography:**
  - Section eyebrows: `text-caption text-zinc-500 uppercase tracking-wide`
  - Section h2s: `text-h1` (32px), bold, `max-w-3xl`
  - Section subheads: `text-body text-zinc-600 max-w-2xl`
  - Feature body: `text-body-sm text-zinc-700`
- **Screenshots:** `rounded-xl border border-zinc-200 shadow-md`; some can have a minimal
  browser-frame mockup (top bar + three dots). Lazy load below-the-fold images.
- **Color usage:** page background `bg-white` (cleaner than the app's zinc-50). Section
  backgrounds alternate white / `bg-zinc-50`. Accent indigo used sparingly (Solana Journal
  comparison column, primary CTAs, pricing recommended badge).
- **CTAs throughout:** after hero, after "How it works", after Features, in pricing cards, in
  final CTA.
- **Mobile:** hero stacks (text then screenshot); three-column layouts → 1 column; feature
  rows stack image-first; pricing cards stack; FAQ accordion already mobile-friendly.
- **Performance:** Next.js `<Image>` for all screenshots with proper sizes; preload hero
  screenshot; lazy load the rest; no analytics/tracking before render.

## Conversion psychology — why each section exists

- Hero: captures attention, sets positioning, primary CTA for hot leads.
- Problem: differentiates from competitors, answers "is this just another tracker?".
- How it works: removes friction by showing it's only 3 steps.
- Features: sells specific value with visual proof.
- Who is this for: builds trust by disqualifying — paradoxically increases conversion.
- Pricing: removes the "how much" question, no hidden surprises.
- FAQ: answers objections before they become abandonment.
- Final CTA: captures scrollers who read everything.

Every section either builds confidence or removes friction. Sections without one of those
purposes get cut.

## What NOT to include

- ❌ No founder note · ❌ No founder photo/avatar · ❌ No "Trusted by" logos · ❌ No fake
  testimonials · ❌ No "Join 1000+ traders" · ❌ No video walkthrough · ❌ No named-competitor
  comparison table · ❌ No newsletter signup · ❌ No blog teaser · ❌ No animations beyond basic
  fade-in on scroll · ❌ No light/dark toggle · ❌ No localization toggle · ❌ No live chat · ❌
  No contact email · ❌ No real Twitter link until the account exists.

## Pre-launch checklist for landing

- All screenshots are real product screenshots, not mockups
- All numbers/promises are truthful (no exaggerations)
- Pricing matches Stripe Payment Link configuration
- Terms of Service and Privacy Policy placeholders linked or set up
- OG image set for social sharing
- Favicon and manifest set
- Mobile passes Lighthouse > 90 performance
- All anchor links work (FAQ scroll-to, footer nav)
- Trial signup flow works end-to-end from this page
- Test on iPhone Safari, Android Chrome, Desktop Chrome/Firefox/Safari

## Build instructions

1. Save this document as `docs/landing-spec.md`. ✅
2. Add Phase 12 to `docs/migration-plan.md`. ✅
3. Read the frontend-design skill before generating UI code.
4. Build in order: Hero → Problem → How it works → Features (one row at a time) → Who is this
   for → Pricing → FAQ → Final CTA → Footer.
5. After each section, screenshot it and pause for review before the next.
6. Use real product screenshots for all imagery — from the running app.
7. Responsive (mobile-first) for every section.
8. Run Lighthouse on mobile before declaring complete — target 90+ performance.

When in doubt: simpler is better. The landing should feel like a thoughtful product, not a
marketing brochure.
