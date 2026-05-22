-- 0004_relax_trade_dex.sql — allow any DEX source on trades.dex.
-- We now parse swaps from balance changes for all DEXes (pump.fun, Meteora, …), so the
-- original CHECK (jupiter/raydium/orca) is too narrow. SQLite can't drop a CHECK in place,
-- so rebuild the table without it. Column order matches 0001 for `INSERT ... SELECT *`.

CREATE TABLE trades_new (
  id                     TEXT PRIMARY KEY,
  user_id                TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  wallet_address         TEXT NOT NULL,
  transaction_signature  TEXT NOT NULL,
  block_time             TEXT NOT NULL,
  dex                    TEXT NOT NULL,
  token_in_mint          TEXT NOT NULL,
  token_in_symbol        TEXT,
  token_in_amount        TEXT NOT NULL,
  token_in_decimals      INTEGER NOT NULL,
  token_out_mint         TEXT NOT NULL,
  token_out_symbol       TEXT,
  token_out_amount       TEXT NOT NULL,
  token_out_decimals     INTEGER NOT NULL,
  sol_price_usd_at_time  TEXT,
  raw_data               TEXT,
  note                   TEXT,
  created_at             TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (wallet_address, transaction_signature)
);

INSERT INTO trades_new SELECT * FROM trades;
DROP TABLE trades;
ALTER TABLE trades_new RENAME TO trades;

CREATE INDEX idx_trades_user_id ON trades (user_id);
CREATE INDEX idx_trades_user_block_time ON trades (user_id, block_time);
CREATE INDEX idx_trades_token_in_mint ON trades (token_in_mint);
CREATE INDEX idx_trades_token_out_mint ON trades (token_out_mint);
