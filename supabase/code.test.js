// ทดสอบ code.sql กับ PostgreSQL ในเครื่อง (PGlite ดูวิธีลงใน pay.test.js):  PGLITE=<โฟลเดอร์>/node_modules/@electric-sql/pglite node --test supabase/code.test.js
const test = require('node:test'), A = require('node:assert'), fs = require('fs'), path = require('path'), { createHash } = require('crypto'), { pathToFileURL } = require('url'), Core = require('../game/core.js'), { PGLITE } = process.env;
test('ไอเทมโค้ด: สร้าง ใช้ จำกัดคน หมดเวลา ปิด และสิทธิ์', { skip: !PGLITE && 'ไม่ได้ตั้ง PGLITE' }, async () => {
  const { PGlite } = await import(pathToFileURL(path.join(path.resolve(PGLITE), 'dist/index.js'))), db = new PGlite(), read = f => fs.readFileSync(path.join(__dirname, f), 'utf8');
  await db.exec(`create role anon; create role authenticated; create role service_role; create schema auth; grant usage on schema auth to anon, authenticated; create table auth.users (id uuid primary key, email text); create table auth.identities (user_id uuid, provider text, identity_data jsonb, last_sign_in_at timestamptz);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('t.uid', true), '')::uuid $$; create function auth.jwt() returns jsonb language sql as $$ select '{}'::jsonb $$; alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;`);
  for (const f of ['setup.sql', 'arena.sql', 'raid.sql', 'admin.sql', 'friend.sql', 'code.sql', 'code.sql', 'server2.sql', 'server2.sql']) await db.exec(read(f));
  const gm = '00000000-0000-0000-0000-000000000001', z = '00000000-0000-0000-0000-000000000002'; await db.exec(`insert into auth.users values ('${gm}', 'gm@x'), ('${z}', 'z@x'); select indiz.admin_add('gm@x')`);
  for (const s of ['indiz', 'indiz2']) for (const e of ['a', 'b', 'c']) await db.query(`insert into ${s}.members (email, token, save) values ($1, $2, $3)`, [e + '@x', createHash('sha256').update(s + e).digest('hex'), { name: e }]);
  const as = async (role, uid, fn, v) => { await db.exec(`set role ${role}; set t.uid = '${uid}'`); try { return (await db.query(`select public.${fn}(${v.map((_, i) => '$' + (i + 1)).join()}) r`, v)).rows[0].r; } finally { await db.exec('reset role'); } };
  const adm = (fn, ...v) => as('authenticated', gm, 'indiz_admin_' + fn, v), use = (e, c, s = 'indiz') => as('anon', '', s + '_code', [s + e, c]), no = (p, code) => A.rejects(p, e => e.code === code || A.fail(e.code + ' ' + e.message));
  let k = 0; const mk = (o = {}) => adm('code_new', o.ops || { add: { gems: 500, ticket: 3 } }, o.title || '', o.note || '', o.key || 'key-number-' + k++, o.code || '', o.n ?? 1, o.top ?? 1, o.days ?? 30), one = async sql => (await db.query(sql)).rows[0];
  // โค้ดเดียวหลายคน: ตั้งชื่อเอง พิมพ์เล็กมีขีดเว้นวรรคได้ คนละครั้ง ครบแล้วหยุด
  A.deepEqual(await mk({ code: 'friend-99', top: 2, title: 'ให้เพื่อน', note: 'ขอบคุณ', key: 'same-key-1' }), { codes: ['FRIEND99'] }); A.deepEqual(await mk({ code: 'other', key: 'same-key-1' }), { codes: ['FRIEND99'], again: true }); await no(mk({ code: 'FRIEND99' }), 'PT409');
  A.deepEqual(await use('a', ' friend 99 '), { ok: true }); A.deepEqual(await use('a', 'FRIEND99'), { ok: true }, 'คำตอบหายแล้วกดใหม่: ของยังรออยู่ในกล่อง'); A.equal((await one('select used from indiz.codes')).used, 1); A.ok((await use('b', 'FRIEND99')).ok); A.match((await use('c', 'FRIEND99')).error, /ครบแล้ว/);
  A.equal((await one("select count(*)::int n from indiz.mail")).n, 2);
  // ของมากับการซิงก์ แล้วเกมกดรับได้จริง
  const s = Core.newSave(); s.heroes = { nyx: { lv: 1, star: 1, dup: 0 } }; const r = await as('anon', '', 'indiz_save', ['indiza', s]), g = new Core.Game(s), was = [g.s.gems, g.s.ticket]; A.equal(r.mail.length, 1); A.deepEqual([r.mail[0].title, r.mail[0].note, r.mail[0].kind], ['ให้เพื่อน', 'ขอบคุณ', 'gift']);
  g.putMail(r.mail); A.ok(g.claimMail(r.mail[0].id)); A.deepEqual([g.s.gems - was[0], g.s.ticket - was[1]], [500, 3]);
  await as('anon', '', 'indiz_save', ['indiza', g.s]); A.match((await use('a', 'FRIEND99')).error, /ไปแล้ว/, 'รับของแล้วจึงขึ้นว่าใช้ไปแล้ว'); A.equal((await one("select count(*)::int n from indiz.mail where email = 'a@x'")).n, 1);
  // หลายโค้ด โค้ดละคน: ไม่ซ้ำกัน บัญชีหนึ่งใช้ได้ชุดละ 1 โค้ด
  const { codes } = await mk({ n: 200, key: 'batch-key-1' }); A.equal(new Set(codes).size, 200); for (const c of codes) A.match(c, /^[A-HJKMNP-Z2-9]{10}$/); A.ok((await use('a', codes[0])).ok); A.match((await use('a', codes[1])).error, /ไปแล้ว/); A.match((await use('b', codes[0])).error, /ครบแล้ว/); A.ok((await use('b', codes[1])).ok);
  // หมดเวลา ปิด เปิดใหม่ ไม่จำกัดคน
  await mk({ code: 'OLD1' }); await db.exec("update indiz.codes set until = now() - interval '1 minute' where code = 'OLD1'"); A.match((await use('a', 'OLD1')).error, /หมดเวลา/);
  await mk({ code: 'FREE', top: 0, days: 0, key: 'free-key-1' }); await adm('code_off', 'free-key-1', true); A.match((await use('a', 'FREE')).error, /ไม่พบ/); await adm('code_off', 'free-key-1', false); for (const e of ['a', 'b', 'c']) A.ok((await use(e, 'FREE')).ok); A.equal((await one("select until from indiz.codes where code = 'FREE'")).until, null);
  // ค่าที่ห้าม
  for (const o of [{ ops: { set: { gems: 1 } } }, { ops: { add: { gems: -1 } } }, { ops: { add: { gems: 0 } } }, { ops: {} }, { n: 0 }, { n: 201 }, { top: -1 }, { days: 366 }, { code: 'ABC' }, { code: 'โค้ดไทย' }, { code: 'TWOCODES', n: 2 }, { key: 'x' }]) await no(mk(o), 'PT400');
  // หน้าแอดมิน: รายการ คนที่ใช้ บันทึก
  const l = (await adm('codes', 0)).list, b = l.find(x => x.grp === 'batch-key-1'); A.deepEqual([b.n, +b.used, b.top, b.off, b.ops], [200, 2, 1, false, { add: { gems: 500, ticket: 3 } }]); const see = await adm('code_see', 'batch-key-1'); A.equal(see.codes.length, 200); A.deepEqual(see.uses.map(u => u.email).sort(), ['a@x', 'b@x']);
  A.deepEqual((await adm('log', 0)).list.map(x => x.act).filter(x => x !== 'code_new').sort(), ['code_off', 'code_on']);
  // สิทธิ์ และแยกเซิร์ฟเวอร์
  for (const [f, ...v] of [['codes', 0], ['code_see', 'x'], ['code_off', 'free-key-1', true], ['code_new', { add: { gems: 1 } }, '', '', 'hack-key-1', '', 1, 1, 1]]) { await no(as('authenticated', z, 'indiz_admin_' + f, v), 'PT403'); await no(as('anon', '', 'indiz_admin_' + f, v), '42501'); await no(as('anon', '', 'indiz2_admin_' + f, v), '42501'); }
  await no(use('zzz', 'FREE'), 'PT401'); await no((async () => { await db.exec('set role anon'); try { await db.query('select * from indiz.codes'); } finally { await db.exec('reset role'); } })(), '42501'); A.match((await use('a', 'FREE', 'indiz2')).error, /ไม่พบ/);
  await as('authenticated', gm, 'indiz2_admin_code_new', [{ add: { gems: 1 } }, '', '', 'two-key-1', 'ONLY2', 1, 1, 0]); A.ok((await use('a', 'ONLY2', 'indiz2')).ok); A.match((await use('c', 'ONLY2')).error, /ไม่พบ/);
  // เดาโค้ดรัว: นับครั้งที่ผิดจริง
  await db.exec('delete from indiz.hits'); for (let i = 0; i < 20; i++) A.ok((await use('c', 'GUESS' + i)).error); await no(use('c', 'GUESS'), 'PT429');
});
