/**
 * 路由汇总
 * 分三组：/api/auth 认证、/api/* 业务（PC 端与管理端共用）、/api/mobile/* 移动端精简接口（沿用实验十一做法）
 */
const express = require('express');
const { createLimiter } = require('../middleware/rateLimit');
const { authRequired, adminOnly, optionalAuth } = require('../middleware/auth');

const authCtrl = require('../controllers/authController');
const lostCtrl = require('../controllers/lostController');
const actCtrl = require('../controllers/activityController');
const courseCtrl = require('../controllers/courseController');
const adminCtrl = require('../controllers/adminController');
const db = require('../db');
const { ok } = require('../utils/response');

const router = express.Router();

// 限流器：登录接口更严格，防止撞库；写操作单独限制
const loginLimiter = createLimiter({ windowMs: 60 * 1000, max: 10, keyPrefix: 'login' });
const writeLimiter = createLimiter({ windowMs: 60 * 1000, max: 30, keyPrefix: 'write' });

// ---------------- 认证 ----------------
router.post('/auth/login', loginLimiter, authCtrl.login);
router.post('/auth/register', loginLimiter, authCtrl.register);
router.get('/auth/me', authRequired, authCtrl.me);
router.put('/auth/password', authRequired, authCtrl.changePassword);

// ---------------- 失物招领 ----------------
router.get('/lost-items', optionalAuth, lostCtrl.list);
router.get('/lost-items/mine', authRequired, lostCtrl.mine);
router.get('/lost-items/:id', optionalAuth, lostCtrl.detail);
router.post('/lost-items', authRequired, writeLimiter, lostCtrl.create);
router.put('/lost-items/:id', authRequired, writeLimiter, lostCtrl.update);
router.patch('/lost-items/:id/status', authRequired, writeLimiter, lostCtrl.changeStatus);
router.delete('/lost-items/:id', authRequired, writeLimiter, lostCtrl.remove);

// ---------------- 活动 ----------------
router.get('/activities', optionalAuth, actCtrl.list);
router.get('/activities/mine', authRequired, actCtrl.mine);
router.get('/activities/:id', optionalAuth, actCtrl.detail);
router.get('/activities/:id/signups', authRequired, adminOnly, actCtrl.signupList);
router.post('/activities', authRequired, adminOnly, writeLimiter, actCtrl.create);
router.put('/activities/:id', authRequired, adminOnly, writeLimiter, actCtrl.update);
router.delete('/activities/:id', authRequired, adminOnly, writeLimiter, actCtrl.remove);
router.post('/activities/:id/signup', authRequired, writeLimiter, actCtrl.signup);
router.delete('/activities/:id/signup', authRequired, writeLimiter, actCtrl.cancelSignup);

// ---------------- 课表 ----------------
router.get('/courses', courseCtrl.list);
router.get('/courses/classes', courseCtrl.classes);
router.post('/courses', authRequired, adminOnly, writeLimiter, courseCtrl.create);
router.put('/courses/:id', authRequired, adminOnly, writeLimiter, courseCtrl.update);
router.delete('/courses/:id', authRequired, adminOnly, writeLimiter, courseCtrl.remove);

// ---------------- 管理端：用户 / 概览 / 通知 ----------------
router.get('/users', authRequired, adminOnly, adminCtrl.list);
router.patch('/users/:id/status', authRequired, adminOnly, writeLimiter, adminCtrl.changeStatus);
router.get('/stats/overview', authRequired, adminOnly, adminCtrl.overview);
router.get('/notices', adminCtrl.notices);
router.post('/notices', authRequired, adminOnly, writeLimiter, adminCtrl.createNotice);

// ---------------- 移动端专用精简接口 ----------------
// 移动端首页聚合：一次请求拿到轮播、通知、统计，减少小程序的请求次数
router.get('/mobile/home', async (req, res, next) => {
  try {
    const activities = await db.all(
      "SELECT id, title, cover, place, start_time FROM activities WHERE status = 'published' ORDER BY start_time ASC LIMIT 5"
    );
    const notices = await db.all('SELECT id, title, type, created_at FROM notices ORDER BY id DESC LIMIT 3');
    const lostCount = (await db.get("SELECT COUNT(*) AS c FROM lost_items WHERE status = 'open'")).c;
    const actCount = (await db.get("SELECT COUNT(*) AS c FROM activities WHERE status = 'published'")).c;
    ok(res, { activities, notices, stats: { lost: lostCount, activity: actCount } });
  } catch (e) { next(e); }
});

router.get('/mobile/lost-items', optionalAuth, lostCtrl.list);
router.get('/mobile/lost-items/:id', optionalAuth, lostCtrl.detail);
router.get('/mobile/activities', optionalAuth, actCtrl.list);
router.get('/mobile/activities/:id', optionalAuth, actCtrl.detail);

module.exports = router;