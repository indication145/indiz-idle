// ทดสอบ dev.sql (PGlite ดูวิธีลงใน pay.test.js):  PGLITE=<โฟลเดอร์>/node_modules/@electric-sql/pglite node --test supabase/dev.test.js
const test = require('node:test'), A = require('node:assert'), fs = require('fs'), path = require('path'), { pathToFileURL } = require('url'), login = require('./login.js'), { PGLITE } = process.env;
test('เซิร์ฟเวอร์ทดสอบเข้าได้เฉพาะทีมงาน CBT เข้าได้ทุกคน', { skip: !PGLITE && 'ไม่ได้ตั้ง PGLITE' }, async () => {
  const { PGlite } = await import(pathToFileURL(path.join(path.resolve(PGLITE), 'dist/index.js'))), db = new PGlite(), read = f => fs.readFileSync(path.join(__dirname, f), 'utf8'), one = async q => (await db.query(q)).rows[0];
  await db.exec(`create role anon; create role authenticated; create role service_role; create schema auth; grant usage on schema auth to anon, authenticated; create table auth.users (id uuid primary key, email text); create table auth.identities (user_id uuid, provider text, identity_data jsonb, last_sign_in_at timestamptz);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.uid', true), '')::uuid $$; create function auth.jwt() returns jsonb language sql as $$ select '{}'::jsonb $$; alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;`);
  for (const f of ['setup.sql', 'arena.sql', 'raid.sql', 'admin.sql', 'friend.sql', 'code.sql', 'server2.sql', 'pay.sql']) await db.exec(read(f));
  const enter = async (e, s = 'indiz') => { try { const r = await db.exec(login(e).replace('public.indiz_login()', `public.${s}_login() r`)); return r.at(-1).rows[0].r; } finally { await db.exec('reset role'); } }, no = p => A.rejects(p, e => e.code === 'PT403' && /ทีมงานทดสอบ/.test(e.message) || A.fail(e.code + ' ' + e.message));
  await enter('out@x.com'); await enter('dev.one@gmail.com'); await db.exec(`update indiz.members set best = 77, save = '{"best": 77}' where email = 'out@x.com'; insert into indiz.pay_testers (email) values ('dev.one@gmail.com')`);
  await db.exec(read('dev.sql')); await db.exec(read('setup.sql')); await db.exec(read('dev.sql'));
  A.deepEqual(await one("select token, best from indiz.members where email = 'out@x.com'"), { token: null, best: 77 }); A.ok((await one("select token from indiz.members where email = 'dev.one@gmail.com'")).token);
  await no(enter('out@x.com')); await no(enter('new@x.com')); A.equal((await one("select count(*)::int n from indiz.members where email = 'new@x.com'")).n, 0);
  A.equal((await enter('devone@gmail.com')).email, 'dev.one@gmail.com'); A.equal((await enter('new@x.com', 'indiz2')).isNew, true); A.ok((await enter('out@x.com', 'indiz2')).token);
  await db.exec("update indiz.members set best = 78 where email = 'out@x.com'"); // ทีมงานแก้ช่องอื่นของคนนอกได้
  for (const r of ['anon', 'authenticated']) { await db.exec('set role ' + r); await A.rejects(db.query('select * from indiz.devs')); await db.exec('reset role'); }
  await db.exec("insert into indiz.devs (email) values ('out@x.com')"); A.equal((await enter('out@x.com')).save.best, 77);
  // หน้าทีมงานในหน้าแอดมิน
  const boss = `insert into auth.users (id, email) values (md5('boss')::uuid, 'Boss@gmail.com') on conflict do nothing`; await db.exec(boss); await db.exec("insert into indiz.admins (uid, email) values (md5('boss')::uuid, 'Boss@gmail.com'); insert into indiz.devs (email) values ('boss@gmail.com')");
  const as = async (uid, q, role = 'authenticated') => { await db.exec(`select set_config('request.uid', ${uid}, false); set role ${role}`); try { return (await one(q)).r; } finally { await db.exec('reset role'); } }, B = "md5('boss')::uuid::text", bad = (p, c) => A.rejects(p, e => e.code === c || A.fail(e.code + ' ' + e.message));
  const list = async () => (await as(B, 'select public.indiz_admin_devs() r')).list, set = (e, on) => as(B, `select public.indiz_admin_dev('${e}', ${on}) r`);
  await bad(as("md5('out@x.com')::uuid::text", 'select public.indiz_admin_devs() r'), 'PT403'); await bad(as("md5('out@x.com')::uuid::text", "select public.indiz_admin_dev('z@x.com', true) r"), 'PT403'); await bad(as(B, 'select public.indiz_admin_devs() r', 'anon'), '42501');
  const l = await list(); A.equal(l.length, 3); A.ok(l.find(d => d.email === 'boss@gmail.com').boss); A.ok(l.find(d => d.email === 'out@x.com').seen); A.ok(!JSON.stringify(l).includes('token'));
  await bad(set('ไม่ใช่อีเมล', true), 'PT400'); await bad(set('d.e.v.one@gmail.com', true), 'PT409'); await bad(set('no@x.com', false), 'PT404'); await bad(set('b.oss@gmail.com', false), 'PT403');
  await set(' New@X.com ', true); await enter('new@x.com'); await set('new@x.com', false); A.equal((await one("select token from indiz.members where email = 'new@x.com'")).token, null); await no(enter('new@x.com')); A.ok((await one("select token from indiz2.members where email = 'new@x.com'")).token);
  A.deepEqual((await db.query("select act, data->>'who' w from indiz.audit where act like 'dev%' order by id")).rows, [{ act: 'dev_add', w: 'new@x.com' }, { act: 'dev_del', w: 'new@x.com' }]);
});
