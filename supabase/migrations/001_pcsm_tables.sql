-- Remove legacy Clerk column if the migration has already been applied
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'users'
      AND column_name = 'clerk_user_id'
  ) THEN
    ALTER TABLE public.users DROP COLUMN clerk_user_id;
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamp with time zone DEFAULT timezone('utc', now())
);

-- Activities table
CREATE TABLE IF NOT EXISTS activities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL,
  action text NOT NULL,
  content_id text NOT NULL,
  created_at timestamp with time zone DEFAULT timezone('utc', now())
);

-- Compound values table
CREATE TABLE IF NOT EXISTS compound_values (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL,
  value numeric DEFAULT 0,
  updated_at timestamp with time zone DEFAULT timezone('utc', now())
);

-- Premium features table
CREATE TABLE IF NOT EXISTS premium_features (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL,
  feature text NOT NULL,
  unlocked boolean DEFAULT false,
  unlocked_at timestamp with time zone
);

-- Analytics table
CREATE TABLE IF NOT EXISTS analytics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL,
  event jsonb,
  metrics jsonb,
  created_at timestamp with time zone DEFAULT timezone('utc', now())
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_activities_user_id ON activities(user_id);
CREATE INDEX IF NOT EXISTS idx_activities_created_at ON activities(created_at);
CREATE INDEX IF NOT EXISTS idx_compound_values_user_id ON compound_values(user_id);
CREATE INDEX IF NOT EXISTS idx_premium_features_user_id ON premium_features(user_id);
CREATE INDEX IF NOT EXISTS idx_premium_features_feature ON premium_features(feature);
CREATE INDEX IF NOT EXISTS idx_analytics_user_id ON analytics(user_id);
CREATE INDEX IF NOT EXISTS idx_analytics_created_at ON analytics(created_at);