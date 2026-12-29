// แพ็กปั้นเฮลิออส: ของในแพ็กต้องพาไปถึงดาวที่โฆษณาพอดี เพราะขายด้วยเงินจริง
const test = require('node:test'), A = require('node:assert'), Core = require('../game/core.js'), { Game, DATA, cleanSave } = Core;
const make = (best = 99) => { const g = new Game(null, () => .5); g.addHero('chloris'); g.s.best = best; return g; }, up = g => { while (g.starUp('suriyan')); return g.s.heroes.suriyan.star; }, H = ['helios1', 'helios2'];
test('ซื้อตามลำดับแล้วอัพได้ถึงดาวที่บอก และของหมดพอดี', () => {
  A.deepEqual(DATA.shop.filter(p => p.star).map(p => [p.id, p.baht]), [['helios1', 35], ['helios2', 199]]);
  const g = make(); for (const id of H) { const p = DATA.shop.find(p => p.id === id); A.ok(g.canBuy(id), id); const o = g.deliver(id, 'r-' + id); A.equal(o.gems, p.gems || 0); A.equal(up(g), p.star, id); A.equal(g.canBuy(id), false); A.equal(g.s.heroes.suriyan.dup, 0); A.equal(g.s.cards.fire || 0, 0); A.equal(g.mat('fire'), 0); A.equal(g.mat('soul'), 0); }
  A.ok(g.awake('suriyan')); A.equal(g.deliver('helios2', 'r-helios2'), null);
  const b = make(); for (const id of H) b.deliver(id, id); A.equal(up(b), 10); // ซื้อครบก่อนแล้วค่อยอัพ
});
test('ขั้น 2 ได้เพชรและตั๋วเพิ่ม ใบเสร็จเดิมไม่ได้ซ้ำ', () => { const g = make(), a = [g.s.gems, g.s.ticket]; g.deliver('helios2', 'x'); g.deliver('helios2', 'x'); A.deepEqual([g.s.gems - a[0], g.s.ticket - a[1]], [2000, 20]); });
test('เงื่อนไข: ผ่านด่าน ซื้อตามลำดับ และอัญเชิญคนแรกก่อน', () => {
  const g = make(50); A.deepEqual(H.map(i => g.canBuy(i)), [true, false]); g.deliver('helios1', 'a'); A.equal(g.canBuy('helios2'), false); g.s.best = 51; A.equal(g.canBuy('helios2'), true);
  A.equal(make().canBuy('helios2'), false); const n = new Game(null); A.equal(n.canBuy('helios1'), false); A.ok(n.canBuy('gem1'));
});
test('แพ็กเดิมเลิกขาย แต่คนที่จ่ายไว้ก่อนยังได้ของ และซื้อแพ็กใหม่ได้', () => { const g = make(); A.equal(g.canBuy('starter'), false); A.equal(g.deliver('starter', 'x').gems, 900); A.ok(g.canBuy('helios1')); });
test('เซฟจำว่าซื้อขั้นไหนแล้ว', () => { const g = make(); g.deliver('helios1', 'a'); const s = cleanSave(JSON.parse(JSON.stringify(g.s))); A.deepEqual(H.map(i => s.shop[i]), [true, false]); A.equal(s.heroes.suriyan.dup, 2); });
