/**
 * Moderation engine for pump.fun chat
 */

import { EventEmitter } from 'events'
import { ChatMessage, ModerationAction, UserCooldown, Logger } from '../types/index.js'

export class ModerationEngine extends EventEmitter {
  private blacklist: string[]
  private cooldownSeconds: number
  private userCooldowns: Map<string, UserCooldown> = new Map()
  private logger: Logger
  private stats = {
    messagesProcessed: 0,
    messagesDeleted: 0,
    warningsIssued: 0,
    usersWarned: 0
  }

  constructor(blacklist: string[], cooldownSeconds: number, logger: Logger = console) {
    super()
    this.blacklist = blacklist.map(word => word.toLowerCase().trim())
    this.cooldownSeconds = cooldownSeconds
    this.logger = logger
    
    // Clean up old cooldowns every 5 minutes
    setInterval(() => {
      this.cleanupCooldowns()
    }, 5 * 60 * 1000)
  }

  public moderateMessage(message: ChatMessage): ModerationAction {
    this.stats.messagesProcessed++
    
    const action = this.analyzeMessage(message)
    
    if (action.type === 'delete') {
      this.stats.messagesDeleted++
      this.logger.info(`Deleting message from ${message.username}: ${message.message}`)
    } else if (action.type === 'warn') {
      this.stats.warningsIssued++
      this.logger.warn(`Warning issued to ${message.username}: ${action.reason}`)
    }
    
    this.emit('moderationAction', action)
    return action
  }

  public updateBlacklist(newBlacklist: string[]): void {
    this.blacklist = newBlacklist.map(word => word.toLowerCase().trim())
    this.logger.info(`Blacklist updated: ${this.blacklist.length} words`)
  }

  public updateCooldown(seconds: number): void {
    this.cooldownSeconds = seconds
    this.logger.info(`Cooldown updated: ${seconds} seconds`)
  }

  public getStats() {
    return { ...this.stats }
  }

  public getUserCooldown(userAddress: string): UserCooldown | undefined {
    return this.userCooldowns.get(userAddress)
  }

  public clearUserCooldown(userAddress: string): void {
    this.userCooldowns.delete(userAddress)
    this.logger.debug(`Cleared cooldown for user: ${userAddress}`)
  }

  private analyzeMessage(message: ChatMessage): ModerationAction {
    const now = Date.now()
    const userAddress = message.userAddress
    const messageText = message.message.toLowerCase()

    // Check for blacklisted words
    const blacklistMatch = this.checkBlacklist(messageText)
    if (blacklistMatch) {
      return {
        type: 'delete',
        reason: `Blacklisted word: ${blacklistMatch}`,
        message
      }
    }

    // Check cooldown
    if (this.cooldownSeconds > 0) {
      const cooldownAction = this.checkCooldown(userAddress, now)
      if (cooldownAction) {
        return cooldownAction
      }
    }

    // Check for spam patterns
    const spamAction = this.checkSpam(message)
    if (spamAction) {
      return spamAction
    }

    // Check for excessive caps
    const capsAction = this.checkExcessiveCaps(message)
    if (capsAction) {
      return capsAction
    }

    // Message is allowed
    this.updateUserCooldown(userAddress, now)
    return {
      type: 'allow',
      message
    }
  }

  private checkBlacklist(messageText: string): string | null {
    for (const word of this.blacklist) {
      if (word.length === 0) continue
      
      // Exact word boundary match
      const regex = new RegExp(`\\b${this.escapeRegex(word)}\\b`, 'i')
      if (regex.test(messageText)) {
        return word
      }
    }
    return null
  }

  private checkCooldown(userAddress: string, now: number): ModerationAction | null {
    const cooldown = this.userCooldowns.get(userAddress)
    
    if (cooldown) {
      const timeSinceLastMessage = now - cooldown.lastMessageTime
      const cooldownMs = this.cooldownSeconds * 1000
      
      if (timeSinceLastMessage < cooldownMs) {
        const remainingSeconds = Math.ceil((cooldownMs - timeSinceLastMessage) / 1000)
        
        // Increase warning count
        cooldown.warnings++
        cooldown.messageCount++
        
        // Delete message if too many warnings
        if (cooldown.warnings >= 3) {
          return {
            type: 'delete',
            reason: `Spam: ${cooldown.warnings} warnings, ${remainingSeconds}s cooldown`,
            message: { ...cooldown } as any
          }
        }
        
        return {
          type: 'warn',
          reason: `Cooldown: ${remainingSeconds}s remaining`,
          message: { ...cooldown } as any
        }
      }
    }
    
    return null
  }

  private checkSpam(message: ChatMessage): ModerationAction | null {
    const userAddress = message.userAddress
    const cooldown = this.userCooldowns.get(userAddress)
    
    if (cooldown && cooldown.messageCount > 10) {
      const timeWindow = 5 * 60 * 1000 // 5 minutes
      const recentMessages = cooldown.messageCount
      
      if (recentMessages > 10) {
        return {
          type: 'delete',
          reason: `Spam: ${recentMessages} messages in 5 minutes`,
          message
        }
      }
    }
    
    return null
  }

  private checkExcessiveCaps(message: ChatMessage): ModerationAction | null {
    const messageText = message.message
    const capsCount = (messageText.match(/[A-Z]/g) || []).length
    const totalChars = messageText.length
    
    if (totalChars > 10 && capsCount / totalChars > 0.7) {
      return {
        type: 'warn',
        reason: 'Excessive caps usage',
        message
      }
    }
    
    return null
  }

  private updateUserCooldown(userAddress: string, now: number): void {
    const existing = this.userCooldowns.get(userAddress)
    
    if (existing) {
      existing.lastMessageTime = now
      existing.messageCount++
      
      // Reset warnings if enough time has passed
      if (now - existing.lastMessageTime > 10 * 60 * 1000) { // 10 minutes
        existing.warnings = Math.max(0, existing.warnings - 1)
      }
    } else {
      this.userCooldowns.set(userAddress, {
        userAddress,
        lastMessageTime: now,
        messageCount: 1,
        warnings: 0
      })
    }
  }

  private cleanupCooldowns(): void {
    const now = Date.now()
    const maxAge = 60 * 60 * 1000 // 1 hour
    
    for (const [userAddress, cooldown] of this.userCooldowns.entries()) {
      if (now - cooldown.lastMessageTime > maxAge) {
        this.userCooldowns.delete(userAddress)
      }
    }
    
    this.logger.debug(`Cleaned up cooldowns. Active users: ${this.userCooldowns.size}`)
  }

  private escapeRegex(string: string): string {
    return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  }
}

