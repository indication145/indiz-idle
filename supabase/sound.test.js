// ทดสอบ sound.sql กับ PostgreSQL ในเครื่อง:  PGLITE=<โฟลเดอร์>/node_modules/@electric-sql/pglite node --test supabase/sound.test.js
const test = require('node:test'), A = require('node:assert'), fs = require('fs'), path = require('path'), { pathToFileURL } = require('url'), { PGLITE } = process.env;
test('เลือกเสียง: เฉพาะแอดมินอ่านกุญแจและเลือกได้', { skip: !PGLITE && 'ไม่ได้ตั้ง PGLITE' }, async () => {
  const { PGlite } = await import(pathToFileURL(path.join(path.resolve(PGLITE), 'dist/index.js'))), db = new PGlite(), read = f => fs.readFileSync(path.join(__dirname, f), 'utf8');
  await db.exec(`create role anon; create role authenticated; create role service_role; create schema auth; grant usage on schema auth to anon, authenticated; create table auth.users (id uuid primary key, email text); create table auth.identities (user_id uuid, provider text, identity_data jsonb, last_sign_in_at timestamptz);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('t.uid', true), '')::uuid $$; create function auth.jwt() returns jsonb language sql as $$ select '{}'::jsonb $$; alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;`);
  for (const f of ['setup.sql', 'arena.sql', 'raid.sql', 'admin.sql', 'sound.sql', 'sound.sql']) await db.exec(read(f));
  const gm = '00000000-0000-0000-0000-000000000001', z = '00000000-0000-0000-0000-000000000002'; await db.exec(`insert into auth.users values ('${gm}', 'gm@x'), ('${z}', 'z@x'); select indiz.admin_add('gm@x')`);
  const as = async (role, uid, fn, v) => { await db.exec(`set role ${role}; set t.uid = '${uid}'`); try { return (await db.query(`select public.indiz_admin_${fn}(${v.map((_, i) => '$' + (i + 1)).join()}) r`, v)).rows[0].r; } finally { await db.exec('reset role'); } };
  const adm = (fn, ...v) => as('authenticated', gm, fn, v), no = (p, code) => A.rejects(p, e => e.code === code || A.fail(e.code + ' ' + e.message)), k = 'ab'.repeat(32);
  A.deepEqual(await adm('sounds'), { key: null, picks: {} }); await db.exec(`insert into indiz.sound_key (k) values ('${k}') on conflict (one) do update set k = excluded.k`); A.equal((await adm('sounds')).key, k);
  await adm('sound_pick', 'ui_tap', 'ui_tap_2', ''); await adm('sound_pick', 'ui_tap', 'ui_tap_3', ''); await adm('sound_pick', 'ui_win', '', ' ทุ้มกว่านี้ '); const p = (await adm('sounds')).picks; A.deepEqual([p.ui_tap.pick, p.ui_win.pick, p.ui_win.note], ['ui_tap_3', '', 'ทุ้มกว่านี้']);
  for (const v of [['', 'a', ''], ['UI TAP', 'a', ''], ['a', '<b>', ''], [null, 'a', '']]) await no(adm('sound_pick', ...v), 'PT400');
  for (const [f, ...v] of [['sounds'], ['sound_pick', 'a', 'b', '']]) { await no(as('authenticated', z, f, v), 'PT403'); await no(as('anon', '', f, v), '42501'); }
  for (const t of ['sound_key', 'sound_pick']) for (const r of ['anon', 'authenticated']) await no((async () => { await db.exec('set role ' + r); try { await db.query('select * from indiz.' + t); } finally { await db.exec('reset role'); } })(), '42501');
});
