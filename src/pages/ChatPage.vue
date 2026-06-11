<template>
  <div class="chat-page">
    <AppHeader />
    
    <div class="chat-container">
      <aside class="chat-sidebar-full">
        <div class="sidebar-header">
          <h2 class="sidebar-title">聊天消息</h2>
          <button class="refresh-btn" @click="refreshConversations" :disabled="loading">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" :class="{ 'spinning': loading }">
              <path fill-rule="evenodd" d="M4 2a1 1 0 011 1v2.101a7.002 7.002 0 0111.601 2.566 1 1 0 11-1.885.666A5.002 5.002 0 005.999 7H9a1 1 0 010 2H4a1 1 0 01-1-1V3a1 1 0 011-1zm.008 9.057a1 1 0 011.276.61A5.002 5.002 0 0014.001 13H11a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0v-2.101a7.002 7.002 0 01-11.601-2.566 1 1 0 01.61-1.276z" clip-rule="evenodd"/>
            </svg>
          </button>
        </div>

        <div class="conversations-list">
          <div class="history-section">
            <div class="section-header">
              <span>历史对话</span>
            </div>
            <div class="history-content">
              <div 
                v-for="conversation in chatStore.state.conversations"
                :key="conversation.id"
                class="conversation-item"
                :class="{ 'active': selectedConversation?.id === conversation.id }"
                @click="selectConversation(conversation)"
              >
                <div class="conversation-avatar">
                  <img 
                    v-if="conversation.user?.userAvatar" 
                    :src="conversation.user.userAvatar" 
                    :alt="conversation.user?.userAccount || '用户'"
                    class="avatar-img"
                  />
                  <span v-else class="avatar-placeholder">
                    {{ conversation.user?.userAccount?.charAt(0).toUpperCase() || 'U' }}
                  </span>
                  <span 
                    v-if="conversation.unreadCount > 0" 
                    class="unread-badge"
                    :class="{ 'large': conversation.unreadCount > 99 }"
                  >
                    {{ conversation.unreadCount > 99 ? '99+' : conversation.unreadCount }}
                  </span>
                </div>
                
                <div class="conversation-content">
                  <div class="conversation-header">
                    <span class="conversation-name">{{ conversation.user?.userAccount || '未知用户' }}</span>
                    <span class="conversation-time">{{ formatTime(conversation.lastMessageTime) }}</span>
                  </div>
                  <p class="conversation-preview">{{ conversation.lastMessage?.content || '暂无消息' }}</p>
                </div>
              </div>

              <div v-if="chatStore.state.conversations.length === 0 && !loading" class="empty-section">
                <p>暂无历史对话</p>
              </div>
            </div>
          </div>

          <!-- 搜索区域 - 占下半部分50% -->
          <div class="search-section">
            <!-- 搜索框 -->
            <div class="search-box">
              <svg class="search-icon" width="18" height="18" viewBox="0 0 20 20" fill="currentColor">
                <path fill-rule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clip-rule="evenodd"/>
              </svg>
              <input 
                v-model="searchKeyword"
                type="text"
                class="search-input"
                id="search-user-input"
                name="searchKeyword"
                placeholder="搜索用户名..."
                autocomplete="off"
                @input="handleSearch"
                @keydown.enter="handleSearch"
              />
              <button 
                class="search-btn"
                @click="handleSearch"
              >
                <svg width="16" height="16" viewBox="0 0 20 20" fill="currentColor">
                  <path fill-rule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clip-rule="evenodd"/>
                </svg>
              </button>
            </div>

            <!-- 搜索结果 -->
            <div class="search-results">
              
              <div v-if="isSearching" class="search-loading">
                <div class="loading-spinner-small"></div>
                <span>搜索中...</span>
              </div>
              <div v-else-if="searchKeyword.trim() !== '' && searchResults.length > 0" class="search-results-list">
                <div class="search-results-header">
                  <span>搜索结果 ({{ searchResults.length }})</span>
                </div>
                <div 
                  v-for="user in searchResults"
                  :key="user.id"
                  class="conversation-item search-result-item"
                  @click="startChatWithUser(user)"
                >
                  <div class="conversation-avatar">
                    <img 
                      v-if="user.userAvatar" 
                      :src="user.userAvatar" 
                      :alt="user.userAccount"
                      class="avatar-img"
                    />
                    <span v-else class="avatar-placeholder">
                      {{ user.userAccount?.charAt(0).toUpperCase() }}
                    </span>
                  </div>
                  
                  <div class="conversation-content">
                    <div class="conversation-header">
                      <span class="conversation-name">{{ user.userAccount }}</span>
                      <span class="conversation-action">发起聊天</span>
                    </div>
                  </div>
                </div>
              </div>
              <div v-else-if="searchKeyword.trim() !== '' && searchResults.length === 0 && !isSearching" class="search-no-results">
                <p>未找到匹配的用户</p>
              </div>
              <div v-else class="search-hint">
                <p>输入用户名搜索</p>
              </div>
            </div>
          </div>
        </div>
      </aside>

      <main class="chat-main">
        <div v-if="selectedConversation && selectedConversation.user" class="chat-window-full">
          <div class="chat-header">
            <div class="chat-user-info">
              <img 
                v-if="selectedConversation.user.userAvatar"
                :src="selectedConversation.user.userAvatar"
                :alt="selectedConversation.user.userAccount"
                class="chat-avatar"
              />
              <span v-else class="chat-avatar-placeholder">
                {{ selectedConversation.user.userAccount?.charAt(0).toUpperCase() }}
              </span>
              <div class="chat-user-details">
                <span class="chat-user-name">{{ selectedConversation.user.userAccount }}</span>
                <span class="chat-status" :class="{ 'online': chatStore.state.isConnected }">
                  {{ chatStore.state.isConnected ? '在线' : '离线' }}
                </span>
              </div>
            </div>
          </div>

          <div class="messages-container" ref="messagesContainer">
            <div v-if="loadingMessages" class="loading-messages">
              <div class="loading-spinner"></div>
            </div>
            
            <div v-else-if="currentMessages.length === 0" class="no-messages">
              <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                <path d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"/>
              </svg>
              <p>开始和 {{ selectedConversation.user.userAccount }} 聊天吧</p>
            </div>

            <div v-else class="messages-list">
              <div 
                v-for="message in currentMessages" 
                :key="message.id"
                class="message-wrapper"
                :class="{ 'from-me': message.isFromMe }"
              >
                <div class="message-bubble" :class="{ 'sending': message.status === 'sending', 'failed': message.status === 'failed' }">
                  <p class="message-content">{{ message.content }}</p>
                  <div class="message-meta">
                    <span class="message-time">{{ formatMessageTime(message.createTime) }}</span>
                    <span v-if="message.isFromMe" class="message-status">
                      <svg v-if="message.status === 'sending'" class="status-icon sending" width="14" height="14" viewBox="0 0 20 20" fill="currentColor">
                        <path d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z"/>
                      </svg>
                      <svg v-else class="status-icon" width="14" height="14" viewBox="0 0 20 20" fill="currentColor">
                        <path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd"/>
                      </svg>
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div class="message-input-area">
            <div class="input-wrapper">
              <textarea
                v-model="messageContent"
                ref="inputRef"
                class="message-input"
                placeholder="输入消息..."
                rows="1"
                @keydown.enter.exact.prevent="sendMessage"
                @input="autoResize"
              ></textarea>
              <button 
                class="send-btn"
                :disabled="!messageContent.trim() || sending"
                @click="sendMessage"
              >
                <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
                  <path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.429A1 1 0 009 15.571V11a1 1 0 112 0v4.571a1 1 0 00.725.962l5 1.428a1 1 0 001.17-1.408l-7-14z"/>
                </svg>
              </button>
            </div>
            <p class="input-hint">按 Enter 发送消息</p>
          </div>
        </div>

        <div v-else class="no-conversation-selected">
          <svg width="120" height="120" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1">
            <path d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"/>
          </svg>
          <h3>选择聊天</h3>
          <p>从左侧列表选择一个会话开始聊天</p>
        </div>
      </main>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, nextTick, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useChatStore } from '../store/chatStore'
