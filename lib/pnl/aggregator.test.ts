import { describe, expect, it } from "vitest";
import {
  aggregatePositions,
  aggregateRealizedSells,
  tradeToAssetEvent,
} from "./aggregator";
import { MINTS } from "@/lib/constants";
import type { TradeRow } from "@/lib/db/schema";

const BONK = "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263";
const WIF = "EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm";

function makeTrade(overrides: Partial<TradeRow>): TradeRow {
  return {
    id: "id",
    user_id: "user",
    wallet_address: "wallet",
    transaction_signature: "sig",
    block_time: "2024-01-01T00:00:00.000Z",
    dex: "jupiter",
    token_in_mint: MINTS.SOL,
    token_in_symbol: "SOL",
    token_in_amount: "1000000000", // 1 SOL
    token_in_decimals: 9,
    token_out_mint: BONK,
    token_out_symbol: null,
    token_out_amount: "10000000", // 100 BONK (5 decimals)
    token_out_decimals: 5,
    sol_price_usd_at_time: "20",
    raw_data: null,
    note: null,
    note_id: null,
    template_id: null,
    has_note: 0,
    created_at: "2024-01-01T00:00:00.000Z",
    ...overrides,
  };
}

describe("tradeToAssetEvent", () => {
  it("values a SOL-paired buy", () => {
    const ae = tradeToAssetEvent(makeTrade({}));
    expect(ae?.mint).toBe(BONK);
    expect(ae?.event.type).toBe("buy");
    expect(ae?.event.amount).toBeCloseTo(100);
    expect(ae?.event.costUsd).toBeCloseTo(20); // 1 SOL * $20
    expect(ae?.event.costSol).toBeCloseTo(1);
  });

  it("values a stablecoin-paired buy (USDC ≈ $1)", () => {
    const ae = tradeToAssetEvent(
      makeTrade({
        token_in_mint: MINTS.USDC,
        token_in_symbol: "USDC",
        token_in_amount: "10000000", // 10 USDC (6 decimals)
        token_in_decimals: 6,
        sol_price_usd_at_time: "20",
      }),
    );
    expect(ae?.event.costUsd).toBeCloseTo(10);
    expect(ae?.event.costSol).toBeCloseTo(0.5); // $10 / $20
  });

  it("returns null for a quote-to-quote conversion (SOL -> USDC)", () => {
    const ae = tradeToAssetEvent(
      makeTrade({
        token_out_mint: MINTS.USDC,
        token_out_symbol: "USDC",
        token_out_amount: "20000000",
        token_out_decimals: 6,
      }),
    );
    expect(ae).toBeNull();
  });

  it("yields zero USD for a SOL-paired trade when the SOL price is missing", () => {
    // Price enrichment can fail at sync time, leaving sol_price_usd_at_time null.
    const ae = tradeToAssetEvent(makeTrade({ sol_price_usd_at_time: null }));
    expect(ae?.event.costUsd).toBe(0);
    expect(ae?.event.costSol).toBeCloseTo(1); // SOL leg is still valued in SOL
  });

  it("yields zero SOL for a stablecoin trade when the SOL price is missing", () => {
    const ae = tradeToAssetEvent(
      makeTrade({
        token_in_mint: MINTS.USDC,
        token_in_symbol: "USDC",
        token_in_amount: "10000000", // 10 USDC (6 decimals)
        token_in_decimals: 6,
        sol_price_usd_at_time: null,
      }),
    );
    expect(ae?.event.costUsd).toBeCloseTo(10); // stablecoin ≈ $1
    expect(ae?.event.costSol).toBe(0); // no NaN, no divide-by-zero
  });
});

describe("aggregatePositions", () => {
  it("computes realized PnL across a SOL-paired buy and sell", () => {
    const trades: TradeRow[] = [
      makeTrade({ block_time: "2024-01-01T00:00:00.000Z" }), // buy 100 BONK for 1 SOL @ $20
      makeTrade({
        // sell 100 BONK for 2 SOL @ $25
        block_time: "2024-02-01T00:00:00.000Z",
        token_in_mint: BONK,
        token_in_symbol: null,
        token_in_amount: "10000000",
        token_in_decimals: 5,
        token_out_mint: MINTS.SOL,
        token_out_symbol: "SOL",
        token_out_amount: "2000000000",
        token_out_decimals: 9,
        sol_price_usd_at_time: "25",
      }),
    ];

    const positions = aggregatePositions(trades);
    expect(positions).toHaveLength(1);
    const p = positions[0];
    expect(p.token_mint).toBe(BONK);
    expect(p.realized_pnl_usd).toBeCloseTo(30); // $50 - $20
    expect(p.realized_pnl_sol).toBeCloseTo(1); // 2 - 1
    expect(p.current_holding).toBeCloseTo(0);
    expect(p.total_bought_amount).toBeCloseTo(100);
    expect(p.total_sold_amount).toBeCloseTo(100);
  });

  it("groups trades by token mint", () => {
    const trades: TradeRow[] = [
      makeTrade({ token_out_mint: BONK }),
      makeTrade({ token_out_mint: WIF }),
    ];
    const positions = aggregatePositions(trades);
    expect(positions.map((p) => p.token_mint).sort()).toEqual([BONK, WIF].sort());
  });
});

describe("aggregateRealizedSells", () => {
  it("returns one realized entry per covered sell with its token + signature", () => {
    const trades: TradeRow[] = [
      makeTrade({ transaction_signature: "buy1" }), // buy 100 BONK for 1 SOL @ $20
      makeTrade({
        transaction_signature: "sell1",
        block_time: "2024-02-01T00:00:00.000Z",
        token_in_mint: BONK,
        token_in_symbol: null,
        token_in_amount: "10000000", // 100 BONK
        token_in_decimals: 5,
        token_out_mint: MINTS.SOL,
        token_out_symbol: "SOL",
        token_out_amount: "2000000000", // 2 SOL
        token_out_decimals: 9,
        sol_price_usd_at_time: "25",
      }),
    ];

    const sells = aggregateRealizedSells(trades);
    expect(sells).toHaveLength(1);
    expect(sells[0].signature).toBe("sell1");
    expect(sells[0].mint).toBe(BONK);
    expect(sells[0].pnlUsd).toBeCloseTo(30); // $50 - $20
  });

  it("excludes pure buys (no realized sells)", () => {
    expect(aggregateRealizedSells([makeTrade({})])).toHaveLength(0);
  });
});
