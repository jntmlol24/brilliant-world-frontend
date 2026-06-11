import { reactive, readonly, watch } from 'vue'
import { imApi } from '../api/im'
import { getWebSocketManager } from '../utils/websocket'
import { generateClientMsgId, validateClientMsgId } from '../utils/messageId'
import { useUserStore } from './userStore'
import type { Conversation, Message, ChatUser, SendMessageRequest, UnreadCountResponse } from '../types/im'

interface ChatStoreState {
  conversations: Conversation[]
  currentConversation: Conversation | null
  messages: Record<string, Message[]>
  totalUnreadCount: number
  isConnected: boolean
  isLoading: boolean
  error: string | null
  searchKeyword: string
  filteredConversations: Conversation[]
}

const state = reactive<ChatStoreState>({
  conversations: [],
  currentConversation: null,
  messages: {},
  totalUnreadCount: 0,
  isConnected: false,
  isLoading: false,
  error: null,
  searchKeyword: '',
  filteredConversations: []
})

let wsManager = null
let reconnectTimer: number | null = null
let currentWsUserId: string | null = null

const getCurrentUserId = (): string | null => {
  const userStore = useUserStore()
  
  if (!userStore.state.userInfo) {
    console.warn('[ChatStore] getCurrentUserId: userInfo is null')
    return null
  }
  
  const userId = userStore.state.userInfo.id?.toString() || userStore.state.userInfo.userId?.toString()
  
  if (!userId) {
    console.error('[ChatStore] getCurrentUserId: userId is undefined in userInfo:', userStore.state.userInfo)
    return null
  }
  
  console.debug('[ChatStore] getCurrentUserId:', userId)
  return userId
}

const resetState = () => {
  state.conversations = []
  state.currentConversation = null
  state.messages = {}
  state.totalUnreadCount = 0
  state.isConnected = false
  state.isLoading = false
  state.error = null
  state.searchKeyword = ''
  state.filteredConversations = []
}

const initWebSocket = (userId: string) => {
  // 用户切换时必须断开旧连接，否则新用户的 type=login 永远不会发出
  if (currentWsUserId && currentWsUserId !== userId) {
    console.log(`[ChatStore] User changed from ${currentWsUserId} to ${userId}, disconnecting old WS`)
    resetState()
    if (wsManager) {
      wsManager.disconnect()
      wsManager.removeAllListeners()
    }
  }
  currentWsUserId = userId

  wsManager = getWebSocketManager()
  // 清除旧的事件监听器，防止重复绑定
  wsManager.removeAllListeners()
  
  wsManager.on('connected', () => {
    console.log('[ChatStore] WebSocket connected')
    state.isConnected = true
    state.error = null
    loadConversations()
    loadUnreadCount()
  })

  wsManager.on('connecting', () => {
    console.log('[ChatStore] WebSocket connecting...')
    state.isConnected = false
  })

  wsManager.on('disconnected', (data: any) => {
    console.log('[ChatStore] WebSocket disconnected:', data?.code, data?.reason)
    state.isConnected = false
  })

  wsManager.on('error', (error: any) => {
    console.error('[ChatStore] WebSocket error:', error)
    if (error?.type === 'tokenFetchFailed') {
      state.error = '获取连接令牌失败，请检查网络或重新登录'
    } else if (error?.type === 'connectionError') {
      state.error = '连接错误，请检查网络'
    } else {
      state.error = error?.message || 'WebSocket连接错误'
    }
  })

  wsManager.on('reconnecting', (data: any) => {
    console.log('[ChatStore] WebSocket reconnecting (attempt:', data?.attempts, ')')
    state.isConnected = false
    state.error = `正在重新连接... (${data?.attempts || 1})`
  })

  wsManager.on('reconnect', () => {
    console.log('[ChatStore] WebSocket reconnected')
    state.isConnected = true
    state.error = null
    loadConversations()
  })

  wsManager.on('reconnectFailed', () => {
    console.log('[ChatStore] WebSocket reconnect failed')
    state.error = '连接失败，请刷新页面重试'
  })

  wsManager.on('authFailed', (error: any) => {
    console.error('[ChatStore] WebSocket authentication failed:', error)
    state.error = '身份验证失败，请重新登录'
  })

  wsManager.on('message', (data: any) => {
    handleIncomingMessage(data)
  })

  wsManager.on('messageAck', (data: any) => {
    handleMessageAck(data)
  })

  wsManager.on('offlineSync', (data: any) => {
    handleOfflineSync(data)
  })

  wsManager.on('conversationSync', (data: any) => {
    handleConversationSync(data)
  })

  wsManager.on('messageDelivered', (data: any) => {
    handleMessageDelivered(data)
  })

  wsManager.on('messageRecalled', (data: any) => {
    handleMessageRecalled(data)
  })

  wsManager.on('messageDeleted', (data: any) => {
    handleMessageDeleted(data)
  })

  wsManager.on('readAck', (data: any) => {
    handleReadAck(data)
  })

  wsManager.on('allRead', (data: any) => {
    handleAllRead(data)
  })

  wsManager.on('kickedOut', (data: any) => {
    handleKickedOut(data)
  })

  wsManager.on('heartbeatTimeout', (data: any) => {
    console.warn('[ChatStore] Heartbeat timeout detected:', data)
    state.isConnected = false
    state.error = '连接超时，正在重新连接...'
  })

  wsManager.on('wsError', (data: any) => {
    handleWsError(data)
  })

  wsManager.connect().catch((error: any) => {
    console.error('[ChatStore] Failed to connect WebSocket:', error)
    state.error = error?.message || '无法建立WebSocket连接'
  })
}

