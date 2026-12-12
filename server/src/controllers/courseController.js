const db = require('../db');
const { ok, AppError } = require('../utils/response');
const { sanitizeText, pickAllowed } = require('../utils/security');

const EDITABLE = ['class_name', 'course_name', 'teacher', 'place', 'weekday', 'section_start', 'section_end', 'week_start', 'week_end'];

/** GET /api/courses?class_name=&week= 查询课表 */
async function list(req, res, next) {
  try {
    const className = sanitizeText(req.query.class_name);
    const week = Number.parseInt(req.query.week, 10);
    if (!className) throw new AppError('请提供班级名称', 400);

    const params = [className];
    let sql = 'SELECT * FROM courses WHERE class_name = ?';
    if (Number.isFinite(week) && week > 0) {
      // 周次落在 [week_start, week_end] 区间内才显示
      sql += ' AND week_start <= ? AND week_end >= ?';
      params.push(week, week);
    }
    sql += ' ORDER BY weekday ASC, section_start ASC';

    const rows = await db.all(sql, params);
    ok(res, rows, 'success', rows.length);
  } catch (e) { next(e); }
}

/** GET /api/courses/classes 班级列表（用于下拉） */
async function classes(req, res, next) {
  try {
    const rows = await db.all('SELECT DISTINCT class_name FROM courses ORDER BY class_name');
    ok(res, rows.map((r) => r.class_name));
  } catch (e) { next(e); }
}

/** POST /api/courses 新增课程（仅管理员） */
async function create(req, res, next) {
  try {
    const d = pickAllowed(req.body, EDITABLE);
    const needed = ['class_name', 'course_name', 'weekday', 'section_start', 'section_end'];
    for (const k of needed) {
      if (!d[k]) throw new AppError('请填写完整的课程信息', 400);
    }
    const weekday = Number.parseInt(d.weekday, 10);
    const s1 = Number.parseInt(d.section_start, 10);
    const s2 = Number.parseInt(d.section_end, 10);
    if (weekday < 1 || weekday > 7) throw new AppError('星期需为 1-7', 400);
    if (s1 < 1 || s2 > 12 || s1 > s2) throw new AppError('节次需在 1-12 之间且开始节次不大于结束节次', 400);

    const r = await db.run(
      `INSERT INTO courses (class_name, course_name, teacher, place, weekday, section_start, section_end, week_start, week_end)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        sanitizeText(d.class_name), sanitizeText(d.course_name), sanitizeText(d.teacher), sanitizeText(d.place),
        weekday, s1, s2,
        Number.parseInt(d.week_start, 10) || 1,
        Number.parseInt(d.week_end, 10) || 18
      ]
    );
    ok(res, { id: r.insertId }, '课程添加成功');
  } catch (e) { next(e); }
}

/** PUT /api/courses/:id 修改（仅管理员） */
async function update(req, res, next) {
  try {
    const id = Number.parseInt(req.params.id, 10);
    const exists = await db.get('SELECT id FROM courses WHERE id = ?', [id]);
    if (!exists) throw new AppError('课程不存在', 404);

    const d = pickAllowed(req.body, EDITABLE);
    const sets = [];
    const params = [];
    for (const key of EDITABLE) {
      if (d[key] === undefined) continue;
      const isNum = ['weekday', 'section_start', 'section_end', 'week_start', 'week_end'].includes(key);
      sets.push(`${key} = ?`);
      params.push(isNum ? Number.parseInt(d[key], 10) : sanitizeText(d[key]));
    }
    if (!sets.length) throw new AppError('没有需要修改的内容', 400);
    params.push(id);
    await db.run(`UPDATE courses SET ${sets.join(', ')} WHERE id = ?`, params);
    ok(res, null, '修改成功');
  } catch (e) { next(e); }
}

/** DELETE /api/courses/:id 删除（仅管理员） */
async function remove(req, res, next) {
  try {
    const id = Number.parseInt(req.params.id, 10);
    const r = await db.run('DELETE FROM courses WHERE id = ?', [id]);
    if (!r.changes) throw new AppError('课程不存在', 404);
    ok(res, null, '删除成功');
  } catch (e) { next(e); }
}

module.exports = { list, classes, create, update, remove };