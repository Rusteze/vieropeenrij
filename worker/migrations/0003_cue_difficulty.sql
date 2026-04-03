ALTER TABLE cues ADD COLUMN entropy_score REAL;
ALTER TABLE cues ADD COLUMN top_share REAL;
ALTER TABLE cues ADD COLUMN difficulty_bucket TEXT NOT NULL DEFAULT 'medium';

CREATE INDEX IF NOT EXISTS idx_cues_difficulty_bucket ON cues(difficulty_bucket);
