"use server";

import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import {
  completeOnboarding,
  ensureSystemSuggestedTags,
  getTradesByUser,
  setUserTradingStyle,
} from "@/lib/db/queries";
import { aggregateRealizedSells } from "@/lib/pnl/aggregator";
import { SYSTEM_SUGGESTED_TAGS } from "@/lib/notes/system-templates";
import { shortenAddress } from "@/lib/format";
import type { TradingStyle } from "@/lib/db/schema";

const styleSchema = z.enum([
  "memecoin_sniper",
  "swing_trader",
  "dca_accumulator",
  "news_trader",
  "mixed",
]);

// Save the chosen trading style and seed this user's system-suggested tags (idempotent).
export async function saveTradingStyle(
  style: TradingStyle,
): Promise<{ ok: boolean; error?: string }> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Unauthorized" };

  const parsed = styleSchema.safeParse(style);
  if (!parsed.success) return { ok: false, error: "Invalid trading style" };

  await setUserTradingStyle(user.id, parsed.data);
  await ensureSystemSuggestedTags(user.id, SYSTEM_SUGGESTED_TAGS);
  return { ok: true };
}

export interface FirstTrade {
  id: string;
  label: string;
  pnlUsd: number;
}

// The user's largest winning trade so far (for the "journal your first trade" prompt).
export async function getFirstTradeToJournal(): Promise<FirstTrade | null> {
  const user = await getCurrentUser();
  if (!user) return null;

  const trades = await getTradesByUser(user.id);
  const wins = aggregateRealizedSells(trades).filter((s) => s.pnlUsd > 0);
  if (wins.length === 0) return null;

  const best = wins.reduce((a, b) => (b.pnlUsd > a.pnlUsd ? b : a));
  const trade = trades.find((t) => t.transaction_signature === best.signature);
  if (!trade) return null;

  return {
    id: trade.id,
    label: best.symbol ?? shortenAddress(best.mint),
    pnlUsd: best.pnlUsd,
  };
}

export async function finishOnboarding(): Promise<{ ok: boolean }> {
  const user = await getCurrentUser();
  if (!user) return { ok: false };
  await completeOnboarding(user.id);
  return { ok: true };
}
