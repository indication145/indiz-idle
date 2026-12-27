// สถิติการต่อสู้ (DPS และดาเมจที่รับ): node --test tests/meter.test.js
const { test } = require('node:test'), A = require('node:assert'), { Game, DATA, cleanSave } = require('../game/core.js');
const seed = (x = 7) => () => (x = x * 16807 % 2147483647) / 2147483647;
const make = (o = {}, team = ['pan', 'suriyan', 'orion', 'thetis'], lv = 30) => new Game({ heroes: Object.fromEntries(team.map(id => [id, { lv, star: 1, dup: 0 }])), team, best: 60, stage: 8, push: false, ...o }, seed());
const run = (g, stop, max = 9000) => { for (let i = 0; i < max && !stop(); i++) g.tick(1 / 30); };
const near = (a, b) => A.ok(Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(b)), `${a} != ${b}`);
test('ดาเมจที่ทำและรับตรงกับที่เกิดขึ้นจริง และแยกรายตัว', () => {
  const g = make({}, undefined, 8); let out = 0, hurt = 0; const hit = g.emit.bind(g); g.emit = (t, o) => { if (t === 'dmg') out += o.v; hit(t, o); };
  const wound = g.wound.bind(g); g.wound = (u, m, ...a) => { const v = u.hp + (u.shield || 0); wound(u, m, ...a); if (!u.dead) hurt += v - u.hp - (u.shield || 0); };
  const m = g.meter; run(g, () => g.meterOld); A.equal(g.meterOld, m); const s = g.meterSum(m);
  A.equal(m.end, 'win'); A.equal(m.st, 8); A.deepEqual(Object.keys(m.who), g.s.team); A.ok(out > 0 && hurt > 0);
  near(s.out, out); near(s.in, hurt); near(s.rows.reduce((a, r) => a + r.part, 0), 1); near(s.dps, out / m.t); A.ok(m.t > 1);
});
test('จบรอบแล้วเก็บเป็นรอบก่อน แพ้ก็เก็บ แตะช่วยตีแยกต่างหาก', () => {
  const g = make(); run(g, () => g.phase === 'fight'); A.ok(g.tap()); A.ok(g.meter.tap > 0); A.equal(g.meterSum().rows.reduce((a, r) => a + r.out, 0) + g.meter.tap, g.meterSum().out);
  const a = g.meter; run(g, () => g.meter !== a); A.equal(g.meterOld, a); A.equal(a.end, 'win'); A.equal(g.meter.t, 0);
  const w = make({ stage: 60 }); const b = w.meter; run(w, () => w.meter !== b); A.equal(w.meterOld, b); A.equal(b.end, 'fail'); A.equal(b.st, 60);
});
test('เลือดบอสที่บอกตรงกับบอสในสนาม ทั้งด่าน ดันเจี้ยน และหอคอย', () => {
  const g = make({ stage: 8, tower: 4 }); A.equal(g.meter.gate.st, 10); g.goStage(10);
  const see = () => { const gate = g.meter.gate; g.wave = DATA.wavesPerStage - 1; g.spawn(); near(gate.hp, g.mons.reduce((a, m) => a + m.max, 0)); near(gate.time, g.bossT); near(gate.dps, gate.hp / gate.time); };
  see(); A.ok(g.enterDungeon(Object.keys(DATA.dungeons)[0], 1)); see(); g.leaveDungeon(); A.ok(g.enterDungeon('tower', 5)); A.ok(g.place().heroes); see();
});
test('ตอนสู้บอสคิดแยก และไม่เก็บลงเซฟ', () => {
  const g = make({ stage: 5 }); run(g, () => g.meterOld); const m = g.meterOld; A.equal(m.end, 'win'); A.ok(m.bossT > 0 && m.boss > 0 && m.bossT < m.t); A.ok(!('meter' in cleanSave(g.s)) && !('meter' in g.s));
});
test('รักษาและดูดเลือดเข้าชื่อคนรักษา นับเฉพาะเลือดที่เพิ่มจริง', () => {
  const g = make({}, ['pan', 'lycaon', 'chloris', 'eos']), [p, l, c] = g.units, w = g.meter.who; g.units.forEach(u => { u.hp = u.max * .5; });
  g.heal(p, .2, c.id); near(w.chloris.heal, p.max * .2); g.heal(p, .9, c.id); near(w.chloris.heal, p.max * .5); g.heal(p, .5, c.id); near(w.chloris.heal, p.max * .5); A.equal(w.chloris.leech, 0);
  g.heal(l, .01, l.id, true); near(w.lycaon.heal, l.max * .01); near(w.lycaon.leech, l.max * .01);
  l.dead = true; l.hp = 0; g.revive(l, .4, c.id); near(l.hp, l.max * .4); near(w.chloris.heal, p.max * .5 + l.max * .4);
  l.regen = .1; l.regenT = 1; l.regenBy = 'eos'; g.tickFx(.5); near(w.eos.heal, l.max * .05); g.mend(l, 1); near(g.meterSum().heal, w.chloris.heal + w.lycaon.heal + w.eos.heal);
});
test('สู้จริง: เลือดที่จดไว้ตรงกับเลือดที่เพิ่มในสนาม', () => {
  const g = make({ stage: 20 }, ['pan', 'lycaon', 'chloris', 'eos'], 20); let up = 0; const mend = g.mend.bind(g); g.mend = (w, v, by, k) => { const was = w.hp; mend(w, v, by, k); A.ok(by, 'ต้องรู้ว่าใครรักษา'); if (g.meter === m) up += w.hp - was; };
  const m = g.meter; run(g, () => g.meter !== m); const s = g.meterSum(m); A.ok(s.heal > 0 && m.who.lycaon.leech > 0 && m.who.chloris.heal > 0); near(s.heal, up); near(s.rows.reduce((a, r) => a + r.cure, 0), 1);
});
