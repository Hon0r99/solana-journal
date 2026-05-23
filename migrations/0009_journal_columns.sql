-- 0009_journal_columns.sql — add journal columns to users and trades.
-- Runs after the new tables exist so the FK references resolve. SQLite allows ADD COLUMN
-- with a REFERENCES clause as long as the default is NULL. Existing rows get null/0.

ALTER TABLE users ADD COLUMN trading_style TEXT
  CHECK (trading_style IN
    ('memecoin_sniper', 'swing_trader', 'dca_accumulator', 'news_trader', 'mixed'));
ALTER TABLE users ADD COLUMN onboarding_completed_at TEXT;

ALTER TABLE trades ADD COLUMN note_id     TEXT REFERENCES trade_notes (id) ON DELETE SET NULL;
ALTER TABLE trades ADD COLUMN template_id TEXT REFERENCES templates (id)  ON DELETE SET NULL;
ALTER TABLE trades ADD COLUMN has_note    INTEGER NOT NULL DEFAULT 0;  -- denormalized flag

CREATE INDEX idx_trades_user_has_note ON trades (user_id, has_note);
