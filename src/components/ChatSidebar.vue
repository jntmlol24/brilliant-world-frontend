<template>
  <div class="chat-sidebar" :class="{ 'is-open': isOpen }">
    <div class="chat-sidebar-header">
      <h2 class="chat-title">聊天</h2>
      <button class="close-btn" @click="$emit('close')" aria-label="关闭聊天">
        <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
          <path d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"/>
        </svg>
      </button>
    </div>

    <div class="search-box">
      <svg class="search-icon" width="18" height="18" viewBox="0 0 20 20" fill="currentColor">
        <path fill-rule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clip-rule="evenodd"/>
      </svg>
      <input 
        v-model="searchKeyword"
        type="text"
        class="search-input"
        placeholder="搜索用户名..."
        @input="handleSearch"
      />
      <button v-if="searchKeyword" class="clear-btn" @click="clearSearch">
        <svg width="16" height="16" viewBox="0 0 20 20" fill="currentColor">
          <path fill-rule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clip-rule="evenodd"/>
        </svg>
      </button>
    </div>

    <div class="conversations-list" v-if="!chatStore.state.isLoading">
      <div 
        v-for="conversation in chatStore.state.filteredConversations"
        :key="conversation.id"
        class="conversation-item"
        :class="{ 'active': isActiveConversation(conversation) }"
        @click="selectConversation(conversation)"
        v-show="conversation.user"
      >
        <div class="conversation-avatar">
          <img 
            v-if="conversation.user.userAvatar" 
            :src="conversation.user.userAvatar" 
            :alt="conversation.user.userAccount"
            class="avatar-img"
          />
          <span v-else class="avatar-placeholder">
            {{ conversation.user.userAccount?.charAt(0).toUpperCase() }}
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
            <span class="conversation-name">{{ conversation.user.userAccount }}</span>
            <span class="conversation-time">{{ formatTime(conversation.lastMessageTime) }}</span>
          </div>
          <p class="conversation-preview">{{ conversation.lastMessage?.content || '暂无消息' }}</p>
        </div>
      </div>

      <div v-if="chatStore.state.filteredConversations.length === 0" class="no-conversations">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
        </svg>
        <p>{{ searchKeyword ? '未找到匹配的聊天' : '暂无聊天记录' }}</p>
      </div>
    </div>

    <div v-else class="loading-container">
      <div class="loading-spinner"></div>
      <p>加载中...</p>
    </div>

    <div v-if="chatStore.state.error" class="error-toast">
      <p>{{ chatStore.state.error }}</p>
      <button @click="chatStore.clearError()">关闭</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { useChatStore } from '../store/chatStore'
import type { Conversation } from '../types/im'

const props = defineProps<{
  isOpen: boolean
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'select', conversation: Conversation): void
}>()

const chatStore = useChatStore()
const searchKeyword = ref('')

const handleSearch = () => {
  chatStore.searchConversations(searchKeyword.value)
}

const clearSearch = () => {
  searchKeyword.value = ''
  chatStore.searchConversations('')
}

const selectConversation = (conversation: Conversation) => {
  chatStore.setCurrentConversation(conversation)
  emit('select', conversation)
}

const isActiveConversation = (conversation: Conversation): boolean => {
  return chatStore.state.currentConversation?.id === conversation.id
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

watch(() => props.isOpen, (newVal) => {
  if (newVal) {
    chatStore.loadConversations()
  }
})
</script>

<style scoped>
.chat-sidebar {
  position: fixed;
  top: 70px;
  right: -400px;
  width: 380px;
  height: calc(100vh - 70px);
  background: white;
  box-shadow: -2px 0 10px rgba(0, 0, 0, 0.1);
  display: flex;
  flex-direction: column;
  transition: right 0.3s ease;
  z-index: 999;
}

.chat-sidebar.is-open {
  right: 0;
}

.chat-sidebar-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px;
  border-bottom: 1px solid #e5e7eb;
}

.chat-title {
  font-size: 1.25rem;
  font-weight: 600;
  color: #1f2937;
  margin: 0;
}

.close-btn {
  background: none;
  border: none;
  padding: 8px;
  cursor: pointer;
  color: #6b7280;
  border-radius: 8px;
  transition: all 0.2s;
}

.close-btn:hover {
  background: #f3f4f6;
  color: #1f2937;
}

.search-box {
  position: relative;
  padding: 16px 20px;
  border-bottom: 1px solid #e5e7eb;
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
  padding: 10px 40px 10px 44px;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  font-size: 0.875rem;
  transition: border-color 0.2s;
}

.search-input:focus {
  outline: none;
  border-color: #3b82f6;
}

.search-input::placeholder {
  color: #9ca3af;
}

.clear-btn {
  position: absolute;
  right: 32px;
  top: 50%;
  transform: translateY(-50%);
  background: none;
  border: none;
  padding: 4px;
  cursor: pointer;
  color: #9ca3af;
  border-radius: 4px;
}

.clear-btn:hover {
  color: #6b7280;
}

.conversations-list {
  flex: 1;
  overflow-y: auto;
  padding: 8px;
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

.loading-container {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 40px;
}

.loading-spinner {
  width: 32px;
  height: 32px;
  border: 3px solid #e5e7eb;
  border-top-color: #3b82f6;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.loading-container p {
  margin-top: 12px;
  color: #6b7280;
  font-size: 0.875rem;
}

.error-toast {
  position: absolute;
  bottom: 20px;
  left: 20px;
  right: 20px;
  background: #fef2f2;
  border: 1px solid #fecaca;
  border-radius: 8px;
  padding: 12px 16px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.error-toast p {
  margin: 0;
  color: #dc2626;
  font-size: 0.875rem;
}

.error-toast button {
  background: none;
  border: none;
  color: #dc2626;
  cursor: pointer;
  font-weight: 500;
}

@media (max-width: 640px) {
  .chat-sidebar {
    width: 100%;
    right: -100%;
  }
}
</style>
