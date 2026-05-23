import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
    <div className="mx-auto max-w-2xl space-y-8">
      <h1 className="text-h1">Settings</h1>

      <Card>
        <CardHeader>
          <CardTitle>Account</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-1">
            <p className="text-caption text-muted-foreground">Email</p>
            <p className="text-body">{user.email}</p>
          </div>
          <WalletForm initialWallet={user.wallet_address} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Trading style</CardTitle>
          <p className="text-caption text-muted-foreground">
            Sets the default template when you journal a trade.
          </p>
        </CardHeader>
        <CardContent>
          <TradingStyleForm initial={user.trading_style} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Subscription</CardTitle>
        </CardHeader>
        <CardContent>
          <SubscriptionDetail user={user} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Data</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <div>
            <Link
              href="/positions"
              className="text-body-sm text-foreground underline-offset-4 hover:underline"
            >
              View positions →
            </Link>
            <p className="mt-1 text-caption text-muted-foreground">
              Token holdings and realized P/L — a portfolio view, kept separate from your journal.
            </p>
          </div>
          <div>
            <a
              href="/api/export/notes"
              className="text-body-sm text-foreground underline-offset-4 hover:underline"
            >
              Download notes (JSON) ↓
            </a>
            <p className="mt-1 text-caption text-muted-foreground">
              All your reflections as JSON — they&apos;re yours to keep.
            </p>
          </div>
        </CardContent>
      </Card>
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
      return <p className="text-body">Lifetime access — thanks for your support.</p>;
    }
    return (
      <div className="space-y-3">
        <p className="text-body">
          Active subscription · renews {date(user.subscription_ends_at)}
        </p>
        <BillingButton />
      </div>
    );
  }

  if (user.subscription_status === "beta") {
    return (
      <p className="text-body">
        Beta access · all features unlocked while we&apos;re in beta. No billing yet.
      </p>
    );
  }

  if (user.subscription_status === "trial") {
    return (
      <p className="text-body">
        Free trial · ends {date(user.trial_ends_at)}. Subscribe from the dashboard when it
        expires.
      </p>
    );
  }

  return <p className="text-body">Your subscription has ended.</p>;
}
