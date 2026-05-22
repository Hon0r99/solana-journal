-- 0002_helius_cache.sql — cache Helius enhanced-transactions responses.
-- Every page is cached >=24h and keyed by wallet + pagination cursor, so we never call
-- Helius for the same wallet+range twice. The first page uses '' as the cursor (SQLite
-- treats NULLs as distinct in a UNIQUE index, so we avoid NULL here).

CREATE TABLE helius_tx_cache (
  id                TEXT PRIMARY KEY,
  wallet_address    TEXT NOT NULL,
  before_signature  TEXT NOT NULL DEFAULT '',   -- pagination cursor; '' = first page
  payload           TEXT NOT NULL,              -- JSON array of enhanced transactions
  fetched_at        TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE UNIQUE INDEX idx_helius_cache_key
  ON helius_tx_cache (wallet_address, before_signature);
