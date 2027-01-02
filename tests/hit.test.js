// รอยอาวุธตอนโจมตีปกติโดนศัตรู (game/hit.js): ฮีโร่ครบทุกตัว อัลติไม่มีรอย และระดับเอฟเฟกต์มีผล
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('node:vm');
const Core = require('../game/core.js'), { DATA, Game } = Core, read = f => fs.readFileSync(path.join(__dirname, '../game', f), 'utf8');
const noop = () => {}, grad = { addColorStop: noop }; let last;
const ctx = new Proxy({}, { get: (o, k) => k in o ? o[k] : /Gradient/.test(String(k)) ? () => grad : k === 'createImageData' ? (w, h) => last = { data: new Uint8ClampedArray(w * h * 4) } : noop, set: (o, k, v) => { o[k] = v; return true; } });
const w = { Core, Image: class { addEventListener() {} }, matchMedia: () => ({ matches: false }), document: { createElement: () => ({ getContext: () => ctx }) }, Scene: class { static names = []; resize() {} }, Num: { shows: () => false }, Promise, Math, console, setTimeout }; w.window = w; vm.createContext(w);
for (const f of ['view.js', 'ult.js', 'awake.js', 'hit.js']) vm.runInContext(read(f), w);
const { View } = w, ids = [...Object.keys(DATA.heroes), ...Object.keys(DATA.ur), ...Object.keys(DATA.soon), ...Object.keys(DATA.elves).map(k => 'elf_' + k)];
const mk = () => new View({ getContext: () => ctx }, { units: [], mons: [{ x: 350, y: 0, hp: 1, max: 1, kind: Object.keys(DATA.monsters)[0] }], awake: () => false });
const dmg = (by, o) => ({ type: 'dmg', x: 350, y: 0, v: 1, kind: DATA.heroes[by || 'suriyan'].kind, by, adv: 0, ...o }), marks = v => v.fx.filter(p => p.k === 'hit');

test('ฮีโร่และภูตธาตุทุกตัวมีรอยอาวุธ', () => { for (const id of ids) assert.ok(View.SHAPE[View.WEAPON[id]], id); for (const id in View.WEAPON) assert.ok(ids.includes(id), id); });
test('ทุกรอยมีภาพทุกเฟรม และไม่ล้นขอบผืน', () => {
  for (const s in View.SHAPE) for (let i = 0; i < 7; i++) { View.hitFrame(s, 'fire', i); let n = 0, edge = 0; const d = last.data; for (let q = 0; q < 96 * 96; q++) if (d[q * 4 + 3]) { n++; const x = q % 96, y = q / 96 | 0; if (!x || !y || x === 95 || y === 95) edge++; } assert.ok(n > 5, s + i + ' ว่าง'); assert.equal(edge, 0, s + i + ' ล้นขอบ'); }
});
test('ระดับ สูง = รอยกับเม็ดสี, กลาง = รอยอย่างเดียว, ต่ำ = เม็ดสีแบบเดิมและไม่สะดุ้ง', () => {
  const run = l => { View.level = l; const v = mk(); v.event(dmg('suriyan')); return [marks(v).length, v.fx.length, v.g.mons[0].kick || 0]; };
  try { assert.deepEqual(run(2), [1, 3, 1]); assert.deepEqual(run(1), [1, 1, 1]); const [n, all, kick] = run(0); assert.equal(n + kick, 0); assert.ok(all > 0); } finally { View.level = 2; }
});
test('ดาเมจที่ไม่ใช่โจมตีปกติไม่มีรอย และตีถี่แค่ไหนรอยก็ไม่ล้นจอ', () => {
  const v = mk(); v.event(dmg('')); assert.equal(marks(v).length, 0);
  for (let i = 0; i < 60; i++) v.event(dmg('orion')); assert.ok(marks(v).filter(p => p.t < p.life).length <= 10);
});
test('เกมบอกชื่อคนตีเฉพาะโจมตีปกติ และผลการสู้เท่าเดิม', () => {
  const g = new Game({ eco: 2, guide: 9, news: 999, starGift: {}, heroes: { suriyan: { lv: 5, star: 1, dup: 0 } }, team: ['suriyan'], teams: [['suriyan'], [], []], auto: false }, () => .5), m = { x: 0, y: 0, hp: 1e9, max: 1e9, el: 'moon' };
  g.ev = []; g.mons = [m]; g.land(g.units[0], m, 10); const hp = m.hp; g.strike('suriyan', m, 10, { kind: 'fire' });
  const l = g.ev.filter(e => e.type === 'dmg'); assert.deepEqual(l.map(e => e.by), ['suriyan', '']); assert.ok(Math.abs((1e9 - hp) - (hp - m.hp)) < 1e-6);
});
test('อารีน่าบอกชื่อคนตีทั้งสองฝั่ง และเป็นเป้าขนาดคน', () => {
  const { Arena } = require('../game/arena.js'), snap = team => ({ name: 'x', pts: 900, team, heroes: Object.fromEntries(team.map(id => [id, { star: 1 }])), runes: [] });
  const a = new Arena(snap(['suriyan', 'orion']), snap(['lycaon', 'circe']), 3), seen = [new Set(), new Set()];
  [a.me, a.foe].forEach((s, i) => { const emit = s.emit; s.emit = function (t, o) { if (t === 'dmg' && o.by) { assert.ok(o.man); seen[i].add(o.by); } return emit.call(this, t, o); }; }); a.run();
  assert.deepEqual([...seen[0]].sort(), ['orion', 'suriyan']); assert.deepEqual([...seen[1]].sort(), ['circe', 'lycaon']);
});
