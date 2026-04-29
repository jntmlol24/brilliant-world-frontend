/**
 * WebSocket 消息推送功能单元测试
 * 测试 onmessage 事件的触发机制、消息处理和数据验证
 */

import { describe, test, expect, beforeEach, afterEach, jest } from '@jest/globals'
import { WebSocketManager } from '../src/utils/websocket'
import type { WSMessage } from '../src/types/im'

// Mock WebSocket
class MockWebSocket {
  static CONNECTING = 0
  static OPEN = 1
  static CLOSING = 2
  static CLOSED = 3

  readyState = MockWebSocket.OPEN
  url: string
  onopen: ((event: Event) => void) | null = null
  onclose: ((event: CloseEvent) => void) | null = null
  onerror: ((event: Event) => void) | null = null
  onmessage: ((event: MessageEvent) => void) | null = null

  constructor(url: string) {
    this.url = url
    // 模拟连接建立
    setTimeout(() => {
      if (this.onopen) {
        this.onopen(new Event('open'))
      }
    }, 10)
  }

  send(data: string): void {
    // 模拟发送login消息后的响应
    if (data.includes('"type":"login"')) {
      setTimeout(() => {
        if (this.onmessage) {
          this.onmessage(new MessageEvent('message', {
            data: JSON.stringify({ type: 'login_ack', success: true })
          }))
        }
      }, 50)
    }
  }

  close(code?: number, reason?: string): void {
    this.readyState = MockWebSocket.CLOSED
    if (this.onclose) {
      this.onclose(new CloseEvent('close', { code: code || 1000, reason: reason || '' }))
    }
  }

  // 模拟服务器发送消息
  simulateServerMessage(message: WSMessage): void {
    if (this.onmessage) {
      this.onmessage(new MessageEvent('message', {
        data: JSON.stringify(message)
      }))
    }
  }
}

// 全局替换 WebSocket
(global as any).WebSocket = MockWebSocket

