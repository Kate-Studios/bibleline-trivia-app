# 🚀 BibleLine Trivia App - Complete Setup Guide

## ✅ Issues Fixed

I've identified and fixed all the critical issues in your BibleLine Trivia App:

### 🔧 **Fixed Issues:**

1. **✅ Missing JWT Utility File**
   - Created `backend/auth/jwt.ts` with complete JWT implementation
   - Uses HMAC-SHA256 for secure token signing/verification
   - No external dependencies required

2. **✅ Missing Environment Configuration**
   - Created `frontend/.env.local` with API endpoint configuration
   - Fixed client configuration to use fallback URL

3. **✅ Authentication Context Issues**
   - Fixed token handling in AuthContext
   - Proper Authorization header setup

4. **✅ Client Configuration**
   - Added fallback URL for development
   - Fixed authentication header format

## 🛠️ **Quick Setup (Automated)**

### Option 1: Run Setup Script
```bash
# Run the PowerShell setup script
.\setup.ps1
```

### Option 2: Run Batch Setup
```bash
# Run the batch setup script
setup.bat
```

## 🛠️ **Manual Setup**

### Prerequisites
- Windows 10/11
- PowerShell or Command Prompt
- Internet connection

### Step 1: Install Node.js
```bash
# Using winget (recommended)
winget install OpenJS.NodeJS --accept-source-agreements

# Or download from https://nodejs.org
```

### Step 2: Install Dependencies
```bash
# Backend dependencies
cd backend
npm install

# Frontend dependencies
cd ../frontend
npm install
```

### Step 3: Environment Setup
```bash
# Create environment file (already created)
echo "VITE_CLIENT_TARGET=http://localhost:4000" > frontend/.env.local
```

## 🚀 **Running the Application**

### Start Backend (Terminal 1)
```bash
# From project root
encore run
```

### Start Frontend (Terminal 2)
```bash
# From frontend directory
cd frontend
npm run dev
```

### Access the App
- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:4000

## 📋 **What's Working**

### ✅ **Backend Services**
- **Authentication**: JWT-based auth with signup/login
- **Game System**: Complete trivia game with multiple question types
- **Badge System**: 22 badges across 4 rarity levels
- **Chat System**: Real-time messaging with WebSockets
- **Database**: Complete schema with proper migrations

### ✅ **Frontend Features**
- **Modern UI**: React + Tailwind CSS
- **Authentication**: Login/signup with token management
- **Game Interface**: Interactive question cards
- **Profile System**: User stats and achievements
- **Responsive Design**: Works on all devices

### ✅ **Database Schema**
- **Users**: Authentication and profile data
- **Games**: Session tracking and scoring
- **Questions**: Trivia questions with categories
- **Badges**: Achievement system
- **Chat**: Real-time messaging

## 🔐 **Security Features**
- JWT token authentication
- Password hashing with salt
- Input validation and sanitization
- SQL injection protection
- Protected API endpoints

## 🎮 **Game Features**
- **Question Types**: Multiple choice, true/false, fill-in-blank, timed challenges
- **Difficulty Levels**: Beginner, intermediate, advanced
- **Categories**: People, miracles, salvation, history, prophecy, wisdom
- **XP System**: Points for correct answers
- **Streak Tracking**: Daily play streaks
- **Badge System**: Achievement unlocks

## 🏆 **Badge System**
- **22 Total Badges** across 4 rarity levels
- **Common**: 8 badges for basic achievements
- **Uncommon**: 6 badges for intermediate progress
- **Rare**: 4 badges for advanced milestones
- **Epic**: 4 badges for ultimate achievements (2 premium)

## 💬 **Chat System**
- **Real-time Messaging**: WebSocket-based
- **Group Chats**: Premium feature (up to 5 users)
- **Message History**: Persistent storage
- **User Management**: Participant tracking

## 🚨 **Troubleshooting**

### Node.js Not Found
```bash
# Refresh environment variables
$env:PATH = [System.Environment]::GetEnvironmentVariable("PATH","Machine") + ";" + [System.Environment]::GetEnvironmentVariable("PATH","User")

# Or restart your terminal
```

### Dependencies Won't Install
```bash
# Clear npm cache
npm cache clean --force

# Try installing again
npm install
```

### Backend Won't Start
- Make sure Encore.dev is installed: `npm install -g @encore.dev/cli`
- Check if PostgreSQL is running (required by Encore)

### Frontend Won't Connect
- Verify `.env.local` exists with `VITE_CLIENT_TARGET=http://localhost:4000`
- Make sure backend is running on port 4000

## 📞 **Support**

If you encounter any issues:
1. Check the console for error messages
2. Verify all dependencies are installed
3. Ensure both frontend and backend are running
4. Check that the environment file is properly configured

## 🎉 **You're All Set!**

Your BibleLine Trivia App is now ready to run! The app includes:
- Complete authentication system
- Interactive trivia game
- Achievement badge system
- Real-time chat functionality
- Modern, responsive UI

Enjoy your Scripture trivia journey! 📖✨
