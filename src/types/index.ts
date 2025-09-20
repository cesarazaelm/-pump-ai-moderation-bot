/**
 * Core types for the Pump AI Moderation Bot
 */

export interface BotConfig {
  roomId: string
  token?: string
  blacklist: string[]
  cooldownSeconds: number
  replyEnabled: boolean
  replyChance: number
  openaiApiKey?: string
  ttsLanguage?: string
  ttsSpeed?: number
  obsEnabled?: boolean
  obsWebSocketUrl?: string
  obsPassword?: string
}

export interface ChatMessage {
  id: string
  roomId: string
  username: string
  userAddress: string
  message: string
  profile_image: string
  timestamp: Date
  messageType: string
  expiresAt: number
}

export interface ModerationAction {
  type: 'delete' | 'warn' | 'allow'
  reason?: string
  message: ChatMessage
}

export interface AIResponse {
  text: string
  shouldReply: boolean
  confidence: number
  reasoning?: string
}

export interface VoiceConfig {
  enabled: boolean
  language: string
  speed: number
  voice: string
  outputFormat: 'wav' | 'mp3'
  obsIntegration: boolean
}

export interface OBSConfig {
  enabled: boolean
  websocketUrl: string
  password?: string
  sceneName?: string
  sourceName?: string
}

export interface UserCooldown {
  userAddress: string
  lastMessageTime: number
  messageCount: number
  warnings: number
}

export interface BotStatus {
  connected: boolean
  roomId: string
  messagesProcessed: number
  moderationActions: number
  aiReplies: number
  uptime: number
  lastActivity: Date
}

export type LogLevel = 'debug' | 'info' | 'warn' | 'error'

export interface Logger {
  debug(message: string, ...args: unknown[]): void
  info(message: string, ...args: unknown[]): void
  warn(message: string, ...args: unknown[]): void
  error(message: string, ...args: unknown[]): void
}

export interface EventEmitter {
  on(event: string, listener: (...args: unknown[]) => void): void
  off(event: string, listener: (...args: unknown[]) => void): void
  emit(event: string, ...args: unknown[]): void
}

