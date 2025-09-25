# PCSM (Personal Content Scoring & Metrics) Setup Guide

This guide will help you set up the PCSM analytics system with Supabase for your BibleLine trivia app. PCSM provides advanced user analytics, progression tracking, and AI-powered recommendations.

## Overview

The PCSM plugin provides:
- **Activity Tracking**: Track user interactions (questions answered, correct answers, games completed)
- **Compound Value System**: Point-based progression system that grows over time
- **AI Recommendations**: Personalized Bible verse and question recommendations based on user behavior
- **Premium Features**: Automatic unlock system based on user progress
- **Analytics**: Comprehensive game session and user behavior analytics
- **Real-time Updates**: Live tracking of user progress and achievements

## Architecture

PCSM uses a dual-database architecture:
- **Primary Database** (Encore.ts/PostgreSQL): Core app data, user profiles, games, badges
- **Analytics Database** (Supabase): PCSM-specific analytics, recommendations, compound values

This separation allows for:
- Scalable analytics without affecting core app performance
- Advanced analytics capabilities through Supabase Edge Functions
- Easy integration with AI services for recommendations

## Prerequisites

- Supabase account ([sign up here](https://supabase.com))
- Supabase CLI installed (recommended): `npm install -g supabase`
- Clerk authentication already configured (see main README)

## Setup Steps

### 1. Create Supabase Project

1. Go to [Supabase Dashboard](https://app.supabase.com)
2. Click "New Project"
3. Choose your organization
4. Enter project name (e.g., "bibleline-pcsm")
5. Enter a strong database password
6. Select a region close to your users
7. Click "Create new project"
8. Wait for project initialization (2-3 minutes)

### 2. Set Up Database Schema

#### Option A: Using Supabase CLI (Recommended)

1. Initialize Supabase in your project:
   ```bash
   supabase init
   ```

2. Link to your project:
   ```bash
   supabase link --project-ref YOUR_PROJECT_REF
   ```
   (Find your project ref in Supabase Dashboard → Settings → General)

3. Push the migrations:
   ```bash
   supabase db push
   ```

#### Option B: Manual SQL Execution

1. Go to your Supabase Dashboard → SQL Editor
2. Copy and execute the contents of each migration file in order:
   - `supabase/migrations/001_pcsm_tables.sql`
   - `supabase/migrations/002_complete_schema.sql`
   - `supabase/migrations/003_sample_data.sql` (optional)
   - `supabase/migrations/004_game_functions.sql`
   - `supabase/migrations/005_game_modes_and_categories.sql`

### 3. Deploy Edge Functions

Edge Functions handle the PCSM analytics logic and provide APIs for the frontend.

#### Using Supabase CLI (Recommended)

Deploy all functions at once:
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

#### Manual Deployment

1. Go to Supabase Dashboard → Edge Functions
2. Click "Create a new function" for each function
3. Copy the code from each file in `supabase/functions/` directory:
   - `trackActivity/index.ts`
   - `getCompoundValue/index.ts`
   - `getRecommendations/index.ts`
   - `unlockFeature/index.ts`
   - `checkFeature/index.ts`
   - `logAnalytics/index.ts`
   - `save-game-session/index.ts`
   - `get-questions/index.ts`
4. Deploy each function

### 4. Configure Environment Variables

#### Frontend Configuration

Add to `frontend/.env.local`:
```env
# Clerk Authentication (required)
VITE_CLERK_PUBLISHABLE_KEY=pk_test_...

# Supabase PCSM (required for analytics)
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key

# Debug mode (optional)
VITE_DEBUG_PCSM=true
```

#### Supabase Secrets

Set these secrets in Supabase Dashboard → Settings → Edge Functions → Environment Variables:

```env
SUPABASE_URL=https://your-project-ref.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
OPENAI_API_KEY=your-openai-key (optional, for enhanced recommendations)
```

#### Leap Secrets

In Leap UI → Secrets tab, add:
- `ClerkSecretKey`: Your Clerk Secret Key

### 5. Configure Row Level Security (RLS)

Apply these RLS policies in Supabase Dashboard → Authentication → Policies:

```sql
-- Enable RLS on all PCSM tables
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

In Supabase Dashboard → Settings → API → CORS:

Add your Leap preview URL:
```
https://bibleline-trivia-app-YOUR_PROJECT_ID.lp.dev
```

## How PCSM Works

### Activity Tracking

The system automatically tracks user activities and assigns points:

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

Users accumulate points that unlock features and show progression:

- **Level Calculation**: `level = floor(total_points / 50)`
- **Tier System**:
  - **Beginner**: 0-99 points
  - **Seeker**: 100-249 points
  - **Scripture Student**: 250-499 points
  - **Bible Expert**: 500-999 points
  - **Master Scholar**: 1000+ points

### Premium Feature Unlocks

Features unlock automatically when users reach point thresholds:

| Feature | Required Points | Description |
|---------|----------------|-------------|
| Premium Themes | 50 | Custom app themes |
| Advanced Questions | 100 | Harder question sets |
| Custom Study Plans | 250 | Personalized learning paths |
| Unlimited Hints | 300 | Remove hint limitations |
| Detailed Analytics | 500 | Advanced progress tracking |
| Expert Commentary | 750 | Theological insights |
| Personalized Devotions | 1000 | Daily personalized content |
| Offline Mode | 1500 | Play without internet |

### AI Recommendations

The system generates personalized recommendations based on:
- **Activity Patterns**: Recent actions and performance
- **User Level**: Current progression and tier
- **Accuracy**: Correct answer rate
- **Content Gaps**: Areas needing improvement

Recommendation types:
- **Verses**: Relevant Bible passages for study
- **Questions**: Suggested trivia topics
- **Topics**: Bible study areas to explore

## Integration Points

PCSM integrates with the app through several key areas:

### 1. Game Play (GamePage.tsx)
```typescript
const { trackActivity } = usePCMS();

// Track question answered
await trackActivity('question_answered', questionId);

// Track correct answer
await trackActivity('correct_answer', questionId);

// Track game completion
await trackActivity('game_completed', gameSessionId);
```

### 2. Home Page Dashboard (HomePage.tsx)
```typescript
const { compoundValue, recommendations } = usePCMS();

// Display user progress
<CompoundValueCard value={compoundValue} />

// Show recommendations
<RecommendationsCard recommendations={recommendations} />
```

### 3. Premium Features (PremiumPage.tsx)
```typescript
const { checkFeatureUnlocked, unlockFeature } = usePCMS();

// Check if feature is unlocked
const isUnlocked = await checkFeatureUnlocked('premium_themes');

// Attempt to unlock feature
const success = await unlockFeature('premium_themes');
```

### 4. Profile Page (ProfilePage.tsx)
```typescript
const { compoundValue, logAnalytics } = usePCMS();

// Display user level and progress
const level = Math.floor(compoundValue / 50);

// Log profile views
await logAnalytics({ event: 'profile_viewed' });
```

## Testing the Integration

### 1. Basic Functionality Test

1. Start your app with PCSM configured
2. Sign in with a test account
3. Play a trivia game and answer questions
4. Check Supabase Dashboard → Table Editor → `activities` for new entries
5. Verify `compound_values` table shows increasing points

### 2. Recommendations Test

1. Complete several games to generate activity data
2. Check the home page for recommendations
3. Verify recommendations change based on performance

### 3. Feature Unlocking Test

1. Accumulate enough points for a feature (e.g., 50 for Premium Themes)
2. Go to Premium page
3. Verify feature shows as unlocked
4. Check `premium_features` table in Supabase

### 4. Analytics Test

1. Check Supabase → Edge Functions → Logs
2. Verify functions are being called successfully
3. Look for any error messages in the logs

## Troubleshooting

### Common Issues

#### 1. CORS Errors
**Symptoms**: Browser console shows CORS policy errors
**Solution**: 
- Verify your Leap preview URL is added to Supabase CORS settings
- Check that the URL format is correct (https://...)

#### 2. Authentication Errors
**Symptoms**: "user not authenticated" errors in PCSM functions
**Solution**:
- Verify Clerk JWT tokens are being passed correctly
- Check that RLS policies are configured properly
- Ensure user is signed in before PCSM operations

#### 3. Edge Function Errors
**Symptoms**: PCSM operations fail silently or return errors
**Solution**:
- Check Supabase Edge Function logs
- Verify environment variables are set correctly
- Ensure functions are deployed successfully

#### 4. Database Connection Issues
**Symptoms**: Cannot read/write PCSM data
**Solution**:
- Verify Supabase URL and keys are correct
- Check that database tables exist
- Confirm RLS policies allow access

#### 5. Missing Recommendations
**Symptoms**: Recommendations array is empty
**Solution**:
- Ensure user has some activity data
- Check that `getRecommendations` function is working
- Verify recommendation generation logic

### Debug Mode

Enable detailed logging by adding to `frontend/.env.local`:
```env
VITE_DEBUG_PCSM=true
VITE_DEBUG_MODE=true
```

This will:
- Log all PCSM API calls to browser console
- Show detailed error messages
- Display function execution times

### Checking Logs

#### Supabase Edge Function Logs
1. Go to Supabase Dashboard → Edge Functions
2. Click on a function name
3. View "Logs" tab for execution details

#### Browser Console
Press F12 and check the Console tab for PCSM-related logs when `VITE_DEBUG_PCSM=true`.

#### Database Queries
Monitor database activity in Supabase Dashboard → Logs → Database.

## Performance Optimization

### Frontend Optimizations

1. **Batch Activity Tracking**: Group multiple activities into single API calls
2. **Cache Compound Values**: Store in React state to reduce API calls
3. **Lazy Load Recommendations**: Only fetch when needed

### Backend Optimizations

1. **Database Indexes**: Ensure proper indexing on frequently queried fields
2. **Connection Pooling**: Configure Supabase connection pooling
3. **Function Optimization**: Minimize cold starts by keeping functions warm

### Recommended Settings

Add these to your Edge Function environment variables:
```env
SUPABASE_CONNECTION_POOL_SIZE=10
SUPABASE_QUERY_TIMEOUT=30000
CACHE_RECOMMENDATIONS_TTL=3600
```

## Advanced Configuration

### Custom Scoring Rules

Modify the scoring system by updating the `getValueIncrease` function in:
- `backend/auth/pcsm.ts` (Encore.ts backend)
- `supabase/functions/trackActivity/index.ts` (Supabase function)

### Enhanced Recommendations

For better AI recommendations, add OpenAI integration:

1. Set `OPENAI_API_KEY` in Supabase secrets
2. Modify `supabase/functions/getRecommendations/index.ts`
3. Add GPT-based recommendation generation

### Custom Analytics Events

Track custom events by calling:
```typescript
await logAnalytics(
  { event: 'custom_event', data: { /* custom data */ } },
  { metrics: { /* custom metrics */ } }
);
```

## Support

If you encounter issues:

1. **Check Logs**: Review Supabase Edge Function logs and browser console
2. **Verify Configuration**: Ensure all environment variables are correct
3. **Test Incrementally**: Start with basic features and add complexity
4. **Community**: Join the Encore.ts or Supabase Discord communities
5. **Documentation**: Review the main [README.md](./README.md) for general app setup

## Next Steps

Once PCSM is working:

1. **Monitor Usage**: Use Supabase Analytics to track system usage
2. **Customize Features**: Add app-specific premium features
3. **Enhance Recommendations**: Integrate with additional AI services
4. **Scale**: Consider upgrading Supabase plan for higher usage
5. **Analytics Dashboard**: Build custom analytics views in your app

The PCSM system is now fully integrated and ready to provide advanced analytics, user progression tracking, and personalized recommendations for your BibleLine trivia app!