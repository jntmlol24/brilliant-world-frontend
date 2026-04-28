import type { WSMessage } from '../types/im'
import { WS_BASE_URL } from '../api/im'

export type WebSocketEventType = 
  | 'connect'
  | 'disconnect'
  | 'error'
  | 'message'
  | 'reconnect'
  | ' reconnectFailed'

export interface WebSocketOptions {
  url: string
  autoReconnect?: boolean
  reconnectInterval?: number
  maxReconnectAttempts?: number
  heartbeatInterval?: number
  heartbeatTimeout?: number
}

export class WebSocketManager {
  private ws: WebSocket | null = null
  private url: string
  private options: Required<WebSocketOptions>
  private reconnectAttempts: number = 0
  private heartbeatTimer: number | null = null
  private reconnectTimer: number | null = null
  private listeners: Map<WebSocketEventType, Set<Function>> = new Map()
  private messageQueue: WSMessage[] = []
  private isManualClose: boolean = false
  private userId: string | null = null

  constructor(options?: Partial<WebSocketOptions>) {
    this.url = options?.url || WS_BASE_URL
    this.options = {
      autoReconnect: options?.autoReconnect ?? true,
      reconnectInterval: options?.reconnectInterval ?? 3000,
      maxReconnectAttempts: options?.maxReconnectAttempts ?? 5,
      heartbeatInterval: options?.heartbeatInterval ?? 30000,
      heartbeatTimeout: options?.heartbeatTimeout ?? 10000
    }
  }

  connect(userId: string): Promise<void> {
    return new Promise((resolve, reject) => {
      this.userId = userId
      this.isManualClose = false
      
      try {
        const wsUrl = `${this.url}?userId=${userId}`
        this.ws = new WebSocket(wsUrl)

        this.ws.onopen = () => {
          console.log('[WebSocket] Connected successfully')
          this.reconnectAttempts = 0
          this.startHeartbeat()
          this.flushMessageQueue()
          this.emit('connect', { userId })
          resolve()
        }

        this.ws.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data) as WSMessage
            this.handleMessage(data)
          } catch (error) {
            console.error('[WebSocket] Failed to parse message:', error)
          }
        }

        this.ws.onerror = (error) => {
          console.error('[WebSocket] Error:', error)
          this.emit('error', error)
          reject(error)
        }

        this.ws.onclose = (event) => {
          console.log('[WebSocket] Connection closed:', event.code, event.reason)
          this.stopHeartbeat()
          
          if (!this.isManualClose && this.options.autoReconnect) {
            this.attemptReconnect()
          }
          
          this.emit('disconnect', { code: event.code, reason: event.reason })
        }
      } catch (error) {
        console.error('[WebSocket] Connection failed:', error)
        reject(error)
      }
    })
  }

  disconnect(): void {
    this.isManualClose = true
    this.stopHeartbeat()
    this.clearReconnectTimer()
    
    if (this.ws) {
      this.ws.close(1000, 'Manual close')
      this.ws = null
    }
  }

  send(message: WSMessage): boolean {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(message))
      return true
    } else {
      console.warn('[WebSocket] Cannot send message, not connected')
      this.messageQueue.push(message)
      return false
    }
  }

  sendChatMessage(receiverId: string, content: string, messageType: string = 'text'): string {
    const messageId = `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    
    const message: WSMessage = {
      type: 'chat',
      data: {
        receiverId,
        content,
        messageType,
        messageId
      },
      timestamp: Date.now(),
      messageId
    }

    this.send(message)
    return messageId
  }

  sendReadAck(conversationId: string, lastMessageId: string): void {
    const message: WSMessage = {
      type: 'read',
      data: {
        conversationId,
        lastMessageId,
        readTime: Date.now()
      }
    }
    this.send(message)
  }

  sendTypingIndicator(receiverId: string, isTyping: boolean): void {
    const message: WSMessage = {
      type: 'typing',
      data: {
        receiverId,
        isTyping
      }
    }
    this.send(message)
  }

  on(event: WebSocketEventType, callback: Function): void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set())
    }
    this.listeners.get(event)!.add(callback)
  }

  off(event: WebSocketEventType, callback: Function): void {
    const callbacks = this.listeners.get(event)
    if (callbacks) {
      callbacks.delete(callback)
    }
  }

  private emit(event: WebSocketEventType, data?: any): void {
    const callbacks = this.listeners.get(event)
    if (callbacks) {
      callbacks.forEach(callback => {
        try {
          callback(data)
        } catch (error) {
          console.error(`[WebSocket] Error in event listener for ${event}:`, error)
        }
      })
    }
  }

  private handleMessage(data: WSMessage): void {
    switch (data.type) {
      case 'pong':
        break
      case 'chat':
        this.emit('message', data.data)
        break
      case 'ack':
        this.emit('messageAck', data.data)
        break
      case 'system':
        this.emit('system', data.data)
        break
      default:
        console.log('[WebSocket] Unknown message type:', data.type)
    }
  }

  private startHeartbeat(): void {
    this.stopHeartbeat()
    this.heartbeatTimer = window.setInterval(() => {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        const message: WSMessage = {
          type: 'ping',
          data: {},
          timestamp: Date.now()
        }
        this.ws.send(JSON.stringify(message))
      }
    }, this.options.heartbeatInterval)
  }

  private stopHeartbeat(): void {
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer)
      this.heartbeatTimer = null
    }
  }

  private attemptReconnect(): void {
    if (this.reconnectAttempts >= this.options.maxReconnectAttempts) {
      console.error('[WebSocket] Max reconnect attempts reached')
      this.emit('reconnectFailed')
      return
    }

    this.clearReconnectTimer()
    
    this.reconnectAttempts++
    console.log(`[WebSocket] Attempting to reconnect (${this.reconnectAttempts}/${this.options.maxReconnectAttempts})...`)
    
    this.reconnectTimer = window.setTimeout(() => {
      if (this.userId) {
        this.connect(this.userId)
          .then(() => {
            console.log('[WebSocket] Reconnected successfully')
            this.emit('reconnect')
          })
          .catch((error) => {
            console.error('[WebSocket] Reconnect failed:', error)
          })
      }
    }, this.options.reconnectInterval)
  }

  private clearReconnectTimer(): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer)
      this.reconnectTimer = null
    }
  }

  private flushMessageQueue(): void {
    while (this.messageQueue.length > 0) {
      const message = this.messageQueue.shift()
      if (message) {
        this.send(message)
      }
    }
  }

  get isConnected(): boolean {
    return this.ws !== null && this.ws.readyState === WebSocket.OPEN
  }

  get connectionState(): number {
    return this.ws ? this.ws.readyState : WebSocket.CLOSED
  }
}

let wsManager: WebSocketManager | null = null

export const getWebSocketManager = (): WebSocketManager => {
  if (!wsManager) {
    wsManager = new WebSocketManager()
  }
  return wsManager
}

export const createWebSocketManager = (options?: Partial<WebSocketOptions>): WebSocketManager => {
  if (wsManager) {
    wsManager.disconnect()
  }
  wsManager = new WebSocketManager(options)
  return wsManager
}

export default WebSocketManager
