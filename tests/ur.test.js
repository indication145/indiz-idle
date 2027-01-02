// ฮีโร่ UR ช่วงทดสอบ: ได้จากหน้าแอดมินเท่านั้น ห้ามหลุดไปทางอื่น และต้องมีภาพ ท่า เสียงครบ
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const Core = require('../game/core.js'), { DATA, Game } = Core, G = path.join(__dirname, '../game'), read = f => fs.readFileSync(path.join(G, f), 'utf8'), URS = Object.keys(DATA.ur);
const fresh = () => new Game({ v: 1, eco: 2, stage: 30, best: 30, heroes: { suriyan: { lv: 50, star: 1, dup: 0 } }, team: ['suriyan'] });
test('ไม่อยู่ในรายชื่อฮีโร่ทั่วไป และไม่ออกจากทางใดเลย', () => {
  const g = fresh(); assert.ok(URS.includes('hades'));
  const none = (l, n) => { for (const id of URS) assert.ok(!JSON.stringify(l).includes(id), n + ' ' + id); };
  none(Object.keys(DATA.heroes), 'รายชื่อ'); none(g.boxIds(), 'กล่อง'); none(g.pullIds(), 'ฮีโร่แจก'); none(DATA.banners, 'ตู้'); none(DATA.souls, 'ดันพิเศษ');
  for (const b in DATA.banners) { none(g.pullIds(b), b); g.setBanner(b); none(g.odds(), 'อัตรา ' + b); }
  for (const d of ['m_fire', 'm_water', 'm_leaf', 'm_moon']) for (const f of [1, 2, 3, 4]) none(g.dropHeroes(d, f), d);
  for (let f = 1; f <= 100; f++) none(Core.towerFloor(f), 'หอคอย ' + f);
});
test('แอดมินส่งได้ เก็บในเซฟได้ อัพดาวและรีเซ็ตได้', () => {
  for (const id of URS) {
    const g = fresh(); for (const k of ['lv', 'star', 'dup']) assert.ok(Core.OPS[`hero.${id}.${k}`], k);
    g.s.heroes[id] = { lv: 300, star: 1, dup: 40 }; const s = Core.cleanSave(JSON.parse(JSON.stringify(g.s))); assert.equal(s.heroes[id].lv, 300); assert.equal(s.heroes[id].star, 1);
    const h = new Game(s); h.setTeam([id, 'suriyan']); assert.ok(h.s.team.includes(id)); assert.ok(h.starUp(id)); assert.equal(h.s.heroes[id].star, 2); assert.ok(h.resetStar(id)); assert.equal(h.s.heroes[id].star, 1); assert.equal(h.s.heroes[id].dup, 40);
    for (let i = 0; i < 3000; i++) h.tick(.05);
  }
});
test('มีภาพ ท่า และเสียงครบ', () => {
  const fx = read('view.js').match(/const FX = '([^']+)'/)[1].split(' '), ult = read('ult.js'), aw = read('awake.js'), snd = read('sound.js'), hit = read('hit.js');
  for (const id of URS) {
    const look = DATA.heroes[id].skills.ult.look;
    for (const f of ['heroes/sprites/#.png', 'heroes/sprites/#_purple.png', 'heroes/sprites/#_red.png', 'heroes/covers/#.webp', 'heroes/art/#.webp', 'heroes/art/#_purple.webp', 'heroes/art/#_red.webp', 'heroes/cards/#.webp', 'heroes/cards/#_purple.webp', 'heroes/cards/#_red.webp', 'heroes/backdrops/#.webp', ...['normal', 'passive', 'ult'].flatMap(k => [`skills/#_${k}.png`, `skills/#_${k}_red.png`])]) assert.ok(fs.existsSync(path.join(G, 'assets', f.replace('#', id))), f);
    assert.match(ult, new RegExp(`\\n  ${look}\\(`)); assert.match(aw, new RegExp(`\\n  ${look}\\(`)); assert.match(snd, new RegExp(`\\n  ${look}\\(`));
    assert.match(hit, new RegExp(`\\b${id}: '\\w+'`)); const n = aw.match(new RegExp(`\\b${id}: \\{ n: '(\\w+)'`)); assert.ok(n && fx.includes(n[1]));
  }
  for (const f of ['ui/frames/UR.webp', 'ui/frames/UR_sq.webp']) assert.ok(fs.existsSync(path.join(G, 'assets', f)));
});
