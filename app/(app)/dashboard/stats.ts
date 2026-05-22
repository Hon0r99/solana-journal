import type { TradeRow } from "@/lib/db/schema";
import { aggregateRealizedSells } from "@/lib/pnl/aggregator";
import type { PnlChartPoint } from "@/components/dashboard/pnl-chart";

const NINETY_DAYS_MS = 90 * 24 * 60 * 60 * 1000;

export interface BestWorst {
  symbol: string | null;
  mint: string;
  pnlUsd: number;
}

export interface DashboardStats {
  totalRealizedUsd: number;
  totalRealizedSol: number;
  winRate: number; // 0..1
  wins: number;
  sellCount: number;
  totalTrades: number;
  best: BestWorst | null;
  worst: BestWorst | null;
  series: PnlChartPoint[];
}

export function computeDashboardStats(trades: TradeRow[]): DashboardStats {
  const sells = aggregateRealizedSells(trades);

  const totalRealizedUsd = sells.reduce((sum, s) => sum + s.pnlUsd, 0);
  const totalRealizedSol = sells.reduce((sum, s) => sum + s.pnlSol, 0);
  const wins = sells.filter((s) => s.pnlUsd > 0).length;
  const winRate = sells.length ? wins / sells.length : 0;

  let best: BestWorst | null = null;
  let worst: BestWorst | null = null;
  for (const s of sells) {
    if (!best || s.pnlUsd > best.pnlUsd) best = { symbol: s.symbol, mint: s.mint, pnlUsd: s.pnlUsd };
    if (!worst || s.pnlUsd < worst.pnlUsd) worst = { symbol: s.symbol, mint: s.mint, pnlUsd: s.pnlUsd };
  }

  // Cumulative realized PnL by day over the last 90 days.
  const cutoff = Date.now() - NINETY_DAYS_MS;
  const byDay = new Map<string, number>();
  for (const s of sells) {
    if (new Date(s.timestamp).getTime() < cutoff) continue;
    const day = s.timestamp.slice(0, 10);
    byDay.set(day, (byDay.get(day) ?? 0) + s.pnlUsd);
  }
  const days = [...byDay.keys()].sort();
  let cumulative = 0;
  const series: PnlChartPoint[] = days.map((date) => {
    cumulative += byDay.get(date) ?? 0;
    return { date, value: cumulative };
  });

  return {
    totalRealizedUsd,
    totalRealizedSol,
    winRate,
    wins,
    sellCount: sells.length,
    totalTrades: trades.length,
    best,
    worst,
    series,
  };
}
