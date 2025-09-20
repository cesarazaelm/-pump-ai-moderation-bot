/**
 * Pump.fun WebSocket client for real-time chat integration
 */

import WebSocket from 'ws'
import { EventEmitter } from 'events'
import { ChatMessage, Logger } from '../types/index.js'

export class PumpClient extends EventEmitter {
  private ws: WebSocket | null = null
  private roomId: string
  private token?: string
  private connected: boolean = false
  private reconnectAttempts: number = 0
  private maxReconnectAttempts: number = 10
  private reconnectDelay: number = 5000
  private pingInterval: NodeJS.Timeout | null = null
  private lastPong: number = Date.now()
  private ackId: number = 0
  private pendingAcks: Map<number, { event: string; timestamp: number }> = new Map()
  private logger: Logger

  constructor(roomId: string, token?: string, logger: Logger = console) {
    super()
    this.roomId = roomId
    this.token = token
    this.logger = logger
  }

  public async connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        this.logger.info(`Connecting to pump.fun chat room: ${this.roomId}`)
        
        const wsUrl = 'wss://livechat.pump.fun/socket.io/?EIO=4&transport=websocket'
        const headers: Record<string, string> = {
          'Host': 'livechat.pump.fun',
          'Connection': 'Upgrade',
          'Pragma': 'no-cache',
          'Cache-Control': 'no-cache',
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/138.0.0.0 Safari/537.36',
          'Upgrade': 'websocket',
          'Origin': 'https://pump.fun',
          'Sec-WebSocket-Version': '13',
          'Accept-Encoding': 'gzip, deflate, br, zstd',
          'Accept-Language': 'en-US,en;q=0.9',
          'Sec-WebSocket-Extensions': 'permessage-deflate; client_max_window_bits'
        }

        if (this.token) {
          headers['auth-token'] = this.token
        }

        this.ws = new WebSocket(wsUrl, { headers })

        this.ws.on('open', () => {
          this.logger.info('WebSocket connection established')
          this.connected = true
          this.reconnectAttempts = 0
          this.startPing()
          this.emit('connected')
          resolve()
        })

        this.ws.on('message', (data: Buffer) => {
          this.handleMessage(data.toString())
        })

        this.ws.on('close', (code: number, reason: string) => {
          this.logger.warn(`WebSocket closed: ${code} - ${reason}`)
          this.connected = false
          this.stopPing()
          this.emit('disconnected', { code, reason })
          this.attemptReconnect()
        })

        this.ws.on('error', (error: Error) => {
          this.logger.error('WebSocket error:', error)
          this.emit('error', error)
          reject(error)
        })

