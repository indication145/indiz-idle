// ทดสอบอารีน่า: node --test tests/arena.test.js
const test = require('node:test'), A = require('node:assert'), Core = require('../game/core.js'), { DATA, Game, cleanSave } = Core, { Arena, bot, snapOf, cleanSnap } = require('../game/arena.js');
const D = DATA.arena, ids = Object.keys(DATA.heroes), hero = (star = 1, lv = 1) => ({ lv, star, dup: 0 });
const snap = (team, star = 1, runes = []) => ({ name: 'x', pts: 900, team, heroes: Object.fromEntries(team.map(id => [id, { star }])), runes });
const T = ['pan', 'suriyan', 'chandra', 'chloris'], NOW = Date.parse('2026-12-25T05:00:00Z');
const player = more => { const g = new Game({ heroes: Object.fromEntries(T.map(id => [id, hero(3, 50)])), team: T, best: 30, stage: 30, ...more }, () => .5); return g; };
test('ผลเหมือนเดิมทุกครั้งที่ seed เท่าเดิม และจบเสมอ ทุกตัวสู้ได้ทั้งร่างปกติและอเวค', () => {
  for (const star of [1, 12]) for (let i = 0; i < ids.length; i++) {
    const a = [0, 1, 2, 3].map(k => ids[(i + k) % ids.length]), b = [5, 6, 7, 8].map(k => ids[(i + k) % ids.length]), x = new Arena(snap(a, star), snap(b, star), i), y = new Arena(snap(a, star), snap(b, star), i);
    A.equal(x.run(), y.run()); A.equal(x.t, y.t); A.ok(x.t <= D.limit + .1); for (const u of [...x.me.units, ...x.foe.units]) A.ok(Number.isFinite(u.hp) && u.hp <= u.max && Number.isFinite(u.x));
  }
});
test('เล่นภาพทีละเฟรมได้ผลเท่ากับที่คิดไว้ก่อน', () => { const f = bot(1000, 3), a = new Arena(snap(T, 4), f, 77), b = new Arena(snap(T, 4), f, 77); a.run(); while (!b.result) b.tick(.0167 + Math.random() * .08); A.equal(a.result, b.result); A.equal(a.t, b.t); });
test('ดาว รูน และธาตุมีผล แต่เลเวลกับสมบัติไม่มีผล', () => {
  const rate = (a, b) => { let n = 0; for (let i = 0; i < 40; i++) n += new Arena(a, b, i * 9 + 1).run(); return n; };
  A.ok(rate(snap(T, 6), snap(T, 1)) >= 38); A.ok(rate(snap(T, 1), snap(T, 6)) <= 2); const even = rate(snap(T, 3), snap(T, 3)); A.ok(even > 8 && even < 32, String(even));
  const r = T.flatMap(by => DATA.runes.slots.map((c, at) => ({ id: 1, set: 'rage', c, star: 6, lv: 9, sub: [], by, at }))); A.ok(rate(snap(T, 3, r), snap(T, 3)) >= 36);
  const g = player(); A.deepEqual(snapOf(g.s, T).heroes.pan, { star: 3 }); const p = new Arena(snapOf(g.s, T), snap(T), 1).me.stat('pan').hp; g.s.heroes.pan.lv = 900; g.s.relics.lotus = 50; A.equal(new Arena(snapOf(g.s, T), snap(T), 1).me.stat('pan').hp, p);
});
test('แผง DPS: ดาเมจที่ฝั่งหนึ่งทำ = ที่อีกฝั่งรับ และนับเวลาตามการปะทะ', () => {
  { // มึนในอารีน่า: หยุดเต็มเวลา นับเวลาครั้งเดียว และดีบัฟเดิมยังหมดตามเวลา
    const q = new Arena(snap(['hypnos', 'triton'], 4), snap(T, 4), 3); while (!q.t) q.step(); const m = q.me.mons[0], u = m.u; q.me.stun(m, 1.5); A.ok(u.stunT === 1.5 && u.stunCd > 6); u.vuln = .1; u.vulnT = 1;
    const x = u.x; for (let i = 0; i < 30; i++) q.step(); A.ok(Math.abs(u.stunT - .5) < .05, `${u.stunT}`); A.ok(Math.abs(u.vulnT) < .05); A.equal(u.x, x); A.equal(u.act, null);
  }
  const f = new Arena(snap(T, 4), snap(['hypnos', 'triton', 'nyx', 'thetis'], 4), 8); f.run(); const a = f.me.meterSum(), b = f.foe.meterSum();
  A.ok(a.out > 0 && b.out > 0); A.ok(Math.abs(a.out - b.in) < 1e-6 * a.out); A.ok(Math.abs(b.out - a.in) < 1e-6 * b.out); A.equal(a.t, f.t); A.ok(Math.abs(a.dps - a.out / f.t) < 1e-6); A.deepEqual(a.rows.map(r => r.id).sort(), T.slice().sort()); A.ok(a.heal > 0);
});
test('ยั่วยุดึงเป้า และอัลติไม่ออกซ้อนกัน', () => {
  const f = new Arena(snap(T), snap(T), 5); while (f.t < 1) f.step(); f.foe.units[2].tauntT = 3; A.equal(f.me.nearest().id, f.foe.units[2].id); f.foe.units[2].tauntT = 0; A.equal(f.me.nearest().id, f.foe.units[0].id);
  const at = []; while (!f.result) { f.step(); for (const s of [f.me, f.foe]) { for (const e of s.ev) if (e.type === 'skill') at.push(f.t); s.ev.length = 0; } } A.ok(at.length > 3); for (let i = 1; i < at.length; i++) A.ok(at[i] - at[i - 1] > D.ultGap - .05);
});
test('เฮราคลีสลุกเองไฟต์ละครั้ง ทั้งสองฝั่ง', () => {
  for (const star of [1, 12]) { const f = new Arena(snap(['heracles', 'suriyan'], star), snap(['heracles', 'chandra'], star), 4); f.run(); const P = DATA.heroes.heracles.skills.passive; let n = 0;
    const g = new Arena(snap(['heracles', 'suriyan'], star), snap(['heracles', 'chandra'], star), 4); while (!g.t) g.step(); for (const [s, o] of [[g.me, g.foe], [g.foe, g.me]]) { const u = s.units[0], m = o.mons[0]; s.ev.length = 0; o.hit(m, u.max * 99, {}); A.ok(!u.dead && u.hp >= u.max * (star > 9 ? P.awake.rise : P.rise) - 1e-9); A.ok(s.ev.some(e => e.type === 'rise' && e.x === u.x)); o.hit(m, u.max * 99, {}); A.ok(u.dead); n++; } A.equal(n, 2); A.equal(f.result, new Arena(f.me.snap, f.foe.snap, 4).run() ? 'win' : 'lose'); }
});
test('ปรับสมดุลรายตัว: มีค่าครบทุกฮีโร่ เปลี่ยนตามอเวค และไม่กระทบนอกอารีน่า', () => {
  A.deepEqual(Object.keys(D.tune).sort(), [...ids, ...Object.keys(DATA.ur), ...Object.keys(DATA.soon)].sort()); for (const v of Object.values(D.tune)) A.ok(v.length === 2 && v.every(k => k >= .5 && k <= 2));
  for (const [star, z] of [[9, 0], [10, 1]]) { const f = new Arena(snap(T, star), snap(T, star), 1).me, g = new Game({ heroes: Object.fromEntries(T.map(id => [id, hero(star)])), team: T }); for (const id of T) { A.ok(Math.abs(f.stat(id).atk / g.stat(id).atk * g.redMul(id) - D.tune[id][z]) < 1e-9); A.ok(Math.abs(f.stat(id).hp / g.stat(id).hp * g.redMul(id) - D.hp * D.tune[id][z]) < 1e-9); } }
});
test('ข้อมูลทีมจากคนอื่นถูกล้างก่อนใช้', () => {
  for (const o of [null, 5, {}, { team: 'x' }, { team: ['zzz', '__proto__'] }]) A.equal(cleanSnap(o), null);
  const s = cleanSnap({ name: '<img src=x>', team: ['pan', 'pan', 'x', 'nyx'], heroes: { pan: { star: 999 }, nyx: null }, runes: [{ id: 1, set: 'x' }, { id: 2, set: 'rage', c: 'red', star: 99, lv: 99, by: 'pan', at: 0 }], pts: 'a', id: 'u1' });
  A.deepEqual(s.team, ['pan', 'nyx']); A.ok(!/[<>]/.test(s.name)); A.equal(s.heroes.pan.star, DATA.maxStar); A.equal(s.heroes.nyx.star, 1); A.equal(s.runes.length, 1); A.equal(s.runes[0].star, 6); A.equal(s.pts, D.pts); A.equal(s.id, 'u1'); new Arena(s, s, 1).run();
});
test('คู่ซ้อม: ใช้ได้ทุกคะแนน และยากขึ้นตามคะแนน', () => { for (let p = D.floor; p < 2600; p += 150) for (let i = 0; i < 8; i++) { const b = bot(p, i * 13); A.deepEqual(b, bot(p, i * 13)); A.ok(b.team.length >= 3 && new Set(b.team).size === b.team.length); A.ok(cleanSnap(b)); A.deepEqual(cleanSnap(b).heroes, b.heroes); A.equal(cleanSnap(b).runes.length, b.runes.length); } });
test('สิทธิ์ต่อวัน คะแนน เหรียญ และรางวัลจบสัปดาห์', () => {
  const g = player(), gem = g.s.gems; A.equal(new Game({ heroes: { pan: hero() }, best: 10 }).arenaOpen(), false); A.ok(g.arenaOpen()); A.equal(g.arenaLeft(NOW), D.cap);
  for (let i = 0; i < D.cap; i++) { A.ok(g.arenaDone('ก', i < 3, 900, undefined, NOW)); if (i === 2) A.ok(g.s.arena.pts > 900); } A.equal(g.arenaDone('ก', true, 900, undefined, NOW), null); A.equal(g.s.gems, gem + 3 * D.win.gems + (D.cap - 3) * D.lose.gems); A.equal(g.s.arena.coin, 3 * D.win.coin + (D.cap - 3) * D.lose.coin); A.equal(g.s.arena.win, 3);
  const H = D.every * 1000; A.equal(g.arenaLeft(NOW + H - 1), 0); A.equal(g.arenaWait(NOW + H - 1000), 1); A.equal(g.arenaLeft(NOW + H), 1); A.equal(g.arenaLeft(NOW + 2.5 * H), 2); A.equal(g.arenaWait(NOW + 2.5 * H), D.every / 2); A.equal(g.arenaLeft(NOW + 3 * H), 3); // คืนชั่วโมงละ 1 เศษเวลาไม่หาย
  g.arenaSync({ pts: 1000, n: 4, wait: 60, win: 3, lose: 2 }, NOW + 3 * H); A.equal(g.arenaLeft(NOW + 3 * H), D.cap - 4); A.equal(g.arenaWait(NOW + 3 * H), 60); A.equal(g.arenaLeft(NOW + 3 * H + 6e4), D.cap - 3);
  A.equal(g.arenaLeft(NOW + 864e5), D.cap); A.equal(g.arenaWait(NOW + 864e5), 0); g.s.arena.pts = 1200; g.s.arena.coin = 0; g.arenaBox(NOW + 3 * 864e5); A.deepEqual(g.arenaWon, { coin: D.tiers[2].coin, gems: D.tiers[2].gems, tier: 'โกลด์' }); A.equal(g.s.arena.coin, D.tiers[2].coin); A.equal(g.s.arena.pts, 1050); A.equal(g.s.arena.win, 0);
  g.arenaWon = null; g.arenaBox(NOW + 10 * 864e5); A.equal(g.arenaWon, null); // ไม่ได้สู้เลย ไม่ได้รางวัล
  const low = player(); for (let d = 0; d < 9; d++) for (let i = 0; i < 5; i++) low.arenaDone('ก', false, 800, undefined, NOW + d * 864e5); A.ok(low.s.arena.pts >= D.floor);
  A.deepEqual(Core.arenaDay(Date.parse('2026-12-27T16:00:00Z')), { day: '2026-12-28', week: '2026-12-28' }); A.equal(Core.arenaDay(Date.parse('2026-12-27T15:59:00Z')).week, '2026-12-21');
});
test('ร้านเหรียญ: จำกัดต่อสัปดาห์ ของเข้าจริง และไม่เสียเหรียญเมื่อเต็ม', () => {
  const g = player(), s = g.s; s.arena.coin = 5000; s.runes.keys = 0; s.runes.keyT = NOW; const n = s.runes.list.length, S = D.shop; for (let i = 1; i <= S.rune.max; i++) { A.equal(g.arenaBuy('rune', NOW).rune.star, 6); A.equal(s.runes.list.length, n + i); } A.equal(g.arenaBuy('rune', NOW), null);
  g.arenaBuy('soul', NOW); A.equal(s.mats.soul, S.soul.n); for (const k of ['soul', 'stone']) A.ok(S[k].name.includes(` ${S[k].n} `)); g.arenaBuy('keys', NOW); A.equal(s.runes.keys, 1); g.arenaBuy('stone', NOW); A.equal(s.runes.stone, S.stone.n); A.ok(g.arenaBuy('gold', NOW).gold > 0); A.equal(s.arena.coin, 5000 - S.rune.max * S.rune.cost - S.soul.cost - S.keys.cost - S.stone.cost - S.gold.cost);
  s.runes.keys = DATA.dungeon.keyCap; A.ok(g.arenaBuy('keys', NOW)); A.equal(g.keys('rune', NOW), DATA.dungeon.keyCap + 1); s.arena.coin = 0; A.equal(g.arenaBuy('gold', NOW), null); A.equal(g.arenaBuy('zzz', NOW), null);
});
test('เซฟ: ไปกลับไม่เพี้ยน เซฟเก่าไม่มีช่องอารีน่าก็เล่นได้ และทีมตั้งรับ', () => {
  const g = player(); g.arenaDone('ชื่อ', true, 900, undefined, NOW); A.ok(g.setArenaTeam(['pan', 'chloris'])); A.ok(!g.setArenaTeam(['nyx'])); A.ok(!g.setArenaTeam([])); const j = JSON.parse(JSON.stringify(g.s)); A.deepEqual(cleanSave(j).arena, j.arena);
  delete j.arena; A.deepEqual(new Game(j).s.arena, Core.newSave().arena); A.deepEqual(cleanSave(j).arena, Core.newSave().arena); A.deepEqual(new Game(j).arenaTeam(), T); A.equal(Core.applyOps(j, { add: { 'arena.coin': 70 } }).save.arena.coin, 70);
});
test('เซิร์ฟเวอร์คิดผล: รับแค่คู่กับทีม ข้อมูลผิดไม่ถึงฐานข้อมูล ผลตรงกับ Arena', async () => {
  const { duel } = await import('../supabase/functions/arena/duel.mjs'), log = [], key = '11111111-1111-4111-8111-111111111111', me = snap(T, 4), ok = { db: 'indiz2', token: 't', key, bot: 7, team: T };
  const rpc = async (fn, b) => { log.push([fn, b]); return fn.endsWith('open') ? { match: key, seed: 77, n: 1, me, bot: 7, foe_pts: 1000 } : { win: b.win, pts: 920, delta: 20 }; }, go = b => duel({ rpc, game: async () => ({ Core, Arena: require('../game/arena.js') }) }, b);
  const r = await go({ ...ok, win: true, pts: 5000 }); A.deepEqual(log.map(l => l[0]), ['indiz2_arena_open', 'indiz2_arena_end']); A.deepEqual(Object.keys(log[0][1]).sort(), ['bot', 'foe', 'key', 'team', 'token']);
  A.equal(r.win, new Arena(cleanSnap(me), bot(1000, 7), 77).run()); A.equal(r.win, new Arena(cleanSnap(JSON.parse(JSON.stringify(r.me))), cleanSnap(JSON.parse(JSON.stringify(r.foe))), r.seed).run()); // เครื่องผู้เล่นเล่นภาพจากข้อมูลนี้ได้ผลเดียวกัน
  log.length = 0; for (const b of [{ ...ok, db: 'public' }, { ...ok, token: 5 }, { ...ok, key: 'x' }, { ...ok, bot: -1 }, { ...ok, bot: null }, { ...ok, foe: key }, { ...ok, bot: null, foe: 'x' }, { ...ok, team: [] }, { ...ok, team: 'pan' }, { ...ok, team: [{}] }]) await A.rejects(go(b), { code: 400 }); A.equal(log.length, 0);
});
test('โหลดกติกาจากเว็บ: จำไว้ ถามเวอร์ชันใหม่เมื่อครบเวลา เว็บล่มใช้ของเดิม', async () => {
  const { loader } = await import('../supabase/functions/arena/duel.mjs'), fs = require('fs'), seen = []; let t = 0, v = 'a', down = false;
  const get = async u => { seen.push(u); if (down) throw new Error('ล่ม'); const f = u.slice(2).split('?')[0]; return { ok: true, text: async () => f === 'version.txt' ? v : fs.readFileSync(require('path').join(__dirname, '../game', f), 'utf8') }; }, L = loader('W/', get, () => t, 100);
  const [a, b] = await Promise.all([L(), L()]); A.equal(a, b); A.equal(seen.length, 4); A.equal(typeof a.Arena.cleanSnap, 'function'); A.equal(typeof a.Raid.Raid, 'function'); await L(); A.equal(seen.length, 4);
  t = 200; A.equal(await L(), a); A.equal(seen.length, 5); t = 400; v = 'b'; A.notEqual(await L(), a); A.equal(seen.length, 9); t = 600; down = true; A.ok(await L()); await A.rejects(loader('W/', get, () => t)());
});
test('คู่ให้เลือก 6 คน ตัวเลขตรงกับ arena.sql และ AI ไม่หยิบคนเดิมซ้ำในรอบเดียว', async t => {
  const A1 = DATA.arena, q = require('fs').readFileSync(require('path').join(__dirname, '../supabase/arena.sql'), 'utf8'); A.equal(A1.bots.length, A1.foes); A.ok(q.includes(`random() limit ${A1.foes}) q;`)); A.ok(q.includes(`random() limit ${A1.pool}) n `)); A.ok(A1.pool >= A1.foes * 2, 'กดเปลี่ยนคู่แล้วได้คนใหม่ครบชุด'); A.ok(q.includes(`unnest(array[${A1.bots.join(', ')}]) d`));
  const was = Core.clock; t.after(() => { Core.clock = was; }); const { versus } = await import('../supabase/functions/ai-play/versus.mjs'), Raid = require('../game/raid.js'), team = ['suriyan', 'pan'], hit = [], err = [];
  const save = cleanSave({ v: 1, eco: 2, best: 40, stage: 40, name: 'AI', heroes: Object.fromEntries(team.map(id => [id, { lv: 50, star: 4, dup: 0 }])), team, teams: [team, [], []] }), foe = id => ({ ...bot(900, 5), bot: undefined, id, name: id });
  await versus({ Core, Arena: { Arena, bot, snapOf, cleanSnap }, Raid }, { save, now: Date.parse('2026-12-28T05:00:00Z'), style: 'arena', rnd: () => 0, log: e => err.push(e), call: async (fn, b) => { if (fn === 'arena') return { pts: 900, n: 0, wait: 0, win: 0, lose: 0, foes: [foe('x'), foe('y')] }; if (fn === 'arena_fight') { hit.push(b.foe); return { match: 'm', seed: 1 }; } if (fn === 'arena_end') return { pts: 900, delta: 0 }; throw new Error('บอสโลก'); } });
  A.deepEqual(hit, ['x', 'y', null], 'หมดคนจริงแล้วจึงเป็นคู่ซ้อม'); A.equal(err.filter(e => e.message !== 'บอสโลก').length, 0);
});
test('เลขบนจออารีน่าคูณเฉพาะตอนแสดง ไม่แตะผลการสู้', () => {
  const src = require('fs').readFileSync(require('path').join(__dirname, '../game/arena_ui.js'), 'utf8'), sim = require('fs').readFileSync(require('path').join(__dirname, '../game/arena.js'), 'utf8');
  A.ok(D.shown >= 1000); A.ok(!/\bshown\b/.test(sim)); A.match(src, /NUMS\[e\.type\] \? \{ \.\.\.e, v: big\(e\.v\) \}/); A.match(src, /fmt\(big\(o\.dps\)\)/); A.match(src, /fmt\(big\(v\)\)/);
});
