// หลอดโหลดหน้าเข้าเกม: เลขมาจากของที่โหลดจริง ไม่ถอยหลัง ไม่ถึง 100 ก่อนเสร็จ
const test = require('node:test'), A = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm'), read = f => fs.readFileSync(path.join(__dirname, '../game', f), 'utf8');
function open(lang) {
  const E = {}, on = {}, T = [], el = id => E[id] ||= { style: {}, setAttribute() {} }, w = { Lang: { id: lang } };
  vm.runInNewContext(read('load.js'), { window: w, Lang: w.Lang, setTimeout: (f, ms, a) => T.push(() => f(a)), clearTimeout() {}, document: { getElementById: el, addEventListener: (n, f) => { on[n] = f; }, removeEventListener() {} } });
  return { E, T, B: w.Boot, js: a => on.load({ target: { tagName: 'SCRIPT', async: !!a } }), n: () => parseInt(E.loadN ? E.loadN.textContent : 0) };
}
test('เลขเดินตามไฟล์และภาพ ไม่ถอยหลัง เสร็จแล้วซ่อน', () => {
  const o = open('th'); let last = 0; o.js(true); A.equal(o.n(), 0); for (let i = 0; i < 40; i++) { o.js(); A.ok(o.n() >= last && o.n() <= 20); last = o.n(); } A.equal(last, 20);
  for (let i = 1; i <= 50; i++) { o.B.pics(i / 50); A.ok(o.n() >= last && o.n() < 100); last = o.n(); } A.equal(last, 99); o.B.done(); A.equal(o.n(), 100); A.equal(o.E.load.hidden, true);
});
test('เลขไม่ขยับนานบอกว่าเน็ตช้า ทั้งสองภาษา', () => { for (const [l, t] of [['th', /ไม่ได้ค้าง/], ['en', /^Slow/]]) { const o = open(l); o.B.pics(.5); o.T.at(-1)(); A.match(o.E.loadS.textContent, t); A.equal(o.n(), 40); } });
test('ต่อกับหน้าเกมครบ และจำนวนสคริปต์ใกล้เคียงของจริง', () => {
  const h = read('index.html'), n = [...h.matchAll(/<script src="[a-z_]+\.js">/g)].length, N = +read('load.js').match(/var N = (\d+)/)[1]; A.ok(Math.abs(n - N) <= 4, `สคริปต์ ${n} ตัว แก้ N ใน load.js`);
  A.ok(h.indexOf('src="load.js"') < h.indexOf('<body>')); A.match(read('view.js'), /Boot\.pics\(got \/ names\.length\)/); A.match(read('ui.js'), /viewReady\.then\(\(\) => \{ Boot\.done\(\)/);
});
