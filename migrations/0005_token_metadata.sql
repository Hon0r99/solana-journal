-- 0005_token_metadata.sql — cache token symbol/name by mint (from Jupiter token search).
-- Symbols rarely change, so this is a permanent cache: one lookup per new mint, ever.

CREATE TABLE token_metadata (
  mint        TEXT PRIMARY KEY,
  symbol      TEXT,
  name        TEXT,
  fetched_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
