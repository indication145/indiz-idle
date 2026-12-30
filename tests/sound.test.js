// เสียงอัลติ: ครบทุกท่า ทุกธาตุ และเสียงกระแทกตรงกับดาเมจ  node --test tests/sound.test.js
const { test } = require('node:test'), A = require('node:assert'), fs = require('fs'), path = require('path'), { DATA } = require('../game/core.js'), Sound = require('../game/sound.js');
// context ปลอม: จดเวลาเริ่มและเวลาหยุดของทุกเสียง และเช็กค่าที่เบราว์เซอร์จริงจะไม่ยอมรับ
const fake = () => {
  const log = [], ok = (v, w) => A.ok(Number.isFinite(v), w), P = () => ({ value: 0, setValueAtTime(v, t) { ok(v, 'ค่า'); ok(t, 'เวลา'); A.ok(t >= 0); }, exponentialRampToValueAtTime(v, t) { A.ok(v > 0, 'ค่าไต่ต้องมากกว่า 0'); ok(t, 'เวลา'); A.ok(t >= 0); } });
  const node = () => ({ gain: P(), frequency: P(), detune: P(), playbackRate: P(), Q: P(), threshold: P(), ratio: P(), attack: P(), release: P(), connect: n => n, start(t) { A.ok(t >= 0); this.a = t; if (this.playbackRate.value) log.push([t, t + 1]); }, stop(t) { A.ok(t > this.a); log.push([this.a, t]); } });
  return { log, sampleRate: 800, currentTime: 0, destination: node(), createGain: node, createOscillator: node, createBiquadFilter: node, createBufferSource: node, createConvolver: node, createDynamicsCompressor: node, createBuffer: (c, n) => ({ getChannelData: () => new Float32Array(n) }) };
};
test('ทุกฮีโร่มีเสียงท่าและดนตรีของธาตุ ทั้งก่อนและหลังอเวค', () => {
  for (const [id, h] of Object.entries(DATA.heroes)) { const u = h.skills.ult; A.ok(Sound.HIT[u.look], id); A.ok(Sound.MUSIC[h.kind], id);
    for (const awake of [false, true]) for (const rate of [1, 1.5, 2]) { const c = fake(), n = awake && u.awake.n || u.n, k = Sound.score(c, { look: u.look, awake, n }, h.kind, .5, { rate, at: 0 }); A.ok(c.log.length > 8, id); A.ok(c.log.length < 260, `${id} ${c.log.length}`); A.ok(k.end < 4.5, `${id} ${k.end}`); A.ok(c.log.some(l => Math.abs(l[0] - .5 / rate) < 1e-6), `${id} ต้องมีเสียงเริ่มตรงจังหวะดาเมจ`); } }
});
test('มีเสียงจริงจาก sfx.js: ทุกชื่อที่เรียกมีไฟล์ ใช้ได้ทุกท่า และไฟล์ไม่ใหญ่เกิน', () => {
  const src = fs.readFileSync(path.join(__dirname, '../game/sound.js'), 'utf8'), { SFX } = require('../game/sfx.js'); for (const m of src.matchAll(/clip\([^']*'([a-z]+\d?)'(?! \+)/g)) A.ok(SFX[m[1]] || SFX[m[1] + 1], m[1]);
  A.ok(fs.statSync(path.join(__dirname, '../game/sfx.js')).size < 1.1e6); globalThis.SFX = SFX;
  try { for (const h of Object.values(DATA.heroes)) for (const awake of [false, true]) { const c = fake(), u = h.skills.ult; Sound.score(c, { look: u.look, awake, n: awake && u.awake.n || u.n }, h.kind, .5, { rate: 1.5, at: 0 }); A.ok(c.log.some(l => Math.abs(l[0] - .5 / 1.5) < 1e-6)); } } finally { delete globalThis.SFX; }
});
test('โจมตีปกติ: ทุกรอยอาวุธมีเสียงของตัวเอง สั้น และตีรัวแล้วไม่ดังถี่เกิน', () => {
  const src = fs.readFileSync(path.join(__dirname, '../game/hit.js'), 'utf8'), shapes = new Set([...src.match(/const WEAPON = \{([\s\S]*?)\};/)[1].matchAll(/: '([a-z]+)'/g)].map(m => m[1])); A.ok(shapes.size > 12);
  globalThis.SFX = require('../game/sfx.js').SFX;
  try {
    for (const s of [...shapes, 'soft']) for (const kind of ['fire', 'water', 'leaf', 'moon']) for (const crit of [false, true]) { A.ok(Sound.TAP[s], s); const c = fake(), k = Sound.tap(c, s, kind, { crit, at: 0 }); A.ok(c.log.length >= 2 && c.log.length < 24, `${s} ${c.log.length}`); A.ok(k.end < .9, `${s} ${k.end}`); A.ok(c.log.some(l => l[0] < .01), s); }
    const c = Object.assign(fake(), { state: 'running' }); globalThis.AudioContext = function () { return c; }; const had = globalThis.window; globalThis.window = globalThis;
    try {
      const ring = f => { const n = c.log.length; f(); return c.log.length - n; }; c.currentTime = 1; A.ok(ring(() => Sound.hit('slash', 'fire')) > 0); A.equal(ring(() => Sound.hit('slash', 'fire')), 0, 'โดนหลายตัวพร้อมกันดังครั้งเดียว'); A.ok(ring(() => Sound.hit('arrow', 'leaf')) > 0, 'คนละอาวุธดังได้');
      c.currentTime = 1.1; A.ok(ring(() => Sound.hit('slash', 'fire')) > 0); let n = 0; for (const s of shapes) if (ring(() => Sound.hit(s, 'fire'))) n++; A.ok(n <= 6, `พร้อมกัน ${n}`);
      c.currentTime = 5; Sound.ult({ look: 'slash', n: 1 }, 'fire', .5); A.equal(ring(() => Sound.hit('', 'fire')), 0, 'อัลติกำลังดัง ดาเมจอื่นเงียบ'); A.ok(ring(() => Sound.kill(false)) > 0);
    } finally { globalThis.window = had; if (!had) delete globalThis.window; delete globalThis.AudioContext; }
  } finally { delete globalThis.SFX; }
});
test('โหลด sound.js ก่อน ui.js', () => { const s = fs.readFileSync(path.join(__dirname, '../game/index.html'), 'utf8'); A.ok(s.indexOf('src="sound.js"') > 0 && s.indexOf('src="sound.js"') < s.indexOf('src="ui.js"')); });
