// Numeric helpers for the raw base-unit integer strings we store in D1.
//
// PnL math uses JavaScript `number` (f64): values are for reporting, not on-chain
// settlement, so f64's ~15-16 significant digits are plenty. If precision ever matters
// more, swap in a decimal library (see docs/decisions.md).

// Convert a raw base-unit integer string (e.g. "1000000000", decimals 9) to a
// human-readable number (1.0). Splits on the decimal point to avoid BigInt→Number
// overflow for very large amounts.
export function rawToNumber(raw: string, decimals: number): number {
  if (decimals <= 0) return Number(raw);
  const negative = raw.startsWith("-");
  const digits = (negative ? raw.slice(1) : raw).padStart(decimals + 1, "0");
  const intPart = digits.slice(0, digits.length - decimals);
  const fracPart = digits.slice(digits.length - decimals);
  const value = Number(`${intPart}.${fracPart}`);
  return negative ? -value : value;
}
