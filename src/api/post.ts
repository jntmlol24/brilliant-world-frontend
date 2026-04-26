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

export interface Post {
  id?: number
  title: string
  content: string
  tags?: string[]
  thumbNum?: number
  favourNum?: number
  userId?: number
  createTime?: string
  updateTime?: string
}

export interface PostSearchRequest {
  searchText?: string
  title?: string
  current?: number
  pageSize?: number
}

export interface PostQueryRequest {
  title?: string
  content?: string
  tags?: string[]
  userId?: number
  current?: number
  pageSize?: number
  sortField?: string
  sortOrder?: string
}

export interface Comment {
  id: string
  postId: string
  userId: string
  content: string
  createTime: string
  user?: {
    userAccount: string
    userAvatar?: string
  }
}

export const postApi = {
  searchPosts: (params: PostSearchRequest) => {
    return apiClient.post<any, any>('/post/list/page/vo', {
      current: params.current || 1,
      pageSize: params.pageSize || 10,
      title: params.title || params.searchText
    })
  },

  getPostById: (id: string) => {
    return apiClient.get<any, any>('/post/get/vo', { params: { id } })
  },

  createPost: (data: Post) => {
    return apiClient.post<any, any>('/post/add', {
      title: data.title,
      content: data.content,
      tags: data.tags || []
    })
  },

  thumbPost: (postId: string) => {
    return apiClient.post<any, any>('/post/post_thumb/', { postId })
  },

  judgeThumb: (postId: string) => {
    return apiClient.post<any, any>('/post/post_thumb/judge', { postId })
  },

  favourPost: (postId: string) => {
    return apiClient.post<any, any>('/post/post_favour/', { postId })
  },

  judgeFavour: (postId: string) => {
    return apiClient.post<any, any>('/post/post_favour/judge', { postId })
  },

  getComments: (postId: string, current: number = 1, pageSize: number = 50) => {
    return apiClient.get<any, any>('/post/comment/list/' + postId, { 
      params: { current, size: pageSize } 
    })
  },

  addComment: (data: { postId: string; content: string; parentId?: number; replyUserId?: number }) => {
    return apiClient.post<any, any>('/post/comment/add', {
      postId: data.postId,
      content: data.content,
      parentId: data.parentId || 0,
      replyUserId: data.replyUserId || 0
    })
  },

  getPostList: (params: { current?: number; pageSize?: number }) => {
    return apiClient.post<any, any>('/post/list/page/vo', {
      current: params.current || 1,
      pageSize: params.pageSize || 10
    })
  }
}

export default apiClient
