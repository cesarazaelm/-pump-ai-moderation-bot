#!/bin/bash

# Create GitHub Repository for Pump AI Moderation Bot

echo "🐙 GitHub Repository Creation Helper"
echo "===================================="
echo ""

# Check if we're in the right directory
if [ ! -f "package.json" ]; then
    echo "❌ Error: package.json not found. Please run this script from the project root directory."
    exit 1
fi

echo "✅ Project files found. Ready to create GitHub repository!"
echo ""

# Get GitHub username
echo "📝 Please provide your GitHub information:"
read -p "GitHub Username: " GITHUB_USERNAME

if [ -z "$GITHUB_USERNAME" ]; then
    echo "❌ GitHub username is required!"
    exit 1
fi

# Repository name
REPO_NAME="pump-ai-moderation-bot"
REPO_URL="https://github.com/${GITHUB_USERNAME}/${REPO_NAME}.git"

echo ""
echo "🔗 Repository will be created at: ${REPO_URL}"
echo ""

# Ask for confirmation
read -p "Continue? (y/N): " -n 1 -r
echo
if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo "❌ Cancelled."
    exit 1
fi

echo ""
echo "🚀 Setting up GitHub repository..."

# Add remote origin
echo "🔗 Adding remote origin..."
git remote add origin "$REPO_URL" 2>/dev/null || git remote set-url origin "$REPO_URL"

# Set main branch
echo "🌿 Setting main branch..."
git branch -M main

echo ""
echo "📋 Next Steps:"
echo "=============="
echo ""
echo "1. 🌐 Go to: https://github.com/new"
echo "2. 📝 Repository name: ${REPO_NAME}"
echo "3. 📄 Description: AI-powered pump.fun chat moderation bot with voice replies and OBS integration"
echo "4. 🌍 Choose Public or Private visibility"
echo "5. ❌ DO NOT initialize with README, .gitignore, or license (we already have them)"
echo "6. ✅ Click 'Create repository'"
echo ""
echo "7. 🚀 After creating the repository, run:"
echo "   git push -u origin main"
echo ""

# Check if GitHub CLI is available
if command -v gh &> /dev/null; then
    echo "🎉 GitHub CLI detected! Would you like to create the repository automatically?"
    read -p "Create with GitHub CLI? (y/N): " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        echo "🚀 Creating repository with GitHub CLI..."
        gh repo create "$REPO_NAME" --public --description "AI-powered pump.fun chat moderation bot with voice replies and OBS integration"
        
        if [ $? -eq 0 ]; then
            echo "✅ Repository created successfully!"
            echo "🚀 Pushing code to GitHub..."
            git push -u origin main
            
            if [ $? -eq 0 ]; then
                echo ""
                echo "🎉 SUCCESS! Your repository is now live at:"
                echo "   https://github.com/${GITHUB_USERNAME}/${REPO_NAME}"
                echo ""
                echo "📊 Repository includes:"
                echo "   ✅ Complete TypeScript source code"
                echo "   ✅ Comprehensive README with usage instructions"
                echo "   ✅ MIT License"
                echo "   ✅ Proper package.json with all dependencies"
                echo "   ✅ TypeScript configuration"
                echo "   ✅ .gitignore for Node.js projects"
                echo ""
                echo "🎯 Next steps:"
                echo "   1. Add repository topics/tags in GitHub"
                echo "   2. Install dependencies: npm install"
                echo "   3. Build project: npm run build"
                echo "   4. Start using: npm start"
            else
                echo "❌ Failed to push code to GitHub. Please check your credentials."
            fi
        else
            echo "❌ Failed to create repository with GitHub CLI."
            echo "📋 Please create it manually using the steps above."
        fi
    fi
else
    echo "📝 GitHub CLI not found. Please create the repository manually using the steps above."
fi

echo ""
echo "🔧 Additional Setup:"
echo "==================="
echo ""
echo "📋 After creating the repository, consider adding these topics:"
echo "   pump-fun, chat-bot, ai, moderation, voice, tts, obs, streaming, websocket, typescript, nodejs, openai, crypto, solana"
echo ""
echo "🔧 Repository settings to configure:"
echo "   - Enable Issues (for bug reports and feature requests)"
echo "   - Enable Wiki (for additional documentation)"
echo "   - Enable Projects (for project management)"
echo "   - Set up branch protection rules (for main branch)"
echo ""
echo "🎉 Your Pump AI Moderation Bot is ready for GitHub! 🚀"

