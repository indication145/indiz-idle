// ภาพใหญ่หน้าฮีโร่ขยับเบาๆ (live.js): node --test tests/live.test.js
const { test } = require('node:test'), A = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm'), read = f => fs.readFileSync(path.join(__dirname, '../game', f), 'utf8');
function open({ only = null, calm = false, level = 2, gl = true, taint = false } = {}) {
  const w = { up: 0, draws: 0, raf: null, k: [] }, G = new Proxy({}, { get: (t, k) => k === 'texImage2D' ? () => { if (taint) throw new Error('SecurityError'); w.up++; } : k === 'drawArrays' ? () => { w.draws++; } : k === 'getProgramParameter' ? () => true : k === 'getUniformLocation' ? (p, n) => n : k === 'uniform1f' ? (n, v) => { if (n === 'k') w.k.push(v); } : typeof k === 'string' && /^[A-Z_0-9]+$/.test(k) ? 1 : () => ({}) });
  const cls = () => { const s = new Set(); return { add: c => s.add(c), contains: c => s.has(c), toggle: (c, on) => on ? s.add(c) : s.delete(c) }; };
  w.cv = () => ({ isConnected: false, clientWidth: 200, clientHeight: 300, classList: cls(), setAttribute() {}, addEventListener() {}, getContext: () => gl ? G : null, remove() { this.isConnected = false; } });
  w.img = src => { const e = { src, complete: true, naturalWidth: 560, naturalHeight: 818, style: {}, classList: cls(), after(c) { c.isConnected = true; w.canvas = c; } }; return e; }; w.box = e => ({ querySelector: () => e });
  w.now = 1000; const window = { View: { level } }; Object.defineProperty(window, 'Live', { set(v) { w.L = v; ctx.Live = v; } }); w.View = window.View; const ctx = { window, View: window.View, document: { createElement: w.cv }, matchMedia: () => ({ matches: calm }), performance: { now: () => w.now }, devicePixelRatio: 1, requestAnimationFrame: f => { w.raf = f; return 1; }, cancelAnimationFrame: () => { w.raf = null; } }; vm.runInNewContext(read('rig.js'), ctx); vm.runInNewContext(read('live.js'), ctx); w.first = w.L.only; w.L.only = only;
  w.step = ms => { w.now += ms; const f = w.raf; w.raf = null; if (f) f(w.now); }; return w;
}
test('หน้าถูกวาดใหม่แล้วขยับต่อ ไม่เริ่มใหม่ เปลี่ยนภาพแล้วค่อยๆ เริ่ม', () => {
  const w = open(), a = w.img('a'); w.L.on(w.box(a), [.5, .2]); A.equal(a.style.visibility, 'hidden'); A.equal(w.k.at(-1), 0); w.step(2000); A.equal(w.k.at(-1), 1);
  const b = w.img('a'); w.L.on(w.box(b), [.5, .2]); A.equal(w.up, 1, 'ไม่โหลดภาพเดิมซ้ำ'); A.equal(w.k.at(-1), 1); A.equal(a.style.visibility, ''); A.equal(b.style.visibility, 'hidden');
  w.L.on(w.box(w.img('c')), [.5, .2]); A.equal(w.up, 2); A.equal(w.k.at(-1), 0); });
test('ออกจากหน้าแล้วหยุดวาด เอฟเฟกต์ระดับต่ำหรือเครื่องที่ลดการเคลื่อนไหวเป็นภาพนิ่ง', () => {
  const w = open(), a = w.img('a'); w.L.on(w.box(a), [.5, .2]); w.canvas.isConnected = false; w.step(50); A.equal(w.raf, null);
  const v = open(), b = v.img('a'); v.L.on(v.box(b), [.5, .2]); v.View.level = 0; v.step(50); A.equal(v.raf, null); A.equal(b.style.visibility, '');
  for (const o of [{ calm: true }, { level: 0 }]) { const x = open(o), e = x.img('a'); x.L.on(x.box(e), [.5, .2]); A.equal(x.draws, 0); A.ok(!e.style.visibility); A.ok(!e.classList.contains('breathe')); } });
test('ไม่มี WebGL หรือเปิดจากไฟล์ ภาพยังอยู่และหายใจด้วย CSS', () => { for (const o of [{ gl: false }, { taint: true }]) { const w = open(o), e = w.img('a'); w.L.on(w.box(e), [.5, .2]); A.ok(!e.style.visibility); A.ok(e.classList.contains('breathe')); } A.match(read('style.css'), /img\.breathe\{[^}]*animation:breathe/); });
test('โหลดก่อน ui.js และเรียกทั้งตอนวาดหน้าและตอนดูร่างอื่น', () => { const h = read('index.html'), u = read('ui.js'); A.ok(h.indexOf('"live.js"') > 0 && h.indexOf('"live.js"') < h.indexOf('"ui.js"')); A.match(u, /if \(tab === 'hero'\) living\(\); \}\r?\n/); A.match(u, /peekTag\(hid\); living\(\)/); });
test('กะพริบตาเป็นช่วงสั้นๆ และข้อต่อรายภาพชี้ไฟล์ที่มีจริง ตัวเลขอยู่ในภาพ', () => {
  const { RIG, blink } = open().L; let shut = 0, n = 0; for (let t = 0; t < 60; t += .02, n++) { const b = blink(t); A.ok(b >= 0 && b <= 1); if (b > .5) shut++; } A.ok(shut > 0 && shut / n < .1, 'ลืมตาเป็นส่วนใหญ่');
  for (const k in RIG) { A.ok(fs.existsSync(path.join(__dirname, '../game/assets/heroes', /_(purple|red)$/.test(k) ? 'art' : 'covers', k + '.webp')), k); for (const e of RIG[k].eyes || []) A.ok(e.length === 4 && e[0] < 560 && e[1] < 818 && e[2] > 0); A.ok((RIG[k].eyes || []).length <= 2 && (RIG[k].arms || []).length <= 2); for (const m of RIG[k].arms || []) A.ok(m.length === 10 && m[7] > m[6]); } });
test('ฮีโร่ทุกตัวทุกร่างและภูตธาตุมีข้อต่อครบ และขยับได้ทุกภาพ', () => {
  const w = open(), { RIG } = w.L, D = require('../game/core.js').DATA, ids = [...Object.keys(D.heroes), ...Object.keys(D.ur || {}), ...Object.keys(D.soon)], all = [...ids.flatMap(h => [h, h + '_purple', h + '_red']), ...Object.keys(D.elves).map(e => 'elf_' + e)];
  A.equal(w.first, null); A.ok(ids.includes('hades') && all.length >= 88); for (const f of all) { A.ok(RIG[f], 'เพิ่มใน rig.js: ' + f); A.ok(RIG[f].arms.length, f); if (f !== 'hypnos_red') A.ok(RIG[f].eyes.length, f); }
  A.deepEqual(Object.keys(RIG).sort(), all.sort()); const h = read('index.html'); A.ok(h.indexOf('"rig.js"') > 0 && h.indexOf('"rig.js"') < h.indexOf('"live.js"')); });
