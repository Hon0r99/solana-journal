import type { TradeRow } from "@/lib/db/schema";
import { aggregateRealizedSells } from "@/lib/pnl/aggregator";

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export interface WeekStats {
  pnlThisWeek: number;
  pnlLastWeek: number;
  tradesThisWeek: number;
  journaledThisWeek: number;
}

// Start of the current week (Monday 00:00 UTC).
function startOfWeekUtc(now: Date): number {
  const daysSinceMonday = (now.getUTCDay() + 6) % 7; // Sun=0 → 6, Mon=1 → 0
  return Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate() - daysSinceMonday,
  );
}

// This-week-focused dashboard stats: realized P/L this week vs last, trade count, and how
// many of this week's trades have a reflection (the north-star journaling rate).
export function computeWeekStats(trades: TradeRow[], now = new Date()): WeekStats {
  const thisWeekStart = startOfWeekUtc(now);
  const lastWeekStart = thisWeekStart - WEEK_MS;

  let pnlThisWeek = 0;
  let pnlLastWeek = 0;
  for (const sell of aggregateRealizedSells(trades)) {
    const t = new Date(sell.timestamp).getTime();
    if (t >= thisWeekStart) pnlThisWeek += sell.pnlUsd;
    else if (t >= lastWeekStart) pnlLastWeek += sell.pnlUsd;
  }

  let tradesThisWeek = 0;
  let journaledThisWeek = 0;
  for (const trade of trades) {
    if (new Date(trade.block_time).getTime() >= thisWeekStart) {
      tradesThisWeek++;
      if (trade.has_note === 1) journaledThisWeek++;
    }
  }

  return { pnlThisWeek, pnlLastWeek, tradesThisWeek, journaledThisWeek };
}
