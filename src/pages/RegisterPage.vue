<template>
  <div class="register-page">
    <div class="register-container">
      <div class="register-card">
        <div class="register-header">
          <router-link to="/" class="logo-link">
            <img src="../assets/hero.png" alt="Brillian World" class="logo-img" />
          </router-link>
          <h1 class="register-title">创建账户</h1>
          <p class="register-subtitle">加入 Brillian World，开启数字化之旅</p>
        </div>

        <form @submit.prevent="handleRegister" class="register-form">
          <div class="form-group">
            <label for="userAccount">用户名</label>
            <input
              id="userAccount"
              v-model="registerForm.userAccount"
              type="text"
              placeholder="请输入用户名（至少4个字符）"
              required
              @blur="validateUserAccount"
            />
            <span v-if="errors.userAccount" class="error-message">{{ errors.userAccount }}</span>
          </div>

          <div class="form-group">
            <label for="email">邮箱地址</label>
            <input
              id="email"
              v-model="registerForm.email"
              type="email"
              placeholder="请输入邮箱地址"
              required
              @blur="validateEmail"
            />
            <span v-if="errors.email" class="error-message">{{ errors.email }}</span>
          </div>

          <div class="form-group">
            <label for="userPassword">密码</label>
            <div class="password-input-wrapper">
              <input
                id="userPassword"
                v-model="registerForm.userPassword"
                :type="showPassword ? 'text' : 'password'"
                placeholder="请输入密码（至少8个字符）"
                required
                @input="checkPasswordStrength"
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
            <div class="password-strength" v-if="registerForm.userPassword">
              <div class="strength-bar">
                <div
                  class="strength-fill"
                  :style="{ width: passwordStrength.width }"
                  :class="passwordStrength.class"
                ></div>
              </div>
              <span class="strength-text" :class="passwordStrength.class">
                {{ passwordStrength.text }}
              </span>
            </div>
            <span v-if="errors.userPassword" class="error-message">{{ errors.userPassword }}</span>
          </div>

          <div class="form-group">
            <label for="confirmPassword">确认密码</label>
            <div class="password-input-wrapper">
              <input
                id="confirmPassword"
                v-model="registerForm.confirmPassword"
                :type="showConfirmPassword ? 'text' : 'password'"
                placeholder="请再次输入密码"
                required
                @blur="validateConfirmPassword"
              />
              <button
                type="button"
                class="toggle-password"
                @click="toggleConfirmPasswordVisibility"
              >
                {{ showConfirmPassword ? '🙈' : '👁️' }}
              </button>
            </div>
            <span v-if="errors.confirmPassword" class="error-message">{{ errors.confirmPassword }}</span>
          </div>

          <div class="form-group">
            <label class="checkbox-label">
              <input type="checkbox" v-model="registerForm.agreeTerms" required />
              <span>
                我已阅读并同意
                <a href="#" class="link">服务条款</a>
                和
                <a href="#" class="link">隐私政策</a>
              </span>
            </label>
            <span v-if="errors.agreeTerms" class="error-message">{{ errors.agreeTerms }}</span>
          </div>

          <div v-if="errorMessage" class="alert alert-error">
            {{ errorMessage }}
          </div>

          <div v-if="successMessage" class="alert alert-success">
            {{ successMessage }}
          </div>

          <button type="submit" class="btn btn-primary btn-lg" :disabled="isLoading">
            <span v-if="isLoading" class="loading-spinner"></span>
            <span v-else>注册</span>
          </button>
        </form>

        <div class="register-footer">
          <p>
            已有账户？
            <router-link to="/login" class="link">立即登录</router-link>
          </p>
        </div>
      </div>

      <div class="register-visual">
        <div class="visual-content">
          <h2>开启您的数字化之旅</h2>
          <p>加入我们，享受以下特权</p>
          <div class="visual-benefits">
            <div class="benefit-item">
              <span class="benefit-icon">✨</span>
              <div>
                <h4>专属客服</h4>
                <p>7x24小时技术支持</p>
              </div>
            </div>
            <div class="benefit-item">
              <span class="benefit-icon">📈</span>
              <div>
                <h4>数据分析</h4>
                <p>强大的数据洞察能力</p>
              </div>
            </div>
            <div class="benefit-item">
              <span class="benefit-icon">🔒</span>
              <div>
                <h4>安全保障</h4>
                <p>企业级数据保护</p>
              </div>
            </div>
            <div class="benefit-item">
              <span class="benefit-icon">🌐</span>
              <div>
                <h4>云端同步</h4>
                <p>随时随地访问数据</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { userApi } from '../api/user'

