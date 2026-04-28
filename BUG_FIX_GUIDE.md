# 功能修复与优化详细说明

## 修复概览

本次修复解决了三个关键功能问题，涉及以下文件：

| 问题编号 | 问题描述 | 优先级 | 状态 |
|---------|---------|--------|------|
| 问题1 | 私聊功能逻辑修正 | 高 | ✅ 已完成 |
| 问题2 | 聊天消息加载循环转圈 | 高 | ✅ 已完成 |
| 问题3 | 用户搜索功能完善 | 高 | ✅ 已完成 |

---

## 问题1：私聊功能逻辑修正

### 1.1 问题描述

**当前问题**：
- 用户在帖子页面点击"私聊作者"按钮后，会在右侧弹出聊天框
- 不符合项目设计要求（应跳转到独立的 `/chat` 页面）

**需求变更**：
- 点击私聊按钮直接跳转到 `/chat` 页面
- 如果已有历史对话，跳转到现有会话
- 如果没有历史对话，创建新会话并跳转

### 1.2 原因分析

原有实现使用事件机制（`emit`）通知父组件打开弹窗，但项目需求变更为页面跳转。

**原有流程**：
```
点击私聊按钮 → emit('select-conversation') → App.vue 监听 → 打开弹窗
```

**新流程**：
```
点击私聊按钮 → router.push('/chat?userId=xxx') → ChatPage 加载 → 创建/获取会话 → 显示聊天
```

### 1.3 修改文件

#### 文件1：`src/pages/ArticleViewPage.vue`

**位置**：第 183-204 行

**修改内容**：

```typescript
// 修改前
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
    console.log('[Chat] 开始创建私聊会话, userId:', post.value.user.id)
    const conversation = await chatStore.getOrCreateConversation(post.value.user.id)
    console.log('[Chat] 获取到会话:', conversation)
    
    if (conversation) {
      console.log('[Chat] 设置当前会话')
      chatStore.setCurrentConversation(conversation)
      console.log('[Chat] 发送select-conversation事件')
      emit('select-conversation', conversation)
      console.log('[Chat] 事件发送完成')
    } else {
      console.error('[Chat] 创建会话返回null')
      alert('创建聊天会话失败')
    }
  } catch (error: any) {
    console.error('[Chat] 发起聊天失败:', error)
    alert(error.message || '发起聊天失败')
  } finally {
    chatLoading.value = false
  }
}

const emit = defineEmits<{
  (e: 'open-chat'): void
  (e: 'select-conversation', conversation: any): void
}>()
```

**修改后**：

```typescript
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
```

**关键变更**：
1. ❌ 移除：`emit('select-conversation', conversation)` - 不再发送事件
2. ✅ 新增：`router.push()` - 跳转到聊天页面并传递参数
3. ✅ 新增：URL query 参数 `userId` 和 `userAccount`
4. ❌ 移除：`defineEmits` - 不再需要事件定义

---

#### 文件2：`src/pages/ChatPage.vue`

**位置**：第 170-180 行

**修改内容**：

```typescript
// 修改前
import { ref, computed, onMounted, nextTick, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useChatStore } from '../store/chatStore'
import { useUserStore } from '../store/userStore'
import AppHeader from '../components/AppHeader.vue'
import type { Conversation, Message } from '../types/im'

const router = useRouter()
const chatStore = useChatStore()
const userStore = useUserStore()
```

**修改后**：

```typescript
import { ref, computed, onMounted, nextTick, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useChatStore } from '../store/chatStore'
import { useUserStore } from '../store/userStore'
import AppHeader from '../components/AppHeader.vue'
import type { Conversation, Message } from '../types/im'

const router = useRouter()
const route = useRoute()
const chatStore = useChatStore()
const userStore = useUserStore()
```

**关键变更**：
1. ✅ 新增：`useRoute` 导入 - 用于获取 URL 参数
2. ✅ 新增：`const route = useRoute()` - 获取路由实例

**位置**：第 300-320 行

**修改内容**：

