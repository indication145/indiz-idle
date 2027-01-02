// กาชาบนเซิร์ฟเวอร์ ส่วนที่ไม่ต้องมีฐานข้อมูล: สมอง (functions/gacha) กับการใส่ผลลงเซฟ (applyRoll)  ครบวงจรอยู่ที่ supabase/gacha.test.js
const test = require('node:test'), A = require('node:assert'), fs = require('fs'), path = require('path'), { randomUUID } = require('crypto'), Core = require('../game/core.js'), { DATA, Game, newSave, cleanSave } = Core, J = v => JSON.parse(JSON.stringify(v));
// ฐานข้อมูลจำลอง: สมุดเล่มเดียวของผู้เล่นคนเดียว
const world = async o => { const { roll } = await import('../supabase/functions/gacha/gacha.mjs'), w = { seq: 0, st: { pulls: 0, pity: 0, ssr: 0, mile: {}, free: 'x', have: [] }, save: { ...newSave(), heroes: {}, gems: 1e9, ...o } };
  const rpc = async (n, b) => n.endsWith('_open') ? { seq: w.seq, st: J(w.st), save: Object.keys(w.save.heroes).length ? J(w.save) : null, now: Date.parse('2027-01-02T05:00:00Z'), bans: w.bans } : (w.st = b.st, { n: ++w.seq, kind: b.kind, arg: b.arg, out: b.out_, st: b.st });
  w.ask = b => roll({ rpc, game: async () => Core }, { db: 'indiz2', token: 't', key: randomUUID(), save: J(w.save), ...b }); return w; };
test('สุ่มบนเซิร์ฟเวอร์แล้วใส่ลงเซฟ ได้เซฟเดียวกับสุ่มในเครื่องทุกช่อง', async () => {
  const w = await world({ gems: 30000, ticket: 7 }), real = new Game(J(w.save)); let seed = 1; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647; real.s.freeDay = 'x'; w.save.freeDay = 'x';
  const { roll } = await import('../supabase/functions/gacha/gacha.mjs'), g = new Game(J(w.save)); real.rnd = rnd; const day = Core.arenaDay(Date.parse('2027-01-02T05:00:00Z')).day, draws = [];
  for (const n of [10, 1, 1, 10, 10]) { seed = n * 77 + w.seq; new Game(J(real.s), rnd); /* สร้างเกมใช้เลขสุ่มด้วย */ const a = real.pull(n, day); seed = n * 77 + w.seq; const q = await roll({ rpc: async (f, b) => f.endsWith('_open') ? { seq: g.s.roll, st: w.st, save: Object.keys(g.s.heroes).length ? J(g.s) : null, now: Date.parse('2027-01-02T05:00:00Z'), bans: w.bans } : (w.st = b.st, { n: g.s.roll + 1, kind: b.kind, arg: b.arg, out: b.out_, st: b.st }), game: async () => Core, rnd }, { db: 'indiz2', token: 't', key: randomUUID(), kind: 'pull', n, banner: 'all', save: J(g.s) });
    A.deepEqual(g.applyRoll(q.row), a); w.seq++; draws.push(...a); }
  const x = J(real.s), y = J(g.s); A.equal(y.roll, 5); delete x.roll; delete y.roll; A.deepEqual(y, x); A.equal(draws.length, 32); A.equal(cleanSave(J(g.s)).roll, 5);
});
test('อัตราจริงจากเซิร์ฟเวอร์ตรงกับหน้าอัตรา และการันตี SSR ไม่เกินกำหนด', async () => {
  const w = await world(), g = new Game(w.save); for (const id of g.pullIds()) g.s.heroes[id] = { lv: 1, star: 1, dup: 0 }; w.save = g.s; w.st.pulls = 1; const c = {}, N = 30000; let gap = 0, far = 0, free = 0, ssr = 0;
  for (let i = 0; i < N / 10; i++) { const { row } = await w.ask({ kind: 'pull', n: 10, banner: 'all' }); w.save.roll = row.n; for (const id of row.out.ids) { c[id] = (c[id] || 0) + 1; const hit = DATA.heroes[id].rare === 'SSR', forced = gap === DATA.pull.ssr - 1; if (!forced) { free++; ssr += hit; } gap = hit ? 0 : gap + 1; far = Math.max(far, gap); } }
  A.ok(far < DATA.pull.ssr, String(far)); A.ok(Math.abs(ssr / free - DATA.pull.rates.SSR / 100) < .008, String(ssr / free)); A.equal(Object.keys(c).length, g.pullIds().length);
});
test('ใส่ผลซ้ำ ข้ามแถว หรือฮีโร่ที่เกมยังไม่รู้จัก ไม่ได้', () => {
  const g = new Game({ ...newSave(), heroes: { pan: { lv: 1, star: 1, dup: 0 } } }), st = { pulls: 1, pity: 1, ssr: 1, mile: {} }, row = (n, ids, x) => ({ n, kind: 'pull', arg: { n: 1 }, out: { ids, gems: 220, ticket: 0, how: 'gems' }, st, ...x }), a = () => JSON.stringify(g.s), b = a();
  for (const w of [null, {}, row(2, ['pan']), row(0, ['pan']), row(1, ['nobody']), row(1, ['constructor'])]) { A.equal(g.applyRoll(w), null); A.equal(a(), b); } A.equal(g.applyRoll(row(1, ['pan']))[0].dup, 1); A.equal(g.applyRoll(row(1, ['pan'])), null); A.equal(g.s.gems, 440);
  g.applyRoll({ n: 9, kind: 'new', st: {} }); A.deepEqual([g.s.roll, g.s.pulls, g.s.heroes.pan.dup], [9, 0, 1]);
});
test('เซิร์ฟเวอร์ 2 มีสมุดของตัวเอง และฟังก์ชันภายในให้เฉพาะ service_role', () => {
  const q = fs.readFileSync(path.join(__dirname, '../supabase/server2.sql'), 'utf8'); A.ok(q.includes('create table if not exists indiz2.rolls')); A.match(q, /grant execute on function public\.indiz2_roll_open\(text, uuid\), public\.indiz2_roll_end\([^)]*\) to service_role;/); A.ok(!/roll_(open|end)\([^)]*\)[^;]*to (anon|authenticated)/.test(q.replace(/revoke[^;]*;/g, '')));
});
test('เซิร์ฟเวอร์ไม่ให้สุ่มตู้ที่ปิดอยู่ เปิดแล้วสุ่มได้ เวลายึดเซิร์ฟเวอร์ และรางวัลภารกิจยังรับได้หลังปิด', async () => {
  const w = await world({ freeDay: 'x' }), b = { kind: 'pull', n: 10, banner: 'up_theia' }, T = Date.parse('2027-01-02T05:00:00Z'), seen = new Set(); w.save = J(new Game({ ...w.save, heroes: { pan: { lv: 1, star: 1, dup: 0 } } }).s);
  for (const bans of [undefined, {}, { up_theia: [0, 0] }, { up_theia: [T + 1, 0] }, { up_theia: [1, T] }]) { w.bans = bans; await A.rejects(w.ask(b), /ตู้นี้ปิดแล้ว/); } A.equal(w.seq, 0);
  w.bans = { up_theia: [T, 0] }; for (let i = 0; i < 40; i++) { const { row } = await w.ask(b); w.save.roll = row.n; row.out.ids.forEach(x => seen.add(x)); } A.ok(seen.has('theia')); for (const x of seen) A.ok(DATA.heroes[x].rare !== 'SSR' || DATA.banners.up_theia.ssr.includes(x), x);
  w.bans = { up_theia: [0, 0], up_artemis: [0, 0] }; await A.rejects(w.ask({ ...b, banner: 'up_artemis' }), /ตู้นี้ปิดแล้ว/); const { row } = await w.ask({ kind: 'mile', banner: 'up_theia' }); A.deepEqual([...new Set(row.out.ids)], ['theia']);
});
