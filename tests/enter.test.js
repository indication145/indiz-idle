// ลำดับเข้าเกม: แตะเริ่ม > เลือกเซิร์ฟเวอร์ > เข้าสู่ระบบ > เข้าเกม (ผู้ใช้กำหนด 2026-12-31)
const test = require('node:test'), A = require('node:assert'), fs = require('fs'), path = require('path'), { DATA } = require('../game/core.js');
const read = f => fs.readFileSync(path.join(__dirname, '../game', f), 'utf8'), ui = read('ui.js');
const step = (name, end) => { const i = ui.indexOf(name); A.ok(i > 0, name); return ui.slice(i, ui.indexOf(end, i)); };
test('แตะเริ่มแล้วไปเลือกเซิร์ฟเวอร์ก่อนเสมอ ไม่เข้าเกมทันที', () => {
  A.ok(ui.includes("b.id === 'start') enter();")); const src = step('const enter = ', '\n');
  const run = (started, manySrv) => { const log = []; new Function('started', 'manySrv', 'srvShow', 'loginShow', src + '; enter();')(started, manySrv, () => log.push('srv'), () => log.push('login')); return log.join(); };
  A.equal(run(false, true), 'srv'); A.equal(run(false, false), 'login'); A.equal(run(true, true), ''); A.ok(!ui.includes("'เล่นต่อ ด่าน '")); A.ok(!read('index.html').includes('id="srv"'));
});
test('เลือกเซิร์ฟเวอร์: ตัวเดิมไปขั้นเข้าสู่ระบบ ตัวอื่นโหลดใหม่แล้วไปต่อเอง', async () => {
  const src = step('async function setSrv(', '\nfunction loginShow').split('// ขั้นเข้าสู่ระบบ')[0], go = async (id, started) => {
    const log = [], b = {}, S = { Member: { srv: { id: 1 }, setServer: () => true }, dlg: { close: () => log.push('close'), querySelectorAll: () => [b] }, $: () => b, STEPKEY: 'k', sessionStorage: { setItem: k => log.push(k) }, started, srvOk: false, loginShow: () => log.push('login'), store: () => log.push('store'), sync: async () => log.push('sync'), setTimeout: f => 0, location: { reload: () => log.push('reload') }, toast() {} };
    await new Function('S', `with (S) { ${src}; return setSrv(${id}); }`)(S); return log.join(); };
  A.equal(await go(1, false), 'login'); A.equal(await go(1, true), 'close'); A.equal(await go(2, false), 'k,reload'); A.equal(await go(2, true), 'k,store,sync,reload');
});
test('ทุกเซิร์ฟเวอร์มีภาพการ์ด และไฟล์มีจริง', () => { const bg = eval('(' + ui.match(/SRVBG = (\{.*?\})/)[1] + ')'); for (const s of DATA.servers) A.ok(fs.existsSync(path.join(__dirname, `../game/assets/${bg[s.id]}.webp`)), s.name); });
test('เข้าบัญชีแล้วมีสองเซฟ: บัญชีไกลกว่าทุกด้านใช้เลย เครื่องไกลกว่าแม้ด้านเดียวต้องถาม', () => {
  const run = (cloud, mine) => {
    const log = [], S = { KEY: 'k', localStorage: { setItem: k => log.push(k) }, Core: { cleanSave: s => s, newSave: () => 'new' }, game: { s: mine, claimGift: () => null }, Member: { use() {} }, useCloud: s => { log.push(s === 'new' ? 'new' : 'cloud'); return s; }, store() {}, sync: () => new Promise(() => {}), toast() {}, now: () => 0, away: 0, closed: null, choose: null, dlg: { open: false }, welcome() {}, back: null, show: () => log.push('ask'), lineOf: () => '' };
    new Function('S', `with (S) { ${step('const ahead', '\nlet joining')}\n; ${step('function joined(', '\nlet choose')}; joined({ save: S.cloud }); }`)(Object.assign(S, { cloud })); return log.join(); };
  const at = o => ({ name: 'a', pulls: 50, kills: 500, best: 100, tower: 20, heroes: {}, shop: { receipts: [] }, ...o });
  A.equal(run(at(), at({ name: 'b', pulls: 5, kills: 40, best: 12, tower: 0 })), 'cloud'); for (const k of ['pulls', 'kills', 'best', 'tower']) A.equal(run(at(), at({ name: 'b', [k]: 9999 })), 'ask', k);
  A.equal(run(at(), at({ kills: 600 })), 'ask'); A.equal(run(null, at()), ''); A.equal(run(at(), at({ name: 'b', best: 1, pulls: 0 })), 'cloud');
  // บัญชีที่เคยสุ่มบนเซิร์ฟเวอร์แล้ว (roll) เซิร์ฟเวอร์ไม่รับเซฟอื่นมาแทน: ใช้เซฟในบัญชี ของเครื่องที่ไกลกว่าพักไว้
  A.equal(run(at({ roll: 3 }), at({ name: 'b', pulls: 9999 })), 'k-aside,cloud'); A.equal(run(at({ roll: 3 }), at({ name: 'b', pulls: 1 })), 'cloud');
  // เซฟที่เคยอยู่ในบัญชี: ยึดเซฟในบัญชีเสมอ ห้ามถาม (กันย้อนมาสุ่มกาชาใหม่) ของเครื่องที่ไกลกว่าพักไว้
  for (const l of [{ acc: true }, { shop: { receipts: ['cbt-gift'] } }]) { A.equal(run(at(), at(l)), 'cloud'); for (const k of ['pulls', 'kills', 'best', 'tower']) { A.equal(run(at(), at({ ...l, [k]: 9999 })), 'k-aside,cloud'); A.equal(run(at(), at({ ...l, name: 'b', [k]: 9999 })), 'k-aside,cloud'); } A.equal(run(null, at(l)), 'k-aside,new'); }
});
const lab = (over = {}) => { // เกมจริงกับเซิร์ฟเวอร์จำลอง: server.save = เซฟในบัญชี
  const { Game, newSave } = require('../game/core.js'), g = new Game(newSave()), log = [], server = { save: null, ok: true, at: 0 }; g.s.gems = 1e5; g.s.boxes = { ssr: 1 }; g.pull(10, 'd');
  const S = { log, server, Game, game: g, KEY: 'k', localStorage: { removeItem: k => log.push('rm ' + k) }, $: () => ({ classList: { remove() {} } }), dlg: {}, toast: m => log.push(m), store: () => log.push('store'), sync: () => log.push('sync'), kicked: () => log.push('kicked'),
    Member: { email: 'a', ready: Promise.resolve(), get savedAt() { return server.at; }, async save(s) { await 0; if (server.during) server.during(); if (server.kick) { S.Member.email = ''; return false; } if (server.ok) { server.save = JSON.parse(JSON.stringify(s)); server.at++; } return true; }, async leave() { log.push('leave'); S.Member.email = ''; }, async forgetMe() { log.push('forget'); } }, ...over };
  const run = new Function('S', `with (S) { ${step('async function signOut(', '\n// ---------- ประกาศทั้งเซิร์ฟเวอร์')}; return { roll, signOut }; }`)(S); return { S, g, log, server, ...run }; };
