/** 通用格式化工具 */

/** 手机号脱敏：13812341234 -> 138****1234 */
export function maskPhone(phone) {
  if (!phone) return ''
  const s = String(phone)
  if (s.length < 7) return '***'
  return `${s.slice(0, 3)}****${s.slice(-4)}`
}

/** 时间显示：2026-12-12 08:00:00 -> 12-12 08:00 */
export function shortTime(value) {
  if (!value) return ''
  return String(value).slice(5, 16)
}

/** 星期数字转中文 */
export function weekdayText(n) {
  return ['', '周一', '周二', '周三', '周四', '周五', '周六', '周日'][Number(n)] || ''
}

/** 节次显示：1-2 -> 第1-2节 */
export function sectionText(start, end) {
  return `第${start}-${end}节`
}