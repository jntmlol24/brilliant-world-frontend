<template>
  <header class="header">
    <div class="container">
      <router-link to="/" class="logo">
        <img src="../assets/hero.png" alt="Brillian World" class="logo-img" />
        <span class="logo-text">Brillian World</span>
      </router-link>
      
      <nav class="nav">
        <router-link to="/" class="nav-link" :class="{ active: isActive(0) }">首页</router-link>
        <a href="#about" class="nav-link">关于我们</a>
        <router-link to="/search" class="nav-link" :class="{ active: isActive(2) }">寻觅灿华</router-link>
        <router-link to="/compose" class="nav-link" :class="{ active: isActive(3) }">绘川描河</router-link>
      </nav>

      <div class="header-actions" v-if="!userStore.state.isLoggedIn">
        <router-link to="/login" class="btn btn-outline">登录</router-link>
        <router-link to="/register" class="btn btn-primary">注册</router-link>
      </div>

      <button 
        v-if="userStore.state.isLoggedIn"
        class="chat-btn"
        @click="toggleChat"
        aria-label="打开聊天"
      >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
        </svg>
        <span 
          v-if="chatStore.state.totalUnreadCount > 0" 
          class="unread-indicator"
          :class="{ 'large': chatStore.state.totalUnreadCount > 99 }"
        >
          {{ chatStore.state.totalUnreadCount > 99 ? '99+' : chatStore.state.totalUnreadCount }}
        </span>
      </button>

      <div class="user-menu" v-if="userStore.state.isLoggedIn" @mouseenter="showDropdown = true" @mouseleave="showDropdown = false">
        <button class="user-button">
          <img v-if="userStore.state.userInfo?.userAvatar" :src="userStore.state.userInfo.userAvatar" alt="Avatar" class="user-avatar" />
          <span v-else class="user-avatar-placeholder">{{ userStore.state.userInfo?.userAccount?.charAt(0).toUpperCase() }}</span>
          <span class="user-name">{{ userStore.state.userInfo?.userAccount }}</span>
          <span class="dropdown-arrow" :class="{ 'rotate': showDropdown }">▼</span>
        </button>
        
        <Transition name="dropdown">
          <div class="dropdown-menu" v-show="showDropdown">
            <router-link to="/profile" class="dropdown-item" @click="showDropdown = false">
              <span class="dropdown-icon">👤</span>
              <span>个人信息</span>
            </router-link>
            <button class="dropdown-item" @click="handleLogout" :disabled="isLoggingOut">
              <span class="dropdown-icon">🚪</span>
              <span>{{ isLoggingOut ? '注销中...' : '注销' }}</span>
            </button>
          </div>
        </Transition>
      </div>

      <button class="mobile-menu-btn" @click="toggleMobileMenu">
        <span></span>
        <span></span>
        <span></span>
      </button>
    </div>

    <div v-if="isMobileMenuOpen" class="mobile-menu">
      <nav class="mobile-nav">
        <router-link to="/" class="mobile-nav-link" :class="{ active: isActive(0) }" @click="closeMobileMenu">首页</router-link>
        <a href="#about" class="mobile-nav-link" @click="closeMobileMenu">关于我们</a>
        <router-link to="/search" class="mobile-nav-link" :class="{ active: isActive(2) }" @click="closeMobileMenu">寻觅灿华</router-link>
        <router-link to="/compose" class="mobile-nav-link" :class="{ active: isActive(3) }" @click="closeMobileMenu">绘川描河</router-link>
        
        <div class="mobile-nav-divider"></div>
        
        <template v-if="!userStore.state.isLoggedIn">
          <router-link to="/login" class="mobile-nav-link" @click="closeMobileMenu">登录</router-link>
          <router-link to="/register" class="mobile-nav-link" @click="closeMobileMenu">注册</router-link>
        </template>
        
        <template v-else>
          <router-link to="/chat" class="mobile-nav-link" @click="closeMobileMenu">
            <span class="mobile-icon">💬</span>
            聊天
            <span v-if="chatStore.state.totalUnreadCount > 0" class="mobile-unread-badge">
              {{ chatStore.state.totalUnreadCount > 99 ? '99+' : chatStore.state.totalUnreadCount }}
            </span>
          </router-link>
          <router-link to="/profile" class="mobile-nav-link" @click="closeMobileMenu">
            <span class="mobile-icon">👤</span>
            个人信息
          </router-link>
          <button class="mobile-nav-link mobile-logout" @click="handleLogout" :disabled="isLoggingOut">
            <span class="mobile-icon">🚪</span>
            {{ isLoggingOut ? '注销中...' : '注销' }}
          </button>
        </template>
      </nav>
    </div>
  </header>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useUserStore } from '../store/userStore'
