// จำลองเขาวงกต: node tests/maze-balance.js [จำนวนรอบ]   ตัวเลข = % ที่ผ่านบอส (ห้องเฉลี่ยที่ผ่าน, คนที่ยังไหวตอนจบ, นาทีที่สู้)
// ผู้เล่นจริงปั้นทีมหลัก 4 ตัว อีก 4 ตัวอ่อนกว่า (BENCH = เลเวลเทียบทีมหลัก)  ลองค่าอื่น: FOE='{"fight":[1,1],...}'  GROW= LV=.7,.88,1.02,1.07 STEP=1,1.1,1.2
const C = require('../game/core.js'), { Game, DATA } = C, M = DATA.maze, N = +process.argv[2] || 12, BENCH = +(process.env.BENCH ?? .4);
if (process.env.FOE) Object.assign(M.foe, JSON.parse(process.env.FOE)); if (process.env.GROW) M.grow = +process.env.GROW; if (process.env.STEP) M.step = process.env.STEP.split(',').map(Number); if (process.env.REST) M.rest = JSON.parse(process.env.REST); if (process.env.LV) process.env.LV.split(',').forEach((v, i) => { M.floors[i].lv = +v; });
C.clock = () => Date.parse('2027-01-05T05:00:00Z'); const NOBOON = !!process.env.NOBOON;
// เลเวลทีมหลัก ดาว รูนรวม ของคนเล่นวันละ 1 ชม. โดยประมาณ (tests/gems.js)
const WHO = [['วันที่ 1', 45, 70, 3, .05], ['วันที่ 7', 156, 310, 10, .2], ['วันที่ 14', 221, 420, 12, .35], ['วันที่ 30', 280, 510, 15, .6], ['วันที่ 60', 390, 700, 15, 1]];
const REL = [[90, [4, 7, 7, 7, 0]], [185, [9, 23, 15, 14, 6]], [325, [10, 24, 16, 15, 8]], [480, [12, 36, 19, 20, 20]]];
const relics = best => { let i = REL.findIndex(r => r[0] >= best); if (i < 1) i = i ? REL.length - 1 : 1; const [a, x] = REL[i - 1], [b, y] = REL[i], k = (best - a) / (b - a); return Object.fromEntries(['bell', 'fang', 'lotus', 'sword', 'phoenix'].map((n, j) => [n, Math.max(0, Math.round(x[j] + (y[j] - x[j]) * k))])); };
const SQ = ['hephaestus', 'suriyan', 'circe', 'chloris', 'pan', 'triton', 'chandra', 'thetis'];
function run([, best, lv, star, rune], f, seed) {
  let x = seed * 7919 + 1; const rnd = () => (x = x * 16807 % 2147483647) / 2147483647, H = Object.fromEntries(SQ.map((id, i) => [id, { lv: i < 4 ? lv : Math.max(1, Math.round(lv * BENCH)), star: i < 4 ? star : Math.max(1, Math.round(star * .6)), dup: 0 }]));
  const g = new Game({ ...C.newSave(), eco: 2, best: Math.max(31, best), stage: 31, push: false, relics: relics(best), heroes: H, team: SQ.slice(0, 4), teams: [SQ.slice(0, 4), [], []] }, rnd), ms = g.mazeStat.bind(g);
  g.mazeStat = (id, o) => { const k = SQ.indexOf(id) < 4 ? rune : rune * .3; o.atk += k; o.hp += k; o.crit += k / 3; o.cdmg += k; return ms(id, o); }; g.rb = {};
  g.s.maze.n = seed; if (!g.mazeStart(f, SQ)) throw new Error('เข้าไม่ได้'); const r = g.s.maze.run; if (process.env.GIVE) r.boons = { [process.env.GIVE]: 3 }; let t = 0;
  for (let guard = 0; !r.end && guard < 400; guard++) {
    const avg = r.squad.slice(0, 4).reduce((a, id) => a + r.hp[id], 0) / 4, W = { spring: avg < .7 ? 9 : 2, chest: 5, quiz: 4, shop: r.coin >= 25 ? 6 : 1, fight: 3, elite: avg > .7 ? 5 : 0, boss: 1 };
    if (!r.open) { const row = g.mazeMap()[r.path.length]; g.mazeGo(g.mazeNext().sort((a, b) => W[row[b].t] - W[row[a].t])[0]); continue; }
    const dead = r.squad.find(id => !r.hp[id]);
    if (r.open === 'fight') { if (!g.mazeFight(g.mazeTeam())) throw new Error('ลงไม่ได้'); let i = 0; while (g.dg && i++ < 9000) { g.tick(1 / 20); g.ev.length = 0; } t += i / 20; if (g.dg) g.leaveDungeon(); }
    else if (r.open === 'boon' || r.open === 'rare') g.mazePick(NOBOON ? -1 : Math.floor(rnd() * 3));
    else if (r.open === 'spring') dead && SQ.indexOf(dead) < 4 && g.mazeDo('rise', dead) || g.mazeDo('heal');
    else if (r.open === 'chest') g.mazeDo('boon');
    else if (r.open === 'shop') { if (dead && SQ.indexOf(dead) < 4) g.mazeDo('rise', dead); if (avg < .7) g.mazeDo('potion'); while (!NOBOON && (g.mazeDo('b0') || g.mazeDo('b1') || g.mazeDo('b2'))); g.mazeDo('leave'); }
    else g.mazeDo('yes') || g.mazeDo('leave');
  }
  return [r.end === 'win', g.mazeFar() - (r.end === 'win' ? 0 : 1), g.mazeUp().length, t / 60];
}
if (require.main === module) for (const w of WHO) console.log(w[0].padEnd(10), M.floors.map((F, i) => { const l = Array.from({ length: N }, (_, s) => run(w, i + 1, s + 1)), m = j => l.reduce((a, q) => a + +q[j], 0) / N; return `${F.name} ${Math.round(m(0) * 100)}% (${m(1).toFixed(1)}, ${m(2).toFixed(1)}, ${m(3).toFixed(1)} น.)`.padEnd(32); }).join(''));
module.exports = { run, WHO };
