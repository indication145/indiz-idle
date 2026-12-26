// ทดสอบจำนวนวันที่เล่นจริง (setup.sql และ admin.sql) กับ PostgreSQL ทดลอง:  PG_URL=postgres://... node --test supabase/days.test.js  ห้ามชี้ไปโปรเจกต์จริง
const test = require('node:test'), A = require('node:assert'), { execFileSync } = require('child_process'), { newSave } = require('../game/core.js'), login = require('./login.js'), { PG_URL } = process.env, o = { skip: !PG_URL && 'ไม่ได้ตั้ง PG_URL' };
const sql = q => execFileSync('psql', [PG_URL, '-v', 'ON_ERROR_STOP=1', '-qAtc', q], { encoding: 'utf8' }).trim(), P = 'd' + process.pid, U = '33333333-3333-3333-3333-333333333333';
const adm = (n, a) => JSON.parse(sql(`set request.uid = '${U}'; set role authenticated; select public.indiz_admin_${n}(${a})`)), days = e => +sql(`select days from indiz.members where email = '${e}'`);
test('นับวันที่เล่นจริง: วันละครั้ง ข้ามวันที่ไม่ได้เล่น และแสดงในหน้าแอดมิน', o, () => {
  sql(`insert into auth.users values ('${U}', 'days@example.com') on conflict do nothing`); sql("select indiz.admin_add('days@example.com')");
  const e = P + 'a@example.com', b = P + 'b@example.com', { token } = JSON.parse(sql(login(e))), put = () => sql(`select public.indiz_save('${token}', '${JSON.stringify({ ...newSave(), heroes: { suriyan: { lv: 1, star: 1, dup: 0 } }, best: 3, kills: 100, pulls: 40, tower: 7 })}')`);
  A.equal(days(e), 0, 'เข้าบัญชีเฉยๆ ยังไม่นับ'); put(); put(); A.equal(days(e), 1);
  sql(`update indiz.members set last_day = last_day - 4 where email = '${e}'`); put(); put(); A.equal(days(e), 2);
  sql(login(b)); const l = k => adm('list', `'${P}', '${k}', 0`).list; A.deepEqual(l('days').map(r => r.email), [e, b]); A.deepEqual(l('pulls').map(r => r.email), [e, b]);
  const r = l('seen').find(x => x.email === e); A.deepEqual([r.days, r.kills, r.pulls, r.tower], [2, 100, 40, 7]); A.equal(adm('get', `'${e}'`).days, 2);
  sql(`select indiz.remove('${e}'); select indiz.remove('${b}'); select indiz.admin_drop('days@example.com')`);
});
