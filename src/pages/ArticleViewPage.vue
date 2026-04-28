<template>
  <div class="view-page">
    <AppHeader />
    
    <div class="back-section">
      <button class="btn btn-back" @click="goBack">
        ← 返回列表
      </button>
    </div>
    
    <div class="view-container" v-if="post">
      <article class="article-content">
        <header class="article-header">
          <h1 class="article-title">{{ post.title }}</h1>
          
          <div class="article-meta">
            <div class="author-info">
              <div class="author-avatar">
                {{ post.user?.userAccount?.charAt(0).toUpperCase() || 'U' }}
              </div>
              <div class="author-details">
                <span class="author-name">{{ post.user?.userAccount || '匿名用户' }}</span>
                <span class="article-date">{{ formatDate(post.createTime) }}</span>
              </div>
            </div>
          </div>

          <div class="article-tags" v-if="post.tags && post.tags.length > 0">
            <span v-for="(tag, index) in post.tags" :key="index" class="tag">
              {{ tag }}
            </span>
          </div>
        </header>

        <div class="article-body">
          <div class="content-text" v-html="formatContent(post.content)"></div>
        </div>

        <footer class="article-footer">
          <div class="interaction-buttons">
            <button 
              class="interaction-btn"
              :class="{ 'active': isThumbed }"
              @click="handleThumb"
              :disabled="thumbLoading || statusLoading"
            >
              <span class="btn-icon">{{ isThumbed ? '❤️' : '🤍' }}</span>
              <span class="btn-text">
                <span v-if="statusLoading" class="loading-dots">...</span>
                <span v-else>{{ post.thumbNum || 0 }} 点赞</span>
              </span>
            </button>
            
            <button 
              class="interaction-btn"
              :class="{ 'active': isFavoured }"
              @click="handleFavour"
              :disabled="favourLoading || statusLoading"
            >
              <span class="btn-icon">{{ isFavoured ? '⭐' : '☆' }}</span>
              <span class="btn-text">
                <span v-if="statusLoading" class="loading-dots">...</span>
                <span v-else>{{ post.favourNum || 0 }} 收藏</span>
              </span>
            </button>

            <button 
              v-if="canStartChat"
              class="interaction-btn chat-btn"
              @click="startPrivateChat"
              :disabled="chatLoading"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
              </svg>
              <span class="btn-text">{{ chatLoading ? '跳转中...' : '私聊作者' }}</span>
            </button>
          </div>
        </footer>
      </article>

      <section class="comments-section">
        <h2 class="comments-title">评论 ({{ comments.length }})</h2>
        
        <div class="comment-input-wrapper" v-if="userStore.state.isLoggedIn">
          <textarea 
            v-model="newComment" 
            class="comment-input"
            placeholder="发表你的评论..."
            rows="3"
          ></textarea>
          <button 
            class="btn btn-primary comment-submit" 
            @click="submitComment"
            :disabled="commentLoading || !newComment.trim()"
          >
            {{ commentLoading ? '提交中...' : '发表评论' }}
          </button>
        </div>
        <div v-else class="comment-login-tip">
          <router-link to="/login" class="login-link">登录</router-link>后可发表评论
        </div>
        
        <div class="comments-list">
          <div 
            v-for="comment in comments" 
            :key="comment.id" 
            class="comment-item"
          >
            <div class="comment-main">
              <div class="comment-left">
                <div class="comment-avatar">
                  {{ comment.userAccount?.charAt(0).toUpperCase() || 'U' }}
                </div>
                <div class="comment-content">
                  <span class="comment-author">{{ comment.userAccount }}</span>
                  <p class="comment-text">{{ comment.content }}</p>
                </div>
              </div>
              <div class="comment-right">
                <span class="comment-time">{{ formatCommentTime(comment.createTime) }}</span>
              </div>
            </div>
          </div>
          
          <div v-if="comments.length === 0 && !commentsLoading" class="no-comments">
            暂无评论，快来发表第一篇评论吧！
          </div>
        </div>
      </section>
    </div>

    <div v-else-if="loading" class="loading-container">
      <div class="loading-spinner-large"></div>
      <p>加载中...</p>
    </div>

    <div v-else class="error-container">
      <p class="error-text">文章不存在或已被删除</p>
      <button class="btn btn-primary" @click="goBack">返回</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { postApi } from '../api/post'
