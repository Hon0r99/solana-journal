-- 0003_sol_price_cache.sql — permanent daily SOL/USD cache (CoinGecko historical).
-- History is immutable, so there's no TTL: once a date is fetched, it's reused forever.

CREATE TABLE sol_price_daily (
  date        TEXT PRIMARY KEY,   -- YYYY-MM-DD (UTC)
  price_usd   TEXT NOT NULL,
  fetched_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
