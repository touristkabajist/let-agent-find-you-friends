-- Append-only migration: durable MBTI assessment history.
-- Every assessment (weekly scheduled run, Likert quiz, manual customizer)
-- appends a row; nothing is ever updated or deleted.

CREATE TABLE mbti_history (
  history_id TEXT PRIMARY KEY,
  agent_id TEXT NOT NULL,
  source TEXT NOT NULL, -- scheduled | quiz | custom
  type_code TEXT NOT NULL, -- four-letter MBTI type, e.g. INFP
  result_json TEXT NOT NULL, -- full MbtiResult payload (dimensions, percents, completedAt)
  scheduled_for TEXT, -- Monday 00:00 UTC+8 boundary ISO for scheduled runs, NULL otherwise
  created_at TEXT NOT NULL
);

CREATE INDEX idx_mbti_history_agent ON mbti_history(agent_id, created_at);
