import axios from 'axios'

const API_BASE_URL = '/api'

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json'
  }
})

apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('user_token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

apiClient.interceptors.response.use(
  (response) => {
    return response.data
  },
  (error) => {
    if (error.response) {
      const { data } = error.response
      const message = data?.message || data?.errorMessage || '请求失败'
      return Promise.reject(new Error(message))
    }
    return Promise.reject(error)
  }
)

export interface LoginRequest {
  userAccount: string
  userPassword: string
}

export interface RegisterRequest {
  userAccount: string
  userPassword: string
  userEmail: string
  checkPassword: string
}

export interface LoginResponse {
  id: number
  userAccount: string
  userAvatar?: string
  userRole?: string
  token?: string
}

export const userApi = {
  login: (data: LoginRequest) => {
    return apiClient.post<any, any>('/user/login', data)
  },

  loginWithToken: (data: LoginRequest) => {
    return apiClient.post<any, any>('/user/login/rpc', data)
  },

  register: (data: RegisterRequest) => {
    return apiClient.post<any, any>('/user/register', data)
  },

  getLoginUser: () => {
    return apiClient.get<any, any>('/user/get/login')
  },

  logout: () => {
    return apiClient.post<any, any>('/user/logout')
  }
}

export default apiClient
