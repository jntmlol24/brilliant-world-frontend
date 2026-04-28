import { createRouter, createWebHistory } from 'vue-router'
import type { RouteRecordRaw } from 'vue-router'

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    name: 'Home',
    component: () => import('../pages/HomePage.vue')
  },
  {
    path: '/login',
    name: 'Login',
    component: () => import('../pages/LoginPage.vue')
  },
  {
    path: '/register',
    name: 'Register',
    component: () => import('../pages/RegisterPage.vue')
  },
  {
    path: '/profile',
    name: 'Profile',
    component: () => import('../pages/ProfilePage.vue')
  },
  {
    path: '/search',
    name: 'Search',
    component: () => import('../pages/SearchPage.vue')
  },
  {
    path: '/compose',
    name: 'Compose',
    component: () => import('../pages/ArticleComposePage.vue')
  },
  {
    path: '/post/:id',
    name: 'ArticleView',
    component: () => import('../pages/ArticleViewPage.vue')
  },
  {
    path: '/chat',
    name: 'Chat',
    component: () => import('../pages/ChatPage.vue')
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

export default router
