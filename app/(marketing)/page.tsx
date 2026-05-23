import Link from "next/link";

export default function LandingPage() {
  return (
    <div className="mx-auto w-full max-w-5xl px-6">
      <section className="py-24">
        <p className="text-sm font-medium text-muted-foreground">
          The reflection-first trading journal for Solana
        </p>
        <h1 className="mt-3 max-w-2xl text-4xl font-semibold tracking-tight sm:text-5xl">
          Every trade, a note. Every note, a lesson.
        </h1>
        <p className="mt-6 max-w-xl text-lg text-muted-foreground">
          Connect your wallet and we import your on-chain swaps automatically. Then turn
          each trade into a structured reflection — a thesis before, a lesson after — with
          templates for your style and tags that surface your patterns. Get better, not
          just informed.
        </p>
        <div className="mt-10 flex items-center gap-4">
          <Link
            href="/start"
            className="rounded-md bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground hover:opacity-90"
          >
            Start journaling
          </Link>
          <Link
            href="/pricing"
            className="text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            View pricing →
          </Link>
        </div>
        <p className="mt-4 text-sm text-muted-foreground">
          7-day free trial. $10/month or $99/year.
        </p>
      </section>
    </div>
  );
}
