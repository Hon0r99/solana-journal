import Link from "next/link";
import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatSignedUsd } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { JournalTradeVM } from "@/app/(app)/journal/journal-data";

const directionIcon = {
  Buy: ArrowDownLeft,
  Sell: ArrowUpRight,
  Swap: ArrowLeftRight,
} as const;

// Color hint on the icon aids skim-reading (incoming = emerald buy, outgoing = rose sell).
// Color is never the only signal — the icon shape + side label still carry it (invariant #7).
const directionColor = {
  Buy: "text-positive",
  Sell: "text-negative",
  Swap: "text-muted-foreground",
} as const;

// One trade in the timeline (shared by /journal, /dashboard, /tags/[tag]). The whole row is
// a tap target linking to the note page. An amber dot marks trades still needing reflection.
export function TradeRow({ trade }: { trade: JournalTradeVM }) {
  const DirIcon = directionIcon[trade.side];

  return (
    <Link
      href={`/trade/${trade.id}`}
      className="group flex items-start gap-3 px-5 py-4 transition-colors hover:bg-accent/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand/40"
    >
      {/* Needs-reflection indicator */}
      <span className="mt-1.5 flex h-2 w-2 shrink-0 items-center" aria-hidden>
        {!trade.hasNote ? (
          <span className="h-2 w-2 rounded-full bg-warning" title="Needs reflection" />
        ) : null}
      </span>

      {/* Main */}
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="font-mono text-caption tabular-nums text-muted-foreground">
            {trade.time}
          </span>
          <span className="inline-flex items-center gap-1 text-caption text-muted-foreground">
            <DirIcon className={cn("h-3.5 w-3.5", directionColor[trade.side])} />
            {trade.side}
          </span>
          <span className="font-medium text-foreground">{trade.tokenLabel}</span>
          {trade.revenge ? (
            <Badge variant="negative" title="Made soon after a loss and larger than usual">
              Revenge?
            </Badge>
          ) : null}
        </div>

        <p
          className="truncate text-caption tabular-nums text-muted-foreground"
          title={trade.swapExact}
        >
          {trade.swap}
          <span className="text-muted-foreground/70"> · {trade.dex}</span>
        </p>

        {trade.notePreview ? (
          <p className="line-clamp-2 max-w-prose text-body-sm italic text-foreground/80">
            {trade.notePreview}
          </p>
        ) : !trade.hasNote ? (
          // Hover-only CTA — the amber dot already signals "needs reflection"; the whole row
          // is clickable, so the prompt stays quiet until the user hovers (Fix 2.1).
          <span className="inline-block text-caption font-medium text-warning opacity-0 transition-opacity group-hover:opacity-100">
            Reflect on this trade →
          </span>
        ) : null}

        {trade.tags.length > 0 || trade.templateName ? (
          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
            {trade.tags.map((t) => (
              <Badge key={t} variant="tag">
                #{t}
              </Badge>
            ))}
            {trade.templateName ? (
              <span className="text-micro text-muted-foreground">{trade.templateName}</span>
            ) : null}
          </div>
        ) : null}
      </div>

      {/* PnL */}
      <div className="shrink-0 pl-2 text-right">
        {trade.pnlUsd != null ? (
          <span
            className={cn(
              "text-h3 font-semibold tabular-nums",
              trade.pnlUsd > 0 && "text-positive-strong",
              trade.pnlUsd < 0 && "text-negative-strong",
            )}
          >
            {formatSignedUsd(trade.pnlUsd)}
          </span>
        ) : (
          <span className="text-caption text-muted-foreground">
            {trade.side === "Buy" ? "Position opened" : "No P/L"}
          </span>
        )}
      </div>
    </Link>
  );
}
