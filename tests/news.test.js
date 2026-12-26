// ประกาศตอนเข้าเกม: node --test tests/news.test.js
const { test } = require('node:test'), assert = require('node:assert'), { Game, DATA, cleanSave } = require('../game/core.js');
const copy = s => cleanSave(JSON.parse(JSON.stringify(s))), H = { suriyan: { lv: 5, star: 1, dup: 0 } };
test('ประกาศ: ผู้เล่นเดิมเห็นครั้งเดียว ผู้เล่นใหม่ไม่เห็นของเก่า', () => {
  assert.ok(!new Game().hasNews()); const old = { v: 1, stage: 9, best: 9, heroes: H }; assert.ok(new Game(old).hasNews()); const g = new Game(copy(old)); assert.ok(g.hasNews());
  g.s.news = DATA.news; assert.ok(!new Game(copy(g.s)).hasNews()); g.s.news = DATA.news - 1; assert.ok(new Game(copy(g.s)).hasNews());
  assert.equal(copy({ ...g.s, news: 1e9 }).news, DATA.news); assert.equal(copy({ ...g.s, news: '<b>' }).news, 0);
  const n = new Game(); n.pull(1, 'x'); assert.ok(!n.hasNews()); assert.ok(!new Game(copy(n.s)).hasNews());
});
test('อัตราที่แสดงในประกาศอ่านได้ทุกตู้โดยไม่เปลี่ยนตู้ที่เลือก', () => { const g = new Game(); for (const b of Object.keys(DATA.banners)) { const o = g.odds(g.pullIds(), b); assert.equal(g.s.banner, 'all'); const k = new Game(); k.setBanner(b); assert.deepEqual(o, k.odds()); } });
test('คำเตือนล้างเซฟหลังจบ CBT แสดงในประกาศ หน้าสมัคร และตอนรับของขวัญ', () => { const ui = require('fs').readFileSync(require('path').join(__dirname, '../game/ui.js'), 'utf8'); assert.ok(!DATA.cbt || DATA.cbt.wipe >= 14); assert.equal(ui.split('${wipeNote()}').length - 1, 2); assert.ok(ui.includes('จบ CBT แล้วล้างเซฟทุกคน')); });
