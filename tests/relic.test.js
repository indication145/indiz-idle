const test = require('node:test'), assert = require('node:assert/strict');
const { Game, DATA } = require('../game/core.js');
const make = o => new Game({ eco: 2, heroes: { suriyan: { lv: 900, star: 9, dup: 0 } }, team: ['suriyan'], best: 101, stage: 100, ...o });

test('สมบัติทุกชิ้นมีเลเวลสูงสุด เต็มแล้วอัปต่อไม่ได้ ไม่เสียทอง', () => {
  for (const [id, r] of Object.entries(DATA.relics)) {
    assert.ok(r.max > 0, id); const g = make({ gold: 1e30, relics: { [id]: r.max - 1 } });
    assert.ok(g.relicUp(id, 1)); assert.equal(g.relicLeft(id), 0); const gold = g.s.gold; assert.equal(g.relicUp(id, 1), false); assert.equal(g.s.gold, gold);
  }
});
test('สมบัติที่เลเวลเกินอยู่ก่อนไม่โดนลด แต่อัปต่อไม่ได้', () => { const g = make({ gold: 1e30, relics: { sword: 40 } }); assert.equal(g.s.relics.sword, 40); assert.equal(g.relicUp('sword', 1), false); });
test('stageGrow ทำให้ด่านยากขึ้น แต่ดันเจี้ยนที่เลขเท่ากันไม่โดน', () => {
  const g = make(), a = g.foe(100), was = DATA.stageGrow; DATA.stageGrow = [0, 0]; const b = g.foe(100); DATA.stageGrow = was;
  assert.ok(a.hp > b.hp && a.atk > b.atk); g.enterDungeon('g_gold', 1); assert.deepEqual(g.foe(100), b);
});
