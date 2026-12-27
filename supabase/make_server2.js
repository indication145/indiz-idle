// สร้าง supabase/server2.sql: ชุดตารางและฟังก์ชันของเซิร์ฟเวอร์ 2 จากไฟล์เดียวกับเซิร์ฟเวอร์ 1 (เปลี่ยน indiz เป็น indiz2)
// แก้ setup.sql arena.sql raid.sql admin.sql friend.sql แล้วต้องรัน  node supabase/make_server2.js  ใหม่ และวางรัน server2.sql บน Supabase ด้วย
// แอดมินใช้รายชื่อเดียวกับเซิร์ฟเวอร์ 1 (indiz.admins)
// ผู้เล่น AI อยู่อีกไฟล์ ai2.sql (สร้างจาก ai.sql พร้อมกัน) รายชื่อ สไตล์ และเวลาเล่นอยู่ที่ AI ด้านล่าง
const fs = require('fs'), path = require('path'), FILES = ['setup', 'arena', 'raid', 'admin', 'friend'], read = f => fs.readFileSync(path.join(__dirname, f), 'utf8').replace(/\r\n/g, '\n');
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
// [ชื่อ, สไตล์ (STYLES ใน functions/ai-play/play.mjs), เวลาเล่นต่อวัน [[เริ่มนาทีที่, นานกี่นาที]] ห้ามข้ามเที่ยงคืน]  ผู้ใช้กำหนด 2026-12-27: 10 ตัว คนละสไตล์ เล่นหนักวันละ 4-6 ชั่วโมงทุกตัว
const AI = [
  ['AI นักลุยด่าน', 'stage', [[540, 120], [840, 120], [1200, 120]]], ['AI นักไต่หอ', 'tower', [[420, 120], [780, 120], [1260, 100]]],
  ['AI เจ้าสังเวียน', 'arena', [[660, 120], [1080, 180]]], ['AI นักล่าบอส', 'raid', [[480, 120], [1140, 180]]],
  ['AI นักตีบวก', 'rune', [[600, 180], [1230, 120]]], ['AI คนรักเดียว', 'solo', [[720, 120], [960, 60], [1290, 100]]],
  ['AI นักสะสม', 'collect', [[390, 90], [900, 150], [1320, 60]]], ['AI นักออมเพชร', 'save', [[510, 120], [1020, 150]]],
  ['AI ชาวสมุทร', 'water', [[60, 120], [1110, 180]]], ['AI สายชิล', 'chill', [[780, 120], [1170, 150]]],
];
const makeAi = (no = 2, list = AI) => {
  const s = 'indiz' + no, mail = i => `'ai${i + 1}@ai.indiz'`, rows = `-- รายชื่อเริ่ม
insert into ${s}.members (email) values ${list.map((_, i) => `(${mail(i)})`).join(', ')} on conflict do nothing;
insert into ${s}.ai (email, name, style, plays) values
${list.map(([n, st, p], i) => `  (${mail(i)}, '${n}', '${st}', '${JSON.stringify(p)}')`).join(',\n')}
  on conflict (email) do update set name = excluded.name, style = excluded.style, plays = excluded.plays;
`;
  const q = read('ai.sql').replace(/-- รายชื่อเริ่ม[\s\S]*?(?=-- รายชื่อจบ)/, () => rows).replace(/\bschema indiz\b/g, `schema ${s}`).replace(/\bindiz\./g, s + '.').replace(/\bindiz_/g, s + '_')
    .replace(/'indiz-ai'/g, `'${s}-ai'`).replace("'*/10 * * * *'", "'5-59/10 * * * *'").replace("jsonb_build_object('who', a.email)", `jsonb_build_object('who', a.email, 'db', '${s}')`); // เหลื่อม 5 นาทีจากเซิร์ฟเวอร์ 1
  return `-- ผู้เล่น AI ของเซิร์ฟเวอร์ ${no}  ไฟล์นี้สร้างจาก supabase/make_server2.js ห้ามแก้เอง (รันหลัง server2.sql และต้อง deploy ai-play รุ่นที่รู้จัก db ก่อน)\n${q}`;
};
module.exports = { make, makeAi, AI, read };
if (require.main === module) { fs.writeFileSync(path.join(__dirname, 'server2.sql'), make()); fs.writeFileSync(path.join(__dirname, 'ai2.sql'), makeAi()); console.log('server2.sql ai2.sql'); }
