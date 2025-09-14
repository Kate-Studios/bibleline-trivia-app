# BibleLine Trivia App Setup Script
Write-Host "Setting up BibleLine Trivia App..." -ForegroundColor Green
Write-Host ""

# Step 1: Install Node.js
Write-Host "Step 1: Installing Node.js..." -ForegroundColor Yellow
try {
    winget install OpenJS.NodeJS --accept-source-agreements
    Write-Host "Node.js installed successfully!" -ForegroundColor Green
} catch {
    Write-Host "Failed to install Node.js via winget. Please install manually from https://nodejs.org" -ForegroundColor Red
}

# Step 2: Refresh environment variables
Write-Host "Step 2: Refreshing environment variables..." -ForegroundColor Yellow
$env:PATH = [System.Environment]::GetEnvironmentVariable("PATH","Machine") + ";" + [System.Environment]::GetEnvironmentVariable("PATH","User")

# Step 3: Install backend dependencies
Write-Host "Step 3: Installing backend dependencies..." -ForegroundColor Yellow
Set-Location backend
try {
    npm install
    Write-Host "Backend dependencies installed successfully!" -ForegroundColor Green
} catch {
    Write-Host "Failed to install backend dependencies. Make sure Node.js is installed." -ForegroundColor Red
}

# Step 4: Install frontend dependencies
Write-Host "Step 4: Installing frontend dependencies..." -ForegroundColor Yellow
Set-Location ..\frontend
try {
    npm install
    Write-Host "Frontend dependencies installed successfully!" -ForegroundColor Green
} catch {
    Write-Host "Failed to install frontend dependencies. Make sure Node.js is installed." -ForegroundColor Red
}

# Step 5: Create environment file
Write-Host "Step 5: Creating environment file..." -ForegroundColor Yellow
"VITE_CLIENT_TARGET=http://localhost:4000" | Out-File -FilePath ".env.local" -Encoding UTF8
Write-Host "Environment file created!" -ForegroundColor Green

# Step 6: Setup complete
Write-Host ""
Write-Host "Setup complete!" -ForegroundColor Green
Write-Host ""
Write-Host "To start the application:" -ForegroundColor Cyan
Write-Host "1. Open a new terminal and run: encore run" -ForegroundColor White
Write-Host "2. Open another terminal and run: cd frontend && npm run dev" -ForegroundColor White
Write-Host ""
Write-Host "The app will be available at:" -ForegroundColor Cyan
Write-Host "- Frontend: http://localhost:5173" -ForegroundColor White
Write-Host "- Backend: http://localhost:4000" -ForegroundColor White
Write-Host ""

Set-Location ..
