import { getSolPriceDaily, upsertSolPriceDaily } from "@/lib/db/queries";
import { fetchSolPriceUsdOnDate } from "./client";

// SOL/USD for a UTC date (YYYY-MM-DD), cached permanently in D1 (history is immutable).
export async function getSolPriceUsdOnDate(date: string): Promise<number | null> {
  const cached = await getSolPriceDaily(date);
  if (cached) return Number(cached.price_usd);

  const price = await fetchSolPriceUsdOnDate(date);
  if (price != null) await upsertSolPriceDaily(date, price);
  return price;
}