import { useUserStore } from '../store/userStore'
import { imApi } from '../api/im'
import AppHeader from '../components/AppHeader.vue'
import type { Conversation, ChatUser } from '../types/im'

const router = useRouter()
const route = useRoute()
const chatStore = useChatStore()
const userStore = useUserStore()

const searchKeyword = ref('')
const searchResults = ref<ChatUser[]>([])
const isSearching = ref(false)
// const searchComplete = ref(false)
const selectedConversation = ref<Conversation | null>(null)
const messageContent = ref('')
const sending = ref(false)
const loading = ref(false)
const loadingMessages = ref(false)
const messagesContainer = ref<HTMLElement | null>(null)
const inputRef = ref<HTMLTextAreaElement | null>(null)
let isScrollLocked = ref(false)

const currentMessages = computed(() => {
  if (!selectedConversation.value) return []
  return chatStore.state.messages[selectedConversation.value.id] || []
})

const handleSearch = async () => {
  const keyword = searchKeyword.value.trim()
  console.log('[ChatPage] handleSearch 调用, keyword:', `"${keyword}"`, 'isSearching:', isSearching.value)
  
  if (!keyword) {
    console.log('[ChatPage] 关键词为空，清空搜索结果')
    searchResults.value = []
    return
  }
  
  isSearching.value = true
  searchResults.value = []
  console.log('[ChatPage] 开始搜索，发送请求...')
  
  try {
    console.log('[ChatPage] 发送 imApi.searchUsers 请求')
    const res: any = await imApi.searchUsers(keyword)
    console.log('[ChatPage] 收到响应:', res)
    console.log('[ChatPage] res.code:', res.code, 'res.data:', res.data)
    
    if (res.code === 0 && res.data) {
      const users = res.data.records || res.data || []
      console.log('[ChatPage] 提取用户数组:', users, '长度:', users.length)
      
      if (users.length === 0) {
        console.log('[ChatPage] 用户数组为空')
        searchResults.value = []
        return
      }
      
      const mappedResults: ChatUser[] = users.map((user: any, index: number) => {
        const mappedUser: ChatUser = {
          id: user.userId?.toString() || `temp_${index}`,
          userAccount: user.userAccount || '',
          userAvatar: user.userAvatar || '',
          unreadCount: 0
        }
        console.log('[ChatPage] 映射第', index, '个用户:', mappedUser)
        return mappedUser
      })
      
      console.log('[ChatPage] 映射完成，mappedResults:', mappedResults)
      searchResults.value = [...mappedResults]
      console.log('[ChatPage] searchResults.value 已更新，长度:', searchResults.value.length)
      console.log('[ChatPage] searchResults.value 内容:', searchResults.value)
      await nextTick()
      console.log('[ChatPage] DOM已更新，searchResults.length:', searchResults.value.length)
    } else {
      console.error('[ChatPage] API返回错误:', res.message)
      searchResults.value = []
    }
  } catch (error) {
    console.error('[ChatPage] 搜索请求失败:', error)
    searchResults.value = []
  } finally {
    isSearching.value = false
    console.log('[ChatPage] finally: searchResults 长度 =', searchResults.value.length)
  }
}

