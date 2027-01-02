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
test('สุ่มออปชันใหม่: หักของ ออกได้ทุกแบบของสี (ซ้ำช่องอื่นได้) ค่าอยู่ในช่วง และไม่เปลี่ยนจนกว่าจะกดใช้', () => {
  const g = new Game({ heroes: { suriyan: { lv: 1, star: 1, dup: 0 } } }, rnd(7)), seen = {};
  for (const c of Object.keys(DATA.runes.colors)) for (let t = 0; t < 1400; t++) {
    const r = g.newRune(6, 'rage'); r.c = c; r.sub = DATA.runes.colors[c].subs.slice(0, 3).map(k => [k, g.subRoll(k, 6), 1]); g.s.runes.list = [r];
    const n = 1 + t % 6; r.sub[1][2] = n; const cost = g.rerollCost(r), was = JSON.stringify(r.sub); g.s.runes.stone = cost.stone; g.s.gold = cost.gold;
    const e = g.reroll(r.id, 1), [k, v] = e.sub, max = g.subMax(k, 6, n); assert.equal(JSON.stringify(r.sub), was); assert.deepEqual([g.s.gold, g.s.runes.stone, e.sub[2]], [0, 0, n]); assert.equal(g.reroll(r.id, 1), null);
    assert.ok(g.rerollPool(r, 1).includes(k) && v >= max * .7 - 1e-9 && v <= max + 1e-9); seen[c + k] = (seen[c + k] || 0) + 1;
    assert.ok(g.rerollTake()); assert.equal(r.sub[1][0], k); assert.equal(g.rerollTake(), false);
  }
  assert.equal(Object.keys(seen).length, 21); for (const k in seen) assert.ok(seen[k] > 140 && seen[k] < 260, k + seen[k]); // 7 แบบ อย่างละราว 200
});
test('ล็อกชนิด: ได้ชนิดเดิมเสมอ เปลี่ยนแค่ค่า ใช้ทองกับหิน 2 เท่า ของไม่พอสุ่มไม่ได้', () => {
  const g = new Game({ heroes: { suriyan: { lv: 1, star: 1, dup: 0 } } }, rnd(11)), r = g.newRune(6, 'rage'), a = g.rerollCost(r), b = g.rerollCost(r, true); g.s.runes.list = [r];
  assert.deepEqual([b.gold, b.stone], [a.gold * 2, a.stone * 2]); g.s.gold = b.gold - 1; g.s.runes.stone = b.stone; assert.equal(g.reroll(r.id, 0, true), null); assert.ok(g.canReroll(r) && !g.canReroll(r, true));
  for (let t = 0; t < 100; t++) { const k = r.sub[1][0]; g.s.gold = b.gold; g.s.runes.stone = b.stone; const e = g.reroll(r.id, 1, true); assert.equal(e.sub[0], k); assert.deepEqual([g.s.gold, g.s.runes.stone], [0, 0]); assert.ok(g.rerollTake()); }
});
test('รูนดรอปมีออปชันซ้ำกันได้ และออปชันใหม่ออกครบ', () => {
  const g = new Game({ heroes: { suriyan: { lv: 1, star: 1, dup: 0 } } }, rnd(5)), seen = new Set(); let two = 0, N = 2000;
  for (let i = 0; i < N; i++) { const r = g.newRune(6, 'rage'); assert.equal(r.sub.length, 3); r.sub.forEach(q => { seen.add(q[0]); assert.ok(DATA.runes.colors[r.c].subs.includes(q[0])); }); if (new Set(r.sub.map(q => q[0])).size < 3) two++; }
  assert.equal(seen.size, Object.keys(DATA.runes.stats).length); assert.ok(two / N > .33 && two / N < .45, two / N); // 1 - 6/7 x 5/7 = 39%
});
test('รูนเก่าแรงขึ้นตามสัดส่วนครั้งเดียว โหลดซ้ำไม่บวกทบ และไม่เกินค่าสูงสุด', () => {
  const old = { id: 1, set: 'rage', c: 'red', star: 6, lv: 3, sub: [['cdmg', .04, 1], ['multi', .036, 2], ['crit', .02, 1]], by: 'suriyan', at: 0 }, H = { suriyan: { lv: 1, star: 1, dup: 0 } };
  const s = cleanSave({ v: 1, best: 1, eco: 2, heroes: H, runes: { list: [old] } }), q = s.runes.list[0].sub, near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, a + ' ' + b);
  near(q[0][1], .06); near(q[1][1], .054); near(q[2][1], .025); const was = JSON.stringify(s.runes.list);
  assert.equal(JSON.stringify(cleanSave(JSON.parse(JSON.stringify(s))).runes.list), was); assert.equal(JSON.stringify(new Game(JSON.parse(JSON.stringify(s))).s.runes.list), was);
});
test('ออปชันใหม่มีผลจริง: ลดคูลดาวน์ (ไม่เกินเพดาน) แรงรักษา โล่ และความเร็วโจมตี', () => {
  const wear = (sub, id = 'chloris') => { const g = make({ heroes: { [id]: { lv: 50, star: 10, dup: 0 } }, team: [id] }); const r = g.newRune(6, 'life'); Object.assign(r, { c: 'blue', sub }); g.s.runes.list.push(r); const a = g.sheet(id); g.equip(r.id, id, 2); return [g, a, g.sheet(id)]; };
  let [g, a, b] = wear([['cdr', .1, 1], ['aspd', .1, 1], ['care', .5, 1]]); assert.ok(Math.abs(b.cd.v - a.cd.v * .9) < 1e-9 && Math.abs(b.cd.v - b.cd.r - a.cd.v) < 1e-9); assert.ok(Math.abs(b.every.v - a.every.v / 1.1) < 1e-9); assert.equal(b.care.v, .5);
  const w = { hp: 0, max: 1e3, x: 0, y: 0 }; g.mend(w, 100, 'chloris'); assert.equal(w.hp, 150); g.mend(w, 100, 'chloris', true); assert.equal(w.hp, 250); g.shield(w, .1, 5, 'chloris'); assert.equal(w.shield, 150);
  [g, a, b] = wear([['cdr', .3, 1], ['cdr', .3, 1], ['cdr', .3, 1]]); assert.ok(Math.abs(b.cd.v - a.cd.v * (1 - DATA.runes.stats.cdr.max)) < 1e-9);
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
test('ดันรูนตอนคลังใกล้เต็ม: มีที่ว่างก่อนลง = เข้าครบทั้งรอบ เต็มอยู่แล้ว = แยกเป็นหิน เซฟแล้วไม่หาย', () => {
  const g = make({ best: 100 }), B = DATA.runes.bag, id = Object.keys(DATA.dungeons).find(k => g.dgType(k) === 'rune');
  while (g.s.runes.list.length < B - 1) g.s.runes.list.push(g.newRune(1, 'life')); assert.equal(g.bagFull(), false);
  const o = g.loot(id, 1, true); assert.equal(o.runes.length, DATA.dungeon.runeN * 2); assert.ok(o.runes.every(r => !r.melted && g.rune(r.id))); assert.equal(g.s.runes.list.length, B - 1 + o.runes.length);
  assert.equal(cleanSave(JSON.parse(JSON.stringify(g.s))).runes.list.length, g.s.runes.list.length);
  const n = g.s.runes.list.length, st = g.s.runes.stone, p = g.loot(id, 1, false); assert.ok(g.bagFull() && p.runes.every(r => r.melted)); assert.equal(g.s.runes.list.length, n); assert.equal(g.s.runes.stone, st + p.stone);
});
test('คลังรูนนับเฉพาะเม็ดที่ไม่ได้ใส่ ใส่ครบทุกตัวแล้วถอดหมด เซฟไม่ตัดรูนทิ้ง', () => {
  const heroes = {}; for (const id of Object.keys(DATA.heroes)) heroes[id] = { lv: 1, star: 1, dup: 0 }; const g = make({ heroes }), B = DATA.runes.bag, N = Object.keys(heroes).length * 6;
  for (const id in heroes) for (let at = 0; at < 6; at++) { const r = g.newRune(6, 'life'); r.by = id; r.at = at; g.s.runes.list.push(r); }
  assert.equal(g.bagN(), 0); while (g.bagN() < B) { assert.equal(g.bagFull(), false); g.s.runes.list.push(g.newRune(1, 'life')); } assert.equal(g.bagFull(), true); assert.equal(g.s.runes.list.length, B + N);
  const keep = () => cleanSave(JSON.parse(JSON.stringify(g.s))).runes.list.length; assert.equal(keep(), B + N);
  for (const id in heroes) g.unequipAll(id); assert.equal(g.bagN(), B + N); assert.equal(keep(), B + N); assert.ok(JSON.stringify(g.s).length < 250000);
});
test('ความเร็วโจมตีจากรูน: ตีจริงในสนามเท่ากับเลข "ตีทุก" ในหน้าฮีโร่ ไม่ตันที่ความยาวท่า', () => {
  for (const id of ['orion', 'suriyan', 'triton']) for (const n of [0, 2, 4]) for (const dt of [1 / 60, 1 / 30]) {
    const g = new Game({ heroes: { [id]: { lv: 300, star: 15, dup: 0 } }, team: [id], best: 5, stage: 5, guide: 7, eco: 2 }, () => .5), at = { red: 0, green: 4 }; g.s.auto = false;
    if (n) g.takeMail([{ id: 1, ops: { add: { 'rune.agility.aspd_red': 2, ...(n > 2 ? { 'rune.assault.aspd_green': 2 } : {}) } } }]); g.s.runes.list.forEach(r => g.equip(r.id, id, at[r.c]++));
    const u = g.units[0], foe = { x: u.x + 40, hp: 1e30, max: 1e30 }; let hits = 0; g.swing = () => { hits++; }; g.inReach = () => true; for (let t = 0; t < 120; t += dt) g.unitAct(u, foe, dt);
    const real = 120 / hits, want = g.sheet(id).every.v; assert.ok(Math.abs(real / want - 1) < .03, `${id} รูน ${n} เม็ด ควรตีทุก ${want.toFixed(2)} ตีจริง ${real.toFixed(2)}`);
  }
});
test('แปลงรูน: 1-4 ดาวใช้ 3 เม็ด ส่วน 5 และ 6 ดาวแปลงต่อไม่ได้', () => {
  const g = make(), set = Object.keys(DATA.runes.sets)[0], fill = (star, n) => { g.s.runes.list = Array.from({ length: n }, () => g.newRune(star, set)); }; assert.deepEqual(DATA.runes.fuse, { 1: 3, 2: 3, 3: 3, 4: 3 });
  for (const star of [1, 2, 3, 4]) { fill(star, 2); assert.equal(g.fuse(star), null); fill(star, 4); assert.equal(g.fuse(star).star, star + 1); assert.deepEqual([g.s.runes.list.length, g.spare(star).length], [2, 1]); }
  for (const star of [5, 6]) { fill(star, 30); assert.equal(g.fuse(star), null); assert.equal(g.s.runes.list.length, 30); }
});
test('รูน 6 ดาวหายาก และหินที่ใช้ตีบวกไม่ถูกลงเมื่อบวกสูงขึ้น', () => {
  const R = DATA.runes, F = DATA.dungeon.floors; assert.equal(F[3].stars[6], 10); for (const f of F) assert.equal(Object.values(f.stars).reduce((a, b) => a + b, 0), 100);
  assert.equal(R.stoneUp.length, R.rate.length); R.stoneUp.forEach((v, i) => assert.ok(!i || v >= R.stoneUp[i - 1])); assert.equal(make().runeCost({ star: 6, lv: 14 }).stone, 90); assert.deepEqual([false, true].map(l => make().rerollCost({ star: 6 }, l).stone), [150, 300]);
});
test('รูนที่ล็อกไว้แยกไม่ได้ แปลงไม่ได้ และยังล็อกอยู่หลังโหลดเซฟ', () => {
  const g = make(), n = DATA.runes.fuse[3], set = Object.keys(DATA.runes.sets)[0]; for (let i = 0; i < n; i++) g.s.runes.list.push(g.newRune(3, set));
  const r = g.s.runes.list[0]; r.lock = true; assert.equal(g.spare(3).length, n - 1); assert.equal(g.fuse(3), null);
  g.salvage(g.s.runes.list.map(x => x.id)); assert.deepEqual(g.s.runes.list.map(x => x.id), [r.id]);
  const s = cleanSave(JSON.parse(JSON.stringify(g.s))); assert.equal(s.runes.list[0].lock, true);
});
test('รูนแนะนำ: ครบทุกฮีโร่ ใช้ได้จริง ไม่ขึ้นกับรูนที่ใส่ และตรงสาย', () => {
  const R = DATA.runes, ids = [...Object.keys(DATA.heroes), ...Object.keys(DATA.ur)], heroes = Object.fromEntries(ids.map(id => [id, { lv: 50, star: 4, dup: 0 }])), g = new Game({ heroes }, rnd(9)), all = {};
  for (const id of ids) {
    const a = all[id] = g.runeAdvice(id); assert.equal(a.sets.reduce((n, [s, k]) => n + R.sets[s].n * k, 0), R.slots.length, id);
    for (const c in R.colors) { assert.equal(a.subs[c].length, R.top); assert.equal(new Set(a.subs[c]).size, R.top); assert.ok(a.subs[c].every(k => R.colors[c].subs.includes(k))); }
    assert.ok(a.or.every(s => R.sets[s].n === 4 && !a.sets.some(q => q[0] === s)));
    const stats = a.sets.map(([s]) => R.sets[s].stat), cls = DATA.heroes[id].cls; if (cls === 'attack' || cls === 'hybrid') assert.ok(['crit', 'atk'].some(k => stats.includes(k)), id); else assert.ok(stats.includes('def') || stats.includes('hp'), id);
  }
  const keep = new Game({ heroes }, rnd(4)); for (let i = 0; i < 40; i++) keep.s.runes.list.push(keep.newRune(6, Object.keys(R.sets)[i % 8]));
  const n = keep.s.runes.list.length, sum = () => keep.runeFit('atlas')(keep.runeStat('atlas')); keep.autoEquip('atlas'); const was = sum(); keep.autoEquip('atlas', true); assert.ok(sum() >= was); assert.equal(keep.s.runes.list.length, n); assert.equal(keep.worn('atlas').filter(Boolean).length, R.slots.length);
  assert.deepEqual(keep.runeAdvice('atlas'), all.atlas);
});
test('ชุด 4 เม็ดทุกชุดสูสีกัน: ไม่มีชุดไหนทิ้งห่างหรือไม่มีใครใช้ได้ (ว่องไวเคยอ่อนเกิน)', () => {
  const R = DATA.runes, ids = Object.keys(DATA.heroes).filter(id => ['attack', 'hybrid'].includes(DATA.heroes[id].cls)), g = new Game({ heroes: Object.fromEntries(ids.map(id => [id, { lv: 50, star: 10, dup: 0 }])) }, rnd(2)), sum = {};
  for (const id of ids) { const fit = g.runeFit(id), base = g.runeSum([]); for (const k in R.stats) base[k] += R.stats[k].per * 5; base.atk += .6;
    const v = Object.keys(R.sets).filter(s => R.sets[s].n === 4).map(s => [s, fit({ ...base, [R.sets[s].stat]: base[R.sets[s].stat] + R.sets[s].v })]), top = Math.max(...v.map(q => q[1])); for (const [s, n] of v) sum[s] = Math.max(sum[s] || 0, n / top); }
  for (const s in sum) assert.ok(sum[s] > .93, s + ' ' + sum[s]);
});
test('ฟื้นชีวิตเมื่อโจมตี: อัลติที่ทำดาเมจฟื้น 1 ครั้ง ไม่นับทุกฮิต อัลติช่วยทีมไม่ฟื้น', () => {
  const heal = (id, regen) => { const g = new Game({ stage: 3, best: 3, auto: false, heroes: { [id]: { lv: 10, star: 1, dup: 0 } }, team: [id] }, rnd(7)); for (let i = 0; g.phase !== 'fight'; i++) { assert.ok(i < 2000); g.tick(.02); }
    for (const m of g.mons) { m.hp = m.max = 1e9; m.cd = 1e9; } const u = g.units[0], base = g.runeStat(id); g.runeStat = () => ({ ...base, regen }); u.sk = 0; u.cd = 1e9; u.hp = u.max * .3; const was = u.hp; assert.ok(g.cast(id)); for (let i = 0; i < 150; i++) { u.cd = 1e9; g.tick(.02); } return (u.hp - was) / u.max; };
  for (const id of ['suriyan', 'lycaon', 'triton', 'chandra']) { assert.equal(heal(id, 0), 0, id); assert.ok(Math.abs(heal(id, .02) - .02) < 1e-9, id); }
  assert.equal(heal('pan', .02), 0);
});

test('แถว 4: ออกเฉพาะรูน 6 ดาวจากดันฝันร้าย ราว 1% พร้อมคู่ออปชัน ล็อกให้ และไม่โดนแยกตอนคลังเต็ม', () => {
  const X = DATA.runes.row4, seed = n => () => (n = n * 16807 % 2147483647) / 2147483647, g = new Game(null, seed(7)); assert.equal(X.odds, .01);
  let six = 0, got = []; for (let i = 0; i < 12000; i++) { g.s.runes.keys = 9; const o = g.loot('golem', 4, false); for (const r of o.runes) { if (r.star === 6) six++; if (r.x) got.push(r); } g.s.runes.list = []; }
  assert.ok(got.length / six > .006 && got.length / six < .014, `${got.length}/${six}`);
  for (const r of got) { const k = X.kinds[r.x[0]]; assert.equal(r.star, 6); assert.ok(r.lock && r.sub.length === 3 && k.colors.includes(r.c) && k.pair.every(p => r.sub.some(q => q[0] === p)) && r.x[1] >= 1 && r.x[1] <= 4); }
  for (const f of [1, 2, 3]) for (let i = 0; i < 300; i++) { g.s.runes.keys = 9; assert.ok(g.loot('golem', f, false).runes.every(r => !r.x)); g.s.runes.list = []; }
  for (let i = 0; i < 500; i++) assert.ok(!g.newRune(6, 'rage').x); // ร้านอารีน่าและของแจกไม่มีแถว 4
  const was = X.odds; X.odds = 1; try { g.s.runes.list = Array.from({ length: DATA.runes.bag }, () => g.newRune(1, 'rage')); let kept = 0; for (let i = 0; i < 30; i++) { g.s.runes.keys = 9; for (const r of g.loot('golem', 4, false).runes) if (r.x) { assert.ok(!r.melted && g.rune(r.id)); kept++; } } assert.ok(kept); } finally { X.odds = was; }
});
test('แถว 4: คู่ออปชันอยู่ในสีที่ออกได้จริง และโอกาสรวม 100%', () => {
  const R = DATA.runes, X = R.row4; assert.equal(X.lv.reduce((a, b) => a + b), 100);
  for (const k of Object.values(X.kinds)) { assert.equal(k.v.length, X.lv.length); for (const c of k.colors) for (const p of k.pair) assert.ok(R.colors[c].subs.includes(p), k.name + c + p); }
  for (const c in R.colors) assert.ok(Object.values(X.kinds).some(k => k.colors.includes(c)));
});
const x4Game = (id, k, lv = 4) => { const g = new Game({ ...new Game().s, heroes: { [id]: { lv: 50, star: 10, dup: 0 } }, team: [id], teams: [[id], [], []] }, () => .5), X = DATA.runes.row4.kinds[k], c = X.colors[0], r = Object.assign(g.newRune(6, 'rage'), { c, sub: [] }); g.s.runes.list.push(r); g.equip(r.id, id, DATA.runes.slots.indexOf(c)); return { g, on() { r.x = [k, lv]; g.runeChanged(); }, v: X.v[lv - 1], r }; };
const near = (a, b) => assert.ok(Math.abs(a / b - 1) < 1e-6, a + ' ' + b);
test('แถว 4: ทุกชนิดมีผลจริงตามค่า และตีใกล้/ตีไกลไม่ข้ามกัน', () => {
  const hit = g => { let v = 0; const id = g.s.team[0]; g.hit = (m, d) => { v = d; }; g.strike(id, { hp: 1, el: 'moon' }, 100); delete g.hit; return v; };
  for (const [k, id, off] of [['blade', 'suriyan', 'circe'], ['arch', 'circe', 'suriyan']]) { const a = x4Game(id, k), was = hit(a.g); a.on(); near(hit(a.g), was * (1 + a.v)); const b = x4Game(off, k), w2 = hit(b.g); b.on(); near(hit(b.g), w2); }
  { const a = x4Game('suriyan', 'sharp'), was = a.g.runeStat('suriyan').cdmg; a.on(); near(a.g.runeStat('suriyan').cdmg - was, a.v); }
  { const a = x4Game('suriyan', 'tough'), u = a.g.units[0], take = () => { u.hp = u.max; u.shield = 0; a.g.wound(u, { x: 0, y: 0, hp: 1, el: 'moon' }, 1, true); return u.max - u.hp; }, was = take(); a.on(); assert.ok(Math.abs(take() / was - (1 - a.v)) < 1e-3); }
  { const a = x4Game('chloris', 'mercy'); near(a.g.careOf('chloris'), 1); a.on(); near(a.g.careOf('chloris'), 1 + a.v); }
  { const a = x4Game('suriyan', 'swift'), u = a.g.units[0]; u.sk = 5; a.g.startStage(1, true); assert.equal(u.sk, 5); a.on(); a.g.startStage(1, true); near(u.sk, 5 - a.g.stat('suriyan').cd * a.v); }
  { const out = on => { const a = x4Game('suriyan', 'magic'); if (on) a.on(); const g = a.g, l = []; g.phase = 'fight'; g.units[0].sk = 0; g.mons = [{ hp: 1e9, max: 1e9, el: 'moon', x: 300, y: 0 }]; g.hit = (m, d) => l.push(d); assert.ok(g.cast('suriyan')); g.jobs.forEach(j => j.fn()); return l.reduce((x, y) => x + y, 0); }; near(out(true) / out(false), 1 + DATA.runes.row4.kinds.magic.v[3]); }
});
test('แถว 4: อยู่ต่อหลังโหลดเซฟ รีออปชันอื่นแล้วไม่หาย ค่าปลอมถูกตัด', () => {
  const a = x4Game('suriyan', 'blade', 3); a.on(); a.r.sub = [['atk', .04, 1], ['aspd', .02, 1], ['boss', .05, 1]]; const g = a.g; g.s.runes.stone = 1e6; g.s.gold = 1e12;
  g.reroll(a.r.id, 0); g.rerollTake(); assert.deepEqual(a.r.x, ['blade', 3]);
  const load = o => cleanSave({ ...g.s, runes: { ...g.s.runes, list: [{ ...a.r, ...o }] } }).runes.list[0].x;
  assert.deepEqual(load({}), ['blade', 3]); assert.equal(load({ star: 5 }), undefined); assert.equal(load({ x: ['tough', 4] }), undefined); assert.equal(load({ x: ['toString', 1] }), undefined); assert.ok(load({ x: ['blade', 99] })[1] <= 4); assert.equal(load({ x: 'blade' }), undefined);
});
test('แถว 4: มีผลในอารีน่า ทรหดลดดาเมจที่ฝั่งรับ', () => {
  const { Arena, bot } = require('../game/arena.js'), a = bot(1300, 5), b = bot(1300, 9), X = DATA.runes.row4.kinds; const up = s => ({ ...s, runes: s.runes.map(r => ({ ...r, star: 6, x: X.tough.colors.includes(r.c) ? ['tough', 4] : ['blade', 4] })) }), base = s => ({ ...s, runes: s.runes.map(r => ({ ...r, star: 6 })) });
  const wins = (p, q) => { let n = 0; for (let i = 1; i <= 30; i++) n += new Arena(p, q, i * 97).run() + !new Arena(q, p, i * 97).run(); return n; }; assert.ok(wins(up(a), base(b)) >= wins(base(a), base(b)));
});
test('ดันรูนยากกว่าดันอื่นทุกระดับ และตอนสู้ใช้เลขเดียวกับที่หน้าจอบอก', () => {
  const g = new Game({ stage: 900, best: 900, heroes: { suriyan: { lv: 5, star: 1, dup: 0 } }, team: ['suriyan'] }); let was = 0;
  DATA.dungeon.floors.forEach((F, i) => { const f = i + 1; assert.ok(F.rune > F.lv && F.rune > was); was = F.rune; for (const id of Object.keys(DATA.dungeons)) { g.s.runes.floor[id] = f; const v = g.dgType(id) === 'rune' ? F.rune : F.lv; assert.equal(g.floorLv(id, f), v); assert.ok(g.enterDungeon(id, f)); assert.equal(g.level(), v); g.leaveDungeon(); } });
});
