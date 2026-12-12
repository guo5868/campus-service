/** 全局常量与工具（移动端） */

export const CATEGORIES = ['证件', '电子产品', '钥匙', '书籍', '衣物', '其他']

export const ACT_CATEGORIES = ['讲座', '志愿', '文体', '社团']

/** 手机号脱敏：与后端保持同一规则 */
export function maskPhone(phone) {
  if (!phone) return ''
  const s = String(phone)
  if (s.length < 7) return '***'
  return `${s.slice(0, 3)}****${s.slice(-4)}`
}

/** 时间截断：2026-12-12 08:00:00 -> 12-12 08:00 */
export function shortTime(value) {
  if (!value) return ''
  return String(value).slice(5, 16)
}

/** 星期显示 */
export function weekdayText(n) {
  return ['', '周一', '周二', '周三', '周四', '周五', '周六', '周日'][Number(n)] || ''
}

/** 节次显示 */
export function sectionText(start, end) {
  return `第${start}-${end}节`
}

/** 距离活动开始还有几天 */
export function daysLeft(startTime) {
  if (!startTime) return ''
  const target = new Date(String(startTime).replace(/-/g, '/')).getTime()
  const diff = Math.ceil((target - Date.now()) / 86400000)
  if (diff < 0) return '已开始'
  if (diff === 0) return '今天'
  return `${diff} 天后`
}