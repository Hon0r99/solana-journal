import { getTokenMetadata, upsertTokenMetadata } from "@/lib/db/queries";
import { fetchTokenSymbols } from "@/lib/jupiter/tokens";

// Resolve mint → symbol, using the permanent D1 cache and filling misses from Jupiter.
// Never throws — on failure, missing mints resolve to null (display falls back to the mint).
export async function resolveTokenSymbols(
  mints: string[],
): Promise<Map<string, string | null>> {
  const result = new Map<string, string | null>();
  const unique = [...new Set(mints)];
  if (unique.length === 0) return result;

  const cached = await getTokenMetadata(unique);
  const missing: string[] = [];
  for (const mint of unique) {
    const hit = cached.get(mint);
    if (hit) result.set(mint, hit.symbol);
    else missing.push(mint);
  }
  if (missing.length === 0) return result;

  try {
    const fetched = await fetchTokenSymbols(missing);
    // Cache every queried mint (even ones with no symbol) so we don't refetch them.
    const rows = missing.map((mint) => ({
      mint,
      symbol: fetched.get(mint)?.symbol ?? null,
      name: fetched.get(mint)?.name ?? null,
    }));
    await upsertTokenMetadata(rows);
    for (const row of rows) result.set(row.mint, row.symbol);
  } catch {
    for (const mint of missing) result.set(mint, null);
  }
  return result;
}
