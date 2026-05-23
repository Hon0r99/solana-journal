import { getCloudflareContext } from "@opennextjs/cloudflare";
import { newId } from "@/lib/ids";
import { getHeliusCache, upsertHeliusCache } from "@/lib/db/queries";
import type { HeliusTransaction } from "./types";

const HELIUS_BASE = "https://api.helius.xyz/v0";
const PAGE_LIMIT = 100; // Helius max per page
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;

// Fetch one page of enhanced transactions. Cached in D1 for >=24h, keyed by
// wallet + cursor, so the same wallet+range is never requested from Helius twice.
export async function fetchTransactionsPage(
  wallet: string,
  before?: string,
): Promise<HeliusTransaction[]> {
  const cursor = before ?? "";

  const cached = await getHeliusCache(wallet, cursor);
  if (cached && Date.now() - new Date(cached.fetched_at).getTime() < CACHE_TTL_MS) {
    return JSON.parse(cached.payload) as HeliusTransaction[];
  }

  const { env } = getCloudflareContext();
  const url = new URL(`${HELIUS_BASE}/addresses/${wallet}/transactions`);
  url.searchParams.set("api-key", env.HELIUS_API_KEY);
  url.searchParams.set("limit", String(PAGE_LIMIT));
  if (before) url.searchParams.set("before", before);

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Helius request failed (${res.status}): ${await res.text()}`);
  }
  const data = (await res.json()) as HeliusTransaction[];

  await upsertHeliusCache({
    id: newId(),
    wallet,
    before: cursor,
    payload: JSON.stringify(data),
  });
  return data;
}

// Fetch up to `maxCount` recent transactions, paginating older with `before`.
export async function fetchRecentTransactions(
  wallet: string,
  maxCount = 1000,
): Promise<HeliusTransaction[]> {
  const all: HeliusTransaction[] = [];
  let before: string | undefined;

  while (all.length < maxCount) {
    const page = await fetchTransactionsPage(wallet, before);
    if (page.length === 0) break;
    all.push(...page);
    before = page[page.length - 1]?.signature;
    if (page.length < PAGE_LIMIT || !before) break;
  }

  return all.slice(0, maxCount);
}

// Fetch transactions back to `sinceMs`, paginating older with `before` and stopping once a
// page runs past the cutoff. `maxPages` caps Helius calls for very active wallets (each page
// is cached, so re-fetching the same range later is free). Returns only in-window txs.
export async function fetchTransactionsSince(
  wallet: string,
  sinceMs: number,
  maxPages = 60,
): Promise<HeliusTransaction[]> {
  const all: HeliusTransaction[] = [];
  let before: string | undefined;

  for (let page = 0; page < maxPages; page++) {
    const batch = await fetchTransactionsPage(wallet, before);
    if (batch.length === 0) break;
    all.push(...batch);
    const oldest = batch[batch.length - 1];
    before = oldest?.signature;
    if ((oldest?.timestamp ?? 0) * 1000 < sinceMs) break; // gone past the window
    if (batch.length < PAGE_LIMIT || !before) break;
  }

  return all.filter((tx) => (tx.timestamp ?? 0) * 1000 >= sinceMs);
}
