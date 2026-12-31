// ทดสอบ friend.sql กับ PostgreSQL ในเครื่อง (PGlite ดูวิธีลงใน pay.test.js):  PGLITE=<โฟลเดอร์>/node_modules/@electric-sql/pglite node --test supabase/friend.test.js
const test = require('node:test'), A = require('node:assert'), fs = require('fs'), path = require('path'), { createHash } = require('crypto'), { pathToFileURL } = require('url'), { PGLITE } = process.env;
test('เพื่อน: ขอ รับ ลบ จำกัดจำนวน แยกเซิร์ฟเวอร์ และไม่มีข้อมูลลับหลุด', { skip: !PGLITE && 'ไม่ได้ตั้ง PGLITE' }, async () => {
  const { PGlite } = await import(pathToFileURL(path.join(path.resolve(PGLITE), 'dist/index.js'))), db = new PGlite(), read = f => fs.readFileSync(path.join(__dirname, f), 'utf8');
  await db.exec(`create role anon; create role authenticated; create role service_role; create schema auth; grant usage on schema auth to anon, authenticated; create table auth.users (id uuid primary key, email text); create table auth.identities (user_id uuid, provider text, identity_data jsonb, last_sign_in_at timestamptz);
    create function auth.uid() returns uuid language sql as $$ select null::uuid $$; create function auth.jwt() returns jsonb language sql as $$ select '{}'::jsonb $$; alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;`);
  const heroes = { circe: { lv: 200, star: 9 }, nyx: { lv: 5, star: 2 }, pan: { lv: 1, star: 1 } }, save = n => ({ name: n, icon: 'nyx', kills: 7, heroes, team: ['nyx'], teams: [['circe', 'nyx'], [], []], teamNo: 0, gems: 777, runes: { list: [{ id: 1, by: 'circe', at: 2, set: 'rage', c: 'blue', star: 6, lv: 15, sub: [['crit', .1234]], x: ['tough', 4] }, { id: 2, by: 'circe', at: 0, set: 'rage', star: 5, lv: 3, sub: [] }, { id: 3, by: '', at: 0, set: 'life' }] } });
  for (const f of ['setup.sql', 'arena.sql', 'raid.sql', 'admin.sql']) await db.exec(read(f));
  const add = (s, e, x = save(e[0])) => db.query(`insert into ${s}.members (email, token, save, best) values ($1, $2, $3, 50)`, [e, createHash('sha256').update('t-' + e).digest('hex'), x]);
  for (const e of ['a@x', 'b@x']) await add('indiz', e); // สมาชิกเดิมก่อนมีระบบนี้ ต้องได้รหัสด้วย
  await db.exec(read('friend.sql')); await db.exec(read('server2.sql')); for (const e of ['c@x', 'h@x', 'z@ai.indiz']) await add('indiz', e); await add('indiz2', 'a@x');
  const code = async (e, s = 'indiz') => (await db.query(`select code from ${s}.members where email = $1`, [e])).rows[0].code, before = await code('a@x'); await db.exec(read('friend.sql')); A.equal(await code('a@x'), before);
  A.equal((await db.query('select count(distinct code)::int n from indiz.members')).rows[0].n, 5); A.match(before, /^[a-z0-9]{8}$/);
  await db.exec("update indiz.members set hidden = true where email = 'h@x'");
  const call = async (e, name = '', args = [], s = 'indiz') => { await db.exec('set role anon'); try { return (await db.query(`select public.${s}_friend${name}(${['t-' + e, ...args].map((_, i) => '$' + (i + 1)).join()}) r`, ['t-' + e, ...args])).rows[0].r; } finally { await db.exec('reset role'); } };
  const [a, b, c] = [before, await code('b@x'), await code('c@x')], bad = (p, re) => A.rejects(p, re);
  let l = await call('a@x'); A.equal(l.code, a); A.deepEqual(l.more.map(m => m.code).sort(), [b, c].sort()); A.ok(!/@|777|sub|crit|1234|tough|life/.test(JSON.stringify(l))); // ไม่แนะนำคนถูกซ่อน ผู้เล่น AI และตัวเอง
  l = await call('a@x', '_ask', [' ' + b.toUpperCase()]); A.deepEqual(l.sent.map(m => m.code), [b]); A.equal(l.more.length, 1); A.equal(l.friends.length, 0);
  await bad(call('a@x', '_ask', [b]), /ส่งคำขอไปแล้ว/); await bad(call('a@x', '_ask', [a]), /ของคุณเอง/); await bad(call('a@x', '_ask', ['zzz']), /ไม่พบ/); await bad(call('a@x', '_ask', [await code('z@ai.indiz')]), /ไม่พบ/); await bad(call('a@x', '_ask', [await code('h@x')]), /ไม่พบ/); await bad(call('h@x', '_ask', [a]), /ยังเพิ่ม/);
  await bad(call('a@x', '_set', [b, true]), /ไม่พบคำขอ/); await bad(call('c@x', '_set', [a, true]), /ไม่พบคำขอ/); // รับแทนคนอื่นไม่ได้
  A.deepEqual((await call('b@x')).asks.map(m => m.code), [a]); l = await call('b@x', '_set', [a, true]); A.equal(l.asks.length, 0); const f = l.friends[0];
  A.deepEqual([f.code, f.name, f.icon, f.star, f.kills, f.best], [a, 'a', 'nyx', 2, 7, 50]); A.deepEqual(f.team, [{ id: 'circe', star: 9, lv: 200, runes: [[0, 'rage', 5, 3], [2, 'rage', 6, 15]] }, { id: 'nyx', star: 2, lv: 5, runes: [] }]);
  A.equal((await call('a@x')).friends[0].code, b); await bad(call('a@x', '_ask', [b]), /เพื่อนกันอยู่แล้ว/);
  await call('c@x', '_ask', [a]); l = await call('a@x', '_ask', [c]); A.equal(l.friends.length, 2); // ขอสวนทางกัน = เป็นเพื่อนเลย
  // ประลอง: ได้ทีมตั้งรับเฉพาะเพื่อนกัน ไม่มีอีเมลหรือเพชรติดมา
  l = await call('b@x', '_duel', [' ' + a.toUpperCase()]); A.deepEqual(l.foe.team, ['nyx']); A.deepEqual(l.foe.heroes, { nyx: { star: 2 } }); A.ok(!/@|777|gems/.test(JSON.stringify(l))); A.deepEqual((await call('a@x', '_duel', [b])).foe.team, ['nyx']);
  await bad(call('b@x', '_duel', [c]), /ไม่ได้เป็นเพื่อน/); await bad(call('a@x', '_duel', [a]), /ไม่ได้เป็นเพื่อน/); await bad(call('nobody', '_duel', [a]), /เครื่องอื่น/);
  l = await call('b@x', '_set', [a, false]); await bad(call('b@x', '_duel', [a]), /ไม่ได้เป็นเพื่อน/); A.equal(l.friends.length, 0); A.deepEqual((await call('a@x')).friends.map(m => m.code), [c]);
  await db.exec("insert into indiz.members (email, save) select 'p' || i || '@x', '{}' from generate_series(1, 30) i; insert into indiz.friends (a, b, ok) select 'p' || i || '@x', 'b@x', true from generate_series(1, 30) i"); await bad(call('b@x', '_ask', [a]), /เต็ม 30/); await bad(call('a@x', '_ask', [b]).then(() => call('b@x', '_set', [a, true])), /เต็ม 30/);
  await db.exec("update indiz.members set banned = 'x' where email = 'c@x'"); A.equal((await call('a@x')).friends.length, 0); await bad(call('nobody'), /เครื่องอื่น/);
  l = await call('a@x', '', [], 'indiz2'); A.deepEqual([l.friends.length, l.sent.length, l.more.length], [0, 0, 0]); A.equal(l.code, await code('a@x', 'indiz2')); await bad(call('a@x', '_ask', [b], 'indiz2'), /ไม่พบ/);
  await db.exec('set role anon'); await bad(db.query('select * from indiz.friends'), /permission/); await bad(db.query("select indiz.friend_list('a@x')"), /permission/); await db.exec('reset role'); await db.exec("delete from indiz.members where email = 'a@x'");
});
