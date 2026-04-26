<template>
  <div class="compose-page">
    <AppHeader />
    
    <div class="compose-container">
      <div class="compose-header">
        <h1 class="page-title">绘川描河</h1>
        <p class="page-subtitle">创作你的精彩文章</p>
      </div>

      <div class="compose-form">
        <div class="form-group">
          <label class="form-label">文章标题</label>
          <input 
            v-model="formData.title" 
            type="text" 
            class="form-input"
            placeholder="输入文章标题..."
            maxlength="100"
          />
          <span class="char-count">{{ formData.title.length }}/100</span>
        </div>

        <div class="form-group">
          <label class="form-label">文章内容</label>
          <textarea 
            v-model="formData.content" 
            class="form-textarea"
            placeholder="在这里书写你的文章内容..."
            rows="15"
          ></textarea>
        </div>

        <div class="form-group">
          <label class="form-label">标签</label>
          <div class="tags-input-container">
            <div class="tags-list">
              <span v-for="(tag, index) in formData.tags" :key="index" class="tag">
                {{ tag }}
                <button class="tag-remove" @click="removeTag(index)">×</button>
              </span>
            </div>
            <input 
              v-model="newTag" 
              type="text" 
              class="tag-input"
              placeholder="输入标签后按回车添加..."
              @keyup.enter="addTag"
              :disabled="formData.tags.length >= 5"
            />
          </div>
          <span class="tag-hint">最多添加 5 个标签</span>
        </div>

        <div class="form-group">
          <label class="form-label">统计信息</label>
          <div class="stats-display">
            <div class="stat-item">
              <span class="stat-icon">❤️</span>
              <span class="stat-label">点赞数</span>
              <span class="stat-value">{{ thumbNum }}</span>
            </div>
            <div class="stat-item">
              <span class="stat-icon">⭐</span>
              <span class="stat-label">收藏数</span>
              <span class="stat-value">{{ favourNum }}</span>
            </div>
          </div>
        </div>

        <div class="form-actions">
          <button 
            class="btn btn-primary btn-lg" 
            @click="handleGenerate"
            :disabled="loading || !isFormValid"
          >
            <span v-if="loading" class="loading-spinner"></span>
            <span v-else>发布文章</span>
          </button>
          <button 
            class="btn btn-outline btn-lg" 
            @click="handleSaveDraft"
            :disabled="loading"
          >
            保存草稿
          </button>
        </div>

        <div v-if="error" class="error-message">
          {{ error }}
        </div>

        <div v-if="success" class="success-message">
          {{ success }}
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { postApi } from '../api/post'
import { useUserStore } from '../store/userStore'
import AppHeader from '../components/AppHeader.vue'

const router = useRouter()
const userStore = useUserStore()

const formData = ref({
  title: '',
  content: '',
  tags: [] as string[]
})

const newTag = ref('')
const thumbNum = ref(0)
const favourNum = ref(0)
const loading = ref(false)
const error = ref('')
const success = ref('')

const isFormValid = computed(() => {
  return formData.value.title.trim().length > 0 && 
         formData.value.content.trim().length > 0
})

const addTag = () => {
  const tag = newTag.value.trim()
  if (tag && !formData.value.tags.includes(tag) && formData.value.tags.length < 5) {
    formData.value.tags.push(tag)
    newTag.value = ''
  }
}

const removeTag = (index: number) => {
  formData.value.tags.splice(index, 1)
}

const handleGenerate = async () => {
  if (!userStore.state.isLoggedIn) {
    error.value = '请先登录'
    setTimeout(() => {
      router.push('/login')
    }, 1500)
    return
  }

  if (!isFormValid.value) {
    error.value = '请填写标题和内容'
    return
  }

  loading.value = true
  error.value = ''
  success.value = ''

  try {
    const res: any = await postApi.createPost({
      title: formData.value.title.trim(),
      content: formData.value.content.trim(),
      tags: formData.value.tags
    })

    if (res.code === 0) {
      success.value = '文章发布成功！'
      setTimeout(() => {
        router.push('/search')
      }, 1500)
    } else {
      error.value = res.message || '发布失败，请重试'
    }
  } catch (err: any) {
    error.value = err.message || '发布失败，请重试'
  } finally {
    loading.value = false
  }
}

const handleSaveDraft = () => {
  success.value = '草稿已保存'
  setTimeout(() => {
    success.value = ''
  }, 2000)
}
</script>

