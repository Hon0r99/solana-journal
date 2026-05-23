import Link from "next/link";

const plans = [
  {
    name: "Monthly",
    price: "$10",
    cadence: "/month",
    blurb: "Full access, billed monthly. Cancel anytime.",
  },
  {
    name: "Yearly",
    price: "$99",
    cadence: "/year",
    blurb: "Two months free vs monthly. Cancel anytime.",
  },
];

export default function PricingPage() {
  return (
    <div className="mx-auto w-full max-w-5xl px-6 py-24">
      <h1 className="text-3xl font-semibold tracking-tight">Pricing</h1>
      <p className="mt-3 text-muted-foreground">
        Every plan starts with a 7-day free trial.
      </p>
      <div className="mt-10 grid gap-6 sm:grid-cols-2">
        {plans.map((plan) => (
          <div
            key={plan.name}
            className="rounded-lg border border-border bg-card p-6 text-card-foreground"
          >
            <h2 className="text-sm font-medium text-muted-foreground">{plan.name}</h2>
            <div className="mt-2 flex items-baseline gap-1">
              <span className="text-3xl font-semibold">{plan.price}</span>
              <span className="text-sm text-muted-foreground">{plan.cadence}</span>
            </div>
            <p className="mt-3 text-sm text-muted-foreground">{plan.blurb}</p>
            <Link
              href="/start"
              className="mt-6 inline-block rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
            >
              Start free trial
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}
