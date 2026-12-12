/**
 * 用户状态管理（Pinia）
 * state / getters / actions 三要素齐全，持久化只保留 token、userInfo、loginTime
 * 并沿用实验六的 AES 序列化方案，避免 token 明文落到 Local Storage
 */
import { defineStore } from 'pinia'
import { encrypt, decrypt } from '@/utils/secret'
import { loginApi, meApi } from '@/api/auth'

export const useUserStore = defineStore('user', {
  state: () => ({
    token: '',
    userInfo: null,
    loginTime: 0
  }),

  getters: {
    isLogin: (state) => !!state.token,
    isAdmin: (state) => state.userInfo?.role === 'admin',
    displayName: (state) => state.userInfo?.name || '游客'
  },

  actions: {
    /** 登录：调用真实后端接口（不再是实验结果里的 mock） */
    async login({ student_no, password }) {
      const { data } = await loginApi({ student_no, password })
      this.token = data.token
      this.userInfo = data.user
      this.loginTime = Date.now()
      return data.user
    },

    /** 刷新页面后拉一次最新用户信息，避免持久化数据过期 */
    async fetchMe() {
      const { data } = await meApi()
      this.userInfo = data
      return data
    },

    updateInfo(partial) {
      this.userInfo = { ...this.userInfo, ...partial }
    },

    logout() {
      this.token = ''
      this.userInfo = null
      this.loginTime = 0
    }
  },

  persist: {
    key: 'campus-admin',
    paths: ['token', 'userInfo', 'loginTime'],
    storage: localStorage,
    serializer: {
      serialize: (state) => encrypt(JSON.stringify(state)),
      deserialize: (cipher) => {
        try {
          return JSON.parse(decrypt(cipher))
        } catch (e) {
          return { token: '', userInfo: null, loginTime: 0 }
        }
      }
    }
  }
})