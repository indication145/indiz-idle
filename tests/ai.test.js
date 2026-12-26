// สมองผู้เล่น AI (supabase/functions/ai-play/play.mjs) ต้องเล่นกับ core.js ปัจจุบันได้ แก้ระบบเกมแล้วเทสต์นี้พัง = AI บนเซิร์ฟเวอร์พัง
const test = require('node:test'), A = require('node:assert'), Core = require('../game/core.js');
test('AI เล่นต่อจากเซฟเดิมได้ ด่านไม่ถอย เซฟสะอาด และรับจดหมายครั้งเดียว', async t => {
  const was = Core.clock; t.after(() => { Core.clock = was; }); const { play } = await import('../supabase/functions/ai-play/play.mjs'); let x = 7, now = Date.parse('2026-12-27T05:00:00Z'), save = null, best = 0; const rnd = () => (x = x * 16807 % 2147483647) / 2147483647, mail = [{ id: 5, ops: { add: { ticket: 1 } } }];
  for (let i = 0; i < 8; i++) { save = play(Core, { save, mail, name: 'AI ทดสอบ', min: 5, now, rnd }); A.ok(save.best >= best); best = save.best; now += i === 3 ? 864e5 : 3e5; A.deepEqual(Core.cleanSave(JSON.parse(JSON.stringify(save))), save); }
  A.equal(save.name, 'AI ทดสอบ'); A.ok(best > 10, 'ผ่านบทแรก'); A.equal(save.mail.filter(i => i === 5).length, 1); A.equal(save.checkin.n, 2); A.equal(save.last, now - 3e5); A.ok(save.team.length && JSON.stringify(save).length < 3e5);
});
