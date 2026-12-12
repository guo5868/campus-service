/**
 * 鉴权中间件
 * - authRequired：必须登录
 * - adminOnly：必须管理员（配合 authRequired 使用，实现「关键接口鉴权」与「越权防护」）
 * - optionalAuth：登录了就带上用户信息，没登录也放行（详情页游客可看）
 */
const jwt = require('jsonwebtoken');
const { fail } = require('../utils/response');

const SECRET = process.env.JWT_SECRET || 'campus-service-dev-secret';
const EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

function signToken(payload) {
  return jwt.sign(payload, SECRET, { expiresIn: EXPIRES_IN });
}

function readToken(req) {
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) return header.slice(7).trim();
  return null;
}

function authRequired(req, res, next) {
  const token = readToken(req);
  if (!token) return fail(res, '未登录或登录已过期', 401);
  try {
    const user = jwt.verify(token, SECRET);
    req.user = { id: user.id, role: user.role, name: user.name };
    next();
  } catch (e) {
    return fail(res, '未登录或登录已过期', 401);
  }
}

function optionalAuth(req, res, next) {
  const token = readToken(req);
  if (token) {
    try {
      const user = jwt.verify(token, SECRET);
      req.user = { id: user.id, role: user.role, name: user.name };
    } catch (e) {
      req.user = null;
    }
  }
  next();
}

function adminOnly(req, res, next) {
  if (!req.user) return fail(res, '未登录或登录已过期', 401);
  if (req.user.role !== 'admin') return fail(res, '无权限访问该资源', 403);
  next();
}

module.exports = { signToken, authRequired, optionalAuth, adminOnly };