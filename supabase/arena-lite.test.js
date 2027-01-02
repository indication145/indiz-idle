// หน้าอารีน่าแบบข้อมูลน้อย (lite): เลขพลังของคู่ต้องเท่ากับแบบเต็มทุกคน และหน้าบอสโลกแบบเดียวกัน  PGLITE=<โฟลเดอร์>/node_modules/@electric-sql/pglite node --test supabase/arena-lite.test.js
const test = require('node:test'), A = require('node:assert'), fs = require('fs'), path = require('path'), { createHash } = require('crypto'), { pathToFileURL } = require('url'), Arena = require('../game/arena.js'), { PGLITE } = process.env;
test('อารีน่า lite: รูนย่อคิดพลังได้เท่าเดิม ไม่ส่งอันดับ และแบบเดิมยังใช้ได้', { skip: !PGLITE && 'ไม่ได้ตั้ง PGLITE' }, async () => {
  const { PGlite } = await import(pathToFileURL(path.join(path.resolve(PGLITE), 'dist/index.js'))), db = new PGlite(), read = f => fs.readFileSync(path.join(__dirname, f), 'utf8');
  await db.exec(`create role anon; create role authenticated; create role service_role; create schema auth; grant usage on schema auth to anon, authenticated; create table auth.users (id uuid primary key, email text); create table auth.identities (user_id uuid, provider text, identity_data jsonb);
    create function auth.uid() returns uuid language sql as $$ select null::uuid $$; create function auth.jwt() returns jsonb language sql as $$ select '{}'::jsonb $$;`);
  for (const f of ['setup.sql', 'arena.sql', 'raid.sql', 'admin.sql', 'friend.sql', 'server2.sql', 'arena.sql', 'server2.sql']) await db.exec(read(f)); // รันซ้ำได้
  for (const s of ['indiz', 'indiz2']) {
    const add = (m, tok, save) => db.query(`insert into ${s}.members (email, token, save, best) values ($1, $2, $3, 50)`, [m, createHash('sha256').update(tok).digest('hex'), save]);
    await add('a@x', 't', { heroes: { pan: { lv: 1, star: 1 } }, team: ['pan'] });
    for (let i = 0; i < 6; i++) {
      const b = Arena.bot(1600 + i * 250, 77 + i), runes = b.runes; if (i === 1 && runes[0]) runes[0].x = ['crit', 4]; if (i === 2) runes.forEach(r => { delete r.g; }); // แถว 4 และรูนรุ่นเก่าที่ยังไม่แปลง
      if (i === 3) runes.push({ id: 999, set: 7, sub: 'พัง', by: b.team[0], at: 'x' }, { id: 998, set: 'life', c: 'red', star: 6, lv: 3, sub: [['atk', 'เยอะ'], null, 5], by: b.team[1], at: 0 }); // เซฟแปลกๆ ต้องไม่ทำให้หน้าล่ม
      await add(`f${i}@x`, 'f' + i, { name: 'คน' + i, heroes: b.heroes, team: b.team, runes: { list: runes } });
    }
    const call = async a => { await db.exec(`set role anon`); try { return (await db.query(`select public.${s}_arena(${a}) r`)).rows[0].r; } finally { await db.exec('reset role'); } };
    const full = await call("token => 't'"), lite = await call("token => 't', lite => true"); A.ok(Array.isArray(full.top)); A.ok(!('top' in lite)); A.equal(lite.foes.length, 6);
    A.ok(!JSON.stringify(lite).includes('@x')); const by = Object.fromEntries(full.foes.map(f => [f.id, f]));
    for (const f of lite.foes) { const p = Arena.cleanSnap(JSON.parse(JSON.stringify(f))), q = Arena.cleanSnap(by[f.id]); A.equal(p.id, q.id); A.equal(p.pts, q.pts); A.deepEqual(p.team, q.team); A.equal(p.runes.length, q.runes.length); A.ok(q.runes.length > 0);
      const a = Arena.power(p), b = Arena.power(q); A.ok(Math.abs(a - b) <= Math.max(1, b * 1e-4), `${a} ${b}`); }
    const n = o => JSON.stringify(o).length; A.ok(n(lite) < n(full) * .45, `${n(lite)} / ${n(full)}`); if (s === 'indiz') console.log(`# เต็ม ${n(full)} > lite ${n(lite)}`);
    // บอสโลก: สถานะเท่ากัน ต่างแค่ไม่มีอันดับ และอันดับจาก indiz_rank ต้องตรงกับของเดิม
    const rpc = async q => { await db.exec('set role anon'); try { return (await db.query(`select public.${s}_${q} r`)).rows[0].r; } finally { await db.exec('reset role'); } };
    await rpc("raid(token => 'f1')"); await db.exec(`update ${s}.raid_hits set dmg = 500 where email = 'f1@x'`); await rpc("raid(token => 't')"); await db.exec(`update ${s}.raid_hits set dmg = 900 where email = 'a@x'; delete from ${s}.boards`);
    const { top, ...rest } = await rpc("raid(token => 't')"); A.deepEqual(await rpc("raid(token => 't', lite => true)"), rest); A.equal(top.length, 2); A.deepEqual([top[0].dmg, top[0].me], [900, true]);
    for (let i = 0; i < 2; i++) { A.deepEqual((await rpc("rank('t', 'raid')")).list, top); await db.exec(`delete from ${s}.boards`); } A.equal((await rpc("rank('f5', 'raid')")).list.length, 2); // คนที่ยังไม่เคยตีก็ดูได้
    for (const f of ['arena_thin', 'raid_list', 'arena_list', 'arena_team']) A.equal((await db.query(`select has_function_privilege('anon', p.oid, 'execute') r from pg_proc p where p.pronamespace = '${s}'::regnamespace and proname = '${f}'`)).rows[0].r, false);
  }
});
