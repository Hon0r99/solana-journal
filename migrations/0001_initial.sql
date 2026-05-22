-- 0001_initial.sql — initial schema for Solana Trading Journal.
-- Cloudflare D1 (SQLite). Apply with `pnpm db:migrate:local` / `pnpm db:migrate:remote`.
-- Timestamps are stored as ISO-8601 TEXT (UTC). Numeric token amounts/prices are
-- stored as TEXT to preserve precision (SQLite REAL is a float; avoid for money).

CREATE TABLE users (
  id                    TEXT PRIMARY KEY,
  email                 TEXT NOT NULL UNIQUE,
  wallet_address        TEXT NOT NULL,
  subscription_status   TEXT NOT NULL DEFAULT 'trial'
                          CHECK (subscription_status IN ('trial', 'active', 'cancelled', 'expired')),
  subscription_type     TEXT
                          CHECK (subscription_type IN ('monthly', 'lifetime')),
  stripe_customer_id    TEXT,
  trial_ends_at         TEXT NOT NULL,
  subscription_ends_at  TEXT,
  created_at            TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at            TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE magic_links (
  id          TEXT PRIMARY KEY,
  email       TEXT NOT NULL,
  token       TEXT NOT NULL,            -- hashed
  expires_at  TEXT NOT NULL,            -- 15 min from creation
  used_at     TEXT,
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX idx_magic_links_token ON magic_links (token);
CREATE INDEX idx_magic_links_email ON magic_links (email);

CREATE TABLE sessions (
  id          TEXT PRIMARY KEY,
  user_id     TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  token       TEXT NOT NULL,            -- hashed, stored in httpOnly cookie
  expires_at  TEXT NOT NULL,            -- 30 days
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX idx_sessions_token ON sessions (token);
CREATE INDEX idx_sessions_user_id ON sessions (user_id);

CREATE TABLE trades (
  id                     TEXT PRIMARY KEY,
  user_id                TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  wallet_address         TEXT NOT NULL,
  transaction_signature  TEXT NOT NULL,
  block_time             TEXT NOT NULL,
  dex                    TEXT NOT NULL
                           CHECK (dex IN ('jupiter', 'raydium', 'orca')),
  token_in_mint          TEXT NOT NULL,
  token_in_symbol        TEXT,
  token_in_amount        TEXT NOT NULL,
  token_in_decimals      INTEGER NOT NULL,
  token_out_mint         TEXT NOT NULL,
  token_out_symbol       TEXT,
  token_out_amount       TEXT NOT NULL,
  token_out_decimals     INTEGER NOT NULL,
  sol_price_usd_at_time  TEXT,
  raw_data               TEXT,          -- JSON (raw Helius response)
  note                   TEXT,
  created_at             TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  -- transaction_signature is unique per wallet
  UNIQUE (wallet_address, transaction_signature)
);

CREATE INDEX idx_trades_user_id ON trades (user_id);
CREATE INDEX idx_trades_user_block_time ON trades (user_id, block_time);
CREATE INDEX idx_trades_token_in_mint ON trades (token_in_mint);
CREATE INDEX idx_trades_token_out_mint ON trades (token_out_mint);

CREATE TABLE positions (
  id                     TEXT PRIMARY KEY,
  user_id                TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  token_mint             TEXT NOT NULL,
  token_symbol           TEXT,
  total_bought_amount    TEXT NOT NULL DEFAULT '0',
  total_sold_amount      TEXT NOT NULL DEFAULT '0',
  current_holding        TEXT NOT NULL DEFAULT '0',
  realized_pnl_usd       TEXT NOT NULL DEFAULT '0',
  realized_pnl_sol       TEXT NOT NULL DEFAULT '0',
  average_buy_price_usd  TEXT NOT NULL DEFAULT '0',
  last_calculated_at     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (user_id, token_mint)
);

CREATE INDEX idx_positions_user_id ON positions (user_id);

CREATE TABLE sync_jobs (
  id              TEXT PRIMARY KEY,
  wallet_address  TEXT NOT NULL,
  last_signature  TEXT,                 -- oldest tx signature already parsed
  last_synced_at  TEXT,
  status          TEXT NOT NULL DEFAULT 'pending'
                    CHECK (status IN ('pending', 'syncing', 'completed', 'failed')),
  UNIQUE (wallet_address)
);
