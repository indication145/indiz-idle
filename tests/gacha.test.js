// ทดสอบกาชาแบบมีระดับ ภารกิจ และเพชร: รัน  node --test tests/gacha.test.js
const test = require('node:test'), assert = require('node:assert');
const { DATA, Game } = require('../game/core.js');
const rng = seed => () => (seed = seed * 16807 % 2147483647) / 2147483647, IDS = Object.keys(DATA.heroes).filter(id => !require('../game/core.js').soulOnly(id)), rare = id => DATA.heroes[id].rare;
const full = () => Object.fromEntries(IDS.map(i => [i, { lv: 1, star: 1 }]));

test('อัตราที่แสดงรวมได้ 100% และฮีโร่ทุกตัวมีระดับ', () => {
  assert.equal(Object.values(DATA.pull.rates).reduce((a, b) => a + b), 100); assert.ok(IDS.every(i => DATA.pull.rates[rare(i)]));
  const o = new Game().odds(); assert.ok(Math.abs(Object.values(o).reduce((a, b) => a + b) - 100) < 1e-9);
  for (const [k, p] of Object.entries(DATA.pull.rates)) assert.ok(Math.abs(Object.keys(o).filter(i => rare(i) === k).reduce((a, i) => a + o[i], 0) - p) < 1e-9, k);
});
test('ผลสุ่มจริงตรงกับอัตราที่แสดง (ไม่นับครั้งที่การันตี)', () => {
  const g = new Game({ heroes: full() }, rng(11)), n = {}, N = 60000, o = g.odds();
  for (let i = 0; i < N; i++) { g.s.ssr = 0; const r = g.grantHero(); n[r.id] = (n[r.id] || 0) + 1; }
  for (const id of g.pullIds()) assert.ok(Math.abs(n[id] / N * 100 - o[id]) < .6, `${id} ${n[id] / N * 100} ควรเป็น ${o[id]}`);
});
test('ตู้รวม: SSR ทุกองค์แบ่งกันเท่าๆ กันใน 6%', () => {
  const S = IDS.filter(i => rare(i) === 'SSR'), g = new Game({ heroes: full(), gems: 1e9 }, rng(77)), o = g.odds(); assert.equal(DATA.pull.rates.SSR, 6); assert.deepEqual(g.pullIds(), IDS);
  for (const id of S) assert.ok(Math.abs(o[id] - 6 / S.length) < 1e-9, id);
  const n = {}; for (let i = 0; i < 30000; i++) { g.s.ssr = DATA.pull.ssr - 1; const r = g.grantHero(); assert.equal(rare(r.id), 'SSR'); n[r.id] = (n[r.id] || 0) + 1; } // ครั้งที่การันตีก็แบ่งเท่ากัน
  for (const id of S) assert.ok(Math.abs(n[id] / 30000 - 1 / S.length) < .012, id + n[id]);
});
test('เซฟเก่าที่เคยเลือกตู้ไว้เล่นต่อได้ ตัวนับการันตีไม่หาย', () => {
  const { cleanSave } = require('../game/core.js'), j = JSON.parse(JSON.stringify(new Game({ heroes: { suriyan: { lv: 5, star: 1, dup: 0 } }, banner: 'selene', pulls: 30, ssr: 12, pity: 3 }).s)), s = cleanSave(j);
  assert.equal(s.banner, 'all'); j.banner = 'tharawadi'; assert.equal(cleanSave(j).banner, 'all'); const g = new Game(s); assert.equal(g.ssrLeft(), DATA.pull.ssr - 12); assert.equal(g.pityLeft(), 2);
});
test('ตู้เรทอัพ: ออกเฉพาะ SSR ที่ตั้งไว้ ตัวเรทอัพได้ 2 เท่าขององค์อื่นในตู้ SSR รวมยัง 6% ระดับอื่นไม่เปลี่ยน และผลสุ่มจริงตรง', () => {
  const { cleanSave } = require('../game/core.js'), base = new Game().odds();
  const ALL = [...IDS, ...Object.keys(DATA.soon)]; for (const [b, q] of Object.entries(DATA.banners)) { if (!q.up) continue; const S = q.ssr, IN = ALL.filter(i => rare(i) !== 'SSR' || S.includes(i)); assert.equal(new Set(S).size, 5); assert.equal(S[0], q.up); assert.ok(S.every(i => (IDS.includes(i) || i === q.up && q.off) && rare(i) === 'SSR')); assert.ok(!DATA.heroes[b] && rare(q.up) === 'SSR'); assert.ok(require('fs').existsSync(`${__dirname}/../game/assets/gacha/${q.up}.webp`));
    const g = new Game({ heroes: full(), gems: 1e9 }, rng(91)); g.bans = { [b]: [1, 0] }; g.setBanner(b); g.setBanner('pan'); g.setBanner('toString'); assert.equal(g.s.banner, b); assert.equal(cleanSave(JSON.parse(JSON.stringify(g.s))).banner, b);
    const o = g.odds(), n = {}, N = 80000; assert.ok(Math.abs(o[q.up] - 6 * q.mul / (S.length - 1 + q.mul)) < 1e-9); assert.ok(Math.abs(S.reduce((a, i) => a + o[i], 0) - 6) < 1e-9); assert.deepEqual(Object.keys(o), IN); for (const id of IN) { if (rare(id) !== 'SSR') assert.ok(Math.abs(o[id] - base[id]) < 1e-9); else if (id !== q.up) assert.ok(Math.abs(o[id] - (6 - o[q.up]) / (S.length - 1)) < 1e-9); }
    for (let i = 0; i < N; i++) { g.s.ssr = 0; const r = g.grantHero(); assert.ok(IN.includes(r.id)); n[r.id] = (n[r.id] || 0) + 1; } for (const id of IN) assert.ok(Math.abs(n[id] / N * 100 - o[id]) < .5, id);
    let up = 0; for (let i = 0; i < 20000; i++) { g.s.ssr = DATA.pull.ssr - 1; const r = g.grantHero(); assert.ok(S.includes(r.id)); up += r.id === q.up; } assert.ok(Math.abs(up / 20000 - o[q.up] / 6) < .015);
  }
});
test('เกมใหม่ไม่มีฮีโร่ ครั้งแรกได้ SSR แน่นอน สุ่มจากทุกองค์ แล้วจึงเริ่มสู้', () => {
  const { cleanSave } = require('../game/core.js'), got = new Set();
  for (let k = 1; k < 360; k++) {
    let g = new Game(null, rng(k * 7919)); assert.ok(g.noHero()); g = new Game(cleanSave(JSON.parse(JSON.stringify(g.s))), rng(k * 7919)); assert.equal(g.canPull(1, 'x'), 'free');
    g.tick(5); assert.equal(g.phase, 'run'); assert.equal(g.power(), 0); const r = g.pull(1, 'x')[0]; assert.equal(rare(r.id), 'SSR'); got.add(r.id); assert.deepEqual([r.isNew, g.s.heroes[r.id].lv, g.s.team, g.units.length], [true, 1, [r.id], 1]);
    assert.equal(g.ssrLeft(), DATA.pull.ssr); assert.ok(Object.values(g.odds(g.pullPool())).length > 1);
  }
  assert.equal(got.size, IDS.filter(i => rare(i) === 'SSR').length);
  assert.equal(cleanSave({ v: 1, heroes: {}, pulls: 3 }), null); assert.equal(cleanSave({ v: 1, heroes: {}, best: 9 }), null);
});
test('การันตีตัวใหม่และ SSR ทำงานครบพร้อมกันเสมอ', () => {
  const P = DATA.pull;
  for (let k = 1; k <= 4000; k++) {
    // ครึ่งหนึ่งเริ่มจากมี SSR ครบแล้ว ซึ่งเป็นกรณีที่การันตีสองแบบชนกันได้
    const g = new Game({ heroes: Object.fromEntries(IDS.filter(i => k % 2 ? i === 'suriyan' : rare(i) === 'SSR').map(i => [i, { lv: 1, star: 1 }])) }, rng(k * 97)); let nw = 0, sr = 0; const B = Object.keys(DATA.banners), sw = rng(k * 13);
    for (let i = 0; i < 90; i++) {
      if (sw() < .3) g.setBanner(B[Math.floor(sw() * B.length)]); // เปลี่ยนตู้ไปมาระหว่างนับ การันตีต้องไม่หาย
      const more = g.pityLeft(), left = g.ssrLeft(), r = g.grantHero(); if (more === 1) assert.ok(r.isNew, 'บอกว่าครั้งนี้ได้ตัวใหม่ต้องได้จริง'); nw = r.isNew ? 0 : more ? nw + 1 : Math.min(nw + 1, P.pity - 2); // ตู้ที่มีครบแล้วไม่นับ sr = rare(r.id) === 'SSR' ? 0 : sr + 1;
      if (!i) assert.ok(r.isNew, 'ครั้งแรกต้องได้ตัวใหม่'); if (more) assert.ok(nw <= P.pity, 'ตัวใหม่ช้าเกิน'); assert.ok(sr < P.ssr, 'SSR ช้าเกิน'); if (left === 1) assert.equal(rare(r.id), 'SSR');
    }
  }
});
test('การันตีตัวใหม่บอกโอกาสของแต่ละตัวที่ยังไม่มีตรงกับที่สุ่มจริง', () => {
  const b = Object.keys(DATA.banners).find(k => DATA.banners[k].up), up = DATA.banners[b].up, sr = IDS.find(i => rare(i) === 'SR');
  const s = () => ({ heroes: Object.fromEntries(IDS.filter(i => i !== up && i !== sr).map(i => [i, { lv: 1, star: 1 }])), banner: b, pulls: 50, pity: 300, ssr: 3 });
  const o = new Game(s()).freshOdds(), R = DATA.pull.rates; assert.deepEqual(Object.keys(o).sort(), [up, sr].sort()); assert.ok(Math.abs(o[up] - R.SSR / (R.SSR + R.SR) * 100) < 1e-6);
  const r = rng(5); let n = 0; for (let i = 0; i < 3000; i++) { const g = new Game(s(), r), x = g.grantHero(); assert.ok(x.isNew); if (x.id === up) n++; } assert.ok(Math.abs(n / 30 - o[up]) < 2.5, `${n / 30} ควรเป็น ${o[up]}`);
});
test('เซฟเก่าเล่นต่อได้ และได้เพชรเลเวลผู้เล่นย้อนหลังครั้งเดียว', () => {
  const old = { v: 1, gold: 5, gems: 100, stage: 7, best: 7, heroes: { suriyan: { lv: 20, star: 3 }, pan: { lv: 9, star: 1 } }, team: ['suriyan', 'pan'], relics: {}, pity: 4, pulls: 9, kills: 700 };
  const g = new Game(JSON.parse(JSON.stringify(old)), rng(3)); assert.equal(g.ssrLeft(), DATA.pull.ssr); assert.equal(g.pityLeft(), 1);
  const lv = g.playerExp().lv; g.levelGems(); assert.equal(g.s.gems, 100 + (lv - 1) * DATA.gemLevel); g.levelGems(); assert.equal(g.s.gems, 100 + (lv - 1) * DATA.gemLevel);
  assert.ok(g.pull(1, 'x')[0].isNew);
});
test('ภารกิจรายวัน: นับ รับได้ครั้งเดียว และเริ่มใหม่ทุกวัน', () => {
  const g = new Game(null, rng(5)), K = DATA.quests; const id = g.pull(1, 'x')[0].id; g.quest('a'); assert.equal(g.claimQuest('kill', 'a'), null);
  for (let i = 0; i < 20 * 60 * 20; i++) { g.tick(.05); g.ev.length = 0; if (i % 20 === 0) g.levelUp(id, 1); }
  assert.ok(g.s.quest.kill > 0 && g.s.quest.ult > 0); g.s.quest.kill = K.kill.n; const b = g.s.gems;
  assert.equal(g.claimQuest('kill', 'a').gems, K.kill.gems); assert.equal(g.claimQuest('kill', 'a'), null); assert.equal(g.s.gems, b + K.kill.gems);
  assert.ok(!g.quest('b').kill); assert.equal(g.claimQuest('kill', 'b'), null);
});
test('ของขวัญสมัคร CBT: ได้ครบ ครั้งเดียว และจำได้หลังโหลดจากบัญชี', () => {
  const { cleanSave } = require('../game/core.js'), g = new Game(), now = Date.now(), b = g.s.gems, p = DATA.shop.find(p => p.id === 'premium');
  assert.equal(DATA.cbt.gems, 6000); const o = g.claimGift(now); assert.equal(g.s.gems, b + 6000 + p.gems); assert.equal(o.days, 30); assert.ok(g.premium(now + 29 * 864e5) && !g.premium(now + 31 * 864e5));
  assert.equal(g.claimGift(now), null); assert.equal(new Game(cleanSave(JSON.parse(JSON.stringify(g.s)))).claimGift(now), null); assert.equal(g.s.gems, b + 6000 + p.gems);
});
test('ฮีโร่ใหม่เริ่มเลเวล 1 เสมอ แม้มีตัวเลเวลสูงอยู่แล้ว', () => {
  const g = new Game({ heroes: { suriyan: { lv: 300, star: 1, dup: 0 } }, team: ['suriyan'] }); g.pullPool = () => ['hypnos'];
  const r = g.grantHero(); assert.ok(r.isNew); assert.equal(g.s.heroes.hypnos.lv, 1); assert.equal(g.s.heroes.suriyan.lv, 300);
});

