// ดันเจี้ยนทอง: วันละ 2 ครั้ง
const test = require('node:test'), assert = require('node:assert/strict'), { Game, DATA, cleanSave } = require('../game/core.js');
require('../game/core.js').DATA.plus.sweep = false; // ใช้ sweep() แทนการลงสู้เอง (ในเกมจริงเฉพาะพรีเมียม+)
const make = (o = {}) => new Game(Object.assign({ heroes: { suriyan: { lv: 1, star: 1, dup: 0 } }, gems: 0, best: 40, stage: 40, push: false }, o), () => .9); // .9 = ไม่โชคดี
test('เก็บทองได้วันละ 2 ครั้ง แล้วเริ่มใหม่วันถัดไป', () => {
  const g = make(); g.s.runes.floor.g_gold = 3; assert.equal(g.keys('gold'), 2);
  const want = g.goldDrop(3), o = g.sweep('g_gold', 3); assert.equal(o.gold, want); assert.equal(g.s.gold, want);
  assert.ok(g.sweep('g_gold', 3)); assert.equal(g.sweep('g_gold', 3), null); assert.equal(g.enterDungeon('g_gold', 1), false); assert.equal(g.keys('gold'), 0);
  assert.deepEqual([g.keys('rune'), g.keys('mat')], [10, 10]);
  assert.equal(g.keys('gold', Date.now() + g.keyWait('gold') * 1000 + 1000), 2);
});
test('ชนะบอสเสีย 1 ครั้ง ครั้งแรกได้ 2 เท่า แพ้ไม่เสีย', () => {
  const g = make({ heroes: { suriyan: { lv: 150, star: 5, dup: 0 } } }); assert.ok(g.enterDungeon('g_gold', 1)); g.fail('x'); assert.equal(g.keys('gold'), 2);
  g.leaveDungeon(); assert.ok(g.enterDungeon('g_gold', 1)); let e; for (let i = 0; i < 9000 && !e; i++) { g.tick(1 / 30); e = g.ev.find(e => e.type === 'loot'); g.ev.length = 0; }
  assert.ok(e && e.first); assert.equal(e.gold, g.goldDrop(1) * 2); assert.equal(g.keys('gold'), 1); assert.equal(g.floorTop('g_gold'), 2); assert.equal(g.dg, null);
});
test('ชั้นสูงและด่านไกลได้ทองมากขึ้น และเซฟเก็บจำนวนครั้ง', () => {
  const g = make(); for (let f = 2; f <= DATA.dungeon.floors.length; f++) assert.ok(g.goldDrop(f) > g.goldDrop(f - 1)); assert.ok(make({ best: 60 }).goldDrop(1) > g.goldDrop(1));
  g.s.runes.floor.g_gold = 1; g.sweep('g_gold', 1); const s = cleanSave(JSON.parse(JSON.stringify(g.s))); assert.deepEqual(s.goldRun, g.s.goldRun); assert.equal(s.runes.floor.g_gold, 1);
  const old = JSON.parse(JSON.stringify(g.s)); delete old.goldRun; assert.equal(new Game(cleanSave(old)).keys('gold'), 2); assert.equal(new Game(old).keys('gold'), 2);
});
test('กุญแจดันทองที่แจก: ใช้หลังสิทธิ์ของวันหมด ข้ามวันไม่หาย และรับจากจดหมายได้', () => {
  const g = new Game({ eco: 2, v: 1, best: 50, stage: 50, heroes: { suriyan: { lv: 9, star: 1, dup: 0 } } }), D = DATA.dungeon.goldDaily; g.s.runes.floor.g_gold = 1;
  g.sweep('g_gold', 1); assert.equal(g.keys('gold'), D - 1); g.putMail([{ id: 5, ops: { add: { 'key.gold': 2 } }, kind: 'sorry' }]); assert.equal(g.mailLoss(g.box[0]).length, 0); assert.ok(g.claimMail(5)); assert.equal(g.keys('gold'), D + 1);
  while (g.goldBox().n < D) g.sweep('g_gold', 1); assert.equal(g.keys('gold'), 2); g.sweep('g_gold', 1); assert.equal(g.keys('gold'), 1); assert.equal(cleanSave(JSON.parse(JSON.stringify(g.s))).goldRun.x, 1);
  g.s.goldRun.day = '2020-01-01'; assert.equal(g.keys('gold'), D + 1); for (let i = 0; i < D + 1; i++) assert.ok(g.sweep('g_gold', 1)); assert.equal(g.keys('gold'), 0); assert.ok(!g.sweep('g_gold', 1));
});
