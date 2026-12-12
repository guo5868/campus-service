/**
 * 数据库访问层（适配器）
 * 说明：控制器里只调用 db.all / db.get / db.run / db.tx，
 *      底层可切换 sqlite（Node 内置）或 mysql（mysql2），SQL 使用 ? 占位符，两端通用。
 *      切换方式：.env 里改 DB_DRIVER=mysql 并配置连接参数，无需改动业务代码。
 */
require('dotenv').config();
const path = require('path');
const fs = require('fs');

const DRIVER = (process.env.DB_DRIVER || 'sqlite').toLowerCase();
const DB_FILE = path.resolve(
  __dirname,
  '../../',
  process.env.DB_FILE || './data/campus.db'
);

let impl;

if (DRIVER === 'mysql') {
  // ---------- MySQL 驱动 ----------
  const mysql = require('mysql2/promise');
  const pool = mysql.createPool({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'campus_service',
    waitForConnections: true,
    connectionLimit: 10,
    charset: 'utf8mb4',
    dateStrings: true
  });

  impl = {
    async all(sql, params = []) {
      const [rows] = await pool.query(sql, params);
      return rows;
    },
    async get(sql, params = []) {
      const [rows] = await pool.query(sql, params);
      return rows[0] || null;
    },
    async run(sql, params = []) {
      const [res] = await pool.query(sql, params);
      return { insertId: res.insertId, changes: res.affectedRows };
    },
    async tx(fn) {
      const conn = await pool.getConnection();
      try {
        await conn.beginTransaction();
        const result = await fn({
          all: async (s, p = []) => (await conn.query(s, p))[0],
          get: async (s, p = []) => (await conn.query(s, p))[0][0] || null,
          run: async (s, p = []) => {
            const [r] = await conn.query(s, p);
            return { insertId: r.insertId, changes: r.affectedRows };
          }
        });
        await conn.commit();
        return result;
      } catch (e) {
        await conn.rollback();
        throw e;
      } finally {
        conn.release();
      }
    }
  };
} else {
  // ---------- SQLite 驱动（Node 22 内置 node:sqlite，零安装依赖） ----------
  const { DatabaseSync } = require('node:sqlite');
  fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });
  const db = new DatabaseSync(DB_FILE);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');

  impl = {
    async all(sql, params = []) {
      return db.prepare(sql).all(...params);
    },
    async get(sql, params = []) {
      return db.prepare(sql).get(...params) || null;
    },
    async run(sql, params = []) {
      const r = db.prepare(sql).run(...params);
      return {
        insertId: Number(r.lastInsertRowid),
        changes: Number(r.changes)
      };
    },
    async tx(fn) {
      db.exec('BEGIN');
      try {
        const result = await fn({
          all: async (s, p = []) => db.prepare(s).all(...p),
          get: async (s, p = []) => db.prepare(s).get(...p) || null,
          run: async (s, p = []) => {
            const r = db.prepare(s).run(...p);
            return { insertId: Number(r.lastInsertRowid), changes: Number(r.changes) };
          }
        });
        db.exec('COMMIT');
        return result;
      } catch (e) {
        db.exec('ROLLBACK');
        throw e;
      }
    },
    raw: db
  };
}

module.exports = { ...impl, DRIVER, DB_FILE };