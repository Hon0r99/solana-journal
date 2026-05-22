import Link from "next/link";

export default function LandingPage() {
  return (
    <div className="mx-auto w-full max-w-5xl px-6">
      <section className="py-24">
        <h1 className="max-w-2xl text-4xl font-semibold tracking-tight sm:text-5xl">
          See your real Solana PnL. Stop guessing.
        </h1>
        <p className="mt-6 max-w-xl text-lg text-muted-foreground">
          Track realized PnL, win rate, and full trade history by connecting your
          wallet address. We parse your on-chain swaps and do the FIFO accounting for
          you — no spreadsheets, no expensive tools.
        </p>
        <div className="mt-10 flex items-center gap-4">
          <Link
            href="/start"
            className="rounded-md bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground hover:opacity-90"
          >
            Track my wallet
          </Link>
          <Link
            href="/pricing"
            className="text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            View pricing →
          </Link>
        </div>
        <p className="mt-4 text-sm text-muted-foreground">
          7-day free trial. $5/month or $29 lifetime.
        </p>
      </section>
    </div>
  );
}
