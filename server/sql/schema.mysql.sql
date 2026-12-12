-- 校园服务小程序 · MySQL 8 建表脚本
-- 与 sqlite 版字段一一对应，仅方言差异（AUTO_INCREMENT / ENGINE / utf8mb4）
-- 使用：mysql -u root -p < schema.mysql.sql

CREATE DATABASE IF NOT EXISTS campus_service
  DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;
USE campus_service;

CREATE TABLE IF NOT EXISTS users (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  student_no    VARCHAR(20)  NOT NULL UNIQUE COMMENT '学号',
  name          VARCHAR(50)  NOT NULL COMMENT '姓名',
  password_hash VARCHAR(100) NOT NULL COMMENT 'bcrypt 哈希',
  role          ENUM('student','admin') NOT NULL DEFAULT 'student',
  phone         VARCHAR(20)  DEFAULT NULL COMMENT '手机号（需脱敏）',
  college       VARCHAR(50)  DEFAULT NULL,
  avatar        VARCHAR(255) DEFAULT NULL,
  status        TINYINT      NOT NULL DEFAULT 1,
  created_at    DATETIME     NOT NULL,
  KEY idx_users_role (role)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户表';

CREATE TABLE IF NOT EXISTS lost_items (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id     INT UNSIGNED NOT NULL,
  type        ENUM('found','lost') NOT NULL,
  title       VARCHAR(100) NOT NULL,
  category    VARCHAR(20)  NOT NULL,
  place       VARCHAR(100) NOT NULL,
  happen_time DATETIME     NOT NULL,
  description VARCHAR(1000) DEFAULT NULL,
  contact     VARCHAR(50)  DEFAULT NULL,
  image       VARCHAR(255) DEFAULT NULL,
  status      ENUM('open','closed') NOT NULL DEFAULT 'open',
  views       INT UNSIGNED NOT NULL DEFAULT 0,
  created_at  DATETIME     NOT NULL,
  updated_at  DATETIME     NOT NULL,
  KEY idx_lost_type_status (type, status),
  KEY idx_lost_created (created_at),
  CONSTRAINT fk_lost_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='失物招领表';

CREATE TABLE IF NOT EXISTS activities (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  title           VARCHAR(100) NOT NULL,
  cover           VARCHAR(255) DEFAULT NULL,
  category        VARCHAR(20)  NOT NULL,
  place           VARCHAR(100) NOT NULL,
  start_time      DATETIME     NOT NULL,
  end_time        DATETIME     NOT NULL,
  signup_deadline DATETIME     NOT NULL,
  capacity        INT UNSIGNED NOT NULL DEFAULT 50,
  description     TEXT,
  status          ENUM('draft','published','finished') NOT NULL DEFAULT 'published',
  created_at      DATETIME     NOT NULL,
  KEY idx_act_start (start_time)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='活动表';

CREATE TABLE IF NOT EXISTS signups (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  activity_id INT UNSIGNED NOT NULL,
  user_id     INT UNSIGNED NOT NULL,
  remark      VARCHAR(200) DEFAULT NULL,
  status      ENUM('signed','canceled') NOT NULL DEFAULT 'signed',
  created_at  DATETIME     NOT NULL,
  UNIQUE KEY uk_act_user (activity_id, user_id),
  KEY idx_signup_user (user_id, status),
  CONSTRAINT fk_signup_act FOREIGN KEY (activity_id) REFERENCES activities(id) ON DELETE CASCADE,
  CONSTRAINT fk_signup_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='活动报名表';

CREATE TABLE IF NOT EXISTS courses (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  class_name    VARCHAR(50) NOT NULL,
  course_name   VARCHAR(100) NOT NULL,
  teacher       VARCHAR(50) DEFAULT NULL,
  place         VARCHAR(100) DEFAULT NULL,
  weekday       TINYINT NOT NULL,
  section_start TINYINT NOT NULL,
  section_end   TINYINT NOT NULL,
  week_start    TINYINT NOT NULL DEFAULT 1,
  week_end      TINYINT NOT NULL DEFAULT 18,
  KEY idx_course_class (class_name, weekday)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='课表';

CREATE TABLE IF NOT EXISTS notices (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  title      VARCHAR(100) NOT NULL,
  content    TEXT NOT NULL,
  type       VARCHAR(20) NOT NULL DEFAULT 'system',
  created_at DATETIME NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='通知';