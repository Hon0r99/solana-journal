-- 0006_templates.sql — note templates (system pre-built + user-created).
-- Journal pivot. A template defines a note form via the `fields` JSON array (one entry per
-- field: id/label/type/section/options/...). System templates have user_id = NULL and
-- is_system = 1, are visible to all users, and are immutable (editing forks a user copy).
-- Booleans are stored as INTEGER 0/1 (SQLite has no boolean type).

CREATE TABLE templates (
  id             TEXT PRIMARY KEY,
  user_id        TEXT REFERENCES users (id) ON DELETE CASCADE,  -- NULL = system template
  name           TEXT NOT NULL,
  trading_style  TEXT,                       -- associated style, nullable
  is_system      INTEGER NOT NULL DEFAULT 0, -- 1 for the pre-built templates
  fields         TEXT NOT NULL DEFAULT '[]', -- JSON array of field definitions
  created_at     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX idx_templates_user_id ON templates (user_id);
