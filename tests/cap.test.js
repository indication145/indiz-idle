// เพดานเลเวลตามดาวและการปลดขีดจำกัด (DATA.lvCap)
const test = require('node:test'), A = require('node:assert'), { Game, DATA, costTo, cleanSave } = require('../game/core.js'), C = DATA.lvCap;
const make = (star, lv, more) => { const g = new Game({ eco: 2, heroes: { suriyan: { lv, star, dup: 0, ...more }, elf_leaf: { lv: C.base[0], star: 1, dup: 0 } }, team: ['suriyan'] }); g.s.gold = 1e15; g.s.mats.fire = 1e4; return g; };
test('เพดานขึ้นตามสีดาว แดง 6 ไม่มีเพดาน', () => {
  for (const [star, cap] of [[1, C.base[0]], [3, C.base[0]], [4, C.base[1]], [9, C.base[1]], [10, C.base[2]], [14, C.base[2]], [15, Infinity]]) A.equal(make(star, 1).lvCap('suriyan'), cap);
  const g = make(1, C.base[0] - 3); A.equal(g.cost('suriyan', 4), Infinity); A.equal(g.maxBuy('suriyan'), 3); A.equal(g.levelUp('suriyan', 4), false); A.ok(g.levelUp('suriyan', 3)); A.equal(g.maxBuy('suriyan'), 0); A.equal(g.levelUp('suriyan', 1), false);
});
test('ปลดขีดจำกัด: จ่ายทองกับหินธาตุครั้งละขั้น และของไม่พอปลดไม่ได้', () => {
  const g = make(1, C.base[0] - 1); A.equal(g.capCost('suriyan'), null, 'ยังไม่ถึงเพดาน'); g.levelUp('suriyan', 1);
  const c = g.capCost('suriyan'); A.equal(c.to, C.base[0] + C.step); A.equal(c.mat, 'fire'); A.ok(c.gold > 0 && c.n > 0);
  g.s.gold = c.gold - 1; A.equal(g.capUp('suriyan'), null); g.s.gold = c.gold; g.s.mats.fire = c.n - 1; A.equal(g.capUp('suriyan'), null); g.s.mats.fire = c.n;
  A.ok(g.capUp('suriyan')); A.equal(g.s.gold, 0); A.equal(g.s.mats.fire, 0); A.equal(g.lvRoom('suriyan'), C.step); A.equal(g.capUp('suriyan'), null, 'ปลดซ้อนไม่ได้');
});
test('เพดานที่ปลดไม่บวกทบกับดาว อยู่ต่อหลังรีเซ็ตและบันทึก', () => {
  const g = make(1, C.base[0]); g.capUp('suriyan'); g.s.heroes.suriyan.star = 4; A.equal(g.lvCap('suriyan'), C.base[1]); g.s.heroes.suriyan.star = 1;
  const gold = g.s.gold; g.resetLv('suriyan'); A.equal(g.s.gold - gold, costTo(C.base[0]), 'คืนเฉพาะค่าเลเวล ไม่คืนค่าปลด'); A.equal(g.lvCap('suriyan'), C.base[0] + C.step);
  const s = cleanSave(JSON.parse(JSON.stringify(g.s))); A.equal(s.heroes.suriyan.lim, C.base[0] + C.step); A.equal(cleanSave({ ...g.s, heroes: { suriyan: { lv: 1, star: 1, dup: 0, lim: 'x' } } }).heroes.suriyan.lim, undefined);
});
test('คนที่เลเวลเกินเพดานอยู่ก่อนไม่โดนลด และปลดต่อได้', () => {
  const g = make(4, 637); A.equal(g.s.heroes.suriyan.lv, 637); A.equal(g.lvCap('suriyan'), 637); A.equal(g.capCost('suriyan').to, 650); g.capUp('suriyan'); A.equal(g.lvRoom('suriyan'), 13);
});
test('ไม่มีตัวนำ: ดาวเหลืองปลดได้ถึง max แล้วต้องอัพเป็นม่วง คนที่เกินอยู่ก่อนไม่โดนลด', () => {
  const g = make(3, C.base[0]); let n = 0; while (g.capUp('suriyan')) { n++; g.s.heroes.suriyan.lv = g.lvCap('suriyan'); }
  A.equal(g.s.heroes.suriyan.lv, C.max[0]); A.equal(n, (C.max[0] - C.base[0]) / C.step); A.ok(g.capFull('suriyan')); A.equal(g.capCost('suriyan'), null); A.equal(g.levelUp('suriyan', 1), false);
  g.s.heroes.suriyan.star = 4; A.equal(g.capFull('suriyan'), false); A.equal(g.lvRoom('suriyan'), C.base[1] - C.max[0]);
  const o = make(1, 637); A.equal(o.lvCap('suriyan'), 637); A.equal(o.capCost('suriyan'), null);
});
test('มีตัวนำเลเวลสูง: ทุกสีปลดตามทีละขั้นได้ถึงเลเวลตัวนำ', () => {
  const run = (star, top) => { const g = make(star, C.base[star > 3 ? 1 : 0]); g.s.heroes.orion = { lv: top, star: 15, dup: 0 }; while (g.capUp('suriyan')) g.s.heroes.suriyan.lv = g.lvCap('suriyan'); return g; };
  A.equal(run(1, 1000).s.heroes.suriyan.lv, 1000); A.equal(run(1, 1003).s.heroes.suriyan.lv, 1000); A.equal(run(4, 1049).s.heroes.suriyan.lv, 1000);
  A.equal(run(1, 334).s.heroes.suriyan.lv, C.max[0], 'ตัวนำต่ำกว่าไม่ทำให้ลดลง'); A.equal(run(4, 334).s.heroes.suriyan.lv, C.max[1]);
  const g = run(1, 1000); A.ok(g.capFull('suriyan')); g.s.heroes.orion.lv = 1; A.equal(g.lvCap('suriyan'), 1000, 'รีเซ็ตตัวนำแล้วที่ปลดไว้ไม่หาย'); g.s.heroes.orion.lv = 1100; A.equal(g.capCost('suriyan').to, 1050);
  g.s.heroes.elf_leaf.lv = C.base[0]; A.equal(g.capCost('elf_leaf'), null);
  const o = make(1, 637); A.ok(o.capFull('suriyan'), 'ตัวนำที่เลเวลเกินอยู่แล้วดันตัวเองต่อไม่ได้');
});
test('ภูตธาตุอัปถึงเพดานดาวเหลืองแล้วปลดไม่ได้', () => { const g = make(1, 1); A.equal(g.lvRoom('elf_leaf'), 0); A.equal(g.capCost('elf_leaf'), null); A.equal(g.capUp('elf_leaf'), null); });