const heroes = s => JSON.stringify(s.heroes), pull = g => g.pull(10, 'd');
test('อัญเชิญ: ผลที่เห็นตรงกับที่ส่งขึ้นบัญชีแล้ว แม้เกมเดินต่อระหว่างรอ', async () => {
  for (let i = 0; i < 40; i++) { const l = lab(); l.server.during = () => { l.g.s.kills += 5; l.g.rnd(); }; const r = await l.roll(pull); A.equal(r.length, 10); A.equal(heroes(l.g.s), heroes(l.server.save)); for (const k of ['pulls', 'gems', 'pity', 'ssr']) A.equal(l.g.s[k], l.server.save[k], k); A.ok(l.g.s.acc && l.server.save.acc); A.ok(!l.log.includes('sync')); A.equal(l.g.rnd, Math.random); }
  const l = lab(), o = await l.roll(g => g.openBox('ssr')); A.ok(o.id); A.equal(heroes(l.g.s), heroes(l.server.save)); A.equal(l.server.save.boxes.ssr, 0);
});
test('อัญเชิญตอนส่งเซฟไม่ได้: ไม่เห็นผล ไม่เสียเพชร', async () => {
  for (const [k, v, m] of [['ok', false, /ต่อเซิร์ฟเวอร์ไม่ได้/], ['kick', true, /kicked/]]) { const l = lab(), a = JSON.stringify(l.g.s); l.server[k] = v; A.equal(await l.roll(pull), null); A.equal(JSON.stringify(l.g.s), a); A.match(l.log.join(), m); A.ok(!l.log.includes('store')); }
  const l = lab(); l.S.Member.email = ''; A.equal((await l.roll(pull)).length, 10); A.equal(l.server.save, null); // ไม่ได้เข้าบัญชี: สุ่มในเครื่องตามเดิม
  const w = lab(), [a, b] = await Promise.all([w.roll(pull), w.roll(pull)]); A.ok(a && !b); // กดซ้ำระหว่างรอ
});
test('ออกจากบัญชี: เซฟต้องขึ้นบัญชีก่อนจึงลบออกจากเครื่อง', async () => {
  const l = lab(); A.equal(await l.signOut(), ''); A.equal(l.log.join(), 'leave,forget,rm k'); A.ok(l.server.save.acc);
  const b = lab(); b.server.ok = false; A.match(await b.signOut(), /ยังออกไม่ได้/); A.equal(b.log.join(), '');
});
test('ช่อง acc อยู่รอดผ่าน cleanSave', () => { const { newSave, cleanSave, Game } = require('../game/core.js'), g = new Game(newSave()); g.pull(1, 'd'); A.equal(cleanSave(g.s).acc, false); g.s.acc = true; A.equal(cleanSave(g.s).acc, true); });
test('โดนเข้าบัญชีจากเครื่องอื่น: ออกไปหน้าเข้าเกม ไม่มีปุ่มเล่นต่อ', () => {
  const src = step('const kickNote = ', '\n// ออกจากบัญชี'); A.ok(!src.includes('signup(') && !src.includes('data-act')); A.ok(ui.includes("go === 'kick') kickNote();"));
  const run = o => { const log = [], box = { k: 'x' }, S = { KEY: 'k', STEPKEY: 's', started: true, halted: false, game: { s: { best: 9 } }, Member: { banned: '' }, OK: t => t, esc: t => t, show: t => log.push(t), location: { reload: () => log.push('reload') }, sessionStorage: { setItem: (k, v) => log.push(k + '=' + v) }, localStorage: { setItem: (k, v) => { box[k] = v; }, removeItem: k => { delete box[k]; } }, ...o };
    const f = new Function('S', `with (S) { ${src}; return kicked; }`)(S); f(); f(); return { log: log.join(), box, S }; };
  const r = run(); A.equal(r.log, 's=kick,reload'); A.ok(r.S.halted && !r.box.k); A.equal(JSON.parse(r.box['k-aside']).best, 9);
  const b = run({ Member: { banned: 'โกง' } }); A.match(b.log, /บัญชีถูกระงับ/); A.ok(!b.log.includes('reload') && b.box.k);
});
test('เริ่มเกมใหม่ทั้งหมด: ผูกบัญชีแล้วทำไม่ได้ ไม่ผูกต้องพิมพ์ชื่อให้ตรง', () => {
  const src = step('const canWipe = ', '\n// ---------- ประกาศ'), link = step('const linked = ', ' //'); A.ok(!ui.includes('data-act="reset"') && !/ reset\(b\)/.test(ui)); A.match(ui, /canWipe\(\) \? '<button class="plain warn wipeb"/);
  const run = (typed, o = {}) => { const log = [], box = { value: typed }, s = { name: 'Kana', heroes: {}, runes: { list: [] }, shop: { receipts: [] }, ...o.s }, S = { NONAME: 'นักเดินทาง', rolling: false, game: { s }, Member: { email: '' }, $: () => box, esc: t => t, lineOf: () => '', show: () => log.push('show'), anew: n => log.push('anew' + n), redraw() {}, tale: () => log.push('tale'), ...o.S };
    new Function('S', `with (S) { ${link}; ${src}; wipeShow(); wipeGo(); }`)(S); return log.join(); };
  A.equal(run('Kana'), 'show,anew0,tale'); A.equal(run(' kana '), 'show,anew0,tale'); for (const v of ['', 'Kan', 'Kana2']) A.equal(run(v), 'show'); A.equal(run('นักเดินทาง', { s: { name: '' } }), 'show,anew0,tale'); A.equal(run('', { s: { name: '' } }), 'show');
  A.equal(run('Kana', { S: { Member: { email: 'a@x' } } }), ''); A.equal(run('Kana', { s: { acc: true } }), ''); A.equal(run('Kana', { s: { shop: { receipts: ['cbt-gift'] } } }), ''); A.equal(run('Kana', { S: { rolling: true } }), '');
});
