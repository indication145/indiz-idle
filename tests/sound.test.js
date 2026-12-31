// เสียงอัลติ: ครบทุกท่า ทุกธาตุ และเสียงกระแทกตรงกับดาเมจ  node --test tests/sound.test.js
const { test } = require('node:test'), A = require('node:assert'), fs = require('fs'), path = require('path'), { DATA } = require('../game/core.js'), Sound = require('../game/sound.js');
// context ปลอม: จดเวลาเริ่มและเวลาหยุดของทุกเสียง และเช็กค่าที่เบราว์เซอร์จริงจะไม่ยอมรับ
const fake = () => {
  const log = [], ok = (v, w) => A.ok(Number.isFinite(v), w), P = () => ({ value: 0, setValueAtTime(v, t) { ok(v, 'ค่า'); ok(t, 'เวลา'); A.ok(t >= 0); }, exponentialRampToValueAtTime(v, t) { A.ok(v > 0, 'ค่าไต่ต้องมากกว่า 0'); ok(t, 'เวลา'); A.ok(t >= 0); } });
  const node = () => ({ gain: P(), frequency: P(), detune: P(), playbackRate: P(), Q: P(), threshold: P(), ratio: P(), attack: P(), release: P(), connect: n => n, start(t) { A.ok(t >= 0); this.a = t; if (this.playbackRate.value) log.push([t, t + 1]); }, stop(t) { A.ok(t > this.a); log.push([this.a, t]); } });
  return { log, sampleRate: 800, currentTime: 0, destination: node(), createGain: node, createOscillator: node, createBiquadFilter: node, createBufferSource: node, createConvolver: node, createDynamicsCompressor: node, createBuffer: (c, n) => ({ getChannelData: () => new Float32Array(n) }) };
};
test('ทุกฮีโร่มีเสียงท่าและดนตรีของธาตุ ทั้งก่อนและหลังอเวค', () => {
  for (const [id, h] of Object.entries(DATA.heroes)) { const u = h.skills.ult; A.ok(Sound.HIT[u.look], id); A.ok(Sound.MUSIC[h.kind], id);
    for (const awake of [false, true]) for (const rate of [1, 1.5, 2]) { const c = fake(), n = awake && u.awake.n || u.n, k = Sound.score(c, { look: u.look, awake, n }, h.kind, .5, { rate, at: 0 }); A.ok(c.log.length > 8, id); A.ok(c.log.length < 260, `${id} ${c.log.length}`); A.ok(k.end < 4.5, `${id} ${k.end}`); A.ok(c.log.some(l => Math.abs(l[0] - .5 / rate) < 1e-6), `${id} ต้องมีเสียงเริ่มตรงจังหวะดาเมจ`); } }
});
test('มีเสียงจริงจาก sfx.js: ทุกชื่อที่เรียกมีไฟล์ ใช้ได้ทุกท่า และไฟล์ไม่ใหญ่เกิน', () => {
  const src = fs.readFileSync(path.join(__dirname, '../game/sound.js'), 'utf8'), { SFX } = require('../game/sfx.js'); for (const m of src.matchAll(/clip\([^']*'([a-z]+\d?)'(?! \+)/g)) A.ok(SFX[m[1]] || SFX[m[1] + 1], m[1]);
  A.ok(fs.statSync(path.join(__dirname, '../game/sfx.js')).size < 1.1e6); globalThis.SFX = SFX;
  try { for (const h of Object.values(DATA.heroes)) for (const awake of [false, true]) { const c = fake(), u = h.skills.ult; Sound.score(c, { look: u.look, awake, n: awake && u.awake.n || u.n }, h.kind, .5, { rate: 1.5, at: 0 }); A.ok(c.log.some(l => Math.abs(l[0] - .5 / 1.5) < 1e-6)); } } finally { delete globalThis.SFX; }
});
test('โจมตีปกติ: ทุกรอยอาวุธมีกลุ่มเสียง สั้น ตีรัวแล้วไม่ดังถี่เกิน และดาเมจที่ไม่ใช่โจมตีปกติเงียบ', () => {
  const src = fs.readFileSync(path.join(__dirname, '../game/hit.js'), 'utf8'), shapes = new Set([...src.match(/const WEAPON = \{([\s\S]*?)\};/)[1].matchAll(/: '([a-z]+)'/g)].map(m => m[1])), { HITSFX } = require('../game/hit_sfx.js'); A.ok(shapes.size > 12);
  for (const s of shapes) A.ok(['blade', 'heavy', 'pierce', 'magic'].includes(Sound.TAP[s]), s); for (const [k, [r, b]] of Object.entries(HITSFX)) A.ok(b.length * 3 / 8 / r < .6, k); A.ok(fs.statSync(path.join(__dirname, '../game/hit_sfx.js')).size < 4e5);
  const { DATA } = require('../game/core.js'), who = [...src.match(/const WEAPON = \{([\s\S]*?)\};/)[1].matchAll(/(\w+): '([a-z]+)'/g)]; for (const [, id, s] of who) if (Sound.TAP[s] === 'magic' && DATA.heroes[id].kind !== 'fire') A.ok(HITSFX[id], id + ' เสียงกลุ่มเวทเป็นเสียงไฟ ธาตุอื่นต้องมีเสียงของตัวเอง'); for (const k of Object.keys(HITSFX)) A.ok(['blade', 'heavy', 'pierce', 'magic'].includes(k) || DATA.heroes[k], k);
  A.ok(fs.readFileSync(path.join(__dirname, '../game/index.html'), 'utf8').includes('src="hit_sfx.js"')); A.match(fs.readFileSync(path.join(__dirname, '../game/ui.js'), 'utf8'), /if \(SNDON\.hit && game\.s\.sound && e\.by && !document\.hidden && /);
  let when = 0; const log = [], node = () => ({ playbackRate: { value: 1 }, gain: { value: 0 }, connect: n => n, start(t) { when = t; log.push(this.playbackRate.value); } }), c = { state: 'running', currentTime: 1, createGain: node, createBufferSource: node, createBuffer: (a, n) => ({ getChannelData: () => new Float32Array(n) }) };
  const f = path.join(__dirname, '../game/sound.js'), had = globalThis.window; globalThis.AudioContext = function () { return c; }; globalThis.window = globalThis; globalThis.HITSFX = HITSFX; delete require.cache[f]; const S = require(f), ring = (...s) => { log.length = 0; for (const x of s) S.hit(x); return log.length; };
  try {
    A.equal(ring('slash', 'claw', 'slash'), 1, 'โดนหลายตัวพร้อมกันดังครั้งเดียว'); A.equal(ring('arrow', 'smash'), 2, 'คนละกลุ่มดังได้'); c.currentTime = 1.1; A.equal(ring('slash'), 0); c.currentTime = 1.2; A.equal(ring('slash'), 1); A.ok(log[0] >= .94 && log[0] <= 1.07);
    for (const wait of [.16, .08, .053]) { c.currentTime += 3; A.equal(ring('slash'), 1); const t = c.currentTime; c.currentTime += wait; log.length = 0; S.hit('slash', true); S.hit('claw', true); A.equal(log.length, 1, 'ตีซ้ำโดนหลายตัวดังครั้งเดียว'); A.ok(log[0] > 1.05); A.ok(Math.abs(when - Math.max(t + S.AGAIN[2], c.currentTime)) < 1e-9, `ตีซ้ำต้องได้ยินแยกจากครั้งแรก ${wait}`); }
    c.currentTime += 3; log.length = 0; S.hit('light', false, 'selene'); S.hit('light', false, 'asteria'); S.hit('light', false, 'selene'); A.equal(log.length, 2, 'ฮีโร่ที่มีเสียงของตัวเองแยกเสียงกัน'); S.hit('light', false, 'eos'); A.equal(log.length, 3, 'ไม่มีเสียงของตัวเองใช้เสียงกลุ่ม'); S.hit('light', true, 'selene'); A.equal(log.length, 4, 'ตีซ้ำใช้เสียงของตัวเอง');
    c.currentTime = 90; A.equal(ring('', undefined, 'ไม่มี'), 0); let n = 0; for (let i = 0; i < 100; i++) { c.currentTime = 100 + i / 100; n += ring(...shapes); } A.ok(n <= 24, `1 วินาที ${n}`); c.currentTime = 140; A.deepEqual(['slash', 'smash', 'arrow', 'magic'].map(x => { c.currentTime++; return ring(x); }), [1, 1, 1, 1], 'มีเสียงครบทุกกลุ่ม'); A.equal(S.kill, undefined, 'ศัตรูล้มไม่มีเสียง (ผู้ใช้กำหนด)');
  } finally { delete require.cache[f]; delete globalThis.AudioContext; delete globalThis.HITSFX; delete globalThis.Sound; if (had) globalThis.window = had; else delete globalThis.window; }
});
test('ตีซ้ำ: ครั้งที่สองบอกเสียงว่าเป็นตีซ้ำ ทั้งตีใกล้และตีไกล ครั้งแรกไม่บอก', () => {
  for (const id of ['artemis', 'circe']) { const { Game, newSave } = require('../game/core.js'), s = newSave(); s.heroes = { [id]: { lv: 1, star: 1, dup: 0 } }; const g = new Game(s); g.setTeam([id]); const ev = [], old = g.emit.bind(g); g.emit = (t, e) => { if (t === 'dmg') ev.push(e); old(t, e); };
    for (let i = 0; i < 400 && !(g.phase === 'fight' && g.nearest()); i++) g.tick(.05); const m = g.nearest(); m.hp = m.max = 1e12; const hit = a => { ev.length = 0; g.shots = []; g.swing(g.units[0], m, 1, a); for (const p of g.shots) g.landShot(p); g.shots = []; return ev.map(e => e.again); }; const a = hit(false), b = hit(true); A.ok(a.length && a.every(x => x === false), id); A.ok(b.length && b.every(x => x === true), id); A.equal(g.again, false); }
});
test('เปิดเฉพาะส่วนที่ผู้ใช้เลือกแล้ว ส่วนอื่นปิดจนกว่าผู้ใช้จะ approve และทุกที่ที่เรียกต้องผ่านสวิตช์ของส่วนนั้น', () => {
  const s = fs.readFileSync(path.join(__dirname, '../game/ui.js'), 'utf8'), n = x => s.split(x).length - 1; A.match(s, /const SNDON = \{ ui: true, gacha: true, battle: true, fx: false, hit: true, ult: true, music: true \}/);
  A.equal(n('Sound.hit('), n('if (SNDON.hit && ')); A.equal(n('Sound.ult('), n('if (SNDON.ult && ')); A.equal(n('createOscillator'), 1); A.match(s, /const beep = [^\n]*\n\s*if \(!SNDON\.fx \|\| /); A.equal(n('Sound.ctx('), 2); A.equal(n('Sound.ui('), 1); A.ok(s.includes('if (SNDON.ui && game.s.sound')); A.match(s, /const bgm = \(\) => \{ if \(!SNDON\.music\) return;/);
  for (const f of ['arena_ui.js', 'raid_ui.js', 'summon.js']) A.ok(!/AudioContext|Sound\.|new Audio/.test(fs.readFileSync(path.join(__dirname, '../game', f), 'utf8')), f);
  A.ok(!fs.readFileSync(path.join(__dirname, '../game/index.html'), 'utf8').includes('"sfx.js'), 'เสียงอัลติเดิมไม่ใช้แล้ว ไม่ต้องให้ผู้เล่นโหลด');
});
test('อัลติรายฮีโร่: ระเบิดตรงกับดาเมจทุกความเร็ว ครบทุกครั้งที่โดน จังหวะตรงกับภาพและที่ผู้ใช้ฟัง ตัวที่ยังไม่มีไฟล์เงียบ', () => {
  const at = f => path.join(__dirname, '../game', f), { ULTSFX } = require('../game/ult_sfx.js'), rows = require('../game/admin/sounds.js').PARTS.find(p => p.id === 'ult').rows, aw = fs.readFileSync(at('awake.js'), 'utf8'), hitAt = eval(aw.match(/const hitAt = (.*);/)[1]);
  A.ok(fs.readFileSync(at('index.html'), 'utf8').includes('src="ult_sfx.js" async')); A.ok(fs.statSync(at('ult_sfx.js')).size < 3e6); A.deepEqual(Object.keys(ULTSFX).sort(), rows.filter(r => r.now).map(r => r.id.slice(4)).sort());
  const log = [], P = () => ({ value: 1, setValueAtTime(v, t) { A.ok(t >= 0 && v >= 0); }, linearRampToValueAtTime(v, t) { A.ok(t >= 0); }, cancelScheduledValues() {} }), node = () => ({ playbackRate: P(), gain: P(), connect: n => n, start(t, from) { A.ok(t >= c.currentTime - 1e-9 && from >= 0 && from < this.buffer.duration); log.push([t - c.currentTime, from]); }, stop() {} }), c = { state: 'running', currentTime: 10, createGain: node, createBufferSource: node, createBuffer: (a, n, r) => ({ duration: n / r, getChannelData: () => new Float32Array(n) }) };
  const f = at('sound.js'), had = globalThis.window; globalThis.AudioContext = function () { return c; }; globalThis.window = globalThis; globalThis.ULTSFX = ULTSFX; delete require.cache[f]; const S = require(f), near = (a, b, w) => A.ok(Math.abs(a - b) < 1e-6, `${w} ${a} ${b}`);
  globalThis.ULTSFX = Object.fromEntries(rows.map(r => [r.id.slice(4), ULTSFX[r.id.slice(4)] || ULTSFX.circe])); // แถวที่ยังรอผู้ใช้เลือก ใช้เสียงแทนเพื่อตรวจจังหวะ
  try {
    for (const r of rows) { const id = r.id.slice(4), u = DATA.heroes[id].skills.ult, gap = S.ULTGAP[u.look] || 0; A.equal(r.cut, .6); A.deepEqual(r.hits, [gap ? u.n : 1, gap], id); if (gap) near(hitAt({ look: u.look, n: 3 }) - hitAt({ look: u.look, n: 2 }), gap, id);
      for (const n of [u.n, u.awake.n || u.n]) for (const rate of [1, 1.5, 2]) { c.currentTime += 9; log.length = 0; const e = { id, look: u.look, n }, T = hitAt(e); S.ult(e, T, { rate }); const [lead, ...hit] = log; A.equal(hit.length, gap ? n : 1, id); near(hit.at(-1)[0], T / rate, id); near(hit[0][0], (T - (hit.length - 1) * gap) / rate, id); for (const h of hit) A.equal(h[1], .6); near(lead[0] + .6 - lead[1], hit[0][0], 'รวมพลังจบตรงระเบิดพอดี'); } }
    globalThis.ULTSFX = ULTSFX; c.currentTime += 9; log.length = 0; for (const id of Object.keys(DATA.heroes).filter(id => !ULTSFX[id])) S.ult({ id, look: 'slash' }, .5); A.equal(log.length, 0); for (let i = 0; i < 9; i++) S.ult({ id: 'circe', look: 'inferno' }, .5); A.equal(log.length, 8, 'ดังพร้อมกันไม่เกิน 4 ท่า'); S.stop();
  } finally { delete require.cache[f]; delete globalThis.AudioContext; delete globalThis.ULTSFX; delete globalThis.Sound; if (had) globalThis.window = had; else delete globalThis.window; }
});
test('เสียงปุ่ม: มีไฟล์ครบ อัปเลเวลใช้เสียงรับรางวัล กดครั้งเดียวดังเสียงเดียวที่สำคัญสุด และเปิดปิดได้', async () => {
  const { UISFX } = require('../game/ui_sfx.js'), ui = fs.readFileSync(path.join(__dirname, '../game/ui.js'), 'utf8'); A.deepEqual(Object.keys(UISFX), ['tap', 'open', 'reward', 'win', 'fail']);
  A.ok(fs.statSync(path.join(__dirname, '../game/ui_sfx.js')).size < 4e5); for (const m of ui.matchAll(/uiSnd\('([a-z]+)'\)/g)) A.ok(UISFX[m[1]] || m[1] === 'level', m[1]); A.ok(fs.readFileSync(path.join(__dirname, '../game/index.html'), 'utf8').includes('src="ui_sfx.js"'));
  const got = [], f = path.join(__dirname, '../game/sound.js'), node = () => ({ gain: { value: 0, setValueAtTime() {}, linearRampToValueAtTime() {} }, connect: n => n, start() { got.push(this.buffer.n); }, stop() {} });
  const c = { state: 'running', currentTime: 1, createGain: node, createBufferSource: node, createBuffer: (a, n) => ({ n, getChannelData: () => new Float32Array(n) }) }, len = k => Buffer.from(UISFX[k][1], 'base64').length / 2, had = globalThis.window;
  globalThis.AudioContext = function () { return c; }; globalThis.window = globalThis; globalThis.UISFX = UISFX; delete require.cache[f]; const S = require(f), wait = () => new Promise(r => setTimeout(r, 15));
  try {
    S.ui('level'); S.ui('tap'); await wait(); A.deepEqual(got, [len('reward')]); S.ui('ไม่มี'); await wait(); A.equal(got.length, 1);
    S.ui('level'); await wait(); A.equal(got.length, 1, 'กดค้างอัปรัวไม่ดังถี่เกิน'); c.currentTime = 1.4; S.ui('tap'); S.ui('open'); S.ui('reward'); await wait(); A.deepEqual(got.slice(1), [len('reward')]); S.stop();
  } finally { delete require.cache[f]; delete globalThis.AudioContext; delete globalThis.UISFX; delete globalThis.Sound; if (had) globalThis.window = had; else delete globalThis.window; }
});
test('ความดังรวม: ทุกเสียงผ่านปุ่มเดียวกัน ลากแล้วเปลี่ยนทันที', () => {
  const src = fs.readFileSync(path.join(__dirname, '../game/sound.js'), 'utf8'), ui = fs.readFileSync(path.join(__dirname, '../game/ui.js'), 'utf8'); A.equal(src.split('connect(c.destination)').length, 2, 'ต่อเข้าลำโพงที่ outOf ที่เดียว'); A.ok(!ui.includes('.destination'));
  const c = { state: 'running', createGain: () => ({ gain: { value: 1 }, connect: n => n }) }, f = path.join(__dirname, '../game/sound.js'), had = globalThis.window; globalThis.AudioContext = function () { return c; }; globalThis.window = globalThis; delete require.cache[f]; const S = require(f);
  try { S.ctx(); A.equal(S.out(c).gain.value, 1); A.equal(S.volume(.5), .5); A.equal(S.out(c).gain.value, .25); S.volume(0); A.equal(S.out(c).gain.value, 0); A.equal(S.volume(9), 1); A.equal(S.volume('x'), 0); }
  finally { delete require.cache[f]; delete globalThis.AudioContext; delete globalThis.Sound; if (had) globalThis.window = had; else delete globalThis.window; }
});
test('เสียงอัญเชิญ: รวมแสงซ้อนกันได้แล้วจางเมื่อคริสตัลแตก หางเสียงไม่ขาด ไม่ดังทับเสียงแตะปุ่ม และเปิดสวิตช์ได้เมื่อมีไฟล์', async () => {
  const at = f => path.join(__dirname, '..', f), ui = fs.readFileSync(at('game/ui.js'), 'utf8'), on = ui.includes('gacha: true'), html = fs.readFileSync(at('game/index.html'), 'utf8'); A.equal(on, html.includes('src="gacha_sfx.js"')); A.equal(on, fs.existsSync(at('game/gacha_sfx.js')));
  A.equal(ui.split('Sound.clip(').length - 1, 1); A.ok(ui.includes('if (SNDON[part] && game.s.sound')); const seq = require('../game/admin/sounds.js').PARTS.find(p => p.id === 'gacha').rows[0].seq; A.deepEqual(JSON.parse(ui.match(/gaSnd\('charge', (\[.*?\])/)[1].replace(/\s/g, '')), seq.map(s => s[1]));
  const src = fs.readFileSync(at('game/summon.js'), 'utf8'), [, C, S] = src.match(/CHARGE = (\.\d+), STEP = (\.\d+)/).map(Number); seq.slice(1).forEach((s, i) => A.ok(Math.abs(s[0] - C - S * i) < .001, 'จังหวะเปลี่ยนสีตรงกับที่ผู้ใช้ฟัง'));
  const log = [], one = [1000, Buffer.alloc(8).toString('base64')], f = at('game/sound.js'), had = globalThis.window, node = () => ({ playbackRate: { value: 1 }, gain: { value: 0, setValueAtTime() {}, linearRampToValueAtTime() {} }, connect: n => n, start() { this.id = log.push(['+', this.buffer.k, this.playbackRate.value]); }, stop() { log.push(['-', this.buffer.k]); } });
  const c = { state: 'running', currentTime: 1, createGain: node, createBufferSource: node, createBuffer: (a, n, r) => ({ k: r, getChannelData: () => new Float32Array(n) }) }; globalThis.AudioContext = function () { return c; }; globalThis.window = globalThis; globalThis.UISFX = { tap: [1, one[1]], win: [2, one[1]] }; globalThis.GACHASFX = { charge: [10, one[1]], card: [11, one[1]], sr: [12, one[1]], ssr: [13, one[1]] }; globalThis.BATTLESFX = { boss: [14, one[1]] };
  delete require.cache[f]; const X = require(f), wait = () => new Promise(r => setTimeout(r, 15)), take = () => log.splice(0);
  try {
    X.ui('tap'); X.clip('charge'); X.ui('open'); await wait(); A.deepEqual(take(), [['+', 10, 1]], 'กดอัญเชิญดังแค่เสียงรวมแสง'); X.clip('charge', 1.12); await wait(); A.deepEqual(take(), [['+', 10, 1.12]]);
    X.clip('ssr'); await wait(); A.deepEqual(take(), [['-', 10], ['-', 10], ['+', 13, 1]]); X.clip('card'); X.ui('tap'); await wait(); A.deepEqual(take(), [['+', 11, 1]], 'หางเสียง SSR ดังต่อ'); X.clip('card'); await wait(); A.deepEqual(take(), [['-', 11], ['+', 11, 1]]);
    X.clip('boss'); await wait(); A.deepEqual(take(), [['+', 14, 1]]); X.clip('charge'); X.hush(); A.deepEqual(take().at(-1), ['-', 10]); await wait(); X.ui('tap'); await wait(); A.deepEqual(take(), [['+', 1, 1]], 'ปุ่มอื่นกลับมาดังปกติ'); X.stop();
  } finally { delete require.cache[f]; delete globalThis.AudioContext; delete globalThis.UISFX; delete globalThis.GACHASFX; delete globalThis.BATTLESFX; delete globalThis.Sound; if (had) globalThis.window = had; else delete globalThis.window; }
});
test('เสียงผลการต่อสู้: มีไฟล์ครบ ชื่อไม่ชนกับอัญเชิญ และศัตรูทั่วไปล้มไม่มีเสียง', () => {
  const at = f => path.join(__dirname, '../game', f), { BATTLESFX } = require('../game/battle_sfx.js'), { GACHASFX } = require('../game/gacha_sfx.js'), read = f => fs.readFileSync(at(f), 'utf8'), ui = read('ui.js'); A.deepEqual(Object.keys(BATTLESFX), ['boss', 'win', 'lose']); for (const k of Object.keys(BATTLESFX)) A.ok(!GACHASFX[k]); A.ok(fs.statSync(at('battle_sfx.js')).size < 5e5); A.ok(read('index.html').includes('src="battle_sfx.js" async'));
  A.ok(ui.includes("first: e => { if (tab === 'battle' && game.isBossStage(e.st)) SND.win(); }")); A.ok(ui.includes("if (e.type === 'loot') { if (!quiet) SND.win();")); A.ok(read('arena_ui.js').includes('if (out.win) SND.win(); else SND.lose();')); A.ok(!/\bkill: /.test(ui.match(/const SND = .*/)[0]));
});
test('โหลด sound.js ก่อน ui.js', () => { const s = fs.readFileSync(path.join(__dirname, '../game/index.html'), 'utf8'); A.ok(s.indexOf('src="sound.js"') > 0 && s.indexOf('src="sound.js"') < s.indexOf('src="ui.js"')); });
test('เกมใหม่เริ่มแบบเปิดเสียง 50% คนที่ปิดไว้ยังปิดอยู่', () => {
  const C = require('../game/core.js'); A.equal(C.newSave().sound, true); for (const v of [false, true]) A.equal(C.cleanSave({ ...C.newSave(), sound: v }).sound, v);
  A.match(fs.readFileSync(path.join(__dirname, '../game/ui.js'), 'utf8'), /let vol = 50; try/);
});
test('เสียงอัลติดังเฉพาะเอฟเฟกต์ระดับสูง เสียงตีดังทุกระดับ', () => {
  const src = fs.readFileSync(path.join(__dirname, '../game/ui.js'), 'utf8').match(/^const SND = .*$/m)[0], got = [], View = { level: 2, WEAPON: {}, hitAt: () => 1 };
  const SND = new Function('SNDON', 'View', 'game', 'document', 'tab', 'anim', 'Sound', 'longSnd', 'uiSnd', 'beep', src + '; return SND;')({ hit: true, ult: true }, View, { s: { sound: true } }, { hidden: false }, 'battle', () => 1, { ult: () => got.push('ult'), hit: () => got.push('hit') });
  for (const [lv, want] of [[2, ['ult', 'ult', 'ult', 'hit']], [1, ['hit']], [0, ['hit']]]) { got.length = 0; View.level = lv; SND.skill({}); SND.skill({}, 1); SND.foeult({}); SND.dmg({ by: 'circe' }); A.deepEqual(got, want, 'ระดับ ' + lv); }
});
test('ดนตรี: เพลงตรงกับที่ผู้ใช้เลือก มีครบทุกบท แต่ละเพลงแยกไฟล์ โหลดเมื่อใช้', () => {
  const at = f => path.join(__dirname, '../game', f), ui = fs.readFileSync(at('ui.js'), 'utf8'), C = require('../game/core.js'), rows = require('../game/admin/sounds.js').PARTS.find(p => p.id === 'music').rows, songs = JSON.parse(ui.match(/const SONGS = (\[.*?\])/)[1].replace(/'/g, '"'));
  A.deepEqual(songs.slice().sort(), rows.filter(r => r.now).map(r => r.id.slice(6)).sort(), 'เพลงที่ยังไม่ได้เลือกห้ามอยู่ในเกม'); for (const b of C.DATA.biomes) A.ok(songs.includes(b.id));
  for (const k of songs) { const [b64, loop] = require(at(`mu_${k}.js`)).MUSFX[k]; A.ok(b64.length > 3e5 && b64.length < 8e5, k); A.ok(loop[0] > .05 && loop[1] > 30); } A.deepEqual(fs.readdirSync(at('')).filter(f => /^mu_/.test(f)).sort(), songs.map(k => `mu_${k}.js`).sort()); A.ok(!/src="mu_/.test(fs.readFileSync(at('index.html'), 'utf8')));
  A.ok(rows.every(r => r.vol === +fs.readFileSync(at('sound.js'), 'utf8').match(/MUSVOL = (\.\d+)/)[1]), 'ดังเท่าที่ผู้ใช้ฟัง');
});
test('ดนตรี: เลือกเพลงตามที่อยู่ สนามรบตามบท หน้าอื่นเป็นเพลงเมนู มีเพลงบอสแล้วดังเฉพาะคลื่นบอสและโหมดบอส', () => {
  const src = fs.readFileSync(path.join(__dirname, '../game/ui.js'), 'utf8').match(/^function song\(\) \{[\s\S]*?^\}/m)[0], C = require('../game/core.js');
  const at = (o, boss) => { const g = { wave: 0, dg: null, noHero: () => false, ...C.Game.prototype, isBossStage: C.Game.prototype.isBossStage, biome: C.Game.prototype.biome, s: { stage: 1 }, ...o.g }; return new Function('started', 'tab', 'game', 'arenaUI', 'raidUI', 'DATA', 'SONGS', src + '; return song();')(o.started ?? true, o.tab || 'battle', g, { on: !!o.arena }, { on: !!o.raid }, C.DATA, boss ? ['boss'] : []); };
  A.equal(at({ started: false }), 'menu'); A.equal(at({ tab: 'heroes' }), 'menu'); A.equal(at({ g: { noHero: () => true } }), 'menu'); C.DATA.biomes.forEach((b, i) => { for (const n of [1, 5, 10]) { A.equal(at({ g: { s: { stage: i * 10 + n } } }), b.id); A.equal(at({ g: { s: { stage: 70 + i * 10 + n } } }), b.id); } });
  A.equal(at({ g: { s: { stage: 5 }, wave: 2 } }, true), 'boss'); A.equal(at({ g: { s: { stage: 5 }, wave: 1 } }, true), 'day'); A.equal(at({ g: { s: { stage: 4 }, wave: 2 } }, true), 'day'); A.equal(at({ g: { dg: { id: 'tower', f: 1 } } }, true), 'boss'); A.equal(at({ tab: 'arena', arena: 1 }, true), 'boss'); A.equal(at({ tab: 'raid', raid: 1 }, true), 'boss'); A.equal(at({ tab: 'raid', raid: 1 }), 'day');
});
