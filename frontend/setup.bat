@echo off
REM SafeText Guardian Frontend Setup Script for Windows

echo 🚀 Setting up SafeText Guardian Frontend...

REM Check if Node.js is installed
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Node.js is not installed. Please install Node.js 16+ first.
    echo    Download from: https://nodejs.org/
    pause
    exit /b 1
)

echo ✅ Node.js detected

REM Check if npm is installed
npm --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ npm is not installed. Please install npm first.
    pause
    exit /b 1
)

echo ✅ npm detected

REM Install dependencies
echo 📦 Installing dependencies...
npm install

if %errorlevel% neq 0 (
    echo ❌ Failed to install dependencies
    pause
    exit /b 1
)

echo ✅ Dependencies installed successfully

REM Create .env file if it doesn't exist
if not exist .env (
    echo 📝 Creating .env file...
    echo VITE_API_BASE_URL=http://localhost:8001 > .env
    echo VITE_APP_NAME=SafeText Guardian >> .env
    echo VITE_APP_VERSION=1.0.0 >> .env
    echo ✅ .env file created
) else (
    echo ✅ .env file already exists
)

echo.
echo 🎉 Frontend setup completed successfully!
echo.
echo 📋 Next steps:
echo    1. Make sure your backend API is running on http://localhost:8001
echo    2. Start the development server: npm run dev
echo    3. Open http://localhost:3000 in your browser
echo.
echo 🔐 Demo credentials:
echo    Admin: admin@example.com / admin123
echo    Teacher: teacher@example.com / teacher123
echo    Parent: parent@example.com / parent123
echo    Student: student@example.com / student123
echo.
echo 📚 For more information, see README.md
pause
