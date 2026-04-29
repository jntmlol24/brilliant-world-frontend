export interface ChatUser {
  id: string
  userAccount: string
  userAvatar?: string
  lastMessage?: string
  lastMessageTime?: string
  unreadCount: number
}

export interface Message {
  id: string
  conversationId: string
  senderId: string
  receiverId: string
  content: string
  messageType: 'text' | 'image' | 'file' | 'system'
  status: 'sending' | 'sent' | 'delivered' | 'read' | 'failed'
  createTime: string
  isFromMe: boolean
}

export interface Conversation {
  id: string
  userId: string
  user: ChatUser
  lastMessage?: Message
  unreadCount: number
  lastMessageTime: string
  updatedAt: string
}

export interface SendMessageRequest {
  receiverId: string
  content: string
  messageType?: 'text' | 'image' | 'file'
  clientMsgId?: string
  extra?: string
}

export interface ChatSearchRequest {
  keyword?: string
  current?: number
  pageSize?: number
}

export interface UnreadCountResponse {
  total: number
  byConversation: Record<string, number>
}

export interface WSMessage {
  type: 'chat'
    | 'login'
    | 'logout'
    | 'heartbeat'
    | 'heartbeat_ack'
    | 'login_ack'
    | 'message_ack'
    | 'message_push'
    | 'private_message'
    | 'message_read'
    | 'read_ack'
    | 'deliver_ack'
    | 'delivered'
    | 'recall'
    | 'delete'
    | 'offline_sync'
    | 'conversation_sync'
    | 'online_status'
    | 'kickout'
    | 'error'
    | 'all_read'
  data: any
  timestamp?: number
  messageId?: string
}

export interface ChatState {
  conversations: Conversation[]
  currentConversation: Conversation | null
  messages: Record<string, Message[]>
  totalUnreadCount: number
  isConnected: boolean
  isLoading: boolean
  error: string | null
}