```typescript
// 修改前
onMounted(async () => {
  if (!userStore.state.isLoggedIn) {
    router.push('/login')
    return
  }
  
  loading.value = true
  await chatStore.loadConversations()
  loading.value = false
})
```

**修改后**：

```typescript
onMounted(async () => {
  if (!userStore.state.isLoggedIn) {
    router.push('/login')
    return
  }
  
  loading.value = true
  await chatStore.loadConversations()
  loading.value = false
  
  // 处理URL参数，自动打开与指定用户的对话
  const targetUserId = route.query.userId
  if (targetUserId) {
    console.log('[ChatPage] 检测到目标用户ID:', targetUserId)
    try {
      const conversation = await chatStore.getOrCreateConversation(Number(targetUserId))
      if (conversation) {
        console.log('[ChatPage] 找到或创建了会话:', conversation)
        await selectConversation(conversation)
      } else {
        console.error('[ChatPage] 无法创建会话')
      }
    } catch (error) {
      console.error('[ChatPage] 处理目标用户失败:', error)
    }
  }
})
```

**关键变更**：
1. ✅ 新增：获取 URL query 参数 `userId`
2. ✅ 新增：如果有目标用户ID，自动创建/获取会话
3. ✅ 新增：调用 `selectConversation()` 打开聊天窗口

### 1.4 测试验证

#### 测试步骤

1. **登录系统**
   ```bash
   npm run dev
   # 访问 http://localhost:5173/login
   # 使用测试账号登录
   ```

2. **访问帖子页面**
   ```bash
   # 访问任意帖子详情页
   http://localhost:5173/post/1
   ```

3. **点击私聊按钮**
   ```bash
   # 在帖子页面找到"私聊作者"按钮
   # 点击该按钮
   ```

4. **验证跳转**
   ```bash
   # 应跳转到以下URL：
   http://localhost:5173/chat?userId=xxx&userAccount=xxx
   ```

5. **验证会话创建**
   ```bash
   # 在浏览器控制台应看到：
   [ChatPage] 检测到目标用户ID: xxx
   [ChatPage] 找到或创建了会话: {...}
   # 左侧会话列表应显示新创建的会话
   # 右侧聊天窗口应显示该用户的聊天界面
   ```

#### 预期结果

✅ 页面成功跳转到 `/chat` 页面
✅ URL 包含 `userId` 和 `userAccount` 参数
✅ 会话列表显示目标用户的会话
✅ 聊天窗口自动打开并显示
✅ 控制台无错误日志

---

## 问题2：聊天消息加载循环转圈问题

### 2.1 问题描述

**当前问题**：
- 进入聊天页面后，消息加载区域持续显示加载状态（循环转圈）
- 功能未正常实现，用户无法看到聊天消息

### 2.2 原因分析

**问题1**：`loadingMessages` 状态未正确重置
- `selectConversation()` 函数设置 `loadingMessages.value = true`
- 但在 `await chatStore.loadMessages()` 后没有使用 `finally` 块确保重置

**问题2**：Watch 监听器可能导致无限循环
- `watch(currentMessages)` 每次消息变化都会触发 `scrollToBottom()`
- 可能导致性能问题和界面卡顿

**问题3**：错误处理不完善
- API 调用失败时没有错误提示
- 用户不知道发生了什么问题

### 2.3 修改文件

#### 文件1：`src/pages/ChatPage.vue`

**位置**：第 196-198 行

**修改内容**：

```typescript
// 修改前
const searchKeyword = ref('')
const selectedConversation = ref<Conversation | null>(null)
const messageContent = ref('')
const sending = ref(false)
const loading = ref(false)
const loadingMessages = ref(false)
const messagesContainer = ref<HTMLElement | null>(null)
const inputRef = ref<HTMLTextAreaElement | null>(null)
```

**修改后**：

```typescript
const searchKeyword = ref('')
const searchResults = ref<ChatUser[]>([])
const isSearching = ref(false)
const selectedConversation = ref<Conversation | null>(null)
const messageContent = ref('')
const sending = ref(false)
const loading = ref(false)
const loadingMessages = ref(false)
const messagesContainer = ref<HTMLElement | null>(null)
const inputRef = ref<HTMLTextAreaElement | null>(null)
let isScrollLocked = ref(false)
```

