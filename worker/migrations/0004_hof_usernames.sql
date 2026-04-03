CREATE TABLE IF NOT EXISTS player_names (
  user_id TEXT PRIMARY KEY,
  username TEXT NOT NULL UNIQUE COLLATE NOCASE,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS hof_sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  pending_cue_id INTEGER NOT NULL,
  run_length INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (pending_cue_id) REFERENCES cues(id)
);

CREATE INDEX IF NOT EXISTS idx_hof_sessions_user ON hof_sessions(user_id);

ALTER TABLE streaks ADD COLUMN hof_best_run INTEGER NOT NULL DEFAULT 0;

CREATE INDEX IF NOT EXISTS idx_streaks_hof_best ON streaks(hof_best_run DESC);