const handleIncomingMessage = (data: any) => {
  console.log(`[ChatStore] handleIncomingMessage received data:`, JSON.stringify(data, null, 2))
  
  const currentUserId = getCurrentUserId()
  
  if (!currentUserId) {
    console.error('[ChatStore] handleIncomingMessage: currentUserId is null, cannot process message')
    return
  }
  
  const senderId = data.fromUserId?.toString() || data.senderId?.toString() || 'unknown'
  const isFromMe = senderId === currentUserId
  
  const message: Message = {
    id: data.id || data.messageId || `ws_${Date.now()}`,
    conversationId: data.conversationId || '',
    senderId: senderId,
    receiverId: data.toUserId?.toString() || data.receiverId?.toString() || '0',
    content: data.content || data.msgContent || '',
    messageType: data.msgType || data.messageType || 'text',
    status: data.status === 2 ? 'read' : data.status === 1 ? 'delivered' : data.status === 0 ? 'sending' : 'delivered',
    createTime: data.createTime ? new Date(Number(data.createTime)).toISOString() : new Date().toISOString(),
    isFromMe: isFromMe,
    clientMsgId: data.clientMsgId || null
  }

  console.log(`[ChatStore] Processed incoming message: id=${message.id}, senderId=${senderId}, isFromMe=${isFromMe}, conversationId=${message.conversationId}`)

  if (!state.messages[message.conversationId]) {
    state.messages[message.conversationId] = []
    console.log(`[ChatStore] Created new message array for conversation: ${message.conversationId}`)
  }
  
  const existingIndex = state.messages[message.conversationId].findIndex(m => m.id === message.id)
  if (existingIndex === -1) {
    state.messages[message.conversationId].push(message)
    console.log(`[ChatStore] Added new message to conversation: ${message.conversationId}`)
  } else {
    state.messages[message.conversationId][existingIndex] = message
    console.log(`[ChatStore] Updated existing message: ${message.id}`)
  }

  const conversationIndex = state.conversations.findIndex(c => c.id === message.conversationId)
  if (conversationIndex !== -1) {
    const conversation = state.conversations[conversationIndex]
    // 创建新对象避免 readonly 限制
    const updatedConversation = {
      ...conversation,
      lastMessage: message,
      lastMessageTime: message.createTime,
      unreadCount: message.isFromMe ? conversation.unreadCount : conversation.unreadCount + 1
    }
    if (!message.isFromMe) {
      console.log(`[ChatStore] Increased unread count for conversation ${message.conversationId}: ${updatedConversation.unreadCount}`)
    }
    
    state.conversations.splice(conversationIndex, 1)
    state.conversations.unshift(updatedConversation)
    console.log(`[ChatStore] Moved conversation to top: ${message.conversationId}`)
  }

  if (!message.isFromMe) {
    state.totalUnreadCount++
    console.log(`[ChatStore] Increased total unread count: ${state.totalUnreadCount}`)
  }
  
  updateFilteredConversations()
  console.log(`[ChatStore] handleIncomingMessage completed successfully`)
}