import { useUserStore } from '../store/userStore'
import { useChatStore } from '../store/chatStore'
import AppHeader from '../components/AppHeader.vue'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()
const chatStore = useChatStore()

const post = ref<any>(null)
const loading = ref(false)
const statusLoading = ref(false)
const thumbLoading = ref(false)
const favourLoading = ref(false)
const chatLoading = ref(false)
const isThumbed = ref(false)
const isFavoured = ref(false)

const canStartChat = computed(() => {
  return userStore.state.isLoggedIn && 
         post.value?.user?.id && 
         post.value.user.id !== userStore.state.userInfo?.id
})

const startPrivateChat = async () => {
  if (!userStore.state.isLoggedIn) {
    alert('请先登录')
    router.push('/login')
    return
  }

  if (!post.value?.user?.id) {
    alert('无法发起聊天')
    return
  }

  chatLoading.value = true
  try {
    console.log('[Chat] 准备跳转到聊天页面, userId:', post.value.user.id)
    
    router.push({
      path: '/chat',
      query: {
        userId: String(post.value.user.id),
        userAccount: post.value.user.userAccount || ''
      }
    })
  } catch (error: any) {
    console.error('[Chat] 发起聊天失败:', error)
    alert(error.message || '发起聊天失败')
  } finally {
    chatLoading.value = false
  }
}

const comments = ref<any[]>([])
const commentsLoading = ref(false)
const commentLoading = ref(false)
const newComment = ref('')

const postId = String(route.params.id)

const loadPost = async () => {
  if (!postId || postId === '0') {
    console.error('无效的帖子ID')
    return
  }
  loading.value = true
  try {
    const res: any = await postApi.getPostById(postId)
    if (res.code === 0 && res.data) {
      post.value = res.data
      if (userStore.state.isLoggedIn) {
        await loadInteractionStatus()
      }
    }
  } catch (err) {
    console.error('加载文章失败', err)
  } finally {
    loading.value = false
  }
}

const loadInteractionStatus = async () => {
  if (!postId || !userStore.state.isLoggedIn) {
    return
  }
  statusLoading.value = true
  try {
    const [thumbRes, favourRes] = await Promise.all([
      postApi.judgeThumb(postId),
      postApi.judgeFavour(postId)
    ])
    if (thumbRes.code === 0) {
      isThumbed.value = thumbRes.data === true
    }
    if (favourRes.code === 0) {
      isFavoured.value = favourRes.data === true
    }
  } catch (err) {
    console.error('加载互动状态失败', err)
  } finally {
    statusLoading.value = false
  }
}

watch(() => userStore.state.isLoggedIn, (newVal) => {
  if (newVal && post.value) {
    loadInteractionStatus()
  } else if (!newVal) {
    isThumbed.value = false
    isFavoured.value = false
  }
})

const handleThumb = async () => {
  if (!userStore.state.isLoggedIn) {
    alert('请先登录')
    router.push('/login')
    return
  }

  thumbLoading.value = true
  try {
    const res: any = await postApi.thumbPost(postId)
    if (res.code === 0) {
      isThumbed.value = !isThumbed.value
      if (isThumbed.value) {
        post.value.thumbNum = (post.value.thumbNum || 0) + 1
      } else {
        post.value.thumbNum = Math.max(0, (post.value.thumbNum || 0) - 1)
      }
    }
  } catch (err: any) {
    alert(err.message || '操作失败')
  } finally {
    thumbLoading.value = false
  }
}

const handleFavour = async () => {
  if (!userStore.state.isLoggedIn) {
    alert('请先登录')
    router.push('/login')
    return
  }

  favourLoading.value = true
  try {
    const res: any = await postApi.favourPost(postId)
    if (res.code === 0) {
      isFavoured.value = !isFavoured.value
      if (isFavoured.value) {
        post.value.favourNum = (post.value.favourNum || 0) + 1
      } else {
        post.value.favourNum = Math.max(0, (post.value.favourNum || 0) - 1)
      }
    }
  } catch (err: any) {
    alert(err.message || '操作失败')
  } finally {
    favourLoading.value = false
  }
}

