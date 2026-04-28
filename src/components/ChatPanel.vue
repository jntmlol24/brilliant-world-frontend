<template>
  <div class="chat-panel">
    <ChatSidebar 
      :is-open="sidebarOpen"
      @close="closeSidebar"
      @select="handleConversationSelect"
    />
    <ChatWindow 
      :is-open="chatWindowOpen"
      @back="closeChatWindow"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { useUserStore } from '../store/userStore'
import { useChatStore } from '../store/chatStore'
import ChatSidebar from './ChatSidebar.vue'
import ChatWindow from './ChatWindow.vue'
import type { Conversation } from '../types/im'

const userStore = useUserStore()
const chatStore = useChatStore()

const sidebarOpen = ref(false)
const chatWindowOpen = ref(false)

const openSidebar = () => {
  console.log('[ChatPanel] openSidebar called')
  sidebarOpen.value = true
  chatWindowOpen.value = false
}

const closeSidebar = () => {
  console.log('[ChatPanel] closeSidebar called')
  sidebarOpen.value = false
}

const closeChatWindow = () => {
  console.log('[ChatPanel] closeChatWindow called')
  chatWindowOpen.value = false
  chatStore.setCurrentConversation(null)
}

const handleConversationSelect = (conversation: Conversation) => {
  console.log('[ChatPanel] handleConversationSelect called')
  chatWindowOpen.value = true
}

const openChatWindow = () => {
  console.log('[ChatPanel] openChatWindow called')
  sidebarOpen.value = true
  chatWindowOpen.value = true
}

const initChat = () => {
  if (userStore.state.isLoggedIn && userStore.state.userInfo?.id) {
    chatStore.initWebSocket(userStore.state.userInfo.id)
  }
}

onMounted(() => {
  if (userStore.state.isLoggedIn) {
    initChat()
  }
})

onUnmounted(() => {
  chatStore.disconnect()
})

defineExpose({
  openSidebar,
  closeSidebar,
  closeChatWindow,
  openChatWindow
})
</script>

<style scoped>
.chat-panel {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  pointer-events: none;
  z-index: 998;
}

.chat-panel > * {
  pointer-events: auto;
}
</style>
