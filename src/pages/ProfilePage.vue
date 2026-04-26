<template>
  <div class="profile-page">
    <AppHeader />
    
    <div class="profile-container">
      <div class="profile-header">
        <div class="profile-info">
          <div class="avatar-section">
            <img v-if="userInfo?.userAvatar" :src="userInfo.userAvatar" alt="Avatar" class="profile-avatar" />
            <div v-else class="profile-avatar-placeholder">
              {{ userInfo?.userAccount?.charAt(0).toUpperCase() }}
            </div>
          </div>
          <div class="profile-details">
            <h1 class="profile-name">{{ userInfo?.userAccount }}</h1>
            <p class="profile-role">
              <span class="role-badge" :class="userInfo?.userRole">
                {{ getRoleText(userInfo?.userRole) }}
              </span>
            </p>
            <p class="profile-id">用户ID: {{ userInfo?.id }}</p>
          </div>
        </div>
      </div>

      <div class="profile-content">
        <div class="profile-card">
          <h2 class="card-title">基本信息</h2>
          <div class="info-grid">
            <div class="info-item">
              <label class="info-label">用户名</label>
              <div class="info-value">{{ userInfo?.userAccount || '未设置' }}</div>
            </div>
            <div class="info-item">
              <label class="info-label">用户角色</label>
              <div class="info-value">{{ getRoleText(userInfo?.userRole) }}</div>
            </div>
            <div class="info-item">
              <label class="info-label">用户ID</label>
              <div class="info-value">{{ userInfo?.id || '未知' }}</div>
            </div>
          </div>
        </div>

        <div class="profile-card">
          <h2 class="card-title">账号设置</h2>
          <div class="action-buttons">
            <button class="action-btn" @click="handleLogout">
              <span class="action-icon">🚪</span>
              <span>退出登录</span>
            </button>
          </div>
        </div>

        <div class="profile-card">
          <h2 class="card-title">快速链接</h2>
          <div class="quick-links">
            <router-link to="/" class="quick-link">
              <span class="link-icon">🏠</span>
              <span>返回首页</span>
            </router-link>
            <a href="#contact" class="quick-link" @click.prevent="scrollToContact">
              <span class="link-icon">📞</span>
              <span>联系我们</span>
            </a>
          </div>
        </div>
      </div>
    </div>

    <footer class="footer">
      <div class="footer-content">
        <p>&copy; 2024 Brillian World. All rights reserved.</p>
      </div>
    </footer>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import AppHeader from '../components/AppHeader.vue'
import { useUserStore } from '../store/userStore'

const router = useRouter()
const userStore = useUserStore()

const userInfo = computed(() => userStore.state.userInfo)

const getRoleText = (role?: string) => {
  const roleMap: Record<string, string> = {
    admin: '管理员',
    user: '普通用户',
    ban: '已禁用'
  }
  return roleMap[role || 'user'] || '普通用户'
}

const handleLogout = () => {
  if (confirm('确定要退出登录吗？')) {
    userStore.logout()
    router.push('/')
  }
}

const scrollToContact = () => {
  router.push('/#contact')
}
</script>

<style scoped>
.profile-page {
  min-height: 100vh;
  background: #f8fafc;
  padding-top: 70px;
}

.profile-container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 2rem 20px;
}

.profile-header {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  padding: 3rem 2rem;
  border-radius: 16px;
  margin-bottom: 2rem;
  box-shadow: 0 10px 30px rgba(102, 126, 234, 0.3);
}

.profile-info {
  display: flex;
  align-items: center;
  gap: 2rem;
}

.avatar-section {
  flex-shrink: 0;
}

.profile-avatar {
  width: 120px;
  height: 120px;
  border-radius: 50%;
  border: 4px solid white;
  object-fit: cover;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
}

.profile-avatar-placeholder {
  width: 120px;
  height: 120px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.2);
  border: 4px solid white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 3rem;
  font-weight: 700;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
}

.profile-details {
  flex: 1;
}

.profile-name {
  font-size: 2.5rem;
  font-weight: 700;
  margin-bottom: 0.5rem;
}

.profile-role {
  margin-bottom: 1rem;
}

.role-badge {
  display: inline-block;
  padding: 0.375rem 1rem;
  background: rgba(255, 255, 255, 0.2);
  border-radius: 20px;
  font-size: 0.875rem;
  font-weight: 600;
}

.role-badge.admin {
  background: rgba(239, 68, 68, 0.2);
  color: #fee2e2;
}

.role-badge.user {
  background: rgba(34, 197, 94, 0.2);
  color: #dcfce7;
}

.role-badge.ban {
  background: rgba(245, 158, 11, 0.2);
  color: #fef3c7;
}

.profile-id {
  opacity: 0.9;
  font-size: 0.875rem;
}

.profile-content {
  display: grid;
  gap: 2rem;
}

.profile-card {
  background: white;
  padding: 2rem;
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
}

.card-title {
  font-size: 1.5rem;
  font-weight: 700;
  color: #1e293b;
  margin-bottom: 1.5rem;
  padding-bottom: 0.75rem;
  border-bottom: 2px solid #e2e8f0;
}

.info-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 1.5rem;
}

.info-item {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.info-label {
  font-size: 0.875rem;
  font-weight: 600;
  color: #64748b;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.info-value {
  font-size: 1.125rem;
  color: #1e293b;
  font-weight: 500;
}

.action-buttons {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.action-btn {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 1rem 1.5rem;
  background: #fef2f2;
  color: #991b1b;
  border: 2px solid #fecaca;
  border-radius: 8px;
  font-size: 1rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s;
}

.action-btn:hover {
  background: #fee2e2;
  border-color: #f87171;
  transform: translateY(-2px);
}

.action-icon {
  font-size: 1.5rem;
}

.quick-links {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 1rem;
}

.quick-link {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 1rem 1.5rem;
  background: #f8fafc;
  color: #1e293b;
  text-decoration: none;
  border-radius: 8px;
  border: 2px solid transparent;
  transition: all 0.3s;
  font-weight: 600;
}

.quick-link:hover {
  background: #e2e8f0;
  border-color: #3b82f6;
  color: #3b82f6;
  transform: translateY(-2px);
}

.link-icon {
  font-size: 1.5rem;
}

.footer {
  background: #1e293b;
  color: white;
  padding: 2rem 0;
  margin-top: 3rem;
}

.footer-content {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 20px;
  text-align: center;
  opacity: 0.9;
}

@media (max-width: 768px) {
  .profile-info {
    flex-direction: column;
    text-align: center;
  }

  .profile-name {
    font-size: 2rem;
  }

  .profile-avatar,
  .profile-avatar-placeholder {
    width: 100px;
    height: 100px;
    font-size: 2.5rem;
  }

  .info-grid {
    grid-template-columns: 1fr;
  }

  .quick-links {
    grid-template-columns: 1fr;
  }
}
</style>
