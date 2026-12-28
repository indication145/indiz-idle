// วันที่ได้ดาวแดงดวงแรกถ้าไม่เติมเงิน ค่าอ้างอิงอยู่ใน CLAUDE.md (เป้าหมายสมดุล)   node tests/red.js [จำนวนผู้เล่นจำลอง]
// สุ่มตู้รวม (ตู้อื่น: BANNER=up_tharawadi HERO=tharawadi) แต่ละแบบรันขนานกัน  ลองอัตราอื่น: RATES=8,32,30,30 node tests/red.js
// ใช้ของได้คุ้มที่สุดเสมอ (ทุ่มให้ฮีโร่ตัวเดียว รวมตัวช่วยธาตุเดียวกันทั้งหมด) ผู้เล่นจริงจึงช้ากว่านี้
// จำนวนครั้งที่สุ่มและด่านต่อวันมาจาก node tests/gems.js 60 60 ถ้าแก้รายได้เพชรต้องรันแล้วใส่เลขใหม่
const { Game, DATA } = require('../game/core.js'), N = +process.argv[2] || 200, DAYS = 150;
if (process.env.RATES) { const r = process.env.RATES.split(',').map(Number); Object.keys(DATA.pull.rates).forEach((k, i) => DATA.pull.rates[k] = r[i]); if (r[4]) DATA.pull.ssr = r[4]; }
if (process.env.STAR) for (const [k, v] of Object.entries(JSON.parse(process.env.STAR))) Object.assign(DATA.starUp[k], v); // ลองราคาอื่น: STAR='{"red":{"slot":[...]}}' ดูตัวเดียว: HERO=chandra เฉพาะระดับ: RARE=SSR
const PULLS = [[0, 0], [1, 95], [2, 157], [3, 187], [5, 235], [7, 297], [10, 365], [14, 469], [21, 631], [30, 841], [60, 1461], [90, 2107], [150, 3399]], BEST = [[0, 1], [1, 45], [2, 83], [3, 106], [5, 139], [7, 156], [10, 186], [14, 221], [21, 252], [30, 278], [60, 325], [90, 411], [150, 590]];
const TOWER = [[0, 0], [1, 11], [2, 23], [3, 30], [5, 38], [7, 43], [10, 50], [14, 58], [21, 63], [30, 68], [60, 78], [90, 90], [151, 100]]; // ชั้นหอคอยที่ถึง (จาก gems.js) ได้หินอเวคทุก 10 ชั้น หินธาตุคละธาตุจึงไม่นับ
const at = (t, d) => { const i = Math.max(1, t.findIndex(r => r[0] >= d)), [a, b] = [t[i - 1], t[i]]; return a[1] + (b[1] - a[1]) * (d - a[0]) / (b[0] - a[0]); };
const TOP = DATA.dungeon.floors.length; // ระดับสูงสุดของดันเจี้ยน
const P = DATA.starUp.purple, R = DATA.starUp.red, D = DATA.dungeon, H = DATA.heroes, avg = 1 + D.bonus, S = DATA.arena.shop.soul;
const steps = [...P.slot.map((p, i) => [p, P.n[i] / D.seal(TOP)]), ...R.slot.map((p, i) => [p, R.n[i] / D.soul(TOP)])], goals = { 'ม่วง 1': 1, 'ม่วง 3': 3, 'ม่วง 6': 6, 'แดง 1': 7, 'แดง 6': 12 };
const forced = (h, n) => [...(P.own?.[H[h].rare] || Array(6).fill(0)), ...(R.own?.[H[h].rare] || [])].slice(0, n).reduce((a, x) => a + x, 0); // ตัวซ้ำของตัวเองที่บังคับใช้ถึงดาวนั้น
const sum = (n, j) => steps.slice(0, n).reduce((a, q) => a + q[j], 0);
function run(seed, perDay, k) {
  let x = seed; const g = new Game(null, () => (x = x * 16807 % 2147483647) / 2147483647), out = {}, dup = {}; g.s.gems = 1e9;
  let gift = 0, power = 0, bank = perDay ? D.keyCap : 0; if (process.env.BANNER) g.setBanner(process.env.BANNER); // รอบฟาร์มสะสม หน่วย = รอบของระดับสูงสุด, bank = กุญแจเต็มถังที่ได้ตั้งแต่เปิดดันเจี้ยน
  const more = process.env.PLUS ? DATA.plus.ticket + DATA.premium.daily / DATA.pull.cost1 : 0; if (more && perDay) perDay += DATA.plus.keys; // PLUS=1 คนที่มีพรีเมียม+ ตลอด
  for (let d = 1; d <= DAYS; d++) {
    while (g.s.pulls < Math.floor(at(PULLS, d) * k + more * d)) for (const r of g.pull(1, 'x')) if (!r.isNew) dup[r.id] = (dup[r.id] || 0) + 1;
    const ci = process.env.CHECK === '0' ? {} : DATA.checkin[(d - 1) % DATA.checkin.length]; if (ci.hero) { const r = g.giveHero(ci.hero); if (!r.isNew) dup[r.id] = (dup[r.id] || 0) + 1; } gift += (ci.card || 0) / 4; if (ci.mat) power += (ci.mat.soul || 0) / D.soul(TOP) + (ci.mat.fire || 0) / D.seal(TOP); // เช็คอิน: ฮีโร่ ภูตธาตุ หิน
    const fl = D.floors.filter(f => f.lv <= at(BEST, d) * .8).length; power += fl ? (perDay + bank) * avg * D.seal(fl) / D.seal(TOP) : 0; if (fl) bank = 0;
    if (perDay && fl) power += S.max * S.n / D.soul(TOP) / 7; // หินอเวคจากร้านอารีน่า ซื้อครบทุกสัปดาห์ (สู้วันละราว 6 ครั้งขึ้นไป)
    if (perDay && fl && process.env.RAID !== '0') { const l = [...DATA.raid.mine.slice(0, d < 30 ? 4 : 5), ...DATA.raid.team], q = k => l.reduce((a, p) => a + (p[k] || 0), 0); power += (q('soul') / D.soul(TOP) + q('seal') / 4 / D.seal(TOP)) / 7; } // บอสโลก รับครบทุกสัปดาห์ หินธาตุตรงธาตุ 1 ใน 4 สัปดาห์ (ปิด: RAID=0)
    power += (Math.floor(at(TOWER, d) / 10) - Math.floor(at(TOWER, d - 1) / 10)) * DATA.tower.prize(10).soul / D.soul(TOP);
    for (const [name, n] of Object.entries(goals)) if (!out[name]) for (const h of process.env.HERO ? [process.env.HERO] : g.owned().filter(q => !process.env.RARE || H[q].rare === process.env.RARE)) {
      const own = (dup[h] || 0) - 2; if (own < forced(h, n)) continue; // เหลือง 4 > 6 ใช้ตัวเดียวกัน 2 ตัว
      const pool = own + gift + g.owned().reduce((a, q) => a + (q !== h && H[q].kind === H[h].kind && DATA.helper.includes(H[q].rare) ? dup[q] || 0 : 0), 0); // ย่อยตัวที่เหลือ: จากช่อง = หินธาตุ (คิดเฉลี่ยราคา R) SSR ตัวอื่นที่เกินดาวเหลือง = หินอเวค
      const seal = sum(Math.min(n, 6), 1), soul = sum(n, 1) - seal, ssr = g.owned().reduce((a, q) => a + (q !== h && H[q].rare === 'SSR' ? Math.max(0, (dup[q] || 0) - 2) : 0), 0);
      if (pool >= sum(n, 0) && Math.max(0, seal - (pool - sum(n, 0)) * DATA.melt.R / D.seal(TOP)) + Math.max(0, soul - ssr * DATA.melt.SSR / D.soul(TOP)) <= power) { out[name] = d; break; }
    }
  }
  return out;
}
const CASES = [['ฟาร์มครบ 10 รอบ', 10, 1], ['ฟาร์ม 5 รอบ', 5, 1], ['ไม่ฟาร์มเลย', 0, 1], ['10 รอบ + เพชรมากกว่าปกติ 30%', 10, 1.3]];
if (!process.argv[3]) { const out = CASES.map((_, i) => new Promise(ok => require('child_process').execFile(process.execPath, [__filename, N, i], (e, o, err) => ok(o + err)))); Promise.all(out).then(l => process.stdout.write(l.join(''))); }
else { const [name, perDay, k] = CASES[process.argv[3]];
  const l = Array.from({ length: N }, (_, i) => run(i * 97 + 5, perDay, k));
  console.log(name + ': ' + Object.keys(goals).map(q => { const a = l.map(o => o[q] || 999).sort((a, b) => a - b), f = p => { const v = a[Math.floor((N - 1) * p)]; return v > DAYS ? DAYS + '+' : v; }; return `${q} วันที่ ${f(.5)} (${f(0)}-${f(.95)})`; }).join(' | '));
}
