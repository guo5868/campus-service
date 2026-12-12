/**
 * 简易限流中间件（内存滑动窗口）
 * 目的：满足作业「有基础限流」要求，防止登录爆破与接口刷量
 * 生产可换 express-rate-limit + Redis，这里不引入额外依赖，便于答辩讲解
 */
const buckets = new Map();

function createLimiter({ windowMs = 60 * 1000, max = 60, keyPrefix = 'default' } = {}) {
  return function rateLimiter(req, res, next) {
    const ip = req.ip || req.connection.remoteAddress || 'unknown';
    const key = `${keyPrefix}:${ip}`;
    const nowTs = Date.now();

    let bucket = buckets.get(key);
    if (!bucket || nowTs - bucket.start > windowMs) {
      bucket = { start: nowTs, count: 0 };
      buckets.set(key, bucket);
    }
    bucket.count += 1;

    // 定期清理，避免内存无限增长
    if (buckets.size > 5000) {
      for (const [k, v] of buckets) {
        if (nowTs - v.start > windowMs) buckets.delete(k);
      }
    }

    const remaining = Math.max(0, max - bucket.count);
    res.setHeader('X-RateLimit-Limit', String(max));
    res.setHeader('X-RateLimit-Remaining', String(remaining));

    if (bucket.count > max) {
      res.setHeader('Retry-After', String(Math.ceil((windowMs - (nowTs - bucket.start)) / 1000)));
      return res.status(429).json({ code: 42900, message: '请求过于频繁，请稍后再试' });
    }
    next();
  };
}

module.exports = { createLimiter };