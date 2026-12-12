/**
 * 统一响应格式（沿用实验十一约定）
 * 成功：{ code: 200, message, data, total? }
 * 失败：{ code: 4xx/5xx, message }   一律不带堆栈
 */
const ok = (res, data = null, message = 'success', total) => {
  const body = { code: 200, message, data };
  if (total !== undefined) body.total = total;
  res.json(body);
};

const fail = (res, message = '请求失败', httpStatus = 400, code) => {
  res.status(httpStatus).json({ code: code || httpStatus, message });
};

/** 业务异常，controller 里 throw，交给 errorHandler 统一转换 */
class AppError extends Error {
  constructor(message, httpStatus = 400, code) {
    super(message);
    this.httpStatus = httpStatus;
    this.code = code || httpStatus;
  }
}

module.exports = { ok, fail, AppError };