import { getCloudflareContext } from "@opennextjs/cloudflare";

// CoinGecko historical price client. Used to value SOL-paired trades in USD at trade time,
// since Jupiter has no historical endpoint. See docs/external-apis.md.
const COINGECKO_BASE = "https://api.coingecko.com/api/v3";

interface CoinGeckoHistoryResponse {
  market_data?: { current_price?: { usd?: number } };
}

// Fetch SOL/USD for a UTC date (YYYY-MM-DD) from CoinGecko's daily history endpoint.
export async function fetchSolPriceUsdOnDate(date: string): Promise<number | null> {
  const { env } = getCloudflareContext();

  const url = new URL(`${COINGECKO_BASE}/coins/solana/history`);
  url.searchParams.set("date", toDdMmYyyy(date)); // CoinGecko wants DD-MM-YYYY
  url.searchParams.set("localization", "false");

  const headers: Record<string, string> = {};
  if (env.COINGECKO_API_KEY) headers["x-cg-demo-api-key"] = env.COINGECKO_API_KEY;

  const res = await fetch(url, { headers });
  if (!res.ok) {
    throw new Error(`CoinGecko request failed (${res.status})`);
  }
  const json = (await res.json()) as CoinGeckoHistoryResponse;
  return json.market_data?.current_price?.usd ?? null;
}

function toDdMmYyyy(isoDate: string): string {
  const [year, month, day] = isoDate.split("-");
  return `${day}-${month}-${year}`;
}