const startChatWithUser = async (user: ChatUser) => {
  console.log('[ChatPage] 发起与用户的聊天:', user)
  try {
    const conversation = await chatStore.getOrCreateConversation(user.id, { userAccount: user.userAccount })
    if (conversation) {
      await selectConversation(conversation)
      searchKeyword.value = ''
      searchResults.value = []
    } else {
      alert('创建聊天会话失败')
    }
  } catch (error) {
    console.error('[ChatPage] 发起聊天失败:', error)
    alert('发起聊天失败，请重试')
  }
}

const refreshConversations = async () => {
  loading.value = true
  await chatStore.loadConversations()
  loading.value = false
}

const selectConversation = async (conversation: Conversation) => {
  selectedConversation.value = conversation
  chatStore.setCurrentConversation(conversation)
  loadingMessages.value = true
  isScrollLocked.value = true
  
  try {
    await chatStore.loadMessages(conversation.id)
  } catch (error) {
    console.error('加载消息失败:', error)
    alert('加载消息失败，请重试')
  } finally {
    loadingMessages.value = false
  }
  
  isScrollLocked.value = false
  nextTick(() => {
    scrollToBottom()
    if (inputRef.value) {
      inputRef.value.focus()
    }
  })
}

const sendMessage = async () => {
  if (!messageContent.value.trim() || sending.value || !selectedConversation.value) return

  sending.value = true
  const content = messageContent.value.trim()
  messageContent.value = ''

  try {
    await chatStore.sendMessage(
      selectedConversation.value.user.id,
      content,
      'text'
    )
    
    await nextTick()
    scrollToBottom()
  } catch (error) {
    console.error('Failed to send message:', error)
  } finally {
    sending.value = false
    if (inputRef.value) {
      inputRef.value.style.height = 'auto'
    }
  }
}

