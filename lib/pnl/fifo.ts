// FIFO realized-PnL calculation — the core business logic (see docs/architecture.md).
// Pure and fully unit-tested (fifo.test.ts). Operates on already-valued events; the
// trade→event mapping (SOL- vs stablecoin-paired) lives in aggregator.ts.

export interface FifoEvent {
  type: "buy" | "sell";
  amount: number; // asset units
  costUsd: number; // total USD paid (buy) or received (sell)
  costSol: number; // total SOL paid (buy) or received (sell)
  timestamp: string; // ISO-8601, used for chronological ordering
  ref?: string; // optional source identifier (e.g. trade signature)
}

export interface Lot {
  amount: number;
  costUsd: number; // remaining cost basis for the remaining amount
  costSol: number;
  timestamp: string;
}

// Realized PnL attributed to a single sell event (covered portion only).
export interface RealizedSell {
  ref?: string;
  timestamp: string;
  amount: number; // covered amount actually matched against lots
  pnlUsd: number;
  pnlSol: number;
}

export interface FifoResult {
  realizedPnlUsd: number;
  realizedPnlSol: number;
  totalBought: number;
  totalSold: number;
  currentHolding: number;
  averageBuyPriceUsd: number;
  remainingLots: Lot[];
  realizedSells: RealizedSell[];
}

export function calculateFifo(events: FifoEvent[]): FifoResult {
  const sorted = [...events].sort((a, b) => a.timestamp.localeCompare(b.timestamp));
  const lots: Lot[] = [];
  const realizedSells: RealizedSell[] = [];
  let realizedPnlUsd = 0;
  let realizedPnlSol = 0;
  let totalBought = 0;
  let totalSold = 0;

  for (const ev of sorted) {
    if (ev.type === "buy") {
      totalBought += ev.amount;
      if (ev.amount > 0) {
        lots.push({
          amount: ev.amount,
          costUsd: ev.costUsd,
          costSol: ev.costSol,
          timestamp: ev.timestamp,
        });
      }
      continue;
    }

    // sell — match against the oldest lots first
    totalSold += ev.amount;
    if (ev.amount <= 0) continue;
    const sellPriceUsd = ev.costUsd / ev.amount;
    const sellPriceSol = ev.costSol / ev.amount;
    let toSell = ev.amount;
    let coveredAmount = 0;
    let sellPnlUsd = 0;
    let sellPnlSol = 0;

    while (toSell > 0 && lots.length > 0) {
      const lot = lots[0];
      const buyPriceUsd = lot.costUsd / lot.amount;
      const buyPriceSol = lot.costSol / lot.amount;
      const consumed = Math.min(toSell, lot.amount);

      const pnlUsd = (sellPriceUsd - buyPriceUsd) * consumed;
      const pnlSol = (sellPriceSol - buyPriceSol) * consumed;
      sellPnlUsd += pnlUsd;
      sellPnlSol += pnlSol;
      coveredAmount += consumed;

      if (consumed >= lot.amount) {
        lots.shift();
      } else {
        lot.amount -= consumed;
        lot.costUsd -= buyPriceUsd * consumed;
        lot.costSol -= buyPriceSol * consumed;
      }
      toSell -= consumed;
    }

    realizedPnlUsd += sellPnlUsd;
    realizedPnlSol += sellPnlSol;
    if (coveredAmount > 0) {
      realizedSells.push({
        ref: ev.ref,
        timestamp: ev.timestamp,
        amount: coveredAmount,
        pnlUsd: sellPnlUsd,
        pnlSol: sellPnlSol,
      });
    }
    // Leftover `toSell` is an uncovered sell (no known cost basis — e.g. the buy
    // predates the synced window). Ignored for PnL in the MVP; see docs/decisions.md.
  }

  const currentHolding = lots.reduce((sum, l) => sum + l.amount, 0);
  const remainingCostUsd = lots.reduce((sum, l) => sum + l.costUsd, 0);
  const averageBuyPriceUsd = currentHolding > 0 ? remainingCostUsd / currentHolding : 0;

  return {
    realizedPnlUsd,
    realizedPnlSol,
    totalBought,
    totalSold,
    currentHolding,
    averageBuyPriceUsd,
    remainingLots: lots,
    realizedSells,
  };
}
