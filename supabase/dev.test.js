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
});
