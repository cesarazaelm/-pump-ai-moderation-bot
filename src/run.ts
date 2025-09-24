#!/usr/bin/env node

/**
 * Main entry point for the Pump AI Moderation Bot
 * Enhanced with interactive setup wizard and live testing
 */

import { existsSync } from 'fs'
import { readFile } from 'fs/promises'
import { PumpClient } from './client/PumpClient.js'
import { ModerationEngine } from './moderation/ModerationEngine.js'
import { AIReplyEngine } from './reply/AIReplyEngine.js'
import { SetupWizard } from './setup/SetupWizard.js'
import { LiveTestMode } from './test/LiveTestMode.js'
import { BotConfig, Logger, OBSConfig, VoiceConfig } from './types/index.js'

interface CliOptions {
  roomId: string | null
  token: string | null
  blacklist: string[]
  cooldownSeconds: number
  replyEnabled: boolean
  replyChance: number
  openaiApiKey: string | null
  ttsLanguage: string
  ttsSpeed: number
  obsEnabled: boolean
  obsWebSocketUrl: string | null
  obsPassword: string | null
  heliusApiKey: string | null
  setup: boolean
  test: boolean
}

class BotLogger implements Logger {
  debug(message: string, ...args: unknown[]): void {
    if (process.env['NODE_ENV'] === 'development') {
      console.log(`[DEBUG] ${message}`, ...args)
    }
  }

  info(message: string, ...args: unknown[]): void {
    console.log(`[INFO] ${message}`, ...args)
  }

  warn(message: string, ...args: unknown[]): void {
    console.warn(`[WARN] ${message}`, ...args)
  }

  error(message: string, ...args: unknown[]): void {
    console.error(`[ERROR] ${message}`, ...args)
  }
}

function printUsage(): void {
  console.log(`
🤖 Pump AI Moderation Bot
=========================

Usage: npm start [options]

Interactive Setup:
  --setup, -s              Run interactive setup wizard
  --test, -t               Run live testing mode with saved config

Required Environment Variables:
  PUMP_ROOM_ID          Token address (room ID) to connect to

Optional Environment Variables:
  PUMP_TOKEN            JWT token for authentication and message deletion
  PUMP_BLACKLIST        Comma-separated list of words to auto-delete
  PUMP_COOLDOWN_SECONDS Per-user message cooldown in seconds (default: 5)
  PUMP_REPLY_ENABLED    Enable AI replies (true/false, default: false)
  PUMP_REPLY_CHANCE     Chance of AI replying to messages (0-1, default: 0.1)
  OPENAI_API_KEY        OpenAI API key for AI responses
  TTS_LANGUAGE          Text-to-speech language (default: en)
  TTS_SPEED             TTS playback speed (default: 1.0)
  OBS_ENABLED           Enable OBS integration (true/false, default: false)
  OBS_WEBSOCKET_URL     OBS WebSocket URL (default: ws://localhost:4455)
  OBS_PASSWORD          OBS WebSocket password (optional)
  HELIUS_API_KEY        Helius RPC API key for blockchain data

CLI Arguments:
  --room <ROOM_ID>              Token address to connect to
  --token <TOKEN>               JWT authentication token
  --blacklist <WORDS>           Comma-separated blacklisted words
  --cooldown <SECONDS>          Per-user cooldown in seconds
  --reply-enabled               Enable AI replies
  --reply-chance <CHANCE>       Reply probability (0-1)
  --openai-key <KEY>            OpenAI API key
  --tts-language <LANG>         TTS language code
  --tts-speed <SPEED>           TTS playback speed
  --obs-enabled                 Enable OBS integration
  --obs-url <URL>               OBS WebSocket URL
  --obs-password <PASS>         OBS WebSocket password
  --helius-key <KEY>            Helius RPC API key for blockchain data
  --help, -h                    Show this help message

Examples:
  # Interactive setup (recommended)
  npm start -- --setup

  # Live testing mode
  npm start -- --test

  # Basic moderation only
  PUMP_ROOM_ID=YOUR_TOKEN npm start

  # With AI replies and voice
  PUMP_ROOM_ID=YOUR_TOKEN OPENAI_API_KEY=your_key PUMP_REPLY_ENABLED=true npm start

  # Using CLI arguments
  npm start -- --room YOUR_TOKEN --token YOUR_JWT --reply-enabled --obs-enabled
`)
}