        // Timeout after 30 seconds
        setTimeout(() => {
          if (!this.connected) {
            reject(new Error('Connection timeout'))
          }
        }, 30000)

      } catch (error) {
        this.logger.error('Failed to create WebSocket connection:', error)
        reject(error)
      }
    })
  }

  public disconnect(): void {
    this.logger.info('Disconnecting from pump.fun')
    this.connected = false
    this.stopPing()
    
    if (this.ws) {
      this.ws.close()
      this.ws = null
    }
    
    this.emit('disconnected')
  }

  public sendMessage(message: string): void {
    if (!this.connected || !this.ws) {
      this.logger.warn('Cannot send message: not connected')
      return
    }

    const ackId = this.getNextAckId()
    this.pendingAcks.set(ackId, { event: 'sendMessage', timestamp: Date.now() })
    
    const payload = `42${ackId}["sendMessage",{"roomId":"${this.roomId}","message":"${message.replace(/"/g, '\\"')}"}]`
    this.ws.send(payload)
    
    this.logger.debug(`Sent message: ${message}`)
  }

  public async deleteMessage(messageId: string, reason: string = 'Moderated'): Promise<boolean> {
    if (!this.token) {
      this.logger.warn('Cannot delete message: no token provided')
      return false
    }

    try {
      const url = `https://livechat.pump.fun/chat/moderation/rooms/${encodeURIComponent(this.roomId)}/messages/${encodeURIComponent(messageId)}/delete`
      
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.token}`,
          'auth-token': this.token,
          'Origin': 'https://pump.fun',
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        },
        body: JSON.stringify({ reason })
      })

      if (response.ok) {
        this.logger.info(`Message deleted: ${messageId}`)
        return true
      } else {
        this.logger.warn(`Failed to delete message: ${response.status} ${response.statusText}`)
        return false
      }
    } catch (error) {
      this.logger.error('Error deleting message:', error)
      return false
    }
  }

  public isConnected(): boolean {
    return this.connected
  }

  private handleMessage(data: string): void {
    const messageType = data.match(/^(\d+)/)?.[1]
    
    switch (messageType) {
      case '0': // Connect
        this.handleConnect(data)
        break
      case '40': // Connected acknowledgment
        this.handleConnectedAck(data)
        break
      case '42': // Event
        this.handleEvent(data)
        break
      case '43': // Event with acknowledgment
        this.handleEventWithAck(data)
        break
      case '430': // Numbered acknowledgment
      case '431':
      case '432':
      case '433':
      case '434':
      case '435':
      case '436':
      case '437':
      case '438':
      case '439':
        this.handleNumberedAck(data)
        break
      case '2': // Ping
        this.handlePing(data)
        break
      case '3': // Pong
        this.handlePong(data)
        break
      default:
        this.logger.debug(`Unknown message type: ${messageType}`)
    }
  }

  private handleConnect(data: string): void {
    const jsonData = data.substring(1)
    const connectData = JSON.parse(jsonData)
    
    if (connectData.pingInterval) {
      this.startPing(connectData.pingInterval)
    }

    const payload = {
      origin: 'https://pump.fun',
      timestamp: Date.now(),
      token: this.token
    }
    
    this.send(`40${JSON.stringify(payload)}`)
  }

  private handleConnectedAck(data: string): void {
    const joinAckId = this.getNextAckId()
    this.pendingAcks.set(joinAckId, { event: 'joinRoom', timestamp: Date.now() })
    
    this.send(`42${joinAckId}["joinRoom",{"roomId":"${this.roomId}"}]`)
  }

  private handleEvent(data: string): void {
    try {
      const eventData = JSON.parse(data.substring(2))
      const [eventName, payload] = eventData

      switch (eventName) {
        case 'setCookie':
          this.requestMessageHistory()
          break
        case 'newMessage':
          this.handleNewMessage(payload)
          break
        case 'userLeft':
          this.emit('userLeft', payload)
          break
        case 'messageDeleted':
          this.emit('messageDeleted', payload)
          break
        default:
          this.logger.debug(`Unknown event: ${eventName}`)
      }
    } catch (error) {
      this.logger.error('Error parsing event:', error)
    }
  }

  private handleEventWithAck(data: string): void {
    try {
      const ackData = JSON.parse(data.substring(2))
      const eventData = ackData[0]
      
      if (eventData && eventData.messages) {
        this.emit('messageHistory', eventData.messages)
      } else if (Array.isArray(eventData)) {
        this.emit('messageHistory', eventData)
      }
    } catch (error) {
      this.logger.error('Error parsing acknowledgment:', error)
    }
  }

  private handleNumberedAck(data: string): void {
    try {
      const messageType = data.match(/^(\d+)/)?.[1]
      if (!messageType) return
      
      const ackId = parseInt(messageType.substring(2))
      const pendingAck = this.pendingAcks.get(ackId)
      
      if (pendingAck) {
        this.pendingAcks.delete(ackId)
        this.logger.debug(`Received ack ${messageType} for ${pendingAck.event}`)
      }
      
      const ackData = JSON.parse(data.substring(3))
      
      if (pendingAck?.event === 'joinRoom') {
        this.requestMessageHistory()
      } else if (pendingAck?.event === 'getMessageHistory') {
        const payload = ackData[0]
        if (Array.isArray(payload)) {
          this.emit('messageHistory', payload)
        } else if (payload && Array.isArray(payload.messages)) {
          this.emit('messageHistory', payload.messages)
        }
      }
    } catch (error) {
      this.logger.error('Error parsing numbered acknowledgment:', error)
    }
  }

  private handlePing(data: string): void {
    this.send('3') // Send pong
    this.lastPong = Date.now()
  }

  private handlePong(data: string): void {
    this.lastPong = Date.now()
  }

  private handleNewMessage(message: any): void {
    const normalizedMessage: ChatMessage = {
      id: message.id,
      roomId: message.roomId,
      username: message.username,
      userAddress: message.userAddress,
      message: message.message,
      profile_image: message.profile_image,
      timestamp: new Date(message.timestamp),
      messageType: message.messageType,
      expiresAt: message.expiresAt
    }
    
    this.emit('message', normalizedMessage)
  }

  private requestMessageHistory(): void {
    const historyAckId = this.getNextAckId()
    this.pendingAcks.set(historyAckId, { event: 'getMessageHistory', timestamp: Date.now() })
    
    this.send(`42${historyAckId}["getMessageHistory",{"roomId":"${this.roomId}","before":null,"limit":100}]`)
  }

  private send(data: string): void {
    if (this.ws && this.connected) {
      this.ws.send(data)
    }
  }

  private getNextAckId(): number {
    const currentId = this.ackId
    this.ackId = (this.ackId + 1) % 10
    return currentId
  }

  private startPing(interval: number = 25000): void {
    this.stopPing()
    this.pingInterval = setInterval(() => {
      if (Date.now() - this.lastPong > 60000) {
        this.logger.warn('No pong received, reconnecting...')
        this.disconnect()
      }
    }, Math.min(interval, 15000))
  }

  private stopPing(): void {
    if (this.pingInterval) {
      clearInterval(this.pingInterval)
      this.pingInterval = null
    }
  }

  private attemptReconnect(): void {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      this.logger.error('Max reconnection attempts reached')
      this.emit('maxReconnectAttemptsReached')
      return
    }

    this.reconnectAttempts++
    const delay = Math.min(this.reconnectDelay * Math.pow(2, this.reconnectAttempts - 1), 30000)
    
    this.logger.info(`Attempting to reconnect in ${delay}ms (attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts})`)
    
    setTimeout(() => {
      this.connect().catch(error => {
        this.logger.error('Reconnection failed:', error)
      })
    }, delay)
  }
}

