// กระเป๋าไอเทมและกล่อง SSR
const { test } = require('node:test'), A = require('node:assert'), fs = require('fs'), path = require('path'), { Game, DATA, OPS, cleanSave, soulOnly } = require('../game/core.js'), copy = o => JSON.parse(JSON.stringify(o));
const make = o => new Game({ v: 1, eco: 2, stage: 9, best: 9, heroes: { suriyan: { lv: 5, star: 1, dup: 0 } }, team: ['suriyan'], ...o });
test('กล่องสุ่ม: ได้ SSR 1 องค์ ไม่แตะการันตี ไม่มีฮีโร่ประจำดันพิเศษ', () => {
  const g = make({ boxes: { ssr: 200 }, pity: 7, ssr: 9 }), seen = new Set(); for (let i = 0; i < 200; i++) { const o = g.openBox('ssr'); A.equal(DATA.heroes[o.id].rare, 'SSR'); A.ok(!soulOnly(o.id)); seen.add(o.id); }
  A.equal(g.s.boxes.ssr, 0); A.equal(g.openBox('ssr'), null); A.deepEqual([g.s.pity, g.s.ssr], [7, 9]); A.deepEqual([...seen].sort(), g.boxIds().sort());
});
test('กล่องเลือก: ได้องค์ที่เลือก ตัวซ้ำนับเพิ่ม เลือกตัวนอกรายการไม่ได้และกล่องไม่หาย', () => {
  const g = make({ boxes: { pick: 2 } }); for (const bad of [undefined, 'phana', 'circe', 'zzz', 'elf_fire']) A.equal(g.openBox('pick', bad), null); A.equal(g.s.boxes.pick, 2);
  A.deepEqual(g.openBox('pick', 'orion'), { id: 'orion', isNew: true }); A.deepEqual(g.openBox('pick', 'orion'), { id: 'orion', isNew: false }); A.equal(g.s.heroes.orion.dup, 1); A.equal(g.s.boxes.pick, 0);
  A.equal(g.openBox('constructor'), null);
});
test('เกมใหม่ต้องอัญเชิญก่อนจึงเปิดกล่องได้', () => { const g = new Game(); g.s.boxes.ssr = 1; A.equal(g.openBox('ssr'), null); A.equal(g.s.boxes.ssr, 1); });
test('ได้กล่องจากจดหมายและรางวัล อยู่ครบหลังล้างเซฟ', () => {
  const g = make(); for (const k in DATA.boxes) A.ok(OPS['box.' + k]); g.putMail([{ id: 5, kind: 'gift', title: 'ก', ops: { add: { 'box.pick': 1 } } }]); A.ok(g.claimMail(5)); A.equal(g.s.boxes.pick, 1);
  g.gain({ box: { ssr: 2 } }); A.deepEqual(copy(cleanSave(copy(g.s)).boxes), { pick: 1, ssr: 2 }); A.deepEqual(copy(cleanSave({ ...copy(g.s), boxes: { ssr: -5, x: 3 } }).boxes), { ssr: 0 });
});
test('ภาพและปุ่มครบ เปิดกล่องแล้วส่งเซฟทันที', () => {
  const G = path.join(__dirname, '../game/'), ui = fs.readFileSync(G + 'ui.js', 'utf8'), html = fs.readFileSync(G + 'index.html', 'utf8'); for (const k in DATA.boxes) A.ok(fs.existsSync(`${G}assets/items/box_${k}.webp`));
  A.ok(fs.existsSync(G + 'assets/ui/icons/bag.png')); A.match(html, /id="ribSack"/); A.match(html, /id="i-bag"/); A.match(ui, /function boxOpen\([^\n]+\n[^\n]*await roll\(g => g\.openBox/);
});
