// Types for the Helius enhanced transactions API (/v0/addresses/{address}/transactions).
// We only model the fields the parser consumes — chiefly `events.swap`, which Helius
// normalizes from the swapper's perspective (inputs = sold, outputs = bought).

export interface HeliusRawTokenAmount {
  tokenAmount: string; // raw integer in base units
  decimals: number;
}

export interface HeliusTokenBalanceChange {
  userAccount: string;
  tokenAccount: string;
  mint: string;
  rawTokenAmount: HeliusRawTokenAmount;
}

export interface HeliusNativeBalanceChange {
  account: string;
  amount: string; // lamports
}

export interface HeliusSwapEvent {
  nativeInput?: HeliusNativeBalanceChange | null;
  nativeOutput?: HeliusNativeBalanceChange | null;
  tokenInputs?: HeliusTokenBalanceChange[];
  tokenOutputs?: HeliusTokenBalanceChange[];
}

export interface HeliusTransactionEvents {
  swap?: HeliusSwapEvent;
}

// Per-account net changes within a transaction — the basis for parsing swaps on DEXes
// that Helius doesn't enrich with `events.swap` (pump.fun, Meteora, …).
export interface HeliusAccountData {
  account: string;
  nativeBalanceChange: number; // lamports, net (already minus fees for the fee payer)
  tokenBalanceChanges?: HeliusTokenBalanceChange[];
}

export interface HeliusTransaction {
  signature: string;
  timestamp: number; // unix seconds
  type?: string;
  source?: string; // e.g. "JUPITER", "RAYDIUM", "ORCA", "PUMP_AMM", "METEORA_DAMM_V2"
  fee?: number;
  feePayer?: string;
  transactionError?: unknown | null;
  events?: HeliusTransactionEvents;
  accountData?: HeliusAccountData[];
}
