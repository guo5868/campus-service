/**
 * 数据库初始化：执行建表脚本
 * 用法：npm run db:init
 */
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { DRIVER, DB_FILE } = require('./index');

function run() {
  if (DRIVER === 'mysql') {
    console.log('当前为 MySQL 模式，请先执行：mysql -u root -p < sql/schema.mysql.sql');
    return;
  }
  const sqlFile = path.resolve(__dirname, '../../sql/schema.sqlite.sql');
  const sql = fs.readFileSync(sqlFile, 'utf8');
  const { DatabaseSync } = require('node:sqlite');
  const db = new DatabaseSync(DB_FILE);
  db.exec(sql);
  db.close();
  console.log(`[db:init] 建表完成 -> ${DB_FILE}`);
}

run();