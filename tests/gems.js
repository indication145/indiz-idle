// จำลองรายได้เพชรและการสุ่ม เล่นวันละ N นาที: node tests/gems.js [นาทีต่อวัน] [จำนวนวัน] [รอบดันเจี้ยนวัตถุดิบต่อวัน]
// ทำภารกิจวัน สัปดาห์ เดือน และรับเพชรดาวฮีโร่ (ปิด: DEEDS=0) อารีน่าวันละ 10 ครั้ง ชนะ 60% (ปิด: ARENA=0 สู้จำนวนอื่น: ARENA=24)
// ลงดันเจี้ยนทองครบทุกวัน (ปิด: GOLD=0) เช็คอินทุกวัน (ปิด: CHECK=0) ขึ้นหอคอยเมื่อด่านตันจนแพ้ (ปิด: TOWER=0) แต่ละรอบจำลองรันขนานกัน
const Core = require('../game/core.js'), { Game, DATA, towerFloor, raidPrize, fmt } = Core, T0 = Date.parse('2027-01-04T05:00:00Z'), MIN = +process.argv[2] || 60, DAYS = +process.argv[3] || 30, DG = +process.argv[4] || 0, RUNS = 4, N = Object.keys(DATA.heroes).length, log = {}, done = [];
require('../game/core.js').DATA.plus.sweep = false; // ใช้ sweep() แทนการลงสู้เอง (ในเกมจริงเฉพาะพรีเมียม+)
if (process.env.LVCAP === '0') DATA.lvCap.base = [1e6, 1e6, 1e6]; else if (process.env.LVCAP) Object.assign(DATA.lvCap, JSON.parse(process.env.LVCAP)); // ลองเพดานเลเวลอื่น: LVCAP='{"gold":2}' ปิด: LVCAP=0
// อีเวนต์: FEST=1 เริ่มวันแรกของการจำลอง ทำครบทุกอย่างทุกวัน แลกตั๋วกับหินก่อน (ไม่ใส่ = ปิด)
DATA.fest.start = { 1: process.env.FEST ? new Date(T0 + (process.env.FEST - 1) * 864e5).toISOString().slice(0, 10) : '' };
function run(k) {
  let x = k * 97 + 5, full = 0, caps = 0, spent = 0; const g = new Game(null, () => (x = x * 16807 % 2147483647) / 2147483647);
  if (process.env.PLUS) { g.s.shop.until = g.s.shop.plus = 9e12; DATA.plus.offline = +process.env.PLUS; } // PLUS=2 คนที่มีพรีเมียม+ ตลอด เลข = ทองออฟไลน์กี่เท่า (1 = ปิดเทียบ) ปิดเกมวันละ 12 ชม.
  g.pull(1, 'd1'); // ฮีโร่คนแรก SSR
  for (let d = 1; d <= DAYS; d++) {
    Core.clock = () => T0 + (d - 1) * 864e5; const t = Core.arenaDay(Core.clock()).day; let climb = 0, hit = 0; g.quest(t);
    if (process.env.ARENA !== '0' && g.arenaOpen()) for (let i = +process.env.ARENA || DATA.arena.cap; i > 0; i--) { g.s.arena.n = 0; g.arenaDone('', g.rnd() < .6, g.s.arena.pts); }
    if (process.env.ARENA !== '0' && g.arenaOpen()) while (g.arenaBuy('gold')?.gold); // แลกเหรียญอารีน่าเป็นทองเท่าที่ซื้อได้
    if (g.dungeonOpen()) g.count('dungeon', DATA.dungeon.keyCap * 2 - DG); // ใช้กุญแจครบ (ของที่ได้จากดันไม่นับที่นี่)
    if (g.festBox()) { g.festGift(); g.festLogin(); if (g.raidOpen()) g.festCount('raid'); }
    g.offline((process.env.PLUS ? 12 : 8) * 3600); if (process.env.CHECK !== '0') g.claimCheck(t); if (process.env.RAID !== '0' && d % 7 === 0 && g.raidOpen()) for (const q of [...DATA.raid.mine.slice(0, d < 30 ? 4 : 5), ...DATA.raid.team]) g.gain(raidPrize(q, '')); // บอสโลกล้มทุกสัปดาห์ (ปิด: RAID=0)
    if (process.env.MAZE !== '0' && d % 7 === 0 && g.mazeReady()) for (const q of DATA.maze.prize.flat()) g.gain(q); // เขาวงกต รับครบทุกขั้น (ปิด: MAZE=0)
    
    // ฟาร์มดันเจี้ยนชั้นที่ไหวให้ฮีโร่ดาวสูงสุด แล้วอัพดาว
    const top = () => g.owned().sort((a, b) => g.s.heroes[b].star % DATA.maxStar - g.s.heroes[a].star % DATA.maxStar)[0], fl = DATA.dungeon.floors.filter(f => f.lv <= g.s.best * .8).length, rl = DATA.dungeon.floors.filter(f => f.rune <= g.s.best * .8).length;
    for (let i = 0; i < DG && fl; i++) { const h = top(), w = g.s.heroes[h].star >= 9 || g.mat(DATA.heroes[h].kind) + g.meltList().reduce((a, x) => a + (x.mat === DATA.heroes[h].kind ? x.spare * x.val : 0), 0) >= 700 ? 'soul' : DATA.heroes[h].kind, id = 'm_' + w; g.s.runes.floor[id] = fl; g.s.matKeys.keys = 5; g.sweep(id, fl); }
    if (process.env.GOLD !== '0' && fl) { g.s.runes.floor.g_gold = fl; g.s.goldRun.n = 0; for (let i = 0; i < DATA.dungeon.goldDaily; i++) g.sweep('g_gold', fl); }
    // ดันรูนครบกุญแจ ใส่ให้ทีม แยกเม็ดที่ไม่ใช้เป็นหิน แล้วตีบวกด้วยทองในลูปซื้อของข้างล่าง (ปิด: RUNE=0)
    if (process.env.RUNE !== '0' && rl) {
      const R = Object.keys(DATA.dungeons).filter(k => g.dgType(k) === 'rune'); for (let i = 0; i < DATA.dungeon.keyCap; i++) { const id = R[i % R.length]; g.s.runes.floor[id] = rl; g.s.runes.keys = 5; g.sweep(id, rl); }
      for (const id of g.s.team) g.autoEquip(id); g.salvage(g.s.runes.list.filter(r => !r.by && r.star < 6).map(r => r.id)); g.salvage(g.s.runes.list.filter(r => !r.by).slice(0, -80).map(r => r.id));
    }
    while (g.meltFor(top()), g.starUp(top())); for (const id of g.owned()) while (g.starCost(id) && !g.starCost(id).mat && g.starUp(id)); // ทุ่มให้ตัวหลัก ตัวอื่นขึ้นแค่ดาวเหลือง
    for (let i = 0; i < MIN * 1200; i++) {
      g.tick(.05); for (const e of g.ev) if (e.type === 'dmg') hit = Math.max(hit, e.v); else if (e.type === 'fail') { g.failN = (g.failN || 0) + 1; if (e.dg) climb++; } g.ev.length = 0;
      if (i % 100) continue;
      // หอคอย: จัดทีมที่แรงสุดตามกติกาของชั้น แพ้ครบ 5 ครั้งพอสำหรับวันนั้น
      const nf = process.env.TOWER !== '0' && g.dungeonOpen() && climb < 5 ? g.towerNext() : 0;
      if (nf && !g.dg && !g.s.push) {
        const l = g.owned().sort((a, b) => g.power([b]) - g.power([a])), r = towerFloor(nf).rule || {}, H = DATA.heroes, fit = id => r.el ? H[id].kind === r.el : r.cls ? H[id].cls === r.cls : r.ssr ? H[id].rare !== 'SSR' : false;
        const must = l.filter(fit).slice(0, r.ssr ? 3 : 2), tm = g.lineUp([...must, ...l.filter(id => !must.includes(id))].slice(0, 4));
        if (g.towerOk(nf, tm)) { const ts = g.s.teams.slice(); ts[1] = tm; g.setTeams(ts, g.s.teamNo); { for (let q = 0; q < 400; q++) { const c = tm.filter(id => g.cost(id) < g.s.gold * .2).sort((a, b) => g.cost(a) - g.cost(b))[0]; if (!c || !g.levelUp(c, 1)) break; } g.enterDungeon('tower', nf, 1); } }
      }
      if (!g.dg && !g.s.push && i % 2400 === 0) g.setPush(true);
      if (g.festBox()) for (const k of ['ticket', 'soul', 'frame', 'keys', 'card', 'hero']) while (g.festCan(k) && (k !== 'keys' || rl)) if (g.festBuy(k).key) { const R = Object.keys(DATA.dungeons).filter(q => g.dgType(q) === 'rune'); for (let j = 0; j < 5; j++) { g.s.runes.floor[R[j % 3]] = rl; g.sweep(R[j % 3], rl); } }
      while (g.canPull(1, t)) g.pull(1, t); // สุ่มทันทีที่พอ
      if (process.env.DEEDS !== '0') g.claimDeeds(t); g.claimGuide(); g.claimBook(); g.claimBook();
      const best = g.owned().sort((a, b) => g.power([b]) - g.power([a])).slice(0, 4); if (!g.dg && best.some(i => !g.s.team.includes(i))) g.setTeam(g.lineUp(best));
      for (let q = 0; q < 200; q++) { const c = [...g.s.team.map(i => { const c = g.capCost(i); return c ? [c.have < c.n ? Infinity : c.gold, () => { const o = g.capUp(i); if (o) caps++; return o; }] : [g.cost(i), () => g.levelUp(i, 1)]; }), ...Object.keys(DATA.relics).filter(r => g.relicOpen(r) && g.relicLeft(r)).map(r => [g.relicCost(r), () => g.relicUp(r)]), ...(process.env.RUNE === '0' ? [] : g.s.runes.list.filter(r => r.by && r.lv < 15 && g.s.team.includes(r.by)).map(r => { const k = g.runeCost(r); return [k.stone > g.s.runes.stone ? Infinity : k.gold / DATA.runes.rate[r.lv], () => { const v = g.enhance(r.id); if (v) spent += k.gold; return v; }]; }))].sort((a, b) => a[0] - b[0])[0]; if (!c[1]()) break; }
    }
    if (!full && g.owned().filter(q => !DATA.heroes[q].elf).length === N) { full = d; done.push(`วันที่ ${d} (${g.s.pulls} ครั้ง)`); }
    (log[d] = log[d] || []).push([g.s.best, g.s.pulls, g.owned().filter(q => !DATA.heroes[q].elf).length, Math.max(...Object.values(g.s.heroes).map(h => h.star)), g.playerExp().lv, g.s.tower, Math.max(...Object.values(g.s.heroes).map(h => h.lv)), Math.log10(hit), Math.log10(g.s.rate), g.s.relics.fang || 0, g.s.relics.sword || 0, caps, g.s.team.filter(i => g.lvRoom(i) === 0).length, g.s.runes.list.filter(r => g.s.team.includes(r.by)).reduce((a, r) => a + r.lv, 0) / 24]);
  }
}
if (process.argv[5]) { run(+process.argv[5] - 1); process.stdout.write(JSON.stringify({ log, done })); return; }
Promise.all(Array.from({ length: RUNS }, (_, k) => new Promise((ok, no) => require('child_process').execFile(process.execPath, [__filename, MIN, DAYS, DG, k + 1], (e, o) => e ? no(e) : ok(JSON.parse(o)))))).then(l => {
for (const r of l) { for (const d in r.log) (log[d] = log[d] || []).push(...r.log[d]); done.push(...r.done); }
for (const d of [1, 2, 3, 5, 7, 10, 14, 21, 30, 60, 90]) if (log[d]) { const a = log[d][0].map((_, i) => (log[d].reduce((s, r) => s + r[i], 0) / RUNS).toFixed(i === 3 ? 1 : i === 7 || i === 8 ? 2 : 0)); console.log(`วัน ${d}: ด่าน ${a[0]} สุ่มรวม ${a[1]} ครั้ง ฮีโร่ ${a[2]}/${N} ดาวสูงสุด ${a[3]} เลเวลผู้เล่น ${a[4]} หอคอย ${a[5]} | เลเวลฮีโร่ ${a[6]} ตีแรงสุด ${fmt(10 ** a[7])} ทองต่อวินาที ${fmt(10 ** a[8])} เขี้ยว ${a[9]} ดาบ ${a[10]} ปลดเพดานรวม ${a[11]} ครั้ง ติดเพดาน ${a[12]}/4 คน รูนเฉลี่ย +${a[13]}`); }
console.log('ครบทุกตัว:', done.join(', ') || 'ยังไม่ครบ');
});
