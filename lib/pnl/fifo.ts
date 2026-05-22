// FIFO realized-PnL calculation. This is the core business logic — see
// docs/architecture.md ("PnL calculation logic"). Covered by unit tests (fifo.test.ts).

export interface Lot {
  amount: number;
  costInSol: number;
  costInUsd: number;
  timestamp: string;
}

export interface FifoResult {
  realizedPnlUsd: number;
  realizedPnlSol: number;
  currentHolding: number;
  averageBuyPriceUsd: number;
  remainingLots: Lot[];
}

// TODO: implement FIFO over a token's chronologically-sorted trades.
export function calculateFifo(): FifoResult {
  throw new Error("Not implemented");
}