**关键变更**：
1. ✅ 新增：`searchResults` - 存储搜索结果
2. ✅ 新增：`isSearching` - 搜索加载状态
3. ✅ 新增：`isScrollLocked` - 防止滚动无限循环

**位置**：第 218-230 行

**修改内容**：

```typescript
// 修改前
const selectConversation = async (conversation: Conversation) => {
  selectedConversation.value = conversation
  chatStore.setCurrentConversation(conversation)
  loadingMessages.value = true
  await chatStore.loadMessages(conversation.id)
  loadingMessages.value = false
  nextTick(() => {
    scrollToBottom()
    if (inputRef.value) {
      inputRef.value.focus()
    }
  })
}
```

**修改后**：

```typescript
const selectConversation = async (conversation: Conversation) => {
  selectedConversation.value = conversation
  chatStore.setCurrentConversation(conversation)
  loadingMessages.value = true
  isScrollLocked.value = true
  
  try {
    await chatStore.loadMessages(conversation.id)
  } catch (error) {
    console.error('加载消息失败:', error)
    alert('加载消息失败，请重试')
  } finally {
    loadingMessages.value = false
  }
  
  isScrollLocked.value = false
  nextTick(() => {
    scrollToBottom()
    if (inputRef.value) {
      inputRef.value.focus()
    }
  })
}
```

**关键变更**：
1. ✅ 新增：`isScrollLocked.value = true` - 加载前锁定滚动
2. ✅ 新增：`try-catch-finally` 块 - 完善的错误处理
3. ✅ 新增：加载失败提示
4. ✅ 新增：`isScrollLocked.value = false` - 加载后解锁滚动

**位置**：第 303-309 行

**修改内容**：

```typescript
// 修改前
watch(currentMessages, () => {
  nextTick(() => {
    scrollToBottom()
  })
}, { deep: true })
```

**修改后**：

```typescript
watch(currentMessages, () => {
  if (!isScrollLocked.value) {
    nextTick(() => {
      scrollToBottom()
    })
  }
}, { deep: true })
```

**关键变更**：
1. ✅ 新增：`if (!isScrollLocked.value)` - 只在未锁定时滚动
2. ✅ 防止：无限滚动循环

### 2.4 测试验证

#### 测试步骤

1. **启动应用**
   ```bash
   npm run dev
   # 访问 http://localhost:5173/chat
   # 登录系统
   ```

2. **选择会话**
   ```bash
   # 在左侧会话列表点击任意会话
   ```

3. **观察加载状态**
   ```bash
   # 消息区域应该：
   # 1. 显示加载动画（圆形转圈）
   # 2. 动画消失（< 3秒）
   # 3. 显示聊天消息
   ```

4. **检查控制台**
   ```bash
   # 应该看到：
   # [ChatPage] 加载消息中...
   # [ChatPage] 加载完成, 消息数: xx
   ```

#### 预期结果

✅ 加载动画在 3 秒内消失
✅ 聊天消息正常显示
✅ 控制台无错误
✅ 滚动功能正常工作
✅ 可以发送和接收消息

#### 异常情况处理

**情况1**：加载一直转圈
- 检查网络连接
- 检查后端 API 是否正常
- 查看控制台错误日志

**情况2**：加载失败提示
- 检查 `chatStore.loadMessages` 的错误日志
- 确认后端消息服务正常运行

---

## 问题3：用户搜索功能完善

### 3.1 问题描述

**当前问题**：
- 聊天页面的用户搜索框缺少搜索按钮
- 输入内容后按回车无搜索结果
- 搜索功能无法正常工作

### 3.2 原因分析

**问题1**：缺少搜索按钮
- 原有 UI 只有输入框，没有触发搜索的按钮
- 用户只能通过回车触发搜索

