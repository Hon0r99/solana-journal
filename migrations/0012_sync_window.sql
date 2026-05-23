-- 0012_sync_window.sql — track how far back a wallet has been synced (in days).
-- Journal pivot: initial sync covers 30 days; the user can extend in 30-day steps up to a
-- 6-month (180-day) cap from /journal. This persists the currently-loaded window so routine
-- recent syncs don't shrink it and the timeline knows whether "Load more" is available.

ALTER TABLE sync_jobs ADD COLUMN window_days INTEGER NOT NULL DEFAULT 30;
