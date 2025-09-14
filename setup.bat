@echo off
echo Setting up BibleLine Trivia App...
echo.

echo Step 1: Installing Node.js...
winget install OpenJS.NodeJS --accept-source-agreements
echo.

echo Step 2: Refreshing environment variables...
call refreshenv
echo.

echo Step 3: Installing backend dependencies...
cd backend
npm install
echo.

echo Step 4: Installing frontend dependencies...
cd ..\frontend
npm install
echo.

echo Step 5: Creating environment file...
echo VITE_CLIENT_TARGET=http://localhost:4000 > .env.local
echo.

echo Step 6: Setup complete!
echo.
echo To start the application:
echo 1. Open a new terminal and run: encore run
echo 2. Open another terminal and run: cd frontend && npm run dev
echo.
pause
