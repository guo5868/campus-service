const db = require('../db');
const { ok, AppError } = require('../utils/response');
const { sanitizeText, pickAllowed, parsePagination, now } = require('../utils/security');

const EDITABLE = ['title', 'cover', 'category', 'place', 'start_time', 'end_time', 'signup_deadline', 'capacity', 'description', 'status'];

/** 统计某活动的有效报名人数 */
async function countSigned(activityId, runner = db) {
  const row = await runner.get(
    "SELECT COUNT(*) AS c FROM signups WHERE activity_id = ? AND status = 'signed'",
    [activityId]
  );
  return row.c;
}

/** GET /api/activities 活动列表（含已报名人数、剩余名额、我的报名状态） */
async function list(req, res, next) {
  try {
    const { page, limit, offset } = parsePagination(req.query, 10);
    const category = sanitizeText(req.query.category);
    const status = sanitizeText(req.query.status);
    const keyword = sanitizeText(req.query.keyword);

    const where = ['1 = 1'];
    const params = [];
    if (category) { where.push('a.category = ?'); params.push(category); }
    if (status) { where.push('a.status = ?'); params.push(status); }
    if (keyword) {
      where.push('(a.title LIKE ? OR a.description LIKE ? OR a.place LIKE ?)');
      const kw = `%${keyword}%`;
      params.push(kw, kw, kw);
    }
    const whereSql = where.join(' AND ');

    const totalRow = await db.get(`SELECT COUNT(*) AS c FROM activities a WHERE ${whereSql}`, params);
    const rows = await db.all(
      `SELECT a.*,
        (SELECT COUNT(*) FROM signups s WHERE s.activity_id = a.id AND s.status = 'signed') AS signed_count
       FROM activities a WHERE ${whereSql}
       ORDER BY a.start_time ASC LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    // 登录用户带上自己的报名状态，前端按钮可直接用
    let myMap = {};
    if (req.user) {
      const myRows = await db.all(
        "SELECT activity_id, status FROM signups WHERE user_id = ? AND status = 'signed'",
        [req.user.id]
      );
      myMap = myRows.reduce((acc, r) => { acc[r.activity_id] = r.status; return acc; }, {});
    }

    const data = rows.map((r) => ({
      ...r,
      remain: Math.max(0, r.capacity - r.signed_count),
      my_signed: myMap[r.id] === 'signed'
    }));
    ok(res, data, 'success', totalRow.c);
  } catch (e) { next(e); }
}

/** GET /api/activities/:id 详情 */
async function detail(req, res, next) {
  try {
    const id = Number.parseInt(req.params.id, 10);
    const row = await db.get(
      `SELECT a.*,
        (SELECT COUNT(*) FROM signups s WHERE s.activity_id = a.id AND s.status = 'signed') AS signed_count
       FROM activities a WHERE a.id = ?`,
      [id]
    );
    if (!row) throw new AppError('活动不存在', 404);

    let mySigned = false;
    if (req.user) {
      const mine = await db.get(
        "SELECT id FROM signups WHERE activity_id = ? AND user_id = ? AND status = 'signed'",
        [id, req.user.id]
      );
      mySigned = !!mine;
    }
    ok(res, { ...row, remain: Math.max(0, row.capacity - row.signed_count), my_signed: mySigned });
  } catch (e) { next(e); }
}

/** POST /api/activities 新建（仅管理员） */
async function create(req, res, next) {
  try {
    const d = pickAllowed(req.body, EDITABLE);
    const title = sanitizeText(d.title);
    const place = sanitizeText(d.place);
    const capacity = Number.parseInt(d.capacity, 10);

    if (title.length < 4 || title.length > 50) throw new AppError('活动名称长度需在 4-50 字之间', 400);
    if (!place) throw new AppError('请填写活动地点', 400);
    if (!d.start_time || !d.end_time || !d.signup_deadline) throw new AppError('请填写完整时间', 400);
    if (!Number.isFinite(capacity) || capacity < 1 || capacity > 5000) {
      throw new AppError('名额需为 1-5000 的整数', 400);
    }

    const r = await db.run(
      `INSERT INTO activities (title, cover, category, place, start_time, end_time, signup_deadline, capacity, description, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        title, sanitizeText(d.cover), sanitizeText(d.category) || '讲座', place,
        sanitizeText(d.start_time), sanitizeText(d.end_time), sanitizeText(d.signup_deadline),
        capacity, sanitizeText(d.description), sanitizeText(d.status) || 'published', now()
      ]
    );
    ok(res, { id: r.insertId }, '活动创建成功');
  } catch (e) { next(e); }
}

