// ค่าตีบวกรูน: ทุกคนจ่ายเท่ากัน
const test = require('node:test'), assert = require('node:assert/strict'), { Game, DATA, cleanSave } = require('../game/core.js');
const make = (o = {}) => new Game(Object.assign({ heroes: { suriyan: { lv: 1, star: 1, dup: 0 } } }, o), () => 0);
test('ราคาไม่ขึ้นกับด่าน พรีเมียม หรือสมบัติ', () => {
  const a = make(), b = make({ best: 300, relics: { purse: 20 }, shop: { starter: false, until: Date.now() + 9e9, day: '', receipts: [], player: '' } });
  assert.ok(b.goldMul() > a.goldMul());
  for (let star = 1; star <= DATA.runes.maxStar; star++) for (let lv = 0; lv < DATA.runes.rate.length; lv++) assert.deepEqual(a.runeCost({ star, lv }), b.runeCost({ star, lv }));
  assert.equal(DATA.runes.gold.length, DATA.runes.maxStar); assert.equal(a.runeCost({ star: 5, lv: 0 }).gold, 1e5); assert.equal(a.runeCost({ star: 6, lv: 14 }).gold, 200e6); assert.equal(DATA.runes.goldUp.length, DATA.runes.rate.length);
});
test('ตีบวกหักทองกับหินตามราคา ทองไม่พอตีไม่ได้', () => {
  const g = make(), r = g.newRune(4, 'rage'); g.s.runes.list.push(r); const c = g.runeCost(r); g.s.runes.stone = c.stone; g.s.gold = c.gold - 1;
  assert.equal(g.enhance(r.id), null); g.s.gold = c.gold; assert.equal(g.enhance(r.id).ok, true); assert.deepEqual([g.s.gold, g.s.runes.stone, r.lv], [0, 0, 1]);
});
const rnd = seed => () => (seed = seed * 16807 % 2147483647) / 2147483647;
test('สุ่มออปชันใหม่: หักของ ได้แบบเดิมหรือแบบที่ยังไม่มี ค่าอยู่ในช่วง และไม่เปลี่ยนจนกว่าจะกดใช้', () => {
  const g = new Game({ heroes: { suriyan: { lv: 1, star: 1, dup: 0 } } }, rnd(7)), seen = {};
  for (const c of Object.keys(DATA.runes.colors)) for (let t = 0; t < 400; t++) {
    const r = g.newRune(6, 'rage'); r.c = c; r.sub = DATA.runes.colors[c].subs.slice(0, 3).map(k => [k, g.subRoll(k, 6), 1]); g.s.runes.list = [r];
    const n = 1 + t % 6; r.sub[1][2] = n; const cost = g.rerollCost(r), was = JSON.stringify(r.sub); g.s.runes.stone = cost.stone; g.s.gold = cost.gold;
    const e = g.reroll(r.id, 1), [k, v] = e.sub, max = g.subMax(k, 6, n); assert.equal(JSON.stringify(r.sub), was); assert.deepEqual([g.s.gold, g.s.runes.stone, e.sub[2]], [0, 0, n]); assert.equal(g.reroll(r.id, 1), null);
    assert.ok(g.rerollPool(r, 1).includes(k) && v >= max * .7 - 1e-9 && v <= max + 1e-9); seen[c + k] = (seen[c + k] || 0) + 1;
    assert.ok(g.rerollTake()); assert.equal(new Set(r.sub.map(q => q[0])).size, 3); assert.equal(r.sub[1][0], k); assert.equal(g.rerollTake(), false);
  }
  assert.equal(Object.keys(seen).length, 6); for (const k in seen) assert.ok(seen[k] > 150, k + seen[k]); // อย่างละราวครึ่ง
});
test('ผลสุ่มที่ยังไม่กดใช้หายเมื่อตีบวก และรูนเก่าประเมินจำนวนครั้งไม่เกินจริง', () => {
  const g = new Game({ heroes: { suriyan: { lv: 1, star: 1, dup: 0 } } }, rnd(3)); g.s.gold = 1e12; g.s.runes.stone = 1e9;
  for (let t = 0; t < 60; t++) {
    const r = g.newRune(1 + t % 6, 'life'); g.s.runes.list = [r]; assert.ok(g.reroll(r.id, 0)); while (r.lv < 15) g.enhance(r.id); assert.equal(g.re, null);
    assert.equal(r.sub.reduce((a, q) => a + q[2], 0), 8); for (const q of r.sub) { const n = g.subN(r, [q[0], q[1]]); assert.ok(n >= 1 && n <= q[2]); }
    const c = cleanSave(JSON.parse(JSON.stringify(g.s))); assert.deepEqual(c.runes.list[0].sub, r.sub);
  }
});
test('ถอดรูนทั้งหมด: เฉพาะของฮีโร่ตัวนั้น เม็ดไม่หาย', () => {
  const H = { lv: 1, star: 1, dup: 0 }, g = new Game({ heroes: { suriyan: { ...H }, triton: { ...H } } }, rnd(3)), base = g.stat('suriyan').hp, L = DATA.runes.slots;
  for (const id of ['suriyan', 'triton']) L.forEach((c, i) => { const r = g.newRune(6, 'life'); r.c = c; g.s.runes.list.push(r); assert.ok(g.equip(r.id, id, i)); });
  assert.ok(g.stat('suriyan').hp > base); assert.equal(g.unequipAll('suriyan'), L.length); assert.equal(g.worn('suriyan').filter(Boolean).length, 0); assert.equal(g.stat('suriyan').hp, base);
  assert.equal(g.worn('triton').filter(Boolean).length, L.length); assert.equal(g.s.runes.list.length, L.length * 2); assert.equal(g.unequipAll('suriyan'), 0);
});
