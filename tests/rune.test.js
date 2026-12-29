// ค่าตีบวกรูน: ทุกคนจ่ายเท่ากัน
const test = require('node:test'), assert = require('node:assert/strict'), { Game, DATA, cleanSave } = require('../game/core.js');
const make = (o = {}) => new Game(Object.assign({ heroes: { suriyan: { lv: 1, star: 1, dup: 0 } } }, o), () => 0);
test('ราคาไม่ขึ้นกับด่าน พรีเมียม หรือสมบัติ', () => {
  const a = make(), b = make({ best: 300, relics: { purse: 20 }, shop: { starter: false, until: Date.now() + 9e9, day: '', receipts: [], player: '' } });
  assert.ok(b.goldMul() > a.goldMul());
  for (let star = 1; star <= DATA.runes.maxStar; star++) for (let lv = 0; lv < DATA.runes.rate.length; lv++) assert.deepEqual(a.runeCost({ star, lv }), b.runeCost({ star, lv }));
  assert.equal(DATA.runes.gold.length, DATA.runes.maxStar); assert.equal(DATA.runes.goldUp.length, DATA.runes.rate.length);
});
test('ราคาตามทันรายได้: ได้ 6 ดาวเม็ดแรก (บทที่ 17) ตีได้ +6, +9 ราวบทที่ 25, +15 ราวบทที่ 45 และสุ่มออปชันถูกกว่าตี +13', () => {
  const g = make(), G = DATA.runes, kills = 2000, hour = st => g.killGold(st) * kills, cost = (star, lv) => g.runeCost({ star, lv }).gold; // ไม่นับโบนัสทอง
  for (let s = 1; s <= G.maxStar; s++) for (let lv = 0; lv < G.rate.length; lv++) { if (lv) assert.ok(cost(s, lv) > cost(s, lv - 1)); if (s > 1) assert.ok(cost(s, lv) > cost(s - 1, lv)); }
  assert.ok(cost(6, 5) < hour(170) && cost(6, 8) > hour(170)); assert.ok(cost(6, 8) < hour(250)); assert.ok(cost(6, 14) > hour(450) && cost(6, 14) / G.rate[14] < hour(450) * 30);
  for (let s = 1; s <= G.maxStar; s++) { const c = g.rerollCost({ star: s }).gold; assert.ok(c > cost(s, 8) && c < cost(s, 12)); }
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
  const g = new Game({ heroes: { suriyan: { lv: 1, star: 1, dup: 0 } } }, rnd(3)); g.s.gold = 1e300; g.s.runes.stone = 1e9;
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
test('ลองเทียบรูนก่อนเปลี่ยน: ผลตรงกับใส่จริง และไม่แตะเซฟ', () => {
  const H = { lv: 1, star: 1, dup: 0 }, g = new Game({ heroes: { suriyan: { ...H }, triton: { ...H } } }, rnd(5)), L = DATA.runes.slots;
  L.forEach((c, i) => { const r = g.newRune(6, i < 4 ? 'rage' : 'life'); r.c = c; g.s.runes.list.push(r); g.equip(r.id, 'suriyan', i); });
  const add = (set, c, by) => { const r = g.newRune(5, set); r.c = c; g.s.runes.list.push(r); if (by) g.equip(r.id, by, L.indexOf(c)); return r; };
  const free = add('speed', 'red'), used = add('rage', 'red', 'triton'), own = g.worn('suriyan')[1]; // เม็ดว่าง เม็ดของคนอื่น และเม็ดของตัวเองจากอีกช่อง
  for (const r of [free, used, own]) {
    const was = JSON.stringify(g.s.runes), t = g.runeTry('suriyan', r.id, 0); assert.equal(JSON.stringify(g.s.runes), was); assert.deepEqual(t.now, g.runeStat('suriyan'));
    g.equip(r.id, 'suriyan', 0); assert.deepEqual(t.next, g.runeStat('suriyan')); assert.deepEqual(t.sets, g.runeSets('suriyan')); g.s.runes = JSON.parse(was); g.runeChanged();
  }
  assert.equal(g.runeTry('suriyan', free.id, 2), null, 'คนละสี'); assert.equal(g.runeTry('suriyan', 999, 0), null);
});
test('สเตตัสรวมในหน้าฮีโร่: ค่าก่อนใส่รูน + ส่วนจากรูน = ค่าจริง และครบทุกฮีโร่', () => {
  const ids = [...Object.keys(DATA.heroes), 'elf_fire'], heroes = Object.fromEntries(ids.map(id => [id, { lv: 50, star: 10, dup: 0 }])), g = new Game({ heroes, team: ids.slice(0, 4) }, rnd(3));
  for (const id of ids) {
    const a = g.sheet(id); for (const k in a) { assert.ok(Number.isFinite(a[k].v), id + k); assert.equal(a[k].r, 0, id + k); }
    g.s.runes.list = DATA.runes.slots.map((c, at) => Object.assign(g.newRune(6, 'rage'), { c, by: id, at, id: at + 1, sub: DATA.runes.colors[c].subs.slice(0, 3).map(k => [k, .02, 1]) })); g.runeChanged();
    const b = g.sheet(id), r = g.runeStat(id); for (const k of ['atk', 'hp', 'def', 'cdmg', 'counter', 'boss', 'multi']) if (r[k]) { assert.ok(b[k].r > 0, id + k); assert.ok(Math.abs(b[k].v - b[k].r - a[k].v) < 1e-6 * Math.max(1, b[k].v), id + k); }
    assert.equal(b.atk.v, g.stat(id).atk); assert.equal(b.hp.v, g.stat(id).hp); assert.ok(b.crit.v <= 1); g.s.runes.list = []; g.runeChanged();
  }
});
test('ลากย้ายรูน: ช่องว่าง = ย้าย มีรูนอยู่ = สลับ สีไม่ตรงหรือเม็ดว่าง = ไม่เปลี่ยน', () => {
  const H = { lv: 1, star: 1, dup: 0 }, g = make({ heroes: { suriyan: { ...H }, triton: { ...H } } }), add = c => { const r = g.newRune(6, 'life'); r.c = c; g.s.runes.list.push(r); return r; }, a = add('red'), b = add('red'), f = add('red'), base = g.stat('suriyan').hp;
  g.equip(a.id, 'suriyan', 0); assert.ok(g.runeMove(a.id, 'triton', 1)); assert.deepEqual([a.by, a.at], ['triton', 1]); assert.equal(g.stat('suriyan').hp, base);
  g.equip(b.id, 'suriyan', 0); assert.ok(g.runeMove(b.id, 'triton', 1)); assert.deepEqual([a.by, a.at, b.by, b.at], ['suriyan', 0, 'triton', 1]);
  assert.ok(g.runeMove(a.id, 'suriyan', 1)); assert.equal(a.at, 1); assert.equal(g.runeMove(a.id, 'suriyan', 1), false);
  assert.equal(g.runeMove(a.id, 'triton', 2), false); assert.equal(g.runeMove(f.id, 'triton', 0), false); assert.equal(g.runeMove(a.id, 'nyx', 0), false); assert.deepEqual([a.by, a.at, f.by || ''], ['suriyan', 1, '']);
});
test('ย้ายรูนทั้งชุด: อีกตัวว่าง = ย้าย มีรูน = สลับ เม็ดว่างในคลังไม่ถูกแตะ', () => {
  const H = { lv: 1, star: 1, dup: 0 }, g = make({ heroes: { suriyan: { ...H }, triton: { ...H }, nyx: { ...H } } }), add = (c, id, at) => { const r = g.newRune(6, 'life'); r.c = c; g.s.runes.list.push(r); if (id) g.equip(r.id, id, at); return r; };
  const a = [add('red', 'suriyan', 0), add('green', 'suriyan', 5)], b = add('blue', 'triton', 2), f = add('red'), hp = g.stat('suriyan').hp;
  assert.equal(g.runeSwap('suriyan', 'nyx'), 2); assert.deepEqual(a.map(r => [r.by, r.at]), [['nyx', 0], ['nyx', 5]]); assert.ok(g.stat('suriyan').hp < hp);
  assert.equal(g.runeSwap('nyx', 'triton'), 3); assert.deepEqual([...a, b].map(r => [r.by, r.at]), [['triton', 0], ['triton', 5], ['nyx', 2]]); assert.ok(!f.by);
  assert.equal(g.runeSwap('nyx', 'nyx'), 0); assert.equal(g.runeSwap('nyx', 'circe'), 0); assert.equal(b.by, 'nyx');
});
