import type { WSMessage } from '../types/im'
import { imApi } from '../api/im'

export type WebSocketEventType = 
  | 'connecting'
  | 'connected'
  | 'connect'
  | 'disconnected'
  | 'disconnect'
  | 'error'
  | 'message'
  | 'messageAck'
  | 'messageDelivered'
  | 'messageRecalled'
  | 'messageDeleted'
  | 'offlineSync'
  | 'conversationSync'
  | 'readAck'
  | 'allRead'
  | 'kickedOut'
  | 'wsError'
  | 'system'
  | 'reconnecting'
  | 'reconnect'
  | 'reconnectFailed'
  | 'authFailed'
  | 'heartbeatTimeout'

export type ConnectionStatus = 
  | 'disconnected'
  | 'connecting'
  | 'connected'
  | 'authenticating'
  | 'authFailed'
  | 'reconnecting'

export interface WebSocketOptions {
  url: string
  autoReconnect?: boolean
  initialReconnectDelay?: number
  maxReconnectAttempts?: number
  heartbeatInterval?: number
  heartbeatTimeout?: number
  tokenRetryAttempts?: number
  tokenRetryDelay?: number
  tokenRequestTimeout?: number
}

interface QueuedMessage {
  message: WSMessage
  timestamp: number
  resolve: (value: boolean) => void
  reject: (reason?: any) => void
}

export class WebSocketManager {
  private ws: WebSocket | null = null
  private url: string
  private options: Required<WebSocketOptions>
  private reconnectAttempts: number = 0
  private heartbeatTimer: ReturnType<typeof setInterval> | null = null
  private heartbeatTimeoutTimer: ReturnType<typeof setTimeout> | null = null
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null
  private tokenFetchTimer: ReturnType<typeof setTimeout> | null = null
  private visibilityTimer: ReturnType<typeof setTimeout> | null = null
  private listeners: Map<WebSocketEventType, Set<Function>> = new Map()
  private messageQueue: QueuedMessage[] = []
  private isManualClose: boolean = false
  private jwtToken: string | null = null
  private deviceId: string = ''
  private status: ConnectionStatus = 'disconnected'
  private isAuthenticated: boolean = false
  private tokenRequestPromise: Promise<string> | null = null
  private connectionPromise: Promise<void> | null = null
  private lastHeartbeatAck: number = 0
  private heartbeatPending: boolean = false

  constructor(options?: Partial<WebSocketOptions>) {
    this.url = options?.url || 'ws://localhost:8081/ws'
    this.options = {
      autoReconnect: options?.autoReconnect ?? true,
      initialReconnectDelay: options?.initialReconnectDelay ?? 3000,
      maxReconnectAttempts: options?.maxReconnectAttempts ?? 10,
      heartbeatInterval: options?.heartbeatInterval ?? 15000,
      heartbeatTimeout: options?.heartbeatTimeout ?? 10000,
      tokenRetryAttempts: options?.tokenRetryAttempts ?? 3,
      tokenRetryDelay: options?.tokenRetryDelay ?? 2000,
      tokenRequestTimeout: options?.tokenRequestTimeout ?? 30000
    }
    this.deviceId = this.getOrGenerateDeviceId()
    this.setupVisibilityHandler()
  }

