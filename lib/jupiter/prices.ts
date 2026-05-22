import { MINTS } from "@/lib/constants";
import { fetchPrices } from "./client";

// Current USD prices for a set of mints (used for unrealized PnL — a v1.1 feature).
// TODO (v1.1): add a 1h D1 cache before this has real traffic.
export async function getCurrentPrices(
  mints: string[],
): Promise<Record<string, number>> {
  return fetchPrices(mints);
}

// Current SOL/USD price.
export async function getSolPriceUsd(): Promise<number | null> {
  const prices = await fetchPrices([MINTS.SOL]);
  return prices[MINTS.SOL] ?? null;
}

// NOTE: historical SOL/USD at a past trade time is required to value SOL-paired trades in
// USD, but Jupiter has no historical endpoint. The source is an open decision for Phase 4
// (candidates: a historical price API, or using the current price as an approximation).
// See docs/decisions.md.
