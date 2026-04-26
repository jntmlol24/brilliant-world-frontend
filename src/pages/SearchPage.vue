<template>
  <div class="search-page">
    <AppHeader />
    
    <div class="search-container">
      <div class="search-header">
        <h1 class="page-title">寻觅灿华</h1>
        <p class="page-subtitle">探索精彩文章，发现独特见解</p>
      </div>

      <div class="search-box-container">
        <div class="search-box">
          <input 
            v-model="searchQuery" 
            type="text" 
            class="search-input"
            placeholder="搜索文章标题..."
            @keyup.enter="handleSearch"
          />
          <button class="search-btn" @click="handleSearch" :disabled="loading">
            <span v-if="!loading">搜索</span>
            <span v-else class="loading-spinner"></span>
          </button>
        </div>
      </div>

      <div v-if="error" class="error-message">
        {{ error }}
      </div>

      <div v-if="searchResults.length > 0" class="results-container">
        <div class="results-header">
          <span class="results-count">找到 {{ searchResults.length }} 篇文章</span>
        </div>
        
        <div class="posts-list">
          <div 
            v-for="post in searchResults" 
            :key="post.id" 
            class="post-card"
            @click="viewPost(post.id)"
          >
            <div class="post-header">
              <h3 class="post-title">{{ post.title }}</h3>
              <div class="post-stats">
                <span class="post-author" v-if="post.user?.userAccount">
                  👤 {{ post.user.userAccount }}
                </span>
                <span class="stat-item">
                  <span class="stat-icon">❤️</span>
                  <span class="stat-value">{{ post.thumbNum || 0 }}</span>
                </span>
                <span class="stat-item">
                  <span class="stat-icon">⭐</span>
                  <span class="stat-value">{{ post.favourNum || 0 }}</span>
                </span>
              </div>
            </div>
            
            <p class="post-content">
              {{ getPreviewContent(post.content) }}
            </p>
            
            <div class="post-tags" v-if="post.tags && post.tags.length > 0">
              <span 
                v-for="(tag, index) in post.tags" 
                :key="index" 
                class="tag"
              >
                {{ tag }}
              </span>
            </div>
            
            <div class="post-footer">
              <span class="post-date">{{ formatDate(post.createTime) }}</span>
            </div>
          </div>
        </div>
      </div>

      <div v-else-if="hasSearched && !loading" class="empty-results">
        <div class="empty-icon">📭</div>
        <p class="empty-text">未找到相关文章</p>
        <p class="empty-hint">尝试其他关键词</p>
      </div>

      <div v-else-if="!hasSearched" class="search-hint">
        <div class="hint-icon">🔍</div>
        <p class="hint-text">输入关键词开始搜索</p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { postApi } from '../api/post'
import AppHeader from '../components/AppHeader.vue'

const router = useRouter()
const searchQuery = ref('')
const searchResults = ref<any[]>([])
const loading = ref(false)
const error = ref('')
const hasSearched = ref(false)

const handleSearch = async () => {
  if (!searchQuery.value.trim()) {
    error.value = '请输入搜索关键词'
    return
  }

  loading.value = true
  error.value = ''
  hasSearched.value = true

  try {
    const res: any = await postApi.searchPosts({
      title: searchQuery.value.trim()
    })
    
    if (res.code === 0 && res.data) {
      searchResults.value = res.data.records || res.data || []
    } else {
      searchResults.value = []
    }
  } catch (err: any) {
    error.value = err.message || '搜索失败，请重试'
    searchResults.value = []
  } finally {
    loading.value = false
  }
}

const getPreviewContent = (content: string) => {
  if (!content) return ''
  return content.length > 50 ? content.substring(0, 50) + '...' : content
}

const formatDate = (dateStr: string) => {
  if (!dateStr) return ''
  const date = new Date(dateStr)
  return date.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  })
}

const viewPost = (postId: string | number) => {
  const id = String(postId)
  if (!id || id === '0') {
    console.error('无效的帖子ID:', postId)
    error.value = '帖子信息不完整，无法查看'
    return
  }
  router.push(`/post/${id}`)
}
</script>

<style scoped>
.search-page {
  min-height: 100vh;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding-top: 70px;
}

.search-container {
  max-width: 900px;
  margin: 0 auto;
  padding: 40px 20px;
}

.search-header {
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

.search-box-container {
  margin-bottom: 40px;
}

.search-box {
  display: flex;
  gap: 12px;
  background: white;
  padding: 8px;
  border-radius: 12px;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.1);
}

.search-input {
  flex: 1;
  padding: 14px 18px;
  font-size: 1rem;
  border: 2px solid #e2e8f0;
  border-radius: 8px;
  outline: none;
  transition: border-color 0.3s;
}

.search-input:focus {
  border-color: #667eea;
}

.search-btn {
  padding: 14px 32px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  border: none;
  border-radius: 8px;
  font-weight: 600;
  font-size: 1rem;
  cursor: pointer;
  transition: transform 0.2s;
  min-width: 100px;
}

.search-btn:hover:not(:disabled) {
  transform: translateY(-2px);
}

.search-btn:disabled {
  opacity: 0.7;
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
  background: #fee;
  color: #c33;
  padding: 12px 20px;
  border-radius: 8px;
  margin-bottom: 20px;
  text-align: center;
}

.results-container {
  background: white;
  border-radius: 12px;
  padding: 30px;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.1);
}

.results-header {
  margin-bottom: 20px;
  padding-bottom: 15px;
  border-bottom: 2px solid #e2e8f0;
}

.results-count {
  font-size: 0.95rem;
  color: #64748b;
  font-weight: 500;
}

.posts-list {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.post-card {
  padding: 24px;
  background: #f8fafc;
  border: 2px solid #e2e8f0;
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.3s;
}

.post-card:hover {
  border-color: #667eea;
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.15);
}

.post-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 12px;
}

.post-title {
  font-size: 1.25rem;
  font-weight: 600;
  color: #1e293b;
  margin: 0;
  flex: 1;
}

.post-stats {
  display: flex;
  gap: 16px;
  flex-shrink: 0;
}

.post-author {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 0.85rem;
  color: #64748b;
  margin-right: 12px;
}

.stat-item {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 0.9rem;
  color: #64748b;
}

.stat-icon {
  font-size: 1rem;
}

.post-content {
  color: #475569;
  line-height: 1.6;
  margin: 12px 0;
}

.post-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 12px;
}

.tag {
  padding: 4px 12px;
  background: #667eea;
  color: white;
  border-radius: 20px;
  font-size: 0.85rem;
}

.post-footer {
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid #e2e8f0;
}

.post-date {
  font-size: 0.85rem;
  color: #94a3b8;
}

.empty-results,
.search-hint {
  text-align: center;
  padding: 60px 20px;
  background: white;
  border-radius: 12px;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.1);
}

.empty-icon,
.hint-icon {
  font-size: 4rem;
  margin-bottom: 20px;
}

.empty-text,
.hint-text {
  font-size: 1.25rem;
  color: #64748b;
  margin-bottom: 8px;
}

.empty-hint {
  color: #94a3b8;
  font-size: 0.95rem;
}

@media (max-width: 640px) {
  .page-title {
    font-size: 2rem;
  }

  .search-box {
    flex-direction: column;
  }

  .search-btn {
    width: 100%;
  }

  .post-header {
    flex-direction: column;
    gap: 12px;
  }

  .post-title {
    font-size: 1.1rem;
  }
}
</style>
