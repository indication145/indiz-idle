// ระบบอัพดาว: node --test tests/star.test.js
const { test } = require('node:test'), assert = require('node:assert'), { Game, DATA, cleanSave, starInfo } = require('../game/core.js');
require('../game/core.js').DATA.plus.sweep = false; // ใช้ sweep() แทนการลงสู้เอง (ในเกมจริงเฉพาะพรีเมียม+)
const make = (star, o = {}) => new Game({ eco: 2, stage: 60, best: 60, heroes: { suriyan: { lv: 20, star, dup: 0 } }, team: ['suriyan'], ...o }, () => .5);
const ALL = { fire: 1e4, water: 1e4, leaf: 1e4, moon: 1e4, soul: 1e4 }, U = DATA.starUp;
test('ได้ตัวใหม่เริ่มที่เหลือง 4 ทุกระดับ สูงสุดสีละ 6 ดาว', () => {
  assert.deepEqual([1, 3, 4, 9, 10, 15].map(n => { const i = starInfo(n); return i.id + i.n; }), ['gold4', 'gold6', 'purple1', 'purple6', 'red1', 'red6']); assert.equal(DATA.maxStar, 15);
  for (const id of Object.keys(DATA.heroes)) { const g = make(1); delete g.s.heroes[id]; g.pullPool = () => [id]; const r = g.grantHero(); assert.ok(r.isNew); assert.equal(starInfo(g.s.heroes[id].star).n, 4); }
});
test('ตัวซ้ำเก็บไว้ ดาวไม่ขึ้นเอง ดาวเหลืองใช้ตัวซ้ำของตัวเอง 1 ตัว', () => {
  const g = make(1, { heroes: { suriyan: { lv: 20, star: 1, dup: 0 }, hestia: { lv: 1, star: 1, dup: 5 } } }); g.pullPool = () => ['suriyan']; g.s.gems = 1e6; const hp = g.units[0].max; assert.equal(g.starReady('suriyan'), false); g.pull(1, 'x');
  assert.deepEqual([g.s.heroes.suriyan.star, g.s.heroes.suriyan.dup], [1, 1]); assert.equal(g.starUp('suriyan', ['hestia']), null); const o = g.starUp('suriyan');
  assert.deepEqual([o.from, o.star, o.tierUp, g.s.heroes.suriyan.dup, g.s.heroes.hestia.dup], [1, 2, false, 0, 5]); assert.ok(Math.abs(g.units[0].max / hp - 1.3) < 1e-9); assert.equal(g.starUp('suriyan'), null);
});
test('ม่วงและแดงใช้หินกับตัวละครพร้อมกัน ขาดอย่างใดอย่างหนึ่งอัพไม่ได้', () => {
  for (const [star, k, slot, n, tier] of [[3, 'fire', U.purple.slot[0], U.purple.n[0], true], [8, 'fire', U.purple.slot[5], U.purple.n[5], false], [9, 'soul', U.red.slot[0], U.red.n[0], true], [14, 'soul', U.red.slot[5], U.red.n[5], false]]) {
    const g = make(star, { mats: { ...ALL }, gold: 7 }), h = g.s.heroes.suriyan; h.dup = slot - 1; assert.equal(g.starReady('suriyan'), false); assert.equal(g.starUp('suriyan'), null);
    h.dup = slot; g.s.mats[k] = n - 1; assert.equal(g.starReady('suriyan'), false); assert.equal(g.starUp('suriyan'), null); g.s.mats[k] = n; assert.ok(g.starReady('suriyan'));
    const o = g.starUp('suriyan'); assert.deepEqual([o.star, o.tierUp, h.dup, g.s.mats[k], g.s.gold], [star + 1, tier, 0, 0, 7]);
  }
});
test('ตัวช่วย: N R SR ธาตุเดียวกันเท่านั้น ใช้แค่ตัวซ้ำ ใส่มั่วไม่ได้', () => {
  const H = { suriyan: 5, hestia: 1, hephaestus: 1, triton: 9, thetis: 9, pan: 9, tharawadi: 9 }, make2 = () => { const g = make(1, { heroes: Object.fromEntries(Object.entries(H).map(([k, d]) => [k, { lv: 1, star: 5, dup: k === 'suriyan' ? 0 : d }])), mats: { ...ALL } }); return g; };
  let g = make2(); assert.deepEqual(g.feedList('suriyan').map(x => x.id), ['suriyan', 'hestia', 'hephaestus']); assert.equal(g.starCost('suriyan').slot, 2);
  for (const bad of [['triton', 'hestia'], ['hestia'], ['hestia', 'hestia'], ['hestia', 'hephaestus', 'hestia'], ['suriyan', 'hestia'], ['tharawadi', 'hestia'], ['x', 'hestia']]) assert.equal(g.starUp('suriyan', bad), null, bad + '');
  assert.equal(g.s.mats.fire, 1e4); assert.ok(g.starUp('suriyan', ['hephaestus', 'hestia'])); assert.deepEqual([g.s.heroes.hestia.dup, g.s.heroes.hephaestus.dup, g.s.heroes.hestia.star, g.s.heroes.suriyan.star], [0, 0, 5, 6]);
  assert.ok(!make2().feedList('triton').some(x => x.id === 'tharawadi')); // SSR ตัวอื่นไม่เป็นตัวช่วย
  g = make2(); g.s.heroes.suriyan.dup = 1; assert.deepEqual(g.feedPlan('suriyan'), ['hestia', 'hephaestus']); // เก็บตัวซ้ำของตัวเองไว้ให้ดาวที่บังคับ
  g.s.heroes.hephaestus.dup = 0; assert.deepEqual(g.feedPlan('suriyan'), ['hestia', 'suriyan']); g.s.heroes.suriyan.dup = 9; assert.deepEqual(g.feedPlan('suriyan'), ['hestia', 'suriyan']); // มีเกินก็ยังใช้ตัวธาตุก่อน
  assert.deepEqual(g.feedPlan('suriyan', true), ['hestia']); // แบบ safe ไม่หยิบ SSR ที่ไม่ได้บังคับ
});
test('เลือกให้ (safe): ไม่ใส่ตัวซ้ำ SSR เกินจำนวนที่ดาวบังคับ ทุกดาว', () => {
  for (let star = 3; star < 15; star++) for (const n of [0, 300]) {
    const g = new Game({ stage: 60, best: 60, heroes: { lycaon: { lv: 270, star, dup: 9 }, hypnos: { lv: 1, star: 1, dup: n && 8 }, nyx: { lv: 1, star: 1, dup: n && 12 } }, team: ['lycaon'], mats: { ...ALL }, cards: { moon: n } }, () => .5);
    const c = g.starCost('lycaon'), p = g.feedPlan('lycaon', true); assert.equal(p.filter(k => k === 'lycaon').length, c.own); assert.equal(p.length, n ? c.slot : c.own); if (n) assert.ok(p.every(k => k === 'lycaon' || k === 'card_moon'));
  }
});
test('อัญเชิญได้ตัวซ้ำ: ได้เป็นตัวซ้ำเสมอทุกตัว ไม่มีเพดาน ไม่แจกเพชร', () => {
  const g = make(14), n = U.red.slot[5]; g.pullPool = () => ['suriyan']; for (let i = 1; i <= n; i++) assert.equal(g.grantHero().dup, i);
  for (const id of [...Object.keys(DATA.heroes), ...Object.keys(DATA.soon)]) for (const star of [1, 15]) {
    const x = make(1); x.s.heroes[id] = { lv: 1, star, dup: 990 }; x.pullPool = () => [id]; const gems = x.s.gems;
    for (let i = 991; i <= 1010; i++) { const r = x.grantHero(); assert.equal(r.dup, i); assert.ok(!r.gems); } assert.equal(x.s.gems, gems); assert.equal(cleanSave(JSON.parse(JSON.stringify(x.s))).heroes[id].dup, 1010);
  }
  g.s.mats = { ...ALL }; g.starUp('suriyan'); assert.equal(g.s.heroes.suriyan.star, 15); assert.equal(g.starCost('suriyan'), null); assert.deepEqual([g.starReady('suriyan'), g.feedPlan('suriyan'), g.starUp('suriyan')], [false, [], null]);
  g.s.heroes.hestia = { lv: 1, star: 15, dup: 0 }; g.pullPool = () => ['hestia']; assert.equal(g.grantHero().dup, 1);
});
test('รอบดันเจี้ยนรูน วัตถุดิบ และทอง กลับมาเต็มพร้อมกันทุกวัน 23:00 เวลาไทย', () => {
  const g = make(1), at = (d, h, m = 0) => Date.parse(`2026-12-${d}T${h}:${String(m).padStart(2, '0')}:00+07:00`), all = t => [g.keys('rune', t), g.keys('mat', t), g.keys('gold', t)], full = [10, 10, DATA.dungeon.goldDaily];
  const use = t => { all(t); g.s.runes.keys = 0; g.s.matKeys.keys = 0; g.s.goldRun.n = DATA.dungeon.goldDaily; };
  assert.deepEqual(all(at(10, 12)), full); assert.equal(g.keyWait('mat', at(10, 12)), 0); use(at(10, 12)); assert.deepEqual(all(at(10, 22, 59)), [0, 0, 0]); for (const k of ['rune', 'mat', 'gold']) assert.equal(g.keyWait(k, at(10, 22, 59)), 60);
  assert.deepEqual(all(at(10, 23)), full); use(at(10, 23)); assert.deepEqual(all(at(11, 12)), [0, 0, 0]); assert.equal(g.keyWait('rune', at(11, 12)), 11 * 3600); assert.deepEqual(all(at(15, 12)), full); // หายไปหลายวันก็ได้แค่เต็ม
  g.s.matKeys = { keys: 18, keyT: at(15, 12) }; g.s.runes.keys = 20; assert.deepEqual(all(at(16, 12)).slice(0, 2), [20, 18]); assert.equal(cleanSave({ v: 1, heroes: { suriyan: {} }, matKeys: { keys: 18, keyT: 5 } }).matKeys.keys, 18); // กุญแจที่เกินเต็มไม่หาย
});
test('ดันเจี้ยนวัตถุดิบแยกจากรูน: ของและกุญแจไม่ปนกัน', () => {
  assert.deepEqual(Object.values(DATA.dungeons).filter(d => d.mat).map(d => d.mat).sort(), Object.keys(DATA.mats).sort()); // วัตถุดิบทุกอย่างมีที่ฟาร์ม
  for (const [id, d] of Object.entries(DATA.dungeons)) assert.ok(DATA.monEl[d.boss] && d.bossName && d.mons.length && [d.mat, d.sets, d.gold].filter(Boolean).length === 1, id);
  const g = make(1), floor = Object.fromEntries(Object.keys(DATA.dungeons).map(k => [k, 4])); g.s.runes.floor = floor;
  let o = g.sweep('golem', 3); assert.equal(o.runes.length, DATA.dungeon.runeN); assert.equal(o.stone, 182); assert.deepEqual(g.s.mats, {}); assert.deepEqual([g.keys('rune'), g.keys('mat')], [9, 10]);
  o = g.sweep('m_fire', 3); assert.equal(o.heroes.length, 2); assert.ok(o.heroes.every(q => DATA.heroes[q.id].kind === 'fire' && DATA.heroes[q.id].rare !== 'SSR')); assert.deepEqual(g.s.mats, {}); assert.equal(g.s.runes.list.length, DATA.dungeon.runeN); assert.deepEqual([g.keys('rune'), g.keys('mat')], [9, 9]);
  assert.equal(g.sweep('m_soul', 3).n, 12); g.s.matKeys = { keys: 0, keyT: Date.now() }; assert.equal(g.sweep('m_soul', 3), null); assert.ok(g.sweep('night', 4)); assert.ok(g.keyWait('mat') > 0);
});
test('ดันเจี้ยน 4 ระดับ: เซฟเดิม 10 ชั้นแปลงครั้งเดียว ปลดล็อกทีละระดับ', () => {
  assert.deepEqual(DATA.dungeon.floors.map(f => f.name), ['ง่าย', 'ปกติ', 'ยาก', 'ฝันร้าย']);
  const { tiers, ...old } = make(1).s.runes; assert.equal(tiers, 4); old.floor = { golem: 3, reef: 6, night: 10, m_fire: 1, g_gold: 7 }; const want = { golem: 1, reef: 2, night: 4, m_fire: 1, g_gold: 3 }, save = { v: 1, best: 60, stage: 60, heroes: { suriyan: {} }, runes: old };
  const a = cleanSave(save); assert.deepEqual(a.runes.floor, want); assert.deepEqual(cleanSave(JSON.parse(JSON.stringify(a))).runes.floor, want); assert.deepEqual(new Game(a).s.runes.floor, want);
  const g = new Game({ ...save, heroes: { suriyan: { lv: 1, star: 1, dup: 0 } } }); assert.deepEqual(g.s.runes.floor, want); assert.deepEqual([g.floorTop('golem'), g.floorTop('night'), g.floorTop('m_leaf')], [2, 4, 1]); assert.equal(g.canEnter('golem', 3), false); assert.equal(g.canEnter('night', 5), false);
});
test('สู้ดันเจี้ยนวัตถุดิบจนชนะ: บอสถูกตัว ผ่านครั้งแรกได้ 2 เท่า', () => {
  for (const id of Object.keys(DATA.dungeons).filter(k => DATA.dungeons[k].mat)) {
    const g = make(15); g.s.heroes.suriyan.lv = 400; assert.ok(g.enterDungeon(id, 1)); let loot, boss; for (let i = 0; i < 6000 && !loot; i++) { g.tick(.05); if (g.boss) boss = g.boss.kind; loot = g.ev.find(e => e.type === 'loot'); g.ev.length = 0; }
    assert.equal(boss, DATA.dungeons[id].boss); const soul = id === 'm_soul'; assert.deepEqual([loot.first, soul ? loot.n : loot.heroes.length, g.mat(DATA.dungeons[id].mat), g.dg, g.floorTop(id), g.keys('mat')], [true, 2 * g.matDrop(id, 1), soul ? 2 * g.matDrop(id, 1) : 0, null, 2, 9]);
  }
});
test('ดันธาตุตกตัวละคร N R SR ของธาตุนั้น: โอกาสตรงกับที่แสดง ได้ 2 เท่า 25% ไม่มี SSR ไม่แตะการันตี', () => {
  let x = 7; const g = make(1); g.rnd = () => (x = x * 16807 % 2147483647) / 2147483647; g.s.runes.floor = Object.fromEntries(Object.keys(DATA.dungeons).map(k => [k, 4])); const pity = [g.s.pulls, g.s.pity, g.s.ssr];
  assert.equal(g.dropHeroes('m_soul', 1), null); assert.equal(g.dropHeroes('golem', 1), null);
  for (const k of ['fire', 'water', 'leaf', 'moon']) for (const f of [1, 4]) {
    const o = g.dropHeroes('m_' + k, f), n = {}, N = 4000; let all = 0, two = 0; assert.equal(Object.values(o).reduce((a, q) => a + q.p, 0), 100); assert.equal(!!o.N, k !== 'leaf');
    for (let i = 0; i < N; i++) { g.s.matKeys.keys = 5; const r = g.sweep('m_' + k, f); two += r.heroes.length === 2 * g.matDrop('m_' + k, f); for (const q of r.heroes) { assert.equal(DATA.heroes[q.id].kind, k); n[DATA.heroes[q.id].rare] = (n[DATA.heroes[q.id].rare] || 0) + 1; all++; } }
    assert.ok(!n.SSR); assert.ok(Math.abs(two / N - DATA.dungeon.bonus) < .03); for (const q in o) assert.ok(Math.abs(n[q] / all * 100 - o[q].p) < 3, k + q);
  }
  assert.deepEqual([g.s.pulls, g.s.pity, g.s.ssr], pity); assert.ok(g.s.heroes.eos && g.s.heroes.hypnos.dup > 0); // ตัวที่ยังไม่มีได้เป็นฮีโร่ใหม่
});
test('ย่อยให้พอดาวม่วง (ผู้เล่น AI): ไม่พอไม่แตะ พอแล้วเหลือตัวใส่ช่อง', () => {
  const g = make(3, { heroes: { suriyan: { lv: 1, star: 3, dup: 0 }, hestia: { lv: 1, star: 3, dup: 8 } } }); assert.equal(g.meltFor('suriyan'), false); assert.equal(g.s.heroes.hestia.dup, 8);
  g.s.heroes.hestia.dup = 9; assert.ok(g.meltFor('suriyan')); assert.equal(g.s.heroes.hestia.dup, 1); assert.ok(g.starUp('suriyan'));
});
test('เซฟเก่าใช้ได้ และของใหม่ไม่หายผ่าน cleanSave', () => {
  const g = new Game({ v: 1, stage: 5, best: 5, heroes: { suriyan: { lv: 3, star: 7 } } }); assert.equal(g.feedHave('suriyan'), 0); assert.equal(g.starReady('suriyan'), false); assert.equal(g.keys('mat'), DATA.dungeon.keyCap); assert.equal(cleanSave({ v: 1, heroes: { suriyan: {} } }).matKeys.keys, DATA.dungeon.keyCap);
  g.s.heroes.suriyan.dup = 2; g.s.mats.fire = 9; const s = cleanSave(JSON.parse(JSON.stringify(Object.assign(g.s, { hack: 1 })))); assert.equal(s.heroes.suriyan.dup, 2); assert.deepEqual(s.mats, { fire: 9 });
  assert.deepEqual(cleanSave({ ...g.s, mats: { fire: '<b>', bad: 3 } }).mats, { fire: 0 });
});
test('ดันเจี้ยนวัตถุดิบ: ชั้นสูงกว่าได้ของมากกว่าเสมอ', () => { const D = DATA.dungeon; D.floors.forEach((_, i) => { const f = i + 1, sr = f => D.heroN(f) * D.heroRate(f).SR; assert.ok(D.soul(f) > (i ? D.soul(i) : 0)); assert.equal(Object.values(D.heroRate(f)).reduce((a, x) => a + x, 0), 100); assert.ok(D.heroN(f) >= (i ? D.heroN(i) : 1) && sr(f) > (i ? sr(i) : 0), 'ระดับ ' + f); }); });
test('ย่อยฮีโร่: เฉพาะตัวซ้ำ N R SR ได้หินธาตุ SSR ได้หินอเวค เลือกผิดไม่เสียอะไร', () => {
  assert.ok(Object.values(DATA.heroes).every(h => DATA.melt[h.rare] > 0));
  const g = make(3, { heroes: { suriyan: { lv: 1, star: 3, dup: 5 }, hestia: { lv: 9, star: 1, dup: 5 }, hephaestus: { lv: 1, star: 4, dup: 2 }, triton: { lv: 1, star: 3, dup: 1 }, pan: { lv: 1, star: 1, dup: 0 } }, mats: { fire: 3 } }), M = DATA.melt;
  assert.deepEqual(g.meltList().map(x => [x.id, x.have, x.spare]).sort(), [['hephaestus', 2, 0], ['hestia', 5, 3], ['suriyan', 5, 0], ['triton', 1, 1]]); const was = JSON.stringify(g.s);
  for (const bad of [{}, { suriyan: 6 }, { pan: 1 }, { hestia: 6 }, { hestia: 0 }, { hestia: -1 }, { hestia: 1.5 }, { hestia: 1, pan: 1 }, { x: 1 }]) assert.equal(g.meltHeroes(bad), null); assert.equal(JSON.stringify(g.s), was);
  assert.deepEqual(g.meltHeroes({ hestia: 4, hephaestus: 1, triton: 1, suriyan: 2 }), { fire: 4 * M.N + M.R, water: M.N, soul: 2 * M.SSR });
  assert.deepEqual([g.s.mats.soul, g.s.heroes.suriyan.dup, g.s.heroes.hestia, g.s.heroes.hephaestus.dup, g.s.mats.fire, g.s.mats.water], [2 * M.SSR, 3, { lv: 9, star: 1, dup: 1 }, 1, 3 + 4 * M.N + M.R, M.N]);
});
test('หน้าย่อย: เรียง N ไป SSR แล้วตามธาตุ', () => { const g = make(1); for (const id of Object.keys(DATA.heroes)) g.s.heroes[id] = { lv: 1, star: 1, dup: 1 }; const l = g.meltList().map(x => DATA.heroes[x.id]), R = ['N', 'R', 'SR', 'SSR'], E = Object.keys(DATA.elements), k = h => R.indexOf(h.rare) * 10 + E.indexOf(h.kind); assert.equal(l.length, Object.keys(DATA.heroes).length); assert.ok(l.every((h, i) => !i || k(l[i - 1]) <= k(h))); });
test('รีเซ็ตดาว SSR: กลับเหลือง 4 ได้ตัวซ้ำของตัวเองคืนครบ ที่เหลือเป็นภูตธาตุ และหินคืนครบ', () => {
  { const g = make(1); assert.equal(g.resetGain('suriyan'), null); assert.equal(g.resetStar('suriyan'), null); }
  const sum = (l, n = 6) => l.slice(0, n).reduce((a, x) => a + x, 0), g = make(1, { heroes: { suriyan: { lv: 9, star: 1, dup: 99 }, hestia: { lv: 1, star: 1, dup: 20 } }, mats: { ...ALL } }), hp = g.stat('suriyan').hp, was = { ...g.s.mats };
  while (g.s.heroes.suriyan.star < 11) assert.ok(g.starUp('suriyan')); const used = 99 - g.s.heroes.suriyan.dup, el = 20 - g.s.heroes.hestia.dup; // แดง 2 มีทั้งตัวซ้ำที่บังคับและที่ใส่เอง
  assert.equal(used + el, 2 + sum(U.purple.slot) + sum(U.red.slot, 2)); assert.ok(el === 20 && used > 8); const again = new Game(cleanSave(JSON.parse(JSON.stringify(g.s))), () => .5); assert.deepEqual(again.resetGain('suriyan'), g.resetGain('suriyan')); // จำผ่านเซฟ
  g.s.gems = g.resetFee() - 1; const kept = JSON.stringify(g.s); assert.equal(g.resetStar('suriyan'), null); assert.equal(JSON.stringify(g.s), kept, 'เพชรไม่พอ ไม่มีอะไรเปลี่ยน'); g.s.gems = g.resetFee() + 5;
  const o = g.resetStar('suriyan'); assert.equal(g.s.gems, 5); assert.deepEqual([o.star, o.dup, o.n, o.card, g.s.cards.fire], [1, used, el, 'fire', el]); assert.equal(g.resetGain('suriyan'), null);
  assert.deepEqual(g.s.heroes.suriyan, { lv: 9, star: 1, dup: 99 }); assert.equal(g.stat('suriyan').hp, hp); assert.equal(g.awake('suriyan'), false);
  if (DATA.reset.mat === 1) assert.deepEqual(g.s.mats, was); // อัพแล้วรีเซ็ตต้องไม่ได้หินเกินที่จ่าย
});
test('รีเซ็ตดาว N R SR: กลับเหลือง 6 ตัวซ้ำของตัวเองคืนเป็นตัวซ้ำ ตัวอื่นเป็นภูตธาตุ', () => {
  const g = make(1, { heroes: { hestia: { lv: 9, star: 3, dup: 60 } }, mats: { ...ALL } }), was = { ...g.s.mats }; while (g.s.heroes.hestia.star < 12) assert.ok(g.starUp('hestia'));
  const used = 60 - g.s.heroes.hestia.dup, o = (g.s.gems = 1000, g.resetStar('hestia')); assert.deepEqual([o.star, o.dup, o.n, g.s.heroes.hestia], [3, used, 0, { lv: 9, star: 3, dup: 60 }]); assert.deepEqual(g.s.mats, was);
  for (const [id, k] of [['thetis', 'water'], ['atalanta', 'leaf'], ['hestia', 'fire']]) { const r = make(1, { heroes: { [id]: { lv: 9, star: 3, dup: 8 } }, cards: { [k]: 47 }, mats: { ...ALL } }), h = r.s.heroes[id]; r.s.gems = 1000; while (h.star < 15) assert.ok(r.starUp(id)); // มีพอดี 8 กับ 47
    const x = r.resetStar(id); assert.deepEqual([x.star, x.dup, x.n, h.dup, r.s.cards[k]], [3, 8, 47, 8, 47], id); while (h.star < 15) assert.ok(r.starUp(id), 'อัพกลับดาวเดิมได้'); }
});
test('ดาวเหลืองรีเซ็ตได้ฟรีทุกระดับ ตัวซ้ำคืนครบ ไม่มีของงอก', () => {
  for (const id of ['hypnos', 'hestia', 'atalanta', 'pan', 'suriyan']) {
  const g = make(1, { heroes: { [id]: { lv: 9, star: 1, dup: 2 } } }), all = () => JSON.stringify([g.s.heroes, g.s.cards, g.s.mats, g.s.gems]), was = all();
  for (const n of [1, 2]) { for (let i = 0; i < n; i++) assert.ok(g.starUp(id)); assert.equal(g.s.heroes[id].star, n + 1); const o = g.resetStar(id); assert.deepEqual([o.star, o.dup, o.n, o.mats, o.gems], [1, n, 0, {}, 0]); assert.equal(all(), was); }
  }
  // N R SR จากม่วง 1: รีครั้งแรกกลับเหลือง 6 รีอีกครั้งกลับเหลือง 4 ได้ตัวซ้ำ 2 ตัว รวมแล้วเท่าที่ใช้ไป
  const g = make(1, { heroes: { hestia: { lv: 9, star: 1, dup: 20 } }, mats: { ...ALL } }); for (let i = 0; i < 3; i++) assert.ok(g.starUp('hestia')); assert.equal(g.resetStar('hestia').star, 3); assert.deepEqual([g.resetStar('hestia').star, g.s.heroes.hestia.dup + (g.s.cards.fire || 0), g.resetGain('hestia')], [1, 20, null]);
});
test('รีเซ็ตดาวม่วงฟรี ดาวแดงเสียเพชร', () => { const g = make(9), r = make(10); g.s.gems = 0; assert.equal(DATA.reset.gems, 1000); assert.equal(g.resetGain('suriyan').gems, 0); assert.ok(g.resetStar('suriyan')); assert.equal(g.s.gems, 0); assert.equal(DATA.cbt.reset, 1); assert.equal(r.resetGain('suriyan').gems, 1, 'ช่วง CBT เหลือ 1 เพชร'); const c = DATA.cbt; DATA.cbt = null; try { assert.equal(r.resetGain('suriyan').gems, 1000, 'จบ CBT กลับเป็นราคาปกติ'); } finally { DATA.cbt = c; } });
test('รีเซ็ตเลเวล: ทองคืนเท่าที่จ่าย ดาว รูน และเพชรดาวไม่ขยับ', () => {
  const g = make(5, { heroes: { suriyan: { lv: 1, star: 5, dup: 3 } } }); g.s.gold = 1e9; assert.equal(g.lvBack('suriyan'), 0); assert.equal(g.resetLv('suriyan'), 0);
  assert.ok(g.levelUp('suriyan', 1)); assert.ok(g.levelUp('suriyan', 59)); const paid = 1e9 - g.s.gold; assert.ok(paid > 0); g.claimStar('suriyan'); const gems = g.s.gems;
  assert.equal(g.resetLv('suriyan'), paid); assert.equal(g.s.gold, 1e9); assert.deepEqual(g.s.heroes.suriyan, { lv: 1, star: 5, dup: 3 }); const u = g.units.find(u => u.id === 'suriyan'); assert.ok(u.hp <= u.max && Math.abs(u.max - g.stat('suriyan').hp) < 1);
  g.levelUp('suriyan', 59); assert.equal(g.claimStar('suriyan'), 0, 'รับเพชรดาวซ้ำไม่ได้'); assert.equal(g.s.gems, gems); assert.equal(g.resetLv('nobody'), 0);
});
test('รีเซ็ตฮีโร่ที่อัพไว้ก่อนเริ่มจด: คืนตามราคาเดิม ไม่ใช่ราคาใหม่ และดาวที่แอดมินตั้งไม่พัง', () => {
  const O = DATA.reset.old, sum = l => l.reduce((a, x) => a + x, 0), g = make(15), o = g.resetGain('suriyan'), own = 2 + sum(U.purple.own.SSR) + sum(U.red.own.SSR); // ตัวซ้ำพออัพกลับตามราคาใหม่ ยอดรวมตามราคาเดิม
  assert.deepEqual([o.star, o.dup, o.n, o.mats.fire, o.mats.soul], [1, own, 2 + sum(U.purple.slot) + sum(O.slot) - own, sum(U.purple.n), sum(O.n)]);
  g.s.heroes.suriyan.star = 9; g.s.heroes.suriyan.dup = 9; g.s.mats = { ...ALL }; assert.ok(g.starUp('suriyan')); assert.deepEqual([g.resetGain('suriyan').dup, g.resetGain('suriyan').mats.soul], [own - sum(U.red.own.SSR) + 9, U.red.n[0]]); // ใช้ของเดิม แล้วใส่เพิ่มเอง 9 ตัว
  g.s.heroes.suriyan.star = 4; assert.deepEqual([g.resetGain('suriyan').dup, g.resetGain('suriyan').n], [2, U.purple.slot[0]]);
  assert.equal(cleanSave({ ...g.s, heroes: { suriyan: { lv: 1, star: 4, dup: 0, used: { at: 4, own: 1e9, el: -5, seal: 'x' } } } }).heroes.suriyan.used.own, 1e3);
});
test('ภูตธาตุ: ใช้ได้เฉพาะม่วงและแดงธาตุเดียวกัน ย่อยไม่ได้ อยู่ในเซฟ', () => {
  const g = make(1, { heroes: { suriyan: { lv: 1, star: 5, dup: 0 }, phana: { lv: 1, star: 5, dup: 0 }, hestia: { lv: 1, star: 2, dup: 1 } }, mats: { ...ALL }, cards: { fire: 5 } });
  assert.deepEqual(g.feedPlan('suriyan'), ['card_fire', 'card_fire']); assert.equal(g.feedHave('phana'), 0); assert.equal(g.starUp('phana', ['card_fire', 'card_fire']), null);
  assert.ok(!g.feedList('hestia').some(x => x.card)); assert.equal(g.starUp('hestia', ['card_fire']), null); assert.equal(g.meltHeroes({ card_fire: 1 }), null);
  assert.ok(g.starUp('suriyan')); assert.equal(g.s.cards.fire, 3); assert.equal(g.starUp('suriyan', Array(4).fill('card_fire')), null); assert.equal(g.starUp('suriyan', ['card_fire', 'hestia', 'card_fire']), null); g.s.heroes.suriyan.dup = 1; assert.ok(g.starUp('suriyan', ['card_fire', 'suriyan', 'card_fire'])); assert.equal(g.s.cards.fire, 1);
  assert.deepEqual(cleanSave({ ...g.s, cards: { fire: 2, leaf: -4, x: 9 } }).cards, { fire: 2, leaf: 0 }); const j = { ...g.s }; delete j.cards; assert.deepEqual(cleanSave(j).cards, {});
});
test('SSR ดาวม่วง 2 4 6 บังคับตัวซ้ำของตัวเอง 1 1 2 ตัว ที่เหลือใช้ตัวธาตุ ระดับอื่นไม่บังคับ', () => {
  const at = (id, star, dup, help) => new Game({ stage: 60, best: 60, heroes: { [id]: { lv: 1, star, dup }, [help]: { lv: 1, star: 1, dup: 50 } }, team: [id], mats: { ...ALL }, cards: { fire: 50 } }, () => .5);
  [[1, 0, 1], [2, 1, 0], [3, 0, 2], [4, 1, 2], [5, 0, 3], [6, 2, 2]].forEach(([n, own, el]) => {
    const star = n + 2, g = at('suriyan', star, own, 'hestia'), c = g.starCost('suriyan'); assert.deepEqual([starInfo(star + 1).n, c.own, c.slot - c.own], [n, own, el]);
    if (own) { g.s.heroes.suriyan.dup = own - 1; assert.equal(g.starReady('suriyan'), false); assert.equal(g.starUp('suriyan'), null); assert.equal(g.starUp('suriyan', Array(c.slot).fill('hestia')), null); assert.equal(g.starUp('suriyan', Array(c.slot).fill('card_fire')), null); g.s.heroes.suriyan.dup = own; }
    assert.ok(g.starReady('suriyan')); const p = g.feedPlan('suriyan'); assert.equal(p.filter(k => k === 'suriyan').length, own); assert.ok(g.starUp('suriyan')); assert.equal(g.s.heroes.suriyan.dup, 0);
    const r = at('hestia', star, 0, 'hephaestus'); assert.equal(r.starCost('hestia').own, 0); assert.ok(r.starUp('hestia'));
  });
  assert.equal(at('suriyan', 3, 0, 'hestia').ownLater('suriyan', 3), 12);
});
test('ดาวแดง 2 4 6 บังคับตัวซ้ำของตัวเองเพิ่ม 2 2 4 ตัว ทุกระดับ ตัวธาตุเท่าเดิม', () => {
  const at = (id, star, dup) => new Game({ stage: 60, best: 60, heroes: { [id]: { lv: 1, star, dup } }, team: [id], mats: { ...ALL }, cards: { fire: 50, water: 50, leaf: 50, moon: 50 } }, () => .5);
  for (const id of ['suriyan', 'chandra', 'pan', 'triton']) [[1, 0, 9], [2, 2, 4], [3, 0, 4], [4, 2, 5], [5, 0, 5], [6, 4, 6]].forEach(([n, own, el]) => {
    const g = at(id, n + 8, own), c = g.starCost(id), h = g.s.heroes[id], card = 'card_' + DATA.heroes[id].kind; assert.deepEqual([starInfo(n + 9).id, starInfo(n + 9).n, c.own, c.slot - c.own], ['red', n, own, el]);
    if (own) { h.dup = own - 1; assert.equal(g.starReady(id), false); assert.equal(g.starUp(id), null); assert.equal(g.starUp(id, Array(c.slot).fill(card)), null); h.dup = own; }
    assert.ok(g.starReady(id)); assert.ok(g.starUp(id)); assert.deepEqual([h.dup, h.star], [0, n + 9]);
  });
  // ตัวระดับต่ำ: เลือกให้และย่อยทั้งหมดต้องเหลือตัวซ้ำไว้ให้ดาวที่บังคับ
  const g = at('triton', 9, 10); assert.ok(!g.feedPlan('triton', true).slice(0, 9).includes('triton')); assert.equal(g.meltList()[0].spare, 2);
});
test('ดาวแดง: SSR แรงกว่าระดับอื่นตาม redMul เฉพาะร่างแดง พรีวิวตรงกับของจริง และไม่มีผลในอารีน่า', () => {
  const M = DATA.redMul, at = (id, star, on = 1) => { const was = DATA.redMul; if (!on) DATA.redMul = {}; const g = new Game({ eco: 2, stage: 60, best: 60, heroes: { [id]: { lv: 20, star, dup: 0 } }, team: [id] }, () => .5), a = g.stat(id), up = star < 15 && g.starGain(id); DATA.redMul = was; return { ...a, up }; }, near = (a, b) => assert.ok(Math.abs(a / b - 1) < 1e-9, `${a} ${b}`);
  assert.ok(M.SSR > M.SR && M.SR > 1 && !M.R && !M.N);
  for (const id of Object.keys(DATA.heroes)) { const k = M[DATA.heroes[id].rare] || 1; for (const s of [1, 9, 10, 15]) for (const q of ['atk', 'hp']) near(at(id, s)[q] / at(id, s, 0)[q], s > 9 ? k : 1); for (const s of [8, 9, 10]) near(at(id, s + 1).atk / at(id, s).atk, at(id, s).up); }
  const { Arena } = require('../game/arena.js'); { const n = { name: 'x', pts: 0, team: ['suriyan'], heroes: { suriyan: { star: 12 } }, runes: [] }, v = () => new Arena(n, n, 1).me.stat('suriyan').atk, a = v(); DATA.redMul = {}; near(a, v()); DATA.redMul = M; }
});
test('SSR ที่ไม่มีบันทึกหรือบันทึกไม่ครบ รีเซ็ตแล้วได้ตัวซ้ำพออัพกลับดาวเดิม จำนวนตัวรวมไม่เพิ่ม', () => {
  for (const used of [null, { at: 15, own: 10, el: 43, seal: 1430, soul: 2700 }]) { const g = make(15); g.s.gems = 9e9; g.s.heroes.suriyan.dup = 0; if (used) g.s.heroes.suriyan.used = used; else delete g.s.heroes.suriyan.used;
    const o = g.resetStar('suriyan'); assert.equal(o.dup, 14); assert.equal(o.dup + o.n, used ? 53 : 49); assert.equal(g.s.heroes.suriyan.dup, 14); }
});
