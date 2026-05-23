// Well-known SPL token mints and DEX identifiers.
// NOTE: the DEX program IDs are used by the Phase 2 parser; verify them against actual
// Helius responses (the enhanced API may also label swaps via a `source`/`type` field).

export const MINTS = {
  SOL: "So11111111111111111111111111111111111111112", // wrapped SOL
  USDC: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
  USDT: "Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB",
} as const;

export const DECIMALS = {
  SOL: 9,
  USDC: 6,
  USDT: 6,
} as const;

// Stablecoins, and the full set of "quote" tokens we price against in the MVP.
export const STABLECOIN_MINTS: ReadonlySet<string> = new Set([MINTS.USDC, MINTS.USDT]);
export const QUOTE_MINTS: ReadonlySet<string> = new Set([
  MINTS.SOL,
  MINTS.USDC,
  MINTS.USDT,
]);

// History scope (journal pivot): initial sync covers 7 days; the user can extend in 30-day
// steps up to a 6-month cap. A journal is forward-looking — history beyond 6 months is not
// offered. Initial window kept small so the chunked free-tier backfill finishes quickly.
// See docs/decisions.md.
export const HISTORY_INITIAL_DAYS = 7;
export const HISTORY_STEP_DAYS = 30;
export const HISTORY_MAX_DAYS = 180;

// DEX program IDs we recognize as swaps (matches the `dex` column values).
export const DEX_PROGRAM_IDS = {
  jupiter: "JUP6LkbZbjS1jKKwapdHNy74zcZ3tLUZoi5QNyVTaV4", // Jupiter Aggregator v6
  raydium: "675kPX9MHTjS2zt1qfr1NYHuzeLXfQM9H24wFSUt1Mp8", // Raydium AMM v4
  orca: "whirLbMiicVdio4qvUfM5KAg6Ct8VwpYzGff3uctyCc", // Orca Whirlpools
} as const;
