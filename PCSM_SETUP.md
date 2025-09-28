# PCSM (Personal Content Scoring & Metrics) Setup Guide

This guide walks through configuring the Supabase-backed PCSM analytics system used by BibleLine. PCSM delivers advanced user analytics, progression tracking, and AI-powered recommendations directly on top of your Supabase project.

## Overview

PCSM provides:
- **Activity Tracking**: Track questions answered, correct answers, completed games, and more
- **Compound Value System**: Point-based progression that scales with engagement
- **AI Recommendations**: Personalised verse and question suggestions
- **Premium Features**: Automatic unlock system tied to user progress
- **Analytics**: Rich dashboards for player behaviour
- **Real-time Updates**: Live tracking of user progress and achievements

## Architecture

PCSM uses a Supabase-first architecture:
- **Primary Database** (Encore.ts/Supabase Postgres): Core app data, user profiles, games, badges
- **Analytics Database** (Supabase): PCSM analytics, recommendations, and compound values

This split keeps gameplay responsive while giving analytics room to scale.

## Prerequisites

- Supabase account ([sign up](https://supabase.com))
- Supabase CLI installed: `npm install -g supabase`
- Service role key stored securely for Edge Functions (e.g. Encore/Leap secrets)

## Setup Steps

### 1. Create a Supabase Project
1. Go to [Supabase Dashboard](https://app.supabase.com).
2. Click **New Project** and follow the prompts.
3. Choose a strong database password and region close to your players.
4. Wait for Supabase to initialise the database (~2–3 minutes).

### 2. Apply Database Schema

#### Option A: Supabase CLI (Recommended)
```bash
supabase init
supabase link --project-ref YOUR_PROJECT_REF
supabase db push
```
This command applies every migration in `supabase/migrations/`.

#### Option B: Manual SQL Execution
1. Open Supabase Dashboard → **SQL Editor**.
2. Execute each migration file in order:
   - `supabase/migrations/001_pcsm_tables.sql`
   - `supabase/migrations/002_complete_schema.sql`
   - `supabase/migrations/003_sample_data.sql` (optional sample data)
   - `supabase/migrations/004_game_functions.sql`
   - `supabase/migrations/005_game_modes_and_categories.sql`

### 3. Deploy Edge Functions
Edge Functions implement the analytics workflows that PCSM relies on.

```bash
supabase functions deploy trackActivity
supabase functions deploy getCompoundValue
supabase functions deploy getRecommendations
supabase functions deploy unlockFeature
supabase functions deploy checkFeature
supabase functions deploy logAnalytics
supabase functions deploy save-game-session
supabase functions deploy get-questions
```

### 4. Configure Environment Variables

#### Frontend (`frontend/.env.local`)
```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
VITE_DEBUG_PCSM=true   # optional debugging flag
```

#### Supabase Edge Function Secrets
Set the following under Supabase Dashboard → **Settings → Edge Functions → Environment Variables**:
```env
SUPABASE_URL=https://your-project-ref.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
OPENAI_API_KEY=your-openai-key   # optional for enhanced recommendations
```

#### Encore/Leap Secrets
Store any privileged keys (service role, OpenAI, etc.) using your deployment platform's secret manager so Encore services can access them securely.

For local development copy `backend/.env.example` to `backend/.env` and fill in:

```env
SUPABASE_URL=https://your-project-ref.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

When running on Encore Cloud, configure the same keys with:

```bash
encore env set <environment> SUPABASE_URL https://your-project-ref.supabase.co
encore env set <environment> SUPABASE_SERVICE_ROLE_KEY your-service-role-key
```

### 5. Configure Row Level Security (RLS)
Enable RLS on all analytics tables and add policies to restrict access to the authenticated user.

```sql
-- Enable RLS on PCSM tables
ALTER TABLE activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE compound_values ENABLE ROW LEVEL SECURITY;
ALTER TABLE premium_features ENABLE ROW LEVEL SECURITY;
ALTER TABLE analytics ENABLE ROW LEVEL SECURITY;

-- Users can only access their own data
CREATE POLICY "Users access own activities" ON activities
  FOR ALL USING (user_id = current_setting('request.jwt.claims', true)::json->>'sub');

CREATE POLICY "Users access own compound values" ON compound_values
  FOR ALL USING (user_id = current_setting('request.jwt.claims', true)::json->>'sub');

CREATE POLICY "Users access own premium features" ON premium_features
  FOR ALL USING (user_id = current_setting('request.jwt.claims', true)::json->>'sub');

CREATE POLICY "Users access own analytics" ON analytics
  FOR ALL USING (user_id = current_setting('request.jwt.claims', true)::json->>'sub');
```

### 6. Configure CORS
In Supabase Dashboard → **Settings → API → CORS**, add your Leap/Encore preview URL so the frontend can call Edge Functions:
```
https://bibleline-trivia-app-YOUR_PROJECT_ID.lp.dev
```

## How PCSM Works

### Activity Tracking
PCSM awards points for the following actions:

| Activity | Points | Description |
|----------|--------|-------------|
| Question Answered | 10 | Every question attempt |
| Correct Answer | 25 | Additional points for correct answers |
| Game Completed | 100 | Finishing a complete game session |
| Daily Streak | 50 | Bonus for consecutive daily play |
| Daily Login | 5 | First action of the day |
| Share Result | 15 | Sharing game results |
| View Explanation | 5 | Reading question explanations |

### Compound Value System
- **Level Calculation**: `level = floor(total_points / 50)`
- **Tier System**: Beginner (0-99), Seeker (100-249), Scripture Student (250-499), Bible Expert (500-999), Master Scholar (1000+)
- **Premium Unlocks**: Themes, advanced questions, analytics, and more become available as totals rise.

### Recommendations
Supabase Functions analyse recent activity to suggest verses, question packs, and premium upgrades tailored to each user.

## Monitoring & Troubleshooting
- Use `supabase functions logs <function-name>` to inspect Edge Function output.
- Confirm migrations ran by checking table definitions in the Supabase table editor.
- Review RLS policies under the Authentication section if users cannot access their analytics data.

## Next Steps
With PCSM configured, continue building gameplay and community features, or extend the analytics by:
- Adding new activity types and point values
- Creating dashboards with Supabase SQL views
- Integrating third-party AI services through additional Edge Functions

For more background, see the main [README](./README.md).