const handleMessageAck = (data: any) => {
  const { messageId, status } = data
  for (const conversationId in state.messages) {
    const messageIndex = state.messages[conversationId].findIndex(m => m.id === messageId)
    if (messageIndex !== -1) {
      state.messages[conversationId][messageIndex].status = status
      break
    }
  }
}

const handleOfflineSync = (data: any) => {
  const messages = Array.isArray(data) ? data : (data?.records || [data])
  console.log(`[ChatStore] Syncing ${messages.length} offline messages`)
  messages.forEach((msg: any) => {
    const senderId = msg.fromUserId?.toString() || msg.senderId?.toString() || 'unknown'
    const conversationId = msg.conversationId || ''
    if (!state.messages[conversationId]) {
      state.messages[conversationId] = []
    }
    const exists = state.messages[conversationId].some(m => m.id === (msg.id || msg.messageId))
    if (!exists && conversationId) {
      const currentUserId = getCurrentUserId()
      state.messages[conversationId].push({
        id: msg.id || msg.messageId || `offline_${Date.now()}`,
        conversationId,
        senderId,
        receiverId: msg.toUserId?.toString() || '0',
        content: msg.content || '',
        messageType: msg.msgType || msg.messageType || 'text',
        status: 'delivered',
        createTime: msg.createTime ? new Date(Number(msg.createTime)).toISOString() : new Date().toISOString(),
        isFromMe: currentUserId ? senderId === currentUserId : false
      })
    }
  })
  console.log(`[ChatStore] Offline sync completed: ${messages.length} messages`)
}

const handleConversationSync = (data: any) => {
  const convData = data || {}
  const conversationId = convData.conversationId
  if (!conversationId) return
  const index = state.conversations.findIndex(c => c.id === conversationId)
  const peerUser = convData.peerUser || convData.user
  const updated: Conversation = {
    id: conversationId,
    userId: peerUser?.userId?.toString() || '',
    user: {
      id: peerUser?.userId?.toString() || '',
      userAccount: peerUser?.userAccount || '未知用户',
      userAvatar: peerUser?.userAvatar || '',
      unreadCount: convData.unreadCount || 0,
      online: peerUser?.online || false
    },
    lastMessageTime: convData.lastMsgTime || convData.lastMessageTime,
    lastMessage: convData.lastMsgContent ? {
      content: convData.lastMsgContent,
      createTime: convData.lastMsgTime
    } : convData.lastMessage,
    unreadCount: convData.unreadCount || 0,
    updatedAt: new Date().toISOString()
  }
  if (index !== -1) {
    state.conversations[index] = updated
  } else {
    state.conversations.unshift(updated)
  }
  state.totalUnreadCount = state.conversations.reduce((sum: number, c: Conversation) => sum + (c.unreadCount || 0), 0)
  updateFilteredConversations()
  console.log(`[ChatStore] Conversation synced: ${conversationId}`)
}

const handleMessageDelivered = (data: any) => {
  const messageId = data.id || data.messageId
  if (!messageId) return
  for (const conversationId in state.messages) {
    const msgIndex = state.messages[conversationId].findIndex(m => m.id === messageId)
    if (msgIndex !== -1) {
      state.messages[conversationId][msgIndex].status = 'delivered'
      console.log(`[ChatStore] Message delivered: ${messageId}`)
      break
    }
  }
}

