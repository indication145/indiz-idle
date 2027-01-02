// ดันเจี้ยนพิเศษ: node --test tests/soul.test.js
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), Core = require('../game/core.js'), { Game, DATA, cleanSave } = Core;
const D = DATA.souls, L = D.list, ID = 's_circe', S = L[ID], DAY = 864e5, at = (d, h = 12) => { Core.clock = () => Date.parse('2027-02-01T00:00:00+07:00') + d * DAY + h * 36e5; };
const rng = x => () => (x = x * 16807 % 2147483647) / 2147483647, copy = o => JSON.parse(JSON.stringify(o));
S.start = { 1: '2027-02-01', 2: '' };
const T = ['tharawadi', 'triton', 'proteus', 'thetis'], make = (o = {}, seed = 5) => { const t = o.team || T; return new Game({ ...Core.newSave(), eco: 2, best: 300, stage: 300, push: false, heroes: Object.fromEntries(t.map(id => [id, { lv: 2000, star: 12, dup: 0 }])), team: t, teams: [t, [], []], ...o }, rng(seed)); };
const play = g => { assert.ok(g.enterDungeon(ID, 1)); g.ev.length = 0; for (let i = 0; i < 8000; i++) { g.tick(.05); const e = g.ev.find(e => e.type === 'loot' || e.type === 'fail'); if (e) { for (let j = 0; j < 40 && g.dg; j++) g.tick(.05); return e; } g.ev.length = 0; } assert.fail('สู้ไม่จบ'); };

