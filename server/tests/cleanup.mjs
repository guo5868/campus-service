import { DatabaseSync } from 'node:sqlite'
const db = new DatabaseSync('D:/vue-work/final-campus/server/data/campus.db')
const before = db.prepare('SELECT COUNT(*) c FROM lost_items').get().c
db.prepare("DELETE FROM lost_items WHERE title LIKE '%scriptalert%' OR description LIKE '%img src=x%'").run()
const after = db.prepare('SELECT COUNT(*) c FROM lost_items').get().c
console.log('清理前后条数:', before, '->', after)