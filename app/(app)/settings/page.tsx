import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { WalletForm } from "./wallet-form";
import { BillingButton } from "./billing-button";
import { TradingStyleForm } from "./trading-style-form";

function date(value: string | null): string {
  return value ? new Date(value).toLocaleDateString("en-US", { dateStyle: "medium" }) : "—";
}

export default async function SettingsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/start");

  return (
    <div className="max-w-2xl space-y-8">
      <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>

      <section className="space-y-4 rounded-lg border border-border bg-card p-6 text-card-foreground">
        <h2 className="text-sm font-medium">Account</h2>
        <div className="space-y-1">
          <p className="text-sm text-muted-foreground">Email</p>
          <p className="text-sm">{user.email}</p>
        </div>
        <WalletForm initialWallet={user.wallet_address} />
      </section>

      <section className="space-y-4 rounded-lg border border-border bg-card p-6 text-card-foreground">
        <div className="space-y-1">
          <h2 className="text-sm font-medium">Trading style</h2>
          <p className="text-sm text-muted-foreground">
            Sets the default template when you journal a trade.
          </p>
        </div>
        <TradingStyleForm initial={user.trading_style} />
      </section>

      <section className="space-y-4 rounded-lg border border-border bg-card p-6 text-card-foreground">
        <h2 className="text-sm font-medium">Subscription</h2>
        <SubscriptionDetail user={user} />
      </section>

      <section className="space-y-3 rounded-lg border border-border bg-card p-6 text-card-foreground">
        <div className="space-y-1">
          <h2 className="text-sm font-medium">Data</h2>
          <p className="text-sm text-muted-foreground">
            Export all your reflections as JSON.
          </p>
        </div>
        <a
          href="/api/export/notes"
          className="inline-block text-sm text-muted-foreground hover:text-foreground"
        >
          Download notes (JSON) ↓
        </a>
      </section>
    </div>
  );
}

function SubscriptionDetail({
  user,
}: {
  user: Awaited<ReturnType<typeof getCurrentUser>>;
}) {
  if (!user) return null;

  if (user.subscription_status === "active") {
    if (user.subscription_type === "lifetime") {
      return <p className="text-sm">Lifetime access — thanks for your support.</p>;
    }
    return (
      <div className="space-y-3">
        <p className="text-sm">Active subscription · renews {date(user.subscription_ends_at)}</p>
        <BillingButton />
      </div>
    );
  }

  if (user.subscription_status === "trial") {
    return (
      <p className="text-sm">
        Free trial · ends {date(user.trial_ends_at)}. Subscribe from the dashboard when it
        expires.
      </p>
    );
  }

  return <p className="text-sm">Your subscription has ended.</p>;
}
