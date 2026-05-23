-- 0015_restore_user_journal_columns.sql — fix a regression from 0014.
-- 0014 rebuilt the users table from the 0001 column set and inadvertently omitted the
-- journal columns added in 0009 (trading_style, onboarding_completed_at), breaking
-- onboarding ("no such column: trading_style"). Re-add them with their original
-- definitions. Existing rows get NULL. (Columns land at the end of the table; D1 maps
-- results by name, so order is irrelevant.)

ALTER TABLE users ADD COLUMN trading_style TEXT
  CHECK (trading_style IN
    ('memecoin_sniper', 'swing_trader', 'dca_accumulator', 'news_trader', 'mixed'));
ALTER TABLE users ADD COLUMN onboarding_completed_at TEXT;
