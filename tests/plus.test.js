// พรีเมียม+ และความเร็ว x3: node --test tests/plus.test.js
const { test } = require('node:test'), A = require('node:assert'), { Game, DATA, cleanSave, applyOps, newSave } = require('../game/core.js');
const DAY = 864e5, T = Date.now(), make = (o = {}) => new Game({ heroes: { suriyan: { lv: 5, star: 1, dup: 0 } }, team: ['suriyan'], ...o }), copy = s => cleanSave(JSON.parse(JSON.stringify(s))), P = DATA.shop.find(p => p.id === 'plus');
const cycle = g => { g.s.speed = 1; return Array.from({ length: 4 }, () => g.nextSpeed()); };
test('x3 ใช้ได้เฉพาะพรีเมียม+ พรีเมียมธรรมดาและคนทั่วไปได้ถึง x2', () => {
  const g = make(); A.deepEqual(cycle(g), [2, 1, 2, 1]); g.deliver('premium', 'a'); A.ok(g.premium() && !g.plus()); A.deepEqual(cycle(g), [2, 1, 2, 1]);
  const o = g.deliver('plus', 'b'); A.equal(o.plus, true); A.equal(o.gems, P.gems); A.deepEqual(cycle(g), [2, 3, 1, 2]); A.equal(g.deliver('plus', 'b'), null);
  g.s.speed = 3; A.equal(g.pace(), 3); g.s.shop.plus = T - 1; A.equal(g.pace(), 2); A.equal(g.nextSpeed(), 1);
});
test('ได้สิทธิ์พรีเมียมครบ และวันพรีเมียมเดิมต่อท้าย ไม่หาย', () => {
  const g = make(); g.deliver('plus', 'a', T); A.ok(g.premium(T)); A.ok(g.canDaily('x', T)); A.equal(g.s.shop.plus, T + 30 * DAY); A.equal(g.s.shop.until, T + 30 * DAY); g.deliver('plus', 'b', T); A.equal(g.s.shop.plus, T + 60 * DAY);
  const k = make(); k.deliver('premium', 'a', T); k.deliver('plus', 'b', T); A.ok(k.plus(T + 29 * DAY)); A.ok(!k.plus(T + 31 * DAY) && k.premium(T + 31 * DAY)); A.equal(k.s.shop.until, T + 60 * DAY);
});
test('เซฟ: เก็บครบ เซฟเก่าไม่มีช่องก็ใช้ได้ ค่าเพี้ยนถูกล้าง', () => {
  const g = make(); g.deliver('plus', 'a'); g.s.speed = 3; const s = copy(g.s); A.equal(s.shop.plus, g.s.shop.plus); A.equal(s.speed, 3);
  const old = JSON.parse(JSON.stringify(g.s)); delete old.shop.plus; const o = new Game(cleanSave(old)); A.equal(o.s.shop.plus, 0); A.equal(o.pace(), 2); A.ok(o.premium());
  const raw = new Game(old); A.equal(raw.pace(), 2); raw.deliver('plus', 'z'); A.ok(raw.plus());
  for (const bad of ['x', null, -5, NaN]) A.equal(cleanSave({ ...g.s, shop: { ...g.s.shop, plus: bad } }).shop.plus, 0);
  A.equal(cleanSave({ ...g.s, shop: { ...g.s.shop, until: 5, plus: 9e15 } }).shop.plus, 5); A.ok(cleanSave({ ...g.s, speed: 99 }).speed <= 3); A.equal(cleanSave({ ...g.s, speed: 'x' }).speed, 1);
});
test('แอดมินส่งวันพรีเมียม+ ได้ และวันพรีเมียมเดิมไม่หาย', () => {
  const s = make().s; s.shop.until = T + 10 * DAY; const r = applyOps(s, { add: { plus: 7 } }, T); A.equal(r.save.shop.plus, T + 7 * DAY); A.equal(r.save.shop.until, T + 17 * DAY); A.deepEqual(r.list, [['plus', 0, 7]]);
  A.equal(applyOps(r.save, { set: { plus: 0 } }, T).save.shop.plus, 0); A.equal(applyOps(r.save, { set: { premium: 0 } }, T).save.shop.plus, 0);
  const g = make(); g.putMail([{ id: 1, ops: { add: { plus: 3 } } }]); A.deepEqual(g.mailLoss(g.mails()[0]), []); A.ok(g.claimMail(1)); A.ok(g.plus());
});
test('ของรายวัน: ตั๋ว 3 กุญแจ +2 ดันทอง +1 หมดสิทธิ์แล้วกลับค่าปกติ', () => {
  let now = Date.parse('2026-12-10T12:00:00+07:00'); const X = DATA.plus, D = DATA.dungeon, api = require('../game/core.js').api, old = api && api.clock; if (api) api.clock = () => now;
  const g = make({ best: 60, stage: 1 }), all = () => ['rune', 'mat', 'gold'].map(k => g.keys(k, now)); A.deepEqual(all(), [D.keyCap, D.keyCap, D.goldDaily]);
  g.s.runes.keys = 3; g.deliver('plus', 'a', now); A.deepEqual(all(), [3 + X.keys, D.keyCap + X.keys, D.goldDaily + X.gold]); g.deliver('plus', 'b', now); A.deepEqual(all(), [3 + X.keys, D.keyCap + X.keys, D.goldDaily + X.gold]);
  const s = copy(g.s); A.equal(s.matKeys.keys, D.keyCap + X.keys); g.s.runes.keys = D.keyCap + X.keys; A.equal(copy(g.s).runes.keys, D.keyCap + X.keys);
  g.s.runes.keys = g.s.matKeys.keys = 0; g.goldBox(now).n = 3; A.equal(copy(g.s).goldRun.n, 3); now += 864e5; A.deepEqual(all(), [D.keyCap + X.keys, D.keyCap + X.keys, D.goldDaily + X.gold]);
  g.s.shop.plus = 0; g.s.goldRun.n = 3; A.deepEqual([g.keys('rune', now), g.keyMax('rune', now), g.keys('gold', now)], [D.keyCap + X.keys, D.keyCap, 0]); if (api) api.clock = old;
});
test('รับของรายวัน: เพชรกับตั๋วนับแยกวัน รับซ้ำไม่ได้', () => {
  const g = make(); g.s.ticket = 0; A.equal(g.claimDaily('2026-1-1'), null); g.deliver('premium', 'x'); A.deepEqual(g.claimDaily('2026-1-1'), { gems: DATA.premium.daily, ticket: 0 }); A.equal(g.claimDaily('2026-1-1'), null);
  g.deliver('plus', 'y'); A.deepEqual(g.claimDaily('2026-1-1'), { gems: 0, ticket: 3 }); A.equal(g.s.ticket, 3); A.equal(g.claimDaily('2026-1-1'), null); A.deepEqual(copy(g.s).shop.plusDay, '2026-1-1'); A.deepEqual(g.claimDaily('2026-1-2'), { gems: DATA.premium.daily, ticket: 3 }); A.equal(g.s.ticket, 6);
});
test('พรีเมียม+ จากกล่องจดหมาย: ใช้กุญแจหมดแล้วกดรับ ได้กุญแจของวันนี้ทันที และไม่ได้ซ้ำเมื่อต่อวัน', () => {
  const D = DATA.dungeon, X = DATA.plus, now = Date.now(), g = new Game({ heroes: { suriyan: { lv: 1, star: 1, dup: 0 } }, runes: { ...newSave().runes, keys: 0, keyT: now }, matKeys: { keys: 0, keyT: now } }), all = () => ['rune', 'mat'].map(k => [g.keys(k), g.keyMax(k)]);
  A.deepEqual(all(), [[0, D.keyCap], [0, D.keyCap]]); g.putMail([{ id: 1, ops: { add: { plus: 30 } } }, { id: 2, ops: { add: { plus: 30 } } }]); g.claimMail(1);
  A.deepEqual(all(), [[X.keys, D.keyCap + X.keys], [X.keys, D.keyCap + X.keys]]); g.claimMail(2); A.equal(g.keys('rune'), X.keys);
});
test('ทองออฟไลน์ x2 เฉพาะพรีเมียม+ นับสิทธิ์ตอนออกจากเกม ความเร็วที่ตั้งไว้ไม่มีผล', () => {
  const X = DATA.plus.offline, H = 3600, gold = (id, end, speed = 1) => { const g = make(); g.s.rate = 100; g.s.gold = 0; g.s.speed = speed; if (id) g.deliver(id, 'a'); if (end !== undefined) g.s.shop.plus = Date.now() + end; const o = g.offline(4 * H); A.equal(g.s.gold, o.gold); return o; }, base = 100 * 4 * H * DATA.offlineRate;
  A.equal(X, 2); A.deepEqual([gold().gold, gold('premium').gold, gold('plus').gold, gold('plus', undefined, 3).gold], [base, base, base * X, base * X]); A.deepEqual([gold('premium').mul, gold('plus').mul], [1, X]);
  A.equal(gold('plus', -H * 1000).gold, base * X); A.equal(gold('plus', -5 * H * 1000).gold, base); // หมดระหว่างปิดเกม = ยังได้, หมดก่อนออก = ไม่ได้
  const g = make(); g.s.rate = 100; g.s.gold = 0; g.deliver('plus', 'b'); A.equal(g.offline(48 * H).gold, 100 * DATA.premium.offlineCap * DATA.offlineRate * X);
});
test('กรอบรูป VIP: ตามสิทธิ์ที่มี เลือกเองได้ หมดอายุแล้วหาย และอยู่ในเซฟ', () => {
  const g = make(); A.equal(g.frame(), ''); A.ok(!g.frameOk('vip')); g.deliver('premium', 'a'); A.equal(g.frame(), 'vip'); A.ok(!g.frameOk('plus'));
  g.deliver('plus', 'b'); A.equal(g.frame(), 'plus'); g.s.frame = 'vip'; A.equal(g.frame(), 'vip'); A.equal(copy(g.s).frame, 'vip'); g.s.frame = ''; A.equal(g.frame(), ''); A.equal(copy(g.s).frame, '');
  g.s.frame = 'plus'; g.s.shop.plus = T - 1; A.equal(g.frame(), 'vip'); g.s.shop.until = T - 1; A.equal(g.frame(), ''); A.equal(cleanSave({ ...g.s, frame: 'x"><b>' }).frame, undefined);
});
test('กวาดล้างได้เฉพาะพรีเมียม+ หมดสิทธิ์แล้วใช้ไม่ได้ กุญแจไม่หาย และลงสู้เองได้เหมือนเดิม', () => {
  const g = make({ stage: 300, best: 300 }); g.s.runes.floor.golem = 1; const k = g.keys('rune'); A.ok(!g.canSweep()); A.equal(g.sweep('golem', 1), null); A.equal(g.keys('rune'), k);
  g.deliver('premium', 'a'); A.equal(g.sweep('golem', 1), null); g.deliver('plus', 'b'); const n = g.keys('rune'); A.equal(g.sweep('golem', 1).runes.length % DATA.dungeon.runeN, 0); A.equal(g.keys('rune'), n - 1); A.equal(g.sweep('golem', 2), null);
  g.s.shop.plus = T - 1; A.equal(g.sweep('golem', 1), null); A.ok(g.enterDungeon('golem', 1));
});
