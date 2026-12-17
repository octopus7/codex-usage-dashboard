ALTER TABLE codex_usage ADD COLUMN balance REAL
  CHECK (balance IS NULL OR (usage_type = 'credit' AND balance BETWEEN 0 AND 62500));
