import Link from "next/link";
import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { getSyncJob } from "@/lib/db/queries";
import { hasActiveAccess } from "@/lib/subscription";
import { AppNav } from "@/components/shared/app-nav";
import { MobileNav } from "@/components/shared/mobile-nav";
import { UserMenu } from "@/components/shared/user-menu";
import { BackfillRunner } from "@/components/shared/backfill-runner";
import { Paywall } from "./paywall";

// Authenticated, per-user pages — never statically prerendered.
export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/start");
  // New users finish the 3-screen onboarding before reaching the app (the /onboarding
  // route lives outside this group, so this redirect can't loop).
  if (!user.onboarding_completed_at) redirect("/onboarding");
  const gated = !hasActiveAccess(user);
  // Run the chunked initial backfill client-side until the wallet's first sync completes.
  const syncJob = await getSyncJob(user.wallet_address);
  const needsBackfill = !gated && (!syncJob || syncJob.status !== "completed");

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-20 border-b border-border bg-background/95 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-6 py-3">
          <div className="flex items-center gap-8">
            <Link href="/dashboard" className="text-body-sm font-semibold tracking-tight">
              Solana Journal
            </Link>
            <AppNav />
          </div>
          <UserMenu email={user.email} />
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-8 pb-24 sm:pb-8">
        {gated ? <Paywall user={user} /> : children}
      </main>
      <MobileNav />
      <BackfillRunner active={needsBackfill} />
    </div>
  );
}
