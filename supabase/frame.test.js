// ทดสอบกรอบรูป VIP ในหน้าอันดับ กับ PostgreSQL ในเครื่อง (PGlite):  PGLITE=<โฟลเดอร์>/node_modules/@electric-sql/pglite node --test supabase/frame.test.js
const test = require('node:test'), A = require('node:assert'), fs = require('fs'), path = require('path'), { createHash } = require('crypto'), { pathToFileURL } = require('url'), { Game, newSave } = require('../game/core.js'), { PGLITE } = process.env;
test('กรอบรูปในอันดับตรงกับในเกม และไม่ส่งวันหมดอายุพรีเมียม', { skip: !PGLITE && 'ไม่ได้ตั้ง PGLITE' }, async () => {
  const { PGlite } = await import(pathToFileURL(path.join(path.resolve(PGLITE), 'dist/index.js'))), db = new PGlite(), read = f => fs.readFileSync(path.join(__dirname, f), 'utf8');
  await db.exec(`create role anon; create role authenticated; create role service_role; create schema auth; grant usage on schema auth to anon, authenticated; create table auth.users (id uuid primary key, email text); create table auth.identities (user_id uuid, provider text, identity_data jsonb, last_sign_in_at timestamptz);
    create function auth.uid() returns uuid language sql as $$ select null::uuid $$; create function auth.jwt() returns jsonb language sql as $$ select '{}'::jsonb $$;`);
  for (const f of ['setup.sql', 'arena.sql', 'raid.sql', 'admin.sql', 'friend.sql', 'server2.sql']) await db.exec(read(f)); for (const x of ['indiz', 'indiz2']) await db.exec(`insert into ${x}.conf values ('top', 0)`); // ไม่จำตารางอันดับ
  const T = Date.now(), on = T + 864e5, off = T - 864e5, want = {};
  for (const s of ['indiz', 'indiz2']) {
    let i = 0;
    for (const frames of [undefined, [], ['ny2027']]) for (const frame of [undefined, '', 'vip', 'plus', 'ny2027']) for (const until of [0, off, on]) for (const plus of [0, off, on]) {
      const save = newSave(); save.frame = frame; save.shop.until = until; save.shop.plus = plus; save.heroes = { pan: { lv: 1, star: 1 } }; save.team = ['pan']; save.tower = 5; save.name = 'p' + i;
      const g = new Game(save); want['p' + i] = g.frame(); const js = JSON.parse(JSON.stringify(save));
      A.equal((await db.query(`select ${s}.face_frame($1) r`, [js])).rows[0].r, g.frame(), JSON.stringify([frame, until, plus]));
      await db.query(`insert into ${s}.members (email, token, save, best) values ($1, $2, $3, 50)`, [`e${i}@x`, createHash('sha256').update('t' + i).digest('hex'), js]); i++;
    }
    for (const bad of [{}, { shop: 1 }, { shop: { until: 'x', plus: null }, frame: 5 }]) A.equal((await db.query(`select ${s}.face_frame($1) r`, [bad])).rows[0].r, '');
    const call = async (n, a) => (await db.query(`select public.${s}_${n}(${a}) r`)).rows[0].r, k = i - 1;
    for (const x of [k, k - 1]) { await call('arena_fight', `'t${x}', null, 900`); await db.exec(`update ${s}.arena set win = 1 where email = 'e${x}@x'`); await call('raid', `'t${x}'`); await db.exec(`update ${s}.raid_hits set dmg = 9 where email = 'e${x}@x'`); }
    for (const [n, l] of [['map', (await call('map', "'t0', null")).list], ['tower', (await call('rank', "'t0', 'tower'")).list], ['arena', (await call('rank', "'t0', 'arena'")).list], ['raid', (await call('raid', "'t0'")).top]]) {
      A.ok(l.length > 1, n); for (const p of l) A.equal(p.frame, want[p.name], n + p.name); A.doesNotMatch(JSON.stringify(l), /until|shop|@x/);
    }
    await db.exec('set role anon'); await A.rejects(db.query(`select ${s}.face_frame('{}')`), /permission denied/); await db.exec('reset role');
  }
});
