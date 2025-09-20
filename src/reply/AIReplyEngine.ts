/**
 * AI-powered reply engine with TTS and OBS integration
 */

import { EventEmitter } from 'events'
import OpenAI from 'openai'
import { generateSpeech } from 'google-tts-api'
import Speaker from 'speaker'
import WavDecoder from 'wav'
import PQueue from 'p-queue'
import { ChatMessage, AIResponse, VoiceConfig, OBSConfig, Logger } from '../types/index.js'

export class AIReplyEngine extends EventEmitter {
  private openai: OpenAI | null = null
  private replyEnabled: boolean
  private replyChance: number
  private voiceConfig: VoiceConfig
  private obsConfig: OBSConfig
  private logger: Logger
  private replyQueue: PQueue
  private isSpeaking: boolean = false
  private stats = {
    aiRequests: 0,
    repliesGenerated: 0,
    voiceOutputs: 0,
    obsBroadcasts: 0
  }

  constructor(
    openaiApiKey: string | undefined,
    replyEnabled: boolean,
    replyChance: number,
    voiceConfig: VoiceConfig,
    obsConfig: OBSConfig,
    logger: Logger = console
  ) {
    super()
    this.replyEnabled = replyEnabled
    this.replyChance = replyChance
    this.voiceConfig = voiceConfig
    this.obsConfig = obsConfig
    this.logger = logger
    
    // Initialize OpenAI if API key provided
    if (openaiApiKey) {
      this.openai = new OpenAI({
        apiKey: openaiApiKey
      })
      this.logger.info('OpenAI client initialized')
    } else {
      this.logger.warn('No OpenAI API key provided - AI replies disabled')
    }
    
    // Initialize reply queue with concurrency limit
    this.replyQueue = new PQueue({ concurrency: 1 })
  }

  public async processMessage(message: ChatMessage): Promise<void> {
    if (!this.replyEnabled || !this.openai) {
      return
    }

    // Random chance to reply
    if (Math.random() > this.replyChance) {
      return
    }

    await this.replyQueue.add(async () => {
      try {
        const response = await this.generateAIResponse(message)
        
        if (response.shouldReply) {
          this.stats.repliesGenerated++
          this.logger.info(`AI Response: ${response.text}`)
          
          // Send text reply to chat
          this.emit('sendReply', response.text)
          
          // Generate and play voice
          if (this.voiceConfig.enabled) {
            await this.generateAndPlayVoice(response.text)
          }
          
          // Broadcast to OBS if enabled
          if (this.obsConfig.enabled) {
            await this.broadcastToOBS(response.text)
          }
        }
      } catch (error) {
        this.logger.error('Error processing AI reply:', error)
      }
    })
  }

  public updateConfig(
    replyEnabled: boolean,
    replyChance: number,
    voiceConfig: Partial<VoiceConfig>,
    obsConfig: Partial<OBSConfig>
  ): void {
    this.replyEnabled = replyEnabled
    this.replyChance = replyChance
    this.voiceConfig = { ...this.voiceConfig, ...voiceConfig }
    this.obsConfig = { ...this.obsConfig, ...obsConfig }
    
    this.logger.info('AI Reply Engine config updated')
  }

  public getStats() {
    return { ...this.stats }
  }

  public isCurrentlySpeaking(): boolean {
    return this.isSpeaking
  }

