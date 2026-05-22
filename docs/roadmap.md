# Roadmap

## MVP scope (v1.0)

### Must have
- Landing page with clear value proposition and pricing.
- Email + wallet onboarding.
- Magic link auth.
- Initial sync of up to 1000 most recent transactions.
- Dashboard with: total realized PnL (USD), win rate, total trades count, best trade,
  worst trade, PnL-over-time chart (last 90 days).
- Trades list with filters (token symbol, date range, profit/loss).
- Trade detail view with editable note.
- Manual refresh button (rate-limited to 1/hour).
- Stripe payment flow (monthly + lifetime).
- 7-day trial.
- Settings page (email, wallet, cancel subscription).
- Basic error handling and empty states.
- Mobile-responsive (works, but optimized for desktop).

### Explicitly NOT in MVP (deferred)
- Multi-wallet support.
- Multi-chain support (only Solana).
- Exchange (CEX) integration.
- Tax reports / CSV export.
- AI-powered trade insights.
- Real-time price alerts.
- Social features (sharing, leaderboards).
- Notifications (email digest, push).
- Mobile app.
- Token-to-token swap PnL (only SOL/stablecoin-paired in MVP).
- Unrealized PnL on positions page (add in v1.1).
- Cost basis adjustments / manual trade entry.
- Wallet connect via Phantom (just address input in MVP).

## Post-MVP roadmap (rough order)

### v1.1 — within first month after launch
- Token-to-token swap support in PnL.
- Unrealized PnL on positions page.
- CSV export of trades.
- Sync of older transactions (beyond 1000) on demand.

### v1.2
- Multi-wallet support (combine multiple wallets under one account).
- Phantom wallet connect (in addition to address input).
- Weekly digest email.

### v2.0 — only if MVP gains traction
- Multi-chain (Ethereum, Base).
- Tax reports.
- AI insights ("you tend to sell winners too early").

## Success metrics

- **MVP launch goal:** 5 paying users in first 2 weeks (proof someone will pay).
- **3-month goal:** 50 paying users ($250 MRR).
- **6-month goal:** 100–150 paying users ($500–750 MRR).
- **12-month stretch goal:** 300+ paying users ($1500+ MRR) → consider full-time
  investment.

**Reassessment trigger:** if at 3 months we're under 20 paying users, reassess pricing,
positioning, and target audience.
