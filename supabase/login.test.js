// ทดสอบการเข้าบัญชีด้วย Google ใน setup.sql กับ PostgreSQL ทดลอง:  PG_URL=postgres://... node --test supabase/login.test.js  ห้ามชี้ไปโปรเจกต์จริง
const test = require('node:test'), A = require('node:assert'), { execFileSync } = require('child_process'), { newSave } = require('../game/core.js'), login = require('./login.js'), { PG_URL } = process.env, o = { skip: !PG_URL && 'ไม่ได้ตั้ง PG_URL' };
const sql = q => execFileSync('psql', [PG_URL, '-v', 'ON_ERROR_STOP=1', '-qAtc', q], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim(), enter = (e, x) => JSON.parse(sql(login(e, x))), fails = (f, re) => A.throws(f, e => re.test(e.stderr)), P = 'g' + process.pid;
const save = (t, best) => sql(`set role anon; select public.indiz_save('${t}', '${JSON.stringify({ ...newSave(), heroes: { suriyan: { lv: 1, star: 1, dup: 0 } }, best, stage: best })}')`);
test('เข้าด้วย Google เท่านั้น อีเมลต้องยืนยันแล้ว', o, () => {
  const e = P + 'a@gmail.com', a = enter(e); A.equal(a.email, e); A.equal(a.isNew, true); A.match(a.token, /^[0-9a-f]{64}$/); A.ok(a.now > 1.7e12); save(a.token, 9);
  const b = enter(e.toUpperCase()); A.equal(b.email, e); A.equal(b.isNew, false); A.equal(b.save.best, 9); fails(() => save(a.token, 10), /เครื่องอื่น/); save(b.token, 10);
  fails(() => enter(P + 'b@gmail.com', { provider: 'email' }), /Google/); fails(() => enter(P + 'b@gmail.com', { verified: false }), /Google/); fails(() => sql("set role authenticated; select public.indiz_login()"), /Google/);
  fails(() => sql('set role anon; select public.indiz_login()'), /permission denied/); A.equal(sql("select count(*) from pg_proc where proname = 'indiz_join'"), '0');
});
test('Gmail ที่พิมพ์จุดต่างกันได้บัญชีเดิม อีเมลอื่นไม่ปนกัน', o, () => {
  const old = `${P}.some.one@gmail.com`; sql(`insert into indiz.members (email, save, best) values ('${old}', '{"best": 77}', 77)`); const r = enter(`${P}someone@gmail.com`); A.equal(r.email, old); A.equal(r.save.best, 77);
  sql(`insert into indiz.members (email, best) values ('${P}.x@example.com', 5)`); A.equal(enter(`${P}x@example.com`).isNew, true);
});
test('บัญชีที่ถูกระงับเข้าไม่ได้ และกันกดรัว', o, () => {
  const e = P + 'c@gmail.com'; enter(e); sql(`update indiz.members set banned = 'โกง' where email = '${e}'`); fails(() => enter(e), /ระงับ/); const f = P + 'd@gmail.com'; for (let i = 0; i < 20; i++) enter(f); fails(() => enter(f), /บ่อยเกินไป/);
});
