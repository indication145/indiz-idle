// จำลองสมดุลอารีน่า: node tests/arena-balance.js [จำนวนครั้ง] [ดาว] [team|bot]  -> เวลาต่อครั้ง อัตราชนะรายตัว และความยากของคู่ซ้อมแต่ละคะแนน
const { DATA } = require('../game/core.js'), { Arena, bot } = require('../game/arena.js');
const snap = (team, star = 1) => ({ name: 'x', pts: 1000, team, heroes: Object.fromEntries(team.map(id => [id, { star }])), runes: [] });
const { Game } = require('../game/core.js'), g = new Game(null), ids = Object.keys(DATA.heroes), N = +process.argv[2] || 3000; let x = 7; const rnd = () => (x = x * 16807 % 2147483647) / 2147483647;
const pickTeam = () => { const l = []; while (l.length < 4) { const id = ids[Math.floor(rnd() * ids.length)]; if (!l.includes(id)) l.push(id); } return g.lineUp(l); };
if (process.argv[4] !== 'bot') {
const w = {}, n = {}, T = []; let first = 0, over = 0;
for (let i = 0; i < N; i++) { const a = pickTeam(), b = pickTeam(), f = new Arena(snap(a, +process.argv[3] || 1), snap(b, +process.argv[3] || 1), i * 31 + 5), r = f.run(); first += r; T.push(f.t); over += f.t >= DATA.arena.limit; for (const [t, v] of [[a, r], [b, !r]]) for (const id of t) { n[id] = (n[id] || 0) + 1; w[id] = (w[id] || 0) + v; } }
T.sort((a, b) => a - b); console.log(`เวลา กลาง ${T[N >> 1].toFixed(0)} วิ (${T[N * .05 | 0].toFixed(0)}-${T[N * .95 | 0].toFixed(0)}) หมดเวลา ${over} ครั้ง ฝ่ายบุกชนะ ${(first / N * 100).toFixed(0)}%`);
console.log(ids.sort((a, b) => w[b] / n[b] - w[a] / n[a]).map(id => `${id} ${(w[id] / n[id] * 100).toFixed(0)}%`).join('  '));
}
if (process.argv[4] !== 'team') for (const star of [1, 3, 6, 10]) console.log(`ทีมดาว ${star} ไม่มีรูน ชนะคู่ซ้อม: ` + [800, 900, 1000, 1100, 1200, 1300, 1400, 1600].map(p => { let k = 0; for (let i = 0; i < 100; i++) k += new Arena(snap(pickTeam(), star), bot(p, i * 77 + 3), i).run(); return `${p}=${k}%`; }).join(' '));
