// ลากฮีโร่ทับคนในทีม = สลับเลเวลกัน (ผู้ใช้ให้เพิ่ม 2027-01-02) ทองรวมในไอดีต้องเท่าเดิมเสมอ
const test = require('node:test'), A = require('node:assert'), { Game, DATA, costTo } = require('../game/core.js');
const make = (lv = {}, star = {}) => { const ids = ['suriyan', 'pan', 'orion', 'nyx', 'triton'], g = new Game({ eco: 2, heroes: Object.fromEntries(ids.map(id => [id, { lv: lv[id] || 1, star: star[id] || 4, dup: 0 }])), team: ids.slice(0, 4) }); g.setTeams([ids.slice(0, 4), ['suriyan'], []], 0); g.s.gold = 1000; return g; };
const worth = g => g.s.gold + Object.values(g.s.heroes).reduce((a, h) => a + costTo(h.lv), 0), lv = (g, id) => g.s.heroes[id].lv;
test('ตัวที่เข้าแทนได้เลเวลของตัวที่ถูกแทน ตัวเดิมได้เลเวลเก่าของตัวที่เข้า', () => {
  const g = make({ suriyan: 500, triton: 7 }), w = worth(g); A.ok(g.setTeams([['triton', 'pan', 'orion', 'nyx'], ['suriyan'], []], 0, [{ to: 'triton', from: 'suriyan' }]));
  A.equal(lv(g, 'triton'), 500); A.equal(lv(g, 'suriyan'), 7); A.equal(worth(g), w); A.ok(g.s.team.includes('triton'));
  const u = g.units.find(u => u.id === 'triton'); A.equal(u.max, g.stat('triton').hp, 'เลือดในสนามตรงกับเลเวลใหม่');
});
test('เลเวลไม่เกินเพดานดาว ส่วนเกินคืนเป็นทองครบ', () => {
  const g = make({ suriyan: 550 }, { triton: 1 }), w = worth(g); g.setTeams([['triton', 'pan'], [], []], 0, [{ to: 'triton', from: 'suriyan' }]);
  A.equal(lv(g, 'triton'), DATA.lvCap.base[0]); A.equal(lv(g, 'suriyan'), 1); A.ok(g.s.gold > 1000); A.equal(worth(g), w);
});
test('ตัวที่เข้าเลเวลสูงกว่าหรือเท่ากัน ไม่โดนลด', () => { const g = make({ suriyan: 50, triton: 90, pan: 90 }); A.equal(g.lvGive('triton', 'suriyan'), null); A.equal(g.lvGive('triton', 'pan'), null); A.equal(g.lvGive('triton', 'triton'), null); A.equal(g.lvGive('triton', 'ไม่มี'), null); });
test('ลองดูก่อนบันทึกไม่แตะเซฟ แม้สลับต่อกันหลายคู่หรือพังกลางทาง', () => {
  const g = make({ suriyan: 500, pan: 300 }), was = JSON.stringify(g.s), l = [{ to: 'triton', from: 'suriyan' }, { to: 'suriyan', from: 'pan' }];
  g.lvTry(l, r => { A.equal(r.length, 2); A.deepEqual(['triton', 'suriyan', 'pan'].map(id => lv(g, id)), [500, 300, 1]); }); A.equal(JSON.stringify(g.s), was);
  A.throws(() => g.lvTry(l, () => { throw Error('x'); })); A.equal(JSON.stringify(g.s), was);
});
test('ทีมบันทึกไม่ได้หรือกำลังสู้ดันเจี้ยน = ไม่สลับ', () => {
  const g = make({ suriyan: 500 }), m = [{ to: 'triton', from: 'suriyan' }]; A.equal(g.setTeams([[], ['triton'], []], 0, m), false); A.equal(lv(g, 'suriyan'), 500);
  g.dg = { id: 'r_atk', f: 1 }; A.ok(g.setTeams([['triton'], ['pan'], []], 0, m)); A.equal(lv(g, 'suriyan'), 500); A.equal(g.s.gold, 1000);
});
