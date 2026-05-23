import type { JournalDay } from "@/app/(app)/journal/journal-data";
import { DayHeader } from "./day-header";
import { TradeRow } from "./trade-row";

// A day's trades in a bordered card. The /journal timeline (Phase 5) composes DayHeader +
// TradeRow with a sticky header and week dividers; this card is the simpler shared form.
export function DayGroup({ day }: { day: JournalDay }) {
  return (
    <section className="overflow-hidden rounded-lg border border-border bg-card">
      <DayHeader
        date={day.date}
        journaledCount={day.journaledCount}
        tradeCount={day.tradeCount}
        pnlUsd={day.pnlUsd}
        sticky={false}
      />
      <div className="divide-y divide-border">
        {day.trades.map((trade) => (
          <TradeRow key={trade.id} trade={trade} />
        ))}
      </div>
    </section>
  );
}
