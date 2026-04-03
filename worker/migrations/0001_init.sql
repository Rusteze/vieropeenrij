CREATE TABLE IF NOT EXISTS cues (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  word TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS responses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  cue_id INTEGER NOT NULL,
  response_raw TEXT NOT NULL,
  response_norm TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  user_id TEXT NOT NULL,
  ip_hash TEXT NOT NULL,
  FOREIGN KEY (cue_id) REFERENCES cues(id)
);

CREATE TABLE IF NOT EXISTS streaks (
  user_id TEXT PRIMARY KEY,
  current_streak INTEGER NOT NULL DEFAULT 0,
  best_streak INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_cues_word ON cues(word);
CREATE INDEX IF NOT EXISTS idx_responses_cue_id ON responses(cue_id);
CREATE INDEX IF NOT EXISTS idx_responses_user_cue_date ON responses(user_id, cue_id, created_at);
CREATE INDEX IF NOT EXISTS idx_responses_norm ON responses(response_norm);
CREATE INDEX IF NOT EXISTS idx_streaks_best ON streaks(best_streak DESC);