<style scoped>
.compose-page {
  min-height: 100vh;
  background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
  padding-top: 70px;
}

.compose-container {
  max-width: 800px;
  margin: 0 auto;
  padding: 40px 20px;
}

.compose-header {
  text-align: center;
  margin-bottom: 40px;
}

.page-title {
  font-size: 2.5rem;
  font-weight: 700;
  color: white;
  margin-bottom: 10px;
}

.page-subtitle {
  font-size: 1.1rem;
  color: rgba(255, 255, 255, 0.9);
}

.compose-form {
  background: white;
  border-radius: 16px;
  padding: 40px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.15);
}

.form-group {
  margin-bottom: 30px;
  position: relative;
}

.form-label {
  display: block;
  font-size: 1rem;
  font-weight: 600;
  color: #1e293b;
  margin-bottom: 12px;
}

.form-input,
.form-textarea {
  width: 100%;
  padding: 14px 16px;
  border: 2px solid #e2e8f0;
  border-radius: 10px;
  font-size: 1rem;
  font-family: inherit;
  transition: border-color 0.3s;
  outline: none;
}

.form-input:focus,
.form-textarea:focus {
  border-color: #f5576c;
}

.form-textarea {
  resize: vertical;
  min-height: 300px;
  line-height: 1.8;
}

.char-count {
  position: absolute;
  right: 0;
  top: 0;
  font-size: 0.85rem;
  color: #94a3b8;
}

.tags-input-container {
  border: 2px solid #e2e8f0;
  border-radius: 10px;
  padding: 12px;
  background: white;
  transition: border-color 0.3s;
}

.tags-input-container:focus-within {
  border-color: #f5576c;
}

.tags-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 8px;
}

.tag {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
  color: white;
  border-radius: 20px;
  font-size: 0.9rem;
  font-weight: 500;
}

.tag-remove {
  background: none;
  border: none;
  color: white;
  font-size: 1.2rem;
  cursor: pointer;
  padding: 0;
  line-height: 1;
  opacity: 0.8;
  transition: opacity 0.2s;
}

.tag-remove:hover {
  opacity: 1;
}

.tag-input {
  width: 100%;
  border: none;
  outline: none;
  font-size: 0.95rem;
  padding: 4px 0;
  background: transparent;
}

.tag-hint {
  display: block;
  margin-top: 8px;
  font-size: 0.85rem;
  color: #94a3b8;
}

.stats-display {
  display: flex;
  gap: 20px;
}

.stat-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 16px 24px;
  background: #f8fafc;
  border: 2px solid #e2e8f0;
  border-radius: 10px;
  flex: 1;
}

.stat-icon {
  font-size: 1.5rem;
}

.stat-label {
  font-size: 0.9rem;
  color: #64748b;
}

.stat-value {
  font-size: 1.5rem;
  font-weight: 700;
  color: #1e293b;
  margin-left: auto;
}

.form-actions {
  display: flex;
  gap: 16px;
  margin-top: 40px;
}

.btn {
  padding: 14px 32px;
  border-radius: 10px;
  font-weight: 600;
  font-size: 1rem;
  cursor: pointer;
  transition: all 0.3s;
  border: 2px solid transparent;
  flex: 1;
}

.btn-primary {
  background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
  color: white;
  border-color: transparent;
}

.btn-primary:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(245, 87, 108, 0.4);
}

.btn-outline {
  background: white;
  color: #f5576c;
  border-color: #f5576c;
}

.btn-outline:hover:not(:disabled) {
  background: #f5576c;
  color: white;
}

.btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.loading-spinner {
  display: inline-block;
  width: 20px;
  height: 20px;
  border: 3px solid rgba(255, 255, 255, 0.3);
  border-radius: 50%;
  border-top-color: white;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.error-message {
  margin-top: 20px;
  padding: 14px 20px;
  background: #fee;
  color: #c33;
  border-radius: 10px;
  text-align: center;
}

.success-message {
  margin-top: 20px;
  padding: 14px 20px;
  background: #efe;
  color: #3c3;
  border-radius: 10px;
  text-align: center;
}

@media (max-width: 640px) {
  .page-title {
    font-size: 2rem;
  }

  .compose-form {
    padding: 24px;
  }

  .form-actions {
    flex-direction: column;
  }

  .stats-display {
    flex-direction: column;
  }
}
</style>