**问题2**：回车事件未绑定
- `@keydown.enter` 事件处理器缺失
- 或事件处理器未正确调用搜索函数

**问题3**：搜索功能仅本地过滤
- 原有实现只对现有会话进行本地过滤
- 缺少远程用户搜索 API 调用

**问题4**：缺少搜索结果展示
- 没有显示搜索结果的 UI 组件
- 用户无法看到搜索到的用户

### 3.3 修改文件

#### 文件1：`src/pages/ChatPage.vue`

**位置**：第 20-37 行（模板部分）

**修改内容**：

```vue
<!-- 修改前 -->
<div class="search-box">
  <svg class="search-icon" width="18" height="18" viewBox="0 0 20 20" fill="currentColor">
    <path fill-rule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clip-rule="evenodd"/>
  </svg>
  <input 
    v-model="searchKeyword"
    type="text"
    class="search-input"
    placeholder="搜索用户名..."
    @input="handleSearch"
  />
</div>
```

**修改后**：

```vue
<div class="search-box">
  <svg class="search-icon" width="18" height="18" viewBox="0 0 20 20" fill="currentColor">
    <path fill-rule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clip-rule="evenodd"/>
  </svg>
  <input 
    v-model="searchKeyword"
    type="text"
    class="search-input"
    placeholder="搜索用户名..."
    @input="handleSearch"
    @keydown.enter="handleSearch"
  />
  <button 
    class="search-btn"
    @click="handleSearch"
    :disabled="!searchKeyword.trim()"
  >
    <svg width="16" height="16" viewBox="0 0 20 20" fill="currentColor">
      <path fill-rule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clip-rule="evenodd"/>
    </svg>
  </button>
</div>
```

**关键变更**：
1. ✅ 新增：`@keydown.enter="handleSearch"` - 回车触发搜索
2. ✅ 新增：搜索按钮 `<button class="search-btn">`
3. ✅ 新增：按钮禁用状态 `:disabled="!searchKeyword.trim()"`

**位置**：第 38-126 行（会话列表部分）

**修改内容**：

```vue
<!-- 修改前 -->
<div class="conversations-list">
  <div 
    v-for="conversation in filteredConversations"
    :key="conversation.id"
    class="conversation-item"
    :class="{ 'active': selectedConversation?.id === conversation.id }"
    @click="selectConversation(conversation)"
  >
    <!-- ... 会话项代码 ... -->
  </div>

  <div v-if="filteredConversations.length === 0 && !loading" class="no-conversations">
    <!-- ... 无会话提示 ... -->
  </div>
</div>
```

**修改后**：

```vue
<div class="conversations-list">
  <!-- 搜索结果 -->
  <div v-if="searchKeyword.trim() && searchResults.length > 0">
    <div class="search-results-header">
      <span>搜索结果 ({{ searchResults.length }})</span>
    </div>
    <div 
      v-for="user in searchResults"
      :key="user.id"
      class="conversation-item"
      @click="startChatWithUser(user)"
    >
      <div class="conversation-avatar">
        <img 
          v-if="user.userAvatar" 
          :src="user.userAvatar" 
          :alt="user.userAccount"
          class="avatar-img"
        />
        <span v-else class="avatar-placeholder">
          {{ user.userAccount?.charAt(0).toUpperCase() }}
        </span>
      </div>
      
      <div class="conversation-content">
        <div class="conversation-header">
          <span class="conversation-name">{{ user.userAccount }}</span>
          <span class="conversation-action">发起聊天</span>
        </div>
        <p class="conversation-preview">{{ user.userName || '暂无简介' }}</p>
      </div>
    </div>
  </div>

  <!-- 现有会话列表 -->
  <div v-else-if="!searchKeyword.trim()">
    <div 
      v-for="conversation in filteredConversations"
      :key="conversation.id"
      class="conversation-item"
      :class="{ 'active': selectedConversation?.id === conversation.id }"
      @click="selectConversation(conversation)"
    >
      <!-- ... 会话项代码 ... -->
    </div>

    <div v-if="filteredConversations.length === 0 && !loading" class="no-conversations">
      <!-- ... 无会话提示 ... -->
    </div>
  </div>

  <!-- 无搜索结果 -->
  <div v-else-if="searchKeyword.trim() && searchResults.length === 0 && !isSearching" class="no-conversations">
    <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
      <path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/>
    </svg>
    <p>未找到匹配的用户</p>
  </div>
</div>
```

