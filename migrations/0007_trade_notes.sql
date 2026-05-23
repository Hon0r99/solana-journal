-- 0007_trade_notes.sql — the structured note attached to a trade (the central artifact).
-- One note per trade (trade_id UNIQUE). Answers are stored as JSON keyed by field id,
-- split into pre/post sections — not a column per field, so templates can evolve freely.
-- Deleting the template a note used sets template_id NULL (the note survives).

CREATE TABLE trade_notes (
  id               TEXT PRIMARY KEY,
  user_id          TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  trade_id         TEXT NOT NULL UNIQUE REFERENCES trades (id) ON DELETE CASCADE,
  template_id      TEXT REFERENCES templates (id) ON DELETE SET NULL,
  pre_trade_data   TEXT NOT NULL DEFAULT '{}',  -- JSON, answers keyed by field id
  post_trade_data  TEXT NOT NULL DEFAULT '{}',  -- JSON, answers keyed by field id
  screenshot_url   TEXT,                         -- R2 URL, optional
  external_link    TEXT,                         -- link to news/tweet, optional
  created_at       TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at       TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX idx_trade_notes_user_id ON trade_notes (user_id);
