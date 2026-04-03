CREATE TABLE IF NOT EXISTS cue_aggregates (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  cue_id INTEGER NOT NULL,
  response_raw TEXT NOT NULL,
  response_norm TEXT NOT NULL,
  count INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (cue_id) REFERENCES cues(id),
  UNIQUE(cue_id, response_norm)
);

CREATE INDEX IF NOT EXISTS idx_cue_aggregates_cue ON cue_aggregates(cue_id);
CREATE INDEX IF NOT EXISTS idx_cue_aggregates_count ON cue_aggregates(cue_id, count DESC);
