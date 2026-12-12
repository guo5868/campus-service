const db = require('../db');
const { ok, AppError } = require('../utils/response');
const {
  sanitizeText, maskContact, pickAllowed, parsePagination, now
} = require('../utils/security');

const CATEGORIES = ['证件', '电子产品', '钥匙', '书籍', '衣物', '其他'];
const EDITABLE = ['type', 'title', 'category', 'place', 'happen_time', 'description', 'contact', 'image'];

/** 判断当前请求者能否看到未脱敏的联系方式（本人或管理员） */
function canSeeRaw(user, ownerId) {
  if (!user) return false;
  return user.role === 'admin' || user.id === ownerId;
}

/**
 * GET /api/lost-items 失物招领列表（分页 + 类型/分类/状态/关键字筛选）
 * 列表页一律脱敏联系方式，防止被批量采集
 */
async function list(req, res, next) {
  try {
    const { page, limit, offset } = parsePagination(req.query, 10);
    const type = sanitizeText(req.query.type);
    const category = sanitizeText(req.query.category);
    const status = sanitizeText(req.query.status);
    const keyword = sanitizeText(req.query.keyword);

    const where = ['1 = 1'];
    const params = [];

    if (type === 'found' || type === 'lost') { where.push('l.type = ?'); params.push(type); }
    if (category) { where.push('l.category = ?'); params.push(category); }
    if (status === 'open' || status === 'closed') { where.push('l.status = ?'); params.push(status); }
    if (keyword) {
      // 参数化查询：关键字只作为值传入，不拼接到 SQL 字符串里（防注入）
      where.push('(l.title LIKE ? OR l.description LIKE ? OR l.place LIKE ?)');
      const kw = `%${keyword}%`;
      params.push(kw, kw, kw);
    }

    const whereSql = where.join(' AND ');
    const totalRow = await db.get(`SELECT COUNT(*) AS c FROM lost_items l WHERE ${whereSql}`, params);
    const rows = await db.all(
      `SELECT l.*, u.name AS publisher_name, u.college AS publisher_college
       FROM lost_items l LEFT JOIN users u ON u.id = l.user_id
       WHERE ${whereSql}
       ORDER BY l.created_at DESC, l.id DESC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    const list = rows.map((r) => ({
      ...r,
      contact: canSeeRaw(req.user, r.user_id) ? r.contact : maskContact(r.contact)
    }));

    ok(res, list, 'success', totalRow.c);
  } catch (e) { next(e); }
}

/** GET /api/lost-items/:id 详情（浏览量 +1） */
async function detail(req, res, next) {
  try {
    const id = Number.parseInt(req.params.id, 10);
    if (!Number.isFinite(id)) throw new AppError('参数不合法', 400);

    const row = await db.get(
      `SELECT l.*, u.name AS publisher_name, u.college AS publisher_college
       FROM lost_items l LEFT JOIN users u ON u.id = l.user_id WHERE l.id = ?`,
      [id]
    );
    if (!row) throw new AppError('该信息不存在或已删除', 404);

    await db.run('UPDATE lost_items SET views = views + 1 WHERE id = ?', [id]);

    ok(res, {
      ...row,
      views: row.views + 1,
      contact: canSeeRaw(req.user, row.user_id) ? row.contact : maskContact(row.contact)
    });
  } catch (e) { next(e); }
}

/** POST /api/lost-items 发布（需登录） */
async function create(req, res, next) {
  try {
    const data = pickAllowed(req.body, EDITABLE);
    const type = sanitizeText(data.type);
    const title = sanitizeText(data.title);
    const category = sanitizeText(data.category);
    const place = sanitizeText(data.place);
    const happenTime = sanitizeText(data.happen_time);

    if (type !== 'found' && type !== 'lost') throw new AppError('类型只能是 found 或 lost', 400);
    if (title.length < 4 || title.length > 50) throw new AppError('标题长度需在 4-50 字之间', 400);
    if (!CATEGORIES.includes(category)) throw new AppError('分类不在允许范围内', 400);
    if (!place) throw new AppError('请填写地点', 400);
    if (!/^\d{4}-\d{2}-\d{2}/.test(happenTime)) throw new AppError('时间格式应为 YYYY-MM-DD', 400);

    const ts = now();
    const r = await db.run(
      `INSERT INTO lost_items
       (user_id, type, title, category, place, happen_time, description, contact, image, status, views, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'open', 0, ?, ?)`,
      [
        req.user.id, type, title, category, place, happenTime,
        sanitizeText(data.description), sanitizeText(data.contact),
        sanitizeText(data.image), ts, ts
      ]
    );
    ok(res, { id: r.insertId }, '发布成功');
  } catch (e) { next(e); }
}

/** PUT /api/lost-items/:id 修改（仅本人或管理员，防越权） */
async function update(req, res, next) {
  try {
    const id = Number.parseInt(req.params.id, 10);
    const row = await db.get('SELECT * FROM lost_items WHERE id = ?', [id]);
    if (!row) throw new AppError('该信息不存在或已删除', 404);
    if (req.user.role !== 'admin' && req.user.id !== row.user_id) {
      throw new AppError('只能修改自己发布的信息', 403);
    }

    const data = pickAllowed(req.body, EDITABLE);
    const sets = [];
    const params = [];
    for (const key of EDITABLE) {
      if (data[key] === undefined) continue;
      if (key === 'type' && data.type !== 'found' && data.type !== 'lost') {
        throw new AppError('类型只能是 found 或 lost', 400);
      }
      if (key === 'category' && !CATEGORIES.includes(sanitizeText(data.category))) {
        throw new AppError('分类不在允许范围内', 400);
      }
      sets.push(`${key} = ?`);
      params.push(sanitizeText(data[key]));
    }
    if (!sets.length) throw new AppError('没有需要修改的内容', 400);

    sets.push('updated_at = ?');
    params.push(now(), id);
    await db.run(`UPDATE lost_items SET ${sets.join(', ')} WHERE id = ?`, params);
    ok(res, null, '修改成功');
  } catch (e) { next(e); }
}

/** PATCH /api/lost-items/:id/status 标记已认领/重新开放 */
async function changeStatus(req, res, next) {
  try {
    const id = Number.parseInt(req.params.id, 10);
    const status = sanitizeText(req.body.status);
    if (status !== 'open' && status !== 'closed') throw new AppError('状态只能是 open 或 closed', 400);

    const row = await db.get('SELECT user_id FROM lost_items WHERE id = ?', [id]);
    if (!row) throw new AppError('该信息不存在或已删除', 404);
    if (req.user.role !== 'admin' && req.user.id !== row.user_id) {
      throw new AppError('只能操作自己发布的信息', 403);
    }

    await db.run('UPDATE lost_items SET status = ?, updated_at = ? WHERE id = ?', [status, now(), id]);
    ok(res, null, status === 'closed' ? '已标记为已认领' : '已重新开放');
  } catch (e) { next(e); }
}

/** DELETE /api/lost-items/:id 删除（仅本人或管理员） */
async function remove(req, res, next) {
  try {
    const id = Number.parseInt(req.params.id, 10);
    const row = await db.get('SELECT user_id FROM lost_items WHERE id = ?', [id]);
    if (!row) throw new AppError('该信息不存在或已删除', 404);
    if (req.user.role !== 'admin' && req.user.id !== row.user_id) {
      throw new AppError('只能删除自己发布的信息', 403);
    }
    await db.run('DELETE FROM lost_items WHERE id = ?', [id]);
    ok(res, null, '删除成功');
  } catch (e) { next(e); }
}

/** GET /api/lost-items/mine 我发布的 */
async function mine(req, res, next) {
  try {
    const { page, limit, offset } = parsePagination(req.query, 10);
    const totalRow = await db.get('SELECT COUNT(*) AS c FROM lost_items WHERE user_id = ?', [req.user.id]);
    const rows = await db.all(
      'SELECT * FROM lost_items WHERE user_id = ? ORDER BY id DESC LIMIT ? OFFSET ?',
      [req.user.id, limit, offset]
    );
    ok(res, rows, 'success', totalRow.c);
  } catch (e) { next(e); }
}

module.exports = { list, detail, create, update, changeStatus, remove, mine, CATEGORIES };