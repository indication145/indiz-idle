// ระบบอัพดาว: node --test tests/star.test.js
const { test } = require('node:test'), assert = require('node:assert'), { Game, DATA, cleanSave } = require('../game/core.js');
const make = (star, o = {}) => new Game({ stage: 60, best: 60, heroes: { suriyan: { lv: 20, star, dup: 0 } }, team: ['suriyan'], ...o }, () => .5);
test('ตัวซ้ำเก็บไว้ ดาวไม่ขึ้นเอง และกดอัพได้', () => {
  const g = make(1); g.pullPool = () => ['suriyan']; g.s.gems = 1e6; const hp = g.units[0].max; g.pull(1, 'x');
  assert.deepEqual([g.s.heroes.suriyan.star, g.s.heroes.suriyan.dup], [1, 1]); const o = g.starUp('suriyan', 'dup');
  assert.deepEqual([o.from, o.star, o.tierUp, g.s.heroes.suriyan.dup], [1, 2, false, 0]); assert.ok(Math.abs(g.units[0].max / hp - 1.3) < 1e-9); assert.equal(g.starUp('suriyan', 'dup'), null);
});
test('ตัวซ้ำเกินที่ต้องใช้ได้เพชรคืน', () => { const g = make(14); g.pullPool = () => ['suriyan']; g.s.gems = 1e6; const n = DATA.starUp.red.dup[4]; for (let i = 1; i <= n; i++) { assert.equal(g.starUp('suriyan', 'dup'), null); assert.equal(g.grantHero().dup, i); } assert.equal(g.grantHero().gems, DATA.pull.overflowGems); g.starUp('suriyan', 'dup', 15); assert.equal(g.s.heroes.suriyan.star, 15); assert.equal(g.starCost('suriyan'), null); });
test('ดาวม่วงและแดงใช้ตัวซ้ำหลายตัว ของไม่ครบอัพไม่ได้', () => {
  for (const [star, n] of [[4, 1], [5, DATA.starUp.purple.dup[0]], [9, DATA.starUp.purple.dup[4]], [10, DATA.starUp.red.dup[0]]]) { const g = make(star), h = g.s.heroes.suriyan; h.dup = n - 1; assert.equal(g.starUp('suriyan', 'dup'), null); h.dup = n; assert.ok(g.starUp('suriyan', 'dup')); assert.deepEqual([h.star, h.dup], [star + 1, 0]); }
});
test('กุญแจวัตถุดิบเติมช้ากว่ากุญแจรูน', () => { const g = make(1), t = Date.now(); g.s.matKeys = { keys: 0, keyT: t }; Object.assign(g.s.runes, { keys: 0, keyT: t }); assert.deepEqual([g.keys('mat', t + 36e5), g.keys('rune', t + 36e5)], [1, 4]); });
test('วัตถุดิบ: เหลืองใช้ไม่ได้ ม่วงใช้หินธาตุ แดงใช้หินอเวค หักครบ ของไม่พออัพไม่ได้', () => {
  const all = () => ({ fire: 1e4, water: 1e4, leaf: 1e4, moon: 1e4, soul: 1e4 });
  let g = make(3, { mats: all(), gold: 1e30 }); assert.equal(g.starUp('suriyan', 'mat'), null);
  for (const [star, k, tier] of [[5, 'fire', true], [8, 'fire', false], [10, 'soul', true]]) {
    g = make(star, { mats: all(), gold: 1e30 }); const c = g.starCost('suriyan'); assert.equal(c.mat, k); g.s.gold = c.gold - 1; assert.equal(g.starUp('suriyan', 'mat'), null); g.s.gold = c.gold; g.s.mats[k] = c.n - 1; assert.equal(g.starUp('suriyan', 'mat'), null);
    g.s.mats[k] = c.n; const o = g.starUp('suriyan', 'mat'); assert.deepEqual([o.star, o.tierUp, g.s.gold, g.s.mats[k]], [star + 1, tier, 0, 0]);
  }
});
test('ดันเจี้ยนวัตถุดิบแยกจากรูน: ของและกุญแจไม่ปนกัน', () => {
  assert.deepEqual(Object.values(DATA.dungeons).filter(d => d.mat).map(d => d.mat).sort(), Object.keys(DATA.mats).sort()); // วัตถุดิบทุกอย่างมีที่ฟาร์ม
  for (const [id, d] of Object.entries(DATA.dungeons)) assert.ok(DATA.monEl[d.boss] && d.bossName && d.mons.length && [d.mat, d.sets, d.gold].filter(Boolean).length === 1, id);
  const g = make(1), floor = Object.fromEntries(Object.keys(DATA.dungeons).map(k => [k, 10])); g.s.runes.floor = floor;
  let o = g.sweep('golem', 3); assert.equal(o.runes.length, 1); assert.deepEqual(g.s.mats, {}); assert.deepEqual([g.keys('rune'), g.keys('mat')], [19, 20]);
  o = g.sweep('m_fire', 3); assert.equal(o.n, 3); assert.equal(g.mat('fire'), 3); assert.equal(g.s.runes.list.length, 1); assert.deepEqual([g.keys('rune'), g.keys('mat')], [19, 19]);
  assert.equal(g.sweep('m_soul', 8).n, 5); g.s.matKeys = { keys: 0, keyT: Date.now() }; assert.equal(g.sweep('m_soul', 8), null); assert.ok(g.sweep('night', 8)); assert.ok(g.keyWait('mat') > 0);
});
test('สู้ดันเจี้ยนวัตถุดิบจนชนะ: บอสถูกตัว ผ่านครั้งแรกได้ 2 เท่า', () => {
  for (const id of Object.keys(DATA.dungeons).filter(k => DATA.dungeons[k].mat)) {
    const g = make(15); g.s.heroes.suriyan.lv = 400; assert.ok(g.enterDungeon(id, 1)); let loot, boss; for (let i = 0; i < 6000 && !loot; i++) { g.tick(.05); if (g.boss) boss = g.boss.kind; loot = g.ev.find(e => e.type === 'loot'); g.ev.length = 0; }
    assert.equal(boss, DATA.dungeons[id].boss); assert.deepEqual([loot.first, loot.n, g.mat(DATA.dungeons[id].mat), g.dg, g.floorTop(id), g.keys('mat')], [true, 2, 2, null, 2, 19]);
  }
});
test('เซฟเก่าใช้ได้ และของใหม่ไม่หายผ่าน cleanSave', () => {
  const g = new Game({ v: 1, stage: 5, best: 5, heroes: { suriyan: { lv: 3, star: 7 } } }); assert.equal(g.starCost('suriyan').dup, 0); assert.equal(g.starReady('suriyan'), false); assert.equal(g.keys('mat'), DATA.dungeon.keyCap); assert.equal(cleanSave({ v: 1, heroes: { suriyan: {} } }).matKeys.keys, DATA.dungeon.keyCap);
  g.s.heroes.suriyan.dup = 2; g.s.mats.fire = 9; const s = cleanSave(JSON.parse(JSON.stringify(Object.assign(g.s, { hack: 1 })))); assert.equal(s.heroes.suriyan.dup, 2); assert.deepEqual(s.mats, { fire: 9 });
  assert.deepEqual(cleanSave({ ...g.s, mats: { fire: '<b>', bad: 3 } }).mats, { fire: 0 });
});