import { useChatStore } from '../store/chatStore'
import { userApi } from '../api/user'

const router = useRouter()
const route = useRoute()
const userStore = useUserStore()
const chatStore = useChatStore()

const showDropdown = ref(false)
const isMobileMenuOpen = ref(false)
const isLoggingOut = ref(false)

const toggleChat = () => {
  router.push('/chat')
}

const activeIndex = computed(() => {
  const path = route.path
  if (path === '/') return 0
  if (path === '/search') return 2
  if (path === '/compose') return 3
  if (path.startsWith('/post')) return 2
  if (path === '/profile') return -1
  if (path === '/login' || path === '/register') return -1
  return -1
})

const isActive = (index: number) => {
  return activeIndex.value === index
}

const toggleMobileMenu = () => {
  isMobileMenuOpen.value = !isMobileMenuOpen.value
}

const closeMobileMenu = () => {
  isMobileMenuOpen.value = false
}

watch(() => route.path, () => {
  closeMobileMenu()
})

const handleLogout = async () => {
  if (isLoggingOut.value) return
  
  if (!confirm('确定要注销吗？')) {
    return
  }

  isLoggingOut.value = true
  
  try {
    await userApi.logout()
    userStore.logout()
    closeMobileMenu()
    showDropdown.value = false
    router.push('/login')
  } catch (error: any) {
    console.error('注销失败:', error)
    alert(error.message || '注销失败，请重试')
  } finally {
    isLoggingOut.value = false
  }
}
</script>

<style scoped>
.header {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  background: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(10px);
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.05);
  z-index: 1000;
}

.container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 20px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 70px;
}

.logo {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  text-decoration: none;
}

.logo-img {
  width: 40px;
  height: 40px;
}

.logo-text {
  font-size: 1.5rem;
  font-weight: 700;
  color: #1e293b;
}

.nav {
  display: flex;
  gap: 2rem;
}

.nav-link {
  color: #64748b;
  text-decoration: none;
  font-weight: 500;
  transition: color 0.3s;
  position: relative;
}

.nav-link:hover,
.nav-link.active {
  color: #3b82f6;
}

.nav-link::after {
  content: '';
  position: absolute;
  bottom: -4px;
  left: 0;
  width: 0;
  height: 2px;
  background: #3b82f6;
  transition: width 0.3s;
}

.nav-link:hover::after,
.nav-link.active::after {
  width: 100%;
}

.chat-btn {
  position: relative;
  background: none;
  border: 2px solid #e2e8f0;
  padding: 8px 12px;
  border-radius: 8px;
  cursor: pointer;
  color: #64748b;
  transition: all 0.3s;
  display: flex;
  align-items: center;
  justify-content: center;
}

.chat-btn:hover {
  border-color: #3b82f6;
  color: #3b82f6;
  box-shadow: 0 2px 8px rgba(59, 130, 246, 0.2);
}

.unread-indicator {
  position: absolute;
  top: -6px;
  right: -6px;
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
  padding: 0 5px;
  border: 2px solid white;
}

.unread-indicator.large {
  font-size: 0.625rem;
  min-width: 22px;
}

.header-actions {
  display: flex;
  gap: 1rem;
}

.btn {
  padding: 0.625rem 1.25rem;
  border-radius: 8px;
  font-weight: 600;
  text-decoration: none;
  transition: all 0.3s;
  cursor: pointer;
  border: none;
  font-size: 0.875rem;
}