function parseArgs(argv: string[]): CliOptions {
  const args = [...argv]

  // Default values from environment variables
  let roomId: string | null = process.env['PUMP_ROOM_ID'] || null
  let token: string | null = process.env['PUMP_TOKEN'] || null
  let blacklist: string[] = process.env['PUMP_BLACKLIST']
    ? process.env['PUMP_BLACKLIST'].split(',').map(w => w.trim()).filter(Boolean)
    : []
  let cooldownSeconds: number = process.env['PUMP_COOLDOWN_SECONDS']
    ? parseInt(process.env['PUMP_COOLDOWN_SECONDS'], 10)
    : 5
  let replyEnabled: boolean = process.env['PUMP_REPLY_ENABLED'] === 'true'
  let replyChance: number = process.env['PUMP_REPLY_CHANCE']
    ? parseFloat(process.env['PUMP_REPLY_CHANCE'])
    : 0.1
  let openaiApiKey: string | null = process.env['OPENAI_API_KEY'] || null
  let ttsLanguage: string = process.env['TTS_LANGUAGE'] || 'en'
  let ttsSpeed: number = process.env['TTS_SPEED']
    ? parseFloat(process.env['TTS_SPEED'])
    : 1.0
  let obsEnabled: boolean = process.env['OBS_ENABLED'] === 'true'
  let obsWebSocketUrl: string | null = process.env['OBS_WEBSOCKET_URL'] || 'ws://localhost:4455'
  let obsPassword: string | null = process.env['OBS_PASSWORD'] || null
  let heliusApiKey: string | null = process.env['HELIUS_API_KEY'] || null
  let setup: boolean = false
  let test: boolean = false

  // Parse CLI arguments
  for (let i = 0; i < args.length; i++) {
    const arg = args[i]

    switch (arg) {
      case '--help':
      case '-h':
        printUsage()
        process.exit(0)
        break

      case '--setup':
      case '-s':
        setup = true
        break

      case '--test':
      case '-t':
        test = true
        break

      case '--room':
        roomId = args[i + 1] || null
        i++
        break

      case '--token':
        token = args[i + 1] || null
        i++
        break

      case '--blacklist':
        blacklist = (args[i + 1] || '').split(',').map(w => w.trim()).filter(Boolean)
        i++
        break

      case '--cooldown':
        cooldownSeconds = parseInt(args[i + 1] || '5', 10)
        i++
        break

      case '--reply-enabled':
        replyEnabled = true
        break

      case '--reply-chance':
        replyChance = parseFloat(args[i + 1] || '0.1')
        i++
        break

      case '--openai-key':
        openaiApiKey = args[i + 1] || null
        i++
        break

      case '--tts-language':
        ttsLanguage = args[i + 1] || 'en'
        i++
        break

      case '--tts-speed':
        ttsSpeed = parseFloat(args[i + 1] || '1.0')
        i++
        break

      case '--obs-enabled':
        obsEnabled = true
        break

      case '--obs-url':
        obsWebSocketUrl = args[i + 1] || 'ws://localhost:4455'
        i++
        break

      case '--obs-password':
        obsPassword = args[i + 1] || null
        i++
        break

      case '--helius-key':
        heliusApiKey = args[i + 1] || null
        i++
        break
    }
  }

  return {
    roomId,
    token,
    blacklist,
    cooldownSeconds,
    replyEnabled,
    replyChance,
    openaiApiKey,
    ttsLanguage,
    ttsSpeed,
    obsEnabled,
    obsWebSocketUrl,
    obsPassword,
    heliusApiKey,
    setup,
    test
  }
}

async function runSetupWizard(): Promise<void> {
  console.log('🔧 Starting Setup Wizard...\n')
  const wizard = new SetupWizard()
  const config = await wizard.start()

  // Ask if user wants to test immediately
  const { createInterface } = await import('readline')
  const rl = createInterface({
    input: process.stdin,
    output: process.stdout
  })

  const answer = await new Promise<string>((resolve) => {
    rl.question('\n🧪 Would you like to start live testing now? (y/n): ', resolve)
  })

  rl.close()

  if (answer.toLowerCase().startsWith('y')) {
    console.log('\n🚀 Starting Live Test Mode...\n')
    const testMode = new LiveTestMode(config)
    await testMode.start()
  }
}

async function runTestMode(): Promise<void> {
  const configPath = './bot-config.json'
  if (!existsSync(configPath)) {
    console.error('❌ No configuration found. Please run setup first: npm start -- --setup')
    process.exit(1)
  }

  try {
    const configData = await readFile(configPath, 'utf-8')
    const config: BotConfig = JSON.parse(configData)

    console.log('🧪 Starting Live Test Mode...\n')
    const testMode = new LiveTestMode(config)
    await testMode.start()
  } catch (error) {
    console.error('❌ Failed to load configuration:', error)
    process.exit(1)
  }
}

