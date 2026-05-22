import { describe, expect, it } from "vitest";
import { parseSwap } from "./parser";
import { DECIMALS, MINTS } from "@/lib/constants";
import type { HeliusTransaction } from "./types";

const WALLET = "9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM";
const BONK = "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263";
const RANDOM = "4k3Dyjzvzp8eMZWUXbBCjEvwSkkk59S5iCNLY3QrkX6R";

function tokenLeg(mint: string, tokenAmount: string, decimals: number) {
  return {
    userAccount: WALLET,
    tokenAccount: "tokenAccount",
    mint,
    rawTokenAmount: { tokenAmount, decimals },
  };
}

function baseTx(overrides: Partial<HeliusTransaction>): HeliusTransaction {
  return {
    signature: "sig1",
    timestamp: 1700000000,
    type: "SWAP",
    source: "JUPITER",
    transactionError: null,
    events: {},
    ...overrides,
  };
}

describe("parseSwap", () => {
  it("parses a SOL -> token buy", () => {
    const t = parseSwap(
      baseTx({
        events: {
          swap: {
            nativeInput: { account: WALLET, amount: "1000000000" }, // 1 SOL
            tokenOutputs: [tokenLeg(BONK, "5000000", 5)],
          },
        },
      }),
      WALLET,
    );

    expect(t).not.toBeNull();
    expect(t?.token_in_mint).toBe(MINTS.SOL);
    expect(t?.token_in_amount).toBe("1000000000");
    expect(t?.token_in_decimals).toBe(DECIMALS.SOL);
    expect(t?.token_in_symbol).toBe("SOL");
    expect(t?.token_out_mint).toBe(BONK);
    expect(t?.token_out_amount).toBe("5000000");
    expect(t?.token_out_decimals).toBe(5);
    expect(t?.token_out_symbol).toBeNull();
    expect(t?.dex).toBe("jupiter");
    expect(t?.block_time).toBe(new Date(1700000000 * 1000).toISOString());
    expect(t?.sol_price_usd_at_time).toBeNull();
  });

  it("parses a token -> SOL sell", () => {
    const t = parseSwap(
      baseTx({
        source: "RAYDIUM",
        events: {
          swap: {
            tokenInputs: [tokenLeg(BONK, "5000000", 5)],
            nativeOutput: { account: WALLET, amount: "900000000" },
          },
        },
      }),
      WALLET,
    );

    expect(t?.token_in_mint).toBe(BONK);
    expect(t?.token_out_mint).toBe(MINTS.SOL);
    expect(t?.token_out_amount).toBe("900000000");
    expect(t?.dex).toBe("raydium");
  });

  it("parses a USDC -> token swap (stablecoin-paired)", () => {
    const t = parseSwap(
      baseTx({
        source: "ORCA",
        events: {
          swap: {
            tokenInputs: [tokenLeg(MINTS.USDC, "10000000", 6)],
            tokenOutputs: [tokenLeg(BONK, "5000000", 5)],
          },
        },
      }),
      WALLET,
    );

    expect(t).not.toBeNull();
    expect(t?.token_in_symbol).toBe("USDC");
    expect(t?.token_out_mint).toBe(BONK);
    expect(t?.dex).toBe("orca");
  });

  it("skips token-to-token swaps with no quote leg (deferred to v1.1)", () => {
    const t = parseSwap(
      baseTx({
        events: {
          swap: {
            tokenInputs: [tokenLeg(BONK, "1", 5)],
            tokenOutputs: [tokenLeg(RANDOM, "1", 6)],
          },
        },
      }),
      WALLET,
    );
    expect(t).toBeNull();
  });

  it("ignores failed transactions", () => {
    const t = parseSwap(
      baseTx({
        transactionError: { InstructionError: [0, "Custom"] },
        events: {
          swap: {
            nativeInput: { account: WALLET, amount: "1000000000" },
            tokenOutputs: [tokenLeg(BONK, "1", 5)],
          },
        },
      }),
      WALLET,
    );
    expect(t).toBeNull();
  });

  it("skips unsupported DEX sources", () => {
    const t = parseSwap(
      baseTx({
        source: "PUMP_FUN",
        events: {
          swap: {
            nativeInput: { account: WALLET, amount: "1000000000" },
            tokenOutputs: [tokenLeg(BONK, "1", 5)],
          },
        },
      }),
      WALLET,
    );
    expect(t).toBeNull();
  });

  it("returns null for non-swap transactions", () => {
    expect(parseSwap(baseTx({ type: "TRANSFER", events: {} }), WALLET)).toBeNull();
  });

  it("skips ambiguous multi-input swaps", () => {
    const t = parseSwap(
      baseTx({
        events: {
          swap: {
            tokenInputs: [tokenLeg(MINTS.USDC, "1", 6), tokenLeg(BONK, "1", 5)],
            tokenOutputs: [tokenLeg(RANDOM, "1", 6)],
          },
        },
      }),
      WALLET,
    );
    expect(t).toBeNull();
  });

  it("skips a leg that mixes native SOL and a token (ambiguous)", () => {
    const t = parseSwap(
      baseTx({
        events: {
          swap: {
            nativeInput: { account: WALLET, amount: "1000000000" },
            tokenInputs: [tokenLeg(BONK, "1", 5)], // native + token in one leg
            tokenOutputs: [tokenLeg(MINTS.USDC, "1", 6)],
          },
        },
      }),
      WALLET,
    );
    expect(t).toBeNull();
  });

  it("treats a zero-amount native leg as no native (unresolvable input)", () => {
    const t = parseSwap(
      baseTx({
        events: {
          swap: {
            nativeInput: { account: WALLET, amount: "0" },
            tokenOutputs: [tokenLeg(BONK, "1", 5)],
          },
        },
      }),
      WALLET,
    );
    expect(t).toBeNull();
  });
});
