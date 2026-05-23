import { getCloudflareContext } from "@opennextjs/cloudflare";
import { Card } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { UserRow } from "@/lib/db/schema";

function buildLink(base: string | undefined, user: UserRow): string | null {
  if (!base) return null;
  const url = new URL(base);
  url.searchParams.set("client_reference_id", user.id);
  url.searchParams.set("prefilled_email", user.email);
  return url.toString();
}

const plans = [
  { key: "monthly" as const, name: "Monthly", price: "$10", cadence: "/month" },
  { key: "yearly" as const, name: "Yearly", price: "$99", cadence: "/year" },
];

export function Paywall({ user }: { user: UserRow }) {
  const { env } = getCloudflareContext();
  const links = {
    monthly: buildLink(env.STRIPE_PAYMENT_LINK_MONTHLY, user),
    yearly: buildLink(env.STRIPE_PAYMENT_LINK_YEARLY, user),
  };

  return (
    <div className="mx-auto max-w-2xl py-12 text-center">
      <h1 className="text-h1">Your trial has ended</h1>
      <p className="mt-3 text-body text-muted-foreground">
        Subscribe to keep your trading journal. Cancel anytime.
      </p>

      <div className="mt-10 grid gap-6 text-left sm:grid-cols-2">
        {plans.map((plan) => {
          const href = links[plan.key];
          return (
            <Card key={plan.key} className="p-6">
              <h2 className="text-caption text-muted-foreground">{plan.name}</h2>
              <div className="mt-2 flex items-baseline gap-1">
                <span className="text-h1 tabular-nums">{plan.price}</span>
                <span className="text-body-sm text-muted-foreground">{plan.cadence}</span>
              </div>
              {href ? (
                <a href={href} className={cn(buttonVariants({ size: "default" }), "mt-6 w-full")}>
                  Subscribe
                </a>
              ) : (
                <p className="mt-6 text-caption text-muted-foreground">
                  Checkout link not configured yet.
                </p>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}
