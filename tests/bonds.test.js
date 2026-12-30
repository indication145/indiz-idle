// ทดสอบธาตุแพ้ทางและโบนัสทีม: รัน  node --test tests/bonds.test.js
const test = require('node:test'), assert = require('node:assert');
const { DATA, Game, versus, cleanSave } = require('../game/core.js');
const rng = seed => () => (seed = seed * 16807 % 2147483647) / 2147483647, near = (a, b, t = .02) => assert.ok(Math.abs(a / b - 1) < t, `${a} ควรใกล้ ${b}`);
const make = (team, own = team) => new Game({ stage: 3, best: 3, auto: false, heroes: Object.fromEntries(own.map(i => [i, { lv: 10, star: 1 }])), team }, rng(7));
const fight = g => { while (g.phase !== 'fight') g.tick(.02); for (const m of g.mons) { m.hp = m.max = 1e9; m.cd = 1e9; } for (const u of g.units) u.cd = 1e9; return g; };

test('น้ำ > ไฟ > ไม้ > น้ำ และจันทร์เป็นกลาง', () => {
  assert.deepEqual([['water', 'fire'], ['fire', 'leaf'], ['leaf', 'water']].map(p => versus(...p)), [1, 1, 1]);
  assert.deepEqual([['fire', 'water'], ['leaf', 'fire'], ['water', 'leaf']].map(p => versus(...p)), [-1, -1, -1]);
  for (const e of Object.keys(DATA.elements)) assert.ok(versus('moon', e) === 0 && versus(e, 'moon') === 0 && versus(e, e) === 0);
  for (const k of [...Object.keys(DATA.monsters), ...DATA.biomes.map(b => b.boss)]) assert.ok(DATA.elements[DATA.monEl[k]], k);
});
test('ดาเมจตามธาตุ ทั้งตีและโดนตี', () => {
  const g = fight(make(['suriyan'])), m = g.nearest(), u = g.units[0], sum = f => { let s = 0; for (let i = 0; i < 600; i++) s += f(); return s; };
  const out = el => { m.el = el; return sum(() => { const b = m.hp; g.strike('suriyan', m, 100); return b - m.hp; }); }, got = el => { m.el = el; return sum(() => { u.hp = u.max; m.cd = 0; g.tick(.001); m.cd = 1e9; return u.max - u.hp; }); };
  const a = out('moon'), b = got('moon'); near(out('leaf') / a, 1.25); near(out('water') / a, .8); near(got('water') / b, 1.25); near(got('leaf') / b, .8);
});
test('ลำดับทีมที่จัดเองคงอยู่ และคนหน้าสุดโดนตีก่อน', () => {
  const own = ['pan', 'suriyan', 'chandra', 'triton'], g = make(['pan', 'suriyan'], own);
  assert.ok(g.setTeam(['chandra', 'suriyan', 'pan'])); assert.deepEqual(g.units.map(u => u.id), ['chandra', 'suriyan', 'pan']);
  assert.ok(g.spot('chandra').x > g.spot('pan').x);
  assert.deepEqual(new Game(cleanSave(JSON.parse(JSON.stringify(g.s))), rng(3)).s.team, ['chandra', 'suriyan', 'pan']);
  assert.deepEqual(g.joinTeam(['pan', 'suriyan'], 'triton'), ['pan', 'suriyan', 'triton']); assert.deepEqual(g.joinTeam(['suriyan', 'chandra'], 'pan'), ['pan', 'suriyan', 'chandra']);
  fight(g); g.mons[0].cd = 0; g.tick(.001); assert.ok(g.units[0].hp < g.units[0].max && g.units[1].hp === g.units[1].max);
});
test('ทีมสำเร็จรูป 3 ทีม: ลงดันเจี้ยนด้วยอีกทีม แล้วกลับเป็นทีมลงด่าน', () => {
  const g = make(['pan', 'suriyan'], ['pan', 'suriyan', 'chandra', 'triton']), s = g.s; s.best = 99;
  assert.deepEqual(s.teams, [['pan', 'suriyan'], [], []]);
  assert.ok(!g.setTeams([[], ['triton'], []], 0)); assert.ok(!g.setTeams([['pan'], ['nyx'], []], 0)); assert.ok(g.setTeams([['pan', 'suriyan'], ['chandra', 'triton'], []], 0));
  const id = Object.keys(DATA.dungeons)[0]; assert.ok(!g.enterDungeon(id, 1, 2)); assert.ok(g.enterDungeon(id, 1, 1));
  assert.deepEqual(g.units.map(u => u.id), ['chandra', 'triton']); assert.ok(g.units.every(u => u.hp === g.stat(u.id).hp));
  const back = new Game(cleanSave(JSON.parse(JSON.stringify(s))), rng(3)); assert.deepEqual(back.s.team, ['pan', 'suriyan']); assert.deepEqual(back.s.teams[1], ['chandra', 'triton']);
  assert.ok(g.setTeams([['suriyan'], ['chandra', 'triton'], []], 0)); assert.deepEqual(s.team, ['chandra', 'triton']);
  g.leaveDungeon(); assert.deepEqual(g.units.map(u => u.id), ['suriyan']);
  assert.ok(g.setTeams(s.teams, 1)); assert.deepEqual(s.team, ['chandra', 'triton']);
});
test('โบนัสสายและธาตุ', () => {
  const kinds = ids => make(ids).bonds().map(b => `${b.type}:${b.key || ''}${b.n}`);
  assert.deepEqual(kinds(['suriyan']), []);
  assert.deepEqual(kinds(['suriyan', 'chandra', 'triton']), ['cls:attack3']);
  assert.deepEqual(kinds(['suriyan', 'tharawadi', 'chandra', 'phana']), ['cls:attack2', 'allEl:4']);
  assert.deepEqual(kinds(['suriyan', 'hestia', 'hephaestus', 'thetis']), ['same:fire3', 'allCls:4']);
  assert.deepEqual([1, 2, 3, 4].map(n => make(['suriyan', 'hestia', 'hephaestus', 'eos'].slice(0, n)).bonds().find(b => b.type === 'same')).map(b => b ? b.add.atk : 0), [0, .05, .1, .15]);
});
test('โบนัสมีผลเฉพาะคนในทีม และไม่ทำให้เลือดเพี้ยนตอนทีมเปลี่ยน', () => {
  const own = ['suriyan', 'chandra', 'thetis', 'selene', 'pan', 'hephaestus'], solo = make(['suriyan'], own).stat('suriyan'), g = make(['suriyan', 'chandra'], own);
  near(g.stat('suriyan').atk / solo.atk, 1.08, 1e-9); assert.ok(g.setTeam(['suriyan', 'pan'])); near(g.stat('suriyan').atk / solo.atk, 1, 1e-9); near(g.stat('chandra').atk, make(['suriyan'], own).stat('chandra').atk, 1e-9);
  g.setTeam(['thetis', 'selene']); near(g.stat('thetis').cd, DATA.heroes.thetis.cd * .92, 1e-9);
  assert.ok(g.power(['suriyan', 'chandra']) > g.power(['suriyan']) + g.power(['chandra'])); assert.equal(g.bondSum(), g.bondSum(g.s.team));
  const p = new Game({ gems: 1e5, freeDay: 'x' }, rng(3)); for (let i = 0; i < 12; i++) p.pull(1); for (const u of p.units) near(u.max, p.stat(u.id).hp, 1e-9);
});
test('พลังรายตัวรวมกันเท่ากับพลังทีม', () => { const ids = ['suriyan', 'chandra'], g = new Game({ eco: 2, heroes: Object.fromEntries(ids.map(id => [id, { lv: 40, star: 5, dup: 0 }])), team: ids }); const l = g.powerOf(); assert.deepEqual(l.map(r => r.id), g.s.team); assert.ok(l.every(r => r.hit > 0 && r.live > 0)); assert.ok(Math.abs(l.reduce((a, r) => a + r.hit + r.live, 0) - g.power()) < 1e-6 * g.power()); });
