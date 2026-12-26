// ทดสอบระบบสกิล: รัน  node --test tests/skills.test.js
const test = require('node:test'), assert = require('node:assert');
const { DATA, EFFECT, Game } = require('../game/core.js');

const rng = seed => () => (seed = seed * 16807 % 2147483647) / 2147483647;
// สนามทดสอบ: ศัตรูอึดมากและไม่ตีเอง ฮีโร่ไม่ตีเอง อัลติพร้อมใช้
function arena(ids, star = 1) {
  const g = new Game({ stage: 3, best: 3, auto: false, heroes: Object.fromEntries(ids.map(i => [i, { lv: 10, star }])), team: ids }, rng(7));
  for (let i = 0; g.phase !== 'fight'; i++) { assert.ok(i < 2000); g.tick(.02); }
  for (const m of g.mons) { m.hp = m.max = 1e9; m.cd = 1e9; m.el = 'moon'; } // ธาตุกลาง ไม่ให้แพ้ทางมาปนกับค่าสกิล
  for (const u of g.units) { u.sk = 0; u.cd = 1e9; }
  return g;
}
const run = (g, s) => { for (let i = 0; i < s / .02; i++) g.tick(.02); };
const unit = (g, id) => g.units.find(u => u.id === id);
const lost = m => m.max - m.hp;
const near = (a, b, tol = .09) => assert.ok(Math.abs(a / b - 1) <= tol, `${a} ควรใกล้ ${b}`);
const poke = (g, m) => { m.cd = 0; g.tick(.001); m.cd = 1e9; }; // ให้มอนสเตอร์ตี 1 ครั้ง