const autoResize = () => {
  if (inputRef.value) {
    inputRef.value.style.height = 'auto'
    inputRef.value.style.height = Math.min(inputRef.value.scrollHeight, 120) + 'px'
  }
}

const scrollToBottom = () => {
  if (messagesContainer.value) {
    messagesContainer.value.scrollTop = messagesContainer.value.scrollHeight
  }
}

const formatTime = (timeStr: string): string => {
  if (!timeStr) return ''
  const time = new Date(timeStr)
  const now = new Date()
  const diff = now.getTime() - time.getTime()
  const days = Math.floor(diff / (1000 * 60 * 60 * 24))
  
  if (days === 0) {
    return time.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
  } else if (days === 1) {
    return '昨天'
  } else if (days < 7) {
    return `${days}天前`
  } else {
    return time.toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' })
  }
}

const formatMessageTime = (timeStr: string): string => {
  if (!timeStr) return ''
  const time = new Date(timeStr)
  return time.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
}

watch(currentMessages, () => {
  if (!isScrollLocked.value) {
    nextTick(() => {
      scrollToBottom()
    })
  }
}, { deep: true })

// 监听连接断开事件
watch(() => chatStore.state.isConnected, (isConnected, wasConnected) => {
  if (wasConnected && !isConnected) {
    console.log('[ChatPage] 检测到连接断开，清空选中会话并刷新页面')
    selectedConversation.value = null
    chatStore.setCurrentConversation(null)
    // 延迟刷新页面，确保状态已清理
    setTimeout(() => {
      window.location.reload()
    }, 500)
  }
})

onMounted(async () => {
  if (!userStore.state.isLoggedIn) {
    router.push('/login')
    return
  }
  
  loading.value = true
  try {
    // 初始化WebSocket连接
    if (userStore.state.userInfo?.id) {
      chatStore.initWebSocket(userStore.state.userInfo.id)
    }
    await chatStore.loadConversations()
  } catch (error) {
    console.error('[ChatPage] 加载会话列表失败:', error)
  } finally {
    loading.value = false
  }
  
  // 处理URL参数，自动打开与指定用户的对话
  const targetUserId = route.query.userId as string
  const targetUserAccount = route.query.userAccount as string
  if (targetUserId) {
    console.log('[ChatPage] 检测到目标用户ID:', targetUserId)
    try {
      const conversation = await chatStore.getOrCreateConversation(
        targetUserId,
        { userAccount: targetUserAccount || '' }
      )
      if (conversation) {
        console.log('[ChatPage] 找到或创建了会话:', conversation)
        await selectConversation(conversation)
      } else {
        console.error('[ChatPage] 无法创建会话')
      }
    } catch (error) {
      console.error('[ChatPage] 处理目标用户失败:', error)
    }
  }
})
</script>

<style scoped>
.chat-page {
  min-height: 100vh;
  background: linear-gradient(135deg, #e0c3fc 0%, #8ec5fc 100%);
  padding-top: 70px;
}

.chat-container {
  display: flex;
  max-width: 1400px;
  margin: 0 auto;
  height: calc(100vh - 70px);
  gap: 0;
  background: white;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.1);
}

.chat-sidebar-full {
  width: 360px;
  border-right: 1px solid #e5e7eb;
  display: flex;
  flex-direction: column;
  background: white;
}

.sidebar-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px;
  border-bottom: 1px solid #e5e7eb;
}

.sidebar-title {
  font-size: 1.25rem;
  font-weight: 600;
  color: #1f2937;
  margin: 0;
}

.refresh-btn {
  background: none;
  border: none;
  padding: 8px;
  cursor: pointer;
  color: #6b7280;
  border-radius: 8px;
  transition: all 0.2s;
}

.refresh-btn:hover:not(:disabled) {
  background: #f3f4f6;
  color: #3b82f6;
}