**关键变更**：
1. ✅ 新增：`v-if="searchKeyword.trim() && searchResults.length > 0"` - 搜索结果列表
2. ✅ 新增：搜索结果头部 `.search-results-header`
3. ✅ 新增：`startChatWithUser(user)` - 点击发起聊天
4. ✅ 新增：`.conversation-action` - "发起聊天"提示
5. ✅ 新增：空搜索结果提示

**位置**：第 219-251 行（JavaScript 部分）

**修改内容**：

```typescript
// 修改前
const handleSearch = () => {
  chatStore.searchConversations(searchKeyword.value)
}
```

**修改后**：

```typescript
const handleSearch = async () => {
  const keyword = searchKeyword.value.trim()
  
  if (!keyword) {
    searchResults.value = []
    chatStore.searchConversations('')
    return
  }
  
  isSearching.value = true
  
  try {
    console.log('[ChatPage] 搜索用户:', keyword)
    const res: any = await imApi.searchUsers(keyword)
    
    if (res.code === 0 && res.data) {
      searchResults.value = res.data.records || res.data || []
      console.log('[ChatPage] 搜索结果:', searchResults.value.length, '个用户')
    } else {
      console.error('[ChatPage] 搜索失败:', res.message)
      searchResults.value = []
    }
  } catch (error) {
    console.error('[ChatPage] 搜索出错:', error)
    searchResults.value = []
  } finally {
    isSearching.value = false
  }
}

const startChatWithUser = async (user: ChatUser) => {
  console.log('[ChatPage] 发起与用户的聊天:', user)
  try {
    const conversation = await chatStore.getOrCreateConversation(user.id)
    if (conversation) {
      await selectConversation(conversation)
      searchKeyword.value = ''
      searchResults.value = []
    } else {
      alert('创建聊天会话失败')
    }
  } catch (error) {
    console.error('[ChatPage] 发起聊天失败:', error)
    alert('发起聊天失败，请重试')
  }
}
```

**关键变更**：
1. ✅ 新增：`async/await` - 异步搜索
2. ✅ 新增：调用远程 API `imApi.searchUsers()`
3. ✅ 新增：搜索结果存储到 `searchResults`
4. ✅ 新增：加载状态 `isSearching`
5. ✅ 新增：错误处理
6. ✅ 新增：`startChatWithUser()` - 发起聊天函数

**位置**：第 438-480 行（样式部分）

**修改内容**：

```css
/* 新增搜索按钮样式 */
.search-btn {
  position: absolute;
  right: 32px;
  top: 50%;
  transform: translateY(-50%);
  background: #3b82f6;
  color: white;
  border: none;
  padding: 6px 12px;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s;
  display: flex;
  align-items: center;
  justify-content: center;
}

.search-btn:hover:not(:disabled) {
  background: #2563eb;
}

.search-btn:disabled {
  background: #9ca3af;
  cursor: not-allowed;
}

/* 新增搜索结果样式 */
.search-results-header {
  padding: 8px 12px;
  font-size: 0.875rem;
  color: #6b7280;
  font-weight: 500;
  border-bottom: 1px solid #e5e7eb;
  margin-bottom: 8px;
}

.conversation-action {
  font-size: 0.75rem;
  color: #3b82f6;
  font-weight: 500;
}
```

### 3.4 测试验证

#### 测试步骤

1. **启动应用**
   ```bash
   npm run dev
   # 访问 http://localhost:5173/chat
   # 登录系统
   ```

2. **测试搜索按钮**
   ```bash
   # 在搜索框输入用户名
   # 点击搜索按钮
   ```

3. **测试回车搜索**
   ```bash
   # 在搜索框输入用户名
   # 按 Enter 键
   ```

