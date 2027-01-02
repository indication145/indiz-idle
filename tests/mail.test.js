// กล่องจดหมาย: node --test tests/mail.test.js
const { test } = require('node:test'), A = require('node:assert'), { Game, DATA, MAILS, mailFix, cleanSave } = require('../game/core.js'), copy = o => JSON.parse(JSON.stringify(o));
const make = (o = {}) => new Game({ heroes: { suriyan: { lv: 5, star: 2, dup: 0 } }, team: ['suriyan'], best: 8, stage: 8, gems: 100, gold: 50, guide: 7, ...o }, () => .5), iso = d => new Date(Date.now() + d * 864e5).toISOString();
test('ของขวัญเข้ากล่อง รอกดรับ รับได้ครั้งเดียวแม้เซิร์ฟเวอร์ส่งซ้ำหรือโหลดเซฟใหม่', () => {
  let g = make(); const l = [{ id: 7, kind: 'sorry', title: 'ชดเชยเซิร์ฟเวอร์ล่ม', note: 'ขออภัย', at: iso(-1), until: iso(3), ops: { add: { gems: 10, 'mat.fire': 5 } } }, { id: 9, ops: { add: { gems: 1 } } }];
  let r = g.putMail(l); A.deepEqual([r.fixed.length, r.fresh, g.s.gems, g.mails().map(m => m.id)], [0, 2, 100, [9, 7]]); A.equal(g.mails()[0].title, 'ของขวัญจากทีมงาน'); A.equal(g.putMail(l).fresh, 0);
  const o = g.claimMail(7); A.equal(o.mail.kind, 'sorry'); A.deepEqual([g.s.gems, g.s.mats.fire], [110, 5]); A.equal(g.claimMail(7), null); g.putMail(l); A.deepEqual(g.mails().map(m => m.id), [9]);
  g = new Game(cleanSave(copy(g.s))); g.putMail(l); A.equal(g.claimMail(7), null); A.ok(g.claimMail(9)); A.equal(g.s.gems, 111); g.putMail([]); A.equal(g.mails().length, 0);
});
test('ตั้งค่าหรือลดค่ามีผลทันที ไม่เข้ากล่อง', () => {
  A.ok(mailFix({ set: { gems: 1 } }) && mailFix({ add: { gems: -1, gold: 5 } }) && !mailFix({ add: { gems: 1 } }) && !mailFix({}) && !mailFix(null));
  const g = make(), r = g.putMail([{ id: 1, kind: 'fix', ops: { add: { gems: -40 } } }, { id: 2, ops: { set: { gold: 9 } } }, { id: 3, kind: 'gift', ops: { add: { gold: 1 } } }]); A.deepEqual([r.fixed.length, r.fresh, g.s.gems, g.s.gold], [2, 1, 60, 9]); A.deepEqual(g.s.mail, [1, 2]);
});
test('หมดเวลาแล้วรับไม่ได้ ไม่มีกำหนดรับได้เสมอ', () => {
  const g = make(); g.putMail([{ id: 1, until: iso(-1), ops: { add: { gems: 5 } } }, { id: 2, until: null, ops: { add: { gems: 5 } } }, { id: 3, until: iso(1), ops: { add: { gems: 5 } } }]); A.deepEqual(g.mails().map(m => m.id), [3, 2]);
  A.equal(g.claimMail(1), null); A.equal(g.claimMail(3, Date.now() + 2 * 864e5), null); A.ok(g.claimMail(2)); A.equal(g.s.gems, 105);
});
test('กุญแจจะล้น: เตือนก่อน และรับทั้งหมดเว้นฉบับนั้นไว้', () => {
  const C = DATA.dungeon.keyHold, g = make({ matKeys: { keys: C - 2, keyT: Date.now() } }); g.putMail([{ id: 1, ops: { add: { 'key.mat': 5 } } }, { id: 2, ops: { add: { gems: 5, premium: 3, gold: 10 } } }, { id: 3, kind: 'info', note: 'สวัสดี', ops: {} }]);
  const [m] = g.mails().filter(m => m.id === 1); A.deepEqual(g.mailLoss(m), [['key.mat', 2]]); const r = g.claimAll(); A.deepEqual([r.list.length, r.left, g.s.gems, g.mails().map(m => m.id)], [2, 1, 105, [1]]);
  A.equal(g.s.matKeys.keys, C - 2); g.s.matKeys.keys = 0; g.s.matKeys.keyT = Date.now(); A.deepEqual(g.mailLoss(m), []); A.equal(g.claimAll().left, 0); A.equal(g.s.matKeys.keys, 5);
});
test('กุญแจเต็มแล้วยังรับจดหมายได้ เกินเต็มไม่หาย และวันใหม่ไม่ลดลง', () => {
  const g = make(), C = g.keyMax('rune'); g.putMail([{ id: 1, ops: { add: { 'key.rune': 5, 'key.mat': 5 } } }]); A.equal(g.keys('rune'), C); A.deepEqual(g.mailLoss(g.mails()[0]), []); A.equal(g.claimAll().left, 0); A.deepEqual([g.keys('rune'), g.keys('mat')], [C + 5, C + 5]);
  const t = Date.now() + 864e5; A.equal(g.keys('rune', t), C + 5); g.s.runes.keys = 3; A.equal(g.keys('rune', t + 864e5), C);
});
test('ข้อมูลแปลกจากเซิร์ฟเวอร์ไม่ทำให้พัง', () => {
  const g = make(); for (const bad of [null, 5, {}, [null, 1, { id: 'x' }, { id: -1 }, { id: 1.5 }]]) { A.equal(g.putMail(bad).fresh, 0); A.equal(g.mails().length, 0); }
  g.putMail([{ id: 1, kind: 'constructor', title: 5, note: 'ก'.repeat(999), until: 'x', ops: { add: { gems: 'a', nope: 3, gold: 2 } } }]); const [m] = g.mails(); A.equal(m.kind, 'gift'); A.equal(m.note.length, 500); A.deepEqual(g.mailItems(m), [['gold', 2]]); A.ok(MAILS[m.kind]);
});
test('ของที่เกมรุ่นนี้ไม่รู้จัก: ยังไม่รับ ไม่จดว่ารับแล้ว รอเกมรุ่นใหม่', () => {
  const g = make(); g.putMail([{ id: 1, ops: { add: { 'hero.newgod.dup': 1, gold: 2 } } }, { id: 2, ops: { add: { gems: 5 } } }, { id: 3, ops: { set: { newthing: 1 } } }]); const old = g.mails().find(m => m.id === 1);
  A.ok(g.mailOld(old)); A.equal(g.claimMail(1), null); const r = g.claimAll(); A.deepEqual([r.list.length, r.left], [1, 1]); A.deepEqual([...g.s.mail], [2]); A.equal(g.s.gold, 50); A.equal(g.mails().length, 1);
});
test('รับระหว่างสู้ดันเจี้ยนได้', () => { const g = make(); g.s.best = g.s.stage = 20; A.ok(g.enterDungeon(Object.keys(DATA.dungeons)[0], 1)); g.putMail([{ id: 1, ops: { add: { gems: 5 } } }]); A.ok(g.claimMail(1)); A.ok(g.dg); });
