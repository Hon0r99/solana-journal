"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

// Considered stale after 2h — past that the indicator offers a manual "Sync now". The daily
// cron is still the primary refresh; this is a bounded, rate-limited (1/hr) manual trigger.
// Reverses CLAUDE.md's "no manual refresh button" line — see docs/decisions.md (2026-05-23).
const STALE_MS = 2 * 60 * 60 * 1000;

function relative(iso: string): string {
  const min = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60_000));
  if (min < 1) return "just now";
  if (min < 60) return `${min} min ago`;
  const hr = Math.round(min / 60);
  if (hr < 24) return `${hr}h ago`;
  return `${Math.round(hr / 24)}d ago`;
}

export function SyncIndicator({
  status,
  lastSyncedAt,
}: {
  status: string;
  lastSyncedAt: string | null;
}) {
  const router = useRouter();
  const [syncing, setSyncing] = useState(false);

  const busy = syncing || status === "syncing" || status === "pending";
  const stale = lastSyncedAt ? Date.now() - new Date(lastSyncedAt).getTime() > STALE_MS : true;

  async function runSync() {
    if (busy) return;
    setSyncing(true);
    const id = toast.loading("Syncing…");
    try {
      const res = await fetch("/api/sync", { method: "POST" });
      const data = (await res.json().catch(() => ({}))) as { inserted?: number; error?: string };
      if (res.ok) {
        const n = data.inserted ?? 0;
        toast.success(
          n > 0 ? `Sync complete · ${n} new ${n === 1 ? "trade" : "trades"}` : "Synced · up to date",
          { id },
        );
        router.refresh();
      } else {
        toast.error(data.error ?? "Sync failed — try again", { id });
      }
    } catch {
      toast.error("Sync failed — try again", { id });
    } finally {
      setSyncing(false);
    }
  }

  if (busy) {
    return (
      <span className="inline-flex items-center gap-1.5 text-caption text-muted-foreground">
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
        Syncing…
      </span>
    );
  }

  return (
    <button
      type="button"
      onClick={() => void runSync()}
      className="inline-flex items-center gap-1.5 rounded-md text-caption text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/50"
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", stale ? "bg-warning" : "bg-positive")} />
      {lastSyncedAt ? `Synced ${relative(lastSyncedAt)}` : "Not synced yet"}
      {stale ? <span className="text-warning">· Sync now</span> : null}
    </button>
  );
}
