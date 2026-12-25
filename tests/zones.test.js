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
