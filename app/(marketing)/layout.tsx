import Link from "next/link";
import type { ReactNode } from "react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function MarketingLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <header className="sticky top-0 z-30 border-b border-zinc-200/70 bg-white/85 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-6 py-3.5">
          <Link href="/" className="font-semibold tracking-tight text-zinc-900">
            Solana Journal
          </Link>
          <nav className="flex items-center gap-x-2 sm:gap-x-5">
            <Link
              href="#pricing"
              className="hidden text-body-sm font-medium text-zinc-600 transition-colors hover:text-zinc-900 sm:block"
            >
              Pricing
            </Link>
            <Link
              href="/start"
              className="text-body-sm font-medium text-zinc-600 transition-colors hover:text-zinc-900"
            >
              Log in
            </Link>
            <Link href="/start" className={cn(buttonVariants({ size: "sm" }))}>
              Start journaling
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-zinc-200 bg-white">
        <div className="mx-auto w-full max-w-6xl px-6 py-12">
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-3">
            <div>
              <p className="font-semibold tracking-tight text-zinc-900">Solana Journal</p>
              <p className="mt-2 max-w-xs text-body-sm text-zinc-500">
                Reflection-first trading journal for Solana.
              </p>
            </div>
            <div>
              <p className="text-micro font-medium uppercase tracking-wide text-zinc-400">
                Product
              </p>
              <ul className="mt-3 space-y-2 text-body-sm">
                <li>
                  <Link href="#pricing" className="text-zinc-600 hover:text-zinc-900">
                    Pricing
                  </Link>
                </li>
                <li>
                  <Link href="/start" className="text-zinc-600 hover:text-zinc-900">
                    Login
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <p className="text-micro font-medium uppercase tracking-wide text-zinc-400">
                Connect
              </p>
              <ul className="mt-3 space-y-2 text-body-sm">
                <li>
                  {/* Account not live yet — present, but intentionally non-clickable. */}
                  <span className="pointer-events-none text-zinc-400">Twitter</span>
                </li>
                <li>
                  <Link href="#" className="text-zinc-600 hover:text-zinc-900">
                    Terms of Service
                  </Link>
                </li>
                <li>
                  <Link href="#" className="text-zinc-600 hover:text-zinc-900">
                    Privacy Policy
                  </Link>
                </li>
              </ul>
            </div>
          </div>
          <p className="mt-10 text-caption text-zinc-400">© 2026 Solana Journal</p>
        </div>
      </footer>
    </div>
  );
}
