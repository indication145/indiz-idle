// ดันเจี้ยนพิเศษ: node --test tests/soul.test.js
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), Core = require('../game/core.js'), { Game, DATA, cleanSave } = Core;
const D = DATA.souls, L = D.list, ID = 's_circe', S = L[ID], DAY = 864e5, at = (d, h = 12) => { Core.clock = () => Date.parse('2027-02-01T00:00:00+07:00') + d * DAY + h * 36e5; };
const rng = x => () => (x = x * 16807 % 2147483647) / 2147483647, copy = o => JSON.parse(JSON.stringify(o));
S.start = { 1: '2027-02-01', 2: '' };
const T = ['tharawadi', 'triton', 'proteus', 'thetis'], make = (o = {}, seed = 5) => { const t = o.team || T; return new Game({ ...Core.newSave(), eco: 2, best: 300, stage: 300, push: false, heroes: Object.fromEntries(t.map(id => [id, { lv: 2000, star: 12, dup: 0 }])), team: t, teams: [t, [], []], ...o }, rng(seed)); };
const play = g => { assert.ok(g.enterDungeon(ID, 1)); g.ev.length = 0; for (let i = 0; i < 8000; i++) { g.tick(.05); const e = g.ev.find(e => e.type === 'loot' || e.type === 'fail'); if (e) { for (let j = 0; j < 40 && g.dg; j++) g.tick(.05); return e; } g.ev.length = 0; } assert.fail('สู้ไม่จบ'); };

test('ข้อมูลตู้ครบ: ฮีโร่ บุกยึด ภาพ มอนสเตอร์', () => {
  for (const [id, d] of Object.entries(L)) {
    assert.ok(!DATA.dungeons[id] && id !== 'tower'); assert.equal(DATA.heroes[d.hero].rare, 'SSR'); assert.ok(fs.existsSync(`${__dirname}/../game/assets/dg_soul_${d.hero}.webp`));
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
  at(0); const s = copy(make().s); s.soul = { id: 'toString', start: '<b>', day: 5, n: -4, win: 'x', miss: 99 }; assert.deepEqual(cleanSave(s).soul, { id: '', start: '', day: '', n: 0, win: 0, miss: D.pity - 1 }); delete s.soul; assert.equal(new Game(cleanSave(s)).soulLeft(ID), D.daily);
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
