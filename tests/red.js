// วันที่ได้ดาวแดงดวงแรกถ้าไม่เติมเงิน เป้าหมาย: ฟาร์มครบได้ราววันที่ 20   node tests/red.js [จำนวนผู้เล่นจำลอง]
// สุ่มตู้เดียวตลอด (ได้ตัวซ้ำของ SSR ตัวเดียวเร็วที่สุด) แต่ละแบบรันขนานกัน  ลองอัตราอื่น: RATES=8,32,30,30 node tests/red.js
// ใช้ของได้คุ้มที่สุดเสมอ (รู้ล่วงหน้าว่าจะได้ตัวซ้ำกี่ตัว ทุ่มให้ฮีโร่ตัวเดียว) ผู้เล่นจริงจึงช้ากว่านี้
// จำนวนครั้งที่สุ่มและด่านต่อวันมาจาก node tests/gems.js 60 60 ถ้าแก้รายได้เพชรต้องรันแล้วใส่เลขใหม่
const { Game, DATA } = require('../game/core.js'), N = +process.argv[2] || 200, DAYS = 150;
if (process.env.RATES) { const r = process.env.RATES.split(',').map(Number); Object.keys(DATA.pull.rates).forEach((k, i) => DATA.pull.rates[k] = r[i]); if (r[4]) DATA.pull.ssr = r[4]; }
if (process.env.STAR) for (const [k, v] of Object.entries(JSON.parse(process.env.STAR))) Object.assign(DATA.starUp[k], v); // ลองราคาอื่น: STAR='{"red":{"n":[...]}}'
const PULLS = [[0, 0], [1, 20], [2, 29], [3, 35], [5, 44], [7, 51], [10, 59], [14, 72], [21, 89], [30, 120], [40, 151], [50, 179], [60, 201], [150, 422]], BEST = [[0, 1], [1, 128], [2, 200], [3, 237], [5, 288], [150, 1000]];
const at = (t, d) => { const i = Math.max(1, t.findIndex(r => r[0] >= d)), [a, b] = [t[i - 1], t[i]]; return a[1] + (b[1] - a[1]) * (d - a[0]) / (b[0] - a[0]); };
const P = DATA.starUp.purple, R = DATA.starUp.red, D = DATA.dungeon, avg = 1 + D.bonus;
const goals = { 'ม่วง 1': 1, 'ม่วง 3': 3, 'ม่วง 5': 5, 'แดง 1': 6, 'แดง 5': 10 }, steps = [...P.n.map((n, i) => ({ dup: P.dup[i], seal: n })), ...R.n.map((n, i) => ({ dup: R.dup[i], soul: n }))];
function run(seed, perDay, k) {
  let x = seed; const g = new Game(null, () => (x = x * 16807 % 2147483647) / 2147483647), out = {}; let seals = 0, souls = 0; g.s.gems = 1e9; for (const h of g.owned()) g.s.heroes[h].dup = 0;
  // วัดเป็น "รอบ" ที่ต้องฟาร์ม คิดค่าของแต่ละรอบตามชั้นที่ลงได้วันนั้น
  let power = 0, bank = perDay ? D.keyCap : 0; // bank = กุญแจเต็มถังที่ได้ตั้งแต่เปิดดันเจี้ยน
  for (let d = 1; d <= DAYS; d++) {
    while (g.s.pulls < Math.floor(at(PULLS, d) * k)) g.pull(1, 'x');
    const fl = D.floors.filter(f => f.lv <= at(BEST, d) * .8).length; power += fl ? (perDay + bank) * avg * D.seal(fl) / D.seal(10) : 0; if (fl) bank = 0; // หน่วย = รอบของชั้น 10
    for (const [name, n] of Object.entries(goals)) if (!out[name]) for (const h of g.owned()) {
      const have = (g.s.heroes[h].dup || 0) - 4; if (have < 0) continue; // ดาวเหลืองใช้ตัวซ้ำ 4 ตัว
      let best = Infinity; for (let m = 0; m < 1 << n; m++) { let du = 0, c = 0; for (let i = 0; i < n; i++) if (m >> i & 1) du += steps[i].dup; else c += steps[i].seal ? steps[i].seal / D.seal(10) : steps[i].soul / D.soul(10); if (du <= have && c < best) best = c; }
      if (best <= power) { out[name] = d; break; }
    }
  }
  return out;
}
const CASES = [['ฟาร์มครบ 12 รอบ', 12, 1], ['ฟาร์ม 6 รอบ', 6, 1], ['ไม่ฟาร์มเลย', 0, 1], ['12 รอบ + เพชรมากกว่าปกติ 30%', 12, 1.3]];
if (!process.argv[3]) { const out = CASES.map((_, i) => new Promise(ok => require('child_process').execFile(process.execPath, [__filename, N, i], (e, o, err) => ok(o + err)))); Promise.all(out).then(l => process.stdout.write(l.join(''))); }
else { const [name, perDay, k] = CASES[process.argv[3]];
  const l = Array.from({ length: N }, (_, i) => run(i * 97 + 5, perDay, k));
  console.log(name + ': ' + Object.keys(goals).map(q => { const a = l.map(o => o[q] || 999).sort((a, b) => a - b), f = p => { const v = a[Math.floor((N - 1) * p)]; return v > DAYS ? DAYS + '+' : v; }; return `${q} วันที่ ${f(.5)} (${f(0)}-${f(.95)})`; }).join(' | '));
}
