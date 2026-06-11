import { reactive, readonly } from 'vue'
import { getWebSocketManager } from '../utils/websocket'

interface UserState {
  isLoggedIn: boolean
  userInfo: {
    id?: string
    userAccount?: string
    userAvatar?: string
    userRole?: string
  } | null
}

const state = reactive<UserState>({
  isLoggedIn: false,
  userInfo: null
})

const initUserState = () => {
  const savedUserInfo = localStorage.getItem('user_info')
  if (savedUserInfo) {
    try {
      state.userInfo = JSON.parse(savedUserInfo)
      state.isLoggedIn = true
    } catch (error) {
      console.error('Failed to parse user info:', error)
      localStorage.removeItem('user_info')
      localStorage.removeItem('user_token')
    }
  }
}

const setUserInfo = (userInfo: UserState['userInfo']) => {
  state.userInfo = userInfo
  state.isLoggedIn = !!userInfo
  
  if (userInfo) {
    localStorage.setItem('user_info', JSON.stringify(userInfo))
  } else {
    localStorage.removeItem('user_info')
    localStorage.removeItem('user_token')
  }
}

const logout = () => {
  // 登出前断开 WS，否则新用户登录时 connect() 会因旧连接仍活跃而跳过
  try {
    getWebSocketManager().disconnect()
  } catch (_e) { /* 忽略：尚未初始化时无 wsManager */ }
  state.userInfo = null
  state.isLoggedIn = false
  localStorage.removeItem('user_info')
  localStorage.removeItem('user_token')
}

initUserState()

export const useUserStore = () => {
  return {
    state: readonly(state),
    setUserInfo,
    logout,
    initUserState
  }
}

export default useUserStore
