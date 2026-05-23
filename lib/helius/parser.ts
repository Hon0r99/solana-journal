import type { TradeRow, Dex } from "@/lib/db/schema";
import { DECIMALS, MINTS, QUOTE_MINTS } from "@/lib/constants";
import type {
  HeliusNativeBalanceChange,
  HeliusTokenBalanceChange,
  HeliusTransaction,
} from "./types";

// A trade ready to insert. The caller adds id/user_id/created_at and the journal columns
// (note/note_id/template_id/has_note), which default to empty until the user writes a note.
export type ParsedTrade = Omit<
  TradeRow,
  "id" | "user_id" | "note" | "note_id" | "template_id" | "has_note" | "created_at"
>;

interface Side {
  mint: string;
  amount: string; // raw base units (absolute)
  decimals: number;
}

// Parse a swap from a Helius enhanced transaction, from `walletAddress`'s perspective.
// Uses Helius's structured `events.swap` when present (Jupiter/Raydium/Orca/…), and falls
// back to net balance changes for DEXes Helius doesn't enrich (pump.fun, Meteora, …).
// Returns null when the tx isn't a supported swap. MVP scope: ignore failed txs; only
// SOL- or stablecoin-paired swaps (token-to-token deferred); only unambiguous single
// input/output.
export function parseSwap(
  tx: HeliusTransaction,
  walletAddress: string,
): ParsedTrade | null {
  if (tx.transactionError) return null;
  if (tx.events?.swap) return parseFromSwapEvent(tx, walletAddress);
  if (tx.type === "SWAP") return parseFromBalanceChanges(tx, walletAddress);
  return null;
}

// --- path 1: Helius's structured swap event ---

function parseFromSwapEvent(
  tx: HeliusTransaction,
  walletAddress: string,
): ParsedTrade | null {
  const swap = tx.events!.swap!;
  const input = resolveEventSide(swap.nativeInput, swap.tokenInputs);
  const output = resolveEventSide(swap.nativeOutput, swap.tokenOutputs);
  if (!input || !output) return null;
  return buildTrade(tx, walletAddress, input, output);
}

// Resolve a single swap leg from the event. Returns null when ambiguous (both native and
// tokens, or more than one token).
function resolveEventSide(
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

// --- path 2: net balance changes (any DEX) ---

function parseFromBalanceChanges(
  tx: HeliusTransaction,
  walletAddress: string,
): ParsedTrade | null {
  const accountData = tx.accountData;
  if (!accountData) return null;

  // Net SOL change for the wallet (lamports; already net of fees).
  let nativeNet = 0n;
  for (const d of accountData) {
    if (d.account === walletAddress) nativeNet += BigInt(d.nativeBalanceChange ?? 0);
  }

  // Net token change per mint for the wallet's token accounts.
  const tokens = new Map<string, { amount: bigint; decimals: number }>();
  for (const d of accountData) {
    for (const c of d.tokenBalanceChanges ?? []) {
      if (c.userAccount !== walletAddress) continue;
      const amount = BigInt(c.rawTokenAmount.tokenAmount);
      const existing = tokens.get(c.mint);
      if (existing) existing.amount += amount;
      else tokens.set(c.mint, { amount, decimals: c.rawTokenAmount.decimals });
    }
  }

  // Wrapped SOL is the same asset as native SOL; fold it in (it usually nets to ~0).
  const wsol = tokens.get(MINTS.SOL);
  if (wsol) {
    nativeNet += wsol.amount;
    tokens.delete(MINTS.SOL);
  }

  const legs: { mint: string; amount: bigint; decimals: number }[] = [];
  for (const [mint, v] of tokens) {
    if (v.amount !== 0n) legs.push({ mint, amount: v.amount, decimals: v.decimals });
  }
  if (nativeNet !== 0n) {
    legs.push({ mint: MINTS.SOL, amount: nativeNet, decimals: DECIMALS.SOL });
  }

  const sold = legs.filter((l) => l.amount < 0n);
  const bought = legs.filter((l) => l.amount > 0n);
  if (sold.length !== 1 || bought.length !== 1) return null;

  const input: Side = {
    mint: sold[0].mint,
    amount: (-sold[0].amount).toString(),
    decimals: sold[0].decimals,
  };
  const output: Side = {
    mint: bought[0].mint,
    amount: bought[0].amount.toString(),
    decimals: bought[0].decimals,
  };
  return buildTrade(tx, walletAddress, input, output);
}

// --- shared ---

function buildTrade(
  tx: HeliusTransaction,
  walletAddress: string,
  input: Side,
  output: Side,
): ParsedTrade | null {
  // MVP: at least one leg must be a quote token (SOL / USDC / USDT).
  if (!QUOTE_MINTS.has(input.mint) && !QUOTE_MINTS.has(output.mint)) return null;

  return {
    wallet_address: walletAddress,
    transaction_signature: tx.signature,
    block_time: new Date(tx.timestamp * 1000).toISOString(),
    dex: normalizeDex(tx.source),
    token_in_mint: input.mint,
    token_in_symbol: mintSymbol(input.mint),
    token_in_amount: input.amount,
    token_in_decimals: input.decimals,
    token_out_mint: output.mint,
    token_out_symbol: mintSymbol(output.mint),
    token_out_amount: output.amount,
    token_out_decimals: output.decimals,
    sol_price_usd_at_time: null, // enriched at sync time
    raw_data: JSON.stringify(tx),
  };
}

// Map a Helius `source` to a normalized DEX label.
export function normalizeDex(source: string | undefined): Dex {
  if (!source) return "unknown";
  const s = source.toUpperCase();
  if (s.includes("PUMP")) return "pumpfun";
  if (s.includes("METEORA")) return "meteora";
  if (s.includes("RAYDIUM")) return "raydium";
  if (s.includes("ORCA")) return "orca";
  if (s.includes("JUP")) return "jupiter";
  if (s.includes("PHOENIX")) return "phoenix";
  return source.toLowerCase();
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
