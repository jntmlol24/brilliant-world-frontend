import { reactive, readonly, watch } from 'vue'
import { imApi } from '../api/im'
import { getWebSocketManager } from '../utils/websocket'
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

const initWebSocket = (userId: string) => {
  wsManager = getWebSocketManager()
  
  wsManager.on('connect', () => {
    state.isConnected = true
    state.error = null
    loadConversations()
    loadUnreadCount()
  })

  wsManager.on('disconnect', () => {
    state.isConnected = false
  })

  wsManager.on('error', (error: any) => {
    console.error('WebSocket error:', error)
    state.error = '连接错误，请检查网络'
  })

  wsManager.on('reconnect', () => {
    state.isConnected = true
    state.error = null
    loadConversations()
  })

  wsManager.on('reconnectFailed', () => {
    state.error = '连接失败，请刷新页面重试'
  })

  wsManager.on('message', (data: any) => {
    handleIncomingMessage(data)
  })

  wsManager.on('messageAck', (data: any) => {
    handleMessageAck(data)
  })

  wsManager.connect(userId).catch((error) => {
    console.error('Failed to connect WebSocket:', error)
    state.error = '无法建立连接'
  })
}

const handleIncomingMessage = (data: any) => {
  const { conversationId, senderId, content, messageType, messageId, createTime } = data
  
  const message: Message = {
    id: messageId,
    conversationId,
    senderId,
    receiverId: 0,
    content,
    messageType: messageType || 'text',
    status: 'delivered',
    createTime: createTime || new Date().toISOString(),
    isFromMe: false
  }

  if (!state.messages[conversationId]) {
    state.messages[conversationId] = []
  }
  state.messages[conversationId].push(message)

  const conversationIndex = state.conversations.findIndex(c => c.id === conversationId)
  if (conversationIndex !== -1) {
    const conversation = state.conversations[conversationIndex]
    conversation.lastMessage = message
    conversation.lastMessageTime = message.createTime
    conversation.unreadCount++
    
    state.conversations.splice(conversationIndex, 1)
    state.conversations.unshift(conversation)
  }

  state.totalUnreadCount++
  updateFilteredConversations()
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

const loadConversations = async () => {
  state.isLoading = true
  try {
    const res: any = await imApi.getConversations()
    if (res.code === 0 && res.data) {
      const rawConversations = res.data.records || res.data || []
      state.conversations = rawConversations.map((conv: any) => ({
        ...conv,
        user: conv.user || {
          id: conv.userId?.toString() || conv.user?.id?.toString() || '',
          userAccount: conv.userAccount || conv.user?.userAccount || '',
          userAvatar: conv.userAvatar || conv.user?.userAvatar || '',
          unreadCount: 0
        }
      }))
      state.totalUnreadCount = state.conversations.reduce((sum: number, c: Conversation) => sum + c.unreadCount, 0)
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

const loadMessages = async (conversationId: string, current: number = 1) => {
  state.isLoading = true
  try {
    const res: any = await imApi.getMessages(conversationId, current)
    if (res.code === 0 && res.data) {
      const messages = res.data.records || res.data || []
      
      if (!state.messages[conversationId]) {
        state.messages[conversationId] = []
      }
      
      if (current === 1) {
        state.messages[conversationId] = messages
      } else {
        state.messages[conversationId] = [...messages, ...state.messages[conversationId]]
      }
    }
  } catch (error: any) {
    console.error('Failed to load messages:', error)
    state.error = error.message || '加载消息失败'
  } finally {
    state.isLoading = false
  }
}

const sendMessage = async (receiverId: string, content: string, messageType: string = 'text'): Promise<Message | null> => {
  const tempId = `temp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  
  const tempMessage: Message = {
    id: tempId,
    conversationId: '',
    senderId: '0',
    receiverId,
    content,
    messageType: messageType as any,
    status: 'sending',
    createTime: new Date().toISOString(),
    isFromMe: true
  }

  try {
    const res: any = await imApi.sendMessage({ receiverId, content, messageType: messageType as any })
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
        
        state.currentConversation.lastMessage = sentMessage
        state.currentConversation.lastMessageTime = sentMessage.createTime
      }

      if (wsManager && wsManager.isConnected) {
        wsManager.sendChatMessage(receiverId, content, messageType)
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
      const conversation = state.conversations.find(c => c.id === conversationId)
      if (conversation) {
        const unreadCount = conversation.unreadCount
        conversation.unreadCount = 0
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
      
      const conversation: Conversation = {
        ...rawConversation,
        user: rawConversation.user || {
          id: rawConversation.userId?.toString() || rawConversation.user?.id?.toString() || userId,
          userAccount: rawConversation.userAccount || rawConversation.user?.userAccount || userInfo?.userAccount || '',
          userAvatar: rawConversation.userAvatar || rawConversation.user?.userAvatar || '',
          unreadCount: 0
        }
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
  }
  if (reconnectTimer) {
    clearTimeout(reconnectTimer)
    reconnectTimer = null
  }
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
