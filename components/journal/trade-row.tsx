import Link from "next/link";
import { formatSignedUsd } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { JournalTradeVM } from "@/app/(app)/journal/journal-data";

// One trade in the timeline (shared by /journal and /tags/[tag]). Tap-friendly: the whole
// row links to the note page.
export function TradeRow({ trade }: { trade: JournalTradeVM }) {
  const dotClass =
    trade.side === "Buy"
      ? "bg-positive"
      : trade.side === "Sell"
        ? "bg-negative"
        : "bg-muted-foreground";

  return (
    <Link
      href={`/trade/${trade.id}`}
      className="block px-4 py-3 transition-colors hover:bg-accent/50 sm:px-5"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-2">
            <span className={cn("h-2 w-2 shrink-0 rounded-full", dotClass)} aria-hidden />
            <span className="text-xs text-muted-foreground tabular-nums">{trade.time}</span>
            <span className="font-medium">{trade.tokenLabel}</span>
            <span className="text-xs text-muted-foreground">{trade.side}</span>
            {trade.revenge ? (
              <span
                className="rounded-full border border-negative/40 px-2 py-0.5 text-[11px] font-medium text-negative"
                title="Made soon after a loss and larger than usual"
              >
                Revenge?
              </span>
            ) : null}
          </div>

          <p className="truncate text-xs text-muted-foreground tabular-nums">
            {trade.inLeg} → {trade.outLeg}
          </p>

          {trade.notePreview ? (
            <p className="line-clamp-2 max-w-prose text-sm text-foreground/80">
              {trade.notePreview}
            </p>
          ) : (
            <span className="inline-block text-sm font-medium text-amber-600 dark:text-amber-500">
              Add reflection — 30 sec
            </span>
          )}

          {trade.tags.length > 0 || trade.templateName ? (
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              {trade.tags.map((t) => (
                <span
                  key={t}
                  className="rounded-full bg-secondary px-2 py-0.5 text-[11px] text-secondary-foreground"
                >
                  #{t}
                </span>
              ))}
              {trade.templateName ? (
                <span className="text-[11px] text-muted-foreground">{trade.templateName}</span>
              ) : null}
            </div>
          ) : null}
        </div>

        <div
          className={cn(
            "shrink-0 text-right text-sm tabular-nums",
            trade.pnlUsd != null && trade.pnlUsd > 0 && "text-positive",
            trade.pnlUsd != null && trade.pnlUsd < 0 && "text-negative",
          )}
        >
          {trade.pnlUsd != null ? formatSignedUsd(trade.pnlUsd) : "—"}
        </div>
      </div>
    </Link>
  );
}
