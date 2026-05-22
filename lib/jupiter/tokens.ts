// Jupiter token search — resolves mint → symbol/name. Keyless, batched via a
// comma-separated `query`. See docs/external-apis.md.

const SEARCH_URL = "https://lite-api.jup.ag/tokens/v2/search";
const BATCH_SIZE = 50;

export interface JupiterTokenInfo {
  symbol: string | null;
  name: string | null;
}

interface JupiterToken {
  id: string;
  symbol?: string;
  name?: string;
}

export async function fetchTokenSymbols(
  mints: string[],
): Promise<Map<string, JupiterTokenInfo>> {
  const out = new Map<string, JupiterTokenInfo>();

  for (let i = 0; i < mints.length; i += BATCH_SIZE) {
    const batch = mints.slice(i, i + BATCH_SIZE);
    const url = new URL(SEARCH_URL);
    url.searchParams.set("query", batch.join(","));

    const res = await fetch(url);
    if (!res.ok) throw new Error(`Jupiter token search failed (${res.status})`);

    const data = (await res.json()) as JupiterToken[];
    for (const token of data) {
      out.set(token.id, { symbol: token.symbol ?? null, name: token.name ?? null });
    }
  }
  return out;
}
