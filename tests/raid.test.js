// ทดสอบบอสโลก: node --test tests/raid.test.js
const test = require('node:test'), A = require('node:assert'), fs = require('fs'), path = require('path'), Core = require('../game/core.js'), { DATA, Game, cleanSave } = Core, { Raid, SKILL } = require('../game/raid.js'), { snapOf } = require('../game/arena.js');
const R = DATA.raid, ids = Object.keys(DATA.heroes), T = ['pan', 'suriyan', 'chandra', 'chloris'], NOW = Date.parse('2026-12-23T05:00:00Z'), DAY = 864e5;
const snap = (team, star = 6) => ({ name: 'x', pts: 900, team, heroes: Object.fromEntries(team.map(id => [id, { star }])), runes: [] });
const player = more => new Game({ heroes: Object.fromEntries(T.map(id => [id, { lv: 50, star: 6, dup: 0 }])), team: T, best: 40, stage: 40, ...more }, () => .5);
const log = (team, star, seed = 3, n = 1e9) => { const f = new Raid(snap(team, star), 'leaf', seed), l = []; while (!f.result && f.t < n) { f.step(); for (const e of f.me.ev) l.push({ ...e, now: f.t }); f.me.ev.length = 0; } return [f, l]; };
test('ผลเหมือนเดิมเมื่อ seed เท่าเดิม ทุกฮีโร่สู้ได้ทุกร่าง และเล่นทีละเฟรมได้ผลเท่ากัน', () => {
  for (const star of [1, 12]) for (let i = 0; i < ids.length; i++) {
    const t = [0, 1, 2, 3].map(k => ids[(i + k) % ids.length]), x = new Raid(snap(t, star), 'fire', i), y = new Raid(snap(t, star), 'fire', i), v = x.run(); while (!y.result) y.tick(.01 + i % 7 * .01);
    A.equal(v, Math.round(y.total)); A.ok(v > 0 && Number.isFinite(v)); A.ok(x.t <= R.time + .1); for (const u of x.me.units) A.ok(Number.isFinite(u.hp) && u.hp <= u.max + 1e-6);
  }
});
test('บอสร่ายครบทุกสกิลใส่ผู้เล่น เตือนก่อนเสมอ และท่าพิพากษาออกเฉพาะช่วงพิโรธ', () => {
  const [, l] = log(['hephaestus', 'pan', 'chloris', 'selene'], 15), cast = l.filter(e => e.type === 'raidcast'), hit = l.filter(e => e.type === 'raidhit'); A.deepEqual([...new Set(cast.map(e => e.k))].sort(), Object.keys(SKILL).sort());
  for (const h of hit) { const c = cast.filter(e => e.k === h.k && e.now < h.now).pop(); A.ok(h.now - c.now > c.wind - .1); } A.ok(cast.filter(e => e.k === 'judge').every(e => e.now >= R.rage)); A.ok(l.some(e => e.type === 'rage'));
});
test('ผลของแต่ละสกิล', () => {
  const at = k => { const f = new Raid(snap(T), 'leaf', 1); while (f.t < .5) f.step(); f.next = 99; f.boss.cd = 99; for (const u of f.me.units) { u.hp = u.max = 1e5; u.shield = 0; } return [f, f.me, f.boss, u => SKILL[k].hit(f.me, f.boss, u || SKILL[k].aim(f.me))]; };
  { const [, g, , go] = at('scythe'); go(); A.ok(g.units.every(u => u.hp < u.max)); }
  { const [f, g, , go] = at('chain'), u = g.units[1], w = g.units[2]; w.shield = 1e9; go([u, w]); A.ok(u.stunT > 0 && !(w.stunT > 0)); u.gauge = u.ult = 1e9; const x = u.x; f.step(); A.equal(u.act, null); A.equal(u.x, x); while (u.stunT > 0) f.step(); }
  { const [, g, , go] = at('orb'); g.units[2].dealt = 1e9; go(); A.ok(g.units[2].weakT > 0 && g.units[2].hp < g.units[2].max); A.ok(g.units.filter(u => u.weakT > 0).length === 1);
    const tot = w => { const f = new Raid(snap(T), 'leaf', 1); f.me.begin(); f.me.phase = 'fight'; f.me.by = f.me.units[1]; if (w) Object.assign(f.me.by, { weakT: 5, weak: S.weak }); f.me.hit(f.boss, 1000); return f.total; }, S = R.skills.orb; A.ok(Math.abs(tot(1) / tot(0) - (1 - S.weak)) < 1e-9); }
  { const [f, g, b, go] = at('scales'); go(); A.ok(b.mirrorT > 0); g.phase = 'fight'; const u = g.by = g.units[1]; u.hp = 5; g.hit(b, 10); A.equal(u.hp, 1); u.hp = 1e5; g.hit(b, 10); A.equal(u.hp, 1e5); b.mirrorT = 0; u.mirrorT = 0; g.hit(b, 10); A.equal(u.hp, 1e5); g.by = null; A.ok(f.total > 0); }
  { const [, g, , go] = at('judge'); g.units[0].shield = 1e9; go(); A.equal(g.units[0].shield, 0); A.ok(g.units.every(u => u.hp < u.max)); }
});
test('ธาตุประจำสัปดาห์ ดาว มีผล เลเวลกับสมบัติไม่มีผล', () => {
  const avg = (t, star, el) => { let s = 0; for (let i = 0; i < 12; i++) s += new Raid(snap(t, star), el, i).run(); return s; }; A.ok(avg(T, 6, 'fire') > avg(T, 6, 'water')); A.ok(avg(T, 12, 'water') > avg(T, 3, 'water') * 2);
  const g = player(), a = new Raid(snapOf(g.s, T), 'fire', 1).run(); g.s.heroes.pan.lv = 900; g.s.relics.lotus = 50; A.equal(new Raid(snapOf(g.s, T), 'fire', 1).run(), a);
  A.equal(new Set([0, 7, 14, 21].map(d => Core.raidEl(new Date(NOW + d * DAY).toISOString().slice(0, 10)))).size, 4);
});
test('สิทธิ์ต่อวัน รางวัล และขึ้นสัปดาห์ใหม่', () => {
  A.equal(player({ best: R.need }).raidOpen(), false); const g = player(); A.ok(g.raidOpen()); A.equal(g.raidLeft(NOW), R.daily); A.equal(g.raidReady(NOW), 0); A.equal(g.raidClaim(NOW), null);
  for (let i = 0; i < R.daily; i++) A.ok(g.raidDone(9000, NOW)); A.equal(g.raidDone(9000, NOW), false); A.equal(g.s.raid.dmg, 27000); A.equal(g.raidLeft(NOW + DAY), R.daily); A.equal(g.raidReady(NOW), 2);
  g.s.raid.part = .5; const soul = g.mat('soul'), o = g.raidClaim(NOW); A.ok(o.gold > 0 && o.stone > 0); A.equal(o.mat[Core.raidEl(g.s.raid.week)], R.mine[1].seal); A.equal(g.raidClaim(NOW), null); A.equal(g.mat('soul'), soul + (R.team[1].soul || 0));
  g.s.raid.dmg = 9e4; g.raidBox(NOW + 7 * DAY); A.ok(g.raidWon.mat); A.equal(g.s.raid.dmg, 0); A.equal(g.s.raid.mine, 0); const w = g.s.raid.old; A.equal(w.team, 2); A.deepEqual(cleanSave(JSON.parse(JSON.stringify(g.s))).raid, g.s.raid);
  const t = g.s.ticket; A.ok(g.raidPrev(w.week, 0)); A.equal(g.s.ticket, t + R.team[3].ticket); A.equal(g.raidPrev(w.week, 0), null); // บอสล้มหลังเราเข้าดูครั้งสุดท้าย ได้ครั้งเดียว
  const n = player(); n.s.raid.part = 0; n.raidBox(NOW); n.s.raid.part = 0; A.equal(n.raidReady(NOW), 0); // ไม่ได้ร่วมตี ไม่ได้รางวัลรวม
  n.raidDone(1e12, NOW); A.equal(n.s.raid.dmg, R.cap);
});
test('เซฟแปลกปลอมถูกล้าง และตัวเลขใน SQL ตรงกับเกม', () => {
  const s = cleanSave({ ...Core.newSave(), heroes: { pan: { lv: 1, star: 1, dup: 0 } }, raid: { day: 5, n: 99, week: '<b>', dmg: -4, best: 'x', part: 9, mine: 99, team: -1, old: { week: 'x' } } }).raid; A.deepEqual(s, { day: '', n: R.daily, week: '', dmg: 0, best: 0, part: 1, mine: R.mine.length, team: 0, old: null });
  const q = fs.readFileSync(path.join(__dirname, '../supabase/raid.sql'), 'utf8'); for (const k of [`best <= ${R.need} `, `a.n >= ${R.daily} `, `greatest(${R.base},`, `least(${R.cap},`]) A.ok(q.includes(k), k);
  for (const k of ['enemies/bosses/nemesis', 'dungeons/nemesis', 'effects/nemesis_aura', 'effects/nscythe', 'effects/chain', 'effects/orb', 'effects/scales', 'effects/judge']) A.ok(fs.existsSync(path.join(__dirname, `../game/assets/${k}.webp`)), k);
  const src = fs.readFileSync(path.join(__dirname, '../game/raid.js'), 'utf8'); A.ok(!/Math\.random/.test(src));
});
test('เลขบนจอบอสโลกคูณเฉพาะตอนแสดง ค่าจริงไม่คูณ', () => {
  const read = f => fs.readFileSync(path.join(__dirname, '../game', f), 'utf8'), ui = read('raid_ui.js');
  A.ok(R.shown >= 1000); A.ok(!/\bshown\b/.test(read('raid.js'))); A.match(ui, /NUMS\[e\.type\] \? \{ \.\.\.e, v: e\.v \* R\.shown \}/);
  A.deepEqual([...ui.matchAll(/\bfmt\(([a-z.]+)/g)].map(m => m[1]).sort(), ['info.people', 'power', 'v'], 'ดาเมจและเลือดบอสต้องผ่าน big()');
});
test('เซิร์ฟเวอร์คิดดาเมจ: เครื่องผู้เล่นส่งได้แค่ทีม ผลตรงกับ Raid ส่งซ้ำได้ผลเดิม', async () => {
  const { strike } = await import('../supabase/functions/arena/duel.mjs'), Arena = require('../game/arena.js'), key = '11111111-1111-4111-8111-111111111111', me = snapOf(player().s, T.filter(id => player().s.heroes[id])), week = '2026-12-21', log = []; let done = null;
  const rpc = async (fn, b) => { log.push([fn, b]); return fn.endsWith('open') ? done ? { done } : { match: key, seed: 77, week, me: JSON.parse(JSON.stringify(me)) } : { week, total: b.dmg, n: 1, dmg: b.dmg, hit: b.dmg, match: key }; }, go = b => strike({ rpc, game: async () => ({ Core, Arena, Raid: require('../game/raid.js') }) }, b), ok = { db: 'indiz2', token: 't', key, team: me.team };
  const r = await go({ ...ok, dmg: 9e9, seed: 1, week: 'x' }); A.deepEqual(log.map(l => l[0]), ['indiz2_raid_open', 'indiz2_raid_end']); A.deepEqual(Object.keys(log[0][1]).sort(), ['key', 'team', 'token']);
  A.ok(r.hit > 0); A.equal(r.hit, new Raid(Arena.cleanSnap(JSON.parse(JSON.stringify(r.me))), Core.raidEl(r.week), r.seed).run(), 'ภาพในเครื่องได้เลขเดียวกัน'); A.equal(log[1][1].dmg, r.hit); A.equal(r.match, undefined);
  done = { week, total: 5, n: 1, dmg: 5, hit: 5, match: key }; log.length = 0; const d = await go(ok); A.equal(d.done, true); A.equal(d.hit, 5); A.equal(log.length, 1);
  log.length = 0; for (const b of [{ ...ok, db: 'public' }, { ...ok, token: 5 }, { ...ok, key: 'x' }, { ...ok, team: [] }, { ...ok, team: 'pan' }, { ...ok, team: [{}] }, { ...ok, team: [...T, 'nyx'] }]) await A.rejects(go(b), { code: 400 }); A.equal(log.length, 0);
  const ui = fs.readFileSync(path.join(__dirname, '../game/raid_ui.js'), 'utf8'); A.ok(!/Member\.raid\('(fight|end)/.test(ui)); A.ok(fs.readFileSync(path.join(__dirname, '../supabase/functions/arena/index.ts'), 'utf8').includes("body.sys === 'raid' ? strike : duel"));
});
