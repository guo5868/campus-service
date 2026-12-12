const db = require('../db');
const bcrypt = require('bcryptjs');
const { ok, AppError } = require('../utils/response');
const { signToken } = require('../middleware/auth');
const { sanitizeText, maskPhone, now } = require('../utils/security');

/** POST /api/auth/login 学号 + 密码登录 */
async function login(req, res, next) {
  try {
    const studentNo = sanitizeText(req.body.student_no);
    const password = String(req.body.password || '');
    if (!studentNo || !password) throw new AppError('请输入学号和密码', 400);

    const user = await db.get('SELECT * FROM users WHERE student_no = ?', [studentNo]);
    // 账号不存在与密码错误返回同一句提示，避免被枚举账号
    if (!user) throw new AppError('学号或密码错误', 401);

    const matched = await bcrypt.compare(password, user.password_hash);
    if (!matched) throw new AppError('学号或密码错误', 401);
    if (user.status !== 1) throw new AppError('账号已被禁用，请联系管理员', 403);

    const token = signToken({ id: user.id, role: user.role, name: user.name });
    ok(res, {
      token,
      user: {
        id: user.id,
        student_no: user.student_no,
        name: user.name,
        role: user.role,
        college: user.college,
        avatar: user.avatar,
        phone: maskPhone(user.phone)   // 个人信息脱敏返回
      }
    }, '登录成功');
  } catch (e) { next(e); }
}

/** POST /api/auth/register 学生注册 */
async function register(req, res, next) {
  try {
    const studentNo = sanitizeText(req.body.student_no);
    const name = sanitizeText(req.body.name);
    const password = String(req.body.password || '');
    const college = sanitizeText(req.body.college);
    const phone = sanitizeText(req.body.phone);

    if (!/^\d{6,20}$/.test(studentNo)) throw new AppError('学号格式不正确（6-20 位数字）', 400);
    if (name.length < 2 || name.length > 20) throw new AppError('姓名长度需在 2-20 字之间', 400);
    if (password.length < 6) throw new AppError('密码至少 6 位', 400);
    if (phone && !/^1\d{10}$/.test(phone)) throw new AppError('手机号格式不正确', 400);

    const exists = await db.get('SELECT id FROM users WHERE student_no = ?', [studentNo]);
    if (exists) throw new AppError('该学号已注册', 409);

    const hash = await bcrypt.hash(password, 10);
    const r = await db.run(
      `INSERT INTO users (student_no, name, password_hash, role, phone, college, status, created_at)
       VALUES (?, ?, ?, 'student', ?, ?, 1, ?)`,
      [studentNo, name, hash, phone, college, now()]
    );

    const token = signToken({ id: r.insertId, role: 'student', name });
    ok(res, { token, user: { id: r.insertId, student_no: studentNo, name, role: 'student' } }, '注册成功');
  } catch (e) { next(e); }
}

/** GET /api/auth/me 当前登录用户 */
async function me(req, res, next) {
  try {
    const user = await db.get(
      'SELECT id, student_no, name, role, phone, college, avatar, created_at FROM users WHERE id = ?',
      [req.user.id]
    );
    if (!user) throw new AppError('用户不存在', 404);
    ok(res, { ...user, phone: maskPhone(user.phone) });
  } catch (e) { next(e); }
}

/** PUT /api/auth/password 修改密码 */
async function changePassword(req, res, next) {
  try {
    const oldPwd = String(req.body.old_password || '');
    const newPwd = String(req.body.new_password || '');
    if (newPwd.length < 6) throw new AppError('新密码至少 6 位', 400);

    const user = await db.get('SELECT password_hash FROM users WHERE id = ?', [req.user.id]);
    if (!user) throw new AppError('用户不存在', 404);
    const matched = await bcrypt.compare(oldPwd, user.password_hash);
    if (!matched) throw new AppError('原密码错误', 400);

    const hash = await bcrypt.hash(newPwd, 10);
    await db.run('UPDATE users SET password_hash = ? WHERE id = ?', [hash, req.user.id]);
    ok(res, null, '密码修改成功');
  } catch (e) { next(e); }
}

module.exports = { login, register, me, changePassword };