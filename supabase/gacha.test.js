// ทดสอบกาชาบนเซิร์ฟเวอร์ครบวงจร: member.js กับ ui.js ตัวจริง > functions/gacha > gacha.sql (PGlite ดูวิธีลงใน pay.test.js):  PGLITE=<โฟลเดอร์>/node_modules/@electric-sql/pglite node --test supabase/gacha.test.js
const test = require('node:test'), A = require('node:assert'), { randomUUID } = require('crypto'), { PGLITE } = process.env, Core = require('../game/core.js'), { DATA, Game, newSave } = Core, { lab, rich, heroes, J, SSR } = require('./lab.js');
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
  await A.rejects(L.call('anon', s + '_save', { token: 'a@x', save: { ...old, roll: 6 } }), e => e.code === 'PT401'); const other = L.device('a@x', 'a@x', null); await other.S.Member.ready; other.s.acc = true; A.equal(await other.pull(1, 'all'), null, 'เซฟว่าง: รับผลที่ค้างก่อน ยังไม่สุ่มเพิ่ม'); A.equal(other.s.roll, 6); A.equal((await other.pull(1, 'all')).length, 1); A.equal(other.s.roll, 7); A.deepEqual(Object.keys(other.s.heroes).sort(), [...new Set((await L.book('a@x')).slice(5).flatMap(w => w.out.ids))].sort(), 'เครื่องใหม่ได้เฉพาะของหลังเริ่มใหม่');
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
// ---------- 3 ช่องที่ tester เจอ 2027-01-02
const own = (s, id) => s.heroes[id] ? s.heroes[id].dup + 1 : 0, UP = Object.keys(DATA.banners).find(b => DATA.banners[b].up), ACE = DATA.banners[UP].up;
for (const lv of [1, 2]) test(`ผู้เล่นใหม่: ผลอัญเชิญครั้งแรกที่ยังไม่ขึ้นบัญชี ตามมาเองเมื่อกดอัญเชิญ ไม่ติดหน้าตู้ (สวิตช์ ${lv})`, skip, async () => {
  const L = await lab('indiz2', lv), a = await L.member('a@x', null); a.s.gems = 8000; const blank = J(a.s);
  // คำตอบหายแล้วกดซ้ำในหน้าเดิม: ได้เห็นผลเดิม
  a.net.after = 'gacha'; A.equal(await a.pull(10, 'all'), null); const ids = (await L.book('a@x'))[0].out.ids;
  // โหลดหน้าใหม่: กดแล้วได้ผลที่ค้าง จ่ายครั้งเดียว ไม่สุ่มเพิ่ม แล้วเล่นต่อได้
  const b = L.device('a@x', 'a@x', blank); await b.S.Member.ready; await b.S.sync(); A.equal(await b.pull(10, 'all'), null); A.ok(b.log.includes('ผลอัญเชิญครั้งก่อนเข้าเซฟแล้ว')); A.deepEqual(Object.keys(b.s.heroes).sort(), [...new Set(ids)].sort()); A.equal(b.s.gems, 6000); A.equal((await L.book('a@x')).length, 1);
  await b.S.sync(); A.equal((await L.cloud('a@x')).roll, 1); A.equal((await b.pull(10, 'all')).length, 10); A.equal(b.s.roll, 2);
  const c = await L.member('c@x', null); c.s.gems = 8000; c.net.after = 'gacha'; A.equal(await c.pull(10, 'all'), null); const r = await c.pull(10, 'all'); A.deepEqual(r.map(o => o.id), (await L.book('c@x'))[0].out.ids); A.equal((await L.book('c@x')).length, 1);
});
test('ภารกิจตู้: ยังไม่รู้ว่าเซิร์ฟเวอร์เปิดกาชาไหม ห้ามแจกหรือสุ่มในเครื่อง และรับซ้ำไม่ได้', skip, async () => {
  const L = await lab('indiz2', 2), a = await L.member('a@x', rich({ banner: UP, mile: { [UP]: { n: 200, got: 0 } } })); await a.pull(1, 'all'); await a.S.sync(); const save = J(a.s), n0 = own(save, ACE), all = DATA.mile.reduce((p, m) => p + m[1], 0);
  const off = async () => { const d = L.device('a@x', 'a@x', save); d.net.before = 'config'; await d.S.Member.ready; A.equal(d.S.Member.rolls, null); return d; };
  // ยังต่อไม่ได้: ไม่แจก ไม่สุ่ม ไม่หลุดจากบัญชี
  const d = await off(); d.net.before = 'config'; await d.S.mileTap(0); A.equal(own(d.s, ACE), n0); d.net.before = 'config'; A.equal(await d.pull(1, 'all'), null); A.equal(d.S.Member.email, 'a@x'); A.ok(!d.log.includes('kicked'));
  // ต่อได้แล้ว: เซิร์ฟเวอร์เป็นคนแจก จดในสมุด เซฟเก่ารับซ้ำไม่ได้
  const e = await off(); await Promise.all([e.S.mileTap(0), e.S.mileTap(0)]); /* กดรัวก็ได้ครั้งเดียว */ await e.S.sync(); A.equal(own(e.s, ACE), n0 + all); A.equal((await L.book('a@x')).filter(w => w.kind === 'mile').length, 1);
  const f = await off(); await f.S.mileTap(0); await f.S.sync(); A.equal(own(f.s, ACE), n0 + all); A.equal(own(await L.cloud('a@x'), ACE), n0 + all);
  // เกมรุ่นเก่าที่แจกในเครื่องไปแล้ว: เซิร์ฟเวอร์จดว่ารับแล้วตอนส่งเซฟ ไม่เตะออก
  const o = await L.member('o@x', rich({ banner: UP, mile: { [UP]: { n: 200, got: 0 } } })); await o.pull(1, 'all'); await o.S.sync(); o.S.game.claimMile(UP); const m = own(o.s, ACE); await o.S.sync(); A.ok(!o.log.includes('kicked')); await o.pull(1, 'all'); A.equal(o.s.mile[UP].got, DATA.mile.length); await o.S.mileTap(0); A.ok(own(o.s, ACE) <= m + 1);
  for (const mile of [5, 'x', [1], { [UP]: 7 }, { [UP]: { got: 'x' } }, { __proto__x: { got: 9 } }, { [UP]: { got: -5 } }]) await L.call('anon', 'indiz2_save', { token: 'o@x', save: { ...J(o.s), mile } }); A.equal((await L.one("select st from indiz2.roll_state where email = 'o@x'")).st.mile[UP].got, DATA.mile.length);
});
for (const s of ['indiz', 'indiz2']) test(`${s}: เริ่มเกมใหม่แล้วคำตอบหาย เกมต้องเริ่มใหม่จริง ของเดิมไม่กลับมา`, skip, async () => {
  const L = await lab(s, 2), a = await L.member('a@x', rich()); await a.pull(); await a.S.sync(); const old = J(a.s); a.net.after = 'roll_new'; A.equal(await a.S.Member.fresh(), null); await a.S.sync();
  A.equal(Object.keys(a.s.heroes).length, 0); A.equal(a.s.roll, 2); A.ok(a.s.gems < 20000); A.ok(a.log.includes('tale')); A.equal(JSON.parse(a.store['save-aside']).pulls, old.pulls); A.equal(await L.cloud('a@x'), null);
  const f = await a.pull(1, 'all'); A.ok(SSR(f[0].id)); await a.S.sync(); A.equal(Object.keys((await L.cloud('a@x')).heroes).length, 1);
  // โหลดหน้าใหม่ด้วยเซฟเก่าก็เหมือนกัน และได้ผลสุ่มหลังเริ่มใหม่ตามมา
  const b = L.device('a@x', 'a@x', old); await b.S.Member.ready; await b.S.sync(); A.deepEqual(Object.keys(b.s.heroes), [f[0].id]); A.equal(b.s.roll, 3); await b.S.sync(); A.equal(Object.keys((await L.cloud('a@x')).heroes).length, 1);
  // เล่นแบบไม่เข้าบัญชีแล้วผูกกับบัญชีที่เริ่มใหม่ไว้: ของยังอยู่ (ผู้ใช้ให้ปล่อยช่วง CBT)
  const g = await L.member('g@x', rich()); await g.pull(); await g.S.sync(); await g.S.Member.fresh(); const guest = rich(), h = L.device('g@x', 'g@x', guest); await h.S.Member.ready; h.S.Member.adopt = h.s; await h.S.sync(); A.equal(heroes(h.s), heroes(guest)); A.equal(heroes(await L.cloud('g@x')), heroes(guest));
  // แอดมินกู้เซฟก่อนเริ่มใหม่: ของกลับมา ไม่โดนล้างซ้ำ
  const bk = (await L.one(`select id from ${s}.backups where email = 'g@x' and indiz.num(save->'roll') = 1 order by id desc limit 1`)).id; A.equal((await L.one(`select ${s}.restore('g@x', $1) r`, [bk])).r, 'กู้แล้ว'); await L.db.query(`update ${s}.members set token = encode(sha256('g@x'), 'hex') where email = 'g@x'`);
  const c = await L.cloud('g@x'), k = L.device('g@x', 'g@x', c); await k.S.Member.ready; await k.S.sync(); A.ok(!k.log.includes('kicked') && !k.log.includes('tale')); A.equal(heroes(k.s), heroes(c)); A.equal((await k.pull()).length, 10);
});
for (const [s, srv] of [['indiz', 1], ['indiz2', 2]]) test(`${s}: แอดมินกู้เซฟ ของที่ซื้อและจดหมายหลังจุดนั้นกลับมาให้รับใหม่ ไม่ซ้ำ`, skip, async () => {
  const L = await lab(s, 1), { db, one } = L, a = await L.member('a@x', rich()), sync = async g => (await L.call('anon', s + '_save', { token: 'a@x', save: J(g.s) })).mail, buy = async () => (await one(`insert into indiz.pay_orders (srv, email, item, satang, live, state, session) values (${srv}, 'a@x', 'gem1', 6900, true, 'paid', 'slip') returning id`)).id, send = async (gems, until = null) => (await one(`insert into ${s}.mail (email, ops, until) values ('a@x', $1, $2) returning id`, [JSON.stringify({ add: { gems } }), until])).id;
  const take = async g => { g.putMail(await sync(g)); g.claimAll(); const l = (await db.query(`select id, item from indiz.pay_orders where email = 'a@x' and srv = ${srv} and state = 'paid'`)).rows; for (const o of l) g.deliver(o.item, o.id); await sync(g); await db.query("update indiz.pay_orders set state = 'done' where id = any($1)", [l.map(o => o.id)]); };
  const g = a.S.game, p0 = await buy(), m0 = await send(11); await take(g); const at = g.s.gems; await one(`select ${s}.backup('a@x')`); const bk = (await one(`select max(id) id from ${s}.backups`)).id;
  // หลังจุดสำรอง: ซื้ออีก 1 รับจดหมาย 2 ฉบับ (ฉบับหนึ่งหมดอายุแล้วตอนกู้)
  await buy(); await send(100); const e = await send(1000, new Date(Date.now() + 6e4)); await take(g); const full = g.s.gems; A.ok(full > at + 1100); await db.query(`update ${s}.mail set until = now() - interval '1 day' where id = $1`, [e]);
  const other = (await one(`insert into indiz.pay_orders (srv, email, item, satang, live, state, session) values (${3 - srv}, 'a@x', 'gem1', 6900, true, 'done', 'slip') returning id`)).id, gone = (await one(`insert into indiz.pay_orders (srv, email, item, satang, live, state, session, gone) values (${srv}, 'a@x', 'helios1', 3500, true, 'done', 'slip', true) returning id`)).id;
  const back = async id => { A.equal((await one(`select ${s}.restore('a@x', $1) r`, [id])).r, 'กู้แล้ว'); await db.exec(`update ${s}.members set token = encode(sha256('a@x'), 'hex') where email = 'a@x'`); return new Game(Core.cleanSave(await L.cloud('a@x'))); };
  const h = await back(bk); A.equal(h.s.gems, at); await take(h); A.equal(h.s.gems, full); await take(h); A.equal(h.s.gems, full); A.deepEqual((await db.query('select state from indiz.pay_orders where id = any($1)', [[other, gone, p0]])).rows.map(r => r.state), ['done', 'done', 'done']); A.ok((await one(`select done from ${s}.mail where id = $1`, [m0])).done);
  // กู้กลับไปชุดล่าสุด (มีของครบแล้ว): ไม่ได้ซ้ำ
  const top = (await one(`select max(id) id from ${s}.backups`)).id, k = await back(top); A.equal(k.s.gems, full); await take(k); A.equal(k.s.gems, full); const k2 = await back(bk); await take(k2); A.equal(k2.s.gems, full);
});
test('ปิดสวิตช์แล้วเริ่มเกมใหม่ เปิดกลับมาต้องไม่ได้ผลสุ่มของเกมเก่าและไม่เสียเพชร', skip, async () => {
  const L = await lab('indiz2', 2), a = await L.member('a@x', rich()); await a.pull(); await a.S.sync(); await L.level(0); await a.S.sync(); const at = await a.S.Member.fresh(); A.equal(at, 2);
  const g = rich({ name: 'ใหม่' }); g.roll = at; const b = L.device('a@x', 'a@x', g); await b.S.Member.ready; await b.S.sync(); await L.one('select indiz2.roll_sync() n'); await L.level(2); const was = [b.s.gems, heroes(b.s)]; await b.S.sync(); A.deepEqual([b.s.gems, heroes(b.s)], was); A.ok(!b.log.includes('kicked')); A.equal((await b.pull()).length, 10);
  await L.level(0); const n = await L.member('n@x', rich()); A.equal(await n.S.Member.fresh(), 0); A.ok(await L.cloud('n@x')); // ไม่เคยสุ่มบนเซิร์ฟเวอร์: แบบเดิม
  A.match(require('./lab.js').ui, /const canWipe = \(\) => !Member\.email && !linked\(game\.s\)/); // ผูกบัญชีแล้วไม่มีปุ่มเริ่มใหม่ จึงไม่มีทางเริ่มใหม่โดยเซิร์ฟเวอร์ไม่รู้
});
for (const s of ['indiz', 'indiz2']) test(`${s}: แอดมินเปิด ตั้งเวลา ปิดตู้เรทอัพ มีผลกับเกมและการสุ่มจริง แยกเซิร์ฟเวอร์ คนอื่นตั้งไม่ได้`, skip, async () => {
  const L = await lab(s, 2), b = 'up_theia', a = await L.member('a@x', rich({ gems: 1e5 })), gm = '00000000-0000-0000-0000-000000000001', set = (from_, to_ = null, banner = b) => L.call('authenticated', `${s}_admin_ban`, { banner, from_, to_ }), pull = () => L.edge({ token: 'a@x', kind: 'pull', n: 10, banner: b }), iso = d => new Date(Date.now() + d).toISOString();
  await L.db.exec(`insert into auth.users values ('${gm}', 'gm@x')`); await A.rejects(set(iso(-1000)), 'ยังไม่ใช่แอดมิน'); for (const f of ['bans', 'ban']) await A.rejects(L.call('anon', `${s}_admin_${f}`, f === 'ban' ? { banner: b, from_: null, to_: null } : {}), /permission denied/); await L.db.exec(`select indiz.admin_add('gm@x'); set t.uid = '${gm}'`);
  A.deepEqual(a.S.Member.bans, {}); A.ok(!a.S.game.banOn(b)); await A.rejects(pull(), /ตู้นี้ปิดแล้ว/);
  const r = await set(iso(-1000)); A.ok(r.bans[b][0] > 1e12 && r.bans[b][1] === 0); a.S.game.bans = (await L.call('anon', `${s}_config`, {})).bans; A.ok(a.S.game.banOn(b)); A.equal((await pull()).row.arg.banner, b);
  A.deepEqual((await L.call('anon', `${s === 'indiz' ? 'indiz2' : 'indiz'}_config`, {})).bans, {}, 'อีกเซิร์ฟเวอร์ไม่เปลี่ยน');
  await a.S.sync(); await set(iso(6e4), iso(12e4)); await A.rejects(pull(), /ตู้นี้ปิดแล้ว/); await set(null); await A.rejects(pull(), /ตู้นี้ปิดแล้ว/); A.deepEqual((await L.call('authenticated', `${s}_admin_bans`, {})).bans[b], [0, 0]);
  for (const v of [[iso(0), iso(-5000)], [null, iso(5000)], [iso(9000), iso(5000)]]) await A.rejects(set(...v), /เวลาปิดต้อง/); for (const k of ['all', '', 'up_A', null]) await A.rejects(set(iso(0), null, k), /ไม่มีตู้นี้/);
  A.equal((await L.one(`select count(*)::int n from ${s}.audit where act = 'banner'`)).n, 3); for (const role of ['anon', 'authenticated']) { await L.db.exec('set role ' + role); await A.rejects(L.db.query(`select * from ${s}.bans`)); await L.db.exec('reset role'); }
});
