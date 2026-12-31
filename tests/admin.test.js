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
test('ส่งรูน 6 ดาว +15 ออปชันเดียวกัน 3 แถวทางจดหมาย ใส่แล้วค่าขึ้นจริง และอยู่ต่อหลังโหลดเซฟ', () => {
  const g = make(), add = { 'rune.agility.aspd_red': 2, 'rune.agility.cdr_blue': 2, 'rune.assault.crit_green': 2 }; for (const k in add) A.match(k, /^[a-z0-9_]+(\.[a-z0-9_]+){0,2}$/); // รูปแบบที่ check_ops ใน admin.sql รับ
  g.putMail([{ id: 3, kind: 'gift', ops: { add } }]); A.deepEqual(g.mailLoss(g.mails()[0]), []); A.deepEqual(g.claimMail(3).list, Object.keys(add).map(k => [k, 0, 2])); A.equal(g.claimMail(3), null);
  const h = new Game(cleanSave(copy(g.s))), l = h.s.runes.list; A.deepEqual(copy(l), copy(g.s.runes.list)); A.equal(new Set(l.map(r => r.id)).size, 6);
  for (const r of l) { A.equal(r.star, 6); A.equal(r.lv, 15); A.equal(r.sub.length, 3); A.equal(r.sub.reduce((a, q) => a + q[2], 0), 8); A.ok(DATA.runes.colors[r.c].subs.includes(r.sub[0][0])); }
  const at = { red: 0, blue: 2, green: 4 }; for (const r of l) A.notEqual(h.equip(r.id, 'suriyan', at[r.c]++), false);
  const t = h.runeStat('suriyan'), S = DATA.runes.stats; for (const [k, set] of [['aspd', DATA.runes.sets.agility.v], ['cdr', 0], ['crit', DATA.runes.sets.assault.v]]) A.ok(Math.abs(t[k] - S[k].per * 6 * 8 * 2 - set) < 1e-9, k + ' ' + t[k]);
  A.deepEqual(applyOps(h.s, { set: { 'rune.agility.aspd_red': 5 }, add: { 'rune.agility.cdr_blue': -1 } }).list, []); A.equal(applyOps(h.s, { add: { 'rune.life.hp_blue': 999 } }).save.runes.list.length, 16);
});
test('ส่งรูนแถว 4 Lv.4 ทางจดหมาย ครบทุกชนิด ล็อกให้ และอยู่ต่อหลังโหลดเซฟ', () => {
  const g = make(), X = DATA.runes.row4, add = {}; for (const k in X.kinds) add[`rune4.${k}_${X.kinds[k].colors[0]}.rage`] = 1;
  for (const k in add) { A.ok(OPS[k], k); A.match(k, /^[a-z0-9_]+(\.[a-z0-9_]+){0,2}$/); }
  g.putMail([{ id: 4, kind: 'gift', ops: { add } }]); A.deepEqual(g.claimMail(4).list, Object.keys(add).map(k => [k, 0, 1]));
  const h = new Game(cleanSave(copy(g.s))), l = h.s.runes.list; A.deepEqual(copy(l), copy(g.s.runes.list)); A.deepEqual(l.map(r => r.x[0]).sort(), Object.keys(X.kinds).sort());
  for (const r of l) { const K = X.kinds[r.x[0]]; A.deepEqual([r.x[1], r.star, r.lv, r.lock], [4, 6, 15, true]); A.ok(K.pair.every(p => r.sub.some(q => q[0] === p)) && r.sub.every(q => DATA.runes.colors[r.c].subs.includes(q[0]))); }
  const p = make(); p.putMail([{ id: 5, kind: 'gift', ops: { add: { 'rune.rage.atk_red': 1 } } }]); p.claimMail(5); A.equal(p.s.runes.list[0].x, undefined); A.equal(p.s.runes.list[0].lock, false);
});
