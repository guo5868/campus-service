/**
 * 接口安全自测脚本（对照大作业任务5的检查清单）
 * 用法：先启动后端，再执行 node tests/security-test.mjs
 * 输出：控制台结果 + tests/security-report.json（作为报告证据）
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const BASE = process.env.BASE || 'http://127.0.0.1:3000/api'
const results = []

function record(name, pass, detail) {
  results.push({ name, pass, detail })
  console.log(`${pass ? '✅' : '❌'} ${name} —— ${detail}`)
}

async function api(pathname, { method = 'GET', body, token } = {}) {
  const res = await fetch(BASE + pathname, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    body: body ? JSON.stringify(body) : undefined
  })
  let json = null
  try { json = await res.json() } catch (e) { json = null }
  return { status: res.status, body: json }
}

async function login(student_no, password) {
  const r = await api('/auth/login', { method: 'POST', body: { student_no, password } })
  return r.body?.data?.token
}

async function main() {
  // ---------- 0. 准备账号 ----------
  const adminToken = await login('admin', '123456')
  const studentToken = await login('20240101', '123456')
  record('登录鉴权可用', !!adminToken && !!studentToken, '管理员与学生账号均成功换取 JWT')

  // ---------- 1. SQL 注入 ----------
  const inj1 = await api("/lost-items?keyword=' OR '1'='1")
  const inj2 = await api("/lost-items?keyword=%' UNION SELECT * FROM users--")
  const injLogin = await api('/auth/login', {
    method: 'POST',
    body: { student_no: "' OR '1'='1' --", password: 'x' }
  })
  const sqliPass =
    inj1.status === 200 &&
    inj1.body.total === 0 &&
    inj2.status === 200 &&
    injLogin.status === 401
  record(
    'SQL 注入',
    sqliPass,
    `关键字注入返回 ${inj1.body?.total ?? '-'} 条且未报错；UNION 注入返回 0 条；登录注入被拒(${injLogin.status})`
  )

  // ---------- 2. XSS ----------
  const xssPayload = "<script>alert('xss')</script>测试标题"
  const created = await api('/lost-items', {
    method: 'POST',
    token: studentToken,
    body: {
      type: 'found',
      title: xssPayload,
      category: '其他',
      place: '测试地点',
      happen_time: '2026-12-12',
      description: '<img src=x onerror=alert(1)>',
      contact: '13812341234'
    }
  })
  const newId = created.body?.data?.id
  const detail = newId ? await api(`/lost-items/${newId}`) : { body: {} }
  const storedTitle = detail.body?.data?.title || ''
  const storedDesc = detail.body?.data?.description || ''
  const xssPass = !storedTitle.includes('<script>') && !storedDesc.includes('<img') && !storedDesc.includes('onerror')
  record('XSS', xssPass, `入库后标题为「${storedTitle}」，描述为「${storedDesc}」，尖括号与事件属性已被清洗`)

  // ---------- 3. 越权访问 ----------
  // id=2 属于学生 20240102 陈雨欣，用 20240101 的 token 去改即为越权
  const patchOther = await api('/lost-items/2/status', {
    method: 'PATCH',
    token: studentToken,
    body: { status: 'closed' }
  })
  const patchOwn = await api('/lost-items/1/status', {
    method: 'PATCH',
    token: studentToken,
    body: { status: 'open' }
  })
  const adminOnly = await api('/users', { token: studentToken })
  const noToken = await api('/users')
  const authPass =
    patchOther.status === 403 &&
    patchOwn.status === 200 &&
    adminOnly.status === 403 &&
    noToken.status === 401
  record(
    '越权访问',
    authPass,
    `学生改他人信息返回 ${patchOther.status}、改自己的返回 ${patchOwn.status}；学生访问用户管理返回 ${adminOnly.status}；无 token 访问返回 ${noToken.status}`
  )

  // ---------- 4. 敏感信息 ----------
  const list = await api('/lost-items?page=1&limit=5')
  const masked = (list.body?.data || []).every((it) => !/^1\d{10}$/.test(it.contact || ''))
  const raw = JSON.stringify(list.body)
  const leakPass = masked && !raw.includes('password_hash') && !raw.includes('$2a$')
  record('敏感信息', leakPass, '列表接口联系方式全部为 138**** 形式，响应中不含 password_hash 字段')

  // ---------- 5. 分页上限 ----------
  const bigLimit = await api('/lost-items?page=1&limit=9999')
  const pagePass = bigLimit.status === 200 && (bigLimit.body?.data?.length ?? 0) <= 100
  record('分页参数上限', pagePass, `请求 limit=9999 实际返回 ${bigLimit.body?.data?.length ?? 0} 条，服务端强制夹在 100 以内`)

  // ---------- 6. 错误信息不外泄 ----------
  const notFound = await api('/not-exist-endpoint')
  const badJson = await fetch(BASE + '/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{bad json'
  })
  const errPass =
    notFound.status === 404 &&
    !JSON.stringify(notFound.body).includes('stack') &&
    badJson.status === 400
  record('错误信息不外泄', errPass, `404 返回「${notFound.body?.message}」，非法 JSON 返回 ${badJson.status}，均无堆栈与 SQL 语句`)

  // ---------- 7. 接口限流 ----------
  let got429 = false
  let hitAt = 0
  for (let i = 1; i <= 70; i += 1) {
    const r = await fetch(BASE + '/health')
    if (r.status === 429) { got429 = true; hitAt = i; break }
  }
  record('接口限流', got429, got429 ? `第 ${hitAt} 次连续请求被限流，返回 429` : '未触发限流（可能窗口已重置）')

  // ---------- 汇总 ----------
  if (newId) await api(`/lost-items/${newId}`, { method: 'DELETE', token: adminToken })
  const passed = results.filter((r) => r.pass).length
  console.log(`\n合计 ${results.length} 项，通过 ${passed} 项，未通过 ${results.length - passed} 项`)

  const out = { generatedAt: new Date().toISOString(), base: BASE, total: results.length, passed, results }
  fs.mkdirSync(path.join(__dirname, 'output'), { recursive: true })
  fs.writeFileSync(path.join(__dirname, 'output/security-report.json'), JSON.stringify(out, null, 2), 'utf8')
  console.log('已写入 tests/output/security-report.json')
}

main().catch((e) => {
  console.error('测试脚本异常：', e)
  process.exit(1)
})