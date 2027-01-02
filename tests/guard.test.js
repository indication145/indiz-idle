// ตรวจเซฟผิดปกติ (game/admin/guard.js): คนเล่นตามกติกาต้องไม่โดนเตือน คนแก้เซฟต้องโดน  ฐานข้อมูลทดสอบใน supabase/guard.test.js
const test = require('node:test'), A = require('node:assert'), fs = require('fs'), path = require('path'), Core = require('../game/core.js'), G = require('../game/admin/guard.js'), { DATA, Game } = Core;
require('../game/core.js').DATA.plus.sweep = false; // ใช้ sweep() แทนการลงสู้เอง (ในเกมจริงเฉพาะพรีเมียม+)
const T0 = Date.parse('2027-02-01T05:00:00Z'), iso = d => new Date(T0 + d * 864e5).toISOString(), copy = o => JSON.parse(JSON.stringify(o)), R = DATA.runes;
const pick = s => { const o = copy(s), l = o.runes.list; o.next = o.runes.next; const top = {}; let over = 0; for (const r of l) { over = Math.max(over, r.sub.reduce((a, q) => a + (q[2] || 1), 0) - 3 - Math.floor(r.lv / R.subEvery)); for (const q of r.sub) top[q[0]] = Math.max(top[q[0]] || 0, q[1] / r.star / (q[2] || 1 + Math.floor(r.lv / R.subEvery))); } o.runes = { n: l.length, star: Math.max(0, ...l.map(r => r.star)), lv: Math.max(0, ...l.map(r => r.lv)), top, over }; return o; };
// คนขยันสุด 10 วัน: เคลียร์ภารกิจ ดันครบ อารีน่าชนะทุกครั้ง สุ่มหมด ตีบวกรูน อัพดาว
const DAYS = 10, snaps = []; { let x = 11; const g = new Game(null, () => (x = x * 16807 % 2147483647) / 2147483647); g.claimGift(T0);
  for (let d = 0; d < DAYS; d++) {
    Core.clock = () => T0 + d * 864e5; const t = Core.arenaDay(Core.clock()).day, up = 100; g.quest(t);
    for (let i = 0; i < up; i++) { g.s.gems += (g.s.best % 5 ? DATA.gemStage : DATA.gemBoss); g.s.best++; } g.s.kills += up * 9 + 3000; g.levelGems(); g.s.tower = Math.min(100, g.s.tower + 10); for (let f = g.s.tower - 9; f <= g.s.tower; f++) g.gain(Core.towerFloor(f).prize);
    for (const k of ['kill', 'ult', 'boss', 'arena']) g.count(k, 5000); for (let i = 0; i < 34; i++) { g.s.arena.n = 0; g.arenaDone('', true, g.s.arena.pts); } while (g.arenaBuy('soul')); g.claimCheck(t);
    if (d % 7 === 6) for (const q of DATA.maze.prize.flat()) g.gain(q);
    if (d % 7 === 6) for (const q of [...DATA.raid.mine, ...DATA.raid.team]) g.gain(Core.raidPrize(q, ''));
    for (const id of ['golem', 'm_soul']) for (let i = 0; i < DATA.dungeon.keyCap; i++) { g.s.runes.floor[id] = 4; g.s.runes.keys = g.s.matKeys.keys = 5; g.sweep(id, 4); }
    g.s.stage = g.s.best; g.s.gold += g.killGold(g.s.best) * 3000; g.s.runes.stone = 1e6; const keep = g.s.gold; g.s.gold = 1e30; for (const r of g.s.runes.list.slice(-30)) for (let i = 0; i < 12 && r.lv < 12; i++) g.enhance(r.id); g.s.gold = keep;
    g.setBanner(d % 2 ? 'up_achilles' : 'up_artemis'); while (g.canPull(10, t) || g.canPull(1, t)) { g.claimDeeds(t); g.claimClear(); g.claimGuide(); g.claimBook(); if (!g.pull(g.canPull(10, t) ? 10 : 1, t)) break; } for (const b of Object.keys(DATA.banners)) g.claimMile(b);
    for (const id of g.owned()) while (g.starCost(id) && g.starUp(id)); snaps.push(copy(g.s));
  } }
