import { fetchRecentTransactions } from "@/lib/helius/client";
import { parseSwap, type ParsedTrade } from "@/lib/helius/parser";
import { getSolPriceUsdOnDate } from "@/lib/coingecko/prices";
import { resolveTokenSymbols } from "@/lib/tokens";
import { aggregatePositions } from "@/lib/pnl/aggregator";
import {
  completeSyncJob,
  failSyncJob,
  getSyncJob,
  getTradesByUser,
  insertTradesBatch,
  replaceUserPositions,
  startSyncJob,
} from "@/lib/db/queries";
import type { TradeRow } from "@/lib/db/schema";

const MAX_TX = 1000;

// Full sync for a wallet: fetch → parse → enrich with SOL/USD → insert (dedup) →
// recompute positions. Updates sync_jobs status throughout so the UI can show progress.
export async function syncWallet(
  userId: string,
  wallet: string,
): Promise<{ inserted: number }> {
  const existing = await getSyncJob(wallet);
  await startSyncJob(wallet);

  try {
    const txs = await fetchRecentTransactions(wallet, MAX_TX);
    const parsed = txs
      .map((tx) => parseSwap(tx, wallet))
      .filter((t): t is ParsedTrade => t !== null);

    // Enrich each trade with SOL/USD on its block date (fetched once per date, cached).
    const dates = [...new Set(parsed.map((p) => p.block_time.slice(0, 10)))];
    const priceByDate = new Map<string, number | null>();
    for (const date of dates) {
      priceByDate.set(date, await getSolPriceUsdOnDate(date));
    }

    // Resolve symbols for the asset legs (parser only knows SOL/USDC/USDT).
    const assetMints = parsed.flatMap((p) => [p.token_in_mint, p.token_out_mint]);
    const symbols = await resolveTokenSymbols(assetMints).catch(
      () => new Map<string, string | null>(),
    );

    const rows: Omit<
      TradeRow,
      "id" | "created_at" | "note_id" | "template_id" | "has_note"
    >[] = parsed.map((p) => {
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

    const inserted = await insertTradesBatch(rows);

    // Recompute positions from all of the user's trades.
    const allTrades = await getTradesByUser(userId);
    await replaceUserPositions(userId, aggregatePositions(allTrades));

    const newest = txs[0]?.signature ?? existing?.last_signature ?? null;
    await completeSyncJob(wallet, newest, new Date().toISOString());
    return { inserted };
  } catch (error) {
    await failSyncJob(wallet);
    throw error;
  }
}