test('ข้อมูลตู้ครบ: ฮีโร่ บุกยึด ภาพ มอนสเตอร์', () => {
  for (const [id, d] of Object.entries(L)) {
    assert.ok(!DATA.dungeons[id] && id !== 'tower'); assert.equal(DATA.heroes[d.hero].rare, 'SSR'); assert.ok(fs.existsSync(`${__dirname}/../game/assets/dungeons/soul_${d.hero}.webp`));
    for (const m of d.mons) assert.ok(DATA.monEl[m]); for (const r of d.raid) { assert.ok(DATA.heroes[r.id] && ['atk', 'hp', 'ult', 'care'].includes(r.stat) && r.v); assert.notEqual(r.id, d.hero); }
    const up = d.raid.filter(r => r.v > 0); assert.ok(up.length >= 6 && up.length <= 8); assert.ok(up.some(r => 'NR'.includes(DATA.heroes[r.id].rare))); assert.ok(d.raid.some(r => r.v < 0));
  }
});
test('ฮีโร่ประจำตู้ไม่ออกจากกาชาทุกตู้ ฮีโร่แจกฟรี และครั้งที่การันตี', () => {
  assert.ok(!Object.values(DATA.banners).some(b => Core.soulOnly(b.up))); const g = make({ gems: 1e9 }, 9);
  for (const b in DATA.banners) { const o = g.odds(g.pullIds(), b); assert.ok(!(S.hero in o)); assert.ok(Math.abs(Object.values(o).reduce((a, x) => a + x, 0) - 100) < 1e-9); g.setBanner(b); for (let i = 0; i < 3000; i++) assert.notEqual(g.grantHero().id, S.hero); }
  for (let i = 0; i < 500; i++) assert.notEqual(g.giveHero('SSR').id, S.hero); assert.equal(g.pityLeft(), 0); // ไม่มีเซอร์ซีก็นับว่าครบ
});
test('เปิดตามวันของแต่ละเซิร์ฟเวอร์ ครบวันแล้วปิดเอง รวมไม่เกินรอบละ daily x days', () => {
  const g = make(); at(-2); assert.deepEqual([g.soulAt(ID).open, g.soulAt(ID).wait, g.canEnter(ID, 1)], [false, 2, false]); at(-1, 22.9); assert.ok(!g.canEnter(ID, 1)); at(-1, 23.1); assert.ok(g.canEnter(ID, 1));
  at(D.days - 1, 22.9); assert.ok(g.canEnter(ID, 1)); assert.equal(g.soulAt(ID).left, 1); at(D.days - 1, 23.1); assert.ok(!g.canEnter(ID, 1)); assert.deepEqual(g.soulList(), []);
  at(3); Core.server = 2; assert.ok(!g.canEnter(ID, 1)); assert.deepEqual(g.soulList(), []); Core.server = 1; assert.ok(!g.canEnter(ID, 2)); const low = make({ best: 5, stage: 5 }); assert.ok(!low.canEnter(ID, 1));
});
test('รอบเปิดจากหน้าแอดมิน (setSouls): เปิดปิดตามเวลาจริง แทนวันในโค้ด รอบผิดรูปถูกข้าม', () => {
  const T0 = Date.parse('2027-02-01T10:00:00+07:00'), H = 36e5, g = make(), HE = 's_heracles', now = h => { Core.clock = () => T0 + h * H; }, run = (id, a, b) => ({ id, start: T0 + a * H, stop: T0 + b * H });
  try {
    Core.setSouls([run(HE, 48, 480), run(ID, 0, 30), run('s_none', 0, 9), run('toString', 0, 9), run(ID, 9, 1), { id: ID, start: 'x', stop: 5 }, null]);
    now(-5); assert.deepEqual([g.soulAt(ID).open, g.soulAt(ID).wait, g.canEnter(ID, 1)], [false, 1, false]); now(-30); assert.equal(g.soulAt(ID).wait, 2); now(0); assert.ok(g.canEnter(ID, 1)); assert.equal(g.soulAt(ID).start, '2027-02-01'); assert.equal(g.soulAt(ID).left, 2);
    now(29.9); assert.equal(g.soulAt(ID).left, 1); assert.ok(g.canEnter(ID, 1)); now(30); assert.ok(!g.canEnter(ID, 1)); assert.deepEqual(g.soulList(), [HE]); assert.equal(g.soulAt(ID).left, 0);
    // แตะดูดันที่ยังไม่เปิด ความคืบหน้าของดันที่เปิดอยู่ต้องไม่หาย
    now(1); g.soulWin(ID); g.soulWin(ID); const keep = copy(g.s.soul); g.soulSure(HE); g.soulLeft(HE); g.allyWhy(HE, null, []); assert.deepEqual(g.s.soul, keep); assert.equal(g.soulLeft(ID), D.daily - 2);
    // ปิดระหว่างสู้: ชนะแล้วยังนับในรอบเดิม  ต่อวันปิด = รอบเดิม  รอบใหม่ = เริ่มนับใหม่
    now(31); g.soulWin(ID); assert.equal(g.s.soul.win, 3); Core.setSouls([run(ID, 0, 99)]); assert.ok(g.soulAt(ID).open); assert.equal(g.soulBox(ID).win, 3); now(200); Core.setSouls([run(ID, 0, 99), run(ID, 199, 300)]); assert.equal(g.soulSure(ID), 1); assert.equal(g.soulBox(ID).win, 0); assert.equal(g.s.soul.start, '2027-02-09');
    assert.equal(Core.soulDays(), 6 + 6); Core.setSouls([]); assert.deepEqual(g.soulList(), []); assert.ok(!g.canEnter(ID, 1));
  } finally { Core.setSouls(null); } at(0); assert.ok(g.soulAt(ID).open);
});
test('ชนะครั้งแรกได้ฮีโร่ ชนะครบ daily แล้วหมดวัน วันใหม่กลับมา กวาดล้างไม่ได้ แพ้ไม่เสียรอบ', () => {
  at(0); const g = make(), e = play(g); assert.equal(e.type, 'loot'); assert.deepEqual([e.hero.id, e.hero.isNew, e.first], [S.hero, true, true]); assert.ok(g.s.heroes[S.hero]); assert.equal(g.sweep(ID, 1), null); assert.equal(g.soulLeft(ID), D.daily - 1); assert.equal(g.s.team.join(), T.join());
  for (let i = 1; i < D.daily; i++) assert.equal(play(g).type, 'loot'); assert.equal(g.soulLeft(ID), 0); assert.ok(!g.canEnter(ID, 1)); at(1); assert.equal(g.soulLeft(ID), D.daily);
  const weak = make({ heroes: Object.fromEntries(T.map(id => [id, { lv: 20, star: 1, dup: 0 }])) }); assert.equal(play(weak).type, 'fail'); assert.equal(weak.soulLeft(ID), D.daily); assert.ok(!weak.dg);
});
test('โอกาสและการันตี: ไม่เกิน pity ครั้งต่อ 1 ตัว โหลดเซฟแล้วนับต่อ ตู้รอบใหม่เริ่มใหม่', () => {
  let all = 0; const days = 400;
  for (let k = 1; k <= days; k++) { let g = make({}, k * 97), miss = 0, got = 0; for (let d = 0; d < D.days; d++) { at(d); for (let i = 0; i < D.daily; i++) { const o = g.soulWin(ID); if (o.hero) { miss = 0; got++; } else { assert.ok(++miss < D.pity); assert.equal(o.n, D.stone); } if (!d && !i) assert.ok(o.hero); } if (d === 9) g = new Game(cleanSave(copy(g.s)), rng(k)); } assert.ok(got >= D.days * D.daily / D.pity); all += got; }
  assert.ok(Math.abs(all / days - 22.5) < .6, String(all / days));
  at(0); const g = make(); g.soulWin(ID); assert.equal(g.soulSure(ID), D.pity); S.start[1] = '2027-01-25'; assert.equal(g.soulSure(ID), 1); S.start[1] = '2027-02-01';
});
test('เซฟ: ค่าปลอมถูกตัด เซฟเก่าไม่มีช่องนี้เล่นต่อได้', () => {
  at(0); const s = copy(make().s); s.soul = { id: 'toString', start: '<b>', day: 5, n: -4, win: 'x', miss: 99, help: ['a@x', 5] }; assert.deepEqual(cleanSave(s).soul, { id: '', start: '', day: '', n: 0, win: 0, miss: D.pity - 1, help: [] }); delete s.soul; assert.equal(new Game(cleanSave(s)).soulLeft(ID), D.daily);
});
test('บุกยึด: มีผลเฉพาะในดันเจี้ยนนี้ เฉพาะคนในทีม และธาตุที่กำหนด', () => {
  at(0); const g = make(), a = g.stat('triton'); assert.equal(g.raidSum('atk', 'water'), 0); g.enterDungeon(ID, 1); const b = g.stat('triton'), sum = k => S.raid.filter(r => T.includes(r.id) && r.stat === k).reduce((x, r) => x + r.v, 0);
  assert.ok(Math.abs(b.atk / a.atk - 1 - sum('atk')) < 1e-9); assert.ok(Math.abs(b.hp / a.hp - 1 - sum('hp')) < 1e-9); assert.equal(g.raidSum('atk', 'fire'), 0); assert.ok(Math.abs(g.raidSum('care') - .5) < 1e-9);
  g.shield(g.units[0], .1); assert.ok(Math.abs(g.units[0].shield / g.units[0].max - .15) < 1e-9); g.leaveDungeon(); assert.equal(g.stat('triton').atk, a.atk);
  const red = make({ team: ['pan', 'orion', 'atalanta', 'chloris'] }), p = red.stat('pan').atk; red.enterDungeon(ID, 1); assert.ok(Math.abs(red.stat('pan').atk / p - .5) < 1e-9);
  const v = S.raid.find(r => r.id === 'orion'), old = v.v; v.v = -5; assert.ok(Math.abs(red.raidSum('atk', 'leaf') + D.cap) < 1e-9); v.v = old;
});
test('บอสดาวแดง 6 ใส่รูน 6 ดาว +15: เลือด พลังโจมตี และ DPS ที่ต้องใช้คิดรวมแล้ว', () => {
  at(0); assert.equal(S.star, DATA.maxStar); assert.deepEqual([D.gear.star, D.gear.lv], [6, 15]); for (const c in DATA.classes) assert.equal(D.gear.sets[c].reduce((a, k) => a + DATA.runes.sets[k].n, 0), DATA.runes.slots.length, c);
  const g = make(); g.enterDungeon(ID, 1); g.wave = DATA.wavesPerStage - 1; g.spawn(); const m = g.mons[0]; assert.ok(Math.abs(g.bossGate().hp / m.max - 1) < 1e-9); assert.ok(m.crit > .1 && m.crit < .5 && m.cdmg > 0);
  const top = m.max, atk = m.atk; S.star = 10; g.spawn(); assert.ok(g.mons[0].max < top && g.mons[0].atk < atk); S.star = 15;
});
test('บอสสู้ได้ไม่จำกัดเวลา ออกเองได้ และไม่มี DPS ขั้นต่ำ', () => {
  at(0); const g = make(); g.enterDungeon(ID, 1); g.wave = DATA.wavesPerStage - 1; g.phaseT = 0; for (let i = 0; i < 6000; i++) { g.tick(.05); for (const m of g.mons) m.hp = m.max; for (const u of g.units) { u.dead = false; u.hp = u.max; } assert.ok(!g.ev.some(e => e.type === 'fail')); g.ev.length = 0; }
  assert.ok(g.duel && g.dg); assert.equal(g.bossGate().dps, 0); g.leaveDungeon(); assert.ok(!g.dg);
});
test('บอสคือฮีโร่ประจำตู้ ใช้ท่าปกติ พาสซีฟ และอัลติใส่ทีมเรา', () => {
  at(0); const g = make({ heroes: Object.fromEntries(T.map(id => [id, { lv: 1500, star: 6, dup: 0 }])) }); g.enterDungeon(ID, 1); g.wave = DATA.wavesPerStage - 1; g.phaseT = 0; const seen = new Set(); let ult = 0;
  for (let i = 0; i < 700 && g.phase !== 'fail'; i++) { g.tick(.05); for (const m of g.mons) { if (m.hero) { assert.equal(m.hero, S.hero); assert.ok(m.lord); m.hp = m.max; } } for (const u of g.units) { if (!u.dead) u.hp = u.max; if (u.vulnT > 0) seen.add('vuln'); if (u.weakT > 0) seen.add('weak'); } for (const e of g.ev) { if (e.type === 'foeult') ult++; if (e.type === 'ouch') seen.add('hit'); } g.ev.length = 0; }
  assert.ok(ult >= 2, 'อัลติ ' + ult); assert.deepEqual([...seen].sort(), ['hit', 'vuln', 'weak']); g.leaveDungeon(); assert.ok(g.units.every(u => !(u.vulnT > 0) && !(u.weakT > 0)));
});
// ---------- ฮีโร่ตัวที่ 5 ที่ยืมเพื่อนมา
const W = 'abcdefgh', PAL = { who: W, name: 'เพื่อน', id: 'glaucus', lv: 700, star: 15 };
test('ยืมฮีโร่เพื่อน: ลงเป็นตัวที่ 5 แรงเท่าเจ้าของ ไม่มีรูน ได้บุกยึด และหายไปเมื่อจบรอบ', () => {
  at(0); const own = { ...Object.fromEntries(T.map(id => [id, { lv: 2000, star: 12, dup: 0 }])), glaucus: { lv: 3, star: 1, dup: 0 } }, g = make({ heroes: own }), mine = g.stat('glaucus').atk; g.rb.glaucus = { ...g.runeSum([]), atk: 9 };
  assert.ok(g.enterDungeon(ID, 1, 0, { ...PAL, email: 'x@x' })); assert.equal(g.units.length, 5); assert.equal(g.units[4].id, 'glaucus'); assert.equal(g.spot('glaucus'), DATA.allySlot); assert.ok(!('email' in g.ally));
  const a = g.stat('glaucus'), solo = make({ team: ['glaucus'], heroes: { glaucus: { lv: 700, star: 15, dup: 0 } } }); assert.ok(a.atk > mine * 50); assert.equal(g.runeStat('glaucus').atk, 0); assert.equal(g.form('glaucus'), 'red'); assert.ok(a.atk > solo.stat('glaucus').atk); // บุกยึดและโบนัสทีมบวกเพิ่ม
  g.rb = {}; assert.equal(g.withAlly(null, () => g.form('glaucus')), ''); assert.deepEqual(g.s.heroes.glaucus, own.glaucus); assert.ok(g.power() > 0);
  const mid = new Game(cleanSave(copy(g.s)), rng(3)); assert.deepEqual(mid.s.team, T); assert.equal(mid.units.length, 4); assert.equal(mid.ally, null); // ปิดเกมกลางคัน
  g.leaveDungeon(); assert.equal(g.ally, null); assert.equal(g.units.length, 4); assert.deepEqual(g.s.team, T); assert.deepEqual(g.s.soul.help, []);
});
test('ยืมฮีโร่เพื่อน: ตัวที่เราไม่มีก็สู้จบได้ ชนะแล้วซ้ำคนเดิมไม่ได้จนขึ้นวันใหม่ แพ้ไม่นับ', () => {
  at(0); const g = make(), go = p => { if (!g.enterDungeon(ID, 1, 0, p)) return ''; g.ev.length = 0; for (let i = 0; i < 8000; i++) { g.tick(.05); const e = g.ev.find(e => e.type === 'loot' || e.type === 'fail'); if (e) { for (let j = 0; j < 80 && g.dg; j++) g.tick(.05); return e.type; } g.ev.length = 0; } };
  const weak = make({ heroes: Object.fromEntries(T.map(id => [id, { lv: 1, star: 1, dup: 0 }])) }); weak.enterDungeon(ID, 1, 0, { ...PAL, lv: 1 }); weak.ev.length = 0; for (let i = 0; i < 4000 && !weak.ev.some(e => e.type === 'fail'); i++) weak.tick(.05); assert.deepEqual(weak.s.soul.help, []); assert.equal(weak.allyWhy(ID, PAL, T), '');
  assert.equal(go(PAL), 'loot'); assert.equal(g.dg, null); assert.deepEqual(g.s.soul.help, [W]); assert.ok(!g.s.heroes.glaucus); assert.equal(g.allyWhy(ID, { ...PAL, id: 'hypnos' }, T), 'used'); assert.ok(!g.enterDungeon(ID, 1, 0, PAL)); assert.deepEqual(cleanSave(copy(g.s)).soul.help, [W]);
  assert.equal(go({ ...PAL, who: 'hgfedcba' }), 'loot'); at(1); assert.equal(g.allyWhy(ID, PAL, T), '');
});
test('ยืมฮีโร่เพื่อน: ข้อมูลปลอม ตัวซ้ำในทีม ภูตธาตุ และดันอื่นใช้ไม่ได้', () => {
  at(0); const g = make(); for (const p of [{ ...PAL, who: 'x@x' }, { ...PAL, id: 'elf_fire' }, { ...PAL, id: '__proto__' }, { ...PAL, id: T[0] }, 'x']) { assert.ok(!g.enterDungeon(ID, 1, 0, p)); assert.equal(g.dg, null); }
  assert.ok(!g.enterDungeon('tower', 1, 0, PAL)); assert.ok(!g.enterDungeon('g_gold', 1, 0, PAL)); const c = Core.cleanAlly({ ...PAL, star: 99, lv: 1e9, name: '<b>'.repeat(99) }); assert.equal(c.star, DATA.maxStar); assert.equal(c.lv, 1e5); assert.ok(c.name.length <= 16);
  for (const id in DATA.heroes) if (!T.includes(id) && !DATA.heroes[id].elf) { const h = make({}, 7); assert.ok(h.enterDungeon(ID, 1, 0, { ...PAL, id })); for (let i = 0; i < 900 && h.dg; i++) h.tick(.05); } // ทุกตัวยืมได้ไม่พัง
});
test('ดันเฮราคลีส: บอสลุกเองครั้งเดียวแล้วจึงแพ้ ชนะได้ฮีโร่ ยังไม่เปิดก็ไม่เห็น', () => {
  const Q = L.s_heracles, team = ['prometheus', 'suriyan', 'medea', 'theia'], g = make({ team, heroes: Object.fromEntries(team.map(id => [id, { lv: 3000, star: 15, dup: 0 }])) }), was = Q.start; Q.start = { 1: '', 2: '' }; at(0); assert.ok(!g.soulList().includes('s_heracles') && !g.canEnter('s_heracles', 1));
  Q.start = { 1: '2027-02-01', 2: '' }; assert.ok(g.enterDungeon('s_heracles', 1)); assert.ok(Math.abs(g.raidSum('atk', 'fire') - .6) < 1e-9 && Math.abs(g.raidSum('ult') - .8) < 1e-9); let rise = 0, got = null;
  for (let i = 0; i < 20000 && !got; i++) { g.tick(.05); for (const e of g.ev) { if (e.type === 'rise') { rise++; const m = g.mons.find(m => m.hero); assert.ok(m.hp > 0 && m.risen && m.hp <= m.max * .67); } if (e.type === 'loot' || e.type === 'fail') got = e; } g.ev.length = 0; }
  assert.equal(got && got.type, 'loot'); assert.equal(rise, 1); assert.equal(got.hero.id, 'heracles'); assert.ok(g.s.heroes.heracles); assert.ok(new Game(cleanSave(copy(g.s))).s.heroes.heracles, 'โหลดเซฟแล้วฮีโร่ยังอยู่'); Q.start = was;
});
