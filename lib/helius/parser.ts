import type { TradeRow, Dex } from "@/lib/db/schema";
import { DECIMALS, MINTS, QUOTE_MINTS } from "@/lib/constants";
import type {
  HeliusNativeBalanceChange,
  HeliusTokenBalanceChange,
  HeliusTransaction,
} from "./types";

// A trade ready to insert (caller adds id/user_id/note/created_at).
export type ParsedTrade = Omit<TradeRow, "id" | "user_id" | "note" | "created_at">;

const SOURCE_TO_DEX: Record<string, Dex> = {
  JUPITER: "jupiter",
  RAYDIUM: "raydium",
  ORCA: "orca",
};

interface Side {
  mint: string;
  amount: string; // raw base units
  decimals: number;
}

// Parse a swap from a Helius enhanced transaction, from `walletAddress`'s perspective.
// Returns null when the tx isn't a supported swap. MVP scope:
//   - ignore failed transactions
//   - only Jupiter / Raydium / Orca
//   - only SOL- or stablecoin-paired swaps (token-to-token is deferred to v1.1)
//   - only unambiguous single-input / single-output swaps
export function parseSwap(
  tx: HeliusTransaction,
  walletAddress: string,
): ParsedTrade | null {
  if (tx.transactionError) return null;

  const swap = tx.events?.swap;
  if (!swap) return null;

  const dex = tx.source ? SOURCE_TO_DEX[tx.source] : undefined;
  if (!dex) return null;

  const input = resolveSide(swap.nativeInput, swap.tokenInputs);
  const output = resolveSide(swap.nativeOutput, swap.tokenOutputs);
  if (!input || !output) return null;

  // MVP: at least one leg must be a quote token (SOL / USDC / USDT).
  if (!QUOTE_MINTS.has(input.mint) && !QUOTE_MINTS.has(output.mint)) return null;

  return {
    wallet_address: walletAddress,
    transaction_signature: tx.signature,
    block_time: new Date(tx.timestamp * 1000).toISOString(),
    dex,
    token_in_mint: input.mint,
    token_in_symbol: mintSymbol(input.mint),
    token_in_amount: input.amount,
    token_in_decimals: input.decimals,
    token_out_mint: output.mint,
    token_out_symbol: mintSymbol(output.mint),
    token_out_amount: output.amount,
    token_out_decimals: output.decimals,
    sol_price_usd_at_time: null, // enriched at sync time (Phase 4)
    raw_data: JSON.stringify(tx),
  };
}

// Resolve a single swap leg. Returns null when it's ambiguous (both native and tokens,
// or more than one token) — those are skipped in the MVP.
function resolveSide(
  native: HeliusNativeBalanceChange | null | undefined,
  tokens: HeliusTokenBalanceChange[] | undefined,
): Side | null {
  const hasNative = !!native && BigInt(native.amount) > 0n;
  const tokenList = tokens ?? [];

  if (hasNative && tokenList.length === 0) {
    return { mint: MINTS.SOL, amount: String(native.amount), decimals: DECIMALS.SOL };
  }
  if (!hasNative && tokenList.length === 1) {
    const t = tokenList[0];
    return {
      mint: t.mint,
      amount: String(t.rawTokenAmount.tokenAmount),
      decimals: t.rawTokenAmount.decimals,
    };
  }
  return null;
}

function mintSymbol(mint: string): string | null {
  switch (mint) {
    case MINTS.SOL:
      return "SOL";
    case MINTS.USDC:
      return "USDC";
    case MINTS.USDT:
      return "USDT";
    default:
      return null;
  }
}
