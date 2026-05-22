import Link from "next/link";
import type { ReactNode } from "react";

// TODO: enforce auth here — redirect to /start when there's no valid session
// (see lib/auth/session.ts getCurrentUser).
export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-border">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-4">
          <Link href="/dashboard" className="font-semibold tracking-tight">
            Solana Trading Journal
          </Link>
          <nav className="flex items-center gap-6 text-sm text-muted-foreground">
            <Link href="/dashboard" className="hover:text-foreground">
              Dashboard
            </Link>
            <Link href="/trades" className="hover:text-foreground">
              Trades
            </Link>
            <Link href="/positions" className="hover:text-foreground">
              Positions
            </Link>
            <Link href="/settings" className="hover:text-foreground">
              Settings
            </Link>
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-8">{children}</main>
    </div>
  );
}