const router = useRouter()

const registerForm = reactive({
  userAccount: '',
  email: '',
  userPassword: '',
  confirmPassword: '',
  agreeTerms: false
})

const errors = reactive({
  userAccount: '',
  email: '',
  userPassword: '',
  confirmPassword: '',
  agreeTerms: ''
})

const errorMessage = ref('')
const successMessage = ref('')
const isLoading = ref(false)
const showPassword = ref(false)
const showConfirmPassword = ref(false)

const passwordStrength = ref({
  width: '0%',
  text: '',
  class: ''
})

const validateUserAccount = () => {
  if (!registerForm.userAccount) {
    errors.userAccount = '请输入用户名'
    return false
  }
  if (registerForm.userAccount.length < 4) {
    errors.userAccount = '用户名至少需要4个字符'
    return false
  }
  errors.userAccount = ''
  return true
}

const validateEmail = () => {
  if (!registerForm.email) {
    errors.email = '请输入邮箱地址'
    return false
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!emailRegex.test(registerForm.email)) {
    errors.email = '请输入有效的邮箱地址'
    return false
  }
  errors.email = ''
  return true
}

const validatePassword = () => {
  if (!registerForm.userPassword) {
    errors.userPassword = '请输入密码'
    return false
  }
  if (registerForm.userPassword.length < 8) {
    errors.userPassword = '密码至少需要8个字符'
    return false
  }
  errors.userPassword = ''
  return true
}

const validateConfirmPassword = () => {
  if (!registerForm.confirmPassword) {
    errors.confirmPassword = '请再次输入密码'
    return false
  }
  if (registerForm.confirmPassword !== registerForm.userPassword) {
    errors.confirmPassword = '两次输入的密码不一致'
    return false
  }
  errors.confirmPassword = ''
  return true
}

const checkPasswordStrength = () => {
  const password = registerForm.userPassword
  let strength = 0
  let text = ''
  let className = ''

  if (password.length >= 8) strength++
  if (/[a-z]/.test(password)) strength++
  if (/[A-Z]/.test(password)) strength++
  if (/[0-9]/.test(password)) strength++
  if (/[^a-zA-Z0-9]/.test(password)) strength++

  switch (strength) {
    case 0:
    case 1:
      passwordStrength.value = { width: '20%', text: '非常弱', class: 'very-weak' }
      break
    case 2:
      passwordStrength.value = { width: '40%', text: '弱', class: 'weak' }
      break
    case 3:
      passwordStrength.value = { width: '60%', text: '中等', class: 'medium' }
      break
    case 4:
      passwordStrength.value = { width: '80%', text: '强', class: 'strong' }
      break
    case 5:
      passwordStrength.value = { width: '100%', text: '非常强', class: 'very-strong' }
      break
  }
}

const togglePasswordVisibility = () => {
  showPassword.value = !showPassword.value
}

const toggleConfirmPasswordVisibility = () => {
  showConfirmPassword.value = !showConfirmPassword.value
}

