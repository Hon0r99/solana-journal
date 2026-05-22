import { describe, expect, it } from "vitest";
import { rawToNumber } from "./money";

describe("rawToNumber", () => {
  it("scales a raw base-unit integer by its decimals", () => {
    expect(rawToNumber("1000000000", 9)).toBeCloseTo(1); // 1 SOL
    expect(rawToNumber("10000000", 5)).toBeCloseTo(100); // 100 BONK
  });

  it("treats decimals <= 0 as a plain integer", () => {
    expect(rawToNumber("42", 0)).toBe(42);
  });

  it("handles negative amounts (balance decreases)", () => {
    expect(rawToNumber("-1500000", 6)).toBeCloseTo(-1.5);
  });

  it("pads when the raw string is shorter than decimals", () => {
    expect(rawToNumber("5", 6)).toBeCloseTo(0.000005);
  });

  it("does not lose precision on amounts beyond Number's safe integer range", () => {
    // raw exceeds Number.MAX_SAFE_INTEGER (~9e15); a naive Number(raw)/10**d would drift.
    expect(rawToNumber("10000000000000000000", 9)).toBe(10000000000);
  });
});
