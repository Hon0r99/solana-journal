-- 0016_sync_cursor.sql — resumable, chunked wallet sync.
-- The full one-shot sync exceeded the Cloudflare free-plan limits (10ms CPU + 50 subrequests
-- per request) for active wallets. Sync is now done one Helius page per request, driven by the
-- client. `cursor` holds the pagination `before` signature for the next backfill page; it's
-- NULL when no backfill is in progress (idle or completed).
ALTER TABLE sync_jobs ADD COLUMN cursor TEXT;
