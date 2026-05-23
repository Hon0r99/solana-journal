import { fetchTransactionsPage } from "@/lib/helius/client";
import { parseSwap, type ParsedTrade } from "@/lib/helius/parser";
import { getSolPriceUsdOnDate } from "@/lib/coingecko/prices";
import { resolveTokenSymbols } from "@/lib/tokens";
import { aggregatePositions } from "@/lib/pnl/aggregator";
import { HISTORY_INITIAL_DAYS, HISTORY_MAX_DAYS } from "@/lib/constants";
import {
  advanceSyncJob,
  completeSyncJob,
  failSyncJob,
  getSyncJob,
  getTradesForAggregation,
  insertTradesBatch,
  replaceUserPositions,
} from "@/lib/db/queries";
import type { TradeRow } from "@/lib/db/schema";
import type { HeliusTransaction } from "@/lib/helius/types";

const DAY_MS = 24 * 60 * 60 * 1000;
const PAGE_LIMIT = 100; // matches Helius page size in lib/helius/client.ts

function clampWindow(days: number): number {
  return Math.min(Math.max(days, HISTORY_INITIAL_DAYS), HISTORY_MAX_DAYS);
}

// Parse, price-enrich, and insert one page's in-window swaps. Bounded work: a handful of
// external calls (CoinGecko per date in this page + one Jupiter symbol lookup) — well under
// the free-plan 50-subrequest cap. Returns the number of newly inserted trades.
async function ingestPage(
  userId: string,
  wallet: string,
  page: HeliusTransaction[],
  cutoffMs: number,
): Promise<number> {
  const parsed = page
    .filter((tx) => (tx.timestamp ?? 0) * 1000 >= cutoffMs)
    .map((tx) => parseSwap(tx, wallet))
    .filter((t): t is ParsedTrade => t !== null);
  if (parsed.length === 0) return 0;

  const dates = [...new Set(parsed.map((p) => p.block_time.slice(0, 10)))];
  const priceByDate = new Map<string, number | null>();
  for (const date of dates) priceByDate.set(date, await getSolPriceUsdOnDate(date));

  const mints = parsed.flatMap((p) => [p.token_in_mint, p.token_out_mint]);
  const symbols = await resolveTokenSymbols(mints).catch(
    () => new Map<string, string | null>(),
  );

  const rows = parsed.map((p) => {
    const price = priceByDate.get(p.block_time.slice(0, 10)) ?? null;
    return {
      ...p,
      user_id: userId,
      note: null,
      sol_price_usd_at_time: price != null ? String(price) : null,
      token_in_symbol: p.token_in_symbol ?? symbols.get(p.token_in_mint) ?? null,
      token_out_symbol: p.token_out_symbol ?? symbols.get(p.token_out_mint) ?? null,
    };
  });
  return insertTradesBatch(rows);
}

// One chunk of the initial backfill: fetch a single (cached) Helius page using the stored
// cursor, ingest its in-window swaps, then advance the cursor or mark the backfill complete.
// Each call is one Worker request — small CPU, few subrequests — so it fits the free plan.
// The client loops this until `done`. Idempotent: re-running re-inserts nothing (dedup).
export async function syncStep(
  userId: string,
  wallet: string,
): Promise<{ done: boolean; inserted: number; pageSize: number }> {
  const job = await getSyncJob(wallet);
  // Already backfilled — nothing to page through. Keeps the step idempotent so it never
  // restarts a finished wallet (incremental refresh goes through refreshRecent instead).
  if (job?.status === "completed") return { done: true, inserted: 0, pageSize: 0 };

  const windowDays = clampWindow(job?.window_days ?? HISTORY_INITIAL_DAYS);
  const cutoffMs = Date.now() - windowDays * DAY_MS;
  const before = job?.cursor ?? undefined;

  try {
    const page = await fetchTransactionsPage(wallet, before);
    const inserted = await ingestPage(userId, wallet, page, cutoffMs);

    const oldest = page[page.length - 1];
    const reachedCutoff = (oldest?.timestamp ?? 0) * 1000 < cutoffMs;
    const noMorePages = page.length < PAGE_LIMIT || !oldest?.signature;
    const done = noMorePages || reachedCutoff;

    if (done) {
      const newest = page[0]?.signature ?? job?.last_signature ?? null;
      await completeSyncJob(wallet, newest, new Date().toISOString(), windowDays);
    } else {
      await advanceSyncJob(wallet, oldest.signature);
    }
    return { done, inserted, pageSize: page.length };
  } catch (error) {
    await failSyncJob(wallet);
    throw error;
  }
}

// Incremental refresh for an already-synced wallet: fetch the freshest page and ingest any new
// in-window swaps. The first page is cached >=24h, so this only surfaces new trades once that
// cache expires (the daily cron is the primary refresh). Keeps the job `completed`.
export async function refreshRecent(
  userId: string,
  wallet: string,
): Promise<{ inserted: number }> {
  const job = await getSyncJob(wallet);
  const windowDays = clampWindow(job?.window_days ?? HISTORY_INITIAL_DAYS);
  const cutoffMs = Date.now() - windowDays * DAY_MS;

  const page = await fetchTransactionsPage(wallet, undefined);
  const inserted = await ingestPage(userId, wallet, page, cutoffMs);
  const newest = page[0]?.signature ?? job?.last_signature ?? null;
  await completeSyncJob(wallet, newest, new Date().toISOString(), windowDays);
  return { inserted };
}

// Recompute positions from all of a user's trades (FIFO). Reads without the heavy raw_data
// column to stay within the worker budget. Run as its own request after a backfill finishes.
export async function aggregateUserPositions(userId: string): Promise<{ positions: number }> {
  const trades: TradeRow[] = await getTradesForAggregation(userId);
  const positions = aggregatePositions(trades);
  await replaceUserPositions(userId, positions);
  return { positions: positions.length };
}
