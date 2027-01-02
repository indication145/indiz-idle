// วันที่ได้ดาวแดงดวงแรกถ้าไม่เติมเงิน ค่าอ้างอิงอยู่ใน CLAUDE.md (เป้าหมายสมดุล)   node tests/red.js [จำนวนผู้เล่นจำลอง]
// สุ่มตู้รวม (ตู้อื่น: BANNER=up_achilles HERO=achilles) แต่ละแบบรันขนานกัน  ลองอัตราอื่น: RATES=8,32,30,30 node tests/red.js
// ใช้ของได้คุ้มที่สุดเสมอ (ทุ่มให้ฮีโร่ตัวเดียว รวมตัวช่วยธาตุเดียวกันทั้งหมด) ผู้เล่นจริงจึงช้ากว่านี้
// จำนวนครั้งที่สุ่มและด่านต่อวันมาจาก node tests/gems.js 60 60 ถ้าแก้รายได้เพชรต้องรันแล้วใส่เลขใหม่
const { Game, DATA } = require('../game/core.js'), N = +process.argv[2] || 200, DAYS = 150;
if (process.env.RATES) { const r = process.env.RATES.split(',').map(Number); Object.keys(DATA.pull.rates).forEach((k, i) => DATA.pull.rates[k] = r[i]); if (r[4]) DATA.pull.ssr = r[4]; }
if (process.env.STAR) for (const [k, v] of Object.entries(JSON.parse(process.env.STAR))) Object.assign(DATA.starUp[k], v); // ลองราคาอื่น: STAR='{"red":{"slot":[...]}}' ดูตัวเดียว: HERO=chandra เฉพาะระดับ: RARE=SSR
const PULLS = [[0, 0], [1, 95], [2, 157], [3, 187], [5, 235], [7, 344], [10, 411], [14, 558], [21, 769], [30, 1056], [60, 1967], [90, 2778], [150, 4464]], BEST = [[0, 1], [1, 45], [2, 83], [3, 106], [5, 143], [7, 158], [10, 188], [14, 225], [21, 263], [30, 286], [60, 391], [90, 434], [150, 590]];
const TOWER = [[0, 0], [1, 9], [2, 20], [3, 25], [5, 33], [7, 38], [10, 44], [14, 49], [21, 50], [30, 57], [60, 76], [90, 84], [151, 90]]; // ชั้นหอคอยที่ถึง (จาก gems.js) ได้หินอเวคทุก 10 ชั้น หินธาตุคละธาตุจึงไม่นับ
const at = (t, d) => { const i = Math.max(1, t.findIndex(r => r[0] >= d)), [a, b] = [t[i - 1], t[i]]; return a[1] + (b[1] - a[1]) * (d - a[0]) / (b[0] - a[0]); };
const TOP = DATA.dungeon.floors.length; // ระดับสูงสุดของดันเจี้ยน
const P = DATA.starUp.purple, R = DATA.starUp.red, D = DATA.dungeon, H = DATA.heroes, avg = 1 + D.bonus, S = DATA.arena.shop.soul;
const steps = [...P.slot, ...R.slot].map(p => [p]), cut = (l, n) => l.slice(0, Math.max(0, n)).reduce((a, x) => a + x, 0), goals = { 'ม่วง 1': 1, 'ม่วง 3': 3, 'ม่วง 6': 6, 'แดง 1': 7, 'แดง 6': 12 };
const forced = (h, n) => [...(P.own?.[H[h].rare] || Array(6).fill(0)), ...(R.own?.[H[h].rare] || [])].slice(0, n).reduce((a, x) => a + x, 0); // ตัวซ้ำของตัวเองที่บังคับใช้ถึงดาวนั้น
// ดันธาตุตกตัวละคร: C = ตัวต่อรอบ, SHARE = โอกาสตามระดับ, VAL = หินเฉลี่ยเมื่อย่อย 1 ตัว (คิดจากดันไฟ)
const SHARE = new Game(null).dropHeroes('m_fire', TOP), C = D.heroN(TOP), VAL = Object.entries(SHARE).reduce((a, [q, v]) => a + v.p / 100 * DATA.melt[q], 0);
const sum = (n, j) => steps.slice(0, n).reduce((a, q) => a + q[j], 0);
function run(seed, perDay, k) {
  let x = seed; const g = new Game(null, () => (x = x * 16807 % 2147483647) / 2147483647), out = {}, dup = {}; g.s.gems = 1e9;
  let gift = 0, stone = 0, power = 0, bank = perDay ? D.keyCap : 0; if (process.env.BANNER) { if (process.env.BANNER === 'up_theia') DATA.banners.up_theia = { name: '', up: 'theia', mul: 2, ssr: ['theia', 'suriyan', 'selene', 'tharawadi', 'lycaon'] }; g.setBanner(process.env.BANNER); } // รอบฟาร์มสะสม หน่วย = รอบของระดับสูงสุด, bank = กุญแจเต็มถังที่ได้ตั้งแต่เปิดดันเจี้ยน
  const more = process.env.PLUS ? DATA.plus.ticket + DATA.premium.daily / DATA.pull.cost1 : 0; if (more && perDay) perDay += DATA.plus.keys; // PLUS=1 คนที่มีพรีเมียม+ ตลอด
  for (let d = 1; d <= DAYS; d++) {
    while (g.s.pulls < Math.floor(at(PULLS, d) * k + more * d)) for (const r of g.pull(1, 'x')) if (!r.isNew) dup[r.id] = (dup[r.id] || 0) + 1;
    { const m = g.claimMile(g.s.banner); if (m) dup[m.id] = (dup[m.id] || 0) + m.n - (m.isNew ? 1 : 0); } // ภารกิจของตู้เรทอัพ
    const ci = process.env.CHECK === '0' ? {} : DATA.checkin[(d - 1) % DATA.checkin.length]; if (ci.hero) { const r = g.giveHero(ci.hero); if (!r.isNew) dup[r.id] = (dup[r.id] || 0) + 1; } gift += (ci.card || 0) / 4; if (ci.mat) power += (ci.mat.soul || 0) / D.soul(TOP), stone += ci.mat.fire || 0; // เช็คอิน: ฮีโร่ ภูตธาตุ หิน
    const fl = D.floors.filter(f => f.lv <= at(BEST, d) * .8).length; power += fl ? (perDay + bank) * avg * D.soul(fl) / D.soul(TOP) : 0; if (fl) bank = 0;
    if (perDay && fl) power += S.max * S.n / D.soul(TOP) / 7; // หินอเวคจากร้านอารีน่า ซื้อครบทุกสัปดาห์ (สู้วันละราว 6 ครั้งขึ้นไป)
    if (perDay && fl && process.env.RAID !== '0') { const l = [...DATA.raid.mine.slice(0, d < 30 ? 4 : 5), ...DATA.raid.team], q = k => l.reduce((a, p) => a + (p[k] || 0), 0); power += q('soul') / D.soul(TOP) / 7; stone += q('seal') / 28; } if (fl && process.env.MAZE !== '0') power += DATA.maze.prize.flat().reduce((a, p) => a + (p.mat?.soul || 0), 0) / D.soul(TOP) / 7; /* เขาวงกต (ปิด: MAZE=0) */ // บอสโลก รับครบทุกสัปดาห์ หินธาตุตรงธาตุ 1 ใน 4 สัปดาห์ (ปิด: RAID=0)
    power += (Math.floor(at(TOWER, d) / 10) - Math.floor(at(TOWER, d - 1) / 10)) * DATA.tower.prize(10).soul / D.soul(TOP);
    for (const [name, n] of Object.entries(goals)) if (!out[name]) for (const h of process.env.HERO ? [process.env.HERO] : g.owned().filter(q => !process.env.RARE || H[q].rare === process.env.RARE)) {
      const own = (dup[h] || 0) - 2, share = SHARE[H[h].rare] ? SHARE[H[h].rare].p / 100 / SHARE[H[h].rare].ids.length : 0, B = sum(n, 0); if (own < forced(h, n) && !share) continue; // เหลือง 4 > 6 ใช้ตัวเดียวกัน 2 ตัว
      const pool = own + gift + g.owned().reduce((a, q) => a + (q !== h && H[q].kind === H[h].kind && DATA.helper.includes(H[q].rare) ? dup[q] || 0 : 0), 0); // ตัวที่เหลือจากช่องย่อยเป็นหินธาตุ (ราคาเฉลี่ยของที่ดรอป) SSR ตัวอื่นที่เกินดาวเหลือง = หินอเวค
      const seal = cut(P.n, n), soul = cut(R.n, n - 6), ssr = g.owned().reduce((a, q) => a + (q !== h && H[q].rare === 'SSR' ? Math.max(0, (dup[q] || 0) - 2) : 0), 0);
      const el = Math.max(0, (B - pool) / C, (seal - stone - (pool - B) * VAL) / (C * VAL), share ? (forced(h, n) - own) / (share * C) : 0), so = Math.max(0, soul - ssr * DATA.melt.SSR) / D.soul(TOP); // รอบดันธาตุและแท่นอเวคที่ต้องลง
      if (el + so <= power) { out[name] = d; break; }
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
