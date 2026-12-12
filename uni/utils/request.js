/**
 * uni.request 封装（实验十一要求）
 * 关键点：① 条件编译区分 baseURL ② loading 成对开关 ③ 401 不循环跳转 ④ Promise 包装
 */
// #ifdef H5
// H5 走 manifest.json 里配置的 devServer 代理，用相对路径即可，避免跨域
const BASE_URL = '/api'
// #endif

// #ifndef H5
// 小程序 / App 端直连后端；正式上线前需在微信后台配置合法域名并使用 HTTPS
const BASE_URL = 'http://localhost:3000/api'
// #endif

let loadingCount = 0

function showLoading() {
  loadingCount += 1
  if (loadingCount === 1) {
    uni.showLoading({ title: '加载中', mask: true })
  }
}

function hideLoading() {
  loadingCount = Math.max(0, loadingCount - 1)
  if (loadingCount === 0) {
    uni.hideLoading()
  }
}

function request(options = {}) {
  const {
    url,
    method = 'GET',
    data = {},
    showLoading: needLoading = true,
    timeout = 10000
  } = options

  const token = uni.getStorageSync('token')
  const startTime = Date.now()

  if (needLoading) showLoading()

  return new Promise((resolve, reject) => {
    uni.request({
      url: BASE_URL + url,
      method,
      data,
      timeout,
      header: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      },
      success(res) {
        const body = res.data || {}
        const cost = Date.now() - startTime

        if (res.statusCode === 200 && body.code === 200) {
          // 成功统一解包，页面里直接用 data
          resolve({ data: body.data, total: body.total, message: body.message })
          return
        }

        if (res.statusCode === 401) {
          uni.removeStorageSync('token')
          uni.removeStorageSync('userInfo')
          const pages = getCurrentPages()
          const current = pages[pages.length - 1]?.route || ''
          // 已经在登录页就不再跳，避免循环跳转
          if (current !== 'pages/login/login') {
            uni.showToast({ title: '请先登录', icon: 'none' })
            uni.navigateTo({ url: '/pages/login/login' })
          }
          reject(new Error('未登录'))
          return
        }

        if (res.statusCode === 429) {
          uni.showToast({ title: '请求过于频繁，请稍后再试', icon: 'none' })
          reject(new Error('限流'))
          return
        }

        const msg = body.message || `请求失败(${res.statusCode})`
        uni.showToast({ title: msg, icon: 'none' })
        console.warn(`[request] ${method} ${url} 失败 ${res.statusCode} 耗时${cost}ms`, body)
        reject(new Error(msg))
      },
      fail(err) {
        uni.showToast({ title: '网络异常，请检查后端是否启动', icon: 'none' })
        reject(err)
      },
      complete() {
        if (needLoading) hideLoading()
      }
    })
  })
}

export const get = (url, params = {}, opts = {}) =>
  request({ url, method: 'GET', data: params, ...opts })

export const post = (url, data = {}, opts = {}) =>
  request({ url, method: 'POST', data, ...opts })

export const put = (url, data = {}, opts = {}) =>
  request({ url, method: 'PUT', data, ...opts })

export const del = (url, data = {}, opts = {}) =>
  request({ url, method: 'DELETE', data, ...opts })

export default { get, post, put, del, BASE_URL }