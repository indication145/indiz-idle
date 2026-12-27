// สร้าง supabase/server2.sql: ชุดตารางและฟังก์ชันของเซิร์ฟเวอร์ 2 จากไฟล์เดียวกับเซิร์ฟเวอร์ 1 (เปลี่ยน indiz เป็น indiz2)
// แก้ setup.sql arena.sql raid.sql admin.sql แล้วต้องรัน  node supabase/make_server2.js  ใหม่ และวางรัน server2.sql บน Supabase ด้วย
// แอดมินใช้รายชื่อเดียวกับเซิร์ฟเวอร์ 1 (indiz.admins)  ไม่มีผู้เล่น AI (ai.sql ไม่อยู่ในรายการ)
const fs = require('fs'), path = require('path'), FILES = ['setup', 'arena', 'raid', 'admin'], read = f => fs.readFileSync(path.join(__dirname, f), 'utf8').replace(/\r\n/g, '\n');
const make = (no = 2) => {
  const s = 'indiz' + no, body = FILES.map(f => {
    let q = read(f + '.sql').replace(/\bschema if not exists indiz\b/g, `schema if not exists ${s}`).replace(/\bschema indiz\b/g, `schema ${s}`).replace(/\bindiz\./g, s + '.').replace(/\bindiz(\\?_)/g, `${s}$1`);
    if (f === 'admin') { // รายชื่อแอดมินมีที่เดียว ตั้งและถอนที่เซิร์ฟเวอร์ 1
      q = q.replace(new RegExp(`^(create table if not exists|alter table) ${s}\\.admins .*\\n`, 'gm'), '').replace(new RegExp(`create or replace function ${s}\\.admin_(add|drop)\\([\\s\\S]*?end \\$\\$;\\n`, 'g'), '').replace(new RegExp(`\\b${s}\\.(admins|admin_add|admin_drop)\\b`, 'g'), 'indiz.$1');
    }
    return `-- ==================== ${f}.sql\n${q}`;
  }).join('\n');
  return `-- เซิร์ฟเวอร์ ${no} ของ Indiz Idle  ไฟล์นี้สร้างจาก supabase/make_server2.js ห้ามแก้เอง\n-- รัน setup.sql กับ admin.sql ของเซิร์ฟเวอร์ 1 ก่อน แล้ววางไฟล์นี้ใน SQL Editor (รันซ้ำได้)  ข้อมูลอยู่ใน schema ${s} แยกขาดจาก schema indiz\n${body}`;
};
module.exports = { make, read };
if (require.main === module) { fs.writeFileSync(path.join(__dirname, 'server2.sql'), make()); console.log('server2.sql'); }
