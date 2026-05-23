import Link from "next/link";
import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { hasActiveAccess } from "@/lib/subscription";
import { LogoutButton } from "@/components/shared/logout-button";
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

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-border">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-6 py-4">
          <Link href="/dashboard" className="font-semibold tracking-tight">
            Solana Trading Journal
          </Link>
          <nav className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
            <Link href="/dashboard" className="hover:text-foreground">
              Dashboard
            </Link>
            <Link href="/journal" className="hover:text-foreground">
              Journal
            </Link>
            <Link href="/tags" className="hover:text-foreground">
              Tags
            </Link>
            <Link href="/templates" className="hover:text-foreground">
              Templates
            </Link>
            <Link href="/positions" className="hover:text-foreground">
              Positions
            </Link>
            <Link href="/settings" className="hover:text-foreground">
              Settings
            </Link>
            <LogoutButton />
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-8">
        {gated ? <Paywall user={user} /> : children}
      </main>
    </div>
  );
}
