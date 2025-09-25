-- Create function to update user game stats
CREATE OR REPLACE FUNCTION public.update_user_game_stats(
  p_user_id UUID,
  p_xp_gained INTEGER
)
RETURNS VOID AS $$
DECLARE
  current_last_played DATE;
  new_streak INTEGER;
BEGIN
  -- Get current user data
  SELECT DATE(last_played_at), streak 
  INTO current_last_played, new_streak 
  FROM public.users 
  WHERE id = p_user_id;

  -- Calculate new streak
  IF current_last_played IS NULL THEN
    -- First time playing
    new_streak := 1;
  ELSIF current_last_played = CURRENT_DATE THEN
    -- Already played today, keep existing streak
    new_streak := new_streak;
  ELSIF current_last_played = CURRENT_DATE - INTERVAL '1 day' THEN
    -- Played yesterday, increment streak
    new_streak := new_streak + 1;
  ELSE
    -- Missed a day, reset streak
    new_streak := 1;
  END IF;

  -- Update user stats
  UPDATE public.users 
  SET 
    xp = xp + p_xp_gained,
    streak = new_streak,
    last_played_at = NOW()
  WHERE id = p_user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create function to check and award badges
CREATE OR REPLACE FUNCTION public.check_and_award_badges(
  p_user_id UUID
)
RETURNS TABLE(badge_id UUID, badge_name TEXT, badge_description TEXT, badge_icon TEXT) AS $$
DECLARE
  user_stats RECORD;
  badge_record RECORD;
  new_badges UUID[] := '{}';
BEGIN
  -- Get user statistics
  SELECT 
    u.xp,
    u.streak,
    COUNT(DISTINCT gs.id) as games_played,
    COUNT(DISTINCT f.id) as friends_count,
    COUNT(DISTINCT m.id) as messages_sent,
    COUNT(CASE WHEN gs.correct_answers = gs.questions_answered AND gs.questions_answered >= 5 THEN 1 END) as perfect_games,
    COUNT(CASE WHEN (gs.correct_answers::FLOAT / gs.questions_answered::FLOAT) >= 0.9 THEN 1 END) as high_score_games
  INTO user_stats
  FROM public.users u
  LEFT JOIN public.game_sessions gs ON gs.user_id = u.id
  LEFT JOIN public.friends f ON (f.user_id = u.id OR f.friend_id = u.id) AND f.status = 'accepted'
  LEFT JOIN public.messages m ON m.sender_id = u.id
  WHERE u.id = p_user_id
  GROUP BY u.id, u.xp, u.streak;

  -- Check each badge condition
  FOR badge_record IN 
    SELECT b.id, b.name, b.description, b.icon, b.condition_type, b.condition_value
    FROM public.badges b
    WHERE NOT EXISTS (
      SELECT 1 FROM public.user_badges ub 
      WHERE ub.user_id = p_user_id AND ub.badge_id = b.id
    )
  LOOP
    DECLARE
      should_award BOOLEAN := FALSE;
    BEGIN
      -- Check condition
      CASE badge_record.condition_type
        WHEN 'games_played' THEN
          should_award := user_stats.games_played >= badge_record.condition_value;
        WHEN 'correct_answers' THEN
          should_award := (SELECT SUM(correct_answers) FROM public.game_sessions WHERE user_id = p_user_id) >= badge_record.condition_value;
        WHEN 'streak_days' THEN
          should_award := user_stats.streak >= badge_record.condition_value;
        WHEN 'high_score_games' THEN
          should_award := user_stats.high_score_games >= badge_record.condition_value;
        WHEN 'friends_count' THEN
          should_award := user_stats.friends_count >= badge_record.condition_value;
        WHEN 'messages_sent' THEN
          should_award := user_stats.messages_sent >= badge_record.condition_value;
        WHEN 'perfect_games' THEN
          should_award := user_stats.perfect_games >= badge_record.condition_value;
        ELSE
          should_award := FALSE;
      END CASE;

      -- Award badge if condition met
      IF should_award THEN
        INSERT INTO public.user_badges (user_id, badge_id)
        VALUES (p_user_id, badge_record.id)
        ON CONFLICT (user_id, badge_id) DO NOTHING;
        
        new_badges := array_append(new_badges, badge_record.id);
      END IF;
    END;
  END LOOP;

  -- Return newly awarded badges
  RETURN QUERY
  SELECT b.id, b.name, b.description, b.icon
  FROM public.badges b
  WHERE b.id = ANY(new_badges);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;