CREATE TABLE questions (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL,
  prompt TEXT NOT NULL,
  verse_ref TEXT NOT NULL,
  options TEXT, -- JSON array for multiple choice/true false
  correct_answer TEXT NOT NULL,
  correct_index INTEGER,
  category TEXT NOT NULL,
  difficulty TEXT NOT NULL,
  xp INTEGER NOT NULL,
  explanation TEXT NOT NULL,
  time_limit INTEGER
);

CREATE INDEX idx_questions_type ON questions(type);
CREATE INDEX idx_questions_difficulty ON questions(difficulty);
CREATE INDEX idx_questions_category ON questions(category);
