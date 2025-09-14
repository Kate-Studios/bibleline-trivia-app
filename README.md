# BibleLine Trivia App

**BibleLine** is a mobile-friendly, KJV-only Bible trivia game designed to help users engage with Scripture daily. With game modes, XP, badges, and chat features, BibleLine makes studying the Bible fun, interactive, and community-driven.

## ✨ Features

- 🎮 **Game Modes**
  - Multiple Choice
  - True/False
  - Fill-in-the-Blank
  - Timed Challenges

- 💬 **Chat**
  - 1:1 private messages
  - Group chat (max 5 users per room)

- 🏅 **Badges & Achievements**
  - 22 badges total (Common to Epic)
  - 4 exclusive premium badges

- 📖 **Trivia Database**
  - 200+ hand-curated KJV-only Bible questions (expanding to 3,000)
  - Age-appropriate content for kids, teens, and adults

- 🔐 **Authentication**
  - Secure sign-up and login powered by [Clerk](https://clerk.com).

- 💎 **Premium Tier**
  - Access to exclusive group chat and rare badges.

- 📱 **Progressive Web App (PWA)** ready

## 🔧 Tech Stack

- **Frontend**: React, TypeScript, Vite, Tailwind CSS
- **Backend**: Encore.ts
- **Authentication**: Clerk
- **Database**: PostgreSQL

## 📁 Project Structure

```
📦 bibleline-trivia-app
 ┣ 📂backend       → Encore.ts backend services
 ┃ ┣ 📂auth        → Authentication and user management
 ┃ ┣ 📂game        → Game logic and state
 ┃ ┣ 📂trivia      → Question database
 ┃ ┗ 📂badges      → Badge and achievement system
 ┣ 📂frontend      → React + TypeScript frontend
 ┃ ┣ 📂components  → Reusable UI components
 ┃ ┣ 📂contexts    → React contexts (e.g., AuthContext)
 ┃ ┣ 📂hooks       → Custom React hooks
 ┃ ┣ 📂pages       → Page components for routing
 ┃ ┗ 📜 App.tsx     → Main application component
 ┣ 📜 README.md
 ┗ 📜 ... other config files
```

## 🚀 Getting Started

1.  **Clone the repository:**
    ```bash
    git clone https://github.com/your-username/bibleline-trivia-app.git
    cd bibleline-trivia-app
    ```

2.  **Set up Environment Variables:**
    - Create a file named `frontend/.env.local`.
    - Add your Clerk Publishable Key to this file:
      ```
      VITE_CLERK_PUBLISHABLE_KEY=pk_test_...
      ```
    - In the Leap UI, go to the **Secrets** tab and add a secret named `ClerkSecretKey` with your Clerk Secret Key. You can find your keys on the [Clerk Dashboard](https://dashboard.clerk.com/last-active?path=api-keys).

3.  **Run the application:**
    Open a terminal and run:
    ```bash
    encore run
    ```
    This will start both the backend and the frontend development server.

## 🔄 Deployment

This app is auto-deployed from GitHub via Leap’s GitHub integration. Any push to the `main` branch updates the live app.

## 🙌 Contributing

Contributions are welcome! If you'd like to help improve questions, fix bugs, or suggest features:

1. Fork the repo
2. Make changes in a new branch
3. Open a pull request

Or open an Issue for bugs or ideas.

## 📜 License

MIT © [Kate Studios LLC](https://katestudiosllc.com)

---

_This project is powered by Leap, built with love by a non-developer founder determined to bring fun and faith together._
