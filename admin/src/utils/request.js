/**
 * axios 封装（沿用实验八约定：统一从 @/utils/request 导入实例）
 * - 自动带 token
 * - 统一解包 { code, message, data, total }
 * - 401 清理登录态并跳登录页；429 提示请求过于频繁
 */
import axios from 'axios'
import { ElMessage } from 'element-plus'
import router from '@/router'
import { useUserStore } from '@/store/user'

const request = axios.create({
  baseURL: '/api',
  timeout: 10000
})

request.interceptors.request.use(
  (config) => {
    const userStore = useUserStore()
    if (userStore.token) {
      config.headers.Authorization = `Bearer ${userStore.token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

request.interceptors.response.use(
  (response) => {
    const body = response.data
    if (body.code === 200) {
      // 把 total 一并带出，列表页分页要用
      return { data: body.data, total: body.total, message: body.message }
    }
    ElMessage.error(body.message || '请求失败')
    return Promise.reject(new Error(body.message || '请求失败'))
  },
  (error) => {
    const status = error.response?.status
    const body = error.response?.data
    if (status === 401) {
      const userStore = useUserStore()
      userStore.logout()
      if (router.currentRoute.value.path !== '/login') {
        ElMessage.warning('登录已过期，请重新登录')
        router.replace('/login')
      }
    } else if (status === 429) {
      ElMessage.warning('请求过于频繁，请稍后再试')
    } else if (status === 403) {
      ElMessage.error(body?.message || '无权限访问该资源')
    } else {
      ElMessage.error(body?.message || '网络异常，请检查后端服务是否启动')
    }
    return Promise.reject(error)
  }
)

export default request