.refresh-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.spinning {
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.search-icon {
  position: absolute;
  left: 32px;
  top: 50%;
  transform: translateY(-50%);
  color: #9ca3af;
  pointer-events: none;
}

.search-input {
  width: 100%;
  padding: 10px 70px 10px 44px;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  font-size: 0.875rem;
  transition: border-color 0.2s;
}

.search-input:focus {
  outline: none;
  border-color: #3b82f6;
}

.search-btn {
  position: absolute;
  right: 32px;
  top: 50%;
  transform: translateY(-50%);
  background: #3b82f6;
  color: white;
  border: none;
  padding: 6px 12px;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s;
  display: flex;
  align-items: center;
  justify-content: center;
}

.search-btn:hover {
  background: #2563eb;
}

.search-btn:disabled {
  background: #9ca3af;
  cursor: not-allowed;
}

.search-input::placeholder {
  color: #9ca3af;
}

.conversations-list {
  flex: 1;
  display: flex;
  flex-direction: column;
  padding: 0;
}

.history-section {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border-bottom: 1px solid #e5e7eb;
}

.section-header {
  padding: 12px 16px;
  font-size: 0.875rem;
  color: #6b7280;
  font-weight: 500;
  background: #f9fafb;
  border-bottom: 1px solid #e5e7eb;
}

.history-content {
  flex: 1;
  overflow-y: auto;
  padding: 8px;
}

.search-section {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.search-box {
  position: relative;
  padding: 12px 16px;
  background: white;
  border-bottom: 1px solid #e5e7eb;
}

.search-results {
  flex: 1;
  overflow-y: auto;
  padding: 8px;
}

.search-loading {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  color: #6b7280;
  gap: 8px;
}

.loading-spinner-small {
  width: 16px;
  height: 16px;
  border: 2px solid #e5e7eb;
  border-top-color: #3b82f6;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

.search-results-header {
  padding: 8px 12px;
  font-size: 0.875rem;
  color: #6b7280;
  font-weight: 500;
  border-bottom: 1px solid #e5e7eb;
  margin-bottom: 8px;
}

.debug-panel {
  padding: 8px;
  margin-bottom: 8px;
  border: 1px dashed #9ca3af;
  border-radius: 4px;
  font-size: 0.75rem;
  background: #fef3c7;
}

.debug-panel summary {
  cursor: pointer;
  font-weight: 600;
  color: #92400e;
}

.debug-info {
  padding: 8px 0;
}

.debug-info p {
  margin: 4px 0;
  font-family: monospace;
  color: #78350f;
}

.search-result-item {
  background: #f0f9ff;
}

.search-result-item:hover {
  background: #e0f2fe;
}

.search-no-results, .search-hint {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  color: #9ca3af;
  font-size: 0.875rem;
}

.empty-section {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  color: #9ca3af;
  font-size: 0.875rem;
}

.conversation-action {
  font-size: 0.75rem;
  color: #3b82f6;
  font-weight: 500;
}

.conversation-item {
  display: flex;
  align-items: center;
  padding: 12px;
  border-radius: 12px;
  cursor: pointer;
  transition: background-color 0.2s;
  margin-bottom: 4px;
}

.conversation-item:hover {
  background: #f9fafb;
}

.conversation-item.active {
  background: #eff6ff;
}

.conversation-avatar {
  position: relative;
  width: 48px;
  height: 48px;
  margin-right: 12px;
  flex-shrink: 0;
}

.avatar-img {
  width: 100%;
  height: 100%;
  border-radius: 50%;
  object-fit: cover;
}

.avatar-placeholder {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  font-weight: 600;
  font-size: 1.25rem;
  border-radius: 50%;
}

.unread-badge {
  position: absolute;
  top: -4px;
  right: -4px;
  min-width: 18px;
  height: 18px;
  background: #ef4444;
  color: white;
  font-size: 0.75rem;
  font-weight: 600;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 9px;
  padding: 0 6px;
}

.unread-badge.large {
  font-size: 0.625rem;
  min-width: 24px;
}

.conversation-content {
  flex: 1;
  min-width: 0;
}

.conversation-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 4px;
}

.conversation-name {
  font-weight: 500;
  color: #1f2937;
  font-size: 0.9375rem;
}

.conversation-time {
  font-size: 0.75rem;
  color: #9ca3af;
}

.conversation-preview {
  margin: 0;
  font-size: 0.875rem;
  color: #6b7280;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.no-conversations {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px 20px;
  color: #9ca3af;
  text-align: center;
}

.no-conversations svg {
  margin-bottom: 16px;
  opacity: 0.5;
}

.no-conversations p {
  margin: 0;
  font-size: 0.875rem;
}

.chat-main {
  flex: 1;
  display: flex;
  flex-direction: column;
  background: #f9fafb;
  min-height: 0;
}

.chat-window-full {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-height: 0;
}

.chat-header {
  display: flex;
  align-items: center;
  padding: 16px 24px;
  background: white;
  border-bottom: 1px solid #e5e7eb;
}

.chat-user-info {
  display: flex;
  align-items: center;
}

.chat-avatar {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  margin-right: 12px;
  object-fit: cover;
}

.chat-avatar-placeholder {
  width: 40px;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  font-weight: 600;
  border-radius: 50%;
  margin-right: 12px;
}

.chat-user-details {
  display: flex;
  flex-direction: column;
}

.chat-user-name {
  font-weight: 600;
  color: #1f2937;
  font-size: 1rem;
}

.chat-status {
  font-size: 0.75rem;
  color: #9ca3af;
}

.chat-status.online {
  color: #10b981;
}

.messages-container {
  flex: 1;
  overflow-y: auto;
  overflow-x: hidden;
  padding: 20px;
  min-height: 0;
}

.loading-messages {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
}

.loading-spinner {
  width: 32px;
  height: 32px;
  border: 3px solid #e5e7eb;
  border-top-color: #3b82f6;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

.no-messages {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  color: #9ca3af;
  text-align: center;
}

.no-messages svg {
  margin-bottom: 16px;
  opacity: 0.5;
}

.no-messages p {
  margin: 0;
  font-size: 0.875rem;
}

.messages-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.message-wrapper {
  display: flex;
  width: 100%;
  justify-content: flex-start;
}

.message-wrapper.from-me {
  justify-content: flex-end;
}

.message-bubble {
  max-width: 70%;
  padding: 10px 14px;
  border-radius: 16px;
  background: white;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.1);
  margin-right: auto;
}

.message-wrapper.from-me .message-bubble {
  background: #3b82f6;
  color: white;
  margin-left: auto;
  margin-right: 0;
}

.message-bubble.sending {
  opacity: 0.7;
}

.message-bubble.failed {
  background: #fee2e2;
}

.message-wrapper.from-me .message-bubble.failed {
  background: #dc2626;
}

.message-content {
  margin: 0;
  font-size: 0.9375rem;
  line-height: 1.5;
  word-wrap: break-word;
}

.message-meta {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  margin-top: 4px;
  gap: 4px;
}

.message-time {
  font-size: 0.75rem;
  opacity: 0.7;
}

.message-status {
  display: flex;
  align-items: center;
}

.status-icon {
  opacity: 0.7;
}

.status-icon.sending {
  animation: spin 1s linear infinite;
}

.message-input-area {
  padding: 16px 24px;
  background: white;
  border-top: 1px solid #e5e7eb;
  flex-shrink: 0;
}

.input-wrapper {
  display: flex;
  align-items: flex-end;
  gap: 12px;
  background: #f9fafb;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  padding: 8px 12px;
}

.message-input {
  flex: 1;
  border: none;
  background: transparent;
  font-size: 0.9375rem;
  line-height: 1.5;
  resize: none;
  outline: none;
  max-height: 120px;
}

.message-input::placeholder {
  color: #9ca3af;
}

.send-btn {
  background: #3b82f6;
  color: white;
  border: none;
  padding: 8px;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;
  display: flex;
  align-items: center;
  justify-content: center;
}

.send-btn:hover:not(:disabled) {
  background: #2563eb;
}

.send-btn:disabled {
  background: #9ca3af;
  cursor: not-allowed;
}

.input-hint {
  margin: 8px 0 0;
  font-size: 0.75rem;
  color: #9ca3af;
  text-align: center;
}

.no-conversation-selected {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: #9ca3af;
  text-align: center;
  padding: 40px;
}

.no-conversation-selected svg {
  margin-bottom: 24px;
  opacity: 0.3;
}

.no-conversation-selected h3 {
  font-size: 1.5rem;
  margin-bottom: 12px;
  color: #6b7280;
}

.no-conversation-selected p {
  font-size: 0.875rem;
}

@media (max-width: 1024px) {
  .chat-sidebar-full {
    width: 300px;
  }
}

@media (max-width: 768px) {
  .chat-container {
    flex-direction: column;
  }

  .chat-sidebar-full {
    width: 100%;
    height: 50%;
    border-right: none;
    border-bottom: 1px solid #e5e7eb;
  }

  .chat-main {
    height: 50%;
    min-height: 0;
  }
}
</style>
