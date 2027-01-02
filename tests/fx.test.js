// ภาพเอฟเฟกต์อัลติ: ฮีโร่ทุกตัวมีภาพคู่กาย และทุกภาพที่เรียกใช้มีไฟล์กับอยู่ในรายชื่อโหลด
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const G = path.join(__dirname, '../game'), read = f => fs.readFileSync(path.join(G, f), 'utf8'), { DATA } = require('../game/core.js');
const FX = read('view.js').match(/const FX = '([^']+)'/)[1].split(' '), awake = read('awake.js'), all = awake + read('ult.js');
const table = awake.slice(awake.indexOf('const SPIRIT = {'), awake.indexOf('const spirit ='));
test('ทุกฮีโร่มีภาพคู่กาย', () => { for (const id in DATA.heroes) { const m = table.match(new RegExp(`\\b${id}: \\{ n: '(\\w+)'`)); assert.ok(m, id); assert.ok(FX.includes(m[1]), m[1]); } });
test('ทุกภาพที่เรียกใช้มีไฟล์', () => {
  for (const n of FX) assert.ok(fs.existsSync(path.join(G, `assets/effects/${n}.webp`)), n);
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
  for (const [id, h] of Object.entries({ ...DATA.heroes, ...DATA.soon, ...DATA.ur })) { const q = h.skills.ult, n = [0, 1, 2].map(level => {
    w.View.level = level; const v = new w.View({ getContext: () => ctx }, { units: [{ id, x: 100, y: 0 }], mons: [{ x: 350, y: 0, hp: 1, max: 1 }], awake: () => true, nearest: () => ({ x: 350, y: 0 }) });
    v.spirit = noop; v.event({ type: 'skill', id, x: 100, y: 0, awake: true, n: q.awake.n || q.n, look: q.look, name: 'x' }); const c = v.fx.length; if (level === 1) { assert.ok(v.ult && !v.ult.big, id); w.View.pic = () => assert.fail(id + ' ระดับกลางต้องไม่มีภาพท่า'); } if (!level) assert.ok(!v.ult && !v.cam && !v.quakes, id); for (let i = 0; i < 40; i++) { v.ultBack(ctx, .05); v.effects(.05); } w.View.pic = pic; return c; });
    assert.ok(n[0] > 0 && n[0] <= 6 && n[0] < n[1] && n[1] < n[2], id + ' ' + n); }
});
test('คัตซีนอัลติ: ฉากดำทุกระดับเอฟเฟกต์เมื่อเปิดปุ่ม (แยกกัน ผู้ใช้กำหนด) ฮีโร่ที่ใช้ท่าวาดหลังสุด ขนาดเท่าเดิม แล้วกลับเป็นปกติเอง', () => {
  const vm = require('node:vm'), noop = () => {}, log = [], ctx = new Proxy({}, { get: (o, k) => k in o ? o[k] : /Gradient/.test(String(k)) ? () => ({ addColorStop: noop }) : k === 'scale' ? z => log.push('x' + z.toFixed(1)) : noop, set: (o, k, v) => { o[k] = v; return true; } });
  const w = { Core: require('../game/core.js'), Image: class { addEventListener() {} }, matchMedia: () => ({ matches: false }), document: { createElement: () => ({ getContext: () => ctx }) }, Scene: class { static names = []; resize() {} }, Promise, Math, console, setTimeout }; w.window = w; vm.createContext(w);
  for (const f of ['view.js', 'ult.js', 'awake.js']) vm.runInContext(read(f), w); const V = w.View;
  for (const [cut, level, foe, on] of [[true, 2, false, true], [false, 2, false, false], [true, 1, false, true], [true, 0, false, true], [false, 1, false, false], [false, 0, false, false], [true, 2, true, false]]) {
    V.cut = cut; V.level = level; const units = ['suriyan', 'chloris', 'orion'].map((id, i) => ({ id, x: 100 + i * 30, y: 0 })), v = new V({ getContext: () => ctx }, { units, mons: [{ x: 350, y: 0, hp: 1, max: 1 }], awake: () => false, nearest: () => ({ x: 350, y: 0 }) }); v.foe = foe; v.spirit = noop;
    const list = units.map(u => ({ u, draw: () => log.push(u.id) })), go = dt => { log.length = 0; v.stage(ctx, dt, list, () => log.push('back')); return log.filter(s => !/^x/.test(s)).join(); };
    assert.equal(go(.1), 'back,suriyan,chloris,orion'); v.event({ type: 'skill', id: 'suriyan', x: 100, y: 0, look: 'slash', name: 'x' });
    assert.equal(go(.2), on ? 'chloris,orion,back,suriyan' : 'back,suriyan,chloris,orion'); assert.equal(v.cutA > .9, on); assert.ok(!log.some(s => /^x/.test(s)), 'ห้ามขยายตัว (ผู้ใช้กำหนด)');
    if (on) { v.event({ type: 'skill', id: 'orion', x: 160, y: 0, look: 'starbow', name: 'x' }); assert.equal(go(.15), 'chloris,back,suriyan,orion'); } for (let i = 0; i < 40; i++) go(.1); assert.equal(go(.1), 'back,suriyan,chloris,orion'); assert.ok(!v.cutA);
  }
  const ui = read('ui.js'), cs = ui.slice(ui.indexOf('function cutScene'), ui.indexOf('function cutReady')); assert.match(cs, /cs cut/); assert.match(cs, /portrait\(e\.id\)/); /* แถบเล็กมีหน้าตัวละคร (ผู้ใช้กำหนด 2027-01-02) */ assert.ok(ui.includes('if (View.cut) return cutScene(e);')); for (const f of ['style.css', 'land.css']) assert.doesNotMatch(read(f), /:has\(\.cs\)[^{}]*(\.rib|\.stagebar|#push|#fest|#firstPack|#guide|#dps)[^{}]*\{[^}]*opacity/, 'เมนูต้องไม่หรี่ตอนคัตซีน ' + f); assert.doesNotMatch(ui.slice(ui.indexOf('function cutSet'), ui.indexOf('let cutT')), /fxSet|View\.level/); assert.doesNotMatch(ui.match(/^function fxSet[\s\S]*?^}/m)[0], /View\.cut|cutSet/);
});