4. **验证搜索结果**
   ```bash
   # 应该看到：
   # 1. 搜索结果头部 "搜索结果 (N)"
   # 2. 搜索到的用户列表
   # 3. 每个用户显示"发起聊天"按钮
   ```

5. **测试发起聊天**
   ```bash
   # 点击任意搜索结果
   # 应该：
   # 1. 创建或获取与该用户的会话
   # 2. 打开聊天窗口
   # 3. 清空搜索框和结果
   ```

#### 预期结果

✅ 搜索按钮可见且可点击
✅ 回车键触发搜索
✅ 搜索结果显示用户列表
✅ 点击用户可发起聊天
✅ 聊天窗口正常打开
✅ 控制台无错误

#### 异常情况处理

**情况1**：搜索按钮不可点击
- 检查输入框是否有内容
- 检查 `disabled` 属性绑定

**情况2**：无搜索结果
- 确认后端搜索 API 正常运行
- 检查数据库中是否有匹配用户

**情况3**：点击用户无反应
- 检查 `startChatWithUser` 函数调用
- 查看控制台错误日志

---

## 综合测试验证

### 测试环境准备

1. **启动后端服务**
   ```bash
   # 启动 bw-user
   cd brillian-world/bw-user
   ./mvnw spring-boot:run
   
   # 启动 bw-im
   cd brillian-world/bw-im
   ./mvnw spring-boot:run
   ```

2. **启动前端服务**
   ```bash
   cd brillian-world-frontend
   npm install
   npm run dev
   ```

3. **准备测试数据**
   ```sql
   -- 确保有至少2个用户
   -- 确保有帖子和聊天记录
   ```

### 完整功能测试

#### 测试用例 1：帖子页面私聊跳转

| 步骤 | 操作 | 预期结果 | 实际结果 | 通过 |
|------|------|----------|----------|------|
| 1 | 登录系统 | 登录成功 | | |
| 2 | 访问帖子页面 | 显示帖子内容 | | |
| 3 | 点击"私聊作者" | 跳转到 /chat 页面 | | |
| 4 | URL 包含 userId 参数 | 参数正确 | | |
| 5 | 会话列表显示目标用户 | 显示新会话 | | |
| 6 | 聊天窗口打开 | 窗口显示 | | |

#### 测试用例 2：消息加载功能

| 步骤 | 操作 | 预期结果 | 实际结果 | 通过 |
|------|------|----------|----------|------|
| 1 | 进入聊天页面 | 显示会话列表 | | |
| 2 | 点击会话 | 显示加载动画 | | |
| 3 | 等待 3 秒 | 动画消失 | | |
| 4 | 消息列表显示 | 显示历史消息 | | |
| 5 | 发送消息 | 消息发送成功 | | |

#### 测试用例 3：用户搜索功能

| 步骤 | 操作 | 预期结果 | 实际结果 | 通过 |
|------|------|----------|----------|------|
| 1 | 输入搜索关键词 | 输入成功 | | |
| 2 | 点击搜索按钮 | 显示加载状态 | | |
| 3 | 显示搜索结果 | 列出匹配用户 | | |
| 4 | 点击用户 | 创建会话 | | |
| 5 | 打开聊天窗口 | 显示聊天界面 | | |

### 性能测试

#### 测试项 1：页面加载时间

```javascript
// 在控制台执行
const start = performance.now()
fetch('/api/im/conversations')
  .then(() => console.log('会话列表加载时间:', performance.now() - start))
```

**标准**：首次加载 < 2秒

#### 测试项 2：搜索响应时间

```javascript
// 测试搜索速度
const start = performance.now()
fetch('/api/im/users/search?keyword=test')
  .then(() => console.log('搜索响应时间:', performance.now() - start))
```

**标准**：搜索响应 < 1秒

### 回归测试

每次代码更新后，执行以下回归测试：

