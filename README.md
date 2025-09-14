# BibleLine Trivia App

**BibleLine** is a mobile-friendly, KJV-only Bible trivia game designed to help users engage with Scripture daily. With game modes, XP, badges, and chat features, BibleLine makes studying the Bible fun, interactive, and community-driven.

## ✨ Features

- 🎮 **Game Modes**: Multiple Choice, True/False, Fill-in-the-Blank, and Timed Challenges.
- 💬 **Chat**: Real-time 1:1 and group messaging.
- 🏅 **Badges & Achievements**: 22 badges to unlock, including premium-exclusive ones.
- 📖 **Trivia Database**: Over 200 hand-curated KJV-only Bible questions.
- 🔐 **Authentication**: Secure sign-up and login powered by [Clerk](https://clerk.com).
- 💎 **Premium Tier**: Access to exclusive group chats and rare badges.
- 📱 **Progressive Web App (PWA)** ready.

## 🔧 Tech Stack

- **Frontend**: React, TypeScript, Vite, Tailwind CSS
- **Backend**: Encore.ts
- **Authentication**: Clerk
- **Database**: PostgreSQL

## 📁 Project Structure

```
.
├── backend/
│   ├── auth/         # User authentication, profiles, and chat
│   ├── badges/       # Badge logic and data
│   ├── game/         # Game session and stats management
│   └── trivia/       # Question management
├── frontend/
│   ├── components/   # Reusable React components
│   ├── contexts/     # Application-wide state management
│   ├── hooks/        # Custom React hooks
│   ├── pages/        # Page components for routing
│   └── public/       # Static assets
└── encore.app
```

## 🚀 Getting Started

1.  **Set up Environment Variables**:
    *   Create a file named `frontend/.env.local`.
    *   Add your Clerk Publishable Key to this file. You can find this in your [Clerk Dashboard](https://dashboard.clerk.com/last-active?path=api-keys).

        ```
        VITE_CLERK_PUBLISHABLE_KEY=pk_test_...
        ```

    *   In the Leap UI, go to the **Secrets** tab and add a secret named `ClerkSecretKey` with your Clerk Secret Key.

2.  **Run the Application**:
    Once your environment is configured, simply run the app. Leap will handle installing dependencies and starting the services.

## 🔄 Deployment

This app is auto-deployed from GitHub via Leap’s GitHub integration. Any push to the `main` branch updates the live app.

## 🙌 Contributing

Contributions are welcome! If you'd like to help improve questions, fix bugs, or suggest features:

1.  Fork the repo.
2.  Make changes in a new branch.
3.  Open a pull request.

Or open an Issue for bugs or ideas.

## 📜 License

MIT © [Kate Studios LLC](https://katestudiosllc.com)

---

_This project is powered by Leap, built with love by a non-developer founder determined to bring fun and faith together._
