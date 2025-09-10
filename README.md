[README.md](https://github.com/user-attachments/files/22247057/README.md)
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
  - 20 badges total (Common to Epic)
  - 10 exclusive premium badges

- 📖 **Trivia Database**
  - 200+ hand-curated KJV-only Bible questions (expanding to 3,000)
  - Age-appropriate content for kids, teens, and adults

- 🔐 **Authentication**
  - Secure login system using Leap’s built-in auth

- 💎 **Premium Tier** ($4.99/month)
  - Access to exclusive group chat and rare badges
  - Premium does NOT include unlimited questions or AI chat

- 📱 **Progressive Web App (PWA)** ready

## 🔧 Tech Stack

- Frontend: React + TypeScript (via Leap.dev)
- Backend: Leap Internal DB + Auth (no Firebase)
- Hosting: Leap
- Source Control: GitHub
- Future Tools: Stripe (for subscriptions), Brevo (emails)

## 📁 Project Structure

```
📦 bibleline-trivia-app
 ┣ 📂client        → Frontend code (React + TSX)
 ┣ 📂server        → Backend routes, question logic, chat handling
 ┣ 📂shared        → Type definitions and shared utilities
 ┣ 📂functions     → Cloud functions (API handler)
 ┣ 📜 firebase.json
 ┣ 📜 package.json
 ┣ 📜 tailwind.config.ts
 ┗ 📜 tsconfig.json
```

## 🚀 Getting Started

To run locally:

```bash
git clone https://github.com/KateStudios/bibleline-trivia-app.git
cd bibleline-trivia-app
npm install
npm run dev
```

## 🔄 Deployment

This app is auto-deployed from GitHub via Leap’s GitHub integration. Any push to the `main` branch updates the live app at:

👉 [https://bibleline-trivia-app.lp.dev](https://bibleline-trivia-app.lp.dev)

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
