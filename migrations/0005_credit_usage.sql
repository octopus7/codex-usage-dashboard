-- Extend the usage_type constraint while retaining existing IDs and unique keys.
CREATE TABLE codex_usage_with_credit (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  usage_type TEXT NOT NULL CHECK (usage_type IN ('5h', 'week', 'credit')),
  recorded_at INTEGER NOT NULL,
  used_percent REAL NOT NULL CHECK (used_percent >= 0),
  source TEXT NOT NULL DEFAULT 'external',
  external_id TEXT,
  note TEXT,
  metadata_json TEXT,
  created_at INTEGER NOT NULL DEFAULT (unixepoch()),
  updated_at INTEGER NOT NULL DEFAULT (unixepoch()),
  UNIQUE (usage_type, source, external_id)
);

INSERT INTO codex_usage_with_credit SELECT * FROM codex_usage;
DROP TABLE codex_usage;
ALTER TABLE codex_usage_with_credit RENAME TO codex_usage;
CREATE INDEX idx_codex_usage_recorded_at ON codex_usage(recorded_at);
CREATE INDEX idx_codex_usage_type_recorded_at ON codex_usage(usage_type, recorded_at);
