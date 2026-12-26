// ทดสอบ setup.sql กับ PostgreSQL จริง:  PG_URL=postgres://... PGRST_URL=http://... node --test supabase/test.js
// PGRST_URL = PostgREST ที่ใช้ role anon ชี้ฐานข้อมูลเดียวกัน (Supabase ใช้ตัวนี้)  ห้ามชี้ไปโปรเจกต์จริง เพราะเทสต์สร้างบัญชี
const test = require('node:test'), A = require('node:assert'), { execFileSync } = require('child_process'), { newSave, cleanSave, Game } = require('../game/core.js');
const { PG_URL, PGRST_URL } = process.env, o = { skip: !PG_URL || !PGRST_URL ? 'ไม่ได้ตั้ง PG_URL และ PGRST_URL' : false };
const sql = q => execFileSync('psql', [PG_URL, '-qAtc', q], { encoding: 'utf8' }).trim(), save = best => ({ ...newSave(), heroes: { suriyan: { lv: 1, star: 1, dup: 0 } }, best, stage: best });
let ip = 0; const call = async (n, b, h = {}) => { const r = await fetch(`${PGRST_URL}/rpc/indiz_${n}`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'cf-connecting-ip': '9.9.9.' + ip, ...h }, body: JSON.stringify(b) }); return { c: r.status, ...(await r.json()) }; };
const mail = n => `${n}${process.pid}@example.com`;
test('สมัคร บันทึก และเข้าจากเครื่องอื่น', o, async () => {
  const e = mail('a'), a = await call('join', { email: ` ${e.toUpperCase()} ` }); A.equal(a.c, 200); A.equal(a.email, e); A.equal(a.isNew, true); A.equal(a.save, null); A.match(a.token, /^[0-9a-f]{64}$/);
  const s = save(9); s.shop.player = 'a'.repeat(32); A.equal((await call('save', { token: a.token, save: s })).c, 200);
  const b = await call('join', { email: e }); A.equal(b.isNew, false); A.equal(b.save.best, 9); A.equal(b.save.shop.player, '');
  const old = await call('save', { token: a.token, save: save(1) }); A.equal(old.c, 401); A.equal(old.code, 'PT401');
  A.equal((await call('save', { token: b.token, save: save(12) })).c, 200); A.equal((await call('leave', { token: b.token })).c, 200); A.equal((await call('save', { token: b.token, save: s })).c, 401);
  A.ok(!sql(`select token from indiz.members where email = '${e}'`)); A.equal(sql(`select count(*) from indiz.members where token = '${b.token}'`), '0');
});
test('เซฟของเกมจริงไปกลับไม่เพี้ยน', o, async () => {
  const g = new Game({ heroes: { suriyan: { lv: 1, star: 1, dup: 0 } }, gems: 9e4, best: 30, stage: 30 }); g.pull(10, 'x'); for (let i = 0; i < 200; i++) g.loot('golem', 4, true); g.s.gold = 1.2345678901234567e290; const raw = JSON.parse(JSON.stringify(g.s));
  const { token } = await call('join', { email: mail('g') }); A.equal((await call('save', { token, save: raw })).c, 200); A.deepEqual(cleanSave((await call('join', { email: mail('g') })).save), raw);
});
test('ผู้เล่นบนแผนที่: แยกบท อันดับรวม และไม่หลุดข้อมูลส่วนตัว', o, async () => {
  const u = {}, put = async (n, best, more = {}) => { ip++; u[n] = (await call('join', { email: mail('map' + n) })).token; A.equal((await call('save', { token: u[n], save: { ...save(best), name: 'ชื่อ' + n, icon: 'suriyan', kills: 40, ...more } })).c, 200); };
  await put('a', 5004); await put('b', 5010); await put('c', 5011); await put('d', 5007, { kills: 'x', name: 'ก'.repeat(99), icon: { a: 1 } }); for (let i = 0; i < 12; i++) await put('x' + i, 5008);
  const p = await call('map', { token: u.a, page: 500 }); A.equal(p.c, 200); A.deepEqual(p.list.filter(p => p.best !== 5008).map(p => [p.best, p.me, p.kills]), [[5010, false, 40], [5007, false, 0], [5004, true, 40]]);
  A.equal(p.list.filter(p => p.best === 5008).length, 10); A.equal(p.list.find(p => p.best === 5008).n, 12); A.equal(p.list.find(p => p.best === 5007).name.length, 16); A.equal(p.list[0].star, 1);
  A.deepEqual(Object.keys(p.list[0]).sort(), ['best', 'icon', 'kills', 'me', 'n', 'name', 'star', 'team']); A.ok(!JSON.stringify(p).includes('example.com'));
  const all = (await call('map', { token: u.a, page: null })).list; A.ok(all.length <= 50); A.equal(all[0].best, 5011); A.equal((await call('map', { token: 'x', page: 0 })).c, 401);
});
test('ข้อมูลผิดและกดรัว', o, async () => {
  for (const email of ['', 'abc', 'a@b', 'a b@c.com', '<x>@c.com', null, 'a'.repeat(260) + '@c.com']) A.equal((await call('join', { email })).c, 400, String(email));
  const e = mail('x'), { token } = await call('join', { email: e }); for (const s of [null, {}, [], 5, { v: 1 }, { v: 1, heroes: {} }, { ...save(1), best: '1;x' }, { ...save(1), best: -1 }]) A.equal((await call('save', { token, save: s })).c, 400, JSON.stringify(s));
  A.equal((await call('save', { token, save: { ...save(1), x: 'x'.repeat(3e5) } })).c, 413); A.equal((await call('save', { token: null, save: save(1) })).c, 401);
  let c; for (let i = 0; i < 10; i++) c = (await call('join', { email: e })).c; A.equal(c, 429);
  ip++; c = 200; let i = 0; while (c === 200 && i < 99) c = (await call('join', { email: mail('r' + i++) })).c; A.equal(c, 429); A.equal(i, 61); ip++; A.equal((await call('join', { email: mail('ok') })).c, 200);
});
test('เว็บแตะตารางหรือฟังก์ชันภายในไม่ได้', o, async () => {
  for (const t of ['members', 'backups', 'hits']) { const r = await fetch(`${PGRST_URL}/${t}`), q = await fetch(`${PGRST_URL}/${t}`, { headers: { 'Accept-Profile': 'indiz' } }); A.ok(!r.ok && !q.ok); }
  for (const q of ['select * from indiz.members', "select indiz.remove('a')", "select indiz.restore('a',1)", 'select * from indiz.list', "select indiz.auth('a')"]) A.throws(() => execFileSync('psql', [PG_URL, '-qAtc', `set role anon; ${q}`], { stdio: 'pipe' }), /permission denied/, q);
});
test('เซฟสำรอง กู้ และลบบัญชี', o, async () => {
  const e = mail('k'); let u = await call('join', { email: e }); await call('save', { token: u.token, save: save(50) }); await call('save', { token: u.token, save: save(1) });
  const id = sql(`select id from indiz.saves('${e}') where best = '50'`); A.equal(sql(`select indiz.restore('${e}', ${id})`), 'กู้แล้ว'); u = await call('join', { email: e }); A.equal(u.save.best, 50);
  for (let i = 9; i; i--) await call('save', { token: u.token, save: save(i) }); A.equal(sql(`select count(*) from indiz.backups where email = '${e}' and day is null`), '5');
  A.equal(sql(`select indiz.remove('${e}')`), 'ลบแล้ว'); A.equal(sql(`select count(*) from indiz.backups where email = '${e}'`), '0'); A.equal((await call('join', { email: e })).isNew, true);
});
