// จำลองบอสโลก: node tests/raid-balance.js [รอบ]   ดาเมจเฉลี่ยต่อครั้ง เวลาที่ทีมยืนได้ (เต็ม 90 วิ) และดาเมจต่อสัปดาห์ถ้าตีครบ
// ลองค่าอื่น: R='{"atk":60,"rage":40}' PART=1.3 (คูณส่วนของชีวิตที่โดนทุกท่า)  ทีมอ้างอิงจากเซฟจริงใน CBT 2027-01-02
const C = require('../game/core.js'), { Game, DATA } = C, D = DATA.raid, N = +process.argv[2] || 20; C.clock = () => Date.parse('2027-01-05T05:00:00Z');
if (process.env.R) Object.assign(D, JSON.parse(process.env.R)); if (process.env.PART) for (const q of [D.hit, ...Object.values(D.skills)]) if (q.part) q.part *= +process.env.PART;
const { Raid } = require('../game/raid.js'), { snapOf } = require('../game/arena.js');
const P = [ // ชื่อ, { ฮีโร่: ดาว }, [ดาวรูน, เลขบวก] (ไม่มี = ไม่ใส่รูน), ดาเมจสูงสุดที่ทำได้จริง
  ['ใหม่ 3 วัน', { tharawadi: 3, suriyan: 3, artemis: 3, selene: 2 }, null, '4K'],
  ['วันละ 1 ชม. วันที่ 7', { suriyan: 7, artemis: 5, selene: 4, tharawadi: 5 }, [4, 3], ''],
  ['วันละ 1 ชม. วันที่ 30', { suriyan: 14, artemis: 9, selene: 8, tharawadi: 9 }, [5, 6], ''],
  ['AI ไม้ล้วนดาวแดง 1 ตัว', { pan: 8, atalanta: 15, glaucus: 9, asteria: 9 }, [5, 5], '50-110K'],
  ['หนัก 5 วัน', { suriyan: 13, nyx: 10, artemis: 13, selene: 10 }, [5, 11], '273K'],
  ['หนัก 7 วัน', { tharawadi: 11, suriyan: 13, achilles: 11, asteria: 10 }, [6, 9], '154K'],
  ['แดง 6 รูน +15', { suriyan: 15, nyx: 15, artemis: 15, selene: 15 }, [6, 15], ''],
  ['แดง 6 รูน +15 มีตัวกัน', { pan: 15, circe: 15, artemis: 15, selene: 15 }, [6, 15], ''],
];
const fmt = v => v >= 1e6 ? (v / 1e6).toFixed(2) + 'M' : Math.round(v / 1e3) + 'K';
console.log(`บอส atk ${D.atk} พิโรธวินาทีที่ ${D.rage} (+${D.rageUp}/วิ)`);
for (const [name, h, rune, real] of P) {
  const ids = Object.keys(h); let dmg = 0, top = 0, t = 0, live = 0;
  for (let i = 0; i < N; i++) {
    let x = i * 7919 + 11; const g = new Game({ ...C.newSave(), eco: 2, best: 300, stage: 300, heroes: Object.fromEntries(ids.map(id => [id, { lv: 1, star: h[id], dup: 0 }])), team: ids }, () => (x = x * 16807 % 2147483647) / 2147483647); g.s.gold = 1e15; g.s.runes.stone = 1e9;
    if (rune) for (const id of ids) { const a = g.runeAdvice(id).sets.flatMap(([k, n]) => Array(n).fill(k)); for (let q = 0; q < 18; q++) g.s.runes.list.push(g.newRune(rune[0], a[q % a.length])); g.runeChanged && g.runeChanged(); g.autoEquip(id, true); for (const r of g.s.runes.list.filter(r => r.by === id)) for (let q = 0; q < 400 && r.lv < rune[1]; q++) g.enhance(r.id); g.s.runes.list = g.s.runes.list.filter(r => r.by); }
    const f = new Raid(snapOf(g.s, g.lineUp(ids)), ['fire', 'water', 'leaf', 'moon'][i % 4], i + 1), v = f.run(); dmg += v / N; top = Math.max(top, v); t += f.t / N; live += f.me.up().length ? 1 / N : 0;
  }
  console.log(`  ${name.padEnd(26)} เฉลี่ย ${fmt(dmg).padStart(6)} สูงสุด ${fmt(top).padStart(6)}${real ? ` (จริง ${real})` : ''} | ยืนได้ ${t.toFixed(0)} วิ รอดจนจบ ${Math.round(live * 100)}% | สัปดาห์ละ ${fmt(dmg * 21)}`);
}
