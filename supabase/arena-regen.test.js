// ทดสอบสิทธิ์อารีน่าคืนตามเวลา กับ PostgreSQL ในเครื่อง (PGlite):  PGLITE=<โฟลเดอร์>/node_modules/@electric-sql/pglite node --test supabase/arena-regen.test.js
const test = require('node:test'), A = require('node:assert'), fs = require('fs'), path = require('path'), { createHash } = require('crypto'), { pathToFileURL } = require('url'), D = require('../game/core.js').DATA.arena, { PGLITE } = process.env;
test('อารีน่า: สะสมสิทธิ์ตาม cap คืนตาม every และรันไฟล์ซ้ำไม่เสียสิทธิ์', { skip: !PGLITE && 'ไม่ได้ตั้ง PGLITE' }, async () => {
  const { PGlite } = await import(pathToFileURL(path.join(path.resolve(PGLITE), 'dist/index.js'))), db = new PGlite(), read = f => fs.readFileSync(path.join(__dirname, f), 'utf8');
  await db.exec(`create role anon; create role authenticated; create role service_role; create schema auth; grant usage on schema auth to anon, authenticated; create table auth.users (id uuid primary key, email text); create table auth.identities (user_id uuid, provider text, identity_data jsonb, last_sign_in_at timestamptz);
    create function auth.uid() returns uuid language sql as $$ select null::uuid $$; create function auth.jwt() returns jsonb language sql as $$ select '{}'::jsonb $$;`);
  for (const f of ['setup.sql', 'arena.sql', 'raid.sql', 'admin.sql', 'friend.sql', 'server2.sql']) await db.exec(read(f)); for (const x of ['indiz', 'indiz2']) await db.exec(`insert into ${x}.conf values ('top', 0)`); // ไม่จำตารางอันดับ
  for (const s of ['indiz', 'indiz2']) {
    await db.query(`insert into ${s}.members (email, token, save, best) values ('a@x', $1, $2, 50)`, [createHash('sha256').update('t').digest('hex'), { heroes: { pan: { lv: 1, star: 1 } }, team: ['pan'] }]);
    const call = async (n, args) => (await db.query(`select public.${s}_${n}(${args}) r`)).rows[0].r, look = async () => { const r = await call('arena', "'t'"); return [r.n, r.wait]; }, fight = () => call('arena_fight', "'t', null, 900"), back = t => db.exec(`update ${s}.arena set n_at = n_at - interval '${t}'`), near = (v, w) => A.ok(Math.abs(v - w) <= 5, `${v} ${w}`);
    A.deepEqual(await look(), [0, 0]); for (let i = 1; i <= D.cap; i++) A.equal((await fight()).n, i); await A.rejects(fight(), /สิทธิ์หมดแล้ว/);
    let r = await look(); A.equal(r[0], D.cap); near(r[1], D.every); await back('59 minutes'); await A.rejects(fight(), /สิทธิ์หมดแล้ว/);
    await back('91 minutes'); r = await look(); A.equal(r[0], D.cap - 2); near(r[1], 1800); A.equal((await fight()).n, D.cap - 1); r = await look(); near(r[1], 1800); // เศษเวลาไม่หาย
    // หน้าอันดับ: หอคอยเรียงตามชั้น ไม่เห็นคนถูกซ่อนหรือยังไม่ผ่านชั้นไหน ไม่ส่งอีเมล  อารีน่ามีเฉพาะคนที่สู้แล้ว ทีมมีแค่ id กับดาว
    for (const [m, tower, best, hidden] of [['b@x', 40, 60, false], ['c@x', 40, 90, false], ['d@x', 99, 99, true], ['e@x', 0, 80, false]]) await db.query(`insert into ${s}.members (email, save, best, hidden) values ($1, $2, $3, $4)`, [m, { name: m[0], tower, heroes: { pan: { lv: 7, star: 3 }, eos: { lv: 1, star: 1 } }, team: ['pan'], runes: { list: [{ id: 1, by: 'eos', at: 4, set: 'life', star: 6, lv: 12, sub: [['hp', .3]] }] }, used: { tower: ['eos', 'pan', 'ghost'] } }, best, hidden]);
    const tw = (await call('rank', "'t', 'tower'")).list; A.deepEqual(tw.map(p => [p.name, p.f, p.me]), [['c', 40, false], ['b', 40, false]]); A.deepEqual(tw[0].team, [{ id: 'eos', lv: 1, star: 1, runes: [[4, 'life', 6, 12]] }, { id: 'pan', lv: 7, star: 3, runes: [] }]); A.ok(!JSON.stringify(tw).includes('@'));
    A.deepEqual((await call('rank', "'t', 'arena'")).list, []); await db.exec(`update ${s}.arena set win = 2, pts = 950 where email = 'a@x'`);
    const ar = (await call('rank', "'t', 'arena'")).list; A.deepEqual(ar, (await call('arena', "'t'")).top); A.deepEqual([ar.length, ar[0].pts, ar[0].win, ar[0].me, ar[0].team], [1, 950, 2, true, [{ id: 'pan', star: 1, runes: [] }]]);
    await A.rejects(call('rank', "'t', 'email'"), /ไม่มีอันดับนี้/); await A.rejects(call('rank', "'bad', 'tower'"));
    await db.exec(read(s === 'indiz' ? 'arena.sql' : 'server2.sql')); A.equal((await look())[0], D.cap - 1); await back('30 hours'); A.deepEqual(await look(), [0, 0]); await fight(); r = await look(); A.equal(r[0], 1); near(r[1], D.every);
  }
});
