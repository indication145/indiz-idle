// เช็คชื่อ 28 วัน ภารกิจวัน/สัปดาห์/เดือน รางวัลอารีน่า และเพชรเลเวลฮีโร่: node --test tests/reward.test.js
const { test } = require('node:test'), A = require('node:assert/strict'), Core = require('../game/core.js'), { Game, DATA, cleanSave } = Core;
require('../game/core.js').DATA.plus.sweep = false; // ใช้ sweep() แทนการลงสู้เอง (ในเกมจริงเฉพาะพรีเมียม+)
const copy = s => cleanSave(JSON.parse(JSON.stringify(s))), T = s => Date.parse(s), H = { suriyan: { lv: 60, star: 1, dup: 0 }, pan: { lv: 1, star: 1, dup: 0 } };
const make = (o = {}) => new Game({ v: 1, eco: 2, starGift: {}, guide: 7, gems: 0, best: 30, stage: 30, heroes: JSON.parse(JSON.stringify(H)), ...o }, () => .5);
const at = (t, now) => { const was = Core.clock; t.after(() => { Core.clock = was; }); Core.clock = () => now.v; };
test('เช็คชื่อ 28 วัน: ได้ SR วันที่ 7 SSR วันที่ 14 ภูตธาตุเข้าร่วม ไม่กระทบการันตี และเซฟรอบเก่าเริ่มวันที่ 1', () => {
  A.equal(DATA.checkin.length, 28); const g = make({ ssr: 5, pity: 2, pulls: 9 }), got = []; for (let i = 0; i < 28; i++) got.push(g.claimCheck('2027-01-' + (i + 1)));
  A.equal(DATA.heroes[got[6].hero.id].rare, 'SR'); A.equal(DATA.heroes[got[13].hero.id].rare, 'SSR'); A.ok(g.s.heroes[got[13].hero.id]); A.deepEqual([g.s.ssr, g.s.pity, g.s.pulls], [5, 2, 9]);
  A.equal(Object.values(g.s.cards).reduce((a, b) => a + b, 0), DATA.checkin.reduce((a, p) => a + (p.card || 0), 0)); A.equal(got[27].runes.length, DATA.checkin[27].runeN); A.ok(Object.keys(g.s.heroes).some(k => k.startsWith('elf_'))); A.equal(g.checkAt(), 0); A.equal(g.s.month.check, 28);
  const old = make({ checkin: { day: '2027-01-05', n: 9 } }); A.equal(old.checkAt(), 0); A.ok(!old.canCheck('2027-01-05')); A.ok(old.canCheck('2027-01-06')); A.deepEqual(copy({ ...old.s, checkin: { day: '2027-01-05', n: 9 } }).checkin, { day: '2027-01-05', n: 0, r: 28 });
});
test('ภารกิจสัปดาห์และเดือน: นับ รับครั้งเดียว เริ่มใหม่ตรงเวลา และอยู่ในเซฟ', t => {
  const now = { v: T('2027-01-27T05:00:00Z') }; at(t, now); const g = make(); for (const k of ['week', 'month']) g.quest('', k); const W = DATA.missions.week.kill;
  g.count('kill', W.n - 1); A.equal(g.claimQuest('kill', '', 'week'), null); g.count('kill'); A.equal(g.claimQuest('kill', '', 'week').gems, W.gems); A.equal(g.claimQuest('kill', '', 'week'), null); A.equal(g.s.gems, W.gems); A.deepEqual(copy(g.s).week, g.s.week); A.deepEqual(copy(g.s).month, g.s.month);
  now.v = T('2027-01-31T15:59:00Z'); g.quest('', 'week'); A.equal(g.s.week.kill, W.n); now.v += 6e4; A.ok(!g.quest('', 'week').kill); A.ok(!g.quest('', 'month').kill, 'เดือนใหม่เริ่ม 23:00 คืนวันสุดท้าย');
  A.deepEqual(copy({ ...g.s, week: { day: '<b>', kill: 'x', bad: 5, got: ['kill', 'kill', 'zz'] } }).week, { day: '', kill: 0, got: ['kill'] });
});
test('ทุกภารกิจนับได้จากการเล่นจริง', t => {
  at(t, { v: T('2027-01-27T05:00:00Z') }); const g = make({ gems: 1e4, heroes: { suriyan: { lv: 900, star: 9, dup: 0 }, chloris: { lv: 900, star: 9, dup: 0 } } }); g.quest('d'); g.quest('', 'week'); g.s.runes.floor.g_gold = 1;
  g.claimCheck('d'); g.pull(10, 'd'); g.sweep('g_gold', 1); g.arenaDone('ก', true, 900); for (let i = 0; i < 9000; i++) { g.tick(.05); g.ev.length = 0; }
  for (const [q, D] of [[g.s.quest, DATA.quests], [g.s.week, DATA.missions.week], [g.s.month, DATA.missions.month]]) for (const k in D) A.ok(q[k] > 0, k); A.equal(g.s.week.pull, 10);
});
test('เพชรดาวฮีโร่: ม่วง 1 แดง 1 แดง 6 ขั้นละครั้ง รีเซ็ตแล้วรับซ้ำไม่ได้ ภูตธาตุไม่ได้', () => {
  const L = DATA.starGift, g = make(), h = g.s.heroes.suriyan; A.deepEqual(L.map(q => { const t = Core.starInfo(q.star); return t.id + t.n; }), ['purple1', 'red1', 'red6']);
  A.equal(g.claimStar('suriyan'), 0); h.star = 3; A.equal(g.claimStar('suriyan'), 0); h.star = 4; A.equal(g.claimStar('suriyan'), L[0].gems); A.equal(g.claimStar('suriyan'), 0); h.star = 1; h.star = 9; A.equal(g.claimStar('suriyan'), 0);
  h.star = 15; A.equal(g.claimStar('suriyan'), L[1].gems + L[2].gems); A.deepEqual(copy(g.s).starGift, { suriyan: 3 }); A.equal(copy(g.s).gems, g.s.gems); g.s.heroes.elf_fire = { lv: 1, star: 15, dup: 0 }; A.equal(g.claimStar('elf_fire'), 0);
});
test('เซฟเก่า: เพชรเลเวลฮีโร่ที่ค้างรับจ่ายให้ครั้งเดียว', () => {
  const old = JSON.parse(JSON.stringify(make().s)); delete old.starGift; old.gems = 10; old.heroes.suriyan.lv = 400; old.heroes.pan.lv = 160; old.lvGift = { suriyan: 1 };
  const s = cleanSave(old); A.equal(s.gems, 10 + 50 * 4); A.equal(cleanSave(s).gems, s.gems); A.equal(new Game(s).s.gems, s.gems); const g = new Game(old); A.equal(g.s.gems, s.gems); A.ok(!('lvGift' in g.s)); A.equal(new Game(g.s).s.gems, s.gems);
});
test('อารีน่า: ชนะครั้งแรกของวัน ถึงขั้นครั้งแรก จบสัปดาห์ได้เพชร และเวลาที่เหลือ', t => {
  const now = { v: T('2027-01-27T05:00:00Z') }; at(t, now); const g = make(), D = DATA.arena; A.equal(g.arenaDone('ก', false, 900).first, null); const o = g.arenaDone('ก', true, 900); A.equal(o.first.stone, D.win1.stone); A.equal(g.arenaDone('ก', true, 900).first, null);
  A.deepEqual(g.firstReady(), []); g.s.arena.pts = 1200; A.equal(g.claimFirst(), D.tiers[1].first + D.tiers[2].first); A.equal(g.claimFirst(), 0); g.s.arena.pts = 900; A.equal(g.claimFirst(), 0); g.s.arena.pts = 1400; A.equal(g.claimFirst(), D.tiers[3].first); A.deepEqual(copy(g.s).arena, g.s.arena);
  const b = g.s.gems; now.v += 7 * 864e5; g.arenaBox(); A.equal(g.s.gems, b + D.tiers[3].gems); A.equal(g.arenaWon.gems, D.tiers[3].gems); A.ok(g.arenaDone('ก', true, 900).first, 'วันใหม่ได้อีก');
  A.equal(Core.weekWait(T('2027-01-31T15:59:00Z')), 60); A.equal(Core.weekWait(T('2027-01-31T16:00:00Z')), 7 * 86400);
});
test('ตั๋วจากการผ่านท้ายบท: ด่านละครั้ง รับย้อนหลังได้ เซฟเก่าและเซฟแปลกไม่พัง', () => {
  const C = DATA.clearGift, g = make(); g.s.clearGift = 0; g.s.best = 10; A.equal(g.claimClear(), 0, 'ถึง 1-10 แต่ยังไม่ผ่าน'); const t = g.s.ticket; g.s.best = 11; A.equal(g.claimClear(), C.ticket); A.equal(g.claimClear(), 0);
  A.deepEqual([1, 2, 3, 4, 5, 6, 9, 10, 15, 20, 25].filter(i => g.clearTicket(i)), [1, 2, 3, 5, 10, 15, 20, 25]); A.equal(g.clearTicket(0), 0); A.equal(g.clearNext(), 2);
  g.s.best = 131; A.deepEqual(g.clearList(), [2, 3, 5, 10]); A.equal(g.claimClear(), C.ticket * 4); A.equal(g.claimClear(), 0); A.equal(g.s.ticket, t + C.ticket * 5); A.equal(g.clearNext(), 15); g.s.best = 151; A.equal(g.claimClear(), C.ticket, 'บทที่ 15'); A.equal(copy(g.s).clearGift, 15); g.s.best = 5; A.deepEqual(g.clearList(), []);
  const old = JSON.parse(JSON.stringify(g.s)); delete old.clearGift; A.equal(cleanSave(old).clearGift, 0); for (const bad of [-1, 'x', null]) A.equal(cleanSave({ ...g.s, clearGift: bad }).clearGift, 0);
});
test('รับทั้งหมด: รวมทุกแบบ และครบแล้วไม่เหลือค้าง', t => {
  at(t, { v: T('2027-01-27T05:00:00Z') }); const g = make(); g.s.heroes.suriyan.star = 4; g.quest('d'); g.quest('', 'week'); g.quest('', 'month'); for (const k of ['kill', 'ult', 'boss', 'dungeon', 'arena', 'check', 'pull']) g.count(k, 1e6);
  const n = g.deeds('d'); A.equal(n.day, Object.keys(DATA.quests).length); A.equal(n.feat, 3); A.equal(g.clearList().length, 2); const tk = g.s.ticket, s = l => Object.values(l).reduce((a, q) => a + q.gems, 0); g.claimDeeds('d'); A.equal(g.s.gems, s(DATA.quests) + s(DATA.missions.week) + s(DATA.missions.month) + DATA.starGift[0].gems); A.deepEqual(g.deeds('d'), { day: 0, week: 0, month: 0, feat: 0 }); A.ok(g.s.ticket >= tk + DATA.clearGift.ticket * 2); A.deepEqual(g.claimDeeds('d'), []);
});
test('หน้าจอ: ภารกิจทุกข้อมีปุ่มพาไป', () => { const ui = require('fs').readFileSync(__dirname + '/../game/ui.js', 'utf8'), go = ui.match(/QGO = \{([^}]*)\}/)[1]; for (const D of [DATA.quests, DATA.missions.week, DATA.missions.month]) for (const k in D) A.ok(k === 'check' || go.includes(k + ':'), k); });
test('แถบรางวัลใต้สนามรบ บอกตั๋วของบทที่แจก', () => {
  const src = require('fs').readFileSync(require('path').join(__dirname, '../game/ui.js'), 'utf8').match(/const goalRow = .*;\r?\n/)[0], g = new Game(null), row = new Function('DATA', 'game', 'stg', 'ico', src + 'return goalRow;')(DATA, g, n => `${Math.ceil(n / 10)}-${(n - 1) % 10 + 1}`, k => `[${k}]`);
  A.match(row(30, 0), /^รับ .*180.*\[ticket\] <b>10/); A.match(row(41, 1), /5-10 \[ticket\] <b>10/); A.match(row(45, 0), /5-10 \[ticket\]/); A.ok(!row(40, 0).includes('ticket')); A.ok(!row(39, 1).includes('ticket'));
});
