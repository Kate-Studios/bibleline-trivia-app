-- Add game_type column to questions table to support 4 game modes
ALTER TABLE public.questions ADD COLUMN game_type TEXT NOT NULL DEFAULT 'multiple_choice' 
CHECK (game_type IN ('multiple_choice', 'true_false', 'fill_blank', 'timed_challenge'));

-- Update existing questions to use the 6 promised categories
UPDATE public.questions SET category = 'People' WHERE category = 'Old Testament' AND question LIKE '%first man%';
UPDATE public.questions SET category = 'History' WHERE category = 'Old Testament' AND question LIKE '%flood%';
UPDATE public.questions SET category = 'People' WHERE category = 'Old Testament' AND question LIKE '%David%';
UPDATE public.questions SET category = 'Salvation' WHERE category = 'New Testament' AND question LIKE '%greatest commandment%';
UPDATE public.questions SET category = 'Wisdom' WHERE category = 'Bible Knowledge';
UPDATE public.questions SET category = 'People' WHERE category = 'New Testament' AND question LIKE '%wrote the most%';
UPDATE public.questions SET category = 'Salvation' WHERE category = 'New Testament' AND question LIKE '%Emmanuel%';
UPDATE public.questions SET category = 'Miracles' WHERE category = 'Old Testament' AND question LIKE '%plagues%';
UPDATE public.questions SET category = 'People' WHERE category = 'Old Testament' AND question LIKE '%oldest person%';
UPDATE public.questions SET category = 'History' WHERE category = 'Old Testament' AND question LIKE '%garden%';

-- Add some questions for each game type and category
INSERT INTO public.questions (question, options, correct_answer, difficulty, category, verse_reference, explanation, game_type) VALUES
-- True/False questions
('Jesus was born in Jerusalem.', '["True", "False"]', 'False', 'easy', 'History', 'Luke 2:4-7', 'Jesus was born in Bethlehem, not Jerusalem.', 'true_false'),
('Moses parted the Red Sea.', '["True", "False"]', 'True', 'medium', 'Miracles', 'Exodus 14:21', 'Moses stretched out his hand and the Lord divided the sea.', 'true_false'),

-- Fill in the blank questions  
('God created man in His own _____.', '["image"]', 'image', 'easy', 'Wisdom', 'Genesis 1:27', 'So God created man in his own image.', 'fill_blank'),
('The wages of sin is _____.', '["death"]', 'death', 'medium', 'Salvation', 'Romans 6:23', 'For the wages of sin is death, but the gift of God is eternal life.', 'fill_blank'),

-- Timed challenge questions (multiple choice but timed)
('How many disciples did Jesus choose?', '["10", "11", "12", "13"]', '12', 'easy', 'People', 'Mark 3:14', 'Jesus chose twelve disciples to be with him.', 'timed_challenge'),
('What did Jesus turn water into?', '["Milk", "Wine", "Oil", "Honey"]', 'Wine', 'easy', 'Miracles', 'John 2:9', 'Jesus turned water into wine at the wedding in Cana.', 'timed_challenge'),

-- More People category questions
('Who was swallowed by a great fish?', '["Jonah", "Job", "Joshua", "Joel"]', 'Jonah', 'easy', 'People', 'Jonah 1:17', 'The Lord prepared a great fish to swallow Jonah.', 'multiple_choice'),
('Who interpreted dreams in Egypt?', '["Joseph", "Moses", "Aaron", "Jacob"]', 'Joseph', 'medium', 'People', 'Genesis 41:15', 'Pharaoh called Joseph to interpret his dreams.', 'multiple_choice'),

-- More Prophecy category questions  
('Who prophesied the birth of Jesus in Isaiah?', '["Isaiah", "Jeremiah", "Ezekiel", "Daniel"]', 'Isaiah', 'medium', 'Prophecy', 'Isaiah 7:14', 'Isaiah prophesied that a virgin would conceive and bear a son.', 'multiple_choice'),
('The Messiah will come from which city?', '["Jerusalem", "Nazareth", "Bethlehem", "Capernaum"]', 'Bethlehem', 'medium', 'Prophecy', 'Micah 5:2', 'Micah prophesied the Messiah would come from Bethlehem.', 'multiple_choice');