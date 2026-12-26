// ทดสอบเซฟสำรองรายวันใน setup.sql กับ PostgreSQL ทดลอง:  PG_URL=postgres://... node --test supabase/backup.test.js  ห้ามชี้ไปโปรเจกต์จริง
const test = require('node:test'), A = require('node:assert'), { execFileSync } = require('child_process'), { newSave } = require('../game/core.js'), { PG_URL } = process.env, o = { skip: !PG_URL && 'ไม่ได้ตั้ง PG_URL' };
const sql = q => execFileSync('psql', [PG_URL, '-v', 'ON_ERROR_STOP=1', '-qAtc', q], { encoding: 'utf8' }).trim(), e = `b${process.pid}@example.com`;
const put = (token, best) => sql(`select public.indiz_save('${token}', '${JSON.stringify({ ...newSave(), heroes: { suriyan: { lv: 1, star: 1, dup: 0 } }, best, stage: best })}')`);
const list = w => sql(`select coalesce(string_agg(save->>'best', ',' order by id), '') from indiz.backups where email = '${e}' and day is ${w} null`), back = n => sql(`update indiz.backups set day = day - ${n} where email = '${e}'`);
test('เซฟสำรองรายวัน: ดันทิ้งในวันเดียวไม่ได้ เก็บ 7 วัน กู้ได้', o, () => {
  const { token } = JSON.parse(sql(`select public.indiz_join('${e}')`)); put(token, 500); for (const n of [90, 80, 70, 60, 50, 40, 30, 20]) put(token, n);
  A.equal(list('not'), '500'); A.equal(list(''), '70,60,50,40,30');
  // เลื่อนวันของชุดเก่าถอยหลัง 100 วันก่อนแล้วค่อยขยับ เพื่อไม่ให้ชนกันระหว่างอัปเดต
  for (let i = 0; i < 6; i++) { back(100); sql(`update indiz.backups set day = day + 99 where email = '${e}'`); put(token, 600 + i); }
  A.equal(list('not'), '500,20,600,601,602,603,604');
  const id = sql(`select id from indiz.saves('${e}') where best = '500'`); A.equal(sql(`select indiz.restore('${e}', ${id})`), 'กู้แล้ว'); const j = JSON.parse(sql(`select public.indiz_join('${e}')`)); A.equal(j.save.best, 500);
  back(30); put(j.token, 700); A.equal(list('not'), '20,600,601,602,603,604,500');
  A.throws(() => execFileSync('psql', [PG_URL, '-qAtc', `set role anon; select indiz.daily('${e}')`], { stdio: 'pipe' }), /permission denied/); sql(`select indiz.remove('${e}')`);
});
