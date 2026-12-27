// ชื่อผู้เล่นและภารกิจเริ่มต้น: node --test tests/guide.test.js
const { test } = require('node:test'), assert = require('node:assert'), { Game, DATA, cleanSave } = require('../game/core.js');
const copy = o => JSON.parse(JSON.stringify(o));
test('ภารกิจเริ่มต้นทำได้ครบทุกข้อตามลำดับ และรับของข้อละครั้ง', () => {
  const g = new Game(null, () => .5), act = {
    pull: n => { g.s.gems += 1e5; while (g.s.pulls < n) g.pull(1, 'x'); }, lv: n => { g.s.gold = 1e9; g.levelUp(g.owned()[0], n - 1); },
    stage: n => { g.s.best = n + 1; }, relic: () => { g.s.gold = 1e9; g.relicUp('sword' in DATA.relics ? 'sword' : Object.keys(DATA.relics)[0], 1); }, rune: () => { g.s.runes.floor[Object.keys(DATA.dungeons).find(id => g.dgType(id) === 'rune')] = 1; } };
  for (const d of DATA.guide) { assert.equal(g.claimGuide(), null, d.text); act[d.id](d.n); const was = [g.s.gems, g.s.ticket], o = g.claimGuide(); assert.ok(o && (d.gems || d.ticket), d.text); assert.deepEqual([o.gems, o.ticket], [d.gems || 0, d.ticket || 0]); assert.deepEqual([g.s.gems, g.s.ticket], [was[0] + o.gems, was[1] + o.ticket]); }
  assert.equal(g.guideNow(), null); assert.equal(g.claimGuide(), null);
});
test('ดันเจี้ยนวัตถุดิบและทองไม่นับเป็นดันเจี้ยนรูน', () => {
  const g = new Game({ guide: DATA.guide.length - 1, best: 20, stage: 20 }); for (const id in DATA.dungeons) if (g.dgType(id) !== 'rune') g.s.runes.floor[id] = 1;
  assert.equal(g.guideNow().now, 0);
});
test('เซฟเก่า: พ้นบทแรกแล้วไม่ต้องทำ ยังอยู่บทแรกได้ทำ', () => {
  const old = best => { const g = new Game(null); g.pull(1, 'x'); const s = copy(g.s); delete s.guide; delete s.name; s.best = best; s.stage = best; return s; };
  for (const [best, n] of [[50, DATA.guide.length], [3, 0]]) { assert.equal(new Game(old(best)).s.guide, n); assert.equal(cleanSave(old(best)).guide, n); }
});
test('ชื่อผู้เล่น: ตัดอักขระอันตราย ยาวไม่เกิน 16 และชื่อว่างไม่รับ', () => {
  const g = new Game(null); assert.equal(g.setName('  \u200b '), false); assert.equal(g.s.name, '');
  assert.ok(g.setName(' <b>น้ำ  ผึ้ง</b>\n')); assert.equal(g.s.name, 'bน้ำ ผึ้ง/b'); g.setName('ก'.repeat(40)); assert.equal(g.s.name.length, 16);
  assert.deepEqual(cleanSave(copy(g.s)), copy(g.s)); assert.equal(cleanSave({ ...copy(g.s), name: { a: 1 }, guide: 99 }).name, ''); assert.equal(cleanSave({ ...copy(g.s), guide: 99 }).guide, DATA.guide.length);
});
