// ตั๋วสุ่ม: node --test tests/ticket.test.js
const { test } = require('node:test'), A = require('node:assert'), { Game, DATA, cleanSave, applyOps, towerFloor } = require('../game/core.js');
const make = (o = {}) => new Game({ heroes: { suriyan: { lv: 5, star: 1, dup: 0 } }, team: ['suriyan'], best: 60, stage: 60, gems: 0, freeDay: 'd', ...o }, () => .5), copy = s => cleanSave(JSON.parse(JSON.stringify(s)));
test('ลำดับจ่าย: ฟรี > ตั๋ว > เพชร ไม่ใช้ตั๋วปนเพชร', () => {
  const P = DATA.pull, g = make({ ticket: 11, gems: P.cost10 });
  A.equal(g.canPull(1, 'e'), 'free'); g.pull(1, 'e'); A.equal(g.s.ticket, 11);
  A.equal(g.pull(10, 'e').length, 10); A.deepEqual([g.s.ticket, g.s.gems], [1, P.cost10]);
  A.equal(g.canPull(10), 'gems'); g.pull(10, 'e'); A.deepEqual([g.s.ticket, g.s.gems], [1, 0]);
  g.pull(1, 'e'); A.equal(g.s.ticket, 0); A.equal(g.canPull(1, 'e'), ''); A.equal(g.pull(1, 'e'), null); A.equal(g.s.pulls, 22);
});
test('สุ่มด้วยตั๋วได้ผลเหมือนใช้เพชร และนับการันตีร่วมกัน', () => {
  const run = o => { let x = 7; const g = new Game({ ...make(o).s }, () => (x = x * 16807 % 2147483647) / 2147483647); return [Array.from({ length: 40 }, () => g.pull(1, 'd')[0].id), g.s.ssr, g.s.pity, g.s.pulls]; };
  A.deepEqual(run({ ticket: 40 }), run({ gems: 40 * DATA.pull.cost1 }));
});
test('ได้ตั๋วจากเช็คอิน หอคอย และจดหมาย เซฟไม่หาย ค่าเพี้ยนถูกล้าง', () => {
  const g = make(), n = DATA.checkin.reduce((a, p) => a + (p.ticket || 0), 0); A.ok(n > 0); for (let i = 0; i < DATA.checkin.length; i++) g.claimCheck('t' + i); A.equal(g.s.ticket, n);
  const f = Array.from({ length: DATA.tower.max }, (_, i) => i + 1).find(f => towerFloor(f).prize.ticket); A.ok(f); g.gain(towerFloor(f).prize); A.equal(g.s.ticket, n + towerFloor(f).prize.ticket);
  g.putMail([{ id: 1, ops: { add: { ticket: 10 } } }]); A.ok(g.claimMail(1)); const all = g.s.ticket; A.ok(all > 10); A.equal(copy(g.s).ticket, all);
  A.equal(applyOps(g.s, { set: { ticket: 3 } }).save.ticket, 3); for (const bad of [-5, 'x', null, NaN]) A.equal(cleanSave({ ...g.s, ticket: bad }).ticket, 0);
  const old = JSON.parse(JSON.stringify(g.s)); delete old.ticket; A.equal(cleanSave(old).ticket, 0);
});
