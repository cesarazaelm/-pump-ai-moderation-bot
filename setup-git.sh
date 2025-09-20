#!/bin/bash

# Setup Git repository for Pump AI Moderation Bot

echo "🚀 Setting up Git repository for Pump AI Moderation Bot..."
echo "========================================================"

# Navigate to project directory
cd "$(dirname "$0")"
echo "📍 Current directory: $(pwd)"

# Initialize git repository
echo "🔧 Initializing Git repository..."
git init

# Add all files
echo "📁 Adding files to Git..."
git add .

# Create initial commit
echo "💾 Creating initial commit..."
git commit -m "🎉 Initial commit: Pump AI Moderation Bot

✨ Features:
- WebSocket client for pump.fun chat integration
- AI-powered reply engine with OpenAI GPT
- Text-to-Speech with Google TTS API
- OBS Studio integration for streaming
- Advanced moderation with blacklist & cooldowns
- Comprehensive CLI with environment variables
- Modular TypeScript architecture

🛠️ Tech Stack:
- Node.js 18+ with TypeScript
- WebSocket client (ws@8)
- OpenAI API integration
- Google TTS for voice synthesis
- OBS WebSocket for streaming
- Strict TypeScript configuration

Ready for deployment and community use! 🚀"

echo ""
echo "✅ Git repository initialized successfully!"
echo ""
echo "📊 Repository status:"
git status --short

echo ""
echo "🔗 Next steps to create GitHub repository:"
echo "1. Go to https://github.com/new"
echo "2. Create a new repository named 'pump-ai-moderation-bot'"
echo "3. Copy the repository URL"
echo "4. Run: git remote add origin <repository-url>"
echo "5. Run: git push -u origin main"
echo ""
echo "📝 Or use GitHub CLI if available:"
echo "gh repo create pump-ai-moderation-bot --public --description 'AI-powered pump.fun chat moderation bot with voice replies and OBS integration'"
echo ""
echo "🎯 Repository is ready for GitHub! 🎉"

