import { getSolPriceDaily, upsertSolPriceDaily } from "@/lib/db/queries";
import { fetchSolPriceUsdOnDate } from "./client";

// SOL/USD for a UTC date (YYYY-MM-DD), cached permanently in D1 (history is immutable).
// Returns null (never throws) when pricing is unavailable — e.g. dates older than the
// CoinGecko free tier's 365-day window, or a rate-limit hit. A null price means that
// trade's USD value falls back to 0 (SOL-denominated PnL stays exact); the sync still
// completes rather than failing wholesale.
export async function getSolPriceUsdOnDate(date: string): Promise<number | null> {
  const cached = await getSolPriceDaily(date);
  if (cached) return Number(cached.price_usd);

  try {
    const price = await fetchSolPriceUsdOnDate(date);
    if (price != null) await upsertSolPriceDaily(date, price);
    return price;
  } catch {
    return null;
  }
}
