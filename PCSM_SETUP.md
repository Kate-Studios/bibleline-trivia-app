# PCSM Plugin Setup Guide

This guide will help you set up the PCSM (Personal Content Scoring & Metrics) plugin with Supabase for your BibleLine trivia app.

## Overview

The PCSM plugin provides:
- **Activity Tracking**: Track user interactions (questions answered, correct answers, games completed)
- **Compound Value System**: Point-based progression system that grows over time
- **AI Recommendations**: Personalized Bible verse and question recommendations
- **Premium Features**: Unlock system based on user progress
- **Analytics**: Comprehensive game session and user behavior analytics

## Prerequisites

- Supabase account ([sign up here](https://supabase.com))
- Supabase CLI installed (optional but recommended)

## Setup Steps

### 1. Create Supabase Project

1. Go to [Supabase Dashboard](https://app.supabase.com)
2. Click "New Project"
3. Choose your organization
4. Enter project name (e.g., "bibleline-pcsm")
5. Enter a strong database password
6. Select a region close to your users
7. Click "Create new project"

### 2. Set Up Database Tables

1. In your Supabase dashboard, go to the SQL Editor
2. Copy and paste the contents of `supabase/migrations/001_pcsm_tables.sql`
3. Click "Run" to create all tables and indexes

### 3. Deploy Edge Functions

You need to deploy the following Edge Functions to your Supabase project:

#### Option A: Using Supabase CLI (Recommended)

1. Install Supabase CLI: `npm install -g supabase`
2. Login: `supabase login`
3. Link to your project: `supabase link --project-ref YOUR_PROJECT_ID`
4. Deploy functions:
   ```bash
   supabase functions deploy trackActivity
   supabase functions deploy getCompoundValue
   supabase functions deploy getRecommendations
   supabase functions deploy unlockFeature
   supabase functions deploy logAnalytics
   supabase functions deploy checkFeature
   ```

#### Option B: Manual Upload

1. Go to your Supabase dashboard → Edge Functions
2. Click "Create a new function" for each function
3. Copy the code from each file in `supabase/functions/` directory
4. Deploy each function

### 4. Set Environment Variables

In your Supabase dashboard → Settings → API:

1. Copy your project URL and anon key
2. In your project, create a `.env.local` file in the `frontend/` directory:

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here
```

For Edge Functions, you may need to set these secrets:
- `SUPABASE_URL` (same as above)
- `SUPABASE_SERVICE_ROLE_KEY` (from Settings → API → service_role)
- `OPENAI_API_KEY` (optional, for enhanced AI recommendations)

### 5. Configure Row Level Security (RLS)

Apply these RLS policies for security:

```sql
-- Enable RLS on all tables
ALTER TABLE activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE compound_values ENABLE ROW LEVEL SECURITY;
ALTER TABLE premium_features ENABLE ROW LEVEL SECURITY;
ALTER TABLE analytics ENABLE ROW LEVEL SECURITY;

-- Allow users to only access their own data
CREATE POLICY "Users can only access their own activities" ON activities
  FOR ALL USING (user_id = current_setting('request.jwt.claims', true)::json->>'sub');

CREATE POLICY "Users can only access their own compound values" ON compound_values
  FOR ALL USING (user_id = current_setting('request.jwt.claims', true)::json->>'sub');

CREATE POLICY "Users can only access their own premium features" ON premium_features
  FOR ALL USING (user_id = current_setting('request.jwt.claims', true)::json->>'sub');

CREATE POLICY "Users can only access their own analytics" ON analytics
  FOR ALL USING (user_id = current_setting('request.jwt.claims', true)::json->>'sub');
```

## How It Works

### Activity Tracking
- Automatically tracks when users answer questions, get correct answers, complete games
- Each activity type has different point values:
  - Question answered: +1 point
  - Correct answer: +5 points  
  - Game completed: +10 points
  - Daily streak: +15 points
  - Verse studied: +3 points

### Compound Value System
- Users accumulate points that unlock features and show progression
- Level system: Every 50 points = 1 level
- Tier system based on total points:
  - Beginner: 0-99 points
  - Seeker: 100-249 points
  - Scripture Student: 250-499 points
  - Bible Expert: 500-999 points
  - Master Scholar: 1000+ points

### Premium Features
- Features unlock automatically when users reach point thresholds:
  - Premium Themes: 50 points
  - Advanced Questions: 100 points
  - Unlimited Hints: 300 points
  - Custom Study Plans: 250 points
  - Detailed Analytics: 500 points
  - Expert Commentary: 750 points
  - Personalized Devotions: 1000 points
  - Offline Mode: 1500 points

### Recommendations
- AI-powered recommendations based on user activity patterns
- Provides Bible verses, question suggestions, and topic recommendations
- Updates automatically as users progress

### Analytics
- Comprehensive tracking of user behavior
- Game session analytics (duration, accuracy, performance)
- User progression metrics
- Feature usage analytics

## Integration Points

The PCSM system integrates with your app in these areas:

1. **Game Play**: Question answering and completion tracking
2. **Home Page**: Progress display and recommendations
3. **Premium Page**: Feature unlocking interface
4. **Results Page**: Post-game analytics and progress updates
5. **Profile**: User progression visualization

## Testing

To test the integration:

1. Start your app with the new environment variables
2. Sign in and play a trivia game
3. Check that activities are being tracked in Supabase
4. Verify compound values are increasing
5. Test premium feature unlocking
6. Check that recommendations are generated

## Troubleshooting

### Common Issues

1. **CORS Errors**: Make sure your domain is added to Supabase → Settings → API → CORS
2. **Authentication Errors**: Verify your Clerk user ID is being passed correctly
3. **Function Errors**: Check Edge Function logs in Supabase dashboard
4. **RLS Issues**: Ensure RLS policies are configured correctly

### Debug Mode

To enable debug logging, add this to your `.env.local`:
```env
VITE_DEBUG_PCSM=true
```

## Support

If you encounter issues:
1. Check Supabase Edge Function logs
2. Verify environment variables are set correctly
3. Ensure database tables were created properly
4. Check browser console for error messages

The PCSM plugin is now fully integrated and ready to enhance your BibleLine trivia app with advanced user tracking, progression, and engagement features!