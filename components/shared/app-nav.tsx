"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const links = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/journal", label: "Journal" },
];

// Desktop header nav with an active-state highlight (Fix 3.6). Mobile uses the bottom tab bar.
export function AppNav() {
  const pathname = usePathname();
  return (
    <nav className="hidden items-center gap-6 text-body-sm sm:flex">
      {links.map((l) => {
        const active = pathname === l.href || pathname.startsWith(`${l.href}/`);
        return (
          <Link
            key={l.href}
            href={l.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "relative rounded-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40",
              active ? "font-medium text-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {l.label}
            {active ? (
              <span className="absolute inset-x-0 -bottom-1 h-0.5 rounded-full bg-foreground" />
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}
