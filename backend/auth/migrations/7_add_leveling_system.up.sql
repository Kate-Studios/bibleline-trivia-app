-- Add level column to users table
ALTER TABLE users ADD COLUMN level INTEGER DEFAULT 1;

-- Create level requirements table for soft gates
CREATE TABLE level_requirements (
  level INTEGER PRIMARY KEY,
  xp_required BIGINT NOT NULL,
  time_requirement_hours INTEGER DEFAULT 0,
  required_achievements TEXT[], -- Array of badge IDs required
  required_milestones TEXT[], -- Array of milestone IDs required
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create milestones table
CREATE TABLE milestones (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  type TEXT NOT NULL, -- 'games_played', 'questions_answered', 'streak_days', 'category_mastery', etc.
  target_value INTEGER NOT NULL,
  category TEXT, -- For category-specific milestones
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create user milestones table
CREATE TABLE user_milestones (
  user_id TEXT NOT NULL,
  milestone_id TEXT NOT NULL,
  completed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  PRIMARY KEY (user_id, milestone_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (milestone_id) REFERENCES milestones(id) ON DELETE CASCADE
);

-- Add account creation time tracking for time-based gates
ALTER TABLE users ADD COLUMN account_age_hours INTEGER DEFAULT 0;

-- Function to calculate exponential XP requirement
-- Level 1: 100 XP, Level 2: 250 XP, Level 3: 500 XP, etc.
-- Formula: base_xp * (1.5 ^ (level - 1)) rounded to nearest 50
CREATE OR REPLACE FUNCTION calculate_xp_for_level(target_level INTEGER) 
RETURNS BIGINT AS $$
BEGIN
  IF target_level <= 1 THEN
    RETURN 0;
  END IF;
  RETURN ROUND(100 * POWER(1.5, target_level - 1) / 50) * 50;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Populate level requirements for first 50 levels
INSERT INTO level_requirements (level, xp_required, time_requirement_hours, required_achievements, required_milestones)
SELECT 
  level,
  calculate_xp_for_level(level),
  CASE 
    WHEN level <= 5 THEN 0
    WHEN level <= 10 THEN 2 * level -- 2 hours per level after 5
    WHEN level <= 20 THEN 5 * level -- 5 hours per level after 10
    ELSE 10 * level -- 10 hours per level after 20
  END,
  CASE 
    WHEN level = 5 THEN ARRAY['badge-first-steps']
    WHEN level = 10 THEN ARRAY['badge-first-steps', 'badge-scripture-seeker']
    WHEN level = 15 THEN ARRAY['badge-daily-devotion', 'badge-scripture-scholar']
    WHEN level = 20 THEN ARRAY['badge-consistent-student', 'badge-bible-master']
    WHEN level = 25 THEN ARRAY['badge-devoted-disciple']
    WHEN level = 30 THEN ARRAY['badge-faithful-servant']
    ELSE ARRAY[]::TEXT[]
  END,
  CASE 
    WHEN level = 5 THEN ARRAY['milestone-first-10-games']
    WHEN level = 10 THEN ARRAY['milestone-answer-100-questions']
    WHEN level = 15 THEN ARRAY['milestone-category-explorer']
    WHEN level = 20 THEN ARRAY['milestone-difficulty-master']
    WHEN level = 25 THEN ARRAY['milestone-social-player']
    ELSE ARRAY[]::TEXT[]
  END
FROM generate_series(1, 50) as level;

-- Insert sample milestones
INSERT INTO milestones (id, name, description, type, target_value, category) VALUES
('milestone-first-10-games', 'First 10 Games', 'Complete 10 trivia games', 'games_played', 10, NULL),
('milestone-answer-100-questions', '100 Questions', 'Answer 100 trivia questions', 'questions_answered', 100, NULL),
('milestone-5-day-streak', '5 Day Streak', 'Maintain a 5-day playing streak', 'streak_days', 5, NULL),
('milestone-category-explorer', 'Category Explorer', 'Answer questions from 5 different categories', 'category_mastery', 5, NULL),
('milestone-difficulty-master', 'Difficulty Master', 'Answer 25 questions correctly at each difficulty level', 'difficulty_mastery', 25, NULL),
('milestone-social-player', 'Social Player', 'Add 3 friends to your network', 'friends_added', 3, NULL),
('milestone-salvation-scholar', 'Salvation Scholar', 'Answer 50 salvation category questions', 'category_questions', 50, 'salvation'),
('milestone-people-expert', 'People Expert', 'Answer 75 questions about biblical people', 'category_questions', 75, 'people'),
('milestone-history-buff', 'History Buff', 'Answer 75 questions about biblical history', 'category_questions', 75, 'history'),
('milestone-wisdom-seeker', 'Wisdom Seeker', 'Answer 50 wisdom category questions', 'category_questions', 50, 'wisdom'),
('milestone-speed-champion', 'Speed Champion', 'Complete 25 timed challenges', 'timed_challenges', 25, NULL);