import { formatSignedUsd } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { JournalDay } from "@/app/(app)/journal/journal-data";
import { TradeRow } from "./trade-row";

const dayFormat = new Intl.DateTimeFormat("en-US", {
  weekday: "short",
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

export function DayGroup({ day }: { day: JournalDay }) {
  return (
    <section className="overflow-hidden rounded-lg border border-border">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/40 px-4 py-2.5 sm:px-5">
        <h2 className="text-sm font-medium">{dayFormat.format(new Date(day.date))}</h2>
        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          <span>
            {day.journaledCount}/{day.tradeCount} journaled
          </span>
          <span
            className={cn(
              "tabular-nums",
              day.pnlUsd > 0 && "text-positive",
              day.pnlUsd < 0 && "text-negative",
            )}
          >
            {formatSignedUsd(day.pnlUsd)}
          </span>
        </div>
      </header>
      <div className="divide-y divide-border">
        {day.trades.map((trade) => (
          <TradeRow key={trade.id} trade={trade} />
        ))}
      </div>
    </section>
  );
}