test('ทุกสกิลใช้ชื่อผลที่มีจริง และมีข้อมูลครบ', () => {
  for (const [id, d] of Object.entries(DATA.heroes)) {
    assert.ok(DATA.classes[d.cls] && d.kind, id);
    const u = d.skills.ult; for (const s of [u, { ...u, ...u.awake }]) for (const k of s.do) assert.ok(EFFECT[k], `${id}: ${k}`);
  }
});
test('อัลติตีหน้าสุดหลายครั้ง (ไทรทัน)', () => {
  const g = arena(['triton']), f = g.nearest(), a = g.stat('triton').atk; assert.ok(g.cast('triton')); run(g, 2);
  near(lost(f), a * 6); assert.ok(g.mons.filter(m => m !== f).every(m => !lost(m)));
});
test('เป้าชีวิตน้อยโดนแรงขึ้น (ไทรทัน)', () => {
  const g = arena(['triton']), m = g.nearest(), u = unit(g, 'triton'); let d = 0; g.strike = (id, t, v) => { d = v; return false; };
  g.land(u, m, 10); assert.equal(d, 10); m.hp = m.max * .29; g.land(u, m, 10); assert.equal(d, 15);
});
test('ยั่วยุ: มอนสเตอร์ตีคนยั่วยุเท่านั้น และหมดเวลาแล้วเลิก (เฮเฟสตัส)', () => {
  const g = arena(['suriyan', 'hephaestus', 'chandra']); g.units.reverse(); // ให้คนยั่วยุไม่ใช่คนหน้าสุด
  g.cast('hephaestus'); run(g, .6); const h = unit(g, 'hephaestus'); assert.ok(h.tauntT > 3);
  for (let i = 0; i < 5; i++) poke(g, g.mons[0]);
  assert.ok(h.hp < h.max); assert.ok(g.units.filter(u => u !== h).every(u => u.hp === u.max));
  run(g, 4.2); assert.ok(!(h.tauntT > 0));
});
test('สวนกลับ (เฮเฟสตัส)', () => {
  const g = arena(['hephaestus']), m = g.mons[0], u = unit(g, 'hephaestus'); let n = 0;
  for (let i = 0; i < 400; i++) { u.hp = u.max; const b = m.hp; poke(g, m); if (m.hp < b) n++; } assert.ok(n > 70 && n < 130, 'สวน ' + n + '/400');
});
test('โล่กันดาเมจก่อนชีวิต และหมดเวลา (แพน)', () => {
  const g = arena(['pan']), u = unit(g, 'pan'); g.cast('pan'); run(g, .6); near(u.shield, u.max * .3, .001);
  const s = u.shield; poke(g, g.mons[0]); assert.equal(u.hp, u.max); assert.ok(u.shield < s);
  u.shield = 1; poke(g, g.mons[0]); assert.ok(u.hp < u.max && u.shield === 0);
  g.shield(u, .3, 1); run(g, 1.1); assert.equal(u.shield, 0);
});
test('ชีวิตต่ำแล้วเจ็บน้อยลง (แพน)', () => {
  const g = arena(['pan']), u = unit(g, 'pan'), sum = part => { let s = 0; for (let i = 0; i < 300; i++) { u.hp = u.max * part; const b = u.hp; poke(g, g.mons[0]); s += b - u.hp; } return s; };
  near(sum(.4) / sum(1), .75, .03);
});
test('คริแล้วเป้าเจ็บเพิ่ม และบัฟโจมตีทั้งทีม (นิกซ์)', () => {
  const g = arena(['nyx', 'suriyan']), m = g.nearest(), u = unit(g, 'nyx'), s = unit(g, 'suriyan');
  g.strike = () => false; g.land(u, m, 1); assert.ok(!(m.vulnT > 0)); g.strike = () => true; g.land(u, m, 1); assert.equal(m.vuln, .12); delete g.strike;
  let sum = 0; for (let i = 0; i < 400; i++) { const b = m.hp; g.hit(m, 100); sum += b - m.hp; } near(sum / 400, 112, .02);
  const before = g.atk(s); g.cast('nyx'); run(g, .6); near(g.atk(s), before * 1.2, .001); run(g, 6.1); near(g.atk(s), before, .001); assert.ok(!(m.vulnT > 0));
});
test('ศัตรูโจมตีเบาลง และเจ็บเพิ่มทุกตัว (เฮสเทีย)', () => {
  const g = arena(['hestia']), u = unit(g, 'hestia'), m = g.mons[0]; let on = 0;
  for (let i = 0; i < 500; i++) { m.weakT = 0; g.land(u, m, 1); if (m.weakT > 0) on++; } assert.ok(on > 70 && on < 130, 'ติด ' + on + '/500');
  const sum = () => { let s = 0; for (let i = 0; i < 300; i++) { u.hp = u.max; poke(g, m); s += u.max - u.hp; } return s; };
  m.weakT = 0; const full = sum(); g.weaken(m, { weak: .15, weakT: 99 }); near(sum() / full, .85, .03);
  g.cast('hestia'); run(g, .7); assert.ok(g.mons.every(x => x.vuln === .1 && x.vulnT > 0 && lost(x) > 0));
});
test('ชุบชีวิต และออโต้รอจนจำเป็น (เซเลเน่)', () => {
  const g = arena(['selene', 'suriyan', 'chandra']), s = unit(g, 'suriyan'), c = unit(g, 'chandra'), me = unit(g, 'selene');
  assert.equal(g.wantUlt(me), false);
  for (const u of [s, c]) { u.dead = true; u.hp = 0; } assert.equal(g.wantUlt(me), true);
  g.cast('selene'); run(g, .6); const back = [s, c].filter(u => !u.dead); assert.equal(back.length, 1); near(back[0].hp / back[0].max, .6, .01);
  const r = arena(['selene', 'suriyan', 'chandra'], 11); r.units.forEach(u => { if (u.id !== 'selene') { u.dead = true; u.hp = 0; } }); r.cast('selene'); run(r, .6); assert.ok(r.units.every(u => !u.dead));
});
test('เพื่อนใช้อัลติแล้วรักษาคนเจ็บหนักสุด (เซเลเน่)', () => {
  const g = arena(['selene', 'suriyan', 'chandra']), s = unit(g, 'suriyan'), c = unit(g, 'chandra'); s.hp = s.max * .5; c.hp = c.max * .3;
  g.cast('suriyan'); near(c.hp / c.max, .36, .001); assert.equal(s.hp, s.max * .5);
});
test('โล่ตอนเริ่มคลื่น และโล่ทั้งทีม (เธทิส)', () => {
  const g = arena(['thetis', 'suriyan']); g.units.forEach(u => near(u.shield, u.max * .06, .001));
  g.cast('thetis'); run(g, .6); g.units.forEach(u => near(u.shield, u.max * .22, .001)); run(g, 6.1); g.units.forEach(u => assert.equal(u.shield, 0));
});
test('รักษาทุกครั้งที่ 3 และรักษาต่อเนื่องตอนอเวค (คลอริส)', () => {
  const g = arena(['chloris', 'suriyan']), u = unit(g, 'chloris'), s = unit(g, 'suriyan'); s.hp = s.max * .2;
  g.land(u, g.mons[0], 1); g.land(u, g.mons[0], 1); assert.equal(s.hp, s.max * .2); g.land(u, g.mons[0], 1); near(s.hp / s.max, .25, .001);
  const r = arena(['chloris', 'suriyan'], 11), w = unit(r, 'suriyan'); w.hp = w.max * .1; r.cast('chloris'); run(r, 6); near(w.hp / w.max, .55, .01);
});
test('เริ่มด่านใหม่แล้วผลชั่วคราวหายหมด', () => {
  const g = arena(['pan', 'nyx']); g.cast('pan'); g.cast('nyx'); run(g, .6); assert.ok(unit(g, 'pan').shield > 0); g.startStage(3);
  for (const u of g.units) assert.ok(!u.shield && !(u.tauntT > 0) && !(u.buffT > 0));
});
test('เล่นจริงทุกทีม 4 คน ตัวเลขไม่พัง', () => {
  const ids = Object.keys(DATA.heroes), N = ids.length; let n = 0;
  for (let a = 0; a < N; a++) for (let b = a + 1; b < N; b++) for (let c = b + 1; c < N; c++) for (let d = c + 1; d < N; d++) {
    const t = [a, b, c, d].map(i => ids[i]), g = new Game({ stage: 5, best: 5, heroes: Object.fromEntries(t.map(i => [i, { lv: 12, star: n % 2 ? 11 : 1 }])), team: t }, rng(++n));
    for (let i = 0; i < 900; i++) { g.tick(1 / 20); g.ev.length = 0; }
    for (const u of g.units) assert.ok(Number.isFinite(u.hp) && u.hp >= 0 && u.hp <= u.max + 1e-6 && Number.isFinite(u.x), t.join());
    assert.ok(Number.isFinite(g.s.gold) && g.s.gold > 0, t.join());
  }
});
test('ยั่วยุและทุกตัวโจมตีเบาลง (ฮิปนอส)', () => {
  const g = arena(['hypnos']), u = unit(g, 'hypnos'); assert.ok(g.cast('hypnos')); run(g, 1);
  assert.ok(u.tauntT > 0); assert.ok(g.mons.every(m => m.weak === .2 && m.weakT > 0));
});
test('ข่วนรัวและทุกตัวเจ็บเพิ่ม ตีปกติฟื้นชีวิต (ไลคาออน)', () => {
  const g = arena(['lycaon']), f = g.nearest(), u = unit(g, 'lycaon'); assert.ok(g.cast('lycaon')); run(g, 2.5);
  assert.ok(lost(f) >= g.stat('lycaon').atk * 7 * .95); assert.ok(g.mons.every(m => m.vuln === .1 && m.vulnT > 0)); assert.ok(g.mons.filter(m => m !== f).every(m => !lost(m)));
  u.hp = u.max * .5; u.cd = 0; run(g, .8); near(u.hp / u.max, .51, .005);
});

