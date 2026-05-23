// System (pre-built) template identity + trading-style helpers. The field definitions live
// in the DB (seeded by migration 0010); here we only keep the stable ids used to match a
// user's trading style to a default template, plus the style/tag lists for the UI.
import type { TradingStyle } from "@/lib/db/schema";

// Stable ids of the seeded system templates (see migrations/0010_seed_system_templates.sql).
export const SYSTEM_TEMPLATE_IDS = {
  memecoin_sniper: "sys_memecoin_snipe",
  swing_trader: "sys_swing_trade",
  dca_accumulator: "sys_dca_accumulator",
  news_trader: "sys_news_play",
} as const;

// One-line, useful descriptions for the 4 system templates (keyed by stable id). Used on the
// templates grid and the dashboard quick-start cards instead of the tautological trading-style
// subtitle ("Memecoin sniper", etc.). See docs/visual-polish-spec.md Fix 1.5.
const SYSTEM_TEMPLATE_DESCRIPTIONS: Record<string, string> = {
  [SYSTEM_TEMPLATE_IDS.dca_accumulator]: "For dollar-cost averaging into long-term positions",
  [SYSTEM_TEMPLATE_IDS.memecoin_sniper]:
    "For early-stage memecoin entries with conviction-based exits",
  [SYSTEM_TEMPLATE_IDS.news_trader]: "For trading around catalysts, partnerships, or breaking news",
  [SYSTEM_TEMPLATE_IDS.swing_trader]: "For multi-day positions with defined entry and exit zones",
};

// Description for a system template, or null for user-created templates (which have none).
export function descriptionForTemplate(id: string): string | null {
  return SYSTEM_TEMPLATE_DESCRIPTIONS[id] ?? null;
}

// The template to default to for a given trading style. Mixed/unknown → Swing Trade.
export function defaultTemplateIdForStyle(style: TradingStyle | null): string {
  switch (style) {
    case "memecoin_sniper":
      return SYSTEM_TEMPLATE_IDS.memecoin_sniper;
    case "swing_trader":
      return SYSTEM_TEMPLATE_IDS.swing_trader;
    case "dca_accumulator":
      return SYSTEM_TEMPLATE_IDS.dca_accumulator;
    case "news_trader":
      return SYSTEM_TEMPLATE_IDS.news_trader;
    default:
      return SYSTEM_TEMPLATE_IDS.swing_trader;
  }
}

// Trading styles for the onboarding picker + settings.
export const TRADING_STYLES: {
  value: TradingStyle;
  label: string;
  description: string;
}[] = [
  {
    value: "memecoin_sniper",
    label: "Memecoin sniper",
    description: "Fast launches and momentum plays",
  },
  {
    value: "swing_trader",
    label: "Swing trader",
    description: "Multi-hour to multi-day setups",
  },
  {
    value: "dca_accumulator",
    label: "DCA / accumulator",
    description: "Building positions over time",
  },
  {
    value: "news_trader",
    label: "News / catalyst trader",
    description: "Trading around events and headlines",
  },
  {
    value: "mixed",
    label: "Mixed / undecided",
    description: "A bit of everything",
  },
];

// Seeded per user on onboarding (idempotent). See ensureSystemSuggestedTags in queries.ts.
export const SYSTEM_SUGGESTED_TAGS = [
  "planned",
  "fomo",
  "revenge",
  "dca",
  "news",
  "signal",
  "panic-sell",
  "diamond-hands",
  "snipe",
  "lesson",
] as const;