/** PUT /api/activities/:id 修改（仅管理员） */
async function update(req, res, next) {
  try {
    const id = Number.parseInt(req.params.id, 10);
    const exists = await db.get('SELECT id FROM activities WHERE id = ?', [id]);
    if (!exists) throw new AppError('活动不存在', 404);

    const d = pickAllowed(req.body, EDITABLE);
    const sets = [];
    const params = [];
    for (const key of EDITABLE) {
      if (d[key] === undefined) continue;
      sets.push(`${key} = ?`);
      params.push(key === 'capacity' ? Number.parseInt(d[key], 10) : sanitizeText(d[key]));
    }
    if (!sets.length) throw new AppError('没有需要修改的内容', 400);
    params.push(id);
    await db.run(`UPDATE activities SET ${sets.join(', ')} WHERE id = ?`, params);
    ok(res, null, '修改成功');
  } catch (e) { next(e); }
}

/** DELETE /api/activities/:id 删除（仅管理员，级联删除报名记录） */
async function remove(req, res, next) {
  try {
    const id = Number.parseInt(req.params.id, 10);
    const exists = await db.get('SELECT id FROM activities WHERE id = ?', [id]);
    if (!exists) throw new AppError('活动不存在', 404);
    await db.run('DELETE FROM signups WHERE activity_id = ?', [id]);
    await db.run('DELETE FROM activities WHERE id = ?', [id]);
    ok(res, null, '删除成功');
  } catch (e) { next(e); }
}

/**
 * POST /api/activities/:id/signup 报名
 * 事务内完成：名额校验 + 重复报名校验 + 写入，避免并发超卖
 */
async function signup(req, res, next) {
  try {
    const id = Number.parseInt(req.params.id, 10);
    const result = await db.tx(async (t) => {
      const act = await t.get('SELECT * FROM activities WHERE id = ?', [id]);
      if (!act) throw new AppError('活动不存在', 404);
      if (act.status !== 'published') throw new AppError('该活动当前不可报名', 400);
      if (act.signup_deadline && now() > act.signup_deadline) throw new AppError('报名已截止', 400);

      const signed = await countSigned(id, t);
      if (signed >= act.capacity) throw new AppError('名额已满', 400);

      const old = await t.get('SELECT * FROM signups WHERE activity_id = ? AND user_id = ?', [id, req.user.id]);
      if (old && old.status === 'signed') throw new AppError('你已报名该活动，请勿重复提交', 409);

      if (old) {
        await t.run(
          "UPDATE signups SET status = 'signed', remark = ?, created_at = ? WHERE id = ?",
          [sanitizeText(req.body.remark), now(), old.id]
        );
      } else {
        await t.run(
          `INSERT INTO signups (activity_id, user_id, remark, status, created_at)
           VALUES (?, ?, ?, 'signed', ?)`,
          [id, req.user.id, sanitizeText(req.body.remark), now()]
        );
      }
      return { signed: signed + 1 };
    });
    ok(res, result, '报名成功');
  } catch (e) { next(e); }
}

/** DELETE /api/activities/:id/signup 取消报名 */
async function cancelSignup(req, res, next) {
  try {
    const id = Number.parseInt(req.params.id, 10);
    const row = await db.get('SELECT * FROM signups WHERE activity_id = ? AND user_id = ?', [id, req.user.id]);
    if (!row || row.status !== 'signed') throw new AppError('你尚未报名该活动', 400);
    await db.run("UPDATE signups SET status = 'canceled' WHERE id = ?", [row.id]);
    ok(res, null, '已取消报名');
  } catch (e) { next(e); }
}

/** GET /api/activities/mine 我报名的活动 */
async function mine(req, res, next) {
  try {
    const rows = await db.all(
      `SELECT s.id AS signup_id, s.status AS signup_status, s.created_at AS signup_time, s.remark,
              a.id, a.title, a.cover, a.place, a.start_time, a.end_time, a.category
       FROM signups s JOIN activities a ON a.id = s.activity_id
       WHERE s.user_id = ? AND s.status = 'signed'
       ORDER BY s.created_at DESC`,
      [req.user.id]
    );
    ok(res, rows, 'success', rows.length);
  } catch (e) { next(e); }
}

/** GET /api/activities/:id/signups 报名名单（仅管理员） */
async function signupList(req, res, next) {
  try {
    const id = Number.parseInt(req.params.id, 10);
    const rows = await db.all(
      `SELECT s.id, s.remark, s.created_at, u.student_no, u.name, u.college
       FROM signups s JOIN users u ON u.id = s.user_id
       WHERE s.activity_id = ? AND s.status = 'signed'
       ORDER BY s.created_at ASC`,
      [id]
    );
    ok(res, rows, 'success', rows.length);
  } catch (e) { next(e); }
}

module.exports = { list, detail, create, update, remove, signup, cancelSignup, mine, signupList };