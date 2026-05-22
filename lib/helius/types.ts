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

export interface HeliusTransaction {
  signature: string;
  timestamp: number; // unix seconds
  type?: string;
  source?: string; // e.g. "JUPITER", "RAYDIUM", "ORCA", "PUMP_FUN"
  transactionError?: unknown | null;
  events?: HeliusTransactionEvents;
}
