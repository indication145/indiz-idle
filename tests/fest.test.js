// อีเวนต์จำกัดเวลา (DATA.fest): node --test tests/fest.test.js
const { test } = require('node:test'), A = require('node:assert'), fs = require('fs'), path = require('path'), Core = require('../game/core.js'), { Game, DATA, cleanSave } = Core, F = DATA.fest;
require('../game/core.js').DATA.plus.sweep = false; // ใช้ sweep() แทนการลงสู้เอง (ในเกมจริงเฉพาะพรีเมียม+)
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), T0 = Date.parse(F.start[1] + 'T00:00:00+07:00') - 36e5 * (24 - DATA.resetHour), DAY = 864e5, at = t => { Core.clock = () => t; };
const make = o => new Game(cleanSave({ v: 1, eco: 2, stage: 200, best: 200, heroes: { pan: { lv: 5, star: 1, dup: 0 } }, team: ['pan'], news: DATA.news, ...o }));
const copy = g => new Game(cleanSave(JSON.parse(JSON.stringify(g.s))));
test('เปิดและปิดตามเวลา 23:00 หมดเวลาเก็บแล้วร้านยังเปิดต่อ', () => {
  const g = make(); at(T0 - 1000); A.equal(g.festAt().on, false); A.equal(g.festAt().wait, 1); A.equal(g.festBox(), null); g.count('kill', 500); A.equal(g.festCount('login'), 0); A.equal(g.festGift(), null); A.equal(g.festBuy('ticket'), null);
  at(T0 + 1000); A.deepEqual(g.festAt(), { on: true, open: true, left: F.days, shop: F.days + F.after, wait: 0 }); A.equal(g.festBox().coin, 0, 'ของก่อนเปิดไม่นับ');
  at(T0 + F.days * DAY - 1000); A.equal(g.festAt().left, 1); at(T0 + F.days * DAY + 1000); g.festBox().coin = 100; g.count('kill', 500); A.equal(g.festLogin(), 0); A.equal(g.s.fest.coin, 100); A.ok(g.festBuy('ticket'));
  at(T0 + (F.days + F.after) * DAY - 1000); A.ok(g.festBuy('ticket')); at(T0 + (F.days + F.after) * DAY + 1000); A.equal(g.festBuy('ticket'), null); A.equal(g.festBox(), null);
  const old = F.start; F.start = { 1: '' }; A.equal(g.festAt().on, false); F.start = old;
});
test('พลุต่อวันไม่เกินเพดาน วันใหม่เริ่มนับใหม่ พลุเดิมไม่หาย', () => {
  at(T0 + 1000); const g = make(), all = Object.values(F.earn).reduce((a, e) => a + e.max, 0); A.equal(all, 100);
  g.count('kill', 4); A.equal(g.s.fest.coin, 0); g.count('kill'); A.equal(g.s.fest.coin, 1); for (let i = 0; i < 3; i++) for (const k in F.earn) g.festCount(k, 1000); A.equal(g.s.fest.coin, all); for (const k in F.earn) A.equal(g.festGot(k), F.earn[k].max); A.equal(g.festLogin(), 0);
  at(T0 + DAY + 1000); A.equal(g.festGot('kill'), 0); A.equal(g.festLogin(), F.earn.login.give); A.equal(g.s.fest.coin, all + 20);
});
test('นับจากการเล่นจริง: อารีน่า บอสโลก ดันเจี้ยน', () => {
  at(T0 + 1000); const g = make(); g.arenaDone('x', true, 900); A.equal(g.festGot('arena'), 4); g.raidDone(5); g.raidDone(5); A.equal(g.festGot('raid'), 10); g.s.runes.floor.m_fire = 1; A.ok(g.sweep('m_fire', 1)); A.equal(g.festGot('dungeon'), 2); A.equal(g.s.fest.coin, 16);
});
test('แลกของ: หักพลุ จำกัดจำนวน ได้ของครบ ไม่แจกทอง กุญแจเกินเต็มได้', () => {
  at(T0 + 1000); for (const [k, q] of Object.entries(F.shop)) {
    A.ok(!q.get.gold); const g = make(); g.festBox().coin = 1e4; for (let i = 0; i < q.max; i++) A.ok(g.festBuy(k), k); A.equal(g.festBuy(k), null, k + ' เกินจำนวน'); A.equal(g.s.fest.coin, 1e4 - q.cost * q.max);
    const h = make(); h.festBox().coin = q.cost - 1; A.equal(h.festBuy(k), null);
  }
  const g = make(), b = g.festBox(); b.coin = 1e4; g.festBuy('ticket'); A.equal(g.s.ticket, 10); g.festBuy('soul'); A.equal(g.mat('soul'), 50); g.s.runes.keys = g.keyMax('rune'); const full = g.keys('rune'); A.equal(full, g.keyMax('rune')); g.festBuy('keys'); A.equal(g.keys('rune'), full + 5); A.equal(copy(g).keys('rune'), full + 5); A.equal(DATA.heroes[g.festBuy('hero').hero.id].rare, 'SSR');
  A.ok(Object.values(F.shop).reduce((a, q) => a + q.cost * q.max, 0) > F.days * 100, 'เล่นครบก็ยังต้องเลือก');
});
test('ของขวัญรับได้ครั้งเดียว ผู้เล่นใหม่ที่ยังไม่มีฮีโร่รับไม่ได้', () => { at(T0 + 1000); const g = make(), n = g.s.gems; A.ok(g.festReady()); A.ok(g.festGift()); A.equal(g.s.gems, n + F.gift.gems); A.equal(g.s.ticket, F.gift.ticket); A.equal(g.festGift(), null); A.equal(copy(g).festGift(), null); const e = new Game(); A.equal(e.festGift(), null); A.equal(e.festLogin(), 0); A.ok(!e.festReady()); });
test('กรอบรูป: แลกแล้วใส่ให้ ใช้ได้หลังอีเวนต์จบ ไม่เคยแลกใส่ไม่ได้', () => {
  at(T0 + 1000); const g = make(); g.s.frame = 'ny2027'; A.equal(g.frame(), ''); g.festBox().coin = 150; A.deepEqual(g.festBuy('frame'), { frame: 'ny2027' }); A.equal(g.frame(), 'ny2027'); A.equal(g.festCan('frame'), false); at(T0 + 99 * DAY); A.equal(copy(g).frame(), 'ny2027'); g.s.frame = ''; A.equal(copy(g).frame(), '');
  for (const k in DATA.frames) { A.ok(fs.existsSync(path.join(__dirname, `../game/assets/ui/frames/vip_${k}.webp`))); A.ok(read('supabase/setup.sql').includes(`'${k}'`)); A.ok(read('server/server.js').includes(`'${k}'`)); A.ok(read('game/style.css').includes('.vfr.v-' + k)); }
});
test('เซฟ: ค่าไม่หาย ค่าปลอมถูกตัด อีเวนต์อื่นเริ่มใหม่', () => {
  at(T0 + 1000); const g = make(); g.festCount('kill', 20); g.festBox().coin = 60; g.festBuy('ticket'); g.festGift(); A.deepEqual(copy(g).s.fest, g.s.fest);
  const s = cleanSave({ ...g.s, frames: ['ny2027', 'ny2027', '<b>', 5], fest: { id: F.id, day: '<x>', coin: 1e99, got: { kill: -5, zzz: 9 }, buy: { ticket: 99, hero: 'x' }, gift: 'yes' } }); A.deepEqual(s.frames, ['ny2027']); A.deepEqual(s.fest, { id: F.id, day: '', coin: 1e5, got: { kill: 0 }, buy: { ticket: 10, hero: 0 }, gift: false });
  A.equal(cleanSave({ ...g.s, fest: { id: 'old', coin: 500 } }).fest.coin, 0); g.s.fest = { id: 'old', day: '', coin: 500, got: {}, buy: { ticket: 15 }, gift: true }; A.equal(g.festBox().coin, 0); A.equal(g.festBox().gift, false);
});