async function main(): Promise<void> {
  const logger = new BotLogger()

  logger.info('🤖 Starting Pump AI Moderation Bot...')

  // Parse arguments
  const options = parseArgs(process.argv.slice(2))

  // Handle setup mode
  if (options.setup) {
    await runSetupWizard()
    return
  }

  // Handle test mode
  if (options.test) {
    await runTestMode()
    return
  }

  // Legacy CLI mode for backward compatibility
  logger.info('⚠️  Legacy CLI mode detected. Consider using --setup for better experience.\n')

  // Validate required options
  if (!options.roomId) {
    logger.error('❌ PUMP_ROOM_ID is required! Use --setup for interactive configuration.')
    printUsage()
    process.exit(1)
  }

  // Validate reply settings
  if (options.replyEnabled && !options.openaiApiKey) {
    logger.warn('⚠️  AI replies enabled but no OpenAI API key provided')
    options.replyEnabled = false
  }

  if (options.replyChance < 0 || options.replyChance > 1) {
    logger.error('❌ Reply chance must be between 0 and 1')
    process.exit(1)
  }

  // Create configuration
  const config: BotConfig = {
    roomId: options.roomId,
    token: options.token || undefined,
    blacklist: options.blacklist,
    cooldownSeconds: options.cooldownSeconds,
    replyEnabled: options.replyEnabled,
    replyChance: options.replyChance,
    openaiApiKey: options.openaiApiKey || undefined,
    heliusApiKey: options.heliusApiKey || undefined
  }

  const voiceConfig: VoiceConfig = {
    enabled: options.replyEnabled,
    language: options.ttsLanguage,
    speed: options.ttsSpeed,
    voice: 'default',
    outputFormat: 'wav',
    obsIntegration: options.obsEnabled
  }

  const obsConfig: OBSConfig = {
    enabled: options.obsEnabled,
    websocketUrl: options.obsWebSocketUrl || 'ws://localhost:4455',
    password: options.obsPassword || undefined,
    sceneName: 'Chat Overlay',
    sourceName: 'AI Response'
  }

  // Log configuration
  logger.info(`📍 Room ID: ${config.roomId}`)
  logger.info(`🔐 Token: ${config.token ? 'Provided' : 'Not provided'}`)
  logger.info(`🚫 Blacklist: ${config.blacklist.length} words`)
  logger.info(`⏱️  Cooldown: ${config.cooldownSeconds}s`)
  logger.info(`🤖 AI Replies: ${config.replyEnabled ? 'Enabled' : 'Disabled'}`)
  logger.info(`🎲 Reply Chance: ${(config.replyChance * 100).toFixed(1)}%`)
  logger.info(`🎤 Voice: ${voiceConfig.enabled ? 'Enabled' : 'Disabled'}`)
  logger.info(`📺 OBS: ${obsConfig.enabled ? 'Enabled' : 'Disabled'}`)
  logger.info(`🔗 Helius API: ${config.heliusApiKey ? 'Provided' : 'Not provided'}`)
  logger.info('')

  // Initialize components
  const client = new PumpClient(config.roomId, config.token, logger)
  const moderation = new ModerationEngine(config.blacklist, config.cooldownSeconds, logger)
  const aiReply = new AIReplyEngine(
    config.openaiApiKey,
    config.replyEnabled,
    config.replyChance,
    voiceConfig,
    obsConfig,
    logger
  )

  // Set up event handlers
  client.on('connected', () => {
    logger.info('✅ Connected to pump.fun chat!')
  })

  client.on('disconnected', (data) => {
    logger.warn(`❌ Disconnected from chat: ${data?.reason || 'Unknown reason'}`)
  })

  client.on('message', async (message) => {
    try {
      // Moderate the message
      const action = moderation.moderateMessage(message)

      if (action.type === 'delete') {
        await client.deleteMessage(message.id, action.reason || 'Moderated')
        logger.info(`🗑️  Deleted message from ${message.username}: ${action.reason}`)
      }

      // Process for AI reply if message was allowed
      if (action.type === 'allow' && config.replyEnabled) {
        await aiReply.processMessage(message)
      }

    } catch (error) {
      logger.error('Error processing message:', error)
    }
  })

  aiReply.on('sendReply', (replyText: string) => {
    client.sendMessage(replyText)
  })

  aiReply.on('obsBroadcast', (text: string) => {
    logger.info(`📺 Broadcasting to OBS: ${text}`)
  })

  // Graceful shutdown
  const shutdown = async (signal: string) => {
    logger.info(`\n🛑 Received ${signal}, shutting down gracefully...`)

    try {
      client.disconnect()
      logger.info('✅ Disconnected from chat')
      logger.info('✅ Shutdown complete')
      process.exit(0)
    } catch (error) {
      logger.error('❌ Error during shutdown:', error)
      process.exit(1)
    }
  }

  process.on('SIGINT', () => shutdown('SIGINT'))
  process.on('SIGTERM', () => shutdown('SIGTERM'))

  // Connect to chat
  try {
    await client.connect()
    logger.info('🚀 Bot is now running! Press Ctrl+C to stop.')
  } catch (error) {
    logger.error('❌ Failed to connect to chat:', error)
    process.exit(1)
  }
}

// Handle uncaught errors
process.on('uncaughtException', (error) => {
  console.error('❌ Uncaught Exception:', error)
  process.exit(1)
})

process.on('unhandledRejection', (reason) => {
  console.error('❌ Unhandled Rejection:', reason)
  process.exit(1)
})

// Start the bot
main().catch((error) => {
  console.error('❌ Failed to start bot:', error)
  process.exit(1)
})