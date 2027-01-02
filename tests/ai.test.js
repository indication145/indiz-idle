// สมองผู้เล่น AI (supabase/functions/ai-play/play.mjs) ต้องเล่นกับ core.js ปัจจุบันได้ แก้ระบบเกมแล้วเทสต์นี้พัง = AI บนเซิร์ฟเวอร์พัง
const test = require('node:test'), A = require('node:assert'), Core = require('../game/core.js');
test('AI เล่นต่อจากเซฟเดิมได้ ด่านไม่ถอย เซฟสะอาด และรับจดหมายครั้งเดียว', async t => {
  const was = Core.clock; t.after(() => { Core.clock = was; }); const { play } = await import('../supabase/functions/ai-play/play.mjs'); let x = 7, now = Date.parse('2026-12-27T05:00:00Z'), save = null, best = 0; const rnd = () => (x = x * 16807 % 2147483647) / 2147483647, mail = [{ id: 5, ops: { add: { ticket: 1 } } }];
  for (let i = 0; i < 8; i++) { save = play(Core, { save, mail, name: 'AI ทดสอบ', min: 5, now, rnd }); A.ok(save.best >= best); best = save.best; now += i === 3 ? 864e5 : 3e5; A.deepEqual(Core.cleanSave(JSON.parse(JSON.stringify(save))), save); }
  A.equal(save.name, 'AI ทดสอบ'); A.ok(best > 10, 'ผ่านบทแรก'); A.equal(save.mail.filter(i => i === 5).length, 1); A.equal(save.checkin.n, 2); A.equal(save.last, now - 3e5); A.ok(save.team.length && JSON.stringify(save).length < 3e5);
});
test('AI บุกอารีน่าและตีบอสโลกรอบละครั้งจนครบสิทธิ์ อันหนึ่งล่มอีกอันยังเล่นได้', async t => {
  const was = Core.clock; t.after(() => { Core.clock = was; }); const { versus } = await import('../supabase/functions/ai-play/versus.mjs'), libs = { Core, Arena: require('../game/arena.js'), Raid: require('../game/raid.js') };
  const now = Date.parse('2026-12-28T05:00:00Z'), week = Core.arenaDay(now).week, team = ['suriyan', 'tharawadi', 'chandra', 'phana'], heroes = Object.fromEntries(team.map(id => [id, { lv: 50, star: 10, dup: 0 }])); let save = Core.cleanSave({ v: 1, best: 40, stage: 40, name: 'AI ทดสอบ', heroes, team, teams: [team, [], []] }), n = 0, rn = 0, dmg = 0, pts = 900, down = false; const seen = [];
  const call = async (fn, b) => { seen.push(fn); if (fn === 'arena') { if (down) throw new Error('ล่ม'); return { pts, n, wait: 3600, win: 0, lose: 0, foes: [{ ...libs.Arena.bot(900, 5), bot: undefined, id: 'x', name: 'คู่' }] }; } if (fn === 'arena_fight') { n++; A.equal(b.foe, 'x'); return { match: 'm', seed: n }; } if (fn === 'arena_end') { A.equal(typeof b.win, 'boolean'); return { pts: pts += 10, delta: 10 }; }
    if (fn === 'raid_fight') { rn++; return { match: 'r', seed: rn }; } if (fn === 'raid_end') { A.ok(b.dmg > 0 && b.dmg < Core.DATA.raid.cap); dmg += b.dmg; } return { week, max: 1e6, total: dmg, n: rn, dmg, best: dmg, prev: null }; };
  const go = async () => { save = await versus(libs, { save, now, call }); };
  await go(); A.deepEqual([save.arena.n, save.arena.pts, save.raid.n, save.raid.dmg], [1, 910, 1, dmg]); A.ok(save.raid.mine > 0, 'รับรางวัลบอสแล้ว');
  for (let i = 0; i < 12; i++) await go(); A.deepEqual([n, rn], [Core.DATA.arena.cap, 3], 'ไม่เกินสิทธิ์'); down = true; seen.length = 0; await go(); A.ok(seen.includes('raid'));
  save.best = save.stage = 5; seen.length = 0; await go(); A.equal(seen.length, 0, 'ด่านไม่ถึงไม่เรียก');
});
test('AI เซิร์ฟเวอร์ 2: 10 ตัว ครบ 10 สไตล์ เล่นวันละ 13-18 ชั่วโมง ไม่ข้ามเที่ยงคืน และ ai2.sql ตรงกับต้นทาง', async () => {
  const { STYLES, BASE } = await import('../supabase/functions/ai-play/play.mjs'), { AI, makeAi, read } = require('../supabase/make_server2.js'), H = Core.DATA.heroes, q = read('ai2.sql');
  A.equal(q, makeAi(), 'รัน node supabase/make_server2.js ใหม่'); A.doesNotMatch(q, /\bindiz[._]|schema indiz\b/, 'ไม่แตะเซิร์ฟเวอร์ 1'); A.equal(new Set(AI.map(a => a[0])).size, 10); A.deepEqual(AI.map(a => a[1]).sort(), Object.keys(STYLES).sort());
  for (const [n, , plays] of AI) { A.match(n, /^AI /); A.equal(Core.cleanName(n), n); const h = plays.reduce((a, p) => a + p[1], 0) / 60; A.ok(h >= 13 && h <= 18, n); A.ok(plays.every(p => p[0] + p[1] + 40 <= 1440), n); }
  for (const s of Object.values(STYLES)) { A.ok(Object.keys(s).every(k => k in BASE)); A.ok((s.fav || []).every(id => H[id])); A.ok(!s.banner || Core.DATA.banners[s.banner]); A.ok((s.buy || []).every(k => Core.DATA.arena.shop[k])); }
});
test('ทุกสไตล์เล่นได้จริงและต่างกัน', async t => {
  const was = Core.clock; t.after(() => { Core.clock = was; }); const { play, STYLES } = await import('../supabase/functions/ai-play/play.mjs'), r = {};
  for (const style of Object.keys(STYLES)) { let x = 7, now = Date.parse('2026-12-27T05:00:00Z'), save = null; const rnd = () => (x = x * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 4; i++) { save = play(Core, { save, name: 'AI ทดสอบ', min: 5, now, rnd, style }); now += 3e5; } A.ok(save.best > 10, style); A.deepEqual(Core.cleanSave(JSON.parse(JSON.stringify(save))), save, style); r[style] = save; }
  A.equal(r.stage.tower, 0); A.equal(r.chill.tower, 0); A.ok(r.tower.tower > 0); A.ok(r.water.team.every(id => Core.DATA.heroes[id].kind === 'water' || !Object.keys(r.water.heroes).some(k => Core.DATA.heroes[k].kind === 'water' && !r.water.team.includes(k)))); A.ok(r.raid.teams[2].length); A.ok(new Set(Object.values(r).map(s => s.team.join())).size >= 5, 'ทีมไม่ซ้ำกันหมด');
});
test('AI เล่นด้วยความเร็วสูงสุดตามสิทธิ์: ปกติ x2 พรีเมียม+ x3', async t => {
  const was = Core.clock; t.after(() => { Core.clock = was; }); const { play } = await import('../supabase/functions/ai-play/play.mjs'), now = Date.parse('2026-12-27T05:00:00Z'), r = {};
  const go = mail => { let x = 7, save = null; for (let i = 0; i < 2; i++) save = play(Core, { save, mail, name: 'AI ทดสอบ', min: 5, now: now + i * 3e5, rnd: () => (x = x * 16807 % 2147483647) / 2147483647 }); return save; };
  r.free = go([]); r.plus = go([{ id: 5, ops: { add: { plus: 30 } }, kind: 'sorry', title: 'x', note: '' }]);
  A.equal(r.free.speed, Core.DATA.speed.free); A.equal(r.plus.speed, Core.DATA.speed.plus); A.ok(r.plus.shop.plus > now); A.ok(r.plus.kills > r.free.kills * 1.2, `${r.plus.kills} ${r.free.kills}`);
});
test('AI ลงเขาวงกตเองตามสิทธิ์ 3 รอบต่อสัปดาห์ รับรางวัลขั้นละครั้ง เล่นต่อข้ามรอบได้ และสัปดาห์ใหม่ได้สิทธิ์ใหม่', async t => {
  const was = Core.clock; t.after(() => { Core.clock = was; }); const { play, STYLES, BASE } = await import('../supabase/functions/ai-play/play.mjs'), M = Core.DATA.maze; let x = 7, now = Date.parse('2027-01-04T05:00:00Z'), held = 0;
  for (const S of Object.values(STYLES)) A.ok((S.todo || BASE.todo).includes('maze'), 'ทุกสไตล์ลงเขาวงกต');
  const ids = ['hephaestus', 'suriyan', 'circe', 'chloris', 'pan', 'triton', 'chandra', 'thetis'], heroes = Object.fromEntries(ids.map(id => [id, { lv: 300, star: 9, dup: 0 }])); let save = Core.cleanSave({ ...Core.newSave(), eco: 2, best: 120, stage: 120, name: 'AI ทดสอบ', heroes, team: ids.slice(0, 4), teams: [ids.slice(0, 4), [], []] });
  const go = () => { save = play(Core, { save, name: 'AI ทดสอบ', min: 1, now, rnd: () => (x = x * 16807 % 2147483647) / 2147483647 }); A.deepEqual(Core.cleanSave(JSON.parse(JSON.stringify(save))), save); A.ok(save.maze.n <= M.runs); A.equal(new Set(save.maze.got).size, save.maze.got.length); held += +!!save.maze.run; now += 3e5; };
  for (let i = 0; i < 150 && !(save.maze.n === M.runs && !save.maze.run); i++) go(); A.equal(save.maze.n, M.runs); A.equal(save.maze.run, null); A.ok(save.maze.got.length, 'รับรางวัลแล้ว'); A.ok(held, 'มีรอบที่ค้างแล้วเล่นต่อ');
  const g = new Core.Game(JSON.parse(JSON.stringify(save))), w = save.maze.week; A.equal(g.mazeDue(), 0, 'ไม่มีรางวัลค้าง'); now += 7 * 864e5; for (let i = 0; i < 20 && (save.maze.week === w || !save.maze.n); i++) go(); A.notEqual(save.maze.week, w); A.ok(save.maze.n >= 1);
});
