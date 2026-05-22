// Jupiter Price API client. Endpoint: https://api.jup.ag/price/v2 (no auth).
// Returns CURRENT USD prices only — it has no historical endpoint. See docs/external-apis.md.

const JUPITER_PRICE_URL = "https://api.jup.ag/price/v2";

interface JupiterPriceResponse {
  data: Record<string, { id: string; price: string } | null>;
}

// Current USD price per mint. Mints with no price are omitted from the result.
export async function fetchPrices(mints: string[]): Promise<Record<string, number>> {
  if (mints.length === 0) return {};

  const url = new URL(JUPITER_PRICE_URL);
  url.searchParams.set("ids", mints.join(","));

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Jupiter price request failed (${res.status})`);
  }
  const json = (await res.json()) as JupiterPriceResponse;

  const prices: Record<string, number> = {};
  for (const [mint, entry] of Object.entries(json.data)) {
    if (entry?.price) prices[mint] = Number(entry.price);
  }
  return prices;
}
