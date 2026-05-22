import type { TradeRow } from "@/lib/db/schema";
import { MINTS, QUOTE_MINTS } from "@/lib/constants";
import { rawToNumber } from "@/lib/money";
import { calculateFifo, type FifoEvent } from "./fifo";

// Computed position for a single token mint (numbers; Phase 4 serializes to TEXT on upsert).
export interface PositionInput {
  token_mint: string;
  token_symbol: string | null;
  total_bought_amount: number;
  total_sold_amount: number;
  current_holding: number;
  realized_pnl_usd: number;
  realized_pnl_sol: number;
  average_buy_price_usd: number;
}

// Realized PnL for a single sell trade, with its token + timing.
export interface RealizedSell {
  signature: string | null;
  mint: string;
  symbol: string | null;
  timestamp: string;
  amount: number;
  pnlUsd: number;
  pnlSol: number;
}

export interface AssetEvent {
  mint: string;
  symbol: string | null;
  event: FifoEvent;
}

// Map a trade to a buy/sell event for its asset leg (the non-quote token), valuing the
// quote leg in USD and SOL. Returns null for quote-to-quote conversions (no asset).
export function tradeToAssetEvent(trade: TradeRow): AssetEvent | null {
  const inIsQuote = QUOTE_MINTS.has(trade.token_in_mint);
  const outIsQuote = QUOTE_MINTS.has(trade.token_out_mint);
  if (inIsQuote === outIsQuote) return null; // both quote (conversion) or neither (filtered upstream)

  const solPriceUsd = trade.sol_price_usd_at_time
    ? Number(trade.sol_price_usd_at_time)
    : 0;

  if (inIsQuote) {
    // BUY the asset (token_out) using the quote (token_in)
    const amount = rawToNumber(trade.token_out_amount, trade.token_out_decimals);
    const { usd, sol } = valueQuote(
      trade.token_in_mint,
      trade.token_in_amount,
      trade.token_in_decimals,
      solPriceUsd,
    );
    return {
      mint: trade.token_out_mint,
      symbol: trade.token_out_symbol,
      event: {
        type: "buy",
        amount,
        costUsd: usd,
        costSol: sol,
        timestamp: trade.block_time,
        ref: trade.transaction_signature,
      },
    };
  }

  // SELL the asset (token_in) for the quote (token_out)
  const amount = rawToNumber(trade.token_in_amount, trade.token_in_decimals);
  const { usd, sol } = valueQuote(
    trade.token_out_mint,
    trade.token_out_amount,
    trade.token_out_decimals,
    solPriceUsd,
  );
  return {
    mint: trade.token_in_mint,
    symbol: trade.token_in_symbol,
    event: {
      type: "sell",
      amount,
      costUsd: usd,
      costSol: sol,
      timestamp: trade.block_time,
      ref: trade.transaction_signature,
    },
  };
}

// Value a quote leg. SOL legs need the SOL/USD price for USD; stablecoin legs are ~$1
// and need it only to express the value in SOL.
function valueQuote(
  mint: string,
  rawAmount: string,
  decimals: number,
  solPriceUsd: number,
): { usd: number; sol: number } {
  if (mint === MINTS.SOL) {
    const sol = rawToNumber(rawAmount, decimals);
    return { sol, usd: sol * solPriceUsd };
  }
  const usd = rawToNumber(rawAmount, decimals); // stablecoin ≈ $1
  const sol = solPriceUsd > 0 ? usd / solPriceUsd : 0;
  return { usd, sol };
}

// Group trades into FIFO events keyed by asset mint.
function groupAssetEvents(
  trades: TradeRow[],
): Map<string, { symbol: string | null; events: FifoEvent[] }> {
  const byMint = new Map<string, { symbol: string | null; events: FifoEvent[] }>();
  for (const trade of trades) {
    const assetEvent = tradeToAssetEvent(trade);
    if (!assetEvent) continue;
    const entry = byMint.get(assetEvent.mint) ?? { symbol: assetEvent.symbol, events: [] };
    entry.events.push(assetEvent.event);
    if (!entry.symbol && assetEvent.symbol) entry.symbol = assetEvent.symbol;
    byMint.set(assetEvent.mint, entry);
  }
  return byMint;
}

// Group trades by asset mint, run FIFO per mint, and produce position rows.
export function aggregatePositions(trades: TradeRow[]): PositionInput[] {
  const positions: PositionInput[] = [];
  for (const [mint, { symbol, events }] of groupAssetEvents(trades)) {
    const result = calculateFifo(events);
    positions.push({
      token_mint: mint,
      token_symbol: symbol,
      total_bought_amount: result.totalBought,
      total_sold_amount: result.totalSold,
      current_holding: result.currentHolding,
      realized_pnl_usd: result.realizedPnlUsd,
      realized_pnl_sol: result.realizedPnlSol,
      average_buy_price_usd: result.averageBuyPriceUsd,
    });
  }
  return positions;
}

// Realized PnL per sell trade across all of a user's trades (for win rate, best/worst,
// and the PnL-over-time chart).
export function aggregateRealizedSells(trades: TradeRow[]): RealizedSell[] {
  const out: RealizedSell[] = [];
  for (const [mint, { symbol, events }] of groupAssetEvents(trades)) {
    for (const sell of calculateFifo(events).realizedSells) {
      out.push({
        signature: sell.ref ?? null,
        mint,
        symbol,
        timestamp: sell.timestamp,
        amount: sell.amount,
        pnlUsd: sell.pnlUsd,
        pnlSol: sell.pnlSol,
      });
    }
  }
  return out;
}
