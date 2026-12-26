// สมุดฮีโร่: node --test tests/book.test.js
const { test } = require('node:test'), A = require('node:assert'), { Game, DATA, cleanSave } = require('../game/core.js');
const make = (o = {}) => new Game({ heroes: { suriyan: { lv: 5, star: 1, dup: 0 } }, team: ['suriyan'], gems: 0, ...o }, () => .5), copy = g => new Game(cleanSave(JSON.parse(JSON.stringify(g.s))), () => .5), H = DATA.heroes;
test('ทุกระดับมีรางวัล และระดับสูงกว่าได้มากกว่า', () => { const l = ['N', 'R', 'SR', 'SSR'].map(k => DATA.book[k]); A.ok(l.every((n, i) => n > (l[i - 1] || 0))); for (const id in H) A.ok(DATA.book[H[id].rare] > 0); });
test('รับได้ตัวละครั้งเดียว ตัวซ้ำและการโหลดเซฟใหม่ไม่ทำให้รับซ้ำ', () => {
  let g = make(); A.deepEqual(g.bookReady(), ['suriyan']); A.equal(g.claimBook('pan'), 0); A.equal(g.claimBook('suriyan'), DATA.book.SSR); A.equal(g.s.gems, DATA.book.SSR);
  A.equal(g.claimBook('suriyan'), 0); g.s.heroes.suriyan.dup = 3; g = copy(g); A.deepEqual(g.s.book, ['suriyan']); A.equal(g.claimBook(), 0); A.equal(g.s.gems, DATA.book.SSR);
  g.addHero('chloris'); g.addHero('nyx'); A.equal(g.claimBook(), DATA.book.R + DATA.book.SR); A.equal(g.bookReady().length, 0);
});
test('อัญเชิญได้ตัวใหม่แล้วรับได้ และรีเซ็ตดาวไม่เปิดให้รับซ้ำ', () => {
  const g = make({ gems: DATA.pull.cost1 * 5 }); g.claimBook(); while (g.owned().length < 2) g.pull(1, 'd'); A.equal(g.bookReady().length, 1); g.claimBook();
  Object.assign(g.s.heroes.suriyan, { star: 6 }); g.resetStar('suriyan'); A.equal(g.bookReady().length, 0);
});
test('ภูตธาตุไม่นับในสมุด', () => { const g = make({ cards: { fire: 2 } }); A.ok(g.s.heroes.elf_fire); A.deepEqual(g.bookReady(), ['suriyan']); A.equal(g.claimBook('elf_fire'), 0); });
test('เซฟเก่ารับของตัวที่มีอยู่ได้ ค่าเพี้ยนถูกล้าง', () => {
  const s = JSON.parse(JSON.stringify(make().s)); delete s.book; A.deepEqual(new Game(cleanSave(s)).bookReady(), ['suriyan']);
  A.deepEqual(cleanSave({ ...s, book: ['suriyan', 'suriyan', 'x', 5, '__proto__', 'elf_fire'] }).book, ['suriyan']); for (const bad of ['suriyan', null, {}]) A.deepEqual(cleanSave({ ...s, book: bad }).book, []);
});
