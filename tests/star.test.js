// ระบบอัพดาว: node --test tests/star.test.js
const { test } = require('node:test'), assert = require('node:assert'), { Game, DATA, cleanSave } = require('../game/core.js');
const make = (star, o = {}) => new Game({ stage: 60, best: 60, heroes: { suriyan: { lv: 20, star, dup: 0 } }, team: ['suriyan'], ...o }, () => .5);
test('ตัวซ้ำเก็บไว้ ดาวไม่ขึ้นเอง และกดอัพได้', () => {
  const g = make(1); g.pullPool = () => ['suriyan']; g.s.gems = 1e6; const hp = g.units[0].max; g.pull(1, 'x');
  assert.deepEqual([g.s.heroes.suriyan.star, g.s.heroes.suriyan.dup], [1, 1]); const o = g.starUp('suriyan', 'dup');
  assert.deepEqual([o.from, o.star, o.tierUp, g.s.heroes.suriyan.dup], [1, 2, false, 0]); assert.ok(Math.abs(g.units[0].max / hp - 1.3) < 1e-9); assert.equal(g.starUp('suriyan', 'dup'), null);
});
test('ตัวซ้ำเกินที่ต้องใช้ได้เพชรคืน', () => { const g = make(14); g.pullPool = () => ['suriyan']; g.s.gems = 1e6; const [a, b] = [g.grantHero(), g.grantHero()]; assert.equal(a.dup, 1); assert.equal(b.gems, DATA.pull.overflowGems); g.starUp('suriyan', 'dup', 15); assert.equal(g.s.heroes.suriyan.star, 15); assert.equal(g.starCost('suriyan'), null); });
test('วัตถุดิบ: เหลืองใช้ไม่ได้ ม่วงใช้ตราธาตุ แดงใช้แก่น หักครบ ของไม่พออัพไม่ได้', () => {
  const all = () => ({ fire: 1e4, water: 1e4, leaf: 1e4, moon: 1e4, soul: 1e4 });
  let g = make(3, { mats: all(), gold: 1e30 }); assert.equal(g.starUp('suriyan', 'mat'), null);
  for (const [star, k, tier] of [[5, 'fire', true], [8, 'fire', false], [10, 'soul', true]]) {
    g = make(star, { mats: all(), gold: 1e30 }); const c = g.starCost('suriyan'); assert.equal(c.mat, k); g.s.gold = c.gold - 1; assert.equal(g.starUp('suriyan', 'mat'), null); g.s.gold = c.gold; g.s.mats[k] = c.n - 1; assert.equal(g.starUp('suriyan', 'mat'), null);
    g.s.mats[k] = c.n; const o = g.starUp('suriyan', 'mat'); assert.deepEqual([o.star, o.tierUp, g.s.gold, g.s.mats[k]], [star + 1, tier, 0, 0]);
  }
});
test('ดันเจี้ยนดรอปวัตถุดิบ ทุกธาตุมีที่ฟาร์ม', () => {
  assert.deepEqual([...new Set(Object.values(DATA.dungeons).flatMap(d => d.seals))].sort(), Object.keys(DATA.elements).sort());
  const g = make(1); g.s.runes.floor = { golem: 10, reef: 10, night: 10 }; let o = g.sweep('golem', 3); assert.deepEqual(o.mats, { leaf: 2, fire: 2 }); o = g.sweep('night', 8); assert.deepEqual(o.mats, { moon: 4, soul: 3 }); assert.equal(g.mat('soul'), 3);
});
test('เซฟเก่าใช้ได้ และของใหม่ไม่หายผ่าน cleanSave', () => {
  const g = new Game({ v: 1, stage: 5, best: 5, heroes: { suriyan: { lv: 3, star: 7 } } }); assert.equal(g.starCost('suriyan').dup, 0); assert.equal(g.starReady('suriyan'), false);
  g.s.heroes.suriyan.dup = 2; g.s.mats.fire = 9; const s = cleanSave(JSON.parse(JSON.stringify(Object.assign(g.s, { hack: 1 })))); assert.equal(s.heroes.suriyan.dup, 2); assert.deepEqual(s.mats, { fire: 9 });
  assert.deepEqual(cleanSave({ ...g.s, mats: { fire: '<b>', bad: 3 } }).mats, { fire: 0 });
});