const formatDate = (dateStr: string) => {
  if (!dateStr) return ''
  const date = new Date(dateStr)
  return date.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
}

const formatContent = (content: string) => {
  if (!content) return ''
  return content.replace(/\n/g, '<br>')
}

const goBack = () => {
  router.push('/search')
}

onMounted(() => {
  loadPost()
  loadComments()
})

const loadComments = async () => {
  if (!postId) return
  commentsLoading.value = true
  try {
    const res: any = await postApi.getComments(postId)
    if (res.code === 0 && res.data) {
      comments.value = res.data.records || res.data || []
    }
  } catch (err) {
    console.error('加载评论失败', err)
  } finally {
    commentsLoading.value = false
  }
}

const submitComment = async () => {
  if (!newComment.value.trim() || !userStore.state.isLoggedIn) {
    alert('请先登录')
    router.push('/login')
    return
  }
  commentLoading.value = true
  try {
    const res: any = await postApi.addComment({
      postId: postId,
      content: newComment.value.trim(),
      parentId: 0
    })
    if (res.code === 0) {
      newComment.value = ''
      await loadComments()
    }
  } catch (err: any) {
    alert(err.message || '评论发表失败')
  } finally {
    commentLoading.value = false
  }
}

const formatCommentTime = (timeStr: string) => {
  if (!timeStr) return ''
  const date = new Date(timeStr)
  const now = new Date()
  const diff = now.getTime() - date.getTime()
  const minutes = Math.floor(diff / 60000)
  const hours = Math.floor(diff / 3600000)
  const days = Math.floor(diff / 86400000)
  const months = Math.floor(days / 30)
  const years = Math.floor(days / 365)
  
  if (minutes < 1) {
    return date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  }
  if (minutes < 60) return `${minutes}分钟前`
  if (hours < 24) return `${hours}小时前`
  if (days < 30) return `${days}天前`
  if (months < 12) return `${months}个月前`
  return `${years}年前`
}
</script>

<style scoped>
.view-page {
  min-height: 100vh;
  background: linear-gradient(135deg, #e0c3fc 0%, #8ec5fc 100%);
  padding-top: 70px;
}

.view-container {
  max-width: 900px;
  margin: 0 auto;
  padding: 0 20px 40px;
}

.back-section {
  max-width: 900px;
  margin: 0 auto;
  padding: 20px 20px 0;
}

.article-content {
  background: white;
  border-radius: 16px;
  padding: 50px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.1);
  margin-bottom: 30px;
}

.article-header {
  margin-bottom: 40px;
  padding-bottom: 30px;
  border-bottom: 2px solid #e2e8f0;
}

.article-title {
  font-size: 2.5rem;
  font-weight: 700;
  color: #1e293b;
  line-height: 1.3;
  margin-bottom: 24px;
}

.article-meta {
  margin-bottom: 20px;
}

.author-info {
  display: flex;
  align-items: center;
  gap: 12px;
}

.author-avatar {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.25rem;
  font-weight: 600;
}

.author-details {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.author-name {
  font-weight: 600;
  color: #1e293b;
}

.article-date {
  font-size: 0.9rem;
  color: #64748b;
}

.article-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 16px;
}

.tag {
  padding: 6px 14px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  border-radius: 20px;
  font-size: 0.9rem;
  font-weight: 500;
}

.article-body {
  margin-bottom: 40px;
}

.content-text {
  font-size: 1.1rem;
  line-height: 2;
  color: #334155;
}

.article-footer {
  padding-top: 30px;
  border-top: 2px solid #e2e8f0;
}

.interaction-buttons {
  display: flex;
  gap: 20px;
}

.interaction-btn {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 14px 28px;
  background: #f8fafc;
  border: 2px solid #e2e8f0;
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.3s;
  font-size: 1rem;
}

.interaction-btn:hover:not(:disabled) {
  border-color: #667eea;
  transform: translateY(-2px);
}

.interaction-btn.active {
  background: #fef2f2;
  border-color: #ef4444;
}

.interaction-btn.chat-btn {
  color: #667eea;
  border-color: #667eea;
}

.interaction-btn.chat-btn:hover:not(:disabled) {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  border-color: transparent;
}

.interaction-btn.active .btn-icon {
  transform: scale(1.1);
}

