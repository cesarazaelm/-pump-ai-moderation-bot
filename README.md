# 🤖 Pump AI Moderation Bot

An advanced AI-powered moderation bot for pump.fun chat rooms with voice replies and OBS integration.

## ✨ Features

### 🛡️ **Smart Moderation**
- **Blacklist filtering** with exact word boundary matching
- **Per-user cooldown** system to prevent spam
- **Automatic message deletion** for violations
- **Spam pattern detection** and excessive caps warnings

### 🤖 **AI-Powered Replies**
- **OpenAI GPT integration** for contextual responses
- **Configurable reply probability** to control response frequency
- **Smart conversation analysis** to determine appropriate responses
- **Community engagement** through helpful and humorous comments

### 🎤 **Voice Integration**
- **Text-to-Speech** using Google TTS API
- **Real-time voice output** through system speakers
- **Configurable voice settings** (language, speed, voice)
- **Audio queue management** to prevent overlapping speech

### 📺 **OBS Integration**
- **WebSocket connection** to OBS Studio
- **Real-time text overlay** updates for AI responses
- **Scene and source management** for professional streaming
- **Customizable broadcast settings**

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ 
- OpenAI API key (for AI replies)
- OBS Studio (for streaming integration)

### Installation

```bash
# Clone the repository
git clone <repository-url>
cd pump-ai-moderation-bot

# Install dependencies
npm install

# Build the project
npm run build
```

### Basic Usage

```bash
# Set required environment variables
export PUMP_ROOM_ID="YOUR_TOKEN_ADDRESS"

# Optional: Set JWT token for message deletion
export PUMP_TOKEN="YOUR_JWT_TOKEN"

# Start the bot
npm start
```

### With AI Replies and Voice

```bash
# Enable AI features
export PUMP_ROOM_ID="YOUR_TOKEN_ADDRESS"
export OPENAI_API_KEY="your_openai_api_key"
export PUMP_REPLY_ENABLED="true"
export PUMP_REPLY_CHANCE="0.2"  # 20% chance to reply

# Start with AI enabled
npm start
```

### With OBS Integration

```bash
# Enable OBS features
export PUMP_ROOM_ID="YOUR_TOKEN_ADDRESS"
export OBS_ENABLED="true"
export OBS_WEBSOCKET_URL="ws://localhost:4455"
export OBS_PASSWORD="your_obs_password"

# Start with OBS enabled
npm start
```

## ⚙️ Configuration

### Environment Variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `PUMP_ROOM_ID` | ✅ | - | Token address (room ID) to connect to |
| `PUMP_TOKEN` | ❌ | - | JWT token for authentication and message deletion |
| `PUMP_BLACKLIST` | ❌ | - | Comma-separated list of words to auto-delete |
| `PUMP_COOLDOWN_SECONDS` | ❌ | `5` | Per-user message cooldown in seconds |
| `PUMP_REPLY_ENABLED` | ❌ | `false` | Enable AI replies (true/false) |
| `PUMP_REPLY_CHANCE` | ❌ | `0.1` | Chance of AI replying to messages (0-1) |
| `OPENAI_API_KEY` | ❌ | - | OpenAI API key for AI responses |
| `TTS_LANGUAGE` | ❌ | `en` | Text-to-speech language code |
| `TTS_SPEED` | ❌ | `1.0` | TTS playback speed |
| `OBS_ENABLED` | ❌ | `false` | Enable OBS integration |
| `OBS_WEBSOCKET_URL` | ❌ | `ws://localhost:4455` | OBS WebSocket URL |
| `OBS_PASSWORD` | ❌ | - | OBS WebSocket password |

### CLI Arguments

You can also use CLI arguments instead of environment variables:

```bash
npm start -- \
  --room YOUR_TOKEN_ADDRESS \
  --token YOUR_JWT_TOKEN \
  --blacklist "spam,bad,word" \
  --cooldown 10 \
  --reply-enabled \
  --reply-chance 0.15 \
  --openai-key your_api_key \
  --tts-language en \
  --obs-enabled \
  --obs-url ws://localhost:4455
```

## 🏗️ Architecture

### Modular Design

The bot is built with a modular architecture for easy maintenance and extensibility:

```
src/
├── client/
│   └── PumpClient.ts          # WebSocket client for pump.fun
├── moderation/
│   └── ModerationEngine.ts    # Message filtering and spam detection
├── reply/
│   └── AIReplyEngine.ts       # AI responses and TTS integration
├── types/
│   └── index.ts               # TypeScript type definitions
└── run.ts                     # Main CLI entry point
```

### Component Interaction

```mermaid
graph TD
    A[PumpClient] --> B[ModerationEngine]
    B --> C{Message Allowed?}
    C -->|Yes| D[AIReplyEngine]
    C -->|No| E[Delete Message]
    D --> F[Generate AI Response]
    F --> G[Text-to-Speech]
    F --> H[OBS Broadcast]
    G --> I[Audio Output]
    H --> J[Stream Overlay]
```

## 🎯 Use Cases

### 1. **Community Moderation**
- Automatically remove spam and inappropriate content
- Enforce cooldown periods to prevent message flooding
- Maintain a clean chat environment

### 2. **AI-Powered Engagement**
- Respond to community questions with helpful information
- Add humor and personality to chat interactions
- Engage with community members automatically

### 3. **Streaming Integration**
- Display AI responses as text overlays in OBS
- Create dynamic content for live streams
- Enhance viewer engagement during token launches

### 4. **Voice Commentary**
- Provide audio feedback for important chat events
- Create immersive streaming experiences
- Enable hands-free interaction with chat

## 🔧 Development

### Building

```bash
# Build TypeScript to JavaScript
npm run build

# Watch mode for development
npm run dev

# Clean build directory
npm run clean
```

### Testing

```bash
# Test basic functionality
node dist/run.js --help

# Test with minimal config
PUMP_ROOM_ID=test npm start
```

### Adding Features

The modular architecture makes it easy to add new features:

1. **New Moderation Rules**: Extend `ModerationEngine.ts`
2. **Additional AI Models**: Modify `AIReplyEngine.ts`
3. **New Voice Providers**: Update TTS integration
4. **Enhanced OBS Features**: Extend OBS WebSocket handling

## 📊 Monitoring

The bot provides comprehensive logging and statistics:

- **Message processing counts**
- **Moderation actions taken**
- **AI response generation**
- **Voice output statistics**
- **OBS broadcast metrics**

## 🔒 Security

- **JWT token authentication** for pump.fun API
- **Secure WebSocket connections** with proper headers
- **Input validation** for all user-provided data
- **Rate limiting** to prevent API abuse

## 📝 License

MIT License - see LICENSE file for details.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 🆘 Support

For issues and questions:
1. Check the documentation above
2. Review the CLI help: `npm start -- --help`
3. Check the logs for error messages
4. Open an issue on GitHub

---

**Ready to revolutionize your pump.fun community with AI-powered moderation and engagement! 🚀**

