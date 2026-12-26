// ทดสอบประกาศ SSR (indiz_shout) ใน setup.sql กับ PostgreSQL ทดลอง:  PG_URL=postgres://... node --test supabase/shout.test.js  ห้ามชี้ไปโปรเจกต์จริง
const test = require('node:test'), A = require('node:assert'), { execFileSync } = require('child_process'), { newSave } = require('../game/core.js'), login = require('./login.js'), { PG_URL } = process.env, o = { skip: !PG_URL && 'ไม่ได้ตั้ง PG_URL' };
const sql = q => execFileSync('psql', [PG_URL, '-v', 'ON_ERROR_STOP=1', '-qAtc', q], { encoding: 'utf8', stdio: 'pipe' }).trim(), mail = n => `shout${n}${process.pid}@example.com`;
const enter = n => JSON.parse(sql(login(mail(n)))).token, H = { circe: { lv: 1, star: 1, dup: 1 }, selene: { lv: 1, star: 1, dup: 0 } };
const put = (token, pulls, more) => JSON.parse(sql(`set role anon; select public.indiz_save('${token}', '${JSON.stringify({ ...newSave(), heroes: H, pulls, ...more })}')`)).shout;
const shout = (token, l) => JSON.parse(sql(`set role anon; select public.indiz_shout('${token}', '${JSON.stringify(l)}')`)).ok;
test('คนอื่นเห็นชื่อและฮีโร่ ไม่เห็นอีเมล ตัวเองไม่ได้รับซ้ำ สุ่มครั้งเดียวประกาศได้ครั้งเดียว', o, () => {
  const a = enter('a'), b = enter('b'); put(a, 30, { name: 'Aname' }); put(b, 10);
  A.equal(shout(a, ['circe', 'circe', 'selene']), true); A.equal(shout(a, ['circe', 'selene']), false);
  const l = put(b, 10).filter(x => x.name === 'Aname'); A.equal(l.length, 1); A.deepEqual(Object.keys(l[0]).sort(), ['heroes', 'id', 'name']); A.deepEqual(l[0].heroes, ['circe', 'circe', 'selene']);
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
