// ทดสอบระบบสมาชิก CBT: npm test
const test = require('node:test'), A = require('node:assert'), fs = require('fs'), os = require('os'), path = require('path'), { execFileSync } = require('child_process');
const { createApp } = require('./server.js'), { newSave, cleanSave, Game } = require('../game/core.js');
const open = (t, o) => new Promise(r => { const s = createApp({ dbFile: ':memory:', ...o }); t.after(() => new Promise(ok => { s.close(ok); s.closeAllConnections(); })); s.listen(0, '127.0.0.1', () => r('http://127.0.0.1:' + s.address().port)); });
const caller = base => async (n, b, h = {}) => { const r = await fetch(`${base}/api/member/${n}`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...h }, body: JSON.stringify(b) }); return { c: r.status, ...(await r.json()) }; };
const save = best => ({ ...newSave(), heroes: { suriyan: { lv: 1, star: 1, dup: 0 } }, best, stage: best });

test('สมัคร บันทึก และเข้าจากเครื่องอื่น', async t => {
  const call = caller(await open(t)), a = await call('join', { email: ' Tester@Example.com ' });
  A.equal(a.email, 'tester@example.com'); A.equal(a.isNew, true); A.equal(a.save, null);
  const s = save(9); s.shop.player = 'a'.repeat(32); A.equal((await call('save', { token: a.token, save: s })).c, 200);
  const b = await call('join', { email: 'tester@example.com' }); A.equal(b.isNew, false); A.equal(b.save.best, 9); A.equal(b.save.shop.player, '', 'รหัสรับของต้องไม่หลุด');
  A.equal((await call('save', { token: a.token, save: save(1) })).c, 401); // เครื่องเก่าทับไม่ได้
  A.equal((await call('save', { token: b.token, save: save(12) })).c, 200); await call('leave', { token: b.token }); A.equal((await call('save', { token: b.token, save: s })).c, 401);
});
test('ผู้เล่นบนแผนที่: แยกบท อันดับรวม และไม่หลุดข้อมูลส่วนตัว', async t => {
  const call = caller(await open(t)), u = {}, put = async (n, best, o = {}) => { u[n] = (await call('join', { email: n + '@secret.com' })).token; A.equal((await call('save', { token: u[n], save: { ...save(best), name: 'ชื่อ' + n, icon: 'suriyan', kills: 40, ...o } })).c, 200); };
  await put('a', 4); await put('b', 10); await put('c', 11); await put('d', 187); for (let i = 0; i < 12; i++) await put('x' + i, 7);
  const p0 = await call('map', { token: u.a, page: 0 }); A.deepEqual(p0.list.filter(p => p.best !== 7).map(p => [p.name, p.best, p.me]), [['ชื่อb', 10, false], ['ชื่อa', 4, true]]);
  A.equal(p0.list.filter(p => p.best === 7).length, 10); A.equal(p0.list.find(p => p.best === 7).n, 12); A.deepEqual(Object.keys(p0.list[0]).sort(), ['best', 'frame', 'icon', 'kills', 'me', 'n', 'name', 'star', 'team']); A.ok(!JSON.stringify(p0).includes('secret'));
  A.deepEqual((await call('map', { token: u.a, page: 1 })).list.map(p => p.best), [11]); const all = (await call('map', { token: u.a, page: null })).list; A.equal(all.length, 16); A.equal(all[0].best, 187);
  const h = (lv, star) => ({ lv, star, dup: 7 }); await put('t', 300, { heroes: { suriyan: h(50, 5), pan: h(40, 11), chloris: h(3, 1) }, team: ['chloris'], teams: [['chloris'], ['pan', 'suriyan'], []], teamNo: 1, runes: { list: [{ id: 1, set: 'rage', c: 'red', star: 6, lv: 9, sub: [['crit', .1]], by: 'pan', at: 0, g: 2 }] } }); // ทีมลงด่าน ไม่ใช่ทีมที่อยู่ในดันเจี้ยน
  A.deepEqual((await call('map', { token: u.a, page: null })).list[0].team, [{ id: 'pan', star: 11, lv: 40, runes: [[0, 'rage', 6, 9]] }, { id: 'suriyan', star: 5, lv: 50, runes: [] }]);
  A.equal((await call('map', { token: 'x', page: 0 })).c, 401); A.equal((await call('map', { token: u.a, page: 'zz' })).c, 200);
});
test('ข้อมูลผิดและกดรัว', async t => {
  const call = caller(await open(t));
  for (const email of ['', 'abc', 'a@b', 'a b@c.com', '<x>@c.com', 5, null, 'a'.repeat(260) + '@c.com']) A.equal((await call('join', { email })).c, 400, String(email));
  const { token } = await call('join', { email: 'x@c.com' }); for (const s of [null, {}, { v: 1 }, { v: 1, heroes: { evil: {} } }]) A.equal((await call('save', { token, save: s })).c, 400);
  A.equal((await call('save', { token: { a: 1 }, save: save(1) })).c, 401); A.equal((await call('constructor', {})).c, 404);
  let c; for (let i = 0; i < 11; i++) c = (await call('join', { email: 'x@c.com' })).c; A.equal(c, 429);
});
test('เปิดให้เว็บเกมคนละที่อยู่เรียกได้เฉพาะที่ตั้งไว้', async t => {
  const base = await open(t, { origin: 'https://game.test' }), pre = o => fetch(base + '/api/member/join', { method: 'OPTIONS', headers: { Origin: o } });
  A.equal((await pre('https://game.test')).headers.get('access-control-allow-origin'), 'https://game.test'); A.equal((await pre('https://evil.test')).headers.get('access-control-allow-origin'), null);
  A.equal((await (await fetch(base + '/api/member/config')).json()).open, true);
});
test('เซฟสำรอง กู้ และลบบัญชี', async t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'indiz-')), dbFile = path.join(dir, 'orders.db');
  const base = await open(t, { dbFile }); t.after(() => fs.rmSync(dir, { recursive: true, maxRetries: 5, retryDelay: 100 })); // ลบหลังเซิร์ฟเวอร์ปิด ไม่งั้น Windows ยังล็อกไฟล์อยู่
  const call = caller(base), email = 'k@c.com', cli = (...a) => execFileSync(process.execPath, [path.join(__dirname, 'members.js'), ...a], { env: { ...process.env, DATA_DIR: dir, DATA_DB: '' }, encoding: 'utf8' });
  let u = await call('join', { email }); await call('save', { token: u.token, save: save(50) }); await call('save', { token: u.token, save: save(1) });
  A.match(cli('list'), /k@c\.com",1,/); const id = /^(\d+) .*ด่าน 50/m.exec(cli('backups', email))[1]; cli('restore', email, id);
  u = await call('join', { email }); A.equal(u.save.best, 50); cli('delete', email); A.equal((await call('join', { email })).isNew, true);
});
test('เซฟสำรองรายวัน: ดันทิ้งในวันเดียวไม่ได้ เก็บ 7 วัน', async t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'indiz-')), dbFile = path.join(dir, 'orders.db'), call = caller(await open(t, { dbFile })); t.after(() => fs.rmSync(dir, { recursive: true, maxRetries: 5, retryDelay: 100 }));
  const { token } = await call('join', { email: 'd@c.com' }), put = n => call('save', { token, save: save(n) }); await put(500); for (const n of [90, 80, 70, 60, 50, 40, 30, 20]) await put(n);
  const db = new (require('node:sqlite').DatabaseSync)(dbFile), l = w => db.prepare(`SELECT * FROM backups WHERE day IS ${w} NULL ORDER BY id`).all().map(b => JSON.parse(b.save).best);
  A.deepEqual(l('NOT'), [500]); A.equal(l('').length, 5); A.ok(!l('').includes(500));
  for (let i = 0; i < 6; i++) { for (const r of db.prepare('SELECT id FROM backups WHERE day IS NOT NULL ORDER BY day').all()) db.prepare("UPDATE backups SET day = date(day, '-1 day') WHERE id = ?").run(r.id); await put(600 + i); }
  A.deepEqual(l('NOT'), [500, 20, 600, 601, 602, 603, 604]); db.exec("UPDATE backups SET day = date(day, '-30 days') WHERE day IS NOT NULL"); await put(700); A.deepEqual(l('NOT'), [20, 600, 601, 602, 603, 604, 605]); db.close();
});
test('cleanSave: เซฟจริงไม่เพี้ยน และตัดค่าอันตราย', () => {
  const g = new Game({ heroes: { suriyan: { lv: 1, star: 1, dup: 0 } }, gems: 9e4, best: 30, stage: 30 }); g.pull(10, 'x'); for (let i = 0; i < 3; i++) g.loot('golem', 4, true); for (const h of g.owned()) g.autoEquip(h); g.quest('2026-1-1'); g.s.icon = 'suriyan'; g.s.shop.receipts = ['ord_a-1'];
  const raw = JSON.parse(JSON.stringify(g.s)); A.deepEqual(cleanSave(raw), raw); A.deepEqual(Object.keys(newSave()).filter(k => !(k in cleanSave(raw))), []);
  const x = '"><img src=x onerror=alert(1)>', e = cleanSave({ ...raw, icon: x, freeDay: x, team: [x], gold: x, extra: x, heroes: { suriyan: { lv: x, star: 99 }, [x]: {} }, relics: { [x]: 1, sword: x }, quest: { day: x, got: [x] }, shop: { receipts: [x], day: x, player: x }, runes: { list: [{ ...raw.runes.list[0], set: x }, { ...raw.runes.list[1], by: x, lock: x, sub: [[x, 1], ['crit', x]] }], floor: { golem: x } } });
  A.ok(!JSON.stringify(e).includes('onerror')); A.equal(e.heroes.suriyan.star, 15); A.equal(e.runes.list.length, 1); new Game(e);
});
test('หลังพร็อกซีหลายชั้น: กันกดรัวแยกตาม IP จริงของผู้เล่น', async t => {
  const call = caller(await open(t, { trustProxy: true, ipHeader: 'cf-connecting-ip' })), hit = (ip, i) => call('join', { email: `u${ip}-${i}@example.com` }, { 'cf-connecting-ip': ip, 'x-forwarded-for': `${ip}, 10.0.0.1` });
  let c = 200, i = 0; while (c === 200 && i < 200) c = (await hit('1.1.1.1', i++)).c; A.equal(c, 429); A.equal((await hit('2.2.2.2', 0)).c, 200);
});
