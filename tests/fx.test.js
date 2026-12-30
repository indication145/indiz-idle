// ภาพเอฟเฟกต์อัลติ: ฮีโร่ทุกตัวมีภาพคู่กาย และทุกภาพที่เรียกใช้มีไฟล์กับอยู่ในรายชื่อโหลด
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const G = path.join(__dirname, '../game'), read = f => fs.readFileSync(path.join(G, f), 'utf8'), { DATA } = require('../game/core.js');
const FX = read('view.js').match(/const FX = '([^']+)'/)[1].split(' '), awake = read('awake.js'), all = awake + read('ult.js');
const table = awake.slice(awake.indexOf('const SPIRIT = {'), awake.indexOf('const spirit ='));
test('ทุกฮีโร่มีภาพคู่กาย', () => { for (const id in DATA.heroes) { const m = table.match(new RegExp(`\\b${id}: \\{ n: '(\\w+)'`)); assert.ok(m, id); assert.ok(FX.includes(m[1]), m[1]); } });
test('ทุกภาพที่เรียกใช้มีไฟล์', () => {
  for (const n of FX) assert.ok(fs.existsSync(path.join(G, `assets/fx_${n}.webp`)), n);
  for (const [, n] of all.matchAll(/(?:View\.pic\(k, |\bw: )'(\w+)'/g)) assert.ok(FX.includes(n), n);
  const ult = read('ult.js'), mini = ult.match(/const MINI = \{(.+)\};/)[1];
  for (const [, id, n] of mini.matchAll(/(\w+): \['(\w+)'/g)) { assert.ok(DATA.heroes[id], id); assert.ok(FX.includes(n), n); }
  for (const [, n] of ult.matchAll(/(?:mini\(v, |\bn: )'(\w+)'/g)) assert.ok(FX.includes(n), n);
});
test('ระดับเอฟเฟกต์ สูง กลาง ต่ำ: ทุกท่าเล่นได้ และเอฟเฟกต์น้อยลงตามลำดับ', () => {
  const vm = require('node:vm'), Core = require('../game/core.js'), noop = () => {}, grad = { addColorStop: noop };
  const ctx = new Proxy({}, { get: (o, k) => k in o ? o[k] : /Gradient/.test(String(k)) ? () => grad : noop, set: (o, k, v) => { o[k] = v; return true; } });
  const w = { Core, Image: class { addEventListener() {} }, matchMedia: () => ({ matches: false }), document: { createElement: () => ({ getContext: () => ctx }) }, Scene: class { static names = []; resize() {} }, Promise, Math, console, setTimeout }; w.window = w; vm.createContext(w);
  for (const f of ['view.js', 'ult.js', 'awake.js']) vm.runInContext(read(f), w);
  assert.equal(w.View.level, 2); const pic = w.View.pic;
  for (const [id, h] of Object.entries({ ...DATA.heroes, ...DATA.ur })) { const q = h.skills.ult, n = [0, 1, 2].map(level => {
    w.View.level = level; const v = new w.View({ getContext: () => ctx }, { units: [{ id, x: 100, y: 0 }], mons: [{ x: 350, y: 0, hp: 1, max: 1 }], awake: () => true, nearest: () => ({ x: 350, y: 0 }) });
    v.spirit = noop; v.event({ type: 'skill', id, x: 100, y: 0, awake: true, n: q.awake.n || q.n, look: q.look, name: 'x' }); const c = v.fx.length; if (level === 1) { assert.ok(v.ult && !v.ult.big, id); w.View.pic = () => assert.fail(id + ' ระดับกลางต้องไม่มีภาพท่า'); } if (!level) assert.ok(!v.ult && !v.cam && !v.quakes, id); for (let i = 0; i < 40; i++) { v.ultBack(ctx, .05); v.effects(.05); } w.View.pic = pic; return c; });
    assert.ok(n[0] > 0 && n[0] <= 6 && n[0] < n[1] && n[1] < n[2], id + ' ' + n); }
});
