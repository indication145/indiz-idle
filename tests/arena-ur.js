// จูน DATA.arena.tune เฉพาะฮีโร่ UR โดยไม่แตะค่าตัวอื่น: node tests/arena-ur.js (ราว 40 วินาที) เป้า = ชนะ 55% เมื่อดาวเท่ากัน
// จูนฮีโร่ที่ยังไม่เปิดตัว (DATA.soon): node tests/arena-ur.js heracles .53  (SSR .53 SR .505 R .485 N .475 แบบเดียวกับ arena-tune.js)
const { fork } = require('child_process'), { DATA, Game } = require('../game/core.js'), { Arena } = require('../game/arena.js'), ids = Object.keys(DATA.heroes), g = new Game(null);
if (process.argv[2] === 'w') process.on('message', ({ id, star, tune, seed, ms }) => {
  DATA.arena.tune[id] = tune; let x = seed, n = 0, w = 0; const rnd = () => (x = x * 16807 % 2147483647) / 2147483647, end = Date.now() + ms;
  const pick = l => { while (l.length < 4) { const i = ids[Math.floor(rnd() * ids.length)]; if (!l.includes(i)) l.push(i); } return g.lineUp(l); }, snap = t => ({ name: 'x', pts: 1000, team: t, heroes: Object.fromEntries(t.map(i => [i, { star }])), runes: [] });
  while (Date.now() < end) { const a = snap(pick([id])), b = snap(pick([])), me = n++ % 2, r = new Arena(me ? b : a, me ? a : b, n * 31 + seed).run(); w += me ? !r : r; } process.send({ n, w });
}); else (async () => {
  const ws = [0, 1, 2, 3].map(() => fork(__filename, ['w'])), stars = [1, 12];
  for (const id of process.argv[2] ? [process.argv[2]] : Object.keys(DATA.ur)) { const t = DATA.arena.tune[id].slice(), run = (k, ms) => Promise.all(ws.map((w, j) => new Promise(r => { w.once('message', r); w.send({ id, star: stars[j % 2], tune: t, seed: 1000 + k * 97 + j * 13, ms }); }))).then(l => [0, 1].map(z => ({ n: l[z].n + l[z + 2].n, w: (l[z].w + l[z + 2].w) / (l[z].n + l[z + 2].n) })));
    for (let k = 0; k < 7; k++) (await run(k, 3500)).forEach((r, z) => { t[z] *= Math.exp(((+process.argv[3] || .55) - r.w) * (k < 3 ? 1.6 : .7)); }); t.forEach((v, z) => { t[z] = +v.toFixed(2); });
    console.log(id, JSON.stringify(t), (await run(50, 12000)).map(r => (r.w * 100).toFixed(1) + '% (' + r.n + ' ไฟต์)').join(' ')); } ws.forEach(w => w.kill());
})();