test('สกิลอเวคทุกท่ามีชื่อใหม่ ไม่ซ้ำกัน และมีไอคอนครบ', () => {
  const fs = require('fs'), path = require('path'), seen = new Set();
  for (const [id, h] of Object.entries(DATA.heroes)) for (const [k, s] of Object.entries(h.skills)) {
    assert.ok(s.awake.name && s.awake.name !== s.name, id + ' ' + k); assert.ok(!seen.has(s.awake.name), s.awake.name); seen.add(s.awake.name);
    assert.ok(fs.existsSync(path.join(__dirname, `../game/assets/sk_${id}_${k}_red.png`)), `ไอคอน ${id} ${k}`);
  }
});
test('เซอร์ซี: อัลติโดนทุกตัวและลดพลังโจมตี พาสซีฟสาปให้เจ็บเพิ่ม', () => {
  const g = arena(['circe']); assert.ok(g.cast('circe')); run(g, 1.2); assert.ok(g.mons.every(m => lost(m) >= g.stat('circe').atk * 4 * .95 && m.weak === .2 && m.weakT > 0));
  const h = arena(['circe']), f = h.nearest(); h.units[0].cd = 0; for (let i = 0; i < 40 && !f.vuln; i++) { h.units[0].cd = 0; run(h, .6); } assert.equal(f.vuln, .12);
});
