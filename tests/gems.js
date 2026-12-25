// จำลองรายได้เพชรและการสุ่ม เล่นวันละ N นาที: node tests/gems.js [นาทีต่อวัน] [จำนวนวัน] [รอบดันเจี้ยนวัตถุดิบต่อวัน]
// ลงดันเจี้ยนทองครบทุกวัน (ปิด: GOLD=0) แต่ละรอบจำลองรันขนานกัน
const { Game, DATA } = require('../game/core.js'), MIN = +process.argv[2] || 60, DAYS = +process.argv[3] || 30, DG = +process.argv[4] || 0, RUNS = 4, N = Object.keys(DATA.heroes).length, log = {}, done = [];
function run(k) {
  let x = k * 97 + 5, full = 0; const g = new Game(null, () => (x = x * 16807 % 2147483647) / 2147483647);
  g.setBanner('suriyan'); g.pull(1, 'd1'); // ฮีโร่คนแรก SSR ของตู้ที่เลือก
  for (let d = 1; d <= DAYS; d++) {
    const t = 'd' + d; g.quest(t); g.offline(8 * 3600);
    // ฟาร์มดันเจี้ยนชั้นที่ไหวให้ฮีโร่ดาวสูงสุด แล้วอัพดาว
    const top = () => g.owned().sort((a, b) => g.s.heroes[b].star % DATA.maxStar - g.s.heroes[a].star % DATA.maxStar)[0], fl = DATA.dungeon.floors.filter(f => f.lv <= g.s.best * .8).length;
    for (let i = 0; i < DG && fl; i++) { const h = top(), w = g.s.heroes[h].star >= 9 || g.mat(DATA.heroes[h].kind) >= 700 ? 'soul' : DATA.heroes[h].kind, id = 'm_' + w; g.s.runes.floor[id] = fl; g.s.matKeys.keys = 5; g.sweep(id, fl); }
    if (process.env.GOLD !== '0' && fl) { g.s.runes.floor.g_gold = fl; g.s.goldRun.n = 0; for (let i = 0; i < DATA.dungeon.goldDaily; i++) g.sweep('g_gold', fl); }
    while (g.starUp(top())); for (const id of g.owned()) while (g.starCost(id) && !g.starCost(id).mat && g.starUp(id)); // ทุ่มให้ตัวหลัก ตัวอื่นขึ้นแค่ดาวเหลือง
    for (let i = 0; i < MIN * 1200; i++) {
      g.tick(.05); for (const e of g.ev) if (e.type === 'fail') g.failN = (g.failN || 0) + 1; g.ev.length = 0;
      if (i % 100) continue;
      if (!g.s.push && i % 2400 === 0) g.setPush(true);
      while (g.canPull(1, t)) { g.setBanner(Object.keys(DATA.banners).find(b => !g.s.heroes[b]) || 'chandra'); g.pull(1, t); } // สุ่มทันทีที่พอ ไล่เก็บ SSR ทีละตู้ก่อน
      for (const q of Object.keys(DATA.quests)) g.claimQuest(q, t); g.claimGuide();
      const best = g.owned().sort((a, b) => g.power([b]) - g.power([a])).slice(0, 4); if (best.some(i => !g.s.team.includes(i))) g.setTeam(g.lineUp(best));
      for (let q = 0; q < 200; q++) { const c = [...g.s.team.map(i => [g.cost(i), () => g.levelUp(i, 1)]), ...Object.keys(DATA.relics).filter(r => g.relicOpen(r) && g.relicLeft(r)).map(r => [g.relicCost(r), () => g.relicUp(r)])].sort((a, b) => a[0] - b[0])[0]; if (!c[1]()) break; }
    }
    if (!full && g.owned().length === N) { full = d; done.push(`วันที่ ${d} (${g.s.pulls} ครั้ง)`); }
    (log[d] = log[d] || []).push([g.s.best, g.s.pulls, g.owned().length, Math.max(...Object.values(g.s.heroes).map(h => h.star)), g.playerExp().lv]);
  }
}
if (process.argv[5]) { run(+process.argv[5] - 1); process.stdout.write(JSON.stringify({ log, done })); return; }
Promise.all(Array.from({ length: RUNS }, (_, k) => new Promise((ok, no) => require('child_process').execFile(process.execPath, [__filename, MIN, DAYS, DG, k + 1], (e, o) => e ? no(e) : ok(JSON.parse(o)))))).then(l => {
for (const r of l) { for (const d in r.log) (log[d] = log[d] || []).push(...r.log[d]); done.push(...r.done); }
for (const d of [1, 2, 3, 5, 7, 10, 14, 21, 30, 60]) if (log[d]) { const a = log[d][0].map((_, i) => (log[d].reduce((s, r) => s + r[i], 0) / RUNS).toFixed(i === 3 ? 1 : 0)); console.log(`วัน ${d}: ด่าน ${a[0]} สุ่มรวม ${a[1]} ครั้ง ฮีโร่ ${a[2]}/${N} ดาวสูงสุด ${a[3]} เลเวลผู้เล่น ${a[4]}`); }
console.log('ครบทุกตัว:', done.join(', ') || 'ยังไม่ครบ');
});
