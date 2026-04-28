<template>
  <router-view 
    @toggle-chat="handleToggleChat"
    @open-chat="handleOpenChat"
    @select-conversation="handleSelectConversation"
  />
  <ChatPanel ref="chatPanelRef" />
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useUserStore } from './store/userStore'
import { useChatStore } from './store/chatStore'
import ChatPanel from './components/ChatPanel.vue'

const userStore = useUserStore()
const chatStore = useChatStore()
const chatPanelRef = ref<InstanceType<typeof ChatPanel> | null>(null)

const handleToggleChat = (isOpen: boolean) => {
  if (chatPanelRef.value) {
    if (isOpen) {
      chatPanelRef.value.openSidebar()
    } else {
      chatPanelRef.value.closeSidebar()
    }
  }
}

const handleOpenChat = () => {
  console.log('[App] handleOpenChat called')
  if (chatPanelRef.value) {
    console.log('[App] calling openSidebar')
    chatPanelRef.value.openSidebar()
  }
}

const handleSelectConversation = (conversation: any) => {
  console.log('[App] handleSelectConversation called, conversation:', conversation)
  if (chatPanelRef.value) {
    console.log('[App] calling openChatWindow')
    chatPanelRef.value.openChatWindow()
  }
}

onMounted(() => {
  if (userStore.state.isLoggedIn && userStore.state.userInfo?.id) {
    chatStore.initWebSocket(userStore.state.userInfo.id)
  }
})
</script>

<style>
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

html {
  scroll-behavior: smooth;
}

body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', 'Oxygen',
    'Ubuntu', 'Cantarell', 'Fira Sans', 'Droid Sans', 'Helvetica Neue',
    sans-serif;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

#app {
  width: 100%;
  min-height: 100vh;
}
</style>
