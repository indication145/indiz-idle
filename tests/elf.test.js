// ภูตธาตุ: ตัวละครระดับ N จากการรีเซ็ตดาว มีแค่โจมตีปกติ  รัน: node --test tests/elf.test.js
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const { DATA, Game, cleanSave } = require('../game/core.js'), { Arena, cleanSnap, snapOf, bot } = require('../game/arena.js');
const K = Object.keys(DATA.elves), ID = K.map(k => 'elf_' + k), seq = () => { let n = 7; return () => (n = n * 16807 % 2147483647) / 2147483647; };
const make = (o = {}) => new Game({ stage: 3, best: 60, heroes: { hestia: { lv: 20, star: 1, dup: 0 } }, team: ['hestia'], cards: {}, ...o }, seq());

test('มีครบ 4 ธาตุ ระดับ N ไม่มีพาสซีฟและอัลติ และมีไฟล์ภาพ', () => {
  assert.deepEqual(K.sort(), Object.keys(DATA.elements).sort());
  for (const id of ID) { const d = DATA.heroes[id]; assert.equal(d.rare, 'N'); assert.ok(d.skills.normal.text && DATA.classes[d.cls]); assert.deepEqual([d.skills.passive, d.skills.ult], [{}, {}]);
    for (const f of [`heroes/sprites/${id}.png`, `heroes/covers/${id}.webp`, `skills/${id}_normal.png`]) assert.ok(fs.existsSync(path.join(__dirname, '../game/assets', f)), f); }
});
test('ไม่หลุดเข้ากาชา หอคอย และคู่ซ้อมอารีน่า', () => {
  const g = make(); assert.ok(!Object.keys(DATA.heroes).some(id => ID.includes(id))); assert.ok(!Object.keys(g.odds()).some(id => ID.includes(id)));
  for (let i = 0; i < 40; i++) assert.ok(!bot(1000 + i * 40, i).team.some(id => ID.includes(id)));
});
test('ได้ภูตตัวแรกแล้วเข้าร่วมเอง จำนวนไม่ลด ใช้หมดแล้วตัวที่ลงสนามไม่หาย', () => {
  const g = make({ heroes: { suriyan: { lv: 1, star: 5, dup: 0 } }, team: ['suriyan'], mats: { fire: 9999 }, cards: { fire: 2 } });
  assert.deepEqual(g.s.heroes.elf_fire, { lv: 1, star: 1, dup: 0 }); assert.equal(g.s.cards.fire, 2); assert.ok(!g.s.heroes.elf_moon); assert.deepEqual(g.s.team, ['suriyan']);
  assert.ok(!g.feedList('suriyan').some(x => x.id === 'elf_fire')); assert.ok(g.starUp('suriyan', ['card_fire', 'card_fire'])); assert.equal(g.s.cards.fire, 0); assert.ok(g.s.heroes.elf_fire);
  const r = make({ heroes: { hestia: { lv: 1, star: 6, dup: 0 } } }); assert.ok(r.resetStar('hestia')); assert.ok(r.s.cards.fire > 0 && r.s.heroes.elf_fire);
  const m = make(); m.takeMail([{ id: 1, ops: { add: { 'card.moon': 3 } } }]); assert.ok(m.s.heroes.elf_moon); assert.equal(m.s.cards.moon, 3);
});
test('เกมใหม่ที่ยังไม่มีฮีโร่: ภูตไม่ทำให้ข้ามการอัญเชิญครั้งแรก', () => {
  const g = make({ heroes: {}, team: [], best: 1, stage: 1, cards: { fire: 2 } }); assert.ok(g.noHero()); assert.equal(g.ssrLeft(), 1); g.addHero('hestia'); g.joinElves(); assert.ok(!g.noHero() && g.s.heroes.elf_fire);
});
test('อัพดาว รีเซ็ต ย่อยไม่ได้ เซฟปลอมดาวหรือตัวซ้ำถูกล้าง เลเวลอยู่ครบ', () => {
  const g = make({ cards: { leaf: 5 } }), id = 'elf_leaf'; assert.equal(g.starCost(id), null); assert.equal(g.resetGain(id), null); assert.equal(g.starReady(id), false); assert.equal(g.starUp(id), null); assert.ok(!g.meltList().some(x => x.id === id));
  g.s.gold = 1e9; const lv = g.s.heroes[id].lv; g.levelUp ? g.levelUp(id, 5) : g.s.heroes[id].lv = 6; const c = cleanSave({ ...g.s, heroes: { ...g.s.heroes, elf_leaf: { lv: 6, star: 15, dup: 9, used: { at: 15 } } } }); assert.deepEqual(c.heroes[id], { lv: 6, star: 1, dup: 0 }); assert.ok(lv === 1);
});
test('ลงสนามได้ โจมตีโดน ไม่มีอัลติ นับโบนัสธาตุ', () => {
  for (const id of ID) {
    const g = make({ stage: 1, cards: Object.fromEntries(K.map(k => [k, 1])), auto: true }); assert.ok(g.setTeam([id])); let hit = 0, ult = 0;
    for (let i = 0; i < 3600; i++) { g.tick(1 / 60); assert.equal(g.cast(id), false); for (const e of g.ev.splice(0)) { if (e.type === 'skill') ult++; if (e.type === 'hit' || e.type === 'dmg') hit++; } }
    assert.ok(g.s.kills > 0, id + ' ฆ่าไม่ได้'); assert.equal(ult, 0);
  }
  const g = make({ cards: { fire: 1 } }); assert.ok(JSON.stringify(g.bonds(['hestia', 'elf_fire'])) !== JSON.stringify(g.bonds(['hestia'])));
});
test('อารีน่า: ทีมที่มีภูตสู้จบได้ ผลเท่าเดิมทุกครั้ง', () => {
  const g = make({ cards: { fire: 1, leaf: 1 } }), a = cleanSnap(snapOf(g.s, ['elf_leaf', 'hestia', 'elf_fire'])); assert.deepEqual(a.team, ['elf_leaf', 'hestia', 'elf_fire']);
  const go = seed => { const x = new Arena(a, bot(1000, 3), seed); return [x.run(), x.t, x.result]; }; assert.ok(['win', 'lose'].includes(go(42)[2])); assert.deepEqual(go(42), go(42));
});
test('ภูตธาตุตั้งเป็นรูปโปรไฟล์ได้ และเซฟจำไว้', () => {
  const ui = fs.readFileSync(path.join(__dirname, '../game/ui.js'), 'utf8');
  assert.match(ui, /const pickIcon = [^\n]*\.\.\.ELVES/);
  for (const k in DATA.cards) { const s = cleanSave({ v: 1, eco: 2, best: 5, stage: 5, heroes: { suriyan: { lv: 1, star: 1, dup: 0 }, ['elf_' + k]: { lv: 1, star: 1, dup: 0 } }, team: ['suriyan'], icon: 'elf_' + k }); assert.equal(s.icon, 'elf_' + k); }
});
