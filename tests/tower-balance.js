// จำลองว่าแต่ละทีมขึ้นหอคอยได้ถึงชั้นไหน: node tests/tower-balance.js   ลองเส้นความยากอื่น: LV='f=>...' node tests/tower-balance.js
// ทีมตัวอย่างอ้างอิงจากเซฟจริงใน CBT 2027-01-02 (หนัก 5-7 วันถึงชั้น 112-140) รูน = [ดาวเฉลี่ย, เลขบวกเฉลี่ย, ออปชันตรงสายแค่ไหน 0-1]  ไล่ทีละชั้นจนแพ้ครบทุกทีมที่ลอง
const C = require('../game/core.js'), { Game, DATA } = C, T = DATA.tower, H = DATA.heroes, rk = [12, 30, 20, 20, 20, 9, 12];
if (process.env.LV) T.lv = eval('(' + process.env.LV + ')'); C.clock = () => Date.parse('2027-01-05T05:00:00Z');
const all = (lv, star) => Object.fromEntries(Object.keys(H).map(id => [id, [lv, star]]));
const P = {
  'เบา วันละ 1 ชม. วันที่ 7': { best: 150, rune: [4, 0, .4], rel: [9, 15, 12, 12, 2], h: { ...all(90, 3), suriyan: [228, 7], artemis: [200, 5], selene: [180, 4], tharawadi: [200, 5] } },
  'เบา วันละ 1 ชม. วันที่ 30': { best: 285, rune: [5, 6, .5], rel: [10, 24, 16, 15, 8], h: { ...all(250, 5), suriyan: [400, 14], artemis: [390, 9], selene: [390, 7], tharawadi: [390, 8] } },
  'หนัก 6 วัน': { best: 680, rune: [5.5, 10.5, .7], rel: rk, h: { ...all(600, 9), suriyan: [801, 13], artemis: [891, 13], nyx: [601, 10], selene: [600, 10], achilles: [700, 11], tharawadi: [650, 10], phana: [600, 9] } },
  'แดง 6 เลเวล 1,000 รูน +15': { best: 900, rune: [6, 15, .85], rel: rk, h: all(1000, 15) },
  'แดง 6 เลเวล 1,300 รูน +15': { best: 1100, rune: [6, 15, 1], rel: rk, h: all(1300, 15) },
  'แดง 6 เลเวล 1,800 รูน +15': { best: 1500, rune: [6, 15, 1], rel: rk, h: all(1800, 15) },
};
// ผลรวมรูน 6 เม็ด [ดาว, เลขบวก, ส่วนที่ได้เทียบกับรูนแนะนำครบ] แบบเดียวกับ gearSum ใน core.js
function gear([star, lv, fit], a) {
  const R = DATA.runes, o = Object.fromEntries(Object.keys(R.stats).map(k => [k, 0])), rolls = 1 + Math.floor(lv / R.subEvery) / 3;
  for (const c of R.slots) { o[R.colors[c].stat] += star * R.main * (1 + R.mainLv * lv); for (const k of a.subs[c]) o[k] += star * R.stats[k].per * .85 * rolls * 3 / a.subs[c].length * fit; }
  if (fit >= .6) for (const [k] of a.sets) o[R.sets[k].stat] += R.sets[k].v; return o;
}
function can(p, f, k) {
  const r = C.towerFloor(f).rule || {}, ids = Object.keys(p.h), g = new Game({ ...C.newSave(), eco: 2, best: p.best, stage: p.best, tower: f - 1, relics: Object.fromEntries(['bell', 'fang', 'lotus', 'sword', 'phoenix', 'crown', 'hourglass'].map((n, i) => [n, p.rel[i] || 0])), heroes: Object.fromEntries(ids.map(i => [i, { lv: p.h[i][0], star: p.h[i][1], dup: 0 }])) }, (x => () => (x = x * 16807 % 2147483647) / 2147483647)(f * 31 + k + 1));
  const box = {}, rs = g.runeStat.bind(g); if (p.rune) g.runeStat = id => box[id] = box[id] || { ...rs(id), ...gear(p.rune, g.runeAdvice(id)) };
  const ok = i => r.el ? H[i].kind === r.el : r.cls ? H[i].cls === r.cls : r.ssr ? H[i].rare !== 'SSR' : true, l = ids.sort((a, b) => g.power([b]) - g.power([a])), t = [], put = i => i && !t.includes(i) && t.length < 4 && t.push(i);
  const x0 = (x => () => (x = x * 16807 % 2147483647) / 2147483647)(f * 977 + k * 131 + 7), mix = a => a.map(i => [x0(), i]).sort((a, b) => a[0] - b[0]).map(q => q[1]);
  const need = r.ssr ? 3 : r.el || r.cls ? 2 : 0; if (k > 3) { mix(l.filter(ok).slice(0, 7)).slice(0, need).forEach(put); const s = mix(l.filter(i => ['support', 'defense'].includes(H[i].cls)).slice(0, 8)); put(s[0]); if (k % 2) put(s[1]); mix(l.slice(0, 12)).forEach(put); } else { l.filter(ok).slice(0, need).forEach(put); if (k % 2) { put(l.find(i => H[i].cls === 'support')); put(l.find(i => H[i].cls === 'defense')); } else put(l.find(i => H[i].cls === 'support')); l.forEach(put); }
  const team = g.lineUp(t); g.setTeams([team, team, []], 0); if (!g.towerOk(f, team) || !g.enterDungeon('tower', f, 1)) return false;
  for (let i = 0; i < 4000; i++) { g.tick(.05); for (const e of g.ev) { if (e.type === 'loot') return true; if (e.type === 'fail') return false; } g.ev.length = 0; } return false;
}
if (require.main === module) {
  const only = process.argv[2];
  if (!only) { Promise.all(Object.keys(P).map(k => new Promise(ok => require('child_process').execFile(process.execPath, [__filename, k], (e, o, err) => ok(o + err))))).then(l => process.stdout.write('ชั้น 20 50 100 120 150 200 = ด่าน ' + [20, 50, 100, 120, 150, 200].map(T.lv).join(' ') + '\n' + l.join(''))); return; }
  let f = 1; while (f <= T.max && Array.from({ length: +process.env.TRY || 40 }, (_, i) => i).some(k => can(P[only], f, k))) f++; console.log(`  ${only}: ถึงชั้น ${f - 1}`);
}
