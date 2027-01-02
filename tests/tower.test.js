// เช็คอินรายวันและหอคอย: node --test tests/tower.test.js
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), { Game, DATA, cleanSave, towerFloor } = require('../game/core.js');
const T = DATA.tower, all = (lv = 200, star = 8) => Object.fromEntries(Object.keys(DATA.heroes).map(k => [k, { lv, star, dup: 0 }]));
const make = (o = {}) => new Game(Object.assign({ v: 1, eco: 2, starGift: {}, heroes: all(), gems: 0, best: 60, stage: 60, push: false }, o), () => .5), copy = s => cleanSave(JSON.parse(JSON.stringify(s)));
const win = g => { let e; for (let i = 0; i < 9000 && !e; i++) { g.tick(1 / 30); e = g.ev.find(e => e.type === 'loot' || e.type === 'fail'); g.ev.length = 0; } return e; };
test('เช็คอิน: วันละครั้ง ขาดวันไม่เริ่มใหม่ ครบแล้ววน และเก็บในเซฟ', () => {
  const g = make(), n = DATA.checkin.length; assert.ok(!new Game().canCheck('2026-1-1')); let gems = 0;
  for (let i = 0; i < n; i++) { const d = `2026-1-${1 + i * 3}`; assert.equal(g.checkAt(), i); const o = g.claimCheck(d); assert.ok(o); gems += o.gems || 0; assert.equal(g.claimCheck(d), null); }
  assert.equal(g.s.gems, gems); assert.equal(gems, DATA.checkin.reduce((a, p) => a + (p.gems || 0), 0)); assert.ok(g.s.gold > 0 && g.s.runes.stone > 0); assert.deepEqual(g.s.runes.list.map(r => r.star), DATA.checkin.filter(p => p.rune).flatMap(p => Array(p.runeN || 1).fill(p.rune)));
  assert.equal(g.checkAt(), 0); const s = copy(g.s); assert.deepEqual(s.checkin, g.s.checkin); const old = JSON.parse(JSON.stringify(g.s)); delete old.checkin; delete old.tower; assert.ok(new Game(cleanSave(old)).canCheck('x')); assert.equal(new Game(old).towerNext(), 1);
});
test('หอคอย: ทุกชั้นมีบอส ฉาก ของรางวัล และทำตามกติกาได้', () => {
  const has = f => fs.existsSync(`${__dirname}/../game/assets/${f}`), g = make(); let was = 0;
  for (let f = 1; f <= T.max; f++) { const F = towerFloor(f); assert.ok(F.heroes || has(`enemies/bosses/${F.boss}.png`) && has(`enemies/boss_faces/${F.boss}.png`), F.boss); if (f >= T.hall) assert.ok(F.heroes && !F.boss, f); assert.ok(DATA.elements[F.el]); assert.ok(F.bossName && F.scene && F.mons.length && Object.keys(F.prize).length, f);
    if (F.rule && F.rule.el && DATA.elements[F.rule.el].beats) { if (F.heroes) assert.ok(F.heroes.every(id => DATA.heroes[id].kind === DATA.elements[F.rule.el].beats), f); else assert.equal(DATA.monEl[F.boss], DATA.elements[F.rule.el].beats); }
    if (!F.rule) { assert.ok(F.lv > was); was = F.lv; } else { const fit = Object.keys(DATA.heroes).filter(id => F.rule.el ? DATA.heroes[id].kind === F.rule.el : F.rule.cls ? DATA.heroes[id].cls === F.rule.cls : DATA.heroes[id].rare !== 'SSR'), no = Object.keys(DATA.heroes).filter(id => !fit.includes(id)); assert.ok(fit.length >= 2); assert.ok(g.towerOk(f, fit.slice(0, 2))); assert.ok(!g.towerOk(f, no.slice(0, 4)), f); } }
  assert.ok(!g.towerOk(1, []));
});
test('หอคอย: ขึ้นทีละชั้น รางวัลครั้งเดียว ไม่ใช้กุญแจ กลับมาด่านเดิม', () => {
  const g = make(), keys = [g.keys('rune'), g.keys('mat')]; assert.equal(g.enterDungeon('tower', 2), false); assert.ok(g.enterDungeon('tower', 1)); assert.equal(g.level(), towerFloor(1).lv); assert.equal(g.enterDungeon('tower', 1), false);
  const gold = g.s.gold, e = win(g); assert.equal(e.type, 'loot'); assert.equal(e.id, 'tower'); assert.ok(e.prize.gold && g.s.gold >= gold + e.prize.gold); assert.equal(g.s.tower, 1); assert.equal(g.dg, null); assert.equal(g.s.stage, 60);
  assert.equal(g.enterDungeon('tower', 1), false); assert.equal(g.sweep('tower', 1), null); assert.deepEqual([g.keys('rune'), g.keys('mat')], keys); assert.equal(copy(g.s).tower, 1);
  assert.equal(copy({ ...g.s, tower: 1e9 }).tower, T.max); assert.equal(copy({ ...g.s, tower: '<b>' }).tower, 0);
  g.s.tower = T.max; assert.equal(g.towerNext(), 0); assert.equal(g.enterDungeon('tower', 0), false); assert.equal(g.enterDungeon('tower', T.max + 1), false);
});
test('หอคอย: แพ้ไม่เสียอะไร ทีมไม่เข้ากติกาเข้าไม่ได้ และยังไม่ถึงด่านที่กำหนดเข้าไม่ได้', () => {
  const g = make({ heroes: all(1, 1), tower: 40 }); g.setTeam(['suriyan', 'phana']); assert.ok(g.enterDungeon('tower', 41)); assert.equal(win(g).type, 'fail'); assert.equal(g.s.tower, 40);
  const h = make({ tower: 8 }); h.setTeam(['suriyan', 'selene']); assert.equal(h.enterDungeon('tower', 9), false); h.setTeam(['suriyan', 'pan']); assert.ok(h.enterDungeon('tower', 9));
  assert.equal(make({ best: DATA.dungeon.need, stage: 1 }).enterDungeon('tower', 1), false);
});
test('หอคอย: ทองจากมอนสเตอร์ไม่เกินด่านสูงสุดที่เคยไป', () => { const g = make({ tower: 60 }); g.setTeam(['suriyan']); assert.ok(g.enterDungeon('tower', 61)); assert.equal(g.killGold(), g.killGold(g.s.best)); });
test('รูนตอนคลังเต็มแยกเป็นหินให้', () => { const g = make(); for (let i = 0; i < DATA.runes.bag; i++) g.s.runes.list.push(g.newRune(1, 'life')); const o = g.gain({ rune: 6 }); assert.ok(o.rune.melted && o.stone > 0); assert.equal(g.s.runes.stone, o.stone); assert.equal(g.s.runes.list.length, DATA.runes.bag); });
test('หอคอย: ชั้น 5 และ 8 เป็นทีมฮีโร่ 4 คนครบสาย ระดับสูงขึ้นตามชั้น', () => {
  const seen = new Set();
  for (let f = 1; f < T.hall; f++) { const F = towerFloor(f); assert.equal(!!F.heroes, T.duel.on.includes(f % 10)); if (!F.heroes) continue; assert.ok(!F.rule); assert.equal(new Set(F.heroes.map(id => DATA.heroes[id].cls)).size, 4); F.heroes.forEach(id => seen.add(DATA.heroes[id].rare)); if (f < 20) assert.ok(F.heroes.every(id => 'N R'.split(' ').includes(DATA.heroes[id].rare))); if (f > 80) assert.ok(F.heroes.every(id => DATA.heroes[id].rare === 'SSR')); }
  assert.equal(seen.size, 4);
});
test('หอคอย: ทีมฮีโร่ใช้อัลติได้ แพ้ชนะได้ และหมดเวลาถือว่าแพ้', () => {
  const play = (g, stop) => { const log = []; for (let i = 0; i < 9000 && !log.some(e => e.type === stop); i++) { g.tick(1 / 30); log.push(...g.ev); g.ev.length = 0; for (const m of g.mons) assert.ok(Number.isFinite(m.hp) && m.hp <= m.max); for (const u of g.units) assert.ok(Number.isFinite(u.hp)); } return log; };
  const g = make({ tower: 94, heroes: all(3000, 15), relics: { fang: 40, sword: 25 } }); assert.ok(g.enterDungeon('tower', 95)); const b0 = g.s.quest.boss, l = play(g, 'loot'); assert.ok(l.some(e => e.type === 'loot')); assert.equal(g.s.quest.boss, (b0 || 0) + 1); assert.equal(g.duel, false);
  const w = make({ tower: 94, heroes: all(300, 10) }); w.setTeam(['pan', 'chloris', 'thetis', 'selene']); w.enterDungeon('tower', 95); while (!w.duel) { w.mons.forEach(m => m.hp = 0); w.tick(1 / 30); } w.ev.length = 0; w.mons.forEach(m => m.atk = 1); const lost = play(w, 'fail'); assert.ok(lost.filter(e => e.type === 'foeult').length >= 4); assert.ok(lost.some(e => e.type === 'fail')); assert.equal(w.s.tower, 94);
  const h = make({ tower: 4, heroes: all(60, 10) }); h.enterDungeon('tower', 5); while (!h.duel) { h.mons.forEach(m => m.hp = 0); h.tick(1 / 30); } h.ev.length = 0; h.phase = 'fight'; h.bossT = .01; h.tick(1 / 30); assert.equal(h.ev.find(e => e.type === 'fail').why, 'หมดเวลาประลอง');
});
test('หอคอย: เข้าฉากบอสทันที อัลติเกือบพร้อม ส่วนดันเจี้ยนและด่านยังมี 3 คลื่น', () => {
  for (const f of [1, 5]) { const g = make({ tower: f - 1, heroes: all(60, 3) }); assert.ok(g.enterDungeon('tower', f)); while (!g.mons.length) g.tick(1 / 30); assert.ok(f === 5 ? g.duel : g.boss); assert.ok(g.units.every(u => u.sk <= DATA.tower.ready + 3)); }
  const d = make(); assert.ok(d.enterDungeon('g_gold', 1)); assert.equal(d.wave, 0); d.leaveDungeon(); assert.equal(d.wave, 0);
});
test('หอคอยชั้น 101 ขึ้นไป: ทีมฮีโร่ดาวแดง 4 คนไม่ซ้ำทุกชั้น ยากขึ้นต่อเนื่อง ทีมไม่วนซ้ำใกล้กัน และคนที่ผ่านชั้น 100 ขึ้นต่อได้', () => {
  const H = DATA.heroes, seen = {}, used = new Set(); assert.ok(T.lv(T.hall) > T.lv(T.hall - 1));
  for (let f = T.hall; f <= T.max; f++) { const F = towerFloor(f), k = F.heroes.slice().sort().join(); assert.equal(new Set(F.heroes).size, 4); assert.ok(F.heroes.every(id => H[id]) && F.heroes.includes(F.lead)); assert.equal(F.star, DATA.maxStar); assert.ok(!seen[k] || f - seen[k] > 20, `${f} ซ้ำกับ ${seen[k]}`); seen[k] = f; F.heroes.forEach(id => used.add(id));
    if (f % 10 === 0) assert.ok(F.heroes.every(id => H[id].rare === 'SSR')); else if (!(F.rule && F.rule.el)) { assert.equal(new Set(F.heroes.map(id => H[id].cls)).size, 4); assert.ok(F.heroes.every(id => ['SR', 'SSR'].includes(H[id].rare))); } }
  assert.ok(used.size > 20); const g = make({ tower: 100, heroes: all(3000, 15), relics: { fang: 30, sword: 20 } }); assert.equal(g.towerNext(), 101); assert.ok(g.enterDungeon('tower', 101)); assert.equal(win(g).type, 'loot'); assert.equal(g.s.tower, 101);
  assert.match(fs.readFileSync(__dirname + '/../supabase/arena.sql', 'utf8'), new RegExp(`save->'tower'\\), ${T.max}\\)`)); // อันดับหอคอยบนเซิร์ฟเวอร์ตัดเลขที่ชั้นสูงสุดเดียวกัน
});
test('หอคอยชั้น 101 ขึ้นไป: ศัตรูใส่รูนครบ 6 เม็ดตามสาย แรงขึ้นตามชั้น และรูนมีผลจริงตอนสู้', () => {
  const R = DATA.runes; let was = 0; assert.ok(!towerFloor(95).runes);
  for (let f = T.hall; f <= T.max; f++) { const F = towerFloor(f); for (const id of F.heroes) { const r = F.runes[id]; assert.equal(r.sets.reduce((a, k) => a + R.sets[k].n, 0), R.slots.length); assert.ok(r.star <= R.maxStar && r.lv <= R.rate.length); const a = make({ heroes: all(1, 15) }).runeAdvice(id); assert.deepEqual([...new Set(r.sets)], a.sets.map(q => q[0])); assert.deepEqual(r.subs, a.subs); } const v = F.runes[F.lead]; assert.ok(v.star * 100 + v.lv >= was); was = v.star * 100 + v.lv; }
  const at = f => { const g = make({ tower: f - 1, heroes: all(3000, 15) }); g.setTeam(['pan', 'orion', 'suriyan', 'selene']); assert.ok(g.enterDungeon('tower', f), f); while (!g.mons.length) g.tick(1 / 30); return g; };
  const g = at(101); assert.ok(Math.abs(g.mons.reduce((a, m) => a + m.max, 0) / g.bossGate().hp - 1) < 1e-9); // หน้าสถิติบอกเลือดตรงกับที่สู้จริง
  for (const m of g.mons) { assert.ok(m.gear && m.crit > 0 && m.every <= (DATA.heroes[m.hero].every || 1.8)); }
  assert.ok(g.mons.some(m => m.every < (DATA.heroes[m.hero].every || 1.8))); const u = g.units[0], m = g.mons[0]; g.guard = () => 1; let n = 0; g.wound = () => n++; m.gear.multi = 1; m.hp = m.max * .5; g.gearHit(u, m); assert.equal(n, 1); assert.ok(m.hp > m.max * .5); // ตีซ้ำ ฟื้นชีวิต
  m.gear.counter = 1; g.strike(u.id, m, 1, { mark: true }); assert.equal(n, 2); g.strike(u.id, m, 1, {}); assert.equal(n, 2); // สวนกลับเฉพาะโจมตีปกติ
});
