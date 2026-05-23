// Row types mirroring migrations/0001_initial.sql.
// Numeric token amounts/prices are stored as TEXT in SQLite to preserve precision;
// parse to a decimal/bigint type at the edge where you do math.

// "beta": full access during the closed beta — no trial countdown, no Stripe billing.
export type SubscriptionStatus = "trial" | "active" | "cancelled" | "expired" | "beta";
export type SubscriptionType = "monthly" | "lifetime";
export type TradingStyle =
  | "memecoin_sniper"
  | "swing_trader"
  | "dca_accumulator"
  | "news_trader"
  | "mixed";
// Normalized DEX label. Known values get autocomplete; any source string is allowed
// (the `dex` column dropped its CHECK in migration 0004 to support all DEXes).
export type Dex =
  | "jupiter"
  | "raydium"
  | "orca"
  | "pumpfun"
  | "meteora"
  | "phoenix"
  | (string & {});
export type SyncStatus = "pending" | "syncing" | "completed" | "failed";

export interface UserRow {
  id: string;
  email: string;
  wallet_address: string;
  subscription_status: SubscriptionStatus;
  subscription_type: SubscriptionType | null;
  stripe_customer_id: string | null;
  trial_ends_at: string;
  subscription_ends_at: string | null;
  trading_style: TradingStyle | null;
  onboarding_completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface MagicLinkRow {
  id: string;
  email: string;
  token: string;
  expires_at: string;
  used_at: string | null;
  created_at: string;
}

export interface SessionRow {
  id: string;
  user_id: string;
  token: string;
  expires_at: string;
  created_at: string;
}

export interface TradeRow {
  id: string;
  user_id: string;
  wallet_address: string;
  transaction_signature: string;
  block_time: string;
  dex: Dex;
  token_in_mint: string;
  token_in_symbol: string | null;
  token_in_amount: string;
  token_in_decimals: number;
  token_out_mint: string;
  token_out_symbol: string | null;
  token_out_amount: string;
  token_out_decimals: number;
  sol_price_usd_at_time: string | null;
  raw_data: string | null;
  // Legacy free-text note from the tracker MVP. Superseded by trade_notes (structured),
  // kept for backward compatibility. New writes go through trade_notes.
  note: string | null;
  // Journal pivot (denormalized pointers; the structured note lives in trade_notes).
  note_id: string | null;
  template_id: string | null;
  has_note: number; // SQLite boolean: 0 | 1
  created_at: string;
}

export interface PositionRow {
  id: string;
  user_id: string;
  token_mint: string;
  token_symbol: string | null;
  total_bought_amount: string;
  total_sold_amount: string;
  current_holding: string;
  realized_pnl_usd: string;
  realized_pnl_sol: string;
  average_buy_price_usd: string;
  last_calculated_at: string;
}

export interface SyncJobRow {
  id: string;
  wallet_address: string;
  last_signature: string | null;
  last_synced_at: string | null;
  status: SyncStatus;
  window_days: number; // how far back (days) this wallet has been synced; 7..180
  cursor: string | null; // pagination `before` for the next backfill page; NULL when idle/done
}

// --- journal ---

export interface TemplateRow {
  id: string;
  user_id: string | null; // null = system template
  name: string;
  trading_style: TradingStyle | null;
  is_system: number; // SQLite boolean: 0 | 1
  fields: string; // JSON array of TemplateField (see lib/notes/fields.ts)
  created_at: string;
  updated_at: string;
}

export interface TradeNoteRow {
  id: string;
  user_id: string;
  trade_id: string;
  template_id: string | null;
  pre_trade_data: string; // JSON object keyed by field id
  post_trade_data: string; // JSON object keyed by field id
  screenshot_url: string | null;
  external_link: string | null;
  created_at: string;
  updated_at: string;
}

export interface TagRow {
  id: string;
  user_id: string;
  name: string;
  color: string | null;
  is_system_suggested: number; // SQLite boolean: 0 | 1
  created_at: string;
}

export interface TradeNoteTagRow {
  note_id: string;
  tag_id: string;
}