test('เซฟที่เลือกตู้ซึ่งลบไปแล้วค้างไว้ กลับไปตู้รวมเองตอนเปิดเกม', () => {
  const H = { suriyan: { lv: 5, star: 1, dup: 0 } };
  for (const b of ['suriyan', 'up_x', 'constructor', null, 0]) { const g = new Game({ v: 1, best: 9, stage: 9, heroes: H, banner: b }); assert.equal(g.s.banner, 'all'); assert.ok(g.odds().suriyan > 0); }
  for (const b of Object.keys(DATA.banners)) assert.equal(new Game({ v: 1, best: 9, stage: 9, heroes: H, banner: b }).s.banner, b);
});
test('ชดเชยฮีโร่ที่ลดเป็น SR: คนที่มีอยู่ก่อนได้องค์ใหม่ครั้งเดียว ผู้เล่นใหม่และคนที่ได้ทีหลังไม่ได้', () => {
  const { cleanSave } = require('../game/core.js'), old = ids => { const s = JSON.parse(JSON.stringify(new Game({ heroes: Object.fromEntries(ids.map(i => [i, { lv: 9, star: 5, dup: 2 }])), pulls: 9 }).s)); for (const w of DATA.swaps) delete s[w.key]; return s; };
  for (const { had, get, key } of DATA.swaps) for (const load of [s => new Game(s), s => new Game(cleanSave(s))]) {
    const g = load(old([had, 'pan'])); assert.equal(g.s[key], 1); assert.equal(g.claimSwap(), get); assert.deepEqual(g.s.heroes[get], { lv: 1, star: 1, dup: 0 }); assert.equal(g.s.heroes[had].star, 5); assert.equal(g.claimSwap(), null);
    const again = load(JSON.parse(JSON.stringify(g.s))); assert.equal(again.claimSwap(), null);
    const no = load(old(['pan'])); assert.equal(no.claimSwap(), null); no.s.heroes[had] = { lv: 1, star: 1, dup: 0 }; assert.equal(load(JSON.parse(JSON.stringify(no.s))).claimSwap(), null);
  }
  assert.equal(new Game().claimSwap(), null);
  // มีทั้งสององค์ได้ทั้งสองอย่าง  คนที่รับเซอร์ซีไปแล้วได้แค่โอไรออน
  const all = new Game(old(['chandra', 'phana'])); assert.deepEqual([all.claimSwap(), all.claimSwap(), all.claimSwap()], ['circe', 'orion', null]);
  const half = old(['chandra', 'phana', 'circe']); half.swap = 0; const h = new Game(cleanSave(half)); assert.deepEqual([h.claimSwap(), h.claimSwap()], ['orion', null]);
});
test('ภารกิจของตู้เรทอัพ: ครบ 50 100 200 แจกตัวเด่นของตู้ 1 1 2 ตัว นับแยกตู้ รับครั้งเดียว ไม่แตะการันตี', () => {
  const { cleanSave } = require('../game/core.js'), g = new Game({ heroes: full(), gems: 1e9 }, rng(5)), have = () => g.s.heroes.achilles.dup || 0; assert.deepEqual(DATA.mile, [[50, 1], [100, 1], [200, 2]]);
  g.pull(10); assert.deepEqual(g.s.mile, {}); assert.equal(g.claimMile('all'), null); // ตู้รวมไม่มี
  g.setBanner('up_achilles'); for (let i = 0; i < 4; i++) g.pull(10); assert.equal(g.claimMile('up_achilles'), null); assert.ok(!g.mileReady()); g.pull(10); assert.ok(g.mileReady());
  const a = have(), p = [g.s.pity, g.s.ssr, g.s.pulls]; assert.deepEqual(g.claimMile('up_achilles'), { id: 'achilles', n: 1, isNew: false }); assert.equal(have(), a + 1); assert.deepEqual([g.s.pity, g.s.ssr, g.s.pulls], p); assert.equal(g.claimMile('up_achilles'), null); assert.equal(g.claimMile('up_artemis'), null);
  for (let i = 0; i < 15; i++) g.pull(10); const s = cleanSave(JSON.parse(JSON.stringify(g.s))); assert.deepEqual(s.mile, { up_achilles: { n: 200, got: 1 } }); assert.equal(g.claimMile('up_achilles').n, 3); for (let i = 0; i < 40; i++) g.pull(10); assert.equal(g.claimMile('up_achilles'), null); // ไม่วนซ้ำ
  const bad = m => cleanSave(JSON.parse(JSON.stringify({ ...g.s, mile: m }))).mile; assert.deepEqual(bad({ up_achilles: { n: 60, got: 3 }, all: { n: 9, got: 0 }, x: 1 }), { up_achilles: { n: 60, got: 1 } }); assert.deepEqual(bad({ up_artemis: { n: 60, got: -5 } }), { up_artemis: { n: 60, got: 0 } }); assert.deepEqual(bad(null), {});
  const h = new Game(null, rng(6)); h.s.gems = 1e6; h.s.mile = { up_artemis: { n: 200, got: 0 } }; h.pull(1, 'x'); delete h.s.heroes.artemis; assert.deepEqual(h.claimMile('up_artemis'), { id: 'artemis', n: 4, isNew: true }); assert.equal(h.s.heroes.artemis.dup, 3);
});