const row = (s = snaps[DAYS - 1], o = {}) => ({ s: pick(s), old: snaps.slice(2, DAYS - 1).map((b, i) => ({ at: iso(i + 2 + .9), s: { ...pick(b), runes: undefined } })), created: iso(0), seen: iso(DAYS - 1 + .5), mail: [], buy: [], back: [], email: 'a@x', ...o }), NOW = T0 + DAYS * 864e5, keys = r => G.check(r, NOW).flags.map(f => f.key), bad = (f, o) => { const s = copy(snaps[DAYS - 1]); f(s); return row(s, o); };
test('คนเล่นตามกติกาเต็มที่ไม่โดนเตือน และเพดานเป็นตัวเลขทุกข้อ', () => {
  const s = snaps[DAYS - 1]; A.ok(s.pulls > 300 && s.runes.next > 500); A.deepEqual(G.check(row(), NOW).flags, []);
  for (let n = 1; n < DAYS; n++) A.deepEqual(G.check(row(snaps[n - 1], { old: [], seen: iso(n - .5) }), NOW).flags, [], 'วันที่ ' + n);
  const t = G.total(pick(s)); for (const [k, v] of Object.entries(G.limit(null, t, 10, G.given(row(), 0, Infinity), 0))) { A.ok(Number.isFinite(v) && v > 0, k); A.ok(Number.isFinite(t[k]), k); }
  A.deepEqual(G.check(row(Core.newSave(), { old: [] }), NOW).flags, []);
});
test('แก้เซฟแต่ละแบบโดนจับ', () => {
  A.ok(keys(bad(s => { s.gems += 5e6; })).includes('gems')); A.ok(keys(bad(s => { s.ticket += 9999; })).includes('gems')); A.ok(keys(bad(s => { s.pulls += 9999; })).includes('gems'));
  A.ok(keys(bad(s => { for (const k of ['circe', 'orion', 'artemis']) s.heroes[k] = { lv: 1, star: 15, dup: 90, used: { at: 15, own: 14, el: 40, seal: 1, soul: 2700 } }; })).includes('ssr')); A.ok(keys(bad(s => { s.mats.soul += 1e5; })).includes('soul'));
  A.ok(keys(bad(s => { s.best = 9000; })).includes('stage')); A.ok(keys(bad(s => { s.kills += 1e8; })).includes('kills')); A.ok(keys(bad(s => { s.gold = 1e30; })).includes('gold')); A.ok(keys(bad(s => { s.heroes[Object.keys(s.heroes)[0]].lv = 90000; })).includes('gold')); A.ok(keys(bad(s => { s.cards.fire = 1e5; })).includes('body')); A.ok(keys(bad(s => { s.runes.next += 1e5; })).includes('runes'));
  { const r = G.check(bad(s => { s.gems = 5e6; s.best = 2e5; s.kills = 2e6; }), NOW).flags.map(f => f.key); A.ok(r.includes('gems') && r.includes('best')); } // ปลอมเลขด่านด้วยก็ยังเจอเพชร
  const rune = f => keys(bad(s => { f(s.runes.list.at(-1)); })); A.ok(rune(r => { r.sub[0][1] *= 3; r.sub[0][2] = 1; }).includes('sub')); A.ok(rune(r => { for (const q of r.sub) q[2] = 6; }).includes('roll')); A.ok(rune(r => { r.lv = 99; }).includes('plus'));
  A.deepEqual(keys({ email: 'a@x', broken: true }), ['broken']); A.deepEqual(G.scan([{ created: 5, s: { heroes: { suriyan: 5, zz: null }, mats: 'x', gems: 'NaN', runes: [] }, old: 'x', mail: 7 }], NOW).length, 0);
});
test('ย้อนเซฟเตือนแบบน่าสงสัย เริ่มเกมใหม่กับแอดมินกู้เซฟไม่เตือน', () => {
  const back = snaps[5], r = G.check(row(back), NOW); A.deepEqual(r.flags.map(f => f.key), ['back']); A.equal(r.level, 1);
  A.deepEqual(keys(row(back, { back: [iso(DAYS - 1 + .2)] })), []); A.deepEqual(keys(row(Core.newSave())), []);
});
test('ของที่ทีมงานส่งหรือซื้อไม่นับเป็นผิดปกติ และ UR ต้องมาจากทีมงานเท่านั้น', () => {
  const at = iso(DAYS - 1 + .3), mail = ops => ({ mail: [{ at, ops }] }), rich = s => { s.gems += 5e6; }, ur = s => { s.heroes.hades = { lv: 1, star: 1, dup: 0 }; };
  A.deepEqual(keys(bad(rich, mail({ add: { gems: 5e6 } }))), []); A.deepEqual(keys(bad(rich, mail({ set: { gems: 6e6 } }))), []); A.ok(keys(bad(rich, mail({ add: { gems: 1000 } }))).includes('gems'));
  A.deepEqual(keys(bad(ur)), ['ur']); A.deepEqual(keys(bad(ur, mail({ add: { 'hero.hades.dup': 1 } }))), []);
  const g = G.given({ buy: [{ at, item: 'gem3' }, { at, item: 'helios2' }] }, 0, Infinity); A.equal(g.gems, 4200); A.equal(g.ssr, 4); A.equal(g.soul, 700);
});
test('กดว่าปกติแล้วไม่เตือนซ้ำ จนกว่าจะหนักกว่าเดิมหรือมีข้อใหม่', () => {
  const r = bad(s => { s.gems += 5e6; }), x = G.check(r, NOW); A.equal(x.isNew, true); const ok = { keys: G.keysOf(x) }; A.equal(G.check({ ...r, ok }, NOW).isNew, false);
  A.equal(G.check({ ...bad(s => { s.gems += 5e7; }), ok }, NOW).isNew, true); A.equal(G.check({ ...bad(s => { s.gems += 5e6; s.mats.soul += 1e6; }), ok }, NOW).isNew, true);
});
test('หน้าแอดมินโหลดครบ และไม่มีคำสั่งแบนอัตโนมัติ', () => {
  const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), h = read('game/admin/index.html'), q = read('supabase/guard.sql'), s = read('game/admin/admin.js'); A.ok(h.indexOf('src="guard.js"') < h.indexOf('src="admin.js"') && h.includes('data-tab="guard"')); A.ok(!/style=/.test(s));
  A.ok(!/update %I\.members|banned =/.test(q)); for (const f of q.split('create or replace function public.').slice(1)) A.match(f, /declare a text := indiz\.admin\(\)/); for (const k of Object.keys(G.TEXT)) A.match(k, /^[a-z]{2,12}$/);
});
test('มีสมุดการสุ่มแล้ว: SSR ที่ไม่อยู่ในสมุดโดนจับแม้ยังไม่เกินเพดานโชค และลดเลขจำนวนสุ่มในเซฟหลอกไม่ได้', () => {
  const s = snaps[DAYS - 1], one = (ids, n = s.pulls) => ({ rolls: { n, ids } }), none = { old: [] }; A.deepEqual(keys(row(s, one({ suriyan: 200 }))), []); A.ok(keys(bad(x => { x.gems += 9e7; }, one({ suriyan: 200 }))).includes('gems'), 'มีสมุดแล้วเพดานเพชรยังทำงาน'); A.ok(!keys(row(s, none)).includes('ssr'));
  const rest = G.total(pick(s)).ssr, few = bad(x => { x.heroes.suriyan.dup += 30; }, { ...none, ...one({ suriyan: 5 }) }); A.ok(rest > 0 && keys(few).includes('ssr')); const low = bad(x => { x.pulls = 1; x.gems += 1e5; }, { ...none, ...one({ suriyan: 200 }) }); A.ok(keys(low).includes('gems') || G.total({ ...low.s, pulls: s.pulls }).gems > G.total(low.s).gems);
});
