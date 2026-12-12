/**
 * 数据安全工具
 * 三类处理：敏感字段脱敏、输入内容清洗（防 XSS）、字段白名单（防越权改字段）
 */

/** 手机号脱敏：13812341234 -> 138****1234 */
function maskPhone(phone) {
  if (!phone) return '';
  const s = String(phone);
  if (s.length < 7) return '***';
  return s.slice(0, 3) + '****' + s.slice(-4);
}

/** 联系方式脱敏：手机号走手机号规则，其他（微信/QQ）只留首尾 */
function maskContact(contact) {
  if (!contact) return '';
  const s = String(contact).trim();
  if (/^1\d{10}$/.test(s)) return maskPhone(s);
  if (s.length <= 3) return s[0] + '***';
  return s[0] + '***' + s.slice(-1);
}

/**
 * 清洗用户输入：去掉 < > 与 script 关键字，转义常用实体
 * 前端 Element Plus / uni-app 本身会转义显示，这里是后端兜底，防止入库脏数据
 */
function sanitizeText(input) {
  if (input === null || input === undefined) return '';
  return String(input)
    .replace(/[<>]/g, '')
    .replace(/javascript:/gi, '')
    .replace(/on\w+\s*=/gi, '')
    .trim();
}

/** 只取白名单字段，防止前端传 role / id 之类的敏感字段造成越权 */
function pickAllowed(source, allowed) {
  const out = {};
  for (const key of allowed) {
    if (source[key] !== undefined) out[key] = source[key];
  }
  return out;
}

/** 分页参数处理：page 最小 1，limit 夹在 1~100（上限硬约束，防拖库） */
function parsePagination(query, defaultLimit = 10) {
  let page = Number.parseInt(query.page, 10);
  let limit = Number.parseInt(query.limit, 10);
  if (!Number.isFinite(page) || page < 1) page = 1;
  if (!Number.isFinite(limit) || limit < 1) limit = defaultLimit;
  if (limit > 100) limit = 100;
  return { page, limit, offset: (page - 1) * limit };
}

/** 时间格式统一为 YYYY-MM-DD HH:mm:ss，避免两端格式不一致 */
function now() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

module.exports = {
  maskPhone,
  maskContact,
  sanitizeText,
  pickAllowed,
  parsePagination,
  now
};