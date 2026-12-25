// ทดสอบกาชาแบบมีระดับ ภารกิจ และเพชร: รัน  node --test tests/gacha.test.js
const test = require('node:test'), assert = require('node:assert');
const { DATA, Game } = require('../game/core.js');
const rng = seed => () => (seed = seed * 16807 % 2147483647) / 2147483647, IDS = Object.keys(DATA.heroes), rare = id => DATA.heroes[id].rare;
const full = () => Object.fromEntries(IDS.map(i => [i, { lv: 1, star: 1 }]));

test('อัตราที่แสดงรวมได้ 100% และฮีโร่ทุกตัวมีระดับ', () => {
  assert.equal(Object.values(DATA.pull.rates).reduce((a, b) => a + b), 100); assert.ok(IDS.every(i => DATA.pull.rates[rare(i)]));
  const o = new Game().odds(); assert.ok(Math.abs(Object.values(o).reduce((a, b) => a + b) - 100) < 1e-9);
  for (const [k, p] of Object.entries(DATA.pull.rates)) assert.ok(Math.abs(Object.keys(o).filter(i => rare(i) === k).reduce((a, i) => a + o[i], 0) - p) < 1e-9, k);
});
test('ผลสุ่มจริงตรงกับอัตราที่แสดง (ไม่นับครั้งที่การันตี)', () => {
  const g = new Game({ heroes: full() }, rng(11)), n = {}, N = 60000, o = g.odds();
  for (let i = 0; i < N; i++) { g.s.ssr = 0; const r = g.grantHero(); n[r.id] = (n[r.id] || 0) + 1; }
  for (const id of g.bannerIds()) assert.ok(Math.abs(n[id] / N * 100 - o[id]) < .6, `${id} ${n[id] / N * 100} ควรเป็น ${o[id]}`);
});
test('ตู้ละ 1 SSR: ทุก SSR มีตู้ของตัวเอง และไม่มี SSR ตู้อื่นหลุดออกมา', () => {
  assert.deepEqual(Object.keys(DATA.banners).sort(), IDS.filter(i => rare(i) === 'SSR').sort());
  for (const b of Object.keys(DATA.banners)) assert.ok(require('fs').existsSync(`${__dirname}/../game/assets/bg_gacha_${b}.webp`), 'ไม่มีฉากหลังตู้ ' + b);
  for (const b of Object.keys(DATA.banners)) for (const heroes of [full(), { suriyan: { lv: 1, star: 1 } }]) {
    const g = new Game({ heroes, gems: 1e9 }, rng(b.length * 31)); g.setBanner(b); assert.deepEqual(g.bannerIds().filter(i => rare(i) === 'SSR'), [b]);
    assert.ok(Math.abs(g.odds()[b] - DATA.pull.rates.SSR) < 1e-9); for (const r of Array.from({ length: 300 }, () => g.pull(10, 'x')).flat()) assert.ok(rare(r.id) !== 'SSR' || r.id === b, r.id);
  }
});
test('ตู้ที่เลือกจำไว้ในเซฟ เซฟเก่าหรือค่าแปลกได้ตู้เริ่มต้น', () => {
  const { cleanSave } = require('../game/core.js'), g = new Game(); g.setBanner('selene'); g.setBanner('pan'); g.setBanner('toString'); assert.equal(g.s.banner, 'selene');
  const j = JSON.parse(JSON.stringify(g.s)); assert.equal(cleanSave(j).banner, 'selene'); j.banner = '<b>'; assert.ok(DATA.banners[cleanSave(j).banner]); delete j.banner; assert.ok(DATA.banners[new Game(cleanSave(j)).s.banner]);
});
test('เกมใหม่ไม่มีฮีโร่ ครั้งแรกได้ SSR ของตู้ที่เลือกทุกตู้ แล้วจึงเริ่มสู้', () => {
  const { cleanSave } = require('../game/core.js');
  for (const b of Object.keys(DATA.banners)) for (let k = 1; k < 60; k++) {
    let g = new Game(null, rng(k * 31)); assert.ok(g.noHero()); g.setBanner(b); g = new Game(cleanSave(JSON.parse(JSON.stringify(g.s))), rng(k * 31)); assert.equal(g.canPull(1, 'x'), 'free');
    g.tick(5); assert.equal(g.phase, 'run'); assert.equal(g.power(), 0); const r = g.pull(1, 'x')[0]; assert.deepEqual([r.id, r.isNew, g.s.heroes[b].lv, g.s.team, g.units.length], [b, true, 1, [b], 1]);
    assert.equal(g.ssrLeft(), DATA.pull.ssr); assert.ok(Object.values(g.odds(g.pullPool())).length > 1);
  }
  assert.equal(cleanSave({ v: 1, heroes: {}, pulls: 3 }), null); assert.equal(cleanSave({ v: 1, heroes: {}, best: 9 }), null);
});
test('การันตีตัวใหม่และ SSR ทำงานครบพร้อมกันเสมอ', () => {
  const P = DATA.pull;
  for (let k = 1; k <= 4000; k++) {
    // ครึ่งหนึ่งเริ่มจากมี SSR ครบแล้ว ซึ่งเป็นกรณีที่การันตีสองแบบชนกันได้
    const g = new Game({ heroes: Object.fromEntries(IDS.filter(i => k % 2 ? i === 'suriyan' : rare(i) === 'SSR').map(i => [i, { lv: 1, star: 1 }])) }, rng(k * 97)); let nw = 0, sr = 0; const B = Object.keys(DATA.banners), sw = rng(k * 13);
    for (let i = 0; i < 90; i++) {
      if (sw() < .3) g.setBanner(B[Math.floor(sw() * B.length)]); // เปลี่ยนตู้ไปมาระหว่างนับ การันตีต้องไม่หาย
      const more = g.pityLeft() > 0, left = g.ssrLeft(), r = g.grantHero(); nw = r.isNew ? 0 : nw + 1; sr = rare(r.id) === 'SSR' ? 0 : sr + 1;
      if (!i) assert.ok(r.isNew, 'ครั้งแรกต้องได้ตัวใหม่'); if (more) assert.ok(nw < P.pity, 'ตัวใหม่ช้าเกิน'); assert.ok(sr < P.ssr, 'SSR ช้าเกิน'); if (left === 1) assert.equal(rare(r.id), 'SSR');
    }
  }
});
test('เซฟเก่าเล่นต่อได้ และได้เพชรเลเวลผู้เล่นย้อนหลังครั้งเดียว', () => {
  const old = { v: 1, gold: 5, gems: 100, stage: 7, best: 7, heroes: { suriyan: { lv: 20, star: 3 }, pan: { lv: 9, star: 1 } }, team: ['suriyan', 'pan'], relics: {}, pity: 4, pulls: 9, kills: 700 };
  const g = new Game(JSON.parse(JSON.stringify(old)), rng(3)); assert.equal(g.ssrLeft(), DATA.pull.ssr); assert.equal(g.pityLeft(), 1);
  const lv = g.playerExp().lv; g.levelGems(); assert.equal(g.s.gems, 100 + (lv - 1) * DATA.gemLevel); g.levelGems(); assert.equal(g.s.gems, 100 + (lv - 1) * DATA.gemLevel);
  assert.ok(g.pull(1, 'x')[0].isNew);
});
test('ภารกิจรายวัน: นับ รับได้ครั้งเดียว และเริ่มใหม่ทุกวัน', () => {
  const g = new Game(null, rng(5)), K = DATA.quests; g.setBanner('suriyan'); g.pull(1, 'x'); g.quest('a'); assert.equal(g.claimQuest('kill', 'a'), 0);
  for (let i = 0; i < 20 * 60 * 20; i++) { g.tick(.05); g.ev.length = 0; if (i % 20 === 0) g.levelUp('suriyan', 1); }
  assert.ok(g.s.quest.kill > 0 && g.s.quest.ult > 0); g.s.quest.kill = K.kill.n; const b = g.s.gems;
  assert.equal(g.claimQuest('kill', 'a'), K.kill.gems); assert.equal(g.claimQuest('kill', 'a'), 0); assert.equal(g.s.gems, b + K.kill.gems);
  assert.equal(g.quest('b').kill, 0); assert.equal(g.claimQuest('kill', 'b'), 0);
});
test('ของขวัญสมัคร CBT: ได้ครบ ครั้งเดียว และจำได้หลังโหลดจากบัญชี', () => {
  const { cleanSave } = require('../game/core.js'), g = new Game(), now = Date.now(), b = g.s.gems, p = DATA.shop.find(p => p.id === 'premium');
  assert.equal(DATA.cbt.gems, 88888); const o = g.claimGift(now); assert.equal(g.s.gems, b + 88888 + p.gems); assert.equal(o.days, 30); assert.ok(g.premium(now + 29 * 864e5) && !g.premium(now + 31 * 864e5));
  assert.equal(g.claimGift(now), null); assert.equal(new Game(cleanSave(JSON.parse(JSON.stringify(g.s)))).claimGift(now), null); assert.equal(g.s.gems, b + 88888 + p.gems);
});
test('ฮีโร่ใหม่เริ่มเลเวล 1 เสมอ แม้มีตัวเลเวลสูงอยู่แล้ว', () => {
  const g = new Game({ heroes: { suriyan: { lv: 300, star: 1, dup: 0 } }, team: ['suriyan'] }); g.pullPool = () => ['hypnos'];
  const r = g.grantHero(); assert.ok(r.isNew); assert.equal(g.s.heroes.hypnos.lv, 1); assert.equal(g.s.heroes.suriyan.lv, 300);
});
