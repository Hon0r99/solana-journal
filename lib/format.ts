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

// "12.5 SOL" / "1,000 BONK" / "1,000 7xKX…AsU" — a single swap leg.
export function formatLeg(
  symbol: string | null,
  mint: string,
  amount: string,
  decimals: number,
): string {
  return `${formatAmount(rawToNumber(amount, decimals))} ${symbol ?? shortenAddress(mint)}`;
}
