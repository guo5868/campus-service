-- 校园服务小程序 · SQLite 建表脚本
-- 表结构说明见《需求与设计说明书》第 4 章

-- 用户表：学生与管理员共用，用 role 区分
CREATE TABLE IF NOT EXISTS users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  student_no    TEXT    NOT NULL UNIQUE,              -- 学号，登录账号
  name          TEXT    NOT NULL,                     -- 姓名
  password_hash TEXT    NOT NULL,                     -- bcrypt 哈希，绝不返回前端
  role          TEXT    NOT NULL DEFAULT 'student',   -- student / admin
  phone         TEXT,                                 -- 手机号，列表接口需脱敏
  college       TEXT,                                 -- 学院
  avatar        TEXT,                                 -- 头像地址
  status        INTEGER NOT NULL DEFAULT 1,           -- 1 正常 / 0 禁用
  created_at    TEXT    NOT NULL
);

-- 失物招领表：type 区分「我捡到了」和「我丢了」
CREATE TABLE IF NOT EXISTS lost_items (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id     INTEGER NOT NULL,
  type        TEXT    NOT NULL,                       -- found 招领 / lost 寻物
  title       TEXT    NOT NULL,
  category    TEXT    NOT NULL,                       -- 证件/电子产品/钥匙/书籍/其他
  place       TEXT    NOT NULL,                       -- 地点
  happen_time TEXT    NOT NULL,                       -- 拾获/丢失时间
  description TEXT,
  contact     TEXT,                                   -- 联系方式，对外脱敏
  image       TEXT,
  status      TEXT    NOT NULL DEFAULT 'open',        -- open 待认领 / closed 已认领
  views       INTEGER NOT NULL DEFAULT 0,
  created_at  TEXT    NOT NULL,
  updated_at  TEXT    NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 活动表
CREATE TABLE IF NOT EXISTS activities (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  title           TEXT    NOT NULL,
  cover           TEXT,
  category        TEXT    NOT NULL,                   -- 讲座/志愿/文体/社团
  place           TEXT    NOT NULL,
  start_time      TEXT    NOT NULL,
  end_time        TEXT    NOT NULL,
  signup_deadline TEXT    NOT NULL,
  capacity        INTEGER NOT NULL DEFAULT 50,        -- 名额上限
  description     TEXT,
  status          TEXT    NOT NULL DEFAULT 'published', -- draft/published/finished
  created_at      TEXT    NOT NULL
);

-- 活动报名表：同一用户同一活动只允许一条有效记录
CREATE TABLE IF NOT EXISTS signups (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  activity_id INTEGER NOT NULL,
  user_id     INTEGER NOT NULL,
  remark      TEXT,
  status      TEXT    NOT NULL DEFAULT 'signed',      -- signed 已报名 / canceled 已取消
  created_at  TEXT    NOT NULL,
  UNIQUE (activity_id, user_id),
  FOREIGN KEY (activity_id) REFERENCES activities(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 课表表：按班级 + 星期 + 节次查询
CREATE TABLE IF NOT EXISTS courses (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  class_name    TEXT    NOT NULL,                     -- 班级，如 数媒2401
  course_name   TEXT    NOT NULL,
  teacher       TEXT,
  place         TEXT,
  weekday       INTEGER NOT NULL,                     -- 1-7
  section_start INTEGER NOT NULL,                     -- 开始节次
  section_end   INTEGER NOT NULL,                     -- 结束节次
  week_start    INTEGER NOT NULL DEFAULT 1,           -- 起始周
  week_end      INTEGER NOT NULL DEFAULT 18           -- 结束周
);

-- 通知表
CREATE TABLE IF NOT EXISTS notices (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  title      TEXT NOT NULL,
  content    TEXT NOT NULL,
  type       TEXT NOT NULL DEFAULT 'system',          -- system / activity / lost
  created_at TEXT NOT NULL
);

-- 索引：列表页高频筛选字段
CREATE INDEX IF NOT EXISTS idx_lost_type_status ON lost_items (type, status);
CREATE INDEX IF NOT EXISTS idx_lost_created ON lost_items (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_signup_activity ON signups (activity_id, status);
CREATE INDEX IF NOT EXISTS idx_signup_user ON signups (user_id, status);
CREATE INDEX IF NOT EXISTS idx_course_class ON courses (class_name, weekday);