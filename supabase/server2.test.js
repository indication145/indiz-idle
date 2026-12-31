// ทดสอบว่าเซิร์ฟเวอร์ 2 แยกจากเซิร์ฟเวอร์ 1 กับ PostgreSQL ทดลอง (ต้องรัน setup arena raid admin และ server2.sql ก่อน):  PG_URL=postgres://... node --test supabase/server2.test.js  ห้ามชี้ไปโปรเจกต์จริง
const test = require('node:test'), A = require('node:assert'), { execFileSync } = require('child_process'), { newSave } = require('../game/core.js'), login = require('./login.js'), { PG_URL } = process.env, o = { skip: !PG_URL && 'ไม่ได้ตั้ง PG_URL' };
const sql = q => execFileSync('psql', [PG_URL, '-v', 'ON_ERROR_STOP=1', '-qAtc', q], { encoding: 'utf8', stdio: 'pipe' }).trim(), mail = n => `two${n}${process.pid}@example.com`;
const enter = (db, n) => JSON.parse(sql(login(mail(n)).replace('public.indiz_', `public.${db}_`)).split('\n').pop()), rpc = (db, f, a) => JSON.parse(sql(`set role anon; select public.${db}_${f}(${a})`).split('\n').pop());
const put = (db, token, best) => rpc(db, 'save', `'${token}', '${JSON.stringify({ ...newSave(), heroes: { circe: { lv: 1, star: 1, dup: 0 } }, best, stage: best })}'`), best = (db, n) => sql(`select best from ${db}.members where email = '${mail(n)}'`);
test('บัญชีเดียวกัน เซฟคนละชุด เข้าอีกเซิร์ฟเวอร์ไม่หลุดจากเดิม ใช้ token ข้ามไม่ได้', o, () => {
  const a = enter('indiz', 'a'); put('indiz', a.token, 60); const b = enter('indiz2', 'a'); A.equal(b.isNew, true); A.equal(b.save, null); put('indiz2', b.token, 7);
  A.equal(best('indiz', 'a'), '60'); A.equal(best('indiz2', 'a'), '7'); put('indiz', a.token, 61); A.equal(enter('indiz2', 'a').save.best, 7); A.equal(best('indiz', 'a'), '61');
  A.throws(() => put('indiz2', a.token, 9)); A.throws(() => put('indiz', b.token, 9)); A.equal(best('indiz', 'a'), '61');
});
test('อันดับ อารีน่า บอสโลก และการลบบัญชีแยกกัน', o, () => {
  const a = enter('indiz', 'b'), b = enter('indiz2', 'c'); put('indiz', a.token, 90001); put('indiz2', b.token, 90002); const top = (db, t) => rpc(db, 'map', `'${t}', null`).list.map(p => p.best);
  A.ok(top('indiz', a.token).includes(90001) && !top('indiz', a.token).includes(90002)); A.ok(top('indiz2', b.token).includes(90002) && !top('indiz2', b.token).includes(90001));
  const total = db => sql(`select coalesce(sum(total), 0) from ${db}.raid`), before = total('indiz'), judge = (n, a) => JSON.parse(sql(`set role service_role; select public.indiz2_${n}(${a})`)), q = judge('raid_fight', `'${b.token}'`); judge('raid_end', `'${b.token}', '${q.match}', 5000`); A.equal(total('indiz'), before); A.ok(+total('indiz2') >= 5000); rpc('indiz2', 'arena', `'${b.token}'`); A.equal(sql(`select count(*) from indiz.arena where email = '${mail('c')}'`), '0');
  enter('indiz2', 'b'); sql(`select indiz2.remove('${mail('b')}')`); A.equal(best('indiz', 'b'), '90001'); A.equal(best('indiz2', 'b'), '');
});
test('แอดมินชุดเดียวใช้ได้ทั้งสองเซิร์ฟเวอร์ แต่จดหมายส่งแยกกัน', o, () => {
  const id = `md5('${mail('adm')}')::uuid`, as = q => sql(`do $x$ begin perform set_config('request.uid', (${id})::text, false); end $x$; set role authenticated; ${q}`); sql(`insert into auth.users (id, email) values (${id}, '${mail('adm')}')`);
  A.throws(() => as('select public.indiz2_admin_me()')); sql(`select indiz.admin_add('${mail('adm')}')`); A.ok(as('select public.indiz2_admin_me()')); const a = enter('indiz', 'd'), b = enter('indiz2', 'd');
  put('indiz', a.token, 2); put('indiz2', b.token, 2); as(`select public.indiz2_admin_send('${mail('d')}', '{"add":{"gems":5}}', 'x', '${mail('key')}')`); A.equal(put('indiz', a.token, 2).mail.length, 0); A.equal(put('indiz2', b.token, 2).mail.length, 1);
  sql(`select indiz.admin_drop('${mail('adm')}')`); A.throws(() => as('select public.indiz2_admin_me()'));
});
