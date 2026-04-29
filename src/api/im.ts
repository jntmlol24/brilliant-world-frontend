import axios from 'axios'
import type { 
  ChatUser, 
  Message, 
  Conversation, 
  SendMessageRequest,
  ChatSearchRequest,
  UnreadCountResponse
} from '../types/im'

const API_BASE_URL = '/api'

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json'
  }
})

apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('user_token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

apiClient.interceptors.response.use(
  (response) => {
    return response.data
  },
  (error) => {
    if (error.response) {
      const { data } = error.response
      const message = data?.message || data?.errorMessage || '请求失败'
      return Promise.reject(new Error(message))
    }
    return Promise.reject(error)
  }
)

export interface ApiResponse<T> {
  code: number
  data: T
  message?: string
}

export const imApi = {
  getConversations: (params?: ChatSearchRequest) => {
    return apiClient.get<any, any>('/im/conversations', {
      params: {
        keyword: params?.keyword,
        current: params?.current || 1,
        pageSize: params?.pageSize || 20
      }
    })
  },

  getConversationDetail: (conversationId: string) => {
    return apiClient.get<any, any>(`/im/conversations/${conversationId}`)
  },

  getMessages: (conversationId: string, current: number = 1, pageSize: number = 50) => {
    return apiClient.get<any, any>(`/im/messages/${conversationId}`, {
      params: { current, size: pageSize }
    })
  },

  sendMessage: (data: SendMessageRequest) => {
    return apiClient.post<any, any>('/im/messages/send', {
      toUserId: data.receiverId,
      content: data.content,
      msgType: data.messageType || 'text',
      clientMsgId: data.clientMsgId,
      extra: data.extra
    })
  },

  markAsRead: (conversationId: string) => {
    return apiClient.post<any, any>(`/im/messages/read/${conversationId}`)
  },

  markAllAsRead: () => {
    return apiClient.post<any, any>('/im/messages/read/all')
  },

  getUnreadCount: (): Promise<ApiResponse<UnreadCountResponse>> => {
    return apiClient.get<any, any>('/im/messages/unread/count')
  },

  searchUsers: (keyword: string) => {
    return apiClient.get<any, any>('/im/users/search', {
      params: { keyword }
    })
  },

  getOrCreateConversation: (user: { id: string; userAccount: string }) => {
    return apiClient.post<any, any>('/im/conversations', {
      peerUserId: user.id
    })
  },

  deleteConversation: (conversationId: string) => {
    return apiClient.delete<any, any>(`/im/conversations/${conversationId}`)
  },

  deleteMessage: (messageId: string) => {
    return apiClient.delete<any, any>(`/im/messages/${messageId}`)
  },

  recallMessage: (messageId: string) => {
    return apiClient.post<any, any>(`/im/messages/recall/${messageId}`)
  },

  getWebSocketToken: () => {
    return apiClient.get<any, any>('/im/ws/token', {
      timeout: 30000
    })
  }
}

export const WS_BASE_URL = import.meta.env.VITE_WS_URL || 
  (window.location.protocol === 'https:' ? 'wss://' : 'ws://') + 
  window.location.host + '/api/im/ws'

export default imApi
