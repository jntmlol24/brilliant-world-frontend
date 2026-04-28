<template>
  <div class="login-page">
    <div class="login-container">
      <div class="login-card">
        <div class="login-header">
          <router-link to="/" class="logo-link">
            <img src="../assets/hero.png" alt="Brillian World" class="logo-img" />
          </router-link>
          <h1 class="login-title">欢迎回来</h1>
          <p class="login-subtitle">登录到 Brillian World 账户</p>
        </div>

        <form @submit.prevent="handleLogin" class="login-form">
          <div class="form-group">
            <label for="userAccount">用户名 / 邮箱</label>
            <input
              id="userAccount"
              v-model="loginForm.userAccount"
              type="text"
              placeholder="请输入用户名或邮箱"
              required
              @blur="validateUserAccount"
            />
            <span v-if="errors.userAccount" class="error-message">{{ errors.userAccount }}</span>
          </div>

          <div class="form-group">
            <label for="userPassword">密码</label>
            <div class="password-input-wrapper">
              <input
                id="userPassword"
                v-model="loginForm.userPassword"
                :type="showPassword ? 'text' : 'password'"
                placeholder="请输入密码"
                required
                @blur="validatePassword"
              />
              <button
                type="button"
                class="toggle-password"
                @click="togglePasswordVisibility"
              >
                {{ showPassword ? '🙈' : '👁️' }}
              </button>
            </div>
            <span v-if="errors.userPassword" class="error-message">{{ errors.userPassword }}</span>
          </div>

          <div class="form-options">
            <label class="checkbox-label">
              <input type="checkbox" v-model="loginForm.rememberMe" />
              <span>记住我</span>
            </label>
            <a href="#" class="forgot-link">忘记密码？</a>
          </div>

          <div v-if="errorMessage" class="alert alert-error">
            {{ errorMessage }}
          </div>

          <button type="submit" class="btn btn-primary btn-lg" :disabled="isLoading">
            <span v-if="isLoading" class="loading-spinner"></span>
            <span v-else>登录</span>
          </button>
        </form>

        <div class="login-footer">
          <p>
            还没有账户？
            <router-link to="/register" class="link">立即注册</router-link>
          </p>
        </div>
      </div>

      <div class="login-visual">
        <div class="visual-content">
          <h2>连接智慧，共创未来</h2>
          <p>加入Brillian World，开启您的数字化转型之旅</p>
          <div class="visual-features">
            <div class="feature-item">
              <span class="feature-icon">🚀</span>
              <span>快速部署</span>
            </div>
            <div class="feature-item">
              <span class="feature-icon">💡</span>
              <span>智能创新</span>
            </div>
            <div class="feature-item">
              <span class="feature-icon">🛡️</span>
              <span>安全可靠</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { userApi } from '../api/user'
import { useUserStore } from '../store/userStore'

const router = useRouter()
const userStore = useUserStore()

const loginForm = reactive({
  userAccount: '',
  userPassword: '',
  rememberMe: false
})

const errors = reactive({
  userAccount: '',
  userPassword: ''
})

const errorMessage = ref('')
const isLoading = ref(false)
const showPassword = ref(false)

onMounted(() => {
  const savedAccount = localStorage.getItem('remember_account')
  if (savedAccount) {
    loginForm.userAccount = savedAccount
    loginForm.rememberMe = true
  }
})

const validateUserAccount = () => {
  if (!loginForm.userAccount) {
    errors.userAccount = '请输入用户名或邮箱'
    return false
  }
  if (loginForm.userAccount.length < 4) {
    errors.userAccount = '用户名至少需要4个字符'
    return false
  }
  errors.userAccount = ''
  return true
}

const validatePassword = () => {
  if (!loginForm.userPassword) {
    errors.userPassword = '请输入密码'
    return false
  }
  if (loginForm.userPassword.length < 8) {
    errors.userPassword = '密码至少需要8个字符'
    return false
  }
  errors.userPassword = ''
  return true
}

const togglePasswordVisibility = () => {
  showPassword.value = !showPassword.value
}

