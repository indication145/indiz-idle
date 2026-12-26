// ทดสอบประกาศ SSR (indiz_shout) ใน setup.sql กับ PostgreSQL ทดลอง:  PG_URL=postgres://... node --test supabase/shout.test.js  ห้ามชี้ไปโปรเจกต์จริง
const test = require('node:test'), A = require('node:assert'), { execFileSync } = require('child_process'), { newSave } = require('../game/core.js'), login = require('./login.js'), { PG_URL } = process.env, o = { skip: !PG_URL && 'ไม่ได้ตั้ง PG_URL' };
const sql = q => execFileSync('psql', [PG_URL, '-v', 'ON_ERROR_STOP=1', '-qAtc', q], { encoding: 'utf8', stdio: 'pipe' }).trim(), mail = n => `shout${n}${process.pid}@example.com`;
const enter = n => JSON.parse(sql(login(mail(n)))).token, H = { circe: { lv: 1, star: 1, dup: 1 }, selene: { lv: 1, star: 1, dup: 0 } };
const put = (token, pulls, more) => JSON.parse(sql(`set role anon; select public.indiz_save('${token}', '${JSON.stringify({ ...newSave(), heroes: H, pulls, ...more })}')`)).shout;
const shout = (token, l) => JSON.parse(sql(`set role anon; select public.indiz_shout('${token}', '${JSON.stringify(l)}')`)).ok;
test('คนอื่นเห็นชื่อและฮีโร่ ไม่เห็นอีเมล ตัวเองไม่ได้รับซ้ำ สุ่มครั้งเดียวประกาศได้ครั้งเดียว', o, () => {
  const a = enter('a'), b = enter('b'); put(a, 30, { name: 'Aname' }); put(b, 10);
  A.equal(shout(a, ['circe', 'circe', 'selene']), true); A.equal(shout(a, ['circe', 'selene']), false);
  const l = put(b, 10).filter(x => x.name === 'Aname'); A.equal(l.length, 1); A.deepEqual(Object.keys(l[0]).sort(), ['heroes', 'id', 'me', 'name', 'star']); A.equal(l[0].star, 0); A.deepEqual(l[0].heroes, ['circe', 'circe', 'selene']);
  A.ok(!put(a, 30, { name: 'Aname' }).some(x => x.name === 'Aname')); put(a, 40, { name: 'Aname' }); A.equal(shout(a, ['circe', 'selene']), true);
  // แอดมินซ่อนหรือระงับแล้วหายทันที เก่ากว่า 10 นาทีไม่ส่ง
  const seen = () => put(b, 10).filter(x => x.name === 'Aname').length; A.equal(seen(), 2); sql(`update indiz.members set hidden = true where email = '${mail('a')}'`); A.equal(seen(), 0); put(a, 50, { name: 'Aname' }); A.equal(shout(a, ['circe', 'selene']), false);
  sql(`update indiz.members set hidden = false where email = '${mail('a')}'`); A.equal(seen(), 2); sql(`update indiz.shout set at = now() - interval '11 minutes' where email = '${mail('a')}'`); A.equal(seen(), 0);
  for (const n of 'ab') sql(`select indiz.remove('${mail(n)}')`); A.equal(sql(`select count(*) from indiz.shout where email = '${mail('a')}'`), '0');
});
test('ข้อมูลผิด ฮีโร่ที่ไม่มี token ผิด และเรียกถี่ ถูกปฏิเสธ', o, () => {
  const c = enter('c'); put(c, 20); for (const bad of [[], ['circe'], ['circe', 'nyx'], ['circe', 5], { a: 1 }, 'x', null, Array(11).fill('circe')]) A.throws(() => shout(c, bad), /ข้อมูลไม่ถูกต้อง/, JSON.stringify(bad));
  put(c, 5); A.throws(() => shout(c, ['circe', 'selene']), /ข้อมูลไม่ถูกต้อง/); A.throws(() => shout('nope', ['circe', 'selene']), /เครื่องอื่น/);
  put(c, 20); sql(`insert into indiz.hits values ('shout:${mail('c')}', 20, now() + interval '5 minutes') on conflict (k) do update set n = 20`); A.throws(() => shout(c, ['circe', 'selene']), /ลองบ่อยเกินไป/);
  A.throws(() => sql('set role anon; select * from indiz.shout'), /permission denied/); sql(`select indiz.remove('${mail('c')}')`);
});
test('ฮีโร่ตัวแรกถึงแดง 1 และแดง 6: ประกาศขั้นละครั้งต่อบัญชี คนที่ถึงอยู่แล้วไม่ประกาศ', o, () => {
  const D = enter('d'), E = enter('e'), F = enter('f'), name = 'Dname', st = (a, b) => ({ name, heroes: { circe: { lv: 1, star: a, dup: 0 }, selene: { lv: 1, star: b, dup: 0 } } }), seen = () => put(E, 10).filter(x => x.name === name).map(x => [x.star, x.heroes[0], x.me]);
  const own = (a, b) => put(D, 10, st(a, b)).filter(x => x.star).map(x => [x.star, x.heroes[0], x.me]);
  A.deepEqual(own(9, 9), []); A.deepEqual(own(10, 9), [[10, 'circe', true]]); A.deepEqual(own(10, 9), []); A.deepEqual(seen(), [[10, 'circe', false]]);
  A.deepEqual(own(11, 10), []); A.deepEqual(own(4, 4), []); A.deepEqual(own(10, 4), []); A.equal(seen().length, 1); // ตัวที่สอง และรีเซ็ตดาวแล้วทำใหม่ ไม่ประกาศซ้ำ
  A.deepEqual(own(10, 15), [[15, 'selene', true]]); A.deepEqual(own(15, 15), []); A.deepEqual(seen(), [[10, 'circe', false], [15, 'selene', false]]);
  // เซฟแรกของบัญชี และคนที่ถึงก่อนมีระบบ นับเงียบๆ  กระโดดถึงแดง 6 ประกาศครั้งเดียว
  A.deepEqual(put(F, 10, st(12, 1)).filter(x => x.me), []); sql(`update indiz.members set red = 0 where email = '${mail('f')}'`); A.deepEqual(put(F, 10, st(13, 1)).filter(x => x.me), []); A.equal(sql(`select red from indiz.members where email = '${mail('f')}'`), '10');
  sql(`update indiz.members set red = 0, save = jsonb_set(save, '{heroes,circe,star}', '5') where email = '${mail('f')}'`); A.deepEqual(put(F, 10, st(15, 1)).filter(x => x.me).map(x => x.star), [15]); A.deepEqual(put(F, 10, st(15, 10)).filter(x => x.me), []);
  // ข้อมูลเพี้ยนไม่ทำให้บันทึกพัง
  for (const heroes of [{ circe: 5 }, { circe: { star: 'x' } }, { 'Bad <b>': { star: 15 } }, { circe: [] }]) A.deepEqual(put(E, 10, { heroes }).filter(x => x.me), []);
  A.throws(() => sql(`set role anon; select indiz.red_star(null, '{}')`), /permission denied/); for (const n of 'def') sql(`select indiz.remove('${mail(n)}')`);
});
