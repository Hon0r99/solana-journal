import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { UserRow } from "@/lib/db/schema";

function buildLink(base: string | undefined, user: UserRow): string | null {
  if (!base) return null;
  const url = new URL(base);
  url.searchParams.set("client_reference_id", user.id);
  url.searchParams.set("prefilled_email", user.email);
  return url.toString();
}

const plans = [
  { key: "monthly" as const, name: "Monthly", price: "$5", cadence: "/month" },
  { key: "lifetime" as const, name: "Lifetime", price: "$29", cadence: "one-time" },
];

export function Paywall({ user }: { user: UserRow }) {
  const { env } = getCloudflareContext();
  const links = {
    monthly: buildLink(env.STRIPE_PAYMENT_LINK_MONTHLY, user),
    lifetime: buildLink(env.STRIPE_PAYMENT_LINK_LIFETIME, user),
  };

  return (
    <div className="mx-auto max-w-2xl py-12 text-center">
      <h1 className="text-2xl font-semibold tracking-tight">Your trial has ended</h1>
      <p className="mt-3 text-sm text-muted-foreground">
        Subscribe to keep tracking your Solana PnL. Cancel anytime.
      </p>

      <div className="mt-10 grid gap-6 text-left sm:grid-cols-2">
        {plans.map((plan) => {
          const href = links[plan.key];
          return (
            <div
              key={plan.key}
              className="rounded-lg border border-border bg-card p-6 text-card-foreground"
            >
              <h2 className="text-sm font-medium text-muted-foreground">{plan.name}</h2>
              <div className="mt-2 flex items-baseline gap-1">
                <span className="text-3xl font-semibold">{plan.price}</span>
                <span className="text-sm text-muted-foreground">{plan.cadence}</span>
              </div>
              {href ? (
                <a
                  href={href}
                  className="mt-6 inline-block rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
                >
                  Subscribe
                </a>
              ) : (
                <p className="mt-6 text-xs text-muted-foreground">
                  Checkout link not configured yet.
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
