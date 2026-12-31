// ระบบ 2 ภาษา: node --test tests/lang.test.js  ข้อความใหม่ที่ยังไม่แปล = เตือนเฉยๆ (ในเกมอังกฤษคงเป็นไทย) ไม่ทำให้ deploy ล้ม
const test = require('node:test'), A = require('node:assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm');
const M = require('../tools/make_en.js'), read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), r = M.run(M.load()), TH = /[\u0e01-\u0e3e\u0e40-\u0e5b]/;
const core = src => { const m = { exports: {} }; vm.runInNewContext(src, { module: m, exports: m.exports, console, setTimeout, clearTimeout, Math, Date, JSON }); return m.exports; };
test('แปลงได้ทุกไฟล์ และค่าที่เกมเติมให้ ({0}) ครบทุกข้อความ', t => {
  A.deepEqual(r.bad, []); A.deepEqual(Object.keys(r.out).sort(), [...M.FILES, 'page'].sort()); A.ok(r.used.size > 2000);
  if (r.miss.size) t.diagnostic(`ยังไม่แปล ${r.miss.size} ข้อความ ดูด้วย node tools/make_en.js --todo`); A.ok(r.miss.size < 200, 'ค้างแปลมากเกินไป');
  for (const [k, v] of Object.entries(M.load())) if (TH.test(v)) A.ok(['ไทย', 'Language / ภาษา'].includes(v), `คำแปลมีไทยปน: ${k}`);
});
test('ชุดอังกฤษต่างจากไทยแค่ข้อความ ตัวเลขและ id ในเกมเท่ากัน', () => {
  const a = require('../game/core.js').DATA, b = core(r.out.core).DATA, look = (x, y, at) => {
    if (typeof x === 'string') { if (x !== y) A.ok(TH.test(x), at); return; } if (typeof x === 'function') return A.equal(typeof y, 'function', at);
    if (x && typeof x === 'object') { A.deepEqual(Object.keys(y), Object.keys(x), at); for (const k in x) look(x[k], y[k], `${at}.${k}`); return; } A.ok(Object.is(x, y), at); };
  look(a, b, 'DATA'); A.equal(b.heroes.suriyan.name, 'Helios');
});
test('สุ่มกาชา อัพดาว และรางวัลเช็คชื่อให้ผลเท่ากันทั้งสองภาษา', () => {
  const play = C => { let z = 7; const g = new C.Game(null); g.rnd = () => (z = z * 16807 % 2147483647) / 2147483647; g.s.gems = 1e6; const day = '2026-12-31', o = [g.pull(1, day)]; for (let i = 0; i < 20; i++) o.push(g.pull(10, day)); o.push(g.claimCheck(day)); for (const id in g.s.heroes) g.starUp(id); return JSON.parse(JSON.stringify([o.map(x => x && (x.results || x)), g.s.heroes, g.s.gems])); };
  const strip = v => JSON.stringify(v, (k, x) => typeof x === 'string' && k !== 'id' ? '' : k === 'last' ? 0 : x); A.equal(strip(play(core(r.out.core))), strip(play(require('../game/core.js'))));
});
test('รายการสคริปต์ชุดอังกฤษเรียงเหมือน index.html และมีไฟล์จริงทุกไฟล์', () => {
  const l = M.scripts().map(s => s[0]), h = read('game/index.html'), all = [...h.split('<body>')[1].matchAll(/<script src="([a-z_]+\.js)"/g)].map(m => m[1]);
  A.deepEqual(l.map(f => f.replace('en/', '')), all); for (const f of all) A.ok(fs.existsSync(path.join(M.G, f)), f); for (const f of M.FILES) A.ok(l.includes(`en/${f}.js`), f);
  A.ok(h.indexOf('src="lang.js"') > h.indexOf('name="indiz-build"') && h.indexOf('Lang.load()') < h.indexOf('src="core.js"')); A.match(read('.github/workflows/deploy.yml'), /make_en\.js[\s\S]*stamp\.sh/);
  A.match(read('game/privacy.html') + read('game/ui.js'), /langRow\(\)/);
});
const lang = o => { const w = {}, wrote = []; vm.runInNewContext(read('game/lang.js'), { window: w, document: { querySelector: () => null, write: s => wrote.push(s) }, localStorage: { getItem: k => o.store[k] ?? null, setItem: (k, v) => { o.store[k] = v; }, key: i => Object.keys(o.store)[i], get length() { return Object.keys(o.store).length; } }, navigator: { languages: o.langs || ['en-US'] }, Intl: { DateTimeFormat: () => ({ resolvedOptions: () => ({ timeZone: o.zone || 'Europe/Paris' }) }) } }); return Object.assign(w.Lang, { wrote }); };
test('ค่าเริ่มต้น: ผู้เล่นเดิม ภาษาไทย หรืออยู่ไทย = ไทย  นอกนั้นอังกฤษ  เลือกเองแล้วจำไว้', () => {
  A.equal(lang({ store: {} }).id, 'en'); A.equal(lang({ store: { 'indiz-idle-save': '{}' } }).id, 'th'); A.equal(lang({ store: { 'indiz-idle-save-2': '{}' } }).id, 'th');
  A.equal(lang({ store: {}, langs: ['en-US', 'th-TH'] }).id, 'th'); A.equal(lang({ store: {}, zone: 'Asia/Bangkok' }).id, 'th');
  const store = { 'indiz-idle-save': '{}' }, a = lang({ store }); A.equal(a.wrote.length, 0); a.set('en'); const b = lang({ store }); A.equal(b.id, 'en'); A.equal(b.wrote.length, 1);
});
test('ข้อความจากเซิร์ฟเวอร์แปลครบทุกข้อความที่ผู้เล่นเจอได้', t => {
  const L = lang({ store: {} }), sql = ['setup', 'arena', 'raid', 'friend'].map(f => read(`supabase/${f}.sql`)).join('\n') + read('supabase/code.sql').split('create or replace function public.indiz_admin')[0];
  const said = [...sql.matchAll(/indiz\.bad\(\d+, '([^']+)'\)/g), ...sql.matchAll(/'error', '([^']+)'/g)].map(m => m[1]), left = said.filter(s => !L.ERR[s]); if (left.length) t.diagnostic('ยังไม่แปล: ' + left.join(' | '));
  A.ok(said.length > 25 && left.length < 5); A.equal(L.err('บัญชีนี้ถูกระงับ: spam'), 'Account suspended: spam'); A.equal(lang({ store: {}, zone: 'Asia/Bangkok' }).err('ไม่พบ'), 'ไม่พบ');
});
