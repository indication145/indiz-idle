// จำลองดันเจี้ยนพิเศษ: node tests/soul-balance.js [เลเวลฮีโร่] [รูนรวม 0-1] [รอบ]   ตัวเลข = % ที่ชนะ
// เลเวลอ้างอิงจาก tests/gems.js 60: วันที่ 7 14 21 = 310 420 490 (ด่าน 200 260 300)  ลองค่าอื่น: HP= ATK= (duel ของบอส)
// เกณฑ์เดิมตอนความยาก 300 (ตอนนี้ 400 ดู CLAUDE.md) (วันที่ 14-21): น้ำเงินครบม่วง 1 ผ่าน, ขาดตัวดาเมจต้องม่วง 6, ไม่มีน้ำเงินม่วง 6 พอผ่าน
const C = require('../game/core.js'), { Game, DATA } = C, ID = process.env.SOUL || Object.keys(DATA.souls.list)[0], S = DATA.souls.list[ID];
const LV = +process.argv[2] || 420, RUNE = +(process.argv[3] ?? .3), N = +process.argv[4] || 20;
if (process.env.HP) S.duel.hp = +process.env.HP; if (process.env.ATK) S.duel.atk = +process.env.ATK;
C.clock = () => Date.parse('2027-01-05T05:00:00Z'); S.start = { 1: '2027-01-01' };
const PAL = process.env.PAL && process.env.PAL.split(':'); // ฮีโร่ที่ยืมเพื่อนมา: PAL=proteus:600:15 (id เลเวล ดาว)
const REL = [[90, [4, 7, 7, 7, 0]], [185, [9, 23, 15, 14, 6]], [325, [10, 24, 16, 15, 8]], [480, [12, 36, 19, 20, 20]]], best = Math.round(LV / 1.6); // ระดับสมบัติของผู้เล่นจริงที่ด่านนั้น
const relics = () => { let i = REL.findIndex(r => r[0] >= best); if (i < 1) i = i ? REL.length - 1 : 1; const [a, x] = REL[i - 1], [b, y] = REL[i], k = (best - a) / (b - a); return Object.fromEntries(['bell', 'fang', 'lotus', 'sword', 'phoenix'].map((n, j) => [n, Math.max(0, Math.round(x[j] + (y[j] - x[j]) * k))])); };
function fight(team, star, seed) {
  let x = seed * 7919 + 1; const g = new Game({ ...C.newSave(), eco: 2, best, stage: best, push: false, relics: relics(), heroes: Object.fromEntries(team.map(id => [id, { lv: LV, star, dup: 0 }])), team, teams: [team, [], []] }, () => (x = x * 16807 % 2147483647) / 2147483647);
  const rs = g.runeStat.bind(g); g.runeStat = id => g.isAlly(id) ? rs(id) : ({ ...rs(id), atk: RUNE, hp: RUNE, crit: RUNE / 3, cdmg: RUNE }); if (!g.enterDungeon(ID, 1, 0, PAL && !team.includes(PAL[0]) ? { who: 'aaaaaaaa', id: PAL[0], lv: +PAL[1], star: +PAL[2] } : null)) throw new Error('เข้าไม่ได้');
  for (let i = 0; i < 24000; i++) { g.tick(.05); for (const e of g.ev) { if (e.type === 'loot') return [1, '']; if (e.type === 'fail') return [0, e.why + ' คลื่น ' + (g.wave + 1)]; } g.ev.length = 0; } return [0, 'ค้าง'];
}
const TEAMS = { s_circe: [['น้ำเงินครบ', ['tharawadi', 'triton', 'proteus', 'thetis']], ['น้ำเงินครบ N R SR', ['hypnos', 'triton', 'glaucus', 'proteus']], ['ขาดตัวดาเมจ', ['tharawadi', 'hypnos', 'glaucus', 'thetis']], ['ไม่มีน้ำเงิน', ['hephaestus', 'suriyan', 'lycaon', 'selene']], ['ไม่มีน้ำเงิน ไม่มี SSR', ['pan', 'chandra', 'eos', 'chloris']], ['มีตัวแดง', ['pan', 'orion', 'atalanta', 'chloris']]],
  s_heracles: [['น้ำเงินครบ', ['prometheus', 'suriyan', 'medea', 'theia']], ['น้ำเงินครบ N R SR', ['hephaestus', 'hestia', 'medea', 'eos']], ['ขาดตัวดาเมจ', ['prometheus', 'hypnos', 'hephaestus', 'eos']], ['ไม่มีน้ำเงิน', ['achilles', 'tharawadi', 'lycaon', 'selene']], ['ไม่มีน้ำเงิน ไม่มี SSR', ['pan', 'chandra', 'proteus', 'chloris']], ['มีตัวแดง', ['atlas', 'artemis', 'suriyan', 'chloris']]] }[ID] || [];
console.log(`เลเวล ${LV} รูน ${RUNE} บอส hp ${S.duel.hp} atk ${S.duel.atk}`);
for (const [n, t] of TEAMS) console.log('  ' + n.padEnd(24), [['ม่วง1', 4], ['ม่วง6', 9], ['แดง1', 10], ['แดง6', 15]].map(([k, st]) => { let w = 0; const why = {}; for (let i = 1; i <= N; i++) { const [ok, y] = fight(t, st, i); w += ok; if (!ok) why[y] = (why[y] || 0) + 1; } const m = Object.entries(why).sort((a, b) => b[1] - a[1])[0]; return `${k} ${Math.round(w / N * 100)}%${m ? ` (${m[0]})` : ''}`; }).join(' | '));
