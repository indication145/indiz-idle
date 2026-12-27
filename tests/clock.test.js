// เวลาในเกมมาจากเซิร์ฟเวอร์: ปรับนาฬิกาเครื่องแล้วต้องไม่ได้ของเพิ่ม
const test = require('node:test'), A = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm'), Core = require('../game/core.js');
const src = f => fs.readFileSync(path.join(__dirname, '../game', f), 'utf8'), REAL = Date.UTC(2026, 11, 26, 5), DAY = 864e5;
// โหลด member.js ในหน้าเว็บจำลอง: host = ที่อยู่เว็บ, reply = คำตอบของเซิร์ฟเวอร์
function page(host, reply) {
  const w = { dev: REAL, perf: 0, reply }, D = class extends Date { static now() { return w.dev; } };
  const ctx = { window: {}, URL, URLSearchParams, document: { querySelector: q => ({ content: q.includes('supabase-key') ? 'k' : q.includes('supabase') ? 'https://x.supabase.co' : '' }) }, location: { protocol: 'https:', hostname: host, href: `https://${host}/` }, localStorage: { getItem: () => null, setItem() {}, removeItem() {} }, AbortSignal, Date: D, performance: { now: () => w.perf },
    fetch: async () => { const r = w.reply; if (!r) throw new Error('offline'); return { ok: true, json: async () => r }; } };
  ctx.Core = require('../game/core.js'); vm.runInNewContext(src('member.js'), ctx); return { w, M: ctx.window.Member };
}
test('เว็บจริง: ใช้เวลาเซิร์ฟเวอร์ ปรับนาฬิกาเครื่องไม่มีผล', async () => {
  const { w, M } = page('game.example', { open: true, now: REAL }); let n = 0; M.onClock = () => n++; w.dev = REAL + 9 * DAY; await M.ready;
  A.ok(M.timed && M.open && M.strict); A.equal(M.clock(), REAL); w.perf = 5000; w.dev -= 20 * DAY; A.equal(M.clock(), REAL + 5000); w.reply = { open: true, now: REAL + 60000 }; await M.time(); A.equal(M.clock(), REAL + 60000); A.equal(n, 1);
});
test('เว็บจริงแต่ต่อเซิร์ฟเวอร์ไม่ได้: เวลาหยุดที่เซฟล่าสุด ต่อได้แล้วเดินต่อ', async () => {
  const { w, M } = page('game.example', null); M.floor = REAL - DAY; await M.ready; A.equal(M.timed, false); w.dev = REAL + 30 * DAY; A.equal(M.clock(), REAL - DAY);
  w.reply = { open: true, now: REAL }; await M.time(); A.ok(M.timed); A.equal(M.clock(), REAL);
});
test('localhost และเซิร์ฟเวอร์รุ่นเก่าที่ไม่ส่งเวลา: ใช้นาฬิกาเครื่อง', async () => {
  const a = page('localhost', null); await a.M.ready; A.ok(a.M.timed && !a.M.strict); a.w.dev += DAY; A.equal(a.M.clock(), REAL + DAY);
  const b = page('game.example', { open: true }); await b.M.ready; A.ok(b.M.timed); A.equal(b.M.clock(), REAL);
});
test('กุญแจ ดันทอง อารีน่า และพรีเมียมใช้ Core.clock', t => {
  let now = REAL; const was = Core.clock; Core.clock = () => now; t.after(() => { Core.clock = was; });
  const g = new Core.Game({ heroes: { suriyan: { lv: 1, star: 1, dup: 0 } } }); g.keys('rune'); g.s.runes.keys = 0; A.equal(g.keys('rune'), 0); g.goldBox().n = 1; const l = g.arenaLeft(); g.arenaBox().n = 2; A.equal(g.arenaLeft(), l - 2);
  now += DAY; A.ok(g.keys('rune') > 0); A.equal(g.goldBox().n, 0); A.equal(g.arenaLeft(), l); g.s.shop.until = now + 1; A.ok(g.premium()); now += 2; A.ok(!g.premium());
});
test('โค้ดระบบเกมไม่อ่านนาฬิกาเครื่องตรงๆ', () => {
  A.deepEqual(src('core.js').match(/Date\.now\(\)/g).length, 1 + (src('core.js').match(/\/\/.*Date\.now\(\)/g) || []).length);
  for (const l of src('ui.js').split('\n')) if (/Date\.now\(\)/.test(l)) A.match(l, /TABKEY|PEER_MS|peers\[k\]|sure|armed|ห้ามใช้ Date\.now/, l.slice(0, 120));
});
