// ทดสอบกาชาบนเซิร์ฟเวอร์ครบวงจร: member.js กับ ui.js ตัวจริง > functions/gacha > gacha.sql (PGlite ดูวิธีลงใน pay.test.js):  PGLITE=<โฟลเดอร์>/node_modules/@electric-sql/pglite node --test supabase/gacha.test.js
const test = require('node:test'), A = require('node:assert'), fs = require('fs'), path = require('path'), { randomUUID, webcrypto } = require('crypto'), { pathToFileURL } = require('url'), { PGLITE } = process.env, Core = require('../game/core.js'), { DATA, Game, newSave } = Core;
const at = f => path.join(__dirname, f), read = f => fs.readFileSync(at(f), 'utf8'), ui = read('../game/ui.js'), cut = (a, b) => { const i = ui.indexOf(a); A.ok(i > 0, a); return ui.slice(i, ui.indexOf(b, i)); }, J = v => JSON.parse(JSON.stringify(v)), SSR = id => DATA.heroes[id].rare === 'SSR';
async function lab(s, lv) {
  const { PGlite } = await import(pathToFileURL(path.join(path.resolve(PGLITE), 'dist/index.js'))), { roll } = await import('./functions/gacha/gacha.mjs'), db = new PGlite();
  await db.exec(`create role anon; create role authenticated; create role service_role; create schema auth; grant usage on schema auth to anon, authenticated; create table auth.users (id uuid primary key, email text); create table auth.identities (user_id uuid, provider text, identity_data jsonb, last_sign_in_at timestamptz);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('t.uid', true), '')::uuid $$; create function auth.jwt() returns jsonb language sql as $$ select '{}'::jsonb $$; alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;`);
  for (const f of ['setup.sql', 'arena.sql', 'raid.sql', 'admin.sql', 'friend.sql', 'code.sql', 'gacha.sql', 'server2.sql', 'pay.sql', 'guard.sql', 'setup.sql', 'gacha.sql', 'server2.sql']) await db.exec(read(f));
  const level = v => db.query(`insert into ${s}.conf values ('roll', $1) on conflict (k) do update set v = excluded.v`, [v]), one = async (q, v) => (await db.query(q, v)).rows[0]; if (lv) await level(lv);
  let line = Promise.resolve(); const call = (role, n, b) => line = line.catch(() => {}).then(async () => { const k = Object.keys(b); await db.exec('set role ' + role); try { return (await db.query(`select public.${n}(${k.map((x, i) => `"${x}" => $${i + 1}`).join(', ')}) r`, k.map(x => b[x] && typeof b[x] === 'object' ? JSON.stringify(b[x]) : b[x]))).rows[0].r; } finally { await db.exec('reset role'); } });
  const rpc = async (n, b) => { try { return await call('service_role', n, b); } catch (e) { throw /^PT4/.test(e.code) ? Object.assign(e, { code: +e.code.slice(2) }) : e; } }, edge = (b, rnd) => roll({ rpc, game: async () => Core, ...(rnd && { rnd }) }, { db: s, key: randomUUID(), ...b });
  // เครื่องผู้เล่น 1 เครื่อง  net = ตัดคำขอหรือคำตอบของชื่อที่ระบุ 1 ครั้ง
  const device = (email, token, save) => {
    const store = { 'indiz-idle-server': s === 'indiz' ? '1' : '2', 'indiz-idle-dev': '1' }, log = [], net = { before: '', after: '' }, loc = { protocol: 'https:', hostname: 'x.io', href: 'https://x.io/g/', origin: 'https://x.io', pathname: '/g/' }; if (token) store[s === 'indiz' ? 'indiz-idle-member' : 'indiz-idle-member-2'] = JSON.stringify({ email, token });
    const fetch_ = async (u, o) => {
      const fn = u.split('/').pop(), name = fn.replace(/^indiz2?_/, ''), b = JSON.parse(o.body); log.push(name); if (net.before === name) { net.before = ''; throw new Error('หลุดก่อน'); } let r;
      try { r = { ok: true, status: 200, json: async () => out }; var out = u.includes('/functions/') ? await edge(b) : await call('anon', fn, b); } catch (e) { const c = typeof e.code === 'number' ? e.code : +String(e.code).slice(2), j = u.includes('/functions/') ? { error: e.message } : { code: e.code, message: e.message }; r = { ok: false, status: c || 500, json: async () => j }; }
      if (net.after === name) { net.after = ''; throw new Error('หลุดหลัง'); } return r;
    };
    const w = { Core, location: loc, localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } }, document: { querySelector: q => ({ content: q.includes('"indiz-supabase"') ? 'https://s' : q.includes('key') ? 'k' : '' }) }, history: { replaceState() {} }, fetch: fetch_ }; w.window = w;
    new Function('w', `with (w) { ${read('../game/member.js')} }`)(w);
    const S = { Core, Game, Member: w.Member, crypto: webcrypto, game: new Game(save ? J(save) : newSave()), KEY: 'save', localStorage: w.localStorage, $: () => ({ classList: { remove() {} } }), dlg: {}, halted: false, toast: m => m && log.push(m), store() { store.save = JSON.stringify(S.game.s); }, drawSkills() {}, redraw() {}, kicked: () => log.push('kicked') };
    S.swap = s2 => { S.game = new Game(s2); }; Object.assign(S, new Function('S', `with (S) { ${cut('async function sync(', '\n// บัญชีถูกเปิด')}\n${cut('const late = ms', '\n// ---------- ประกาศทั้งเซิร์ฟเวอร์')}; return { roll, sync }; }`)(S));
    return { S, log, net, store, get s() { return S.game.s; }, pull: (n = 10, banner = S.game.s.banner) => S.roll(g => g.pull(n, 'x'), { kind: 'pull', n, banner }) };
  };
  const member = async (email, save) => { await db.query(`insert into ${s}.members (email, token, save, best) values ($1, encode(sha256(convert_to($1, 'UTF8')), 'hex'), $2, 1)`, [email, save || null]); const d = device(email, email, save); await d.S.Member.ready; return d; };
  const cloud = async email => (await one(`select save from ${s}.members where email = $1`, [email])).save, book = async email => (await db.query(`select * from ${s}.rolls where email = $1 order by n`, [email])).rows;
  return { db, one, level, call, edge, device, member, cloud, book };
}
const rich = (o = {}) => { const g = new Game(newSave()); g.s.gems = 1e5; g.pull(10, 'd'); Object.assign(g.s, { name: 'ก', gems: 50000, freeDay: Core.arenaDay(Date.now()).day }, o); return J(g.s); }, heroes = s => JSON.stringify(Object.entries(s.heroes).map(([k, h]) => [k, h.dup]).sort());
const skip = { skip: !PGLITE && 'ไม่ได้ตั้ง PGLITE' };
for (const s of ['indiz', 'indiz2']) test(`${s}: สุ่มบนเซิร์ฟเวอร์ เน็ตหลุด ย้อนเซฟ เริ่มใหม่ กู้เซฟ`, skip, async () => {
  const L = await lab(s, 0), a = await L.member('a@x', rich()); let b0;
  // ปิดสวิตช์: เหมือนเดิมทุกอย่าง
  A.equal(a.S.Member.rolls, 0); A.equal((await a.pull()).length, 10); A.ok(!a.log.includes('gacha')); A.equal((await L.book('a@x')).length, 0); A.equal(heroes(await L.cloud('a@x')), heroes(a.s));
  // เปิดแล้ว: รู้จากคำตอบของการส่งเซฟ ไม่ต้องโหลดหน้าใหม่  ตัวนับการันตีต่อจากเดิม
  await L.level(1); await a.S.sync(); A.equal(a.S.Member.rolls, 1); const was = J(a.s), r = await a.pull(); A.equal(r.length, 10); let bk = await L.book('a@x'); A.equal(bk.length, 1); A.deepEqual(bk[0].out.ids, r.map(o => o.id)); A.equal(was.gems - a.s.gems, 2000); A.equal(a.s.pulls, was.pulls + 10); A.equal(a.s.roll, 1); A.equal(a.s.quest.pull, (was.quest.pull || 0) + 10);
  for (const k of ['pulls', 'pity', 'ssr']) A.equal(a.s[k], bk[0].st[k]); await a.S.sync(); A.equal(heroes(await L.cloud('a@x')), heroes(a.s));
  // คำขอไม่ถึง = ไม่เสียอะไร  คำตอบหาย = กดใหม่ได้ผลเดิม จ่ายครั้งเดียว
  let g0 = a.s.gems; a.net.before = 'gacha'; A.equal(await a.pull(), null); A.equal(a.s.gems, g0); A.equal((await L.book('a@x')).length, 1); a.net.after = 'gacha'; A.equal(await a.pull(), null); A.equal(a.s.gems, g0); const again = await a.pull(); bk = await L.book('a@x'); A.equal(bk.length, 2); A.deepEqual(again.map(o => o.id), bk[1].out.ids); A.equal(a.s.gems, g0 - 2000);
  // คำตอบหายแล้วไม่กดต่อ: การส่งเซฟครั้งถัดไปเอาผลมาใส่เอง
  a.net.after = 'gacha'; A.equal(await a.pull(1), null); await a.S.sync(); A.equal(a.s.roll, 3); A.equal(a.s.gems, g0 - 2220); A.ok(a.log.includes('ผลอัญเชิญครั้งก่อนเข้าเซฟแล้ว')); A.equal((await L.cloud('a@x')).roll, 3);
  // ย้อนเซฟ: เซฟเก่าได้ผลเดิมทุกตัว เพชรเท่าเดิม  ส่งตรงหาเซิร์ฟเวอร์ก็ไม่รับ
  const now = J(a.s); await A.rejects(L.call('anon', s + '_save', { token: 'a@x', save: was }), e => e.code === 'PT409'); const back = L.device('a@x', 'a@x', was); await back.S.Member.ready; await back.S.sync(); A.equal(heroes(back.s), heroes(now)); for (const k of ['gems', 'pulls', 'pity', 'ssr', 'roll']) A.equal(back.s[k], now[k], k);
  // โกหกเลขแถว หรือจำนวนสุ่มเกินสมุด: ไม่เก็บ
  for (const o of [{ roll: 99 }, { pulls: now.pulls + 10 }]) await A.rejects(L.call('anon', s + '_save', { token: 'a@x', save: { ...now, ...o } }), e => e.code === 'PT401');
  // ลบฮีโร่และตัวนับออกจากเซฟ ไม่ได้การันตีใหม่
  await L.call('anon', s + '_save', { token: 'a@x', save: { ...now, heroes: { suriyan: { lv: 1, star: 1, dup: 0 } }, pulls: 0, pity: 9, ssr: 29 } }); const q = await L.edge({ token: 'a@x', kind: 'pull', n: 1, banner: 'all' }, () => 0); b0 = (await L.one(`select st from ${s}.roll_state where email = 'a@x'`)).st; A.equal(b0.pulls, now.pulls + 1); A.ok(b0.have.length >= Object.keys(now.heroes).length); A.equal(q.row.st.have, undefined);
  // กู้เซฟสำรองก่อนสุ่ม: ผลในสมุดตามกลับมาครบ
  await L.db.query(`update ${s}.members set save = $1 where email = 'a@x'`, [JSON.stringify(was)]); const res = L.device('a@x', 'a@x', was); await res.S.Member.ready; await res.S.sync(); A.equal(res.s.roll, 4); A.equal(res.s.pulls, now.pulls + 1);
  // เริ่มเกมใหม่: ของเก่าไม่ตามมา ครั้งแรกได้ SSR แน่นอน และเซฟเก่ากลับมาไม่ได้
  const n = await res.S.Member.fresh(); A.equal(n, 5); const old = J(res.s); res.S.game = new Game(newSave()); res.s.roll = n; res.s.acc = true; res.s.gems = 5000; const f = await res.pull(1, 'all'); A.ok(SSR(f[0].id) && f[0].isNew); A.equal(Object.keys(res.s.heroes).length, 1); await res.S.sync(); A.equal((await L.cloud('a@x')).roll, 6);
  await A.rejects(L.call('anon', s + '_save', { token: 'a@x', save: { ...old, roll: 6 } }), e => e.code === 'PT401'); const other = L.device('a@x', 'a@x', null); await other.S.Member.ready; other.s.acc = true; A.equal((await other.pull(1, 'all')).length, 1); A.equal(other.s.roll, 7); A.deepEqual(Object.keys(other.s.heroes).sort(), [...new Set((await L.book('a@x')).slice(5).flatMap(w => w.out.ids))].sort(), 'เครื่องใหม่ได้เฉพาะของหลังเริ่มใหม่');
  A.equal((await L.one(`select count(*)::int n from ${s === 'indiz' ? 'indiz2' : 'indiz'}.rolls`)).n, 0);
});
for (const s of ['indiz', 'indiz2']) test(`${s}: เลขรอบของเซฟ ล้างเซิร์ฟเวอร์แล้วเซฟรอบก่อนกลับมาไม่ได้`, skip, async () => {
  const L = await lab(s, 1), a = await L.member('a@x', rich()), send = (t, v) => L.call('anon', s + '_save', { token: t, save: v }), no = e => e.code === 'PT410', uid = '00000000-0000-0000-0000-000000000009';
  // ยังไม่เคยล้าง: เซฟเดิมที่ไม่มีเลขรอบเล่นต่อได้ตามปกติ
  A.equal(a.S.Member.era, 0); await a.pull(); await a.S.sync(); const old = J(a.s), bare = J(old); delete bare.era; A.equal((await send('a@x', bare)).era, 0);
  await L.db.query(`insert into ${s}.backups (email, save) values ('a@x', $1)`, [JSON.stringify(old)]);
  // เพิ่มเลขรอบ: เซฟเก่าโดนปฏิเสธทุกแบบ ไม่หลุดจากบัญชีด้วยข้อความผิด และเกมรู้เลขรอบใหม่เอง
  await L.db.exec(`insert into ${s}.conf values ('era', 1) on conflict (k) do update set v = excluded.v`); const keep = JSON.stringify(await L.cloud('a@x')); let hit = 0; a.S.Member.onEra = () => hit++;
  for (const v of [old, bare, { ...old, era: -1 }, { ...old, era: 'x' }]) await A.rejects(send('a@x', v), no);
  await a.S.sync(); A.equal(hit, 1); A.equal(a.S.Member.era, 1); A.ok(!a.log.includes('kicked')); A.equal(await a.pull(), null, 'เซฟเก่าสุ่มต่อไม่ได้'); A.equal(JSON.stringify(await L.cloud('a@x')), keep);
  // เข้าบัญชีด้วย Google ไม่ได้เซฟรอบก่อนกลับมา  กู้เซฟสำรองรอบก่อนก็ไม่ได้
  await L.db.exec(`insert into auth.users values ('${uid}', 'a@x'); insert into auth.identities values ('${uid}', 'google', '{"email": "a@x", "email_verified": "true"}', now()); set t.uid = '${uid}'`); const r = await L.call('authenticated', s + '_login', {}); A.equal(r.save, null); A.equal(r.era, 1);
  const bk = (await L.one(`select id from ${s}.backups where email = 'a@x' order by id desc limit 1`)).id; A.match((await L.one(`select ${s}.restore('a@x', $1) r`, [bk])).r, /รอบก่อน/);
  // ล้างจริง: แถว new ในสมุด เซฟว่าง  เกมใหม่ได้เลขรอบเอง สุ่มและบันทึกได้ ไม่มีของเก่าติดมา
  await L.db.query(`insert into ${s}.rolls (email, n, key, kind, st) values ('a@x', 2, gen_random_uuid(), 'new', ${s}.roll_of('{}'))`); await L.db.query(`update ${s}.roll_state set seq = 2, st = ${s}.roll_of('{}') where email = 'a@x'`); await L.db.query(`update ${s}.members set save = null, best = 0 where email = 'a@x'`);
  const n = L.device('a@x', r.token, null); await n.S.Member.ready; A.equal(n.s.era, -1); const f = await n.pull(1, 'all'); A.ok(SSR(f[0].id)); A.equal(n.s.era, 1); await n.S.sync(); const c = await L.cloud('a@x'); A.equal(c.era, 1); A.equal(Object.keys(c.heroes).length, 1); A.equal(c.roll, 3);
  await A.rejects(send(r.token, old), no); A.equal(Object.keys((await L.cloud('a@x')).heroes).length, 1); A.equal((await L.call('authenticated', s + '_login', {})).save.era, 1);
  // เกมใหม่ที่ต่อเซิร์ฟเวอร์ไม่ได้ตอนเปิด: ส่งเซฟครั้งแรกแล้วรู้เลขรอบเอง
  const o = await L.member('o@x', null), g = rich(); g.era = -1; o.S.game = new Game(g); o.S.Member.era = null; await o.S.sync(); A.equal((await L.cloud('o@x')).era, 1); A.equal(o.s.era, 1);
});
test('เพชรไม่พอ กล่อง ภารกิจตู้ กดพร้อมกัน บัญชีใหม่ และสิทธิ์', skip, async () => {
  const L = await lab('indiz2', 2), up = Object.keys(DATA.banners).find(b => DATA.banners[b].up), a = await L.member('a@x', rich({ freeDay: 'x', gems: 100, boxes: { ssr: 1 }, mile: { [up]: { n: 55, got: 0 } } })), id = DATA.banners[up].up;
  A.equal(await a.pull(), null); A.ok(a.log.includes('ตั๋วหรือเพชรไม่พอ')); A.equal((await L.book('a@x')).length, 0);
  const free = await a.pull(1); A.equal(free.length, 1); A.equal(a.s.gems, 100); A.equal((await L.book('a@x'))[0].out.how, 'free'); A.equal(await a.pull(1), null, 'ฟรีวันละครั้ง'); // วันของเซิร์ฟเวอร์
  const box = await a.S.roll(null, { kind: 'box' }); A.ok(SSR(box.id)); A.equal(a.s.boxes.ssr, 0); A.equal(await a.S.roll(null, { kind: 'box' }), null);
  const d = a.s.heroes[id]?.dup ?? -1, m = await a.S.roll(null, { kind: 'mile', banner: up }); A.deepEqual([m.id, m.n], [id, 1]); A.equal(a.s.heroes[id].dup, d + 1); A.equal(a.s.mile[up].got, 1); A.equal(await a.S.roll(null, { kind: 'mile', banner: up }), null);
  // กล่องเลือกไม่ใช่การสุ่ม ทำในเครื่อง  กดพร้อมกันสองคำขอ = จ่ายและได้ไม่เกินที่จดไว้
  a.s.boxes = { pick: 1 }; A.equal((await a.S.roll(g => g.openBox('pick', id), false)).id, id);
  const c = await L.member('c@x', rich({ gems: 2000 })), [x, y] = await Promise.allSettled([1, 2].map(() => L.edge({ token: 'c@x', kind: 'pull', n: 10, banner: 'all' }))); A.ok([x, y].filter(z => z.value && z.value.row).length === 1, 'เพชรพอครั้งเดียว'); await c.S.sync(); A.equal(c.s.gems, 0); A.equal(c.s.roll, 1);
  // ระดับ 2: สุ่มในเครื่องแล้วส่งเซฟไม่ได้ (เกมรุ่นเก่าหรือคนแก้เกม) ต้องเข้าบัญชีใหม่
  const e = await L.member('e@x', rich()); e.S.game.pull(10, 'd'); await e.S.sync(); A.ok(e.log.includes('kicked')); A.equal(e.S.Member.email, '');
  // บัญชีที่ยังไม่มีเซฟ: ครั้งแรกสุ่มจากเซฟเริ่มต้น  เซฟที่เล่นแบบไม่เข้าบัญชีมาก่อนผูกกับบัญชีใหม่ได้ (ผู้ใช้ให้ปล่อยช่วง CBT)
  const n = await L.member('n@x', null); n.s.gems = 8000; const r = await n.pull(10, 'all'); A.equal(r.length, 10); A.ok(r.some(o => SSR(o.id))); await n.S.sync(); A.equal((await L.cloud('n@x')).pulls, 10); await L.db.exec("insert into indiz2.members (email, token) values ('o@x', encode(sha256('o@x'), 'hex'))"); const guest = rich(), o = L.device('o@x', 'o@x', guest); await o.S.Member.ready; await o.S.sync(); A.equal((await L.cloud('o@x')).pulls, guest.pulls); A.equal((await o.pull()).length, 10); A.equal(o.s.pulls, guest.pulls + 10);
  for (const b of [{ kind: 'pull', n: 5, banner: 'all' }, { kind: 'pull', n: 10, banner: '__proto__' }, { kind: 'new' }, { kind: 'pull', n: 1, banner: 'all', db: 'x' }, { kind: 'pull', n: 1, banner: 'all', key: '1' }]) await A.rejects(L.edge({ token: 'o@x', ...b }), /ข้อมูลไม่ถูกต้อง/); await A.rejects(L.edge({ token: 'zz', kind: 'pull', n: 1, banner: 'all' }), z => z.code === 401);
  for (const role of ['anon', 'authenticated']) { await A.rejects(L.call(role, 'indiz2_roll_open', { token: 'o@x', key: randomUUID() }), /permission denied/); await A.rejects(L.call(role, 'indiz2_roll_end', { token: 'o@x', key: randomUUID(), seq: 0, kind: 'pull', arg: {}, out_: {}, st: {} }), /permission denied/); } await A.rejects(L.call('anon', 'indiz2_admin_rolls', { email: 'o@x' }), /permission denied/);
  for (const t of ['rolls', 'roll_state', 'conf']) for (const role of ['anon', 'authenticated']) { await L.db.exec('set role ' + role); await A.rejects(L.db.query(`select * from indiz2.${t}`)); await L.db.exec('reset role'); }
  // แอดมิน: ประวัติ และข้อมูลให้แท็บตรวจเซฟ
  const gm = '00000000-0000-0000-0000-000000000001'; await L.db.exec(`insert into auth.users values ('${gm}', 'gm@x'); select indiz.admin_add('gm@x'); set t.uid = '${gm}'`); const h = (await L.call('authenticated', 'indiz2_admin_rolls', { email: 'a@x' })).list; A.deepEqual(h.map(z => z.kind), ['mile', 'box', 'pull']);
  const row = (await L.call('authenticated', 'indiz_admin_guard', { srv: 2, every: 3 })).list.find(z => z.email === 'o@x'); A.equal(row.rolls.n, 10); A.equal(Object.values(row.rolls.ids).reduce((p, v) => p + v, 0), 10); A.equal((await L.call('authenticated', 'indiz_admin_guard', { srv: 1, every: 3 })).list.length, 0);
  // ปิดกลับเป็นแบบเดิมได้ แล้วเปิดใหม่ไม่มีใครหลุด
  await L.level(0); await o.S.sync(); A.equal(o.S.Member.rolls, 0); A.equal((await o.pull()).length, 10); A.equal(await L.one('select indiz2.roll_sync() n').then(z => z.n) >= 1, true); await L.level(2); await o.S.sync(); A.ok(!o.log.includes('kicked')); A.equal((await o.pull()).length, 10);
});
