// เขาวงกตรายสัปดาห์: node --test tests/maze.test.js
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), C = require('../game/core.js'), { Game, DATA, newSave, cleanSave, mazeMap } = C, M = DATA.maze;
const T0 = Date.parse('2027-01-05T05:00:00Z'); C.clock = () => T0; C.server = 1;
const SQ = ['hephaestus', 'suriyan', 'circe', 'chloris', 'pan', 'triton', 'chandra', 'thetis'];
const make = (o = {}, lv = 400) => { let x = 7; return new Game({ ...newSave(), eco: 2, best: 200, stage: 31, push: false, heroes: Object.fromEntries(SQ.map(id => [id, { lv, star: 12, dup: 0 }])), team: SQ.slice(0, 4), teams: [SQ.slice(0, 4), [], []], ...o }, () => (x = x * 16807 % 2147483647) / 2147483647); };
const go = (f = 1, o) => { const g = make(o); assert.ok(g.mazeStart(f, SQ)); return [g, g.s.maze.run]; };
const fight = (g, n = 9000) => { while (g.dg && n-- > 0) { g.tick(.05); g.ev.length = 0; } };
// เดินเข้าห้องชนิด t โดยตรง ไม่สนผัง
const put = (g, t) => { const r = g.s.maze.run; r.path = [0]; r.open = t; };

