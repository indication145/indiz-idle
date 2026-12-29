// ตัวเลขสมดุล: ไม่โตแบบคูณทบ ดาเมจไม่เกินเพดาน และแปลงเซฟรุ่นเก่าโดยไม่เสียของ
const test = require('node:test'), A = require('node:assert'), { Game, DATA, grow, costTo, cleanSave, newSave } = require('../game/core.js');
const IDS = ['tharawadi', 'lycaon', 'orion', 'eos'], team = (lv, star) => Object.fromEntries(IDS.map(k => [k, { lv, star, dup: 2 }]));
const rnd = s => () => (s = s * 16807 % 2147483647) / 2147483647;
test('ดาเมจต่อการตี 1 ครั้งไม่เกิน dmgCap แม้เลเวลสูงมาก', () => {
  A.equal(DATA.dmgCap, 1e9); const g = new Game({ eco: 2, heroes: team(5000, 15), team: IDS, best: 900, stage: 900, relics: { fang: 100, sword: 60, crown: 60 } }, rnd(5)); let top = 0, n = 0;
  for (let i = 0; i < 4000; i++) { g.tick(.05); for (const e of g.ev) if (e.type === 'dmg') { top = Math.max(top, e.v); n++; } g.ev.length = 0; } A.ok(n > 50); A.equal(top, DATA.dmgCap);
});
test('เลขไม่พุ่ง: ด่าน 500 เลือดบอสและค่าอัปไม่เกินหลักพันล้าน และยังยากขึ้นทุกด่าน', () => {
  const boss = st => DATA.monHp * grow(DATA.monHpGrow, st - 1) * DATA.bossHp; A.ok(boss(500) < 1e10); A.ok(costTo(801) - costTo(800) < 1e9); A.ok(DATA.gold * grow(DATA.goldGrow, 499) < 1e6);
  for (let s = 1; s < 1000; s++) A.ok(boss(s + 1) > boss(s));
});
test('ราคาอัปทีละหลายเลเวลเท่ากับอัปทีละเลเวล และ maxBuy ซื้อได้พอดีเงิน', () => {
  const g = new Game({ eco: 2, heroes: team(1, 1), team: IDS }); let sum = 0; for (let i = 1; i <= 50; i++) { g.s.heroes.eos.lv = i; sum += g.cost('eos'); } g.s.heroes.eos.lv = 1; A.equal(g.cost('eos', 50), sum);
  for (const gold of [0, 8, 9, 1e3, 12345678, 1e12]) { g.s.gold = gold; const n = g.maxBuy('eos'); A.ok(n === 0 || g.cost('eos', n) <= gold); A.ok(g.cost('eos', n + 1) > gold); }
});
test('แปลงเซฟเก่า: ด่าน ดาว ตัวซ้ำ เพชร อยู่ครบ เลขใหญ่กลับมาอยู่ในช่วงปกติ แปลงครั้งเดียว และยังผ่านด่านเดิมได้', () => {
  const o = newSave(); delete o.eco; Object.assign(o, { best: 330, stage: 329, gems: 858, gold: 3.9e23, rate: 1e20, heroes: { ...team(432, 9), nyx: { lv: 1, star: 3, dup: 4 } }, team: IDS, relics: { bell: 12, fang: 123, lotus: 49, purse: 44, sword: 58, phoenix: 100 } });
  const s = cleanSave(JSON.parse(JSON.stringify(o))), g = new Game(JSON.parse(JSON.stringify(o)), rnd(9)); A.deepEqual(g.s.heroes, s.heroes); A.deepEqual(g.s.relics, s.relics); A.equal(o.gold, 3.9e23);
  A.deepEqual([s.best, s.stage, s.gems, s.eco, s.heroes.eos.star, s.heroes.eos.dup, s.heroes.nyx.dup], [330, 329, 858, 2, 9, 2, 4]); A.ok(s.gold < 1e10 && s.rate < 1e6 && s.relics.fang < 50); A.deepEqual(cleanSave(s), s);
  for (const id of IDS) { for (let i = 0; i < 30; i++) g.s.runes.list.push(g.newRune(6, 'rage')); g.autoEquip(id); g.s.runes.list = g.s.runes.list.filter(r => r.by); } // ด่าน 330 ต้องมีรูน (ใส่แบบ +0 ยังไม่ตีบวก)
  g.s.stage = 330; g.startStage(330); let won = false; for (let i = 0; i < 4000 && !won; i++) { g.tick(.05); won = g.s.kills > 0 && g.ev.some(e => e.type === 'kill' && e.boss); g.ev.length = 0; } A.ok(won);
  const n = newSave(); delete n.eco; const small = cleanSave({ ...n, best: 9, stage: 9, gold: 5e4, heroes: team(12, 1) }); A.deepEqual([small.heroes.eos.lv, small.gold], [12, 5e4]);
});