  private async generateAIResponse(message: ChatMessage): Promise<AIResponse> {
    if (!this.openai) {
      return { text: '', shouldReply: false, confidence: 0 }
    }

    try {
      this.stats.aiRequests++
      
      const systemPrompt = `You are a helpful AI moderator for a pump.fun token chat. 
      You should respond to chat messages with helpful, engaging, and sometimes humorous comments.
      Keep responses concise (1-2 sentences max) and appropriate for a crypto community.
      Don't be overly promotional, but you can acknowledge good sentiment and community spirit.
      If someone is asking questions about the token or crypto, provide helpful information.
      Be friendly and maintain a positive atmosphere.`

      const userPrompt = `Chat message from ${message.username}: "${message.message}"
      
      Should you reply to this message? If yes, provide a brief, engaging response.`

      const completion = await this.openai.chat.completions.create({
        model: 'gpt-3.5-turbo',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        max_tokens: 100,
        temperature: 0.7
      })

      const responseText = completion.choices[0]?.message?.content?.trim() || ''
      
      // Determine if we should reply based on response quality
      const shouldReply = responseText.length > 0 && 
                         !responseText.toLowerCase().includes('i cannot') &&
                         !responseText.toLowerCase().includes('i should not')

      return {
        text: responseText,
        shouldReply,
        confidence: shouldReply ? 0.8 : 0.2,
        reasoning: shouldReply ? 'Generated appropriate response' : 'Response not suitable for chat'
      }
    } catch (error) {
      this.logger.error('Error generating AI response:', error)
      return { text: '', shouldReply: false, confidence: 0, reasoning: 'AI request failed' }
    }
  }

  private async generateAndPlayVoice(text: string): Promise<void> {
    if (this.isSpeaking) {
      this.logger.debug('Already speaking, skipping voice generation')
      return
    }

    try {
      this.isSpeaking = true
      this.stats.voiceOutputs++
      
      this.logger.debug(`Generating voice for: ${text}`)
      
      // Generate speech using Google TTS
      const audioBuffer = await generateSpeech(text, {
        lang: this.voiceConfig.language,
        slow: false,
        host: 'https://translate.google.com'
      })
      
      // Convert to WAV format for Speaker
      const wavBuffer = await this.convertToWav(audioBuffer)
      
      // Play audio through speakers
      await this.playAudio(wavBuffer)
      
      this.logger.debug('Voice output completed')
      
    } catch (error) {
      this.logger.error('Error generating voice:', error)
    } finally {
      this.isSpeaking = false
    }
  }

  private async convertToWav(audioBuffer: Buffer): Promise<Buffer> {
    // For now, return the buffer as-is
    // In a real implementation, you might need to convert from MP3 to WAV
    return audioBuffer
  }

  private async playAudio(audioBuffer: Buffer): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        const speaker = new Speaker({
          channels: 1,
          bitDepth: 16,
          sampleRate: 22050
        })

        speaker.on('close', () => {
          resolve()
        })

        speaker.on('error', (error) => {
          reject(error)
        })

        speaker.write(audioBuffer)
        speaker.end()
      } catch (error) {
        reject(error)
      }
    })
  }

  private async broadcastToOBS(text: string): Promise<void> {
    if (!this.obsConfig.enabled) {
      return
    }

    try {
      this.stats.obsBroadcasts++
      
      // In a real implementation, you would connect to OBS WebSocket
      // and update a text source or trigger a scene change
      this.logger.debug(`Broadcasting to OBS: ${text}`)
      
      // Example OBS WebSocket integration would go here
      // const obs = new OBSWebSocket()
      // await obs.connect({ address: this.obsConfig.websocketUrl, password: this.obsConfig.password })
      // await obs.setInputSettings(this.obsConfig.sourceName, { text: text })
      
      this.emit('obsBroadcast', text)
      
    } catch (error) {
      this.logger.error('Error broadcasting to OBS:', error)
    }
  }

  public async testVoice(text: string = 'Hello! This is a test of the voice system.'): Promise<void> {
    this.logger.info(`Testing voice with: ${text}`)
    await this.generateAndPlayVoice(text)
  }

  public async testAI(prompt: string = 'Say hello to the chat'): Promise<void> {
    if (!this.openai) {
      this.logger.warn('OpenAI not available for testing')
      return
    }

    try {
      const testMessage: ChatMessage = {
        id: 'test',
        roomId: 'test',
        username: 'TestUser',
        userAddress: 'test',
        message: prompt,
        profile_image: '',
        timestamp: new Date(),
        messageType: 'REGULAR',
        expiresAt: Date.now() + 3600000
      }

      const response = await this.generateAIResponse(testMessage)
      this.logger.info(`AI Test Response: ${response.text}`)
    } catch (error) {
      this.logger.error('AI test failed:', error)
    }
  }
}

