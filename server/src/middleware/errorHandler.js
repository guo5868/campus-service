/**
 * 统一错误处理
 * 原则：① 不把堆栈/SQL 语句返回给前端 ② 记录到服务端日志便于排查 ③ 404 走同一套格式
 */
const { AppError } = require('../utils/response');

function notFound(req, res) {
  res.status(404).json({ code: 40400, message: '接口不存在' });
}

function errorHandler(err, req, res, next) {
  const isBusinessError = err instanceof AppError;

  // 服务端日志（只落日志，不返回前端）
  console.error(`[ERROR] ${req.method} ${req.originalUrl} ->`, isBusinessError ? err.message : err);

  if (isBusinessError) {
    return res.status(err.httpStatus).json({ code: err.code, message: err.message });
  }

  // 数据库唯一键冲突给出可读提示，但不暴露表名与 SQL
  if (err && (err.code === 'SQLITE_CONSTRAINT_UNIQUE' || err.code === 'ER_DUP_ENTRY')) {
    return res.status(409).json({ code: 40900, message: '数据已存在，请勿重复提交' });
  }

  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({ code: 40001, message: '请求参数格式错误' });
  }

  return res.status(500).json({ code: 50000, message: '服务器开小差了，请稍后再试' });
}

module.exports = { notFound, errorHandler };