describe('WebSocket 消息推送功能测试', () => {
  let wsManager: WebSocketManager

  beforeEach(() => {
    jest.clearAllMocks()
    wsManager = new WebSocketManager({ url: 'ws://localhost:8081/ws' })
  })

  afterEach(() => {
    if (wsManager) {
      wsManager.disconnect()
    }
  })

  describe('TC-001: onmessage 事件触发机制', () => {
    test('WebSocket 连接成功时应触发 onopen 事件', async () => {
      const connectedPromise = wsManager.connect()
      
      // 等待连接建立
      await new Promise(resolve => setTimeout(resolve, 100))
      
      expect(wsManager.status).toBe('connected')
      expect(wsManager.isAuthenticated).toBe(true)
    })

    test('接收 chat 类型消息时应触发 message 事件', async () => {
      let messageReceived = false
      let receivedData: any = null

      wsManager.on('message', (data) => {
        messageReceived = true
        receivedData = data
      })

      await wsManager.connect()
      
      // 模拟服务器发送聊天消息
      const mockWs = (wsManager as any).ws as MockWebSocket
      mockWs.simulateServerMessage({
        type: 'chat',
        data: {
          id: 'msg_001',
          fromUserId: '1001',
          content: '测试消息',
          conversationId: 'conv_001'
        }
      })

      // 等待消息处理
      await new Promise(resolve => setTimeout(resolve, 50))

      expect(messageReceived).toBe(true)
      expect(receivedData).toBeDefined()
      expect(receivedData.id).toBe('msg_001')
      expect(receivedData.content).toBe('测试消息')
    })

    test('接收 pong 心跳响应不应触发 message 事件', async () => {
      let messageReceived = false

      wsManager.on('message', () => {
        messageReceived = true
      })

      await wsManager.connect()

      // 模拟服务器发送pong
      const mockWs = (wsManager as any).ws as MockWebSocket
      mockWs.simulateServerMessage({
        type: 'pong',
        data: {}
      })

      await new Promise(resolve => setTimeout(resolve, 50))

      expect(messageReceived).toBe(false)
    })
  })

  describe('TC-002: 消息解析正确性', () => {
    test('应正确解析 JSON 格式消息', async () => {
      let parsedMessage: any = null

      wsManager.on('message', (data) => {
        parsedMessage = data
      })

      await wsManager.connect()

      const mockWs = (wsManager as any).ws as MockWebSocket
      const testMessage = {
        type: 'chat',
        data: {
          id: 'msg_002',
          fromUserId: '2001',
          content: 'JSON解析测试',
          conversationId: 'conv_002',
          createTime: Date.now()
        }
      }

      mockWs.simulateServerMessage(testMessage)
      await new Promise(resolve => setTimeout(resolve, 50))

      expect(parsedMessage).toBeDefined()
      expect(parsedMessage.id).toBe('msg_002')
      expect(parsedMessage.fromUserId).toBe('2001')
      expect(parsedMessage.content).toBe('JSON解析测试')
    })

    test('应处理非JSON格式消息并记录错误', async () => {
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation()

      await wsManager.connect()

      const mockWs = (wsManager as any).ws as MockWebSocket
      
      // 模拟发送非JSON字符串
      if (mockWs.onmessage) {
        mockWs.onmessage(new MessageEvent('message', {
          data: '这是一条普通文本，不是JSON'
        }))
      }

      await new Promise(resolve => setTimeout(resolve, 50))

      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringContaining('[WebSocket] Failed to parse message')
      )

      consoleSpy.mockRestore()
    })

    test('应支持多种字段名称兼容性', async () => {
      let receivedMessages: any[] = []

      wsManager.on('message', (data) => {
        receivedMessages.push(data)
      })

      await wsManager.connect()

      const mockWs = (wsManager as any).ws as MockWebSocket

      // 测试 fromUserId
      mockWs.simulateServerMessage({
        type: 'chat',
        data: { id: '1', fromUserId: '1001', content: '测试1' }
      })

      // 测试 senderId
      mockWs.simulateServerMessage({
        type: 'chat',
        data: { id: '2', senderId: '1002', content: '测试2' }
      })

      // 测试 content
      mockWs.simulateServerMessage({
        type: 'chat',
        data: { id: '3', fromUserId: '1003', msgContent: '测试3' }
      })

      await new Promise(resolve => setTimeout(resolve, 50))

      expect(receivedMessages.length).toBe(3)
      expect(receivedMessages[0].fromUserId).toBe('1001')
      expect(receivedMessages[1].senderId).toBe('1002')
      expect(receivedMessages[2].content || receivedMessages[2].msgContent).toBeDefined()
    })
  })

  describe('TC-003: 事件分发机制', () => {
    test('应正确分发不同类型的消息', async () => {
      const events: string[] = []

      wsManager.on('message', () => events.push('message'))
      wsManager.on('messageAck', () => events.push('messageAck'))
      wsManager.on('heartbeatTimeout', () => events.push('heartbeatTimeout'))

      await wsManager.connect()

      const mockWs = (wsManager as any).ws as MockWebSocket

      // 测试 chat 消息
      mockWs.simulateServerMessage({ type: 'chat', data: { id: '1', content: 'test' } })
      
      // 测试 ack 消息
      mockWs.simulateServerMessage({ type: 'ack', data: { messageId: '1', status: 'delivered' } })

      await new Promise(resolve => setTimeout(resolve, 50))

      expect(events).toContain('message')
      expect(events).toContain('messageAck')
    })

    test('未知消息类型应有兜底处理', async () => {
      const consoleSpy = jest.spyOn(console, 'log').mockImplementation()

      await wsManager.connect()

      const mockWs = (wsManager as any).ws as MockWebSocket
      mockWs.simulateServerMessage({ type: 'unknown_type', data: {} })

      await new Promise(resolve => setTimeout(resolve, 50))

      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringContaining('Unknown message type')
      )

      consoleSpy.mockRestore()
    })
  })

  describe('TC-004: 异常消息处理', () => {
    test('应处理空数据消息', async () => {
      let errorOccurred = false

      wsManager.on('message', () => {
        errorOccurred = true
      })

      wsManager.on('error', () => {
        errorOccurred = true
      })

      await wsManager.connect()

      const mockWs = (wsManager as any).ws as MockWebSocket
      mockWs.simulateServerMessage({ type: 'chat', data: null })

      await new Promise(resolve => setTimeout(resolve, 50))

      // 不应抛出异常
      expect(errorOccurred).toBe(false)
    })

    test('应处理缺少必需字段的消息', async () => {
      let processed = false

      wsManager.on('message', () => {
        processed = true
      })

      await wsManager.connect()

      const mockWs = (wsManager as any).ws as MockWebSocket
      
      // 只有 content，缺少其他字段
      mockWs.simulateServerMessage({
        type: 'chat',
        data: { content: '只有内容' }
      })

      await new Promise(resolve => setTimeout(resolve, 50))

      // 应该能处理，但会使用默认值
      expect(processed).toBe(true)
    })

    test('应处理格式错误的时间戳', async () => {
      let processed = false

      wsManager.on('message', () => {
        processed = true
      })

      await wsManager.connect()

      const mockWs = (wsManager as any).ws as MockWebSocket
      mockWs.simulateServerMessage({
        type: 'chat',
        data: {
          id: 'msg_err',
          fromUserId: '1001',
          content: '错误时间',
          createTime: 'invalid-timestamp'
        }
      })

      await new Promise(resolve => setTimeout(resolve, 50))

      // 应该能处理，createTime会使用当前时间
      expect(processed).toBe(true)
    })
  })

  describe('TC-005: 网络环境处理', () => {
    test('网络中断时应触发 disconnected 事件', async () => {
      const disconnectedPromise = new Promise<void>((resolve) => {
        wsManager.on('disconnected', () => resolve())
      })

      await wsManager.connect()

      // 模拟网络中断
      const mockWs = (wsManager as any).ws as MockWebSocket
      mockWs.close(1006, 'Network error')

      await disconnectedPromise
      expect(wsManager.status).toBe('disconnected')
    })

    test('自动重连应在断开后触发', async () => {
      const reconnectingPromise = new Promise<void>((resolve) => {
        wsManager.on('reconnecting', () => resolve())
      })

      await wsManager.connect()

      // 模拟网络中断
      const mockWs = (wsManager as any).ws as MockWebSocket
      mockWs.close(1006, 'Network error')

      await reconnectingPromise
      expect(wsManager.status).toBe('reconnecting')
    }, 10000)

    test('手动断开连接不应触发重连', async () => {
      let reconnectAttempts = 0

      wsManager.on('reconnecting', () => {
        reconnectAttempts++
      })

      await wsManager.connect()

      // 手动断开
      wsManager.disconnect()

      // 等待一段时间确保没有重连
      await new Promise(resolve => setTimeout(resolve, 500))

      expect(reconnectAttempts).toBe(0)
    })
  })

  describe('TC-006: 消息确认机制', () => {
    test('应正确处理 ack 消息确认', async () => {
      let ackReceived = false
      let ackData: any = null

      wsManager.on('messageAck', (data) => {
        ackReceived = true
        ackData = data
      })

      await wsManager.connect()

      const mockWs = (wsManager as any).ws as MockWebSocket
      mockWs.simulateServerMessage({
        type: 'ack',
        data: {
          messageId: 'msg_ack_001',
          status: 'delivered'
        }
      })

      await new Promise(resolve => setTimeout(resolve, 50))

      expect(ackReceived).toBe(true)
      expect(ackData.messageId).toBe('msg_ack_001')
      expect(ackData.status).toBe('delivered')
    })
  })

  describe('TC-007: 性能测试', () => {
    test('应能快速处理大量消息', async () => {
      const messages: any[] = []
      const startTime = Date.now()

      wsManager.on('message', (data) => {
        messages.push(data)
      })

      await wsManager.connect()

      const mockWs = (wsManager as any).ws as MockWebSocket

      // 1秒内发送100条消息
      for (let i = 0; i < 100; i++) {
        mockWs.simulateServerMessage({
          type: 'chat',
          data: {
            id: `perf_msg_${i}`,
            fromUserId: '1001',
            content: `消息 ${i}`,
            conversationId: 'conv_perf'
          }
        })
      }

      // 等待所有消息处理完成
      await new Promise(resolve => setTimeout(resolve, 500))

      const duration = Date.now() - startTime

      expect(messages.length).toBe(100)
      expect(duration).toBeLessThan(2000) // 2秒内处理100条消息
    })
  })
})
