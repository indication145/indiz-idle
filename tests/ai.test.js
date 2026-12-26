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
  const call = async (fn, b) => { seen.push(fn); if (fn === 'arena') { if (down) throw new Error('ล่ม'); return { pts, n, win: 0, lose: 0, foes: [{ ...libs.Arena.bot(900, 5), bot: undefined, id: 'x', name: 'คู่' }] }; } if (fn === 'arena_fight') { n++; A.equal(b.foe, 'x'); return { match: 'm', seed: n }; } if (fn === 'arena_end') { A.equal(typeof b.win, 'boolean'); return { pts: pts += 10, delta: 10 }; }
    if (fn === 'raid_fight') { rn++; return { match: 'r', seed: rn }; } if (fn === 'raid_end') { A.ok(b.dmg > 0 && b.dmg < Core.DATA.raid.cap); dmg += b.dmg; } return { week, max: 1e6, total: dmg, n: rn, dmg, best: dmg, prev: null }; };
  const go = async () => { save = await versus(libs, { save, now, call }); };
  await go(); A.deepEqual([save.arena.n, save.arena.pts, save.raid.n, save.raid.dmg], [1, 910, 1, dmg]); A.ok(save.raid.mine > 0, 'รับรางวัลบอสแล้ว');
  for (let i = 0; i < 5; i++) await go(); A.deepEqual([n, rn], [5, 3], 'ไม่เกินสิทธิ์ต่อวัน'); down = true; seen.length = 0; await go(); A.ok(seen.includes('raid'));
  save.best = save.stage = 5; seen.length = 0; await go(); A.equal(seen.length, 0, 'ด่านไม่ถึงไม่เรียก');
});
