-- Insert sample trivia questions
INSERT INTO public.questions (question, options, correct_answer, difficulty, category, verse_reference, explanation) VALUES
(
  'Who was the first man created by God?',
  '["Adam", "Noah", "Abraham", "Moses"]',
  'Adam',
  'easy',
  'Old Testament',
  'Genesis 2:7',
  'God formed man from the dust of the ground and breathed into his nostrils the breath of life.'
),
(
  'How many days and nights did it rain during the flood?',
  '["30", "40", "50", "60"]',
  '40',
  'easy',
  'Old Testament',
  'Genesis 7:12',
  'The rain fell for forty days and forty nights during Noah''s flood.'
),
(
  'Who was known as the "man after God''s own heart"?',
  '["Solomon", "David", "Samuel", "Saul"]',
  'David',
  'medium',
  'Old Testament',
  '1 Samuel 13:14',
  'David was described as a man after God''s own heart despite his flaws.'
),
(
  'What did Jesus say is the greatest commandment?',
  '["Love your neighbor", "Do not steal", "Love God with all your heart", "Honor your parents"]',
  'Love God with all your heart',
  'medium',
  'New Testament',
  'Matthew 22:37-38',
  'Jesus said the greatest commandment is to love God with all your heart, soul, and mind.'
),
(
  'How many books are in the New Testament?',
  '["25", "26", "27", "28"]',
  '27',
  'easy',
  'Bible Knowledge',
  '',
  'The New Testament contains 27 books, from Matthew to Revelation.'
),
(
  'Who wrote the most books in the New Testament?',
  '["Peter", "John", "Paul", "Luke"]',
  'Paul',
  'medium',
  'New Testament',
  '',
  'Paul wrote 13 or 14 books (depending on authorship of Hebrews), more than any other author.'
),
(
  'What does "Emmanuel" mean?',
  '["God saves", "God is with us", "God is great", "God provides"]',
  'God is with us',
  'medium',
  'New Testament',
  'Matthew 1:23',
  'Emmanuel means "God with us" and was a name prophesied for Jesus.'
),
(
  'How many plagues did God send upon Egypt?',
  '["8", "9", "10", "11"]',
  '10',
  'easy',
  'Old Testament',
  'Exodus 7-12',
  'God sent ten plagues upon Egypt before Pharaoh released the Israelites.'
),
(
  'Who was the oldest person mentioned in the Bible?',
  '["Adam", "Noah", "Methuselah", "Abraham"]',
  'Methuselah',
  'hard',
  'Old Testament',
  'Genesis 5:27',
  'Methuselah lived 969 years, making him the oldest person recorded in the Bible.'
),
(
  'What was the name of the garden where Adam and Eve lived?',
  '["Garden of Gethsemane", "Garden of Eden", "Garden of Olives", "Garden of Paradise"]',
  'Garden of Eden',
  'easy',
  'Old Testament',
  'Genesis 2:8',
  'God planted a garden in Eden and placed Adam there to tend it.'
);

-- Insert sample badges
INSERT INTO public.badges (name, description, icon, condition_type, condition_value) VALUES
('First Steps', 'Complete your first trivia game', '🎯', 'games_played', 1),
('Scholar', 'Answer 100 questions correctly', '📚', 'correct_answers', 100),
('Streak Master', 'Maintain a 7-day streak', '🔥', 'streak_days', 7),
('Bible Expert', 'Score 90% or higher on 5 games', '⭐', 'high_score_games', 5),
('Social Butterfly', 'Make 5 friends', '👥', 'friends_count', 5),
('Chatterbox', 'Send 100 messages in chat', '💬', 'messages_sent', 100),
('Knowledge Seeker', 'Play 50 trivia games', '🧠', 'games_played', 50),
('Perfect Score', 'Get 100% on a trivia game', '💯', 'perfect_games', 1),
('Dedicated Learner', 'Play every day for 30 days', '📖', 'streak_days', 30),
('Community Leader', 'Help 10 friends join the app', '👑', 'referrals', 10);