const handleMessageRecalled = (data: any) => {
  const messageId = data.id || data.messageId
  if (!messageId) return
  for (const conversationId in state.messages) {
    const msgIndex = state.messages[conversationId].findIndex(m => m.id === messageId)
    if (msgIndex !== -1) {
      state.messages[conversationId][msgIndex].content = '[RECALLED]'
      state.messages[conversationId][msgIndex].messageType = 'system'
      console.log(`[ChatStore] Message recalled: ${messageId}`)
      break
    }
  }
}

const handleMessageDeleted = (data: any) => {
  const messageId = data.messageId
  const conversationId = data.conversationId
  if (!messageId || !conversationId) return
  if (state.messages[conversationId]) {
    const msgIndex = state.messages[conversationId].findIndex(m => m.id === messageId)
    if (msgIndex !== -1) {
      state.messages[conversationId].splice(msgIndex, 1)
      console.log(`[ChatStore] Message deleted: ${messageId}`)
    }
  }
}

const handleReadAck = (data: any) => {
  const messageId = data.messageId || data.id
  if (!messageId) return
  for (const conversationId in state.messages) {
    const msgIndex = state.messages[conversationId].findIndex(m => m.id === messageId)
    if (msgIndex !== -1) {
      state.messages[conversationId][msgIndex].status = 'read'
      console.log(`[ChatStore] Message read ack: ${messageId}`)
      break
    }
  }
}

const handleAllRead = (data: any) => {
  const userId = data.userId
  state.conversations.forEach(c => {
    c.unreadCount = 0
  })
  state.totalUnreadCount = 0
  for (const conversationId in state.messages) {
    state.messages[conversationId].forEach(m => {
      if (!m.isFromMe) {
        m.status = 'read'
      }
    })
  }
  console.log(`[ChatStore] All messages marked as read${userId ? ` by user ${userId}` : ''}`)
}

const handleKickedOut = (data: any) => {
  console.warn('[ChatStore] Kicked out:', data)
  state.isConnected = false
  state.error = data?.message || '您在另一设备登录，当前连接已断开'
  if (wsManager) {
    wsManager.disconnect()
  }
}

const handleWsError = (data: any) => {
  const errorMsg = data?.message || data?.msg || 'WebSocket服务器错误'
  console.error('[ChatStore] WebSocket server error:', data)
  if (data?.code) {
    state.error = `${errorMsg} (code: ${data.code})`
  } else {
    state.error = errorMsg
  }
}

const loadConversations = async () => {
  state.isLoading = true
  try {
    const res: any = await imApi.getConversations()
    if (res.code === 0 && res.data) {
      const rawConversations = res.data.records || res.data || []
      state.conversations = rawConversations.map((conv: any) => {
        // 优先使用peerUser，如果不存在则使用user
        const peerUser = conv.peerUser || conv.user
        return {
          ...conv,
          id: conv.conversationId || conv.id,
          user: {
            id: peerUser?.userId?.toString() || peerUser?.id?.toString() || conv.peerUserId?.toString() || '',
            userAccount: peerUser?.userAccount || peerUser?.userName || '未知用户',
            userAvatar: peerUser?.userAvatar || '',
            unreadCount: conv.unreadCount || 0,
            online: peerUser?.online || false
          },
          lastMessageTime: conv.lastMsgTime || conv.lastMessageTime,
          lastMessage: conv.lastMsgContent ? {
            content: conv.lastMsgContent,
            createTime: conv.lastMsgTime
          } : conv.lastMessage
        }
      })
      state.totalUnreadCount = state.conversations.reduce((sum: number, c: Conversation) => sum + (c.unreadCount || 0), 0)
      updateFilteredConversations()
    }
  } catch (error: any) {
    console.error('Failed to load conversations:', error)
    state.error = error.message || '加载聊天列表失败'
  } finally {
    state.isLoading = false
  }
}

const loadUnreadCount = async () => {
  try {
    const res: any = await imApi.getUnreadCount()
    if (res.code === 0 && res.data) {
      state.totalUnreadCount = res.data.total
    }
  } catch (error) {
    console.error('Failed to load unread count:', error)
  }
}