const handleLogin = async () => {
  errorMessage.value = ''

  const isUserAccountValid = validateUserAccount()
  const isPasswordValid = validatePassword()

  if (!isUserAccountValid || !isPasswordValid) {
    return
  }

  isLoading.value = true

  try {
    const userResponse = await userApi.login({
      userAccount: loginForm.userAccount,
      userPassword: loginForm.userPassword
    })

    if (userResponse.code === 0) {
      const tokenResponse = await userApi.loginWithToken({
        userAccount: loginForm.userAccount,
        userPassword: loginForm.userPassword
      })

      if (tokenResponse.code === 0 && tokenResponse.data) {
        localStorage.setItem('user_token', tokenResponse.data)
        userStore.setUserInfo(userResponse.data)

        if (loginForm.rememberMe) {
          localStorage.setItem('remember_account', loginForm.userAccount)
        } else {
          localStorage.removeItem('remember_account')
        }

        alert('登录成功！欢迎回来！')
        router.push('/')
      } else {
        errorMessage.value = tokenResponse.message || '获取登录凭证失败，请稍后重试'
      }
    } else {
      errorMessage.value = userResponse.message || '登录失败，请稍后重试'
    }
  } catch (error: any) {
    errorMessage.value = error.message || '登录失败，请检查您的用户名和密码'
  } finally {
    isLoading.value = false
  }
}
</script>

<style scoped>
.login-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 2rem;
}

.login-container {
  display: grid;
  grid-template-columns: 1fr 1fr;
  max-width: 1000px;
  width: 100%;
  background: white;
  border-radius: 20px;
  overflow: hidden;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
}

.login-card {
  padding: 3rem;
}

.login-header {
  text-align: center;
  margin-bottom: 2rem;
}

.logo-link {
  display: inline-block;
  margin-bottom: 1.5rem;
}

.logo-img {
  width: 60px;
  height: 60px;
}

.login-title {
  font-size: 2rem;
  font-weight: 700;
  color: #1e293b;
  margin-bottom: 0.5rem;
}

.login-subtitle {
  color: #64748b;
}

.login-form {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.form-group {
  display: flex;
  flex-direction: column;
}

.form-group label {
  font-weight: 600;
  color: #1e293b;
  margin-bottom: 0.5rem;
}

.form-group input {
  padding: 0.875rem;
  border: 2px solid #e2e8f0;
  border-radius: 8px;
  font-size: 1rem;
  transition: border-color 0.3s;
}

.form-group input:focus {
  outline: none;
  border-color: #3b82f6;
}

.password-input-wrapper {
  position: relative;
}

.password-input-wrapper input {
  width: 100%;
  padding-right: 3rem;
  box-sizing: border-box;
}

.toggle-password {
  position: absolute;
  right: 0.75rem;
  top: 50%;
  transform: translateY(-50%);
  background: none;
  border: none;
  cursor: pointer;
  font-size: 1.25rem;
  padding: 0.5rem;
}

.error-message {
  color: #ef4444;
  font-size: 0.875rem;
  margin-top: 0.25rem;
}

.form-options {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 0.875rem;
}

.checkbox-label {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  cursor: pointer;
  color: #64748b;
}

.checkbox-label input {
  width: 18px;
  height: 18px;
  cursor: pointer;
}

.forgot-link {
  color: #3b82f6;
  text-decoration: none;
  font-weight: 500;
}

.forgot-link:hover {
  text-decoration: underline;
}

.alert {
  padding: 0.875rem;
  border-radius: 8px;
  font-size: 0.875rem;
}

.alert-error {
  background: #fef2f2;
  color: #991b1b;
  border: 1px solid #fecaca;
}

.btn {
  padding: 0.875rem 1.5rem;
  border-radius: 8px;
  font-weight: 600;
  font-size: 1rem;
  cursor: pointer;
  transition: all 0.3s;
  border: none;
}

.btn-primary {
  background: #3b82f6;
  color: white;
}

.btn-primary:hover:not(:disabled) {
  background: #2563eb;
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(59, 130, 246, 0.4);
}

.btn-primary:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.btn-lg {
  width: 100%;
}

.loading-spinner {
  display: inline-block;
  width: 20px;
  height: 20px;
  border: 2px solid rgba(255, 255, 255, 0.3);
  border-radius: 50%;
  border-top-color: white;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.login-footer {
  text-align: center;
  margin-top: 2rem;
  color: #64748b;
}

.link {
  color: #3b82f6;
  text-decoration: none;
  font-weight: 600;
}

.link:hover {
  text-decoration: underline;
}

.login-visual {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 3rem;
}

.visual-content {
  text-align: center;
}

.visual-content h2 {
  font-size: 2rem;
  font-weight: 700;
  margin-bottom: 1rem;
}

.visual-content p {
  font-size: 1.125rem;
  opacity: 0.9;
  margin-bottom: 2rem;
}

.visual-features {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.feature-item {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  background: rgba(255, 255, 255, 0.15);
  padding: 1rem 1.5rem;
  border-radius: 8px;
  backdrop-filter: blur(10px);
}

.feature-icon {
  font-size: 1.5rem;
}

@media (max-width: 768px) {
  .login-container {
    grid-template-columns: 1fr;
  }

  .login-visual {
    display: none;
  }

  .login-card {
    padding: 2rem;
  }

  .login-title {
    font-size: 1.75rem;
  }
}
</style>
