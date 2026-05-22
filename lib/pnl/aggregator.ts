// Aggregates per-trade FIFO results into `positions` rows for a user.
// See docs/architecture.md (sync flow, step 6).

// TODO: group trades by token mint, run calculateFifo, upsert positions.
export function aggregatePositions(): never {
  throw new Error("Not implemented");
}