const validateMessageData = (msg: any, index: number): { valid: boolean; errors: string[]; warnings: string[] } => {
  const errors: string[] = []
  const warnings: string[] = []
  
  if (!msg.id && !msg.messageId) {
    errors.push(`Message ${index}: Missing required field 'id' or 'messageId'`)
  }
  
  if (!msg.fromUserId && !msg.senderId) {
    errors.push(`Message ${index}: Missing required field 'fromUserId' or 'senderId'`)
  }
  
  if (!msg.conversationId) {
    errors.push(`Message ${index}: Missing required field 'conversationId'`)
  }
  
  if (!msg.content && !msg.msgContent) {
    errors.push(`Message ${index}: Missing required field 'content'`)
  }
  
  if (msg.status !== undefined && typeof msg.status !== 'number') {
    warnings.push(`Message ${index}: Status should be a number, got ${typeof msg.status}`)
  }
  
  if (msg.createTime && isNaN(Number(msg.createTime))) {
    warnings.push(`Message ${index}: createTime is not a valid timestamp`)
  }
  
  return {
    valid: errors.length === 0,
    errors,
    warnings
  }
}

const loadMessages = async (conversationId: string, current: number = 1) => {
  state.isLoading = true
  const startTime = Date.now()
  
  console.log(`[ChatStore] Loading messages for conversation: ${conversationId}, page: ${current}`)
  
  try {
    const res: any = await imApi.getMessages(conversationId, current)
    
    console.log(`[ChatStore] API response received, code: ${res.code}, data type: ${typeof res.data}`)
    
    if (res.code !== 0) {
      console.error(`[ChatStore] API request failed with code: ${res.code}, message: ${res.message}`)
      state.error = res.message || '加载消息失败'
      return
    }
    
    if (!res.data) {
      console.warn('[ChatStore] API response data is empty')
      return
    }
    
    const currentUserId = getCurrentUserId()
    const messages = res.data.records || res.data || []
    
    console.log(`[ChatStore] Processing ${messages.length} messages, currentUserId: ${currentUserId}`)
    
    if (!currentUserId) {
      console.error('[ChatStore] loadMessages: currentUserId is null, cannot determine message ownership')
    }
    
    const validMessages: any[] = []
    const invalidMessages: any[] = []
    
    messages.forEach((msg: any, index: number) => {
      const validation = validateMessageData(msg, index)
      
      if (validation.warnings.length > 0) {
        console.warn(`[ChatStore] Message validation warnings:`, validation.warnings)
      }
      
      if (!validation.valid) {
        console.error(`[ChatStore] Message validation failed:`, validation.errors)
        invalidMessages.push({ index, errors: validation.errors })
        return
      }
      
      const senderId = msg.fromUserId?.toString() || msg.senderId?.toString() || 'unknown'
      const isFromMe = currentUserId ? senderId === currentUserId : false
      
      const processedMsg = {
        ...msg,
        id: msg.id || msg.messageId || `auto_${Date.now()}_${index}`,
        senderId: senderId,
        receiverId: msg.toUserId?.toString() || msg.receiverId?.toString() || '0',
        content: msg.content || msg.msgContent || '',
        messageType: msg.msgType || msg.messageType || 'text',
        status: msg.status === 2 ? 'read' : msg.status === 1 ? 'delivered' : msg.status === 0 ? 'sending' : 'delivered',
        createTime: msg.createTime ? new Date(Number(msg.createTime)).toISOString() : new Date().toISOString(),
        isFromMe: isFromMe,
        clientMsgId: msg.clientMsgId || null
      }
      
      validMessages.push(processedMsg)
      
      console.debug(`[ChatStore] Processed message ${index}: id=${processedMsg.id}, senderId=${senderId}, isFromMe=${isFromMe}, content=${processedMsg.content?.substring(0, 20)}...`)
    })
    
    console.log(`[ChatStore] Message processing completed: ${validMessages.length} valid, ${invalidMessages.length} invalid`)
    
    if (!state.messages[conversationId]) {
      state.messages[conversationId] = []
    }
    
    if (current === 1) {
      state.messages[conversationId] = validMessages
      console.log(`[ChatStore] Replaced messages for ${conversationId}, count: ${validMessages.length}`)
    } else {
      state.messages[conversationId] = [...validMessages, ...state.messages[conversationId]]
      console.log(`[ChatStore] Prepend messages for ${conversationId}, new count: ${state.messages[conversationId].length}`)
    }
    
    console.log(`[ChatStore] loadMessages completed in ${Date.now() - startTime}ms`)
    
  } catch (error: any) {
    console.error('[ChatStore] loadMessages error:', error)
    console.error('[ChatStore] Error stack:', error.stack)
    state.error = error.message || '加载消息失败'
  } finally {
    state.isLoading = false
  }
}

