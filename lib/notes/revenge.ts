// "Revenge trade" detection — a behavioral pattern worth surfacing in the timeline.
// Heuristic (from the spec): a trade made within 2 hours of a *losing* trade, with size
// greater than 1.5× the user's usual trade size. Pure and deterministic so it can be tested.

export interface RevengeInput {
  id: string;
  timestamp: string; // ISO-8601
  sizeUsd: number; // notional size of the trade in USD (>= 0)
  pnlUsd: number | null; // realized PnL if this trade closed a position; null otherwise
}

const TWO_HOURS_MS = 2 * 60 * 60 * 1000;
const SIZE_MULTIPLE = 1.5;

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2
    ? sorted[mid]
    : (sorted[mid - 1] + sorted[mid]) / 2;
}

// Returns the set of trade ids that match the revenge pattern.
export function detectRevengeTrades(trades: RevengeInput[]): Set<string> {
  const flagged = new Set<string>();
  const usual = median(trades.map((t) => t.sizeUsd).filter((s) => s > 0));
  if (usual <= 0) return flagged;

  const sorted = [...trades].sort((a, b) => a.timestamp.localeCompare(b.timestamp));
  let lastLossTime: number | null = null;

  for (const trade of sorted) {
    const time = new Date(trade.timestamp).getTime();
    const soonAfterLoss =
      lastLossTime != null && time - lastLossTime <= TWO_HOURS_MS;
    if (soonAfterLoss && trade.sizeUsd > SIZE_MULTIPLE * usual) {
      flagged.add(trade.id);
    }
    // Update *after* checking, so a trade is never revenge for itself.
    if (trade.pnlUsd != null && trade.pnlUsd < 0) lastLossTime = time;
  }
  return flagged;
}
