<template>
  <div class="chat-window" :class="{ 'is-open': isOpen }">
    <div class="chat-header">
      <button class="back-btn" @click="$emit('back')" aria-label="返回聊天列表">
        <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
          <path fill-rule="evenodd" d="M9.707 16.707a1 1 0 01-1.414 0l-6-6a1 1 0 010-1.414l6-6a1 1 0 011.414 1.414L5.414 9H17a1 1 0 110 2H5.414l4.293 4.293a1 1 0 010 1.414z" clip-rule="evenodd"/>
        </svg>
      </button>
      <div class="chat-user-info" v-if="chatStore.state.currentConversation">
        <img 
          v-if="chatStore.state.currentConversation.user.userAvatar"
          :src="chatStore.state.currentConversation.user.userAvatar"
          :alt="chatStore.state.currentConversation.user.userAccount"
          class="chat-avatar"
        />
        <span v-else class="chat-avatar-placeholder">
          {{ chatStore.state.currentConversation.user.userAccount?.charAt(0).toUpperCase() }}
        </span>
        <div class="chat-user-details">
          <span class="chat-user-name">{{ chatStore.state.currentConversation.user.userAccount }}</span>
          <span class="chat-status" :class="{ 'online': chatStore.state.isConnected }">
            {{ chatStore.state.isConnected ? '在线' : '离线' }}
          </span>
        </div>
      </div>
    </div>

    <div class="messages-container" ref="messagesContainer">
      <div v-if="chatStore.state.isLoading" class="loading-messages">
        <div class="loading-spinner"></div>
      </div>
      
      <div v-else-if="currentMessages.length === 0" class="no-messages">
        <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <path d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"/>
        </svg>
        <p>开始和 {{ chatStore.state.currentConversation?.user.userAccount }} 聊天吧</p>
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
              <span class="message-time">{{ formatTime(message.createTime) }}</span>
              <span v-if="message.isFromMe" class="message-status">
                <svg v-if="message.status === 'sending'" class="status-icon sending" width="14" height="14" viewBox="0 0 20 20" fill="currentColor">
                  <path d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z"/>
                </svg>
                <svg v-else-if="message.status === 'sent'" class="status-icon" width="14" height="14" viewBox="0 0 20 20" fill="currentColor">
                  <path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd"/>
                </svg>
                <svg v-else-if="message.status === 'delivered'" class="status-icon delivered" width="14" height="14" viewBox="0 0 20 20" fill="currentColor">
                  <path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd"/>
                </svg>
                <svg v-else-if="message.status === 'read'" class="status-icon read" width="14" height="14" viewBox="0 0 20 20" fill="currentColor">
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
          @keydown.enter.exact.prevent="sendTextMessage"
          @input="autoResize"
        ></textarea>
        <button 
          class="send-btn"
          :disabled="!messageContent.trim() || sending"
          @click="sendTextMessage"
        >
          <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
            <path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.429A1 1 0 009 15.571V11a1 1 0 112 0v4.571a1 1 0 00.725.962l5 1.428a1 1 0 001.17-1.408l-7-14z"/>
          </svg>
        </button>
      </div>
      <p class="input-hint">按 Enter 发送消息</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, nextTick } from 'vue'
import { useChatStore } from '../store/chatStore'

const props = defineProps<{
  isOpen: boolean
}>()

const emit = defineEmits<{
  (e: 'back'): void
}>()

const chatStore = useChatStore()
const messageContent = ref('')
const sending = ref(false)
const messagesContainer = ref<HTMLElement | null>(null)
const inputRef = ref<HTMLTextAreaElement | null>(null)

const currentMessages = computed(() => {
  if (!chatStore.state.currentConversation) return []
  return chatStore.state.messages[chatStore.state.currentConversation.id] || []
})

const sendTextMessage = async () => {
  if (!messageContent.value.trim() || sending.value) return
  if (!chatStore.state.currentConversation) return

  sending.value = true
  const content = messageContent.value.trim()
  messageContent.value = ''

  try {
    await chatStore.sendMessage(
      chatStore.state.currentConversation.user.id,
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
  return time.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
}

watch(() => props.isOpen, (newVal) => {
  if (newVal && chatStore.state.currentConversation) {
    nextTick(() => {
      scrollToBottom()
      if (inputRef.value) {
        inputRef.value.focus()
      }
    })
  }
})

watch(currentMessages, () => {
  nextTick(() => {
    scrollToBottom()
  })
}, { deep: true })
</script>

<style scoped>
.chat-window {
  position: fixed;
  top: 70px;
  right: -500px;
  width: 480px;
  height: calc(100vh - 70px);
  background: white;
  display: flex;
  flex-direction: column;
  box-shadow: -2px 0 20px rgba(0, 0, 0, 0.15);
  transition: right 0.3s ease;
  z-index: 1000;
}

.chat-window.is-open {
  right: 0;
}

.chat-header {
  display: flex;
  align-items: center;
  padding: 16px 20px;
  border-bottom: 1px solid #e5e7eb;
  background: white;
}

.back-btn {
  background: none;
  border: none;
  padding: 8px;
  cursor: pointer;
  color: #6b7280;
  border-radius: 8px;
  margin-right: 12px;
  transition: all 0.2s;
}

.back-btn:hover {
  background: #f3f4f6;
  color: #1f2937;
}

.chat-user-info {
  display: flex;
  align-items: center;
  flex: 1;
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
  padding: 20px;
  background: #f9fafb;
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

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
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
  position: relative;
}

.message-wrapper.from-me .message-bubble {
  background: #3b82f6;
  color: white;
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

.status-icon.delivered,
.status-icon.read {
  opacity: 1;
}

.status-icon.read {
  color: #10b981;
}

.message-input-area {
  padding: 16px 20px;
  background: white;
  border-top: 1px solid #e5e7eb;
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

@media (max-width: 640px) {
  .chat-window {
    width: 100%;
    right: -100%;
  }
}
</style>