const sendMessage = async (receiverId: string, content: string, messageType: string = 'text'): Promise<Message | null> => {
  // 生成唯一的客户端消息ID
  const clientMsgId = generateClientMsgId()
  
  // 验证clientMsgId是否符合要求
  if (!validateClientMsgId(clientMsgId)) {
    console.error('[ChatStore] Generated invalid clientMsgId:', clientMsgId)
    state.error = '生成消息ID失败，请重试'
    return null
  }
  
  const tempId = `temp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  
  const userStore = useUserStore()
  const currentUserId = userStore.state.userInfo?.id?.toString() || '0'
  
  const tempMessage: Message = {
    id: tempId,
    conversationId: '',
    senderId: currentUserId,
    receiverId,
    content,
    messageType: messageType as any,
    status: 'sending',
    createTime: new Date().toISOString(),
    isFromMe: true
  }

  try {
    const res: any = await imApi.sendMessage({ 
      receiverId, 
      content, 
      messageType: messageType as any,
      clientMsgId
    })
    if (res.code === 0 && res.data) {
      const sentMessage: Message = {
        ...res.data,
        isFromMe: true
      }
      
      if (state.currentConversation) {
        if (!state.messages[state.currentConversation.id]) {
          state.messages[state.currentConversation.id] = []
        }
        
        const index = state.messages[state.currentConversation.id].findIndex(m => m.id === tempId)
        if (index !== -1) {
          state.messages[state.currentConversation.id][index] = sentMessage
        } else {
          state.messages[state.currentConversation.id].push(sentMessage)
        }
        
        // 创建新对象避免 readonly 限制
        state.currentConversation = {
          ...state.currentConversation,
          lastMessage: sentMessage,
          lastMessageTime: sentMessage.createTime
        }
      }

      if (wsManager && wsManager.isConnected) {
        wsManager.sendChatMessage(receiverId, content, messageType, clientMsgId)
      }

      return sentMessage
    }
  } catch (error: any) {
    console.error('Failed to send message:', error)
    state.error = error.message || '发送消息失败'
    
    if (state.currentConversation) {
      const index = state.messages[state.currentConversation.id]?.findIndex(m => m.id === tempId)
      if (index !== -1) {
        state.messages[state.currentConversation.id][index].status = 'failed'
      }
    }
  }
  
  return null
}

const markAsRead = async (conversationId: string) => {
  try {
    const res: any = await imApi.markAsRead(conversationId)
    if (res.code === 0) {
      const conversationIndex = state.conversations.findIndex(c => c.id === conversationId)
      if (conversationIndex !== -1) {
        const conversation = state.conversations[conversationIndex]
        const unreadCount = conversation.unreadCount
        // 创建新对象避免 readonly 限制
        state.conversations[conversationIndex] = {
          ...conversation,
          unreadCount: 0
        }
        state.totalUnreadCount = Math.max(0, state.totalUnreadCount - unreadCount)
      }
      
      if (state.messages[conversationId]) {
        state.messages[conversationId].forEach(m => {
          if (!m.isFromMe) {
            m.status = 'read'
          }
        })
      }

      if (wsManager && wsManager.isConnected) {
        const lastMessage = state.messages[conversationId]?.[state.messages[conversationId].length - 1]
        if (lastMessage) {
          wsManager.sendReadAck(conversationId, lastMessage.id)
        }
      }
    }
  } catch (error) {
    console.error('Failed to mark as read:', error)
  }
}

const markAllAsRead = async () => {
  try {
    const res: any = await imApi.markAllAsRead()
    if (res.code === 0) {
      // 创建新对象数组避免 readonly 限制
      state.conversations = state.conversations.map(c => ({
        ...c,
        unreadCount: 0
      }))
      state.totalUnreadCount = 0
      
      for (const conversationId in state.messages) {
        state.messages[conversationId].forEach(m => {
          if (!m.isFromMe) {
            m.status = 'read'
          }
        })
      }
    }
  } catch (error) {
    console.error('Failed to mark all as read:', error)
  }
}

const setCurrentConversation = (conversation: Conversation | null) => {
  state.currentConversation = conversation
  if (conversation) {
    loadMessages(conversation.id)
    if (conversation.unreadCount > 0) {
      markAsRead(conversation.id)
    }
  }
}

const getOrCreateConversation = async (userId: string, userInfo?: { userAccount: string }): Promise<Conversation | null> => {
  try {
    console.log('[ChatStore] getOrCreateConversation called, userId:', userId)
    const res: any = await imApi.getOrCreateConversation({ id: userId, userAccount: userInfo?.userAccount || '' })
    console.log('[ChatStore] API response:', res)
    
    if (res.code === 0 && res.data) {
      const rawConversation = res.data
      console.log('[ChatStore] 获取到会话:', rawConversation)
      
      // 优先使用peerUser，如果不存在则使用user
      const peerUser = rawConversation.peerUser || rawConversation.user
      
      const conversation: Conversation = {
        ...rawConversation,
        id: rawConversation.conversationId || rawConversation.id,
        user: {
          id: peerUser?.userId?.toString() || peerUser?.id?.toString() || rawConversation.peerUserId?.toString() || userId,
          userAccount: peerUser?.userAccount || peerUser?.userName || userInfo?.userAccount || '未知用户',
          userAvatar: peerUser?.userAvatar || '',
          unreadCount: rawConversation.unreadCount || 0,
          online: peerUser?.online || false
        },
        lastMessageTime: rawConversation.lastMsgTime || rawConversation.lastMessageTime,
        lastMessage: rawConversation.lastMsgContent ? {
          content: rawConversation.lastMsgContent,
          createTime: rawConversation.lastMsgTime
        } : rawConversation.lastMessage
      }
      
      const existingIndex = state.conversations.findIndex(c => c.id === conversation.id)
      
      if (existingIndex === -1) {
        state.conversations.unshift(conversation)
      } else {
        state.conversations.splice(existingIndex, 1)
        state.conversations.unshift(conversation)
      }
      
      updateFilteredConversations()
      return conversation
    } else {
      console.error('[ChatStore] API返回错误:', res.message)
    }
  } catch (error: any) {
    console.error('[ChatStore] 获取会话失败:', error)
    state.error = error.message || '创建会话失败'
  }
  return null
}

const searchConversations = (keyword: string) => {
  state.searchKeyword = keyword
  updateFilteredConversations()
}

const updateFilteredConversations = () => {
  if (!state.searchKeyword.trim()) {
    state.filteredConversations = [...state.conversations]
  } else {
    const keyword = state.searchKeyword.toLowerCase()
    state.filteredConversations = state.conversations.filter(c => 
      c.user.userAccount.toLowerCase().includes(keyword)
    )
  }
}

const clearError = () => {
  state.error = null
}

const disconnect = () => {
  if (wsManager) {
    wsManager.disconnect()
    wsManager.removeAllListeners()
  }
  if (reconnectTimer) {
    clearTimeout(reconnectTimer)
    reconnectTimer = null
  }
  currentWsUserId = null
  resetState()
}

watch(() => state.conversations, () => {
  updateFilteredConversations()
}, { deep: true })

export const useChatStore = () => {
  return {
    state: readonly(state),
    initWebSocket,
    loadConversations,
    loadMessages,
    sendMessage,
    markAsRead,
    markAllAsRead,
    setCurrentConversation,
    getOrCreateConversation,
    searchConversations,
    clearError,
    disconnect,
    handleIncomingMessage
  }
}

export default useChatStore
