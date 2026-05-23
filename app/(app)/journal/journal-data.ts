// Builds the journal timeline view model from a user's trades + notes. Server-only helper
// (pure given its inputs). Groups trades by day, attaches note preview/tags/template, and
// flags revenge trades. Realized P/L is computed on read via aggregateRealizedSells.
import type { TradeNoteRow, TradeRow } from "@/lib/db/schema";
import { aggregateRealizedSells, tradeToAssetEvent } from "@/lib/pnl/aggregator";
import { QUOTE_MINTS } from "@/lib/constants";
import { rawToNumber } from "@/lib/money";
import { detectRevengeTrades, type RevengeInput } from "@/lib/notes/revenge";
import { notePreview, parseNoteData } from "@/lib/notes/serialize";
import { formatCompactAmount, formatLegParts, shortenAddress } from "@/lib/format";

export type TradeSide = "Buy" | "Sell" | "Swap";

export interface JournalTradeVM {
  id: string;
  blockTime: string;
  time: string; // HH:MM (UTC)
  side: TradeSide;
  tokenLabel: string;
  // Swap detail with the asset symbol dropped (it's already the row's token) and the quote
  // symbol kept, e.g. "4.08M → 11.93 SOL". Full precision + both symbols in `swapExact`.
  swap: string;
  swapExact: string;
  dex: string;
  pnlUsd: number | null;
  hasNote: boolean;
  notePreview: string | null;
  templateId: string | null;
  templateName: string | null;
  tags: string[];
  revenge: boolean;
}

export interface JournalDay {
  date: string;
  pnlUsd: number;
  tradeCount: number;
  journaledCount: number;
  trades: JournalTradeVM[];
}

export interface JournalFilters {
  tag?: string; // tag name
  template?: string; // template id
  journaled?: string; // "true" | "false" | ""
  pnl?: string; // "positive" | "negative" | ""
}

function side(t: TradeRow): TradeSide {
  const inQuote = QUOTE_MINTS.has(t.token_in_mint);
  const outQuote = QUOTE_MINTS.has(t.token_out_mint);
  if (inQuote && !outQuote) return "Buy";
  if (!inQuote && outQuote) return "Sell";
  return "Swap";
}

// The non-quote ("asset") token of the trade — what the row is really about.
function assetLabel(t: TradeRow): string {
  const inQuote = QUOTE_MINTS.has(t.token_in_mint);
  const [symbol, mint] = inQuote
    ? [t.token_out_symbol, t.token_out_mint]
    : [t.token_in_symbol, t.token_in_mint];
  return symbol ?? shortenAddress(mint);
}

// Swap detail for a row. The asset (non-quote) leg shows the amount only — its symbol is
// already the row's token label — while the quote leg (SOL/USDC) keeps its symbol. A
// token-to-token swap keeps both. `exact` carries full precision + both symbols for a tooltip.
function buildSwap(t: TradeRow): { compact: string; exact: string } {
  const inQuote = QUOTE_MINTS.has(t.token_in_mint);
  const outQuote = QUOTE_MINTS.has(t.token_out_mint);
  const normal = inQuote !== outQuote; // exactly one quote leg → drop the asset symbol
  const inAmt = formatCompactAmount(rawToNumber(t.token_in_amount, t.token_in_decimals));
  const outAmt = formatCompactAmount(rawToNumber(t.token_out_amount, t.token_out_decimals));
  const inSym = t.token_in_symbol ?? shortenAddress(t.token_in_mint);
  const outSym = t.token_out_symbol ?? shortenAddress(t.token_out_mint);
  const inLabel = normal && !inQuote ? inAmt : `${inAmt} ${inSym}`;
  const outLabel = normal && !outQuote ? outAmt : `${outAmt} ${outSym}`;
  const inFull = formatLegParts(t.token_in_symbol, t.token_in_mint, t.token_in_amount, t.token_in_decimals);
  const outFull = formatLegParts(t.token_out_symbol, t.token_out_mint, t.token_out_amount, t.token_out_decimals);
  return { compact: `${inLabel} → ${outLabel}`, exact: `${inFull.exact} → ${outFull.exact}` };
}

export function buildJournal(
  trades: TradeRow[],
  notes: TradeNoteRow[],
  tagsByNoteId: Map<string, string[]>,
  templateNameById: Map<string, string>,
  filters: JournalFilters,
): JournalDay[] {
  const pnlBySig = new Map<string, number>();
  for (const s of aggregateRealizedSells(trades)) {
    if (s.signature) pnlBySig.set(s.signature, s.pnlUsd);
  }
  const noteByTradeId = new Map(notes.map((n) => [n.trade_id, n]));

  // Revenge detection over the full set: size = quote-leg USD, loss = realized sell P/L < 0.
  const revengeInputs: RevengeInput[] = trades.map((t) => ({
    id: t.id,
    timestamp: t.block_time,
    sizeUsd: tradeToAssetEvent(t)?.event.costUsd ?? 0,
    pnlUsd: pnlBySig.get(t.transaction_signature) ?? null,
  }));
  const revengeIds = detectRevengeTrades(revengeInputs);

  let vms: JournalTradeVM[] = trades.map((t) => {
    const note = noteByTradeId.get(t.id) ?? null;
    const tags = note ? (tagsByNoteId.get(note.id) ?? []) : [];
    const templateId = note?.template_id ?? t.template_id ?? null;
    const swap = buildSwap(t);
    return {
      id: t.id,
      blockTime: t.block_time,
      time: t.block_time.slice(11, 16),
      side: side(t),
      tokenLabel: assetLabel(t),
      swap: swap.compact,
      swapExact: swap.exact,
      dex: t.dex,
      pnlUsd: pnlBySig.get(t.transaction_signature) ?? null,
      hasNote: t.has_note === 1 || Boolean(note),
      notePreview: note
        ? notePreview(parseNoteData(note.pre_trade_data), parseNoteData(note.post_trade_data))
        : null,
      templateId,
      templateName: templateId ? (templateNameById.get(templateId) ?? null) : null,
      tags,
      revenge: revengeIds.has(t.id),
    };
  });

  if (filters.tag) vms = vms.filter((v) => v.tags.includes(filters.tag!));
  if (filters.template) vms = vms.filter((v) => v.templateId === filters.template);
  if (filters.journaled === "true") vms = vms.filter((v) => v.hasNote);
  if (filters.journaled === "false") vms = vms.filter((v) => !v.hasNote);
  if (filters.pnl === "positive") vms = vms.filter((v) => v.pnlUsd != null && v.pnlUsd > 0);
  if (filters.pnl === "negative") vms = vms.filter((v) => v.pnlUsd != null && v.pnlUsd < 0);

  const byDay = new Map<string, JournalTradeVM[]>();
  for (const v of vms) {
    const day = v.blockTime.slice(0, 10);
    const list = byDay.get(day);
    if (list) list.push(v);
    else byDay.set(day, [v]);
  }

  const days: JournalDay[] = [...byDay.entries()].map(([date, dayTrades]) => {
    dayTrades.sort((a, b) => b.blockTime.localeCompare(a.blockTime));
    return {
      date,
      pnlUsd: dayTrades.reduce((sum, t) => sum + (t.pnlUsd ?? 0), 0),
      tradeCount: dayTrades.length,
      journaledCount: dayTrades.filter((t) => t.hasNote).length,
      trades: dayTrades,
    };
  });
  days.sort((a, b) => b.date.localeCompare(a.date));
  return days;
}
