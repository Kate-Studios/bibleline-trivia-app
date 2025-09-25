# BibleLine Trivia App

**BibleLine** is a mobile-friendly, Bible trivia game designed to help users engage with Scripture daily. With game modes, XP, badges, chat features, and advanced analytics powered by PCSM (Personal Content Scoring & Metrics), BibleLine makes studying the Bible fun, interactive, and community-driven.

## ✨ Features

### Core Game Features
- 🎮 **Game Modes**: Multiple Choice, True/False, Fill-in-the-Blank, and Timed Challenges
- 📖 **Trivia Database**: Over 180 hand-curated Bible questions
- 🏅 **Badges & Achievements**: 20 badges to unlock, including 10 premium-exclusive ones
- 📱 **Progressive Web App (PWA)** ready

### Social Features
- 💬 **Chat**: Real-time 1:1 and group messaging
- 👥 **Friends System**: Add friends and see their progress
- 🔐 **Authentication**: Secure sign-up and login powered by [Clerk](https://clerk.com)

### PCSM Analytics & Progression
- 📊 **Activity Tracking**: Automatic tracking of all user interactions
- 🎯 **Compound Value System**: Point-based progression system that grows over time
- 🤖 **AI Recommendations**: Personalized Bible verse and question recommendations
- 💎 **Premium Features**: Unlock system based on user progress
- 📈 **Analytics Dashboard**: Comprehensive game session and user behavior analytics

## 🔧 Tech Stack

### Frontend
- **Framework**: React with TypeScript
- **Build Tool**: Vite
- **Styling**: Tailwind CSS v4
- **UI Components**: shadcn/ui components
- **Authentication**: Clerk React SDK
- **State Management**: React Context API

### Backend
- **Framework**: Encore.ts
- **Database**: PostgreSQL (primary) + Supabase (PCSM)
- **Authentication**: Clerk with JWT validation
- **API**: RESTful APIs with type-safe client generation

### PCSM Integration
- **Database**: Supabase PostgreSQL
- **Edge Functions**: Deno-based serverless functions
- **Analytics**: Real-time activity tracking and recommendations

## 📁 Project Structure

```
.
├── backend/                    # Encore.ts backend services
│   ├── auth/                  # User authentication, profiles, chat, and PCSM
│   │   ├── auth.ts           # Core authentication APIs
│   │   ├── chat.ts           # Real-time chat functionality
│   │   ├── pcsm.ts           # PCSM integration APIs
│   │   └── migrations/       # Database schema migrations
│   ├── badges/               # Badge logic and achievement system
│   ├── game/                 # Game session and stats management
│   │   ├── game.ts          # Game session APIs
│   │   └── stats.ts         # Player statistics
│   ├── trivia/              # Question management
│   ├── logging/             # Error logging service
│   └── shared/              # Shared types and utilities
├── frontend/                 # React frontend application
│   ├── components/          # Reusable React components
│   │   ├── game/           # Game-specific components
│   │   └── ui/             # shadcn/ui components
│   ├── contexts/           # Application-wide state management
│   │   ├── AuthContext.tsx # Clerk authentication context
│   │   └── PCMSContext.tsx # PCSM analytics context
│   ├── hooks/              # Custom React hooks
│   ├── pages/              # Page components for routing
│   ├── sdk/                # PCSM Web SDK
│   └── public/             # Static assets
├── supabase/               # Supabase PCSM configuration
│   ├── functions/          # Edge functions for analytics
│   └── migrations/         # Supabase database schema
└── encore.app              # Encore.ts app configuration
```

## 🚀 Getting Started

### Prerequisites
- Node.js 18+ and npm
- [Clerk account](https://clerk.com) for authentication
- [Supabase account](https://supabase.com) for PCSM analytics (optional but recommended)

### 1. Environment Setup

#### Clerk Authentication (Required)
1. Create a Clerk application at [dashboard.clerk.com](https://dashboard.clerk.com)
2. Create `frontend/.env.local`:
   ```env
   VITE_CLERK_PUBLISHABLE_KEY=pk_test_...
   ```
3. In Leap UI, go to **Secrets** tab and add:
   - `ClerkSecretKey` with your Clerk Secret Key

#### PCSM Analytics Setup (Optional)
For advanced analytics and recommendations, set up Supabase:

1. Create a Supabase project at [app.supabase.com](https://app.supabase.com)
2. Run the SQL migrations in `supabase/migrations/` in order
3. Deploy the Edge Functions from `supabase/functions/`
4. Add to `frontend/.env.local`:
   ```env
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-key
   ```
5. Set Supabase secrets (see [PCSM Setup Guide](./PCSM_SETUP.md))

### 2. Run the Application
Once configured, Leap automatically:
- Installs all dependencies
- Runs database migrations
- Starts the development server
- Builds and serves both frontend and backend

The app will be available at your Leap preview URL.

## 🎮 Game Features

### Game Modes
- **Standard**: Traditional multiple-choice questions
- **True/False**: Quick biblical fact checking
- **Fill-in-the-Blank**: Test verse memorization
- **Timed Challenge**: Race against the clock

### Difficulty Levels
- **Beginner**: Basic biblical knowledge
- **Intermediate**: More detailed questions
- **Advanced**: Complex theological concepts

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
- **Levels**: Every 50 points = 1 level
- **Tiers**: 
  - Beginner (0-99 points)
  - Seeker (100-249 points)
  - Scripture Student (250-499 points)
  - Bible Expert (500-999 points)
  - Master Scholar (1000+ points)

### Premium Features
Unlock with points:
- Premium Themes (50 points)
- Advanced Questions (100 points)
- Custom Study Plans (250 points)
- Unlimited Hints (300 points)
- Detailed Analytics (500 points)
- Expert Commentary (750 points)
- Personalized Devotions (1000 points)
- Offline Mode (1500 points)

## 💬 Social Features

### Chat System
- **1:1 Messaging**: Private conversations with friends
- **Group Chats**: Community discussions (premium feature)
- **Real-time**: Instant message delivery

### Friends & Community
- Send and accept friend requests
- View friends' progress and achievements
- Compare statistics and compete on leaderboards

## 🔧 Development

### Adding New Questions
Questions are stored in the PostgreSQL database. Use the admin interface or directly insert into the `questions` table:

```sql
INSERT INTO questions (question, options, correct_answer, difficulty, category, verse_reference, explanation)
VALUES (
  'Who was the first king of Israel?',
  '["Saul", "David", "Solomon", "Samuel"]',
  'Saul',
  'easy',
  'Old Testament History',
  '1 Samuel 10:24',
  'Saul was anointed as the first king of Israel by the prophet Samuel.'
);
```

### Adding New Badges
Badges are automatically awarded based on conditions. Add new badges in the `badges` table:

```sql
INSERT INTO badges (name, description, icon, condition_type, condition_value)
VALUES (
  'Scholar',
  'Answer 100 questions correctly',
  'graduation-cap',
  'correct_answers',
  100
);
```

### API Development
The app uses Encore.ts for type-safe API development. APIs are automatically generated and available in the frontend via:

```typescript
import backend from '~backend/client';

// Call any backend API with full type safety
const gameSession = await backend.game.createSession({
  difficulty: 'medium',
  category: 'New Testament'
});
```

## 🔄 Deployment

This app is auto-deployed via Leap's GitHub integration:
1. Push changes to the `main` branch
2. Leap automatically builds and deploys
3. Environment variables are managed through Leap's Secrets UI
4. Database migrations run automatically

## 🧪 Testing

The app includes comprehensive testing:
- **Backend**: Encore.ts built-in testing
- **Frontend**: Vitest for unit and integration tests
- **E2E**: Playwright for end-to-end testing

Run tests with:
```bash
npm test
```

## 🔒 Security

### Authentication
- JWT-based authentication via Clerk
- Secure session management
- Role-based access control for premium features

### Data Privacy
- Row Level Security (RLS) on all user data
- CORS properly configured
- Environment variables for sensitive data
- No client-side storage of sensitive information

## 📱 PWA Features

- **Offline Support**: Cache questions for offline play
- **Push Notifications**: Daily reminders and streak notifications
- **App-like Experience**: Install on mobile devices
- **Performance**: Optimized loading and caching

## 🙌 Contributing

Contributions are welcome! Areas where you can help:

### Content
- Add new Bible trivia questions
- Improve question explanations
- Suggest new game modes

### Features
- UI/UX improvements
- New badge conditions
- Enhanced analytics
- Performance optimizations

### Process
1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 🐛 Troubleshooting

### Common Issues

#### Authentication Errors
- Verify Clerk keys in environment variables
- Check that Clerk webhook endpoints are configured
- Ensure JWT validation is working in backend

#### PCSM Not Working
- Verify Supabase credentials
- Check Edge Function logs in Supabase dashboard
- Ensure RLS policies are correctly configured
- See [PCSM Setup Guide](./PCSM_SETUP.md) for detailed troubleshooting

#### Build Errors
- Clear node_modules and reinstall dependencies
- Check that all environment variables are set
- Verify Encore.ts service configuration

### Debug Mode
Enable debug logging:
```env
VITE_DEBUG_PCSM=true
VITE_DEBUG_MODE=true
```

## 📜 License

MIT © [Kate Studios LLC](https://katestudiosllc.com)

## 🎯 Roadmap

### Upcoming Features
- [ ] Multiplayer real-time games
- [ ] Voice narration for questions
- [ ] Advanced AI-powered question generation
- [ ] Scripture memorization challenges
- [ ] Denominational question filters
- [ ] Comprehensive study plans
- [ ] Teacher/student classroom mode

### Technical Improvements
- [ ] Enhanced offline support
- [ ] Advanced caching strategies
- [ ] Real-time leaderboards
- [ ] Push notification system
- [ ] Advanced analytics dashboard

---

*This project is powered by Leap, built with love by a non-developer founder determined to bring fun and faith together. The PCSM analytics system provides deep insights into user engagement and learning patterns to make Bible study more effective and enjoyable.*

## 🔗 Links

- **Live App**: [Your Leap Preview URL]
- **Documentation**: [PCSM Setup Guide](./PCSM_SETUP.md)
- **Support**: Open an issue or contact [Kate Studios LLC](https://katestudiosllc.com)
- **Encore.ts Docs**: [encore.dev](https://encore.dev)
- **Clerk Docs**: [clerk.com/docs](https://clerk.com/docs)
- **Supabase Docs**: [supabase.com/docs](https://supabase.com/docs)