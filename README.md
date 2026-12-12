# 校园服务小程序 · 网页前端技术综合大作业

AIGC 驱动的跨平台交互应用：失物招领 + 活动报名 + 课表查询。
技术栈：Express + SQLite（适配器可切 MySQL）+ Vue3/Element Plus（PC 管理端）+ uni-app（移动端）。

## 一、目录结构

```
final-campus/
├─ server/            # Express 后端
│  ├─ src/            # app.js、controllers、routes、middleware、utils、db
│  ├─ sql/            # schema.sqlite.sql、schema.mysql.sql
│  ├─ tests/          # security-test.mjs（安全自测脚本）
│  ├─ data/           # campus.db（运行后生成）
│  └─ .env            # 端口、JWT 密钥、DB_DRIVER
├─ admin/             # PC 管理端（Vue3 + Vite + Element Plus + Pinia）
│  ├─ src/            # views、api、store、router、components
│  └─ dist/           # 生产构建产物
├─ uni/               # 移动端（HBuilderX 工程，uni-app Vue3）
│  ├─ pages/          # 10 个页面
│  ├─ static/         # 图片、tabBar 图标、音频
│  └─ utils/          # request 封装
├─ assets-src/        # 原始素材与处理脚本（图片压缩、音频转码、体积报告）
├─ docs/              # 交付文档、prompts.md、验收截图
└─ .lingma/rules      # 两端共用的编码规范（供通义灵码读取）
```

## 二、启动步骤

### 1. 后端（必须先启动）

```bash
cd server
npm install
npm run db:init     # 建表
npm run db:seed     # 写入演示数据
node src/app.js     # 监听 3000
```

健康检查：<http://127.0.0.1:3000/api/health>

数据库切换：默认 SQLite（`DB_DRIVER=sqlite`，零安装）；如需 MySQL，先执行 `sql/schema.mysql.sql`，再把 `.env` 改为 `DB_DRIVER=mysql` 并填写连接信息。

### 2. PC 管理端

```bash
cd admin
npm install
npm run dev         # http://localhost:5173
```

Vite 已配置代理：`/api`、`/uploads` → `http://127.0.0.1:3000`。

### 3. 移动端

用 HBuilderX 打开 `uni` 目录 → 运行到浏览器（H5）或微信开发者工具。
H5 预览地址为 `http://localhost:8080`，manifest.json 中已配置代理指向 3000。

## 三、演示账号

| 角色 | 账号 | 密码 |
|---|---|---|
| 管理员（学生会/辅导员） | admin | 123456 |
| 学生 | 20240101 / 20240102 / 20240103 / 20240104 | 123456 |

## 四、接口速览

- 认证：`POST /api/auth/login`、`GET /api/auth/me`、`PUT /api/auth/password`
- 失物：`GET/POST /api/lost-items`、`GET /api/lost-items/mine`、`PATCH /api/lost-items/:id/status`
- 活动：`GET /api/activities`、`POST/DELETE /api/activities/:id/signup`、`GET /api/activities/:id/signups`（管理员）
- 课表：`GET /api/courses?class_name=数媒2401`
- 用户与统计：`GET /api/users`、`GET /api/stats/overview`（管理员）
- 移动端聚合：`GET /api/mobile/home`、`/api/mobile/lost-items`、`/api/mobile/activities`

统一响应：`{ code, message, data, total }`；全局限流 60 次/分钟。

## 五、安全自测

```bash
cd server
node tests/security-test.mjs
```

覆盖 SQL 注入、XSS、越权、敏感信息、分页上限、错误信息外泄、接口限流七项，结果写入 `tests/output/security-report.json`。

> 提示：限流窗口为 1 分钟，连续运行两次脚本需间隔 60 秒，否则第二轮会被上一轮的计数影响。

## 六、交付文档（docs 目录）

1. 需求与设计说明书.docx
2. 接口自测报告.docx
3. 测试报告.docx
4. 素材来源与授权清单.docx
5. AI 使用声明.docx
6. 通义灵码使用记录表.docx
7. prompts.md（提示词记录）
8. screenshots/（管理端验收截图）

## 七、答辩提示

- 能说清 JWT 签发 → 前端 AES 加密持久化 → 路由守卫校验的完整链路。
- 能说清报名名额的并发处理：`signups(activity_id, user_id)` 唯一约束 + 报名前二次校验容量与截止时间。
- 能说清限流中间件位置（`server/src/middleware/rateLimit.js`，全局 60 次/分钟 + 登录/写操作单独窗口）。
- 素材合规：图片与语音均标注「图由 AI 生成」，开源依赖许可证见《素材来源与授权清单》第 5 节。