// เมต้าฮีโร่ในหน้าแอดมิน: node --test tests/meta.test.js
const { test } = require('node:test'), A = require('node:assert'), fs = require('fs'), path = require('path'), { DATA, Game, cleanSave } = require('../game/core.js'), M = require('../game/admin/meta.js');
const IDS = [...Object.keys(DATA.heroes), ...Object.keys(DATA.soon)], own = Object.fromEntries(IDS.map(id => [id, 3])), row = (team, more = {}) => ({ best: 100, tower: 5, pts: 1000, win: 3, lose: 1, raid: 9000, own, teams: { stage: team, tower: team, arena: team, raid: team }, ...more });
const T = ['tharawadi', 'suriyan', 'circe', 'orion'], flat = () => ({ arena: Object.fromEntries(IDS.map(id => [id, .5])), raid: Object.fromEntries(IDS.map(id => [id, 0])) });
test('นับการใช้งานเทียบกับคนที่มีตัวนั้น ตัดคนเพิ่งเริ่มและข้อมูลเสีย', () => {
  const u = M.usage([row(T), row(T), row(['pan', 'nyx', 'eos', 'pan'], { win: 0, lose: 0, raid: null }), row(T, { best: 5 }), row(T, { own: { suriyan: 1 } }), {}, row(['__proto__', 'zzz'], { own: { ...own, elf_fire: 1 } })]);
  A.equal(u.players, 4); A.equal(u.board.stage.n, 3); A.equal(u.board.arena.n, 2, 'ยังไม่เคยสู้อารีน่าไม่นับ'); A.equal(u.board.raid.n, 2); A.deepEqual([u.board.stage.hero.suriyan.use, u.board.stage.hero.suriyan.own], [2, 3]); A.equal(u.board.stage.hero.pan.use, 1);
  A.ok(u.board.stage.hero.suriyan.lift > 2 && u.board.stage.hero.triton.lift === 0); for (const bad of [null, [], {}]) A.equal(M.usage(bad).players, 0);
});
test('บัฟหรือเนิร์ฟต้องมีหลักฐานจากผู้เล่นและผลจำลองตรงกัน', () => {
  const many = M.usage(Array.from({ length: 12 }, () => row(T))), few = M.usage([row(T), row(T)]), s = flat(); s.arena.tharawadi = .62; s.arena.triton = .4; s.arena.nyx = .6;
  const k = (u, q) => Object.fromEntries(M.judge(u, q).map(x => [x.id, x.k])), a = k(many, s), b = k(few, s), c = k(many, null);
  A.deepEqual([a.tharawadi, a.triton, a.nyx, a.suriyan], ['nerf', 'buff', 'strong', 'strong']); A.deepEqual([b.tharawadi, b.triton, b.suriyan], ['strong', 'weak', 'ok'], 'คนน้อยห้ามแนะนำบัฟเนิร์ฟ');
  A.ok(!Object.values(c).some(x => x === 'nerf' || x === 'buff')); A.match(M.brief(few, s, M.judge(few, s))[0], /ยังน้อย/); const r = M.report(many, s, M.judge(many, s), 'x'); for (const id of IDS) A.ok(r.includes(DATA.heroes[id].name));
});
test('ห้องทดลอง: ครบทุกตัว ผลเดิมเมื่อรันซ้ำ และแบ่งก้อนได้', () => {
  const go = n => { const l = M.lab(10, 60); while (!l.step(n)); return l.result(); }, a = go(7); A.deepEqual(a, go(60)); A.deepEqual(Object.keys(a.arena).sort(), IDS.slice().sort()); for (const id of IDS) A.ok(a.arena[id] >= 0 && a.arena[id] <= 1 && Number.isFinite(a.raid[id]));
});
test('เซฟจำทีมหอคอยและบอสโลก และล้างค่าเสีย', () => {
  const H = Object.fromEntries(T.map(id => [id, { lv: 50, star: 6, dup: 0 }])), now = Date.parse('2026-12-23T05:00:00Z'), g = new Game({ heroes: H, team: T, best: 40, stage: 40 }, () => .5);
  g.raidDone(500, now, T); g.raidDone(100, now, ['suriyan']); A.deepEqual(g.s.used.raid, T, 'จำทีมที่ดาเมจสูงสุด'); A.deepEqual(cleanSave(JSON.parse(JSON.stringify(g.s))).used, { tower: [], raid: T });
  A.deepEqual(cleanSave({ ...JSON.parse(JSON.stringify(g.s)), used: { tower: ['zzz', 'suriyan', 'suriyan', 5], raid: 'x' } }).used, { tower: ['suriyan'], raid: [] }); const o = JSON.parse(JSON.stringify(g.s)); delete o.used; A.deepEqual(new Game(o).s.used, { tower: [], raid: [] });
});
test('ตารางเรียง SSR SR R N และทุกตัวมีรูปหน้า', () => {
  const r = M.judge(M.usage([]), flat()).map(x => DATA.heroes[x.id].rare), k = ['SSR', 'SR', 'R', 'N']; A.deepEqual(r, r.slice().sort((a, b) => k.indexOf(a) - k.indexOf(b))); for (const id of IDS) A.ok(fs.existsSync(path.join(__dirname, `../game/assets/heroes/faces/${id}.webp`)), id);
});
test('หน้าแอดมินโหลดไฟล์ครบ และชื่ออีเมลไม่อยู่ในข้อมูลที่ส่ง', () => {
  const h = fs.readFileSync(path.join(__dirname, '../game/admin/index.html'), 'utf8'), q = fs.readFileSync(path.join(__dirname, '../supabase/admin.sql'), 'utf8'), f = q.slice(q.indexOf('function public.indiz_admin_meta'), q.indexOf('-- Supabase ให้สิทธิ์'));
  for (const s of ['../core.js', '../arena.js', '../raid.js', 'meta.js', 'admin.js']) A.ok(h.includes(`src="${s}"`), s); A.ok(f.includes('indiz.admin()')); A.ok(!/'(email|name)',/.test(f)); A.ok(!/style=/.test(fs.readFileSync(path.join(__dirname, '../game/admin/admin.js'), 'utf8')));
});
