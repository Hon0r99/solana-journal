import { cn } from "@/lib/utils";

// Pulsing placeholder block. Compose these to match a page's layout in its loading.tsx
// (design-system invariant #10: no blank screens during fetches).
export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-md bg-muted", className)} />;
}
