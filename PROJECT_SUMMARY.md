# Pump AI Moderation Bot - Project Summary

## 🎯 Project Overview
This is a comprehensive AI-powered moderation bot for pump.fun chat rooms with voice replies and OBS integration capabilities.

## 📁 Project Structure
```
pump-ai-moderation-bot/
├── src/
│   ├── client/
│   │   └── PumpClient.ts          # WebSocket client for pump.fun
│   ├── moderation/
│   │   └── ModerationEngine.ts    # Chat moderation logic
│   ├── reply/
│   │   └── AIReplyEngine.ts       # AI replies and TTS
│   ├── types/
│   │   └── index.ts               # TypeScript interfaces
│   └── run.ts                     # CLI entry point
├── package.json                   # Dependencies and scripts
├── tsconfig.json                  # TypeScript configuration
├── README.md                      # Documentation
├── LICENSE                        # MIT License
├── .gitignore                     # Git ignore rules
├── .cursor-workspace              # Cursor workspace config
└── pump-ai-moderation-bot.code-workspace  # VS Code workspace
```

## 🚀 Key Features
- **Real-time Chat Monitoring**: WebSocket connection to pump.fun
- **AI-Powered Moderation**: OpenAI GPT integration for intelligent responses
- **Voice Replies**: Google TTS API with audio output
- **OBS Integration**: WebSocket connection to OBS Studio
- **Modular Architecture**: Separated concerns for maintainability
- **CLI Interface**: Command-line configuration and control
- **Database Storage**: SQLite for persistent configuration

## 🛠️ Technology Stack
- **Runtime**: Node.js with TypeScript
- **WebSocket**: `ws` library for real-time communication
- **AI**: OpenAI GPT API
- **TTS**: Google TTS API
- **Audio**: `speaker` and `wav` libraries
- **Database**: SQLite with `better-sqlite3`
- **Web Server**: Express.js for dashboard
- **Queue**: `p-queue` for rate limiting

## 📋 Available Scripts
- `npm run build` - Compile TypeScript
- `npm start` - Build and run the bot
- `npm run dev` - Watch mode for development
- `npm run clean` - Clean build artifacts

## 🔧 Configuration
The bot accepts CLI arguments and environment variables:
- `roomId` (required) - Token address for the chat room
- `token` - Authentication token
- `blacklist` - Comma-separated banned words
- `cooldownSeconds` - Cooldown between messages
- `replyEnabled` - Enable AI replies
- `replyChance` - Probability of AI responses

## 🎮 Cursor Integration
This project is configured for optimal Cursor development:
- **Workspace Settings**: Optimized for TypeScript development
- **Tasks**: Pre-configured build, start, and development tasks
- **Launch Configurations**: Debug configurations for different scenarios
- **Extensions**: Recommended extensions for the best experience

## 📚 Documentation
- `README.md` - Complete setup and usage guide
- `AUTHENTICATION_GUIDE.md` - GitHub authentication help
- `GITHUB_SETUP.md` - Repository setup instructions

## 🔗 GitHub Repository
- **Remote**: `https://github.com/cesarazaelm/-pump-ai-moderation-bot.git`
- **Status**: Initialized and ready for push

## 🎯 Next Steps
1. Complete the implementation of placeholder files
2. Set up environment variables (API keys)
3. Test the bot with a real pump.fun room
4. Customize moderation rules and AI responses
5. Deploy to production server

## 💡 Development Tips
- Use Cursor's built-in Git interface for easy version control
- Leverage the pre-configured tasks for common operations
- Use the debug configurations for testing different scenarios
- Check the README for detailed setup instructions