const handleRegister = async () => {
  errorMessage.value = ''
  successMessage.value = ''

  const isUserAccountValid = validateUserAccount()
  const isEmailValid = validateEmail()
  const isPasswordValid = validatePassword()
  const isConfirmPasswordValid = validateConfirmPassword()

  if (!registerForm.agreeTerms) {
    errors.agreeTerms = '请阅读并同意服务条款和隐私政策'
    return
  }
  errors.agreeTerms = ''

  if (!isUserAccountValid || !isEmailValid || !isPasswordValid || !isConfirmPasswordValid) {
    return
  }

  isLoading.value = true

  try {
    const response = await userApi.register({
      userAccount: registerForm.userAccount,
      userPassword: registerForm.userPassword,
      userEmail: registerForm.email,
      checkPassword: registerForm.confirmPassword
    })

    if (response.code === 0) {
      successMessage.value = '注册成功！正在跳转登录页面...'
      
      setTimeout(() => {
        router.push('/login')
      }, 2000)
    } else {
      errorMessage.value = response.message || '注册失败，请稍后重试'
    }
  } catch (error: any) {
    errorMessage.value = error.message || '注册失败，请检查输入信息'
  } finally {
    isLoading.value = false
  }
}
</script>

<style scoped>
.register-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 2rem;
}

.register-container {
  display: grid;
  grid-template-columns: 1fr 1fr;
  max-width: 1000px;
  width: 100%;
  background: white;
  border-radius: 20px;
  overflow: hidden;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
}

.register-card {
  padding: 3rem;
  max-height: 90vh;
  overflow-y: auto;
}

.register-header {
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

.register-title {
  font-size: 2rem;
  font-weight: 700;
  color: #1e293b;
  margin-bottom: 0.5rem;
}

.register-subtitle {
  color: #64748b;
}

.register-form {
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

.form-group input[type="text"],
.form-group input[type="email"],
.form-group input[type="password"] {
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

.password-strength {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-top: 0.5rem;
}

.strength-bar {
  flex: 1;
  height: 4px;
  background: #e2e8f0;
  border-radius: 2px;
  overflow: hidden;
}

.strength-fill {
  height: 100%;
  transition: all 0.3s;
}

.strength-fill.very-weak {
  background: #ef4444;
}
.strength-fill.weak {
  background: #f97316;
}
.strength-fill.medium {
  background: #eab308;
}
.strength-fill.strong {
  background: #22c55e;
}
.strength-fill.very-strong {
  background: #10b981;
}

.strength-text {
  font-size: 0.75rem;
  font-weight: 600;
  min-width: 50px;
}

.strength-text.very-weak {
  color: #ef4444;
}
.strength-text.weak {
  color: #f97316;
}
.strength-text.medium {
  color: #eab308;
}
.strength-text.strong {
  color: #22c55e;
}
.strength-text.very-strong {
  color: #10b981;
}

.error-message {
  color: #ef4444;
  font-size: 0.875rem;
  margin-top: 0.25rem;
}

.checkbox-label {
  display: flex;
  align-items: flex-start;
  gap: 0.5rem;
  cursor: pointer;
  color: #64748b;
  font-size: 0.875rem;
}

.checkbox-label input {
  width: 18px;
  height: 18px;
  cursor: pointer;
  margin-top: 2px;
}

.link {
  color: #3b82f6;
  text-decoration: none;
  font-weight: 500;
}

.link:hover {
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

.alert-success {
  background: #f0fdf4;
  color: #166534;
  border: 1px solid #bbf7d0;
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

.register-footer {
  text-align: center;
  margin-top: 2rem;
  color: #64748b;
}

.register-visual {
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

.visual-benefits {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
  text-align: left;
}

.benefit-item {
  display: flex;
  gap: 1rem;
  background: rgba(255, 255, 255, 0.15);
  padding: 1.25rem;
  border-radius: 8px;
  backdrop-filter: blur(10px);
}

.benefit-icon {
  font-size: 2rem;
  flex-shrink: 0;
}

.benefit-item h4 {
  font-weight: 600;
  margin-bottom: 0.25rem;
}

.benefit-item p {
  font-size: 0.875rem;
  opacity: 0.9;
  margin: 0;
}

@media (max-width: 768px) {
  .register-container {
    grid-template-columns: 1fr;
  }

  .register-visual {
    display: none;
  }

  .register-card {
    padding: 2rem;
  }

  .register-title {
    font-size: 1.75rem;
  }
}
</style>