.btn-primary {
  background: #3b82f6;
  color: white;
}

.btn-primary:hover {
  background: #2563eb;
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(59, 130, 246, 0.4);
}

.btn-outline {
  background: transparent;
  color: #3b82f6;
  border: 2px solid #3b82f6;
}

.btn-outline:hover {
  background: #3b82f6;
  color: white;
}

.user-menu {
  position: relative;
}

.user-button {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem 1rem;
  background: white;
  border: 2px solid #e2e8f0;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.3s;
}

.user-button:hover {
  border-color: #3b82f6;
  box-shadow: 0 2px 8px rgba(59, 130, 246, 0.2);
}

.user-avatar {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  object-fit: cover;
}

.user-avatar-placeholder {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 600;
  font-size: 0.875rem;
}

.user-name {
  font-weight: 600;
  color: #1e293b;
}

.dropdown-arrow {
  font-size: 0.75rem;
  color: #64748b;
  transition: transform 0.3s;
}

.dropdown-arrow.rotate {
  transform: rotate(180deg);
}

.dropdown-menu {
  position: absolute;
  top: calc(100% + 0.5rem);
  right: 0;
  background: white;
  border-radius: 8px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.15);
  overflow: hidden;
  min-width: 180px;
  border: 1px solid #e2e8f0;
}

.dropdown-item {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  width: 100%;
  padding: 0.875rem 1rem;
  background: none;
  border: none;
  color: #1e293b;
  font-size: 0.875rem;
  font-weight: 500;
  text-decoration: none;
  cursor: pointer;
  transition: all 0.3s;
}

.dropdown-item:hover {
  background: #f1f5f9;
  color: #3b82f6;
}

.dropdown-icon {
  font-size: 1.25rem;
}

.dropdown-enter-active,
.dropdown-leave-active {
  transition: all 0.3s ease;
}

.dropdown-enter-from,
.dropdown-leave-to {
  opacity: 0;
  transform: translateY(-10px);
}

.mobile-menu-btn {
  display: none;
  flex-direction: column;
  gap: 5px;
  background: none;
  border: none;
  cursor: pointer;
  padding: 5px;
}

.mobile-menu-btn span {
  width: 25px;
  height: 3px;
  background: #1e293b;
  border-radius: 2px;
  transition: all 0.3s;
}

.mobile-menu {
  position: fixed;
  top: 70px;
  left: 0;
  right: 0;
  background: white;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  z-index: 999;
  padding: 1rem 0;
}

.mobile-nav {
  display: flex;
  flex-direction: column;
  padding: 0 1.5rem;
}

.mobile-nav-link {
  padding: 1rem 0;
  color: #1e293b;
  text-decoration: none;
  font-weight: 500;
  border-bottom: 1px solid #e2e8f0;
  background: none;
  border-left: none;
  border-right: none;
  border-top: none;
  width: 100%;
  text-align: left;
  font-size: 1rem;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  transition: all 0.3s ease;
}

.mobile-nav-link:hover {
  color: #3b82f6;
  padding-left: 0.5rem;
}

.mobile-nav-link.active {
  color: #3b82f6;
  background: linear-gradient(90deg, rgba(59, 130, 246, 0.1) 0%, transparent 100%);
  border-left: 3px solid #3b82f6;
  padding-left: 1rem;
}

.mobile-nav-divider {
  height: 1px;
  background: #e2e8f0;
  margin: 0.5rem 0;
}

.mobile-icon {
  font-size: 1.25rem;
}

.mobile-logout {
  color: #ef4444;
}

.mobile-logout:hover {
  color: #dc2626;
}

.mobile-unread-badge {
  margin-left: auto;
  background: #ef4444;
  color: white;
  font-size: 0.75rem;
  font-weight: 600;
  padding: 0.125rem 0.375rem;
  border-radius: 9999px;
  min-width: 1.25rem;
  text-align: center;
}

@media (max-width: 768px) {
  .nav,
  .header-actions,
  .user-menu {
    display: none;
  }

  .mobile-menu-btn {
    display: flex;
  }

  .mobile-menu {
    display: block;
  }
}
</style>
