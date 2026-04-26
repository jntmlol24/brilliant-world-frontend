import { reactive, readonly } from 'vue'

interface UserState {
  isLoggedIn: boolean
  userInfo: {
    id?: number
    userAccount?: string
    userName?: string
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