  private getOrGenerateDeviceId(): string {
    let deviceId = localStorage.getItem('ws_device_id')
    if (!deviceId) {
      deviceId = `device_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
      localStorage.setItem('ws_device_id', deviceId)
    }
    return deviceId
  }

  private setupVisibilityHandler(): void {
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
          console.log('[WebSocket] Page became visible, checking connection...')
          this.checkConnectionOnVisible()
        }
      })
    }
  }

  private checkConnectionOnVisible(): void {
    if (this.visibilityTimer) {
      clearTimeout(this.visibilityTimer)
    }
    this.visibilityTimer = setTimeout(() => {
      if (this.status === 'connected' && this.ws) {
        if (this.ws.readyState !== WebSocket.OPEN) {
          console.log('[WebSocket] Connection not open on visible, reconnecting...')
          this.attemptReconnect()
        } else if (!this.heartbeatPending) {
          this.sendHeartbeat()
        }
      } else if (this.status === 'disconnected' && !this.isManualClose) {
        console.log('[WebSocket] Reconnecting on page visible...')
        this.connect().catch(() => {})
      }
    }, 500)
  }

  async getJwtToken(): Promise<string> {
    if (this.tokenRequestPromise) {
      console.log('[WebSocket] Reusing existing token request')
      return this.tokenRequestPromise
    }

    this.tokenRequestPromise = this.doFetchJwtToken()
    try {
      return await this.tokenRequestPromise
    } finally {
      this.tokenRequestPromise = null
    }
  }

  private async doFetchJwtToken(retryCount: number = 0): Promise<string> {
    const isTimeoutError = (error: any): boolean => {
      return error?.code === 'ECONNABORTED' || 
             error?.message?.includes('timeout') ||
             error?.message?.includes('exceeded')
    }

    const isNetworkError = (error: any): boolean => {
      return !error?.response && !isTimeoutError(error)
    }

    const extractToken = (response: any): string | null => {
      if (!response) return null
      
      // 处理data字段是JSON字符串的情况
      let data = response.data
      if (typeof data === 'string') {
        try {
          data = JSON.parse(data)
        } catch (e) {
          console.error('[WebSocket] Failed to parse response.data as JSON:', e)
        }
      }
      
      if (response.token) return response.token
      if (data?.token) return data.token
      if (response.accessToken) return response.accessToken
      if (data?.accessToken) return data.accessToken
      return null
    }

    try {
      console.log(`[WebSocket] Fetching JWT token (attempt ${retryCount + 1})...`)
      const response = await imApi.getWebSocketToken()
      
      console.log(`[WebSocket] Token API response:`, JSON.stringify(response))
      
      const token = extractToken(response)
      
      if (token) {
        console.log('[WebSocket] JWT token fetched successfully')
        return token
      }
      
      throw new Error('Token not found in response')
    } catch (error: any) {
      const timeout = isTimeoutError(error)
      const network = isNetworkError(error)
      const isBusinessError = error?.message === 'Token not found in response'
      
      console.error(`[WebSocket] Failed to fetch JWT token (timeout: ${timeout}, network: ${network}, business: ${isBusinessError}):`, error?.message || error)
      
      if (retryCount < this.options.tokenRetryAttempts && !isBusinessError) {
        const backoffDelay = timeout 
          ? this.options.tokenRetryDelay * Math.pow(1.5, retryCount)
          : this.options.tokenRetryDelay
        
        console.log(`[WebSocket] Retrying token fetch in ${Math.round(backoffDelay)}ms (attempt ${retryCount + 2}/${this.options.tokenRetryAttempts})...`)
        await this.sleep(Math.round(backoffDelay))
        return this.doFetchJwtToken(retryCount + 1)
      }
      
      const errorMessage = timeout 
        ? `JWT token request timed out after ${this.options.tokenRetryAttempts} attempts`
        : network
          ? `Network error: Failed to fetch JWT token after ${this.options.tokenRetryAttempts} attempts`
          : `Failed to fetch JWT token: ${error?.message || 'Unknown error'}`
      
      throw new Error(errorMessage)
    }
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms))
  }

  async connect(): Promise<void> {
    // 如果已经连接，直接返回
    if (this.isConnected) {
      console.log('[WebSocket] Already connected, skipping connect()')
      return
    }

    // 如果正在连接中，返回现有的连接Promise
    if (this.connectionPromise) {
      console.log('[WebSocket] Connection in progress, reusing existing promise')
      return this.connectionPromise
    }

    this.isManualClose = false
    this.reconnectAttempts = 0
    
    this.connectionPromise = this.doConnect()
    
    try {
      await this.connectionPromise
    } finally {
      this.connectionPromise = null
    }
  }

  private async doConnect(): Promise<void> {
    try {
      this.jwtToken = await this.getJwtToken()
    } catch (error) {
      this.status = 'disconnected'
      this.emit('error', { type: 'tokenFetchFailed', error })
      throw error
    }

    return this.establishConnection()
  }

  private establishConnection(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.status = 'connecting'
      this.emit('connecting', { attempts: this.reconnectAttempts })
      
      console.log(`[WebSocket] Connecting to ${this.url}...`)
      
      try {
        const ws = new WebSocket(this.url)
        this.ws = ws

        ws.onopen = () => {
          console.log('[WebSocket] Connection opened')
          this.status = 'authenticating'
          this.sendLoginMessage().then(() => {
            this.status = 'connected'
            this.reconnectAttempts = 0
            this.isAuthenticated = true
            this.startHeartbeat()
            this.flushMessageQueue()
            this.emit('connected', { deviceId: this.deviceId })
            resolve()
          }).catch((error) => {
            this.status = 'authFailed'
            this.isAuthenticated = false
            this.emit('authFailed', error)
            this.closeConnection(1000, 'Authentication failed')
            reject(error)
          })
        }

        ws.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data) as WSMessage
            this.handleMessage(data)
          } catch (error) {
            console.error('[WebSocket] Failed to parse message:', error)
          }
        }

        ws.onerror = (error) => {
          console.error('[WebSocket] Connection error:', error)
          this.emit('error', { type: 'connectionError', error })
          
          if (this.status === 'connecting' || this.status === 'authenticating') {
            reject(error)
          }
        }

        ws.onclose = (event) => {
          console.log(`[WebSocket] Connection closed: code=${event.code}, reason=${event.reason}`)
          
          this.stopHeartbeat()
          this.isAuthenticated = false
          const previousStatus = this.status
          this.status = 'disconnected'
          
          // 只有当前WebSocket实例匹配时才清理
          if (this.ws === ws) {
            this.ws = null
          }
          
          this.emit('disconnected', { code: event.code, reason: event.reason })
          
          if (!this.isManualClose && this.options.autoReconnect && previousStatus !== 'authFailed') {
            this.attemptReconnect()
          }
        }
      } catch (error) {
        console.error('[WebSocket] Failed to create connection:', error)
        this.status = 'disconnected'
        reject(error)
      }
    })
  }

  private async sendLoginMessage(): Promise<void> {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      throw new Error('WebSocket not connected')
    }

    if (!this.jwtToken) {
      throw new Error('JWT token not available')
    }

    const ws = this.ws

    const loginMessage = {
      type: 'login',
      data: {
        token: this.jwtToken,
        deviceId: this.deviceId
      }
    }

    console.log('[WebSocket] Sending login message:', JSON.stringify(loginMessage))
    
    return new Promise((resolve, reject) => {
      let timeout: ReturnType<typeof setTimeout>
      
      const handleMessage = (event: MessageEvent) => {
        try {
          const response = JSON.parse(event.data)
          // 支持多种认证响应类型：login_ack, login, ack
          if (response.type === 'login_ack' || response.type === 'login' || response.type === 'ack') {
            clearTimeout(timeout)
            ws.removeEventListener('message', handleMessage)
            
            // 检查成功标志：success字段为true，或code为0，或直接收到login_ack视为成功
            const isSuccess = response.success === true || 
                              response.code === 0 || 
                              response.type === 'login_ack'
            
            if (isSuccess) {
              console.log('[WebSocket] Authentication successful')
              resolve()
            } else {
              const errorMsg = response.message || response.msg || 'Authentication failed'
              reject(new Error(errorMsg))
            }
          }
        } catch (error) {
          console.error('[WebSocket] Failed to parse auth response:', error)
        }
      }

      ws.addEventListener('message', handleMessage)
      
      timeout = setTimeout(() => {
        ws.removeEventListener('message', handleMessage)
        reject(new Error('Authentication timeout'))
      }, this.options.heartbeatTimeout)

      ws.send(JSON.stringify(loginMessage))
    })
  }

  disconnect(): void {
    this.isManualClose = true
    this.status = 'disconnected'
    this.stopHeartbeat()
    this.clearReconnectTimer()
    this.clearTokenFetchTimer()
    this.clearVisibilityTimer()
    
    if (this.ws) {
      try {
        this.ws.close(1000, 'Manual close')
      } catch (error) {
        console.error('[WebSocket] Error closing connection:', error)
      }
      this.ws = null
    }
    
    console.log('[WebSocket] Manually disconnected')
  }

  send(message: WSMessage): Promise<boolean> {
    return new Promise((resolve, reject) => {
      if (this.ws && this.ws.readyState === WebSocket.OPEN && this.isAuthenticated) {
        try {
          this.ws.send(JSON.stringify(message))
          resolve(true)
        } catch (error) {
          console.error('[WebSocket] Failed to send message:', error)
          this.queueMessage(message, resolve, reject)
        }
      } else {
        console.warn('[WebSocket] Cannot send message, not connected or not authenticated')
        this.queueMessage(message, resolve, reject)
      }
    })
  }

  private queueMessage(
    message: WSMessage,
    resolve: (value: boolean) => void,
    reject: (reason?: any) => void
  ): void {
    this.messageQueue.push({
      message,
      timestamp: Date.now(),
      resolve,
      reject
    })
    console.log(`[WebSocket] Message queued. Queue size: ${this.messageQueue.length}`)
  }

  sendChatMessage(receiverId: string, content: string, messageType: string = 'text', clientMsgId?: string): string {
    const messageId = clientMsgId || `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`

    const message: WSMessage = {
      type: 'chat',
      data: {
        toUserId: receiverId,
        content,
        msgType: messageType,
        clientMsgId
      },
      timestamp: Date.now(),
      messageId
    }

    this.send(message).catch(() => {})
    return messageId
  }

  sendReadAck(conversationId: string, lastMessageId: string): void {
    const message: WSMessage = {
      type: 'message_read',
      data: {
        conversationId,
        lastMessageId,
        readTime: Date.now()
      }
    }
    this.send(message).catch(() => {})
  }

  sendTypingIndicator(receiverId: string, isTyping: boolean): void {
    const message: WSMessage = {
      type: 'typing',
      data: {
        receiverId,
        isTyping
      }
    }
    this.send(message).catch(() => {})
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

  removeAllListeners(): void {
    this.listeners.clear()
    console.log('[WebSocket] All listeners removed')
  }

  private emit(event: WebSocketEventType, data?: any): void {
    const eventAliases: Record<WebSocketEventType, WebSocketEventType[]> = {
      connecting: ['connecting'],
      connected: ['connected', 'connect'],
      connect: ['connect', 'connected'],
      disconnected: ['disconnected', 'disconnect'],
      disconnect: ['disconnect', 'disconnected'],
      error: ['error'],
      message: ['message'],
      messageAck: ['messageAck'],
      messageDelivered: ['messageDelivered'],
      messageRecalled: ['messageRecalled'],
      messageDeleted: ['messageDeleted'],
      offlineSync: ['offlineSync'],
      conversationSync: ['conversationSync'],
      readAck: ['readAck'],
      allRead: ['allRead'],
      kickedOut: ['kickedOut'],
      wsError: ['wsError'],
      system: ['system'],
      reconnecting: ['reconnecting'],
      reconnect: ['reconnect'],
      reconnectFailed: ['reconnectFailed'],
      authFailed: ['authFailed'],
      heartbeatTimeout: ['heartbeatTimeout']
    }

    const eventsToEmit = eventAliases[event] || [event]
    
    eventsToEmit.forEach(evt => {
      const callbacks = this.listeners.get(evt)
      if (callbacks) {
        callbacks.forEach(callback => {
          try {
            callback(data)
          } catch (error) {
            console.error(`[WebSocket] Error in event listener for ${evt}:`, error)
          }
        })
      }
    })
  }

  private handleMessage(data: WSMessage): void {
    switch (data.type) {
      case 'heartbeat_ack':
        console.log('[WebSocket] Received heartbeat ack')
        this.lastHeartbeatAck = Date.now()
        this.heartbeatPending = false
        if (this.heartbeatTimeoutTimer) {
          clearTimeout(this.heartbeatTimeoutTimer)
          this.heartbeatTimeoutTimer = null
        }
        break
      case 'message_push':
        this.emit('message', data.data)
        break
      case 'message_ack':
        this.emit('messageAck', data.data)
        break
      case 'login_ack':
        this.emit('messageAck', data.data)
        break
      case 'delivered':
        this.emit('messageDelivered', data.data)
        break
      case 'recall':
        this.emit('messageRecalled', data.data)
        break
      case 'delete':
        this.emit('messageDeleted', data.data)
        break
      case 'offline_sync':
        this.emit('offlineSync', data.data)
        break
      case 'conversation_sync':
        this.emit('conversationSync', data.data)
        break
      case 'read_ack':
        this.emit('readAck', data.data)
        break
      case 'all_read':
        this.emit('allRead', data.data)
        break
      case 'kickout':
        this.emit('kickedOut', data.data)
        break
      case 'error':
        this.emit('wsError', data)
        console.error('[WebSocket] Server error:', data.message, data.code)
        break
      case 'online_status':
        console.log('[WebSocket] Online status update:', data.data)
        break
      case 'chat':
        this.emit('message', data.data)
        break
      case 'login':
        break
      default:
        console.log('[WebSocket] Unknown message type:', data.type)
    }
  }

  private startHeartbeat(): void {
    this.stopHeartbeat()
    this.lastHeartbeatAck = Date.now()
    this.heartbeatPending = false
    console.log(`[WebSocket] Starting heartbeat every ${this.options.heartbeatInterval}ms`)
    
    this.heartbeatTimer = setInterval(() => {
      this.sendHeartbeat()
    }, this.options.heartbeatInterval)
  }

  private sendHeartbeat(): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN && this.isAuthenticated) {
      if (this.heartbeatPending) {
        console.warn('[WebSocket] Previous heartbeat not acknowledged, connection may be stale')
        this.handleHeartbeatTimeout()
        return
      }
      
      const heartbeatMessage = {
        type: 'heartbeat'
      }
      this.ws.send(JSON.stringify(heartbeatMessage))
      this.heartbeatPending = true
      console.log('[WebSocket] Sent heartbeat')
      
      this.heartbeatTimeoutTimer = setTimeout(() => {
        if (this.heartbeatPending) {
          console.warn('[WebSocket] Heartbeat timeout, no ack received')
          this.handleHeartbeatTimeout()
        }
      }, this.options.heartbeatTimeout)
    }
  }

  private handleHeartbeatTimeout(): void {
    this.heartbeatPending = false
    if (this.heartbeatTimeoutTimer) {
      clearTimeout(this.heartbeatTimeoutTimer)
      this.heartbeatTimeoutTimer = null
    }
    
    if (this.ws) {
      console.log('[WebSocket] Closing stale connection due to heartbeat timeout')
      this.ws.close(4000, 'Heartbeat timeout')
    }
  }

  private stopHeartbeat(): void {
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer)
      this.heartbeatTimer = null
      console.log('[WebSocket] Heartbeat stopped')
    }
    if (this.heartbeatTimeoutTimer) {
      clearTimeout(this.heartbeatTimeoutTimer)
      this.heartbeatTimeoutTimer = null
    }
    this.heartbeatPending = false
  }

  private attemptReconnect(): void {
    if (this.reconnectAttempts >= this.options.maxReconnectAttempts) {
      console.error('[WebSocket] Max reconnect attempts reached')
      this.status = 'disconnected'
      this.emit('reconnectFailed', { maxAttempts: this.options.maxReconnectAttempts })
      return
    }

    this.clearReconnectTimer()
    
    this.reconnectAttempts++
    const delay = this.calculateReconnectDelay(this.reconnectAttempts)
    
    console.log(`[WebSocket] Attempting to reconnect (${this.reconnectAttempts}/${this.options.maxReconnectAttempts}) in ${delay}ms...`)
    
    this.status = 'reconnecting'
    this.emit('reconnecting', { attempts: this.reconnectAttempts, delay })
    
    this.reconnectTimer = setTimeout(async () => {
      try {
        this.jwtToken = await this.getJwtToken()
        await this.establishConnection()
        console.log('[WebSocket] Reconnected successfully')
        this.emit('connected', { deviceId: this.deviceId, isReconnect: true })
      } catch (error) {
        console.error('[WebSocket] Reconnect failed:', error)
        this.attemptReconnect()
      }
    }, delay)
  }

  private calculateReconnectDelay(attempt: number): number {
    const baseDelay = this.options.initialReconnectDelay
    const maxDelay = 30000
    const delay = baseDelay * Math.pow(2, attempt - 1)
    return Math.min(delay, maxDelay) + Math.random() * 1000
  }

  private clearReconnectTimer(): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer)
      this.reconnectTimer = null
    }
  }

  private clearTokenFetchTimer(): void {
    if (this.tokenFetchTimer) {
      clearTimeout(this.tokenFetchTimer)
      this.tokenFetchTimer = null
    }
  }

  private clearVisibilityTimer(): void {
    if (this.visibilityTimer) {
      clearTimeout(this.visibilityTimer)
      this.visibilityTimer = null
    }
  }

  private closeConnection(code: number, reason: string): void {
    if (this.ws) {
      try {
        this.ws.close(code, reason)
      } catch (error) {
        console.error('[WebSocket] Error closing connection:', error)
      }
      this.ws = null
    }
  }

  private flushMessageQueue(): void {
    console.log(`[WebSocket] Flushing message queue. Size: ${this.messageQueue.length}`)
    
    while (this.messageQueue.length > 0) {
      const queuedItem = this.messageQueue.shift()
      if (queuedItem) {
        try {
          if (this.ws && this.ws.readyState === WebSocket.OPEN) {
            this.ws.send(JSON.stringify(queuedItem.message))
            queuedItem.resolve(true)
            console.log('[WebSocket] Queued message sent')
          } else {
            queuedItem.reject(new Error('Connection not available'))
          }
        } catch (error) {
          queuedItem.reject(error)
          console.error('[WebSocket] Failed to send queued message:', error)
        }
      }
    }
  }

  get isConnected(): boolean {
    return this.ws !== null && this.ws.readyState === WebSocket.OPEN && this.isAuthenticated
  }

  get connectionStatus(): ConnectionStatus {
    return this.status
  }

  get currentDeviceId(): string {
    return this.deviceId
  }

  get reconnectCount(): number {
    return this.reconnectAttempts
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