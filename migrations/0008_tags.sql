-- 0008_tags.sql — per-user tags + the note↔tag join.
-- Tags are per-user (unique name per user). System-suggested tags (planned, fomo, revenge,
-- …) are created per user in app code on onboarding, not seeded here. Deleting a tag drops
-- its join rows only (notes are untouched, via ON DELETE CASCADE on the join).

CREATE TABLE tags (
  id                   TEXT PRIMARY KEY,
  user_id              TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  name                 TEXT NOT NULL,
  color                TEXT,                        -- optional hex color
  is_system_suggested  INTEGER NOT NULL DEFAULT 0,
  created_at           TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (user_id, name)
);

CREATE INDEX idx_tags_user_id ON tags (user_id);

CREATE TABLE trade_note_tags (
  note_id  TEXT NOT NULL REFERENCES trade_notes (id) ON DELETE CASCADE,
  tag_id   TEXT NOT NULL REFERENCES tags (id) ON DELETE CASCADE,
  PRIMARY KEY (note_id, tag_id)
);

CREATE INDEX idx_trade_note_tags_tag_id ON trade_note_tags (tag_id);