test('ผังทุกสัปดาห์เดินถึงบอสได้ทุกทาง และสัปดาห์เดียวกันเหมือนกันเสมอ', () => {
  for (let i = 0; i < 200; i++) { const m = mazeMap('2027-' + i); assert.equal(m.length, M.rows); assert.deepEqual(m[M.rows - 1].map(q => q.t), ['boss']); for (const l of m.slice(0, -1)) { assert.equal(l.length, M.cols); for (const q of l) { assert.ok(['fight', 'elite', 'spring', 'chest', 'shop', 'quiz'].includes(q.t)); assert.ok(DATA.biomes[q.b]); } } assert.ok(m[0].every(q => q.t === 'fight')); assert.ok(m[4].some(q => q.t === 'spring')); }
  const a = make(), b = make(); assert.deepEqual(a.mazeMap(), b.mazeMap());
});
test('ปลดล็อกหลังผ่านด่าน 3-10 และเปิดเฉพาะเซิร์ฟเวอร์ที่กำหนด', () => {
  assert.equal(make({ best: 30 }).mazeReady(), false); assert.equal(make({ best: 31 }).mazeReady(), true);
  C.server = 2; try { const g = make(); assert.equal(g.mazeOpen(), M.on.includes(2)); if (!g.mazeOpen()) assert.equal(g.mazeStart(1, SQ), false); } finally { C.server = 1; }
});
test('ทีม 4-8 ตัว ไม่ซ้ำ มีรอบค้างแล้วเริ่มใหม่ไม่ได้', () => {
  const g = make(); assert.equal(g.mazeStart(1, SQ.slice(0, 3)), false); assert.equal(g.mazeStart(1, ['pan', 'pan', 'pan', 'pan']), false); assert.equal(g.mazeStart(1, [...SQ.slice(0, 3), 'atlas']), false); assert.equal(g.mazeStart(9, SQ), false);
  assert.ok(g.mazeStart(1, SQ.slice(0, 4))); assert.equal(g.mazeStart(1, SQ), false);
});
test('สู้ชนะ: เลือดติดตัว ได้เหรียญ ได้เลือกพร แล้วกลับด่านเดิม', () => {
  const [g, r] = go(); assert.deepEqual(g.mazeNext(), [0, 1, 2]); assert.ok(g.mazeGo(1)); assert.equal(r.open, 'fight'); assert.deepEqual(g.mazeNext(), []);
  r.hp.circe = .5; assert.ok(g.mazeFight(SQ.slice(0, 4))); assert.deepEqual(g.s.team, SQ.slice(0, 4)); const u = g.units.find(u => u.id === 'circe'); assert.ok(Math.abs(u.hp / u.max - .5) < 1e-9);
  fight(g); assert.equal(g.dg, null); assert.equal(r.open, 'boon'); assert.equal(r.coin, M.coin.fight); assert.equal(g.s.stage, 31); assert.ok(r.hp.circe > 0 && r.hp.circe < 1); assert.equal(r.hp.thetis, 1); assert.ok(g.units.every(u => u.hp === u.max));
  const o = g.mazeOffer(); assert.equal(o.length, 3); assert.equal(new Set(o.map(q => q.k)).size, 3); assert.deepEqual(g.mazeOffer(), o); g.mazePick(0); assert.equal(r.boons[o[0].k], 1); assert.equal(r.open, ''); assert.deepEqual(g.mazeNext(), [0, 1, 2]); assert.equal(g.mazeBox().best[1], 1);
});
test('ออกกลางห้อง: เลือดเหลือเท่าตอนออก ห้องยังไม่ผ่าน', () => {
  const [g, r] = go(); g.mazeGo(0); g.mazeFight(SQ.slice(0, 4)); g.units[0].hp = g.units[0].max * .4; g.leaveDungeon(); const id = SQ[0]; assert.ok(Math.abs(r.hp[id] - .4) < 1e-9); assert.equal(r.open, 'fight'); assert.equal(g.dg, null); assert.equal(g.mz, null); assert.deepEqual(r.boons, {});
});
test('แพ้: คนที่ลงล้ม คนที่เหลือสู้ต่อได้ ล้มหมดจบรอบ', () => {
  const [g, r] = go(4, { best: 2000 }); g.mazeGo(0); assert.ok(g.mazeFight(SQ.slice(0, 4))); fight(g); for (const id of SQ.slice(0, 4)) assert.equal(r.hp[id], 0); assert.equal(r.open, 'fight'); assert.equal(g.mazeFight(SQ.slice(0, 4)), false);
  assert.ok(g.mazeFight(SQ.slice(4))); fight(g); assert.equal(r.end, 'lose'); assert.deepEqual(g.mazeNext(), []); assert.ok(g.mazeQuit()); assert.equal(g.s.maze.run, null); assert.ok(g.mazeStart(1, SQ));
});
test('หมดเวลาในห้อง = ทีมที่ลงล้ม', () => {
  const [g, r] = go(); g.mazeGo(0); g.mazeFight(SQ.slice(0, 4)); g.foe = () => ({ hp: 1e300, atk: 0 }); g.spawn(); fight(g); assert.equal(r.hp[SQ[0]], 0);
});
test('ชนะบอสประจำชั้น: เลือกพรหายาก ทีมได้พัก แล้วขึ้นชั้นถัดไปที่ผังใหม่และยากขึ้น', () => {
  const [g, r] = go(1), m1 = g.mazeMap(), lv1 = g.mazeRoom({ ...r, row: 0, col: 0 }).lv; g.foe = () => ({ hp: 1, atk: 0 }); r.path = [0, 0, 0, 0, 1]; r.hp.pan = 0; r.hp.thetis = .2; r.boons = { bolt: 1 }; g.mazeGo(0); g.mazeFight(SQ.slice(0, 4)); fight(g);
  assert.equal(r.end, ''); assert.equal(r.open, 'rare'); assert.equal(g.mazeBox().best[1], M.rows); assert.deepEqual(g.mazeNext(), []); const s = cleanSave(JSON.parse(JSON.stringify(g.s))); assert.deepEqual(s.maze, g.s.maze); // ปิดเกมตอนเลือกพรแล้วยังอยู่
  const o = g.mazePick(0); assert.equal(o.up, 2); assert.equal(r.fl, 1); assert.deepEqual(r.path, []); assert.equal(r.hp.pan, M.rest.rise); assert.ok(Math.abs(r.hp.thetis - .2 - M.rest.heal) < 1e-9); assert.ok(r.coin >= M.coin.boss); assert.deepEqual(g.mazeNext(), [0, 1, 2]); assert.notDeepEqual(g.mazeMap(), m1); assert.ok(g.mazeRoom({ ...r, row: 0, col: 0 }).lv > lv1);
  assert.deepEqual(cleanSave(JSON.parse(JSON.stringify(g.s))).maze, g.s.maze); g.mazeGo(0); assert.ok(g.mazeFight(SQ.slice(0, 4))); assert.equal(g.dg.fl, 1); fight(g); assert.equal(g.mazePick(0).up, 0); assert.equal(g.mazeBox().best[1], M.rows + 1);
});
test('รอบที่ค้างจากรุ่น 1 ชั้นเล่นต่อได้ บอส 3 ชั้นไม่ซ้ำกัน', () => {
  const [g] = go(1); g.mazeGo(0); g.s.maze.run.open = ''; const j = JSON.parse(JSON.stringify(g.s)); delete j.maze.run.fl; const s = cleanSave(j); assert.equal(s.maze.run.fl, 0); assert.deepEqual(s.maze.run.path, [0]);
  for (let i = 0; i < 60; i++) { const b = [0, 1, 2].map(f => mazeMap('2027-' + i, f)[M.rows - 1][0].b); assert.equal(new Set(b).size, 3); assert.equal(DATA.biomes[b[2]].boss, 'minotaur'); } assert.equal(M.step.length, M.tiers);
});
test('ชนะบอสชั้นสุดท้าย = จบรอบแบบชนะ', () => {
  const [g, r] = go(1); g.foe = () => ({ hp: 1, atk: 0 }); r.fl = M.tiers - 1; r.path = [0, 0, 0, 0, 1]; assert.deepEqual(g.mazeNext(), [0]); g.mazeGo(0); assert.equal(r.open, 'fight'); g.mazeFight(SQ.slice(0, 4)); assert.ok(g.isBossStage()); fight(g); assert.equal(r.end, 'win'); assert.equal(g.mazeBox().best[1], M.rows * M.tiers);
});
test('พรทุกแบบมีผล และหมดเมื่อออกจากเขาวงกต', () => {
  const [g, r] = go(), base = { ...g.runeStat('circe') }; for (const k in M.boons) { const b = M.boons[k]; r.boons = { [k]: 3 }; g.mazeGo(0) || (r.open = 'fight'); assert.ok(g.mazeFight(['circe', 'pan'])); if (b.stat) { assert.ok(b.stat in base, k); assert.ok(Math.abs(g.runeStat('circe')[b.stat] - base[b.stat] - b.v[2]) < 1e-9, k); } else assert.equal(g.mz[k], b.v[2]); if (k === 'wall') assert.ok(g.units.every(u => u.shield > 0)); fight(g, 400); g.leaveDungeon(); assert.deepEqual(g.runeStat('circe'), base); r.end = ''; r.open = 'fight'; for (const id of SQ) r.hp[id] = 1; }
  for (const b of Object.values(M.boons)) { assert.equal(b.v.length, 3); assert.ok(b.v[0] < b.v[1] && b.v[1] < b.v[2]); assert.ok(b.text('1%').includes('1%')); }
});
test('ฮาเดส: รอดได้ห้องละครั้ง', () => { const [g, r] = go(); r.boons = { rise: 1 }; g.mazeGo(0); g.mazeFight(['circe']); const u = g.units[0], m = { atk: 1, el: 'fire', x: 1, y: 1 }; g.wound(u, m, 1e300); assert.ok(!u.dead && u.hp > 0); g.rb = {}; assert.ok(g.power(SQ) > 0, 'พรใช้ไปแล้วยังคิดสเตตัสใหม่ได้'); g.wound(u, m, 1e300); assert.ok(u.dead); });
test('น้ำพุ หีบ พ่อค้า ปริศนา', () => {
  const [g, r] = go(); put(g, 'spring'); r.hp.pan = 0; r.hp.circe = .2; assert.equal(g.mazeDo('rise', 'circe'), null); assert.equal(g.mazeDo('leave'), null); assert.ok(g.mazeDo('rise', 'pan')); assert.equal(r.hp.pan, M.spring.rise); assert.equal(g.mazeDo('heal'), null);
  put(g, 'spring'); r.hp.pan = 0; g.mazeDo('heal'); assert.equal(r.hp.pan, 0); assert.ok(Math.abs(r.hp.circe - .2 - M.spring.heal) < 1e-9);
  put(g, 'chest'); g.mazeDo('coin'); assert.equal(r.coin, M.coin.chest); put(g, 'chest'); g.mazeDo('boon'); assert.equal(r.open, 'boon'); g.mazePick(-1); assert.equal(r.coin, M.coin.chest + M.coin.pass);
  put(g, 'shop'); r.coin = 0; r.buy = []; assert.equal(g.mazeDo('potion'), null); r.coin = 500; const l = g.mazeShop(); assert.ok(g.mazeDo('b0')); assert.equal(g.mazeDo('b0'), null); assert.equal(r.boons[l[0].k], 1); assert.equal(g.mazeShop()[1].k, l[1].k); assert.ok(g.mazeDo('rise', 'pan')); assert.ok(g.mazeDo('potion')); assert.equal(r.coin, 500 - M.shop.boon - M.shop.rise - M.shop.potion); g.mazeDo('leave'); assert.equal(r.open, '');
  const seen = new Set(); for (let i = 0; i < 60; i++) { put(g, 'quiz'); r.turn = i; r.coin = 100; const k = g.mazeQuiz(); seen.add(k); assert.ok(g.mazeDo('yes'), k); assert.ok(r.coin >= 0 && g.mazeUp().length > 0); } assert.equal(seen.size, 4);
});
test('ปิดเกมเปิดใหม่: เซฟอยู่ครบ ตัวเลือกพรชุดเดิม เซฟเพี้ยนถูกทิ้ง', () => {
  const [g, r] = go(3); g.mazeGo(2); r.open = 'boon'; r.turn = 2; r.boons = { bolt: 2 }; r.hp.pan = .25; r.coin = 33; const s = cleanSave(JSON.parse(JSON.stringify(g.s))); assert.deepEqual(s.maze, g.s.maze); const b = new Game(s); assert.deepEqual(b.mazeOffer(), g.mazeOffer());
  const bad = f => { const j = JSON.parse(JSON.stringify(g.s)); f(j.maze.run); return cleanSave(j).maze.run; }; assert.equal(bad(q => { q.squad[0] = 'zzz'; }), null); assert.equal(bad(q => { q.f = 0; }), null); const t = bad(q => { q.hp.pan = 99; q.boons = { bolt: 99, x: 1 }; q.coin = 1e99; }); assert.equal(t.hp.pan, 1); assert.deepEqual(t.boons, { bolt: 3 }); assert.ok(t.coin <= 1e4);
  assert.equal(cleanSave({ ...newSave(), maze: 'x' }).maze.run, null);
});
test('ขึ้นสัปดาห์ใหม่: สถิติเริ่มใหม่ รอบที่ค้างเล่นต่อได้ด้วยผังเดิม', () => {
  const [g, r] = go(); g.mazeBox().best[1] = 3; const m = g.mazeMap(); C.clock = () => T0 + 7 * 864e5; try { assert.deepEqual(g.mazeBox().best, {}); assert.equal(g.s.maze.run, r); assert.equal(g.mazeMap(), m); g.mazeQuit(); assert.notEqual(g.mazeBox().week, r.week); } finally { C.clock = () => T0; }
});
test('แก้ทีมหรือเปลี่ยนทีมลงด่านแล้ว รอบในเขาวงกตไม่พัง และทีมด่านกลับมาเหมือนเดิม', () => { const [g] = go(); g.mazeGo(0); g.mazeFight(['thetis', 'pan']); assert.deepEqual(g.s.team, ['thetis', 'pan']); g.leaveDungeon(); assert.deepEqual(g.s.team, SQ.slice(0, 4)); assert.deepEqual(g.s.teams[0], SQ.slice(0, 4)); });
test('ความยาก: ง่ายผ่านแน่ ฝันร้ายไม่ง่ายเกิน', () => { const { run, WHO } = require('./maze-balance.js'), won = f => Array.from({ length: 12 }, (_, i) => run(WHO[3], f, i + 1)[0]).filter(Boolean).length; assert.equal(won(1), 12); assert.ok(won(4) < 12); });
test('ภาพและไอคอนที่ใช้มีครบ', () => { const A = path.join(__dirname, '../game'), h = fs.readFileSync(A + '/index.html', 'utf8'); for (const f of ['dungeons/maze.webp', 'world/maps/maze_floor.webp', 'ui/icons/maze.png']) assert.ok(fs.existsSync(`${A}/assets/${f}`), f); for (const b of Object.values(M.boons)) assert.ok(h.includes(`id="i-${b.icon}"`), b.icon); for (const b of DATA.biomes) for (const k of [b.mid, b.boss]) assert.ok(fs.existsSync(`${A}/assets/enemies/boss_faces/${k}.png`), k); });
test('ป้ายบนสนามรบรองรับห้องเขาวงกต (เข้าห้อง แพ้)', () => {
  const vm = require('vm'), w = { Core: C, console, performance, Image: class {}, document: { createElement: () => ({ getContext: () => ({}) }) }, addEventListener() {}, Scene: class { static names = []; }, Num: {}, matchMedia: () => ({ matches: false }), setTimeout }; w.window = w; vm.createContext(w); vm.runInContext(fs.readFileSync(path.join(__dirname, '../game/view.js'), 'utf8'), w);
  for (const p of [[], [0, 0, 0, 0, 0]]) { const [g, r] = go(); r.path = p; g.mazeGo(0); r.open = 'fight'; g.mazeFight(SQ.slice(0, 4)); const v = { g, shake: 0 }; w.View.prototype.event.call(v, { type: 'dungeon', id: 'maze', f: 1, x: 0, y: 0 }); assert.equal(v.banner.text, 'ชั้น 1 ห้อง ' + r.path.length); w.View.prototype.event.call(v, { type: 'fail', why: 'x', dg: g.dg, x: 0, y: 0 }); assert.ok(v.banner.sub.includes('ใช้คนที่เหลือ')); }
});
test('รางวัลรายสัปดาห์: รวมตามที่ตกลง ระดับสูงนับให้ระดับล่าง รับขั้นละครั้ง', () => {
  const add = (l, f) => l.reduce((a, p) => a + (f(p) || 0), 0); assert.deepEqual(M.prize.map(l => [add(l, p => p.gems), add(l, p => p.ticket), add(l, p => p.mat?.soul)]), [[900, 0, 50], [1200, 3, 100], [1300, 5, 150], [1600, 7, 200]]); assert.ok(!M.prize.flat().some(p => p.gold || p.hero || p.box)); assert.deepEqual(M.prize.map(l => l.length), M.floors.map(() => M.tiers));
  const g = make(), m = g.mazeBox(), was = [g.s.gems, g.s.ticket, g.mat('soul')]; assert.equal(g.mazeDue(), 0); assert.equal(g.mazeClaim(), null); m.best[2] = M.rows * 2 + 3; assert.equal(g.mazeDue(), 4); const o = g.mazeClaim(); assert.equal(o.gems, 1250); assert.equal(g.s.gems, was[0] + 1250); assert.equal(g.mat('soul'), was[2] + 60); assert.equal(g.mazeClaim(), null);
  m.best[4] = M.rows * M.tiers; assert.equal(g.mazeDue(), 8); g.mazeClaim(); assert.deepEqual([g.s.gems - was[0], g.s.ticket - was[1], g.mat('soul') - was[2]], [5000, 15, 500]); assert.equal(new Game(cleanSave(JSON.parse(JSON.stringify(g.s)))).mazeDue(), 0);
});
test('สัปดาห์ละ 3 รอบ แพ้หรือเลิกก็นับ รางวัลที่ไม่ได้กดรับให้เองเมื่อขึ้นสัปดาห์ใหม่', () => {
  const g = make(); for (let i = M.runs; i > 0; i--) { assert.equal(g.mazeLeft(), i); assert.ok(g.mazeStart(1, SQ)); g.mazeQuit(); } assert.equal(g.mazeLeft(), 0); assert.equal(g.mazeStart(1, SQ), false);
  const a = make(); assert.ok(a.mazeStart(1, SQ)); a.mazeBox().best[1] = M.rows; const was = a.s.gems; C.clock = () => T0 + 7 * 864e5; try { assert.equal(a.mazeLeft(), M.runs - 1, 'รอบค้างนับเป็นรอบแรก'); assert.equal(a.s.gems, was + 240); assert.equal(a.mazeLate.gems, 240); assert.equal(a.mazeDue(), 0); assert.equal(g.mazeLeft(), M.runs); } finally { C.clock = () => T0; }
});
test('เซฟจากรุ่นทดลอง: รอบที่เคยเล่นไม่นับ สถิติของสัปดาห์ยังได้รางวัล', () => {
  const g = make(), week = g.mazeBox().week, s = JSON.parse(JSON.stringify(g.s)); s.maze = { week, n: 9, best: { 1: 18 }, run: null }; for (const v of [s, cleanSave(JSON.parse(JSON.stringify(s)))]) { const h = new Game(v); assert.equal(h.mazeLeft(), M.runs); assert.equal(h.mazeDue(), 3); h.mazeClaim(); const k = new Game(cleanSave(JSON.parse(JSON.stringify(h.s)))); assert.equal(k.mazeLeft(), M.runs); assert.equal(k.mazeDue(), 0); }
});
test('ปิดเกมกลางห้อง เลือดไม่กลับมาเต็ม', () => { const [g, r] = go(3); g.mazeGo(0); g.mazeFight(SQ.slice(0, 4)); g.units[0].hp = g.units[0].max * .1; for (let i = 0; i < 400 && !(r.hp[g.units[0].id] < .9); i++) { g.tick(1 / 20); g.ev.length = 0; } assert.ok(g.dg); assert.ok(JSON.parse(JSON.stringify(g.s)).maze.run.hp[SQ[0]] < 1 || r.hp[g.units[0].id] < .9); });
