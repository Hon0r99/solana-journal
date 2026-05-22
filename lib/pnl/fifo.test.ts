import { describe, expect, it } from "vitest";
import { calculateFifo, type FifoEvent } from "./fifo";

function buy(amount: number, costUsd: number, costSol: number, timestamp = "2024-01-01"): FifoEvent {
  return { type: "buy", amount, costUsd, costSol, timestamp };
}
function sell(amount: number, costUsd: number, costSol: number, timestamp = "2024-02-01"): FifoEvent {
  return { type: "sell", amount, costUsd, costSol, timestamp };
}

describe("calculateFifo", () => {
  it("realizes PnL on a simple buy then full sell", () => {
    // buy 100 @ $10/unit, sell 100 @ $15/unit
    const r = calculateFifo([buy(100, 1000, 10), sell(100, 1500, 12)]);
    expect(r.realizedPnlUsd).toBeCloseTo(500);
    expect(r.realizedPnlSol).toBeCloseTo(2);
    expect(r.currentHolding).toBeCloseTo(0);
    expect(r.totalBought).toBeCloseTo(100);
    expect(r.totalSold).toBeCloseTo(100);
    expect(r.remainingLots).toHaveLength(0);
  });

  it("consumes multiple lots oldest-first on a partial fill", () => {
    const r = calculateFifo([
      buy(100, 1000, 10, "2024-01-01"), // $10/unit
      buy(100, 2000, 20, "2024-01-02"), // $20/unit
      sell(150, 4500, 45, "2024-03-01"), // $30/unit
    ]);
    // lot1 (100 @ $10): (30-10)*100 = 2000; lot2 (50 @ $20): (30-20)*50 = 500
    expect(r.realizedPnlUsd).toBeCloseTo(2500);
    expect(r.currentHolding).toBeCloseTo(50);
    expect(r.averageBuyPriceUsd).toBeCloseTo(20);
    expect(r.totalBought).toBeCloseTo(200);
    expect(r.totalSold).toBeCloseTo(150);
    expect(r.remainingLots).toHaveLength(1);
  });

  it("orders by timestamp, not input order", () => {
    const r = calculateFifo([
      buy(100, 2000, 20, "2024-01-02"), // newer, listed first
      buy(100, 1000, 10, "2024-01-01"), // older
      sell(100, 3000, 30, "2024-03-01"), // $30/unit
    ]);
    // FIFO consumes the older $10 lot first: (30-10)*100 = 2000
    expect(r.realizedPnlUsd).toBeCloseTo(2000);
    expect(r.currentHolding).toBeCloseTo(100);
    expect(r.averageBuyPriceUsd).toBeCloseTo(20);
  });

  it("handles dust amounts without breaking", () => {
    const r = calculateFifo([buy(0.0000005, 0.00001, 0.0000001), sell(0.0000005, 0.00002, 0.0000002)]);
    expect(r.realizedPnlUsd).toBeCloseTo(0.00001);
    expect(r.currentHolding).toBeCloseTo(0);
  });

  it("ignores a sell with no prior buy (no cost basis)", () => {
    const r = calculateFifo([sell(100, 1000, 10)]);
    expect(r.realizedPnlUsd).toBe(0);
    expect(r.realizedPnlSol).toBe(0);
    expect(r.totalSold).toBeCloseTo(100);
    expect(r.currentHolding).toBeCloseTo(0);
    expect(r.remainingLots).toHaveLength(0);
  });

  it("only realizes the covered portion when a sell exceeds holdings", () => {
    // buy 50 @ $10, sell 100 @ $20 — only 50 covered
    const r = calculateFifo([buy(50, 500, 5), sell(100, 2000, 20)]);
    expect(r.realizedPnlUsd).toBeCloseTo(500); // (20-10)*50
    expect(r.totalBought).toBeCloseTo(50);
    expect(r.totalSold).toBeCloseTo(100);
    expect(r.currentHolding).toBeCloseTo(0);
  });

  it("reports remaining holdings and weighted average cost", () => {
    const r = calculateFifo([buy(100, 1000, 10, "2024-01-01"), buy(300, 6000, 60, "2024-01-02")]);
    expect(r.currentHolding).toBeCloseTo(400);
    // weighted avg = (1000 + 6000) / 400 = 17.5
    expect(r.averageBuyPriceUsd).toBeCloseTo(17.5);
    expect(r.realizedPnlUsd).toBe(0);
  });

  it("attributes realized PnL to each covered sell", () => {
    const r = calculateFifo([
      buy(100, 1000, 10, "2024-01-01"), // $10/unit
      sell(40, 800, 8, "2024-02-01"), // $20/unit → (20-10)*40 = 400
      sell(60, 1500, 15, "2024-03-01"), // $25/unit → (25-10)*60 = 900
    ]);
    expect(r.realizedSells).toHaveLength(2);
    expect(r.realizedSells[0].pnlUsd).toBeCloseTo(400);
    expect(r.realizedSells[0].timestamp).toBe("2024-02-01");
    expect(r.realizedSells[1].pnlUsd).toBeCloseTo(900);
  });

  it("preserves input order for buys sharing a timestamp (stable FIFO)", () => {
    const r = calculateFifo([
      buy(100, 1000, 10, "2024-01-01"), // $10 lot, first in
      buy(100, 3000, 30, "2024-01-01"), // $30 lot, same timestamp
      sell(100, 4000, 40, "2024-02-01"), // $40/unit
    ]);
    // Stable sort keeps the $10 lot first, so FIFO consumes it: (40-10)*100 = 3000.
    expect(r.realizedPnlUsd).toBeCloseTo(3000);
    expect(r.currentHolding).toBeCloseTo(100);
    expect(r.averageBuyPriceUsd).toBeCloseTo(30); // the $30 lot remains
  });
});
