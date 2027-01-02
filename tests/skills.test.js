// ทดสอบระบบสกิล: รัน  node --test tests/skills.test.js
const test = require('node:test'), assert = require('node:assert');
const { DATA, EFFECT, Game, skillAt, skillUps, starInfo } = require('../game/core.js');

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
  for (const [id, d] of Object.entries({ ...DATA.heroes, ...DATA.soon })) {
    assert.ok(DATA.classes[d.cls] && d.kind, id);
    const u = d.skills.ult; for (const s of [u, { ...u, ...u.awake }]) for (const k of s.do) assert.ok(EFFECT[k], `${id}: ${k}`);
  }
});
test('อัลติตีหน้าสุดหลายครั้ง (ไทรทัน)', () => {
  const g = arena(['triton']), f = g.nearest(), a = g.stat('triton').atk; assert.ok(g.cast('triton')); run(g, 2);
  near(lost(f), a * 6); assert.ok(g.mons.filter(m => m !== f).every(m => !lost(m)));
});
test('มึน: หยุดตีจนหมดเวลา บอสมึนครึ่งเดียว หายแล้วยังไม่ติดซ้ำ บอสโลกไม่ติด', () => {
  for (const id of ['prometheus', 'hypnos', 'glaucus']) for (const s of [DATA.heroes[id].skills.ult, DATA.heroes[id].skills.ult.awake]) assert.ok(s.text.includes(`มึน ${s.stun} วินาที`), id);
  const G = DATA.stun, g = arena(['hypnos']), [m, b] = g.mons, u = unit(g, 'hypnos'); assert.ok(b, 'ต้องมีมอนสเตอร์อย่างน้อย 2 ตัว'); b.boss = true;
  g.cast('hypnos'); run(g, .52); near(m.stunT, 1.5); near(b.stunT, 1.5 * G.boss); m.cd = b.cd = .01; const hp = u.hp;
  run(g, .5); assert.equal(u.hp, hp, 'มึนอยู่ต้องไม่ตี'); assert.ok(b.stunT > 0); b.cd = 1e9; run(g, 1.2); assert.ok(u.hp < hp, 'หายมึนแล้วตีต่อ'); m.cd = 1e9;
  g.stun(m, 9); assert.ok(!(m.stunT > 0), 'ยังติดซ้ำไม่ได้'); run(g, G.gap); g.stun(m, 1); assert.ok(m.stunT > 0);
  const w = { hp: 1, x: 0, y: 0, noStun: true }; g.stun(w, 5); assert.ok(!w.stunT);
});
test('มึนตัวหน้าสุดตัวเดียว (กลอคัส)', () => { const g = arena(['glaucus']), f = g.nearest(); g.cast('glaucus'); run(g, .6); assert.ok(f.stunT > 1.5); assert.ok(g.mons.filter(m => m !== f).every(m => !(m.stunT > 0))); });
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
test('ลดคูลดาวน์เพื่อนเป็นสัดส่วนของเวลาที่เหลือ ไม่รวมตัวเองและคนที่ล้ม (ธีอา)', () => {
  const U = DATA.heroes.theia.skills.ult; for (const [star, s] of [[1, U], [10, { ...U, ...U.awake }]]) {
    assert.ok(s.text.includes(`${Math.round(s.rush * 100)}%`) && s.text.includes(`${Math.round(s.heal * 100)}%`));
    const g = arena(['suriyan', 'theia', 'chandra', 'pan'], star), me = unit(g, 'theia'), a = unit(g, 'suriyan'), b = unit(g, 'chandra'), c = unit(g, 'pan'); a.sk = 8; b.sk = 0; c.sk = 8; c.dead = true; c.hp = 0; a.hp = a.max * .3;
    const cd = g.stat('theia').cd; assert.ok(g.cast('theia')); run(g, s.at - .02); near(a.sk, 8 - s.at, .01); run(g, .06); near(a.sk, (8 - s.at) * (1 - s.rush), .01); assert.equal(b.sk, 0); assert.ok(c.sk > 7); near(me.sk, cd - s.at, .01);
    near(a.hp / a.max, .3 + g.sk('theia', 'ult').heal, .02);
  }
  const g = arena(['theia', 'selene', 'eos', 'pan'], 15); g.s.auto = true; for (const u of g.units) u.sk = 0; let n = 0; const cast = g.cast.bind(g); g.cast = id => { const r = cast(id); if (r && id === 'theia') n++; return r; };
  for (const u of g.units) u.hp = u.max * .5; run(g, 60); assert.ok(n >= 3 && n <= 6, 'อัลติของตัวเองไม่ถี่ขึ้น ใช้ไป ' + n);
});
test('ล้มครั้งแรกแล้วลุกเอง ด่านละครั้ง ชุบแล้วไม่ได้สิทธิ์ใหม่ (เฮราคลีส)', () => {
  const P = DATA.heroes.heracles.skills.passive; for (const [star, v] of [[1, P.rise], [10, P.awake.rise]]) {
    assert.ok((star > 9 ? P.awake : P).text.includes(`${v * 100}%`) && skillAt('heracles', 'passive', star).rise >= v); const g = arena(['heracles', 'selene'], star), u = unit(g, 'heracles'), m = g.nearest(), R = skillAt('heracles', 'passive', star).rise;
    g.ev.length = 0; g.wound(u, m, u.max * 50); assert.ok(!u.dead); near(u.hp / u.max, R, 1e-9); assert.ok(g.ev.some(e => e.type === 'rise') && !g.ev.some(e => e.type === 'down'));
    g.wound(u, m, u.max * 50); assert.ok(u.dead); g.revive(u, .4); assert.ok(!u.dead); g.wound(u, m, u.max * 50); assert.ok(u.dead, 'ชุบแล้วล้มอีก ไม่ลุกเอง');
    g.startStage(g.s.stage); g.phase = 'fight'; g.spawn(); g.wound(u, g.mons[0], u.max * 50); assert.ok(!u.dead, 'ด่านใหม่ได้สิทธิ์ใหม่');
    const w = unit(g, 'selene'); g.wound(w, g.mons[0], w.max * 50); assert.ok(w.dead);
  }
  const g = arena(['heracles']), u = unit(g, 'heracles'); assert.ok(g.cast('heracles')); run(g, .6); assert.ok(g.mons.every(m => lost(m) >= g.stat('heracles').atk * 2.2 * .9)); near(u.shield / u.max, .2, .01); assert.ok(u.tauntT > 3.5);
});
test('ศัตรูมีโล่กันหมด ขึ้น "กันได้" ไม่ใช่เลข 0', () => { const g = arena(['suriyan']), m = g.nearest(); m.shield = 1e12; g.ev.length = 0; g.hit(m, 50, { by: 'suriyan' }); assert.deepEqual(g.ev.map(e => e.type), ['block']); assert.equal(m.hp, m.max); m.shield = 1; g.ev.length = 0; g.hit(m, 50, { by: 'suriyan' }); assert.ok(g.ev[0].type === 'dmg' && g.ev[0].v > 0); });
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
  const r = arena(['chloris', 'suriyan'], 11), w = unit(r, 'suriyan'); w.hp = w.max * .1; r.cast('chloris'); run(r, 6); near(w.hp / w.max, .1 + (.35 + .1) * 1.1, .01); // ม่วง 6 แรงขึ้น 10%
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
  for (const [id, h] of Object.entries({ ...DATA.heroes, ...DATA.soon })) for (const [k, s] of Object.entries(h.skills)) {
    assert.ok(s.awake.name && s.awake.name !== s.name, id + ' ' + k); assert.ok(!seen.has(s.awake.name), s.awake.name); seen.add(s.awake.name);
    assert.ok(fs.existsSync(path.join(__dirname, `../game/assets/skills/${id}_${k}_red.png`)), `ไอคอน ${id} ${k}`);
  }
});
test('เซอร์ซี: อัลติโดนทุกตัวและลดพลังโจมตี พาสซีฟสาปให้เจ็บเพิ่ม', () => {
  const g = arena(['circe']); assert.ok(g.cast('circe')); run(g, 1.2); assert.ok(g.mons.every(m => lost(m) >= g.stat('circe').atk * 4 * .95 && m.weak === .2 && m.weakT > 0));
  const h = arena(['circe']), f = h.nearest(); h.units[0].cd = 0; for (let i = 0; i < 40 && !f.vuln; i++) { h.units[0].cd = 0; run(h, .6); } assert.equal(f.vuln, .12);
});
test('สกิลแรงขึ้นตามดาว: ม่วงและแดงดวงที่ 2 4 6 ตรงสกิล ตรงดาว ครบทุกตัว', () => {
  const S = n => skillUps('suriyan')[n].star; assert.deepEqual(skillUps('suriyan').map(u => [starInfo(u.star).id, starInfo(u.star).n, u.kind]), [['purple', 2, 'normal'], ['purple', 4, 'passive'], ['purple', 6, 'ult'], ['red', 2, 'normal'], ['red', 4, 'passive'], ['red', 6, 'ult']]);
  for (const [id, d] of Object.entries({ ...DATA.heroes, ...DATA.soon })) for (const u of skillUps(id)) {
    assert.ok(u.text, id); const cut = q => JSON.stringify({ ...q }), a = skillAt(id, u.kind, u.star - 1), b = skillAt(id, u.kind, u.star); assert.notEqual(cut(a), cut(b), `${id} ${u.kind} ${u.star} ไม่เปลี่ยน`);
    for (const k of ['normal', 'passive', 'ult']) if (k !== u.kind) assert.equal(cut(skillAt(id, k, u.star - 1)), cut(skillAt(id, k, u.star)), id + k);
    for (const v of Object.values(b)) if (typeof v === 'number') assert.ok(Number.isFinite(v)); if (b.plus) for (const k of b.plus.do) assert.ok(EFFECT[k]);
    if (b.guard) assert.ok(b.guard < .4); if (b.lowGuard) assert.ok(b.lowGuard < .7);
  }
  near(skillAt('suriyan', 'normal', S(0)).mul, 1.1, 1e-9); near(skillAt('suriyan', 'ult', S(2)).mul, 4.95, 1e-9); near(skillAt('suriyan', 'passive', 15).mul, 2.5 * 1.1 * 1.2, 1e-9); near(skillAt('triton', 'normal', 10).mul, 1.3 * 1.1, 1e-9);
  assert.equal(DATA.heroes.suriyan.skills.ult.mul, 4.5);
});
test('คุณสมบัติพิเศษดาวแดงทำงานจริง: ตีซ้ำ ลดพลังโจมตี เจ็บเพิ่ม โล่ บัฟ เวลารอ', () => {
  let g = arena(['suriyan'], 15), m = g.nearest(); g.cast('suriyan'); run(g, .6); assert.equal(m.vuln, .15); assert.ok(m.vulnT > 4);
  const hits = star => { const g = arena(['atalanta'], star); let n = 0; g.land = () => n++; unit(g, 'atalanta').cd = 0; run(g, 200); return n; }; near(hits(11) / hits(10), 1.15, .06);
  g = arena(['hephaestus', 'suriyan'], 15); m = g.nearest(); g.land(unit(g, 'hephaestus'), m, 1); assert.equal(m.weak, .1); g.cast('hephaestus'); run(g, .6); near(unit(g, 'suriyan').shield / unit(g, 'suriyan').max, .12, .001);
  g = arena(['thetis', 'suriyan'], 15); g.cast('thetis'); run(g, .6); assert.equal(unit(g, 'suriyan').buff, .15); assert.equal(skillAt('eos', 'ult', 15).buff, .3 * 1.1 + .15);
  g = arena(['nyx'], 15); g.cast('nyx'); near(unit(g, 'nyx').sk, g.stat('nyx').cd * .8, .001); assert.equal(skillAt('nyx', 'normal', 11).crit, .1);
});
test('ข้อความ "แรง X เท่า" ของโจมตีปกติและอัลติตรงกับค่าจริง', () => {
  for (const [id, d] of Object.entries({ ...DATA.heroes, ...DATA.soon })) for (const k of ['normal', 'ult']) for (const q of [d.skills[k], { ...d.skills[k], ...d.skills[k].awake }]) { const x = q.text.match(/(?:แรง|แรงเป็น|ละ) ([\d.]+) เท่า/); if (x) assert.equal(q.mul || 1, +x[1], `${id} ${k}: ${q.text}`); }
});
