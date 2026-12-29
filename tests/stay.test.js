// กันหน้าจอดับ: ขอตอนเริ่มเกม ขอใหม่เมื่อกลับมาที่แอป ปิดแล้วต้องปล่อยจริง และจำค่าไว้
const test = require('node:test'), A = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm'), code = fs.readFileSync(path.join(__dirname, '../game/stay.js'), 'utf8');
const wait = () => new Promise(r => setImmediate(r));
function open({ keep = {}, fail = false, none = false } = {}) {
  const on = {}, w = { fail, n: 0, live: 0, tick: null, keep };
  const document = { hidden: false, addEventListener: (k, f) => { on[k] = f; } }, navigator = none ? {} : { wakeLock: { async request() { w.n++; if (w.fail) throw new Error('NotAllowedError'); w.live++; let f = () => {}; const l = { released: false, addEventListener: (k, g) => { f = g; }, async release() { if (l.released) return; l.released = true; w.live--; f(); } }; w.lock = l; return l; } } };
  const window = {}; vm.runInNewContext(code, { window, document, navigator, localStorage: { getItem: k => k in keep ? keep[k] : null, setItem: (k, v) => { keep[k] = v; } }, setInterval: f => { w.tick = f; } });
  w.hide = async h => { document.hidden = h; if (h && w.lock) await w.lock.release(); on.visibilitychange(); await wait(); }; w.tap = async () => { on.pointerup(); await wait(); }; return Object.assign(w, { S: window.Stay });
}
test('เริ่มเกมแล้วกันจอดับ สลับแอปกลับมาขอใหม่เอง ไม่ขอซ้อน', async () => {
  const w = open(); await w.S.hold(); A.equal(w.n, 0, 'หน้าเข้าเกมยังไม่ขอ'); w.S.start(); await wait(); A.equal(w.S.state, 'held'); await w.tap(); w.tick(); await wait(); A.equal(w.n, 1);
  await w.hide(true); A.equal(w.live, 0); A.equal(w.S.state, 'off'); A.equal(w.n, 1); await w.hide(false); A.equal(w.live, 1); A.equal(w.S.state, 'held');
});
test('ปิดในตั้งค่าแล้วปล่อยจอและจำไว้ เปิดใหม่ได้', async () => {
  const w = open(); w.S.start(); await wait(); await w.S.set(false); A.equal(w.live, 0); await w.tap(); A.equal(w.live, 0);
  const b = open({ keep: w.keep }); b.S.start(); await wait(); A.equal(b.n, 0); await b.S.set(true); A.equal(b.live, 1); A.equal(open({ keep: w.keep }).S.on, true);
  const c = open(); c.S.start(); c.S.set(false); await wait(); A.equal(c.live, 0, 'ปิดระหว่างรอคำตอบ'); });
test('เครื่องไม่ยอมให้ (ประหยัดแบต) ลองใหม่เมื่อแตะจอ เบราว์เซอร์ที่ไม่รองรับไม่พัง', async () => {
  const w = open({ fail: true }); w.S.start(); await wait(); A.equal(w.S.state, 'no'); w.fail = false; await w.tap(); A.equal(w.S.state, 'held'); await w.S.stop(); A.equal(w.live, 0); await w.tap(); A.equal(w.live, 0);
  const n = open({ none: true }); n.S.start(); await wait(); A.equal(n.S.can(), false); A.equal(n.S.state, 'off'); });
