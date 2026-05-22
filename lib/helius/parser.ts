import type { TradeRow } from "@/lib/db/schema";
import type { HeliusTransaction } from "./types";

// Detects swaps (Jupiter / Raydium / Orca) in a Helius transaction and maps them
// to trade records. Pure function — covered by unit tests (parser.test.ts).
// MVP: only SOL- and stablecoin-paired swaps; ignore failed transactions.

export type ParsedTrade = Omit<TradeRow, "id" | "user_id" | "note" | "created_at">;

// TODO: parse a swap from a raw Helius transaction; return null if not a swap.
export function parseSwap(_tx: HeliusTransaction): ParsedTrade | null {
  throw new Error("Not implemented");
}
