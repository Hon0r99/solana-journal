"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

// Drives the chunked initial backfill from the browser: repeatedly POST /api/sync/step (one
// Helius page per call) until done, then trigger a one-off positions recompute and refresh the
// page. Keeps every request within the free-plan 10ms-CPU / 50-subrequest limits. Mounted in
// the (app) layout; renders a small progress toast while a backfill is in progress.
const MAX_STEPS = 400; // safety cap (~6 months of a very active wallet)

export function BackfillRunner({ active }: { active: boolean }) {
  const router = useRouter();
  const started = useRef(false);
  const [imported, setImported] = useState(0);
  const [state, setState] = useState<"running" | "done" | "error">("running");

  useEffect(() => {
    if (!active || started.current) return;
    started.current = true;
    let cancelled = false;

    void (async () => {
      let total = 0;
      for (let i = 0; i < MAX_STEPS && !cancelled; i++) {
        let res: Response;
        try {
          res = await fetch("/api/sync/step", { method: "POST" });
        } catch {
          setState("error");
          return;
        }
        if (!res.ok) {
          setState("error");
          return;
        }
        const data = (await res.json().catch(() => ({}))) as {
          done?: boolean;
          inserted?: number;
        };
        total += data.inserted ?? 0;
        if (!cancelled) setImported(total);

        if (data.done) {
          // Best-effort positions recompute (separate request to stay within CPU budget).
          await fetch("/api/sync/aggregate", { method: "POST" }).catch(() => {});
          if (!cancelled) {
            setState("done");
            router.refresh();
          }
          return;
        }
      }
      if (!cancelled) setState("error");
    })();

    return () => {
      cancelled = true;
    };
  }, [active, router]);

  if (!active || state === "done") return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 flex items-center gap-2 rounded-lg border border-border bg-card px-4 py-3 text-caption text-card-foreground shadow-md">
      {state === "running" ? (
        <>
          <Loader2 className="h-4 w-4 animate-spin text-brand" />
          <span>
            Importing your trades… <span className="tabular-nums">{imported}</span> so far
          </span>
        </>
      ) : (
        <span className="text-warning">Sync paused — refresh the page to resume.</span>
      )}
    </div>
  );
}
