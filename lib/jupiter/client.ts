// Jupiter Price API client. Endpoint: https://api.jup.ag/price/v2 (no auth).
// Cache current prices 1h; historical at-trade-time prices are permanent.
// See docs/external-apis.md.

// TODO: fetch token prices by mint.
export async function fetchPrices(): Promise<Record<string, number>> {
  throw new Error("Not implemented");
}
