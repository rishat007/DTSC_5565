#!/bin/bash

# SafeText Guardian Frontend Setup Script
echo "🚀 Setting up SafeText Guardian Frontend..."

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js 16+ first."
    echo "   Download from: https://nodejs.org/"
    exit 1
fi

# Check Node.js version
NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 16 ]; then
    echo "❌ Node.js version 16+ is required. Current version: $(node -v)"
    exit 1
fi

echo "✅ Node.js $(node -v) detected"

# Check if npm is installed
if ! command -v npm &> /dev/null; then
    echo "❌ npm is not installed. Please install npm first."
    exit 1
fi

echo "✅ npm $(npm -v) detected"

# Install dependencies
echo "📦 Installing dependencies..."
npm install

if [ $? -ne 0 ]; then
    echo "❌ Failed to install dependencies"
    exit 1
fi

echo "✅ Dependencies installed successfully"

# Create .env file if it doesn't exist
if [ ! -f .env ]; then
    echo "📝 Creating .env file..."
    cat > .env << EOF
VITE_API_BASE_URL=http://localhost:8001
VITE_APP_NAME=SafeText Guardian
VITE_APP_VERSION=1.0.0
EOF
    echo "✅ .env file created"
else
    echo "✅ .env file already exists"
fi

echo ""
echo "🎉 Frontend setup completed successfully!"
echo ""
echo "📋 Next steps:"
echo "   1. Make sure your backend API is running on http://localhost:8001"
echo "   2. Start the development server: npm run dev"
echo "   3. Open http://localhost:3000 in your browser"
echo ""
echo "🔐 Demo credentials:"
echo "   Admin: admin@example.com / admin123"
echo "   Teacher: teacher@example.com / teacher123"
echo "   Parent: parent@example.com / parent123"
echo "   Student: student@example.com / student123"
echo ""
echo "📚 For more information, see README.md"
