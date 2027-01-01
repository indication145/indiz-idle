// ทุกบทต้องมีภาพและข้อมูลครบ: ฉาก 7 ชั้น แผนที่ หน้าบอส หมุด 10 จุด บรรยากาศ และเฟรมบอส
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const { DATA } = require('../game/core.js'), G = path.join(__dirname, '../game'), src = f => fs.readFileSync(path.join(G, f), 'utf8'), has = f => assert.ok(fs.existsSync(path.join(G, 'assets', f)), f);
const wide = f => fs.readFileSync(path.join(G, 'assets', f)).readUInt32BE(16);

test('ทุกบทมีภาพ หมุด และบรรยากาศครบ', () => {
  const road = Function(src('ui.js').match(/const ROAD = \{[\s\S]*?\};/)[0] + 'return ROAD')();
  const scenes = Function(src('scene.js').match(/const SCENES = \{[\s\S]*?\n\};/)[0] + 'return SCENES')();
  for (const b of DATA.biomes) {
    assert.equal(road[b.id] && road[b.id].length, DATA.perBiome, b.id); has(`map_${b.id}.webp`); has(`map_boss_${b.boss}.png`);
    for (const [x, y] of road[b.id]) assert.ok(x > 0 && x < 896 && y > 0 && y < 1152);
    const same = b.scenes.every(s => s.id === b.scenes[0].id);
    for (const s of b.scenes) {
      assert.equal(scenes[s.id].moods.length, same ? 10 : 5, s.id);
      for (const l of ['sky', 'cloud', 'far', 'hill', 'mid', 'gr', 'fg']) { has(`bg_${s.id}_${l}.png`); assert.ok(wide(`bg_${s.id}_${l}.png`) >= 480, s.id + l); }
    }
    for (const m of b.mons) assert.ok(DATA.monsters[m], m);
  }
});
test('แถบภาพบอสพอดีกับจำนวนเฟรมใน MON', () => {
  const mon = Function(src('view.js').match(/const MON = [\s\S]*?\n\}\)\)\(.*?\);/)[0] + 'return MON')();
  for (const id of new Set([...DATA.biomes, ...Object.values(DATA.dungeons)].map(b => b.boss))) { const m = mon[id]; assert.equal(wide(`b_${id}.png`), (m.c || 208) * Math.max(m.idle[0], m.attack[0]), id); assert.ok(m.attack[2] < m.attack[0] && DATA.monEl[id], id); }
});
test('บอสกลางบท: ด่าน x-5 กับ x-10 คนละตัว ธาตุเดียวกัน มอนสเตอร์ไม่ซ้ำข้ามบท', () => {
  const { Game } = require('../game/core.js'), g = new Game(), mids = new Set(), seen = new Set();
  for (const [i, b] of DATA.biomes.entries()) {
    assert.equal(g.biome(i * 10 + 5).boss, b.mid); assert.equal(g.biome(i * 10 + 5).bossName, b.midName); assert.equal(g.biome(i * 10 + 10).boss, b.boss); assert.equal(g.biome(70 + i * 10 + 5).boss, b.mid); assert.equal(g.biome(i * 10 + 1).id, b.id);
    assert.equal(DATA.monEl[b.mid], DATA.monEl[b.boss], b.id); has(`map_boss_${b.mid}.png`); mids.add(b.mid);
    for (const m of b.mons) { assert.ok(!seen.has(m), m); seen.add(m); }
  }
  assert.equal(mids.size, DATA.biomes.length);
});
test('แถบภาพมอนสเตอร์และบอสกลางบทพอดีกับ MON', () => {
  const mon = Function(src('view.js').match(/const MON = [\s\S]*?\n\}\)\)\(.*?\);/)[0] + 'return MON')();
  for (const [f, id, c] of [...Object.keys(DATA.monsters).map(m => ['m_' + m, m, 96]), ...DATA.biomes.map(b => ['b_' + b.mid, b.mid, 208])]) { const m = mon[id]; assert.ok(m && DATA.monEl[id], id); assert.equal(wide(f + '.png'), c * Math.max(m.idle[0], m.attack[0]), id); assert.ok(m.attack[2] < m.attack[0]); }
});
test('ฉากทุกฉากมีช่วงฟ้าโล่งสำหรับจอแนวนอน (SKY_CLEAR)', () => { const m = require('fs').readFileSync(__dirname + '/../game/scene.js', 'utf8').match(/const SKY_CLEAR = \{([^}]+)\}/)[1]; for (const b of require('../game/core.js').DATA.biomes) for (const c of b.scenes) { const id = c.id || c; require('assert').ok(new RegExp('\\b' + id + ': -?\\d+').test(m), String(id)); } });
test('รูปทีมบนแผนที่ไม่บังหมุดด่านอื่นและไม่หลุดขอบภาพ', () => {
  const s = src('ui.js'), cut = (a, b) => s.slice(s.indexOf(a), s.indexOf(b)), { ROAD, teamMark, PX } = Function(cut('const ROAD', 'const CH =') + cut('const PX', '// ป้ายเลขด่านของหมุด') + 'return { ROAD, teamMark, PX }')();
  for (const [id, road] of Object.entries(ROAD)) road.forEach((_, me) => {
    const [, b] = teamMark(road, me); assert.ok(b[0] >= 0 && b[2] <= 896, `${id} ${me + 1}`);
    road.forEach(([x, y], i) => { if (i === me) return; const p = i % 5 === 4 ? [x - 21 * PX, y - 35 * PX, x + 21 * PX, y + 7 * PX] : [x - 10 * PX, y - 21 * PX, x + 10 * PX, y + 6 * PX];
      const on = Math.max(0, Math.min(b[2], p[2]) - Math.max(b[0], p[0])) * Math.max(0, Math.min(b[3], p[3]) - Math.max(b[1], p[1])) / ((p[2] - p[0]) * (p[3] - p[1])); assert.ok(on < .45, `${id} ทีมที่ ${me + 1} บังหมุด ${i + 1} ${Math.round(on * 100)}%`); });
  });
  assert.equal(teamMark(ROAD.day, -3), null);
});
