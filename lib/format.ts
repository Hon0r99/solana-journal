// Display formatting helpers (presentation only — numeric core lives in lib/money.ts).
import { rawToNumber } from "./money";

const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 2,
});

const amount = new Intl.NumberFormat("en-US", { maximumFractionDigits: 4 });

export function formatUsd(value: number): string {
  return usd.format(value);
}

// Signed USD, e.g. "+$12.34" / "-$5.00" / "$0.00".
export function formatSignedUsd(value: number): string {
  const sign = value > 0 ? "+" : value < 0 ? "-" : "";
  return `${sign}${usd.format(Math.abs(value))}`;
}

export function formatSignedSol(value: number): string {
  const sign = value > 0 ? "+" : value < 0 ? "-" : "";
  return `${sign}${Math.abs(value).toFixed(3)} SOL`;
}

export function formatPct(ratio: number): string {
  return `${Math.round(ratio * 100)}%`;
}

export function formatAmount(value: number): string {
  return amount.format(value);
}

// Compact token amount with K/M/B/T suffix (e.g. "4.08M"), for memecoin amounts that can run
// to 10+ digits. Pair with the exact value in a tooltip — see formatLegParts.
export function formatCompactAmount(value: number): string {
  const abs = Math.abs(value);
  const trim = (n: number) =>
    n.toLocaleString("en-US", { maximumFractionDigits: 2 });
  if (abs >= 1e12) return `${trim(value / 1e12)}T`;
  if (abs >= 1e9) return `${trim(value / 1e9)}B`;
  if (abs >= 1e6) return `${trim(value / 1e6)}M`;
  if (abs >= 1e3) return `${trim(value / 1e3)}K`;
  return formatAmount(value);
}

// USD price with extra precision for sub-dollar tokens (e.g. "$0.000021").
export function formatPrice(value: number): string {
  const digits = value !== 0 && Math.abs(value) < 1 ? 6 : 2;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: digits,
  }).format(value);
}

export function shortenAddress(address: string): string {
  return address.length <= 10 ? address : `${address.slice(0, 4)}…${address.slice(-4)}`;
}

// Cap large item counts so they motivate rather than paralyze ("50+", "100+"). Pair with the
// exact value in a tooltip when capped. See docs/visual-polish-spec.md Fix 2.2 / 3.5.
export function displayCount(n: number): string {
  if (n < 50) return String(n);
  if (n < 100) return "50+";
  if (n < 500) return "100+";
  return "500+";
}

// "12.5 SOL" / "1,000 BONK" / "1,000 7xKX…AsU" — a single swap leg.
export function formatLeg(
  symbol: string | null,
  mint: string,
  amount: string,
  decimals: number,
): string {
  return `${formatAmount(rawToNumber(amount, decimals))} ${symbol ?? shortenAddress(mint)}`;
}

// A swap leg in both compact (display) and exact (tooltip) form, so long memecoin amounts
// never overflow the row (design-system invariant #8).
export function formatLegParts(
  symbol: string | null,
  mint: string,
  amount: string,
  decimals: number,
): { compact: string; exact: string } {
  const n = rawToNumber(amount, decimals);
  const label = symbol ?? shortenAddress(mint);
  return { compact: `${formatCompactAmount(n)} ${label}`, exact: `${formatAmount(n)} ${label}` };
}
