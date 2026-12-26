// จัดการสมาชิก CBT จากเครื่องเซิร์ฟเวอร์
//   node members.js list                 รายชื่อทั้งหมด (CSV)
//   node members.js backups <อีเมล>      ดูเซฟสำรอง
//   node members.js restore <อีเมล> <id>  กู้เซฟสำรอง (ผู้เล่นต้องใส่อีเมลเข้าใหม่)
//   node members.js delete <อีเมล>       ลบบัญชีและเซฟทั้งหมด
'use strict';
const path = require('path'), { DatabaseSync } = require('node:sqlite');
const db = new DatabaseSync(process.env.DATA_DB || path.join(process.env.DATA_DIR || path.join(__dirname, 'data'), 'orders.db'));
const [cmd, raw = '', id] = process.argv.slice(2), email = raw.trim().toLowerCase(), at = t => new Date(t).toISOString(), cell = v => `"${String(v).replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`;
if (cmd === 'list') { console.log('email,best,created,last_seen'); for (const u of db.prepare('SELECT * FROM members ORDER BY created').all()) console.log([cell(u.email), u.best, at(u.created), at(u.seen)].join()); }
else if (cmd === 'backups') for (const b of db.prepare('SELECT * FROM backups WHERE email = ? ORDER BY id').all(email)) console.log(b.id, at(b.at), 'ด่าน', JSON.parse(b.save).best, b.day ? 'รายวัน' : '');
else if (cmd === 'restore') {
  const b = db.prepare('SELECT * FROM backups WHERE email = ? AND id = ?').get(email, +id); if (!b) { console.error('ไม่พบเซฟสำรอง'); process.exit(1); }
  db.prepare('INSERT INTO backups (email, save, at) SELECT email, save, ? FROM members WHERE email = ? AND save IS NOT NULL').run(Date.now(), email);
  db.prepare('UPDATE members SET save = ?, best = ?, token = NULL WHERE email = ?').run(b.save, JSON.parse(b.save).best, email); console.log('กู้แล้ว');
} else if (cmd === 'delete') { db.prepare('DELETE FROM backups WHERE email = ?').run(email); console.log(db.prepare('DELETE FROM members WHERE email = ?').run(email).changes ? 'ลบแล้ว' : 'ไม่พบอีเมลนี้'); }
else console.log('ใช้: node members.js list | backups <อีเมล> | restore <อีเมล> <id> | delete <อีเมล>');