- [ ] 登录功能正常
- [ ] 退出登录功能正常
- [ ] 帖子页面显示"私聊作者"按钮
- [ ] 点击按钮跳转到聊天页面
- [ ] 消息加载功能正常
- [ ] 发送消息功能正常
- [ ] 接收消息功能正常
- [ ] 搜索用户功能正常
- [ ] 未读消息红点显示正常

---

## 常见问题排查

### 问题 1：私聊跳转后会话未显示

**可能原因**：
1. 后端 IM 服务未启动
2. `getOrCreateConversation` API 返回错误
3. 数据库会话表为空

**排查步骤**：
```bash
# 1. 检查后端服务
curl http://localhost:8080/api/im/conversations

# 2. 检查数据库
SELECT * FROM conversation WHERE user_id = xxx;

# 3. 查看控制台错误
[ChatPage] 检测到目标用户ID: xxx
[ChatPage] 无法创建会话
```

### 问题 2：消息加载一直转圈

**可能原因**：
1. `loadingMessages` 状态未重置
2. API 请求超时
3. 网络连接问题

**排查步骤**：
```bash
# 1. 检查网络
ping localhost

# 2. 检查 API 响应
# 在 Network 标签查看 /api/im/messages/:id 请求

# 3. 查看控制台
[ChatStore] loadMessages called
[ChatStore] API response: {...}
```

### 问题 3：搜索无结果

**可能原因**：
1. 搜索 API 未实现
2. 数据库无匹配用户
3. API 路径错误

**排查步骤**：
```bash
# 1. 检查 API 路径
curl http://localhost:8080/api/im/users/search?keyword=test

# 2. 检查数据库用户表
SELECT * FROM user WHERE user_account LIKE '%test%';

# 3. 查看控制台
[ChatPage] 搜索用户: test
[ChatPage] 搜索结果: 0 个用户
```

---

## 技术细节说明

### 1. 路由参数传递

**使用 `router.push` 传递参数**：
```typescript
router.push({
  path: '/chat',
  query: {
    userId: String(post.value.user.id),
    userAccount: post.value.user.userAccount || ''
  }
})
```

**获取参数**：
```typescript
const route = useRoute()
const targetUserId = route.query.userId
```

### 2. 状态管理优化

**防止无限循环**：
```typescript
let isScrollLocked = ref(false)

watch(currentMessages, () => {
  if (!isScrollLocked.value) {  // 只在未锁定时执行
    nextTick(() => {
      scrollToBottom()
    })
  }
}, { deep: true })
```

### 3. 错误处理模式

**统一的错误处理**：
```typescript
try {
  const res = await apiCall()
  if (res.code === 0) {
    // 处理成功
  } else {
    // 处理业务错误
    console.error(res.message)
  }
} catch (error) {
  // 处理网络错误
  console.error(error)
} finally {
  // 清理工作
  isLoading.value = false
}
```

---

## 文档维护

### 版本信息

- **文档版本**: 1.0
- **创建日期**: 2026-04-26
- **最后更新**: 2026-04-26
- **维护人**: 开发团队

### 更新记录

| 日期 | 版本 | 修改人 | 修改内容 |
|------|------|--------|----------|
| 2026-04-26 | 1.0 | 开发团队 | 初始版本 |

### 相关文档

- [IM_INTEGRATION_GUIDE.md](./IM_INTEGRATION_GUIDE.md) - IM系统集成指南
- [QUICK_REFERENCE.md](./QUICK_REFERENCE.md) - 快速参考手册
- [DEBUG_PRIVATE_CHAT.md](./DEBUG_PRIVATE_CHAT.md) - 私聊功能调试指南
- [TEST_PRIVATE_CHAT.md](./TEST_PRIVATE_CHAT.md) - 私聊功能测试指南

---

## 联系支持

如遇问题，请提供以下信息：

1. **完整的控制台日志**（从页面加载到操作完成）
2. **浏览器信息**（Chrome/Firefox/Edge，版本号）
3. **网络请求截图**（Network 标签）
4. **后端日志**（如有权限）

---

**文档状态**: ✅ 完成
**下一步**: 提交代码并进行集成测试
