/**
 * 校园服务小程序 · 后端入口
 * 分层：app.js（入口与中间件）→ routes（路由）→ controllers（业务）→ db（数据访问）
 */
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const routes = require('./routes');
const { notFound, errorHandler } = require('./middleware/errorHandler');
const { createLimiter } = require('./middleware/rateLimit');

const app = express();
const PORT = Number(process.env.PORT || 3000);

// 信任代理，便于限流取到真实 IP（部署到 Nginx 后面时需要）
app.set('trust proxy', 1);
app.disable('x-powered-by');   // 不暴露服务端框架版本

// 基础安全响应头（不引第三方依赖，答辩时好讲）
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'no-referrer');
  next();
});

// 跨域：只放行本机开发端口（PC 5173 / H5 8080）
app.use(cors({
  origin: ['http://localhost:5173', 'http://127.0.0.1:5173', 'http://localhost:8080', 'http://127.0.0.1:8080'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS']
}));

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// H5 发行版静态托管：HBuilderX「发行 → 网站」产物落在 uni/unpackage/dist/build/web，
// 放到限流中间件之前，避免一次加载几十个静态文件触发 429。
const WEB_DIST = path.resolve(__dirname, '../../uni/unpackage/dist/build/web');
if (fs.existsSync(WEB_DIST)) {
  app.use(express.static(WEB_DIST, { maxAge: '1h' }));
}

// 全局限流：同一 IP 每分钟最多 60 次（实验十一要求）
app.use(createLimiter({ windowMs: 60 * 1000, max: 60, keyPrefix: 'global' }));

// 静态资源（上传的图片）
app.use('/uploads', express.static(path.resolve(__dirname, '../uploads'), { maxAge: '7d' }));

app.get('/api/health', (req, res) => {
  res.json({ code: 200, message: 'ok', data: { service: 'campus-service-server', time: new Date().toISOString() } });
});

app.use('/api', routes);

app.use(notFound);
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`[campus-service] 服务已启动: http://localhost:${PORT}`);
  console.log(`[campus-service] 健康检查: http://localhost:${PORT}/api/health`);
  if (fs.existsSync(WEB_DIST)) {
    console.log(`[campus-service] H5 发行版: http://localhost:${PORT}/`);
  }
});

module.exports = app;