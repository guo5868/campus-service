const db = require('../db');
const { ok, AppError } = require('../utils/response');
const { sanitizeText, maskPhone, parsePagination } = require('../utils/security');

/** GET /api/users 用户列表（仅管理员，手机号脱敏） */
async function list(req, res, next) {
  try {
    const { page, limit, offset } = parsePagination(req.query, 10);
    const keyword = sanitizeText(req.query.keyword);
    const role = sanitizeText(req.query.role);

    const where = ['1 = 1'];
    const params = [];
    if (keyword) {
      where.push('(student_no LIKE ? OR name LIKE ?)');
      params.push(`%${keyword}%`, `%${keyword}%`);
    }
    if (role === 'student' || role === 'admin') { where.push('role = ?'); params.push(role); }
    const whereSql = where.join(' AND ');

    const totalRow = await db.get(`SELECT COUNT(*) AS c FROM users WHERE ${whereSql}`, params);
    const rows = await db.all(
      `SELECT id, student_no, name, role, phone, college, status, created_at
       FROM users WHERE ${whereSql} ORDER BY id DESC LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );
    ok(res, rows.map((u) => ({ ...u, phone: maskPhone(u.phone) })), 'success', totalRow.c);
  } catch (e) { next(e); }
}

/** PATCH /api/users/:id/status 启用/禁用账号（仅管理员） */
async function changeStatus(req, res, next) {
  try {
    const id = Number.parseInt(req.params.id, 10);
    const status = Number.parseInt(req.body.status, 10);
    if (status !== 0 && status !== 1) throw new AppError('状态只能是 0 或 1', 400);
    if (id === req.user.id) throw new AppError('不能禁用自己的账号', 400);

    const target = await db.get('SELECT role FROM users WHERE id = ?', [id]);
    if (!target) throw new AppError('用户不存在', 404);
    if (target.role === 'admin') throw new AppError('不能禁用管理员账号', 403);

    await db.run('UPDATE users SET status = ? WHERE id = ?', [status, id]);
    ok(res, null, status === 1 ? '账号已启用' : '账号已禁用');
  } catch (e) { next(e); }
}

/** GET /api/stats/overview 管理端数据概览 */
async function overview(req, res, next) {
  try {
    const lostTotal = (await db.get('SELECT COUNT(*) AS c FROM lost_items')).c;
    const lostOpen = (await db.get("SELECT COUNT(*) AS c FROM lost_items WHERE status = 'open'")).c;
    const lostClosed = (await db.get("SELECT COUNT(*) AS c FROM lost_items WHERE status = 'closed'")).c;
    const actTotal = (await db.get('SELECT COUNT(*) AS c FROM activities')).c;
    const actPublished = (await db.get("SELECT COUNT(*) AS c FROM activities WHERE status = 'published'")).c;
    const signupTotal = (await db.get("SELECT COUNT(*) AS c FROM signups WHERE status = 'signed'")).c;
    const userTotal = (await db.get("SELECT COUNT(*) AS c FROM users WHERE role = 'student'")).c;

    // 最近 7 天新增失物信息，用于概览页折线图
    const trend = [];
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date(Date.now() - i * 86400000);
      const day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const c = (await db.get('SELECT COUNT(*) AS c FROM lost_items WHERE created_at LIKE ?', [`${day}%`])).c;
      trend.push({ date: day.slice(5), count: c });
    }

    ok(res, {
      lost: { total: lostTotal, open: lostOpen, closed: lostClosed },
      activity: { total: actTotal, published: actPublished, signup: signupTotal },
      user: { total: userTotal },
      trend
    });
  } catch (e) { next(e); }
}

/** GET /api/notices 通知列表 */
async function notices(req, res, next) {
  try {
    const rows = await db.all('SELECT * FROM notices ORDER BY id DESC LIMIT 20');
    ok(res, rows, 'success', rows.length);
  } catch (e) { next(e); }
}

/** POST /api/notices 发布通知（仅管理员） */
async function createNotice(req, res, next) {
  try {
    const title = sanitizeText(req.body.title);
    const content = sanitizeText(req.body.content);
    if (title.length < 2) throw new AppError('通知标题至少 2 个字', 400);
    if (!content) throw new AppError('通知内容不能为空', 400);
    const { now } = require('../utils/security');
    const r = await db.run(
      'INSERT INTO notices (title, content, type, created_at) VALUES (?, ?, ?, ?)',
      [title, content, sanitizeText(req.body.type) || 'system', now()]
    );
    ok(res, { id: r.insertId }, '通知发布成功');
  } catch (e) { next(e); }
}

module.exports = { list, changeStatus, overview, notices, createNotice };