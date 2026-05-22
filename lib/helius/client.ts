import type { HeliusTransaction } from "./types";

// Helius enhanced transactions API client.
// Endpoint: /v0/addresses/{address}/transactions  (paginate with `before`).
// Rate limit (free): 10 RPS, 100k/month. Cache every response in D1 >= 24h.
// See docs/external-apis.md.

// TODO: fetch (and cache) parsed transactions for a wallet.
export async function fetchTransactions(): Promise<HeliusTransaction[]> {
  throw new Error("Not implemented");
}
