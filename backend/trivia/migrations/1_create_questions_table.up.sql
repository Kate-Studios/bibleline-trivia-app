CREATE TABLE questions (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL,
  prompt TEXT NOT NULL,
  verse_ref TEXT NOT NULL,
  options TEXT, -- JSON array for multiple choice options
  correct_answer TEXT NOT NULL,
  correct_index INTEGER, -- For multiple choice questions
  category TEXT NOT NULL,
  difficulty TEXT NOT NULL,
  xp INTEGER NOT NULL DEFAULT 10,
  explanation TEXT NOT NULL,
  time_limit INTEGER, -- For timed challenges
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_questions_type ON questions(type);
CREATE INDEX idx_questions_difficulty ON questions(difficulty);
CREATE INDEX idx_questions_category ON questions(category);