test('จุดแดงเมนูอัญเชิญขึ้นเมื่อมีสุ่มฟรี ตั๋ว หรือรางวัลภารกิจตู้ ไม่นับเพชร', () => {
  const ui = require('node:fs').readFileSync(require('node:path').join(__dirname, '../game/ui.js'), 'utf8'), m = ui.match(/\$\('t-gacha'\)\.classList\.toggle\('dot', (.+)\);/);
  const dot = new Function('game', 'today', `return ${m[1]}`), g = new Game(), on = () => dot(g, () => 'd1');
  g.s.gems = 99999; g.s.ticket = 0; assert.equal(on(), true, 'สุ่มฟรี'); g.s.freeDay = 'd1'; assert.equal(on(), false, 'มีแต่เพชร');
  g.s.ticket = 1; assert.equal(on(), true, 'ตั๋ว'); g.s.ticket = 0; g.mileReady = () => true; assert.equal(on(), true, 'ภารกิจตู้');
});
test('ตู้ที่แอดมินเปิดปิดหรือตั้งเวลา: สุ่มได้เฉพาะช่วงที่เปิด ฮีโร่ที่ยังไม่เปิดตัวออกจากตู้ของตัวเองที่เดียว', () => {
  const Core = require('../game/core.js'), b = 'up_theia', T = Date.parse('2027-02-01T00:00:00Z'), g = new Game({ heroes: full(), gems: 1e6 }, rng(5)); assert.ok(DATA.banners[b].off && DATA.soon.theia && !IDS.includes('theia'));
  // ค่าตั้งต้น: ตู้ใหม่ปิด ตู้เดิมเปิด  ก่อนเปิดไม่โผล่ที่ไหนเลย
  assert.ok(!g.banOn(b) && g.banOn('up_artemis') && g.banOn('all') && !g.banOn('x') && !g.banOn('toString')); g.setBanner(b); assert.equal(g.s.banner, 'all'); assert.ok(!g.banList().includes(b));
  for (const l of [g.pullIds(), g.boxIds(), Object.keys(g.odds()), ...Array.from({ length: 200 }, (_, i) => Core.towerFloor(i + 1)).map(f => JSON.stringify(f))]) assert.ok(!l.includes('theia')); for (const k of ['all', 'up_artemis', 'up_achilles']) assert.ok(!('theia' in g.odds(null, k)));
  g.s.banner = b; assert.equal(g.canPull(10), ''); assert.equal(g.pull(10), null); assert.equal(g.canPull(1, 'x'), ''); assert.equal(g.s.gems, 1e6);
  // ตั้งเวลา [เปิด, ปิด]  0 = ปิดตู้ / ไม่มีกำหนด
  g.bans = { [b]: [T, T + 1000], up_artemis: [0, 0], all: [0, 0] }; assert.deepEqual([T - 1, T, T + 999, T + 1000].map(t => g.banOn(b, t)), [false, true, true, false]); assert.ok(!g.banOn('up_artemis') && g.banOn('all')); g.bans = { [b]: 'x' }; assert.ok(!g.banOn(b));
  // ปิดแล้วแต่มีรางวัลภารกิจค้าง: ยังเห็นตู้และรับได้ สุ่มไม่ได้
  g.bans = { [b]: [1, 0] }; g.setBanner(b); assert.equal(g.pull(10).length, 10); assert.equal(g.mileOf(b).n, 10); g.s.mile[b] = { n: 60, got: 0 }; g.bans = { [b]: [0, 0] }; assert.ok(g.banList().includes(b)); assert.equal(g.pull(10), null); const m = g.claimMile(b); assert.deepEqual([m.id, m.n], ['theia', 1]); assert.ok(!g.banList().includes(b));
  // ได้ตัวแล้ว: อยู่ในรายชื่อ รับเพชรจากสมุดได้ เซฟโหลดกลับมาครบ
  assert.ok(g.owned().includes('theia') && g.bookReady().includes('theia')); assert.equal(g.claimBook('theia'), DATA.book.SSR); const s = Core.cleanSave(JSON.parse(JSON.stringify(g.s))); assert.ok(s.heroes.theia && s.book.includes('theia')); assert.ok(g.setTeam(['theia', 'suriyan']) !== false);
  assert.deepEqual(Object.keys(DATA.soon).filter(id => !Object.values(DATA.banners).some(q => q.up === id)), [], 'ฮีโร่ที่ยังไม่เปิดตัวต้องมีตู้ของตัวเอง');
});
