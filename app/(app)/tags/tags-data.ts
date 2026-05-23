// Per-tag analytics, computed on read. A tag applies to a trade when that trade's note
// carries the tag. Realized P/L per trade comes from aggregateRealizedSells (only closed
// sells contribute), so win rate/average are over *closed* trades.
import type { TagRow, TradeNoteRow, TradeRow } from "@/lib/db/schema";
import type { NoteTagLink } from "@/lib/db/queries";
import { aggregateRealizedSells } from "@/lib/pnl/aggregator";

export interface TagStat {
  id: string;
  name: string;
  color: string | null;
  tradeCount: number; // trades carrying this tag
  closedCount: number; // of those, ones with realized P/L
  wins: number;
  pnlUsd: number;
}

export interface OverallStats {
  avgPerClosed: number;
  winRate: number;
  closedCount: number;
}

// trade id → realized P/L (only for trades that closed a position).
export function pnlByTradeId(trades: TradeRow[]): Map<string, number> {
  const bySig = new Map<string, number>();
  for (const s of aggregateRealizedSells(trades)) {
    if (s.signature) bySig.set(s.signature, s.pnlUsd);
  }
  const byId = new Map<string, number>();
  for (const t of trades) {
    const p = bySig.get(t.transaction_signature);
    if (p !== undefined) byId.set(t.id, p);
  }
  return byId;
}

export function overallStats(pnlById: Map<string, number>): OverallStats {
  const values = [...pnlById.values()];
  const closedCount = values.length;
  const total = values.reduce((sum, v) => sum + v, 0);
  const wins = values.filter((v) => v > 0).length;
  return {
    avgPerClosed: closedCount ? total / closedCount : 0,
    winRate: closedCount ? wins / closedCount : 0,
    closedCount,
  };
}

export function buildTagStats(
  tags: TagRow[],
  notes: TradeNoteRow[],
  links: NoteTagLink[],
  pnlById: Map<string, number>,
): TagStat[] {
  const noteToTrade = new Map(notes.map((n) => [n.id, n.trade_id]));
  const tradesByTag = new Map<string, Set<string>>();
  for (const link of links) {
    const tradeId = noteToTrade.get(link.note_id);
    if (!tradeId) continue;
    const set = tradesByTag.get(link.tag_id) ?? new Set<string>();
    set.add(tradeId);
    tradesByTag.set(link.tag_id, set);
  }

  return tags.map((tag) => {
    const ids = tradesByTag.get(tag.id) ?? new Set<string>();
    let pnlUsd = 0;
    let closedCount = 0;
    let wins = 0;
    for (const id of ids) {
      const p = pnlById.get(id);
      if (p !== undefined) {
        pnlUsd += p;
        closedCount++;
        if (p > 0) wins++;
      }
    }
    return {
      id: tag.id,
      name: tag.name,
      color: tag.color,
      tradeCount: ids.size,
      closedCount,
      wins,
      pnlUsd,
    };
  });
}

export type TagSort = "most_used" | "highest_pnl" | "lowest_pnl" | "recent";

export function sortTagStats(
  stats: TagStat[],
  sort: TagSort,
  order: Map<string, number>, // tag id → original index (for "recent", tags come pre-sorted)
): TagStat[] {
  const sorted = [...stats];
  switch (sort) {
    case "highest_pnl":
      sorted.sort((a, b) => b.pnlUsd - a.pnlUsd);
      break;
    case "lowest_pnl":
      sorted.sort((a, b) => a.pnlUsd - b.pnlUsd);
      break;
    case "recent":
      sorted.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
      break;
    default:
      sorted.sort((a, b) => b.tradeCount - a.tradeCount);
  }
  return sorted;
}
