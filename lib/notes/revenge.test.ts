import { describe, expect, it } from "vitest";
import { detectRevengeTrades, type RevengeInput } from "./revenge";

const T0 = "2024-01-01T00:00:00.000Z";
function at(minutes: number): string {
  return new Date(Date.parse(T0) + minutes * 60_000).toISOString();
}

describe("detectRevengeTrades", () => {
  it("returns no flags when there are no losses", () => {
    const trades: RevengeInput[] = [
      { id: "a", timestamp: at(0), sizeUsd: 100, pnlUsd: 50 },
      { id: "b", timestamp: at(30), sizeUsd: 1000, pnlUsd: null },
    ];
    expect(detectRevengeTrades(trades).size).toBe(0);
  });

  it("flags an oversized trade soon after a loss", () => {
    const trades: RevengeInput[] = [
      { id: "n1", timestamp: at(0), sizeUsd: 100, pnlUsd: 10 },
      { id: "loss", timestamp: at(10), sizeUsd: 100, pnlUsd: -50 },
      { id: "revenge", timestamp: at(40), sizeUsd: 300, pnlUsd: null }, // 3× usual, within 2h
    ];
    const flagged = detectRevengeTrades(trades);
    expect(flagged.has("revenge")).toBe(true);
    expect(flagged.has("loss")).toBe(false);
  });

  it("does not flag an oversized trade more than 2h after the loss", () => {
    const trades: RevengeInput[] = [
      { id: "n1", timestamp: at(0), sizeUsd: 100, pnlUsd: 10 },
      { id: "loss", timestamp: at(10), sizeUsd: 100, pnlUsd: -50 },
      { id: "late", timestamp: at(10 + 121), sizeUsd: 300, pnlUsd: null }, // >2h later
    ];
    expect(detectRevengeTrades(trades).has("late")).toBe(false);
  });

  it("does not flag a normal-size trade after a loss", () => {
    const trades: RevengeInput[] = [
      { id: "n1", timestamp: at(0), sizeUsd: 100, pnlUsd: 10 },
      { id: "loss", timestamp: at(10), sizeUsd: 100, pnlUsd: -50 },
      { id: "normal", timestamp: at(40), sizeUsd: 120, pnlUsd: null }, // not > 1.5× usual
    ];
    expect(detectRevengeTrades(trades).has("normal")).toBe(false);
  });

  it("a trade is never revenge for its own loss", () => {
    const trades: RevengeInput[] = [
      { id: "x", timestamp: at(0), sizeUsd: 100, pnlUsd: 10 },
      { id: "y", timestamp: at(5), sizeUsd: 100, pnlUsd: 10 },
      { id: "bigloss", timestamp: at(10), sizeUsd: 1000, pnlUsd: -200 }, // oversized but is the loss
    ];
    expect(detectRevengeTrades(trades).has("bigloss")).toBe(false);
  });
});
