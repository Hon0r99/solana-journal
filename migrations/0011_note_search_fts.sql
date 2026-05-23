-- 0011_note_search_fts.sql — FTS5 schema for note search. SCHEMA ONLY, UNUSED in this
-- version (search is a Tier 2 feature; see docs/roadmap.md). Setting it up now means Tier 2
-- is just wiring (populate + query), not a migration during a release. D1 supports FTS5.

CREATE VIRTUAL TABLE note_search USING fts5(
  note_id UNINDEXED,   -- the trade_notes.id this row indexes
  content              -- concatenated pre/post answer text + external_link
);
