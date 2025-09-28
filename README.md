# BibleLine Trivia App

**BibleLine** is a mobile-friendly Bible trivia experience that pairs engaging gameplay with the PCSM (Personal Content Scoring & Metrics) analytics layer. The project now runs entirely on Supabase for authentication, persistence, and analytics so you can deploy with a single platform and keep your stack simple.

## ✨ Features

### Core Game Features
- 🎮 **Game Modes**: Multiple Choice, True/False, Fill-in-the-Blank, and Timed Challenges
- 📖 **Trivia Database**: 180+ hand-curated Bible questions
- 🏅 **Badges & Achievements**: 20 unlockable badges including premium-exclusive rewards
- 📱 **PWA Ready**: Optimised for mobile and desktop play

### Social Features
- 💬 **Chat**: Real-time 1:1 and group messaging
- 👥 **Friends System**: Add friends, compare stats, and celebrate progress
- 🔐 **Authentication**: Supabase Auth provides secure sign-up, login, and session management

### PCSM Analytics & Progression
- 📊 **Activity Tracking**: Automatic tracking of all user interactions
- 🎯 **Compound Value System**: Point-based progression that grows over time
- 🤖 **AI Recommendations**: Personalized Bible verse and question suggestions
- 💎 **Premium Features**: Unlock new experiences based on player engagement
- 📈 **Analytics Dashboard**: Rich insights into game sessions and behaviour

## 🔧 Tech Stack

### Frontend
- **Framework**: React + TypeScript
- **Build Tool**: Vite
- **Styling**: Tailwind CSS v4 with shadcn/ui primitives
- **Authentication**: Supabase Auth client
- **State Management**: React Context API

### Backend
- **Framework**: Encore.ts
- **Database**: Supabase Postgres (primary + analytics)
- **Auth**: Supabase JWT validation and policies
- **API**: RESTful Encore services with generated TypeScript clients

### PCSM Integration
- **Database**: Supabase Postgres
- **Edge Functions**: Deno-based Supabase Functions
- **Analytics**: Real-time PCSM metrics driven by Supabase event pipelines

## 📁 Project Structure

```
.
├── backend/                    # Encore.ts backend services
│   ├── auth/                  # User authentication, profiles, chat, and PCSM
│   ├── badges/                # Badge logic and achievement system
│   ├── game/                  # Game session and stats management
│   ├── logging/               # Error logging service
│   └── shared/                # Shared types and utilities
├── frontend/                  # React frontend application
│   ├── components/            # Reusable React components
│   ├── contexts/              # Application-wide state management
│   ├── hooks/                 # Custom React hooks
│   ├── pages/                 # Page components for routing
│   └── sdk/                   # PCSM Web SDK helpers
├── supabase/                  # Supabase configuration for PCSM + auth
│   ├── functions/             # Edge functions for analytics
│   └── migrations/            # Supabase database schema
└── encore.app.ts              # Encore.ts app configuration
```

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- [Supabase account](https://supabase.com)
- Supabase CLI (`npm install -g supabase`) – optional but recommended for managing migrations and functions

### 1. Configure Supabase Environment
1. Create a Supabase project at [app.supabase.com](https://app.supabase.com).
2. Copy the project URL and anon key from **Settings → API**.
3. Create `frontend/.env.local` with:
   ```env
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-key
   ```
4. Copy `backend/.env.example` to `backend/.env` (ignored by git) and populate:
   ```env
   SUPABASE_URL=https://your-project.supabase.co
   SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
   ```
   For Encore Cloud deployments, set the same keys using `encore env set <environment> SUPABASE_URL ...` so the backend can access them securely.
5. If you use Supabase Edge Functions that require elevated privileges, store the service role key securely (e.g. in Encore/Leap secrets) as `SUPABASE_SERVICE_ROLE_KEY`.

### 2. Set Up the Database
You can apply the Supabase migrations via the CLI or manually through the SQL editor.

#### Option A: Supabase CLI (Recommended)
```bash
supabase init                            # if you haven't initialised Supabase locally
supabase link --project-ref YOUR_REF     # link the local project to Supabase
supabase db push                         # apply the migrations in supabase/migrations
```

#### Option B: Manual SQL Execution
1. Open the Supabase Dashboard → SQL Editor.
2. Run each migration in `supabase/migrations/` sequentially:
   - `001_pcsm_tables.sql`
   - `002_complete_schema.sql`
   - `003_sample_data.sql` (optional seed data)
   - `004_game_functions.sql`
   - `005_game_modes_and_categories.sql`

### 3. Deploy Edge Functions
Use the Supabase CLI to deploy the analytics functions:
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

### 4. Install Dependencies & Run
From the repository root:
```bash
bun install
bun run --filter frontend dev          # start the frontend dev server
bun run --filter backend dev           # start Encore backend (or use encore run)
```
Encore automatically runs migrations, builds the backend, and proxies the frontend when deployed through Leap.

## 🎮 Gameplay & Progression

### Game Modes
- **Standard**: Classic multiple-choice trivia
- **True/False**: Quick fact checks
- **Fill-in-the-Blank**: Verse memorisation drills
- **Timed Challenge**: Speed-based mode for experts

### Difficulty Levels
- Beginner
- Intermediate
- Advanced

### Categories
- Old Testament History
- New Testament Gospels
- Psalms & Wisdom Literature
- Prophetic Books
- Life of Jesus
- Apostle Paul's Ministry

## 📊 PCSM Analytics System

### Activity Tracking
Automatically tracks:
- Questions answered (+10 points)
- Correct answers (+25 points)
- Game completion (+100 points)
- Daily streaks (+50 points)
- Daily login (+5 points)

### Progression System
- **Levels**: `level = floor(total_points / 50)`
- **Tiers**: Beginner, Seeker, Scripture Student, Bible Expert, Master Scholar
- **Premium Unlocks**: Themes, advanced questions, analytics, and more

## 🔄 Deployment
The project is designed for Leap/Encore deployments:
1. Push changes to `main` (or your deployment branch).
2. Leap runs `bun install`, executes Supabase migrations, and builds both apps.
3. Manage Supabase secrets (anon + service role keys) through the Leap Secrets UI.

## 🧪 Testing
- **Backend**: Encore.ts testing utilities
- **Frontend**: Vitest (configure under `frontend/`)
- Run the suite with `bun test` or tool-specific commands as you add coverage.

## 🔒 Security & Environment
- Supabase JWT auth secures all endpoints.
- Apply Row Level Security (RLS) policies from `PCSM_SETUP.md` to protect analytics tables.
- Store Supabase keys using your deployment platform's secret manager; never commit them to git.

## 🐛 Troubleshooting
### Supabase Auth Issues
- Confirm URL and anon key values in `frontend/.env.local`.
- Ensure your Supabase project has email/password or social providers enabled as needed.

### PCSM Analytics Issues
- Verify Supabase Edge Functions are deployed and logged.
- Check the Supabase SQL editor for migration errors.
- Ensure RLS policies match the examples in `PCSM_SETUP.md`.

### Build Errors
- Delete `node_modules` then rerun `bun install`.
- Confirm environment variables are available before building.

## 🙌 Contributing
1. Fork the repo
2. Create a feature branch
3. Implement changes & add tests where applicable
4. Submit a pull request with context

## 📜 License

MIT © [Kate Studios LLC](https://katestudiosllc.com)

## 🔗 Helpful Links
- Supabase Dashboard: [app.supabase.com](https://app.supabase.com)
- Encore.ts Docs: [encore.dev](https://encore.dev)
- PCSM Setup Guide: [PCSM_SETUP.md](./PCSM_SETUP.md)