.loading-dots {
  animation: loadingDots 1s infinite;
}

@keyframes loadingDots {
  0%, 20% { content: '.'; }
  40% { content: '..'; }
  60%, 100% { content: '...'; }
}

.interaction-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.btn-icon {
  font-size: 1.5rem;
}

.btn-text {
  font-weight: 600;
  color: #1e293b;
}

.btn {
  padding: 12px 28px;
  border-radius: 10px;
  font-weight: 600;
  font-size: 1rem;
  cursor: pointer;
  transition: all 0.3s;
  border: none;
}

.btn-primary {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
}

.btn-primary:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(102, 126, 234, 0.4);
}

.btn-back {
  background: white;
  color: #667eea;
  border: 2px solid #667eea;
}

.btn-back:hover {
  background: #667eea;
  color: white;
}

.btn-sm {
  padding: 8px 16px;
  font-size: 0.9rem;
}

.btn-cancel {
  background: #f1f5f9;
  color: #64748b;
}

.btn-cancel:hover {
  background: #e2e8f0;
}

.comments-section {
  background: white;
  border-radius: 16px;
  padding: 30px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.1);
  margin-top: 20px;
}

.comments-title {
  font-size: 1.5rem;
  color: #1e293b;
  margin-bottom: 24px;
  padding-bottom: 16px;
  border-bottom: 2px solid #e2e8f0;
}

.comment-input-wrapper {
  margin-bottom: 30px;
}

.comment-input {
  width: 100%;
  padding: 14px 16px;
  border: 2px solid #e2e8f0;
  border-radius: 12px;
  font-size: 1rem;
  resize: vertical;
  transition: border-color 0.3s;
  font-family: inherit;
}

.comment-input:focus {
  outline: none;
  border-color: #667eea;
}

.comment-submit {
  margin-top: 12px;
}

.comment-login-tip {
  padding: 16px;
  background: #f8fafc;
  border-radius: 12px;
  text-align: center;
  color: #64748b;
  margin-bottom: 24px;
}

.login-link {
  color: #667eea;
  font-weight: 600;
  text-decoration: none;
}

.login-link:hover {
  text-decoration: underline;
}

.comments-list {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.comment-item {
  padding: 16px;
  background: #f8fafc;
  border-radius: 12px;
  transition: background 0.3s;
}

.comment-item:hover {
  background: #f1f5f9;
}

.comment-main {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 14px;
}

.comment-left {
  display: flex;
  gap: 12px;
  flex: 1;
  min-width: 0;
}

.comment-avatar {
  width: 42px;
  height: 42px;
  border-radius: 50%;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 600;
  flex-shrink: 0;
}

.comment-content {
  flex: 1;
  min-width: 0;
}

.comment-author {
  font-weight: 600;
  color: #1e293b;
  display: block;
  margin-bottom: 4px;
}

.comment-text {
  color: #334155;
  line-height: 1.6;
  word-wrap: break-word;
}

.comment-right {
  flex-shrink: 0;
  display: flex;
  align-items: flex-start;
}

.comment-time {
  color: #94a3b8;
  font-size: 0.85rem;
  white-space: nowrap;
}

.comment-header {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  margin-bottom: 8px;
}

.no-comments {
  text-align: center;
  padding: 40px;
  color: #94a3b8;
  font-size: 1rem;
}

.loading-container,
.error-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 60vh;
  text-align: center;
}

.loading-spinner-large {
  width: 50px;
  height: 50px;
  border: 5px solid #e2e8f0;
  border-radius: 50%;
  border-top-color: #667eea;
  animation: spin 1s linear infinite;
  margin-bottom: 20px;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.error-text {
  font-size: 1.25rem;
  color: #64748b;
  margin-bottom: 20px;
}

@media (max-width: 640px) {
  .article-title {
    font-size: 1.75rem;
  }

  .article-content {
    padding: 24px;
  }

  .interaction-buttons {
    flex-direction: column;
  }

  .comment-main {
    flex-direction: column;
    gap: 8px;
  }

  .comment-left {
    flex-direction: column;
    gap: 8px;
  }

  .comment-right {
    align-self: flex-start;
    margin-left: 54px;
  }

  .comment-avatar {
    width: 36px;
    height: 36px;
  }
}
</style>
