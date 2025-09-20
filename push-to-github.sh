#!/bin/bash

# Push Pump AI Moderation Bot to GitHub

echo "🚀 Pushing Pump AI Moderation Bot to GitHub..."
echo "=============================================="
echo ""

# Check if we're in the right directory
if [ ! -f "package.json" ]; then
    echo "❌ Error: package.json not found. Please run this script from the project root directory."
    exit 1
fi

# Check git status
echo "📊 Current Git Status:"
git status --short
echo ""

# Check remote
echo "🔗 Remote Configuration:"
git remote -v
echo ""

echo "🔐 Authentication Options:"
echo "=========================="
echo ""
echo "To push to GitHub, you'll need to authenticate. Choose one option:"
echo ""
echo "1. 🔑 Personal Access Token (Recommended)"
echo "   - Go to: https://github.com/settings/tokens"
echo "   - Generate new token with 'repo' permissions"
echo "   - Use token as password when prompted"
echo ""
echo "2. 🔐 SSH Key (Alternative)"
echo "   - Set up SSH keys in GitHub"
echo "   - Change remote URL to SSH: git remote set-url origin git@github.com:cesarazaelm/-pump-ai-moderation-bot.git"
echo ""
echo "3. 🌐 GitHub CLI (If available)"
echo "   - Install: brew install gh"
echo "   - Authenticate: gh auth login"
echo ""

# Try to push
echo "🚀 Attempting to push to GitHub..."
echo ""

# Check if GitHub CLI is available
if command -v gh &> /dev/null; then
    echo "✅ GitHub CLI detected. Using GitHub CLI for authentication..."
    gh auth status 2>/dev/null
    if [ $? -eq 0 ]; then
        echo "✅ Already authenticated with GitHub CLI"
        git push -u origin main
        if [ $? -eq 0 ]; then
            echo ""
            echo "🎉 SUCCESS! Code pushed to GitHub!"
            echo "📱 View your repository at:"
            echo "   https://github.com/cesarazaelm/-pump-ai-moderation-bot"
            echo ""
            echo "📊 Repository includes:"
            echo "   ✅ Complete TypeScript source code"
            echo "   ✅ Comprehensive README with usage instructions"
            echo "   ✅ MIT License"
            echo "   ✅ Proper package.json with all dependencies"
            echo "   ✅ TypeScript configuration"
            echo "   ✅ .gitignore for Node.js projects"
            echo "   ✅ GitHub setup documentation"
            exit 0
        fi
    else
        echo "🔐 GitHub CLI not authenticated. Please run: gh auth login"
    fi
fi

# Try regular push (will prompt for credentials)
echo "🔐 Attempting regular push (will prompt for GitHub credentials)..."
echo ""

# Set up credential helper for macOS
git config --global credential.helper osxkeychain 2>/dev/null || true

# Attempt push
git push -u origin main

if [ $? -eq 0 ]; then
    echo ""
    echo "🎉 SUCCESS! Code pushed to GitHub!"
    echo "📱 View your repository at:"
    echo "   https://github.com/cesarazaelm/-pump-ai-moderation-bot"
    echo ""
    echo "📊 Repository includes:"
    echo "   ✅ Complete TypeScript source code"
    echo "   ✅ Comprehensive README with usage instructions"
    echo "   ✅ MIT License"
    echo "   ✅ Proper package.json with all dependencies"
    echo "   ✅ TypeScript configuration"
    echo "   ✅ .gitignore for Node.js projects"
    echo "   ✅ GitHub setup documentation"
    echo ""
    echo "🎯 Next steps:"
    echo "   1. Add repository topics/tags in GitHub"
    echo "   2. Install dependencies: npm install"
    echo "   3. Build project: npm run build"
    echo "   4. Start using: npm start"
else
    echo ""
    echo "❌ Push failed. Please try one of these solutions:"
    echo ""
    echo "🔧 Solution 1: Personal Access Token"
    echo "   1. Go to: https://github.com/settings/tokens"
    echo "   2. Click 'Generate new token (classic)'"
    echo "   3. Select 'repo' scope"
    echo "   4. Copy the token"
    echo "   5. Run: git push -u origin main"
    echo "   6. Use your GitHub username and the token as password"
    echo ""
    echo "🔧 Solution 2: SSH Key"
    echo "   1. Generate SSH key: ssh-keygen -t ed25519 -C 'your_email@example.com'"
    echo "   2. Add to GitHub: https://github.com/settings/ssh/new"
    echo "   3. Change remote: git remote set-url origin git@github.com:cesarazaelm/-pump-ai-moderation-bot.git"
    echo "   4. Push: git push -u origin main"
    echo ""
    echo "🔧 Solution 3: GitHub CLI"
    echo "   1. Install: brew install gh"
    echo "   2. Authenticate: gh auth login"
    echo "   3. Push: git push -u origin main"
fi

echo ""
echo "🎯 Your Pump AI Moderation Bot is ready for GitHub! 🚀"

