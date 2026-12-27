// ของแจกและการแก้ค่าจากแอดมิน: node --test tests/admin.test.js
const { test } = require('node:test'), A = require('node:assert'), { Game, DATA, OPS, applyOps, cleanSave } = require('../game/core.js'), copy = o => JSON.parse(JSON.stringify(o));
const make = () => new Game({ heroes: { suriyan: { lv: 5, star: 2, dup: 0 } }, team: ['suriyan'], best: 8, stage: 8, gems: 100, gold: 50, guide: 7 }, () => .5);
test('ทุกช่องใช้ได้จริง และเซฟเดิมไม่ถูกแตะ', () => {
  const s = make().s, was = copy(s); for (const k in OPS) { const r = applyOps(s, { add: { [k]: 1 } }); if (!/^key/.test(k)) A.equal(r.list.length, 1, k); A.deepEqual(copy(cleanSave(r.save)), copy(r.save), k); } A.deepEqual(copy(s), was);
});
test('เพิ่ม ตั้งค่า และให้ฮีโร่ใหม่ ค่าผิดถูกตัด', () => {
  const s = make().s, r = applyOps(s, { add: { gems: 50, gold: -999, 'mat.soul': 3, nope: 5, __proto__x: 1 }, set: { best: 3, 'hero.nyx.star': 99, kills: '5' } });
  A.equal(r.save.gems, 150); A.equal(r.save.gold, 0); A.equal(r.save.mats.soul, 3); A.equal(r.save.best, 3); A.equal(r.save.stage, 3); A.equal(r.save.heroes.nyx.star, DATA.maxStar); A.equal(r.save.kills, 0);
  A.deepEqual(r.list.find(x => x[0] === 'gems'), ['gems', 100, 150]); for (const bad of [null, 5, {}, { add: 5 }, { add: { gems: NaN } }, { add: { constructor: 1 } }]) A.deepEqual(applyOps(s, bad).list, []);
});
test('พรีเมียมต่อวันจากของเดิม', () => { const s = make().s, now = 1e12; s.shop.until = now + 864e5; A.equal(applyOps(s, { add: { premium: 30 } }, now).save.shop.until, now + 31 * 864e5); A.equal(applyOps(s, { set: { premium: 0 } }, now).save.shop.until, 0); });
test('รับแต่ละเลขครั้งเดียว แม้ส่งซ้ำหรือโหลดเซฟใหม่', () => {
  let g = make(); const m = [{ id: 7, ops: { add: { gems: 10 } }, note: 'ชดเชย' }, { id: 9, ops: { set: { 'hero.nyx.lv': 20, best: 4 } } }, { id: 'x', ops: {} }, null];
  const o = g.takeMail(m); A.equal(o.length, 2); A.equal(o[0].note, 'ชดเชย'); A.equal(g.s.gems, 110); A.equal(g.s.heroes.nyx.lv, 20); A.equal(g.s.stage, 4); A.deepEqual(g.s.team, ['suriyan']); for (let i = 0; i < 200; i++) g.tick(.05);
  A.equal(g.takeMail(m).length, 0); g = new Game(cleanSave(copy(g.s))); A.equal(g.takeMail(m).length, 0); A.deepEqual(g.s.mail, [7, 9]);
});
test('รับระหว่างสู้ดันเจี้ยนได้ ไม่หลุดจากดันเจี้ยน', () => { const g = make(); g.s.best = g.s.stage = 20; const id = Object.keys(DATA.dungeons)[0]; A.ok(g.enterDungeon(id, 1)); g.takeMail([{ id: 1, ops: { add: { gems: 5 }, set: { best: 15 } } }]); A.ok(g.dg); for (let i = 0; i < 100; i++) g.tick(.05); g.leaveDungeon(); A.ok(g.s.stage <= g.s.best); });
test('แอดมินส่งพรีเมียม+ ทางจดหมาย: กดรับแล้วใช้สิทธิ์ได้ทันที และอยู่ต่อหลังโหลดเซฟ', () => {
  const g = make(); A.equal(g.plus(), false); g.putMail([{ id: 5, kind: 'gift', ops: { add: { plus: 30 } } }]); A.deepEqual(g.claimMail(5).list, [['plus', 0, 30]]);
  A.ok(g.plus() && g.premium()); A.equal(g.topSpeed(), DATA.speed.plus); A.ok(new Game(cleanSave(copy(g.s))).plus());
});
test('ปุ่มลัดในหน้าแอดมินชี้ช่องที่มีจริง', () => {
  const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '../game/admin/admin.js'), 'utf8'), q = [...src.match(/const QUICK = (.*);/)[1].matchAll(/'([a-z.]+)', \d+\]/g)].map(m => m[1]);
  A.ok(q.includes('plus')); for (const k of q) A.ok(Object.hasOwn(OPS, k), k);
});
