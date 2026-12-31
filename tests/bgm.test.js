// เพลงพื้นหลัง: เลือกเพลงตามฉาก วนถูกช่วง สลับแล้วไม่ซ้อนกัน  node --test tests/bgm.test.js
const { test } = require('node:test'), A = require('node:assert'), fs = require('fs'), path = require('path'), at = f => path.join(__dirname, '../game', f), ui = fs.readFileSync(at('ui.js'), 'utf8');
test('เพลงตรงกับฉาก และหน้าเข้าเกมเล่นต่อจนจบรอบ', () => {
  const src = ui.slice(ui.indexOf('let songEnd = 0;'), ui.indexOf('const bgm = () =>')) + ui.match(/^const bgmStart = .*$/m)[0], FIELD = eval('(' + ui.match(/const FIELD = (\{.*?\});/)[1] + ')'), S = { SNDON: { music: true }, logOff: false, game: { s: { sound: true }, dg: null, id: 'forge', biome() { return { id: this.id }; } }, document: { hidden: false }, raidUI: { on: false }, arenaUI: { on: false }, SOUL: { s_circe: {} }, FIELD, navigator: { userActivation: { hasBeenActive: true } }, clock: 0, at: ['', 0, 74], mus: 70, tab: 'battle', started: false, halted: false };
  const f = new Function('S', `with (S) { const performance = { now: () => S.clock }, Sound = { songAt: () => S.at }; ${src}; return { pick: bgmPick, start: bgmStart }; }`)(S), is = (w, m) => A.equal(f.pick(), w, m);
  is('login'); S.game.s.sound = false; is(''); S.game.s.sound = true; S.mus = 0; is(''); S.mus = 70; S.document.hidden = true; is(''); S.document.hidden = false;
  f.start(); S.started = true; S.at = ['login', 5, 74]; is('login', 'แตะครั้งแรกที่ปุ่มเริ่มก็ยังได้ฟัง'); S.game.dg = { id: 'tower' }; is('tower'); S.game.dg = null; S.at = ['login', 73.5, 74]; is('forge'); S.at = ['login', 5, 74]; is('forge', 'จบรอบแล้วไม่กลับมา');
  S.at = ['login', 70, 74]; f.start(); S.at = ['login', 80, 74]; is('login'); S.clock = 2e5; is('forge', 'โหลดเพลงไม่ได้ก็ต้องไปต่อ');
  for (const b of require('../game/core.js').DATA.biomes) A.ok(FIELD[b.id], 'ทุกบทต้องมีเพลง ' + b.id); S.game.id = 'day'; is('day'); S.tab = 'heroes'; is('menu', 'หน้าเมนู'); S.game.dg = { id: 'tower' }; is('tower', 'สู้อยู่เบื้องหลัง'); S.game.dg = null; S.tab = 'battle'; S.game.dg = { id: 's_circe' }; is('special'); S.game.dg = { id: 'g_gold' }; is(''); S.game.dg = null; S.raidUI.on = true; is('special'); S.raidUI.on = false; S.game.id = 'forge'; S.arenaUI.on = true; is('');
});
test('เล่นท่อนเปิดแล้ววนเฉพาะช่วง loop สลับเพลงแล้วเพลงเดิมหยุด กลับมาเล่นต่อที่เดิม', async () => {
  const log = [], P = () => ({ value: 1, setValueAtTime() {}, linearRampToValueAtTime() {}, cancelScheduledValues() {} }), c = { state: 'running', currentTime: 10, createGain: () => ({ gain: P(), connect: n => n }), createBufferSource: () => ({ connect: n => n, start(t, from) { log.push(['+', this.buffer, from, this.loop, this.loopStart, this.loopEnd]); }, stop() { log.push(['-', this.buffer]); } }), decodeAudioData: async b => Buffer.from(b).toString() };
  const f = at('sound.js'), had = globalThis.window, b = s => Buffer.from(s).toString('base64'), wait = () => new Promise(r => setTimeout(r, 10)); globalThis.AudioContext = function () { return c; }; globalThis.window = globalThis; globalThis.BGM = { a: [[5, 50], b('A')], b: [[2, 60], b('B')] }; delete require.cache[f]; const S = require(f);
  try {
    S.song('a'); S.song('a'); await wait(); A.deepEqual(log.splice(0), [['+', 'A', 0, true, 5, 55]]); c.currentTime = 40; A.deepEqual(S.songAt(), ['a', 30, 55]);
    S.song('b'); await wait(); A.deepEqual(log.splice(0), [['-', 'A'], ['+', 'B', 0, true, 2, 62]]); c.currentTime = 110; S.song('a'); await wait(); A.deepEqual(log.splice(0), [['-', 'B'], ['+', 'A', 30, true, 5, 55]]); S.song('b'); await wait(); A.deepEqual(log.splice(0)[1], ['+', 'B', 10, true, 2, 62], 'วนแล้วคิดตำแหน่งในรอบ');
    S.song('a'); S.song(''); await wait(); A.deepEqual(log.splice(0), [['-', 'B']], 'สลับเร็วกว่าที่ถอดเสียงเสร็จ ต้องไม่ดังค้าง'); A.equal(S.songAt()[0], ''); A.equal(S.songVol(9), 1);
  } finally { delete require.cache[f]; delete globalThis.AudioContext; delete globalThis.BGM; delete globalThis.Sound; if (had) globalThis.window = had; else delete globalThis.window; }
});
test('ปุ่มเพลงหน้าเข้าเกม: ปิดเฉพาะเพลงหน้าเข้าเกม เพลงในเกมและแถบในตั้งค่าไม่ถูกแตะ', () => {
  const src = ui.slice(ui.indexOf('let songEnd = 0;'), ui.indexOf('const bgm = () =>')) + ui.match(/^const bgmStart = .*$/m)[0] + ui.match(/^function coverTap.*$/m)[0], kept = {};
  const S = { SNDON: { music: true }, game: { s: { sound: true }, dg: null, biome: () => ({ id: 'forge' }) }, FIELD: { forge: 'rock' }, SOUL: {}, raidUI: {}, arenaUI: {}, document: {}, halted: false, started: false, mus: 35, logOff: false, tab: 'battle', LOGKEY: 'k', localStorage: { setItem(k, v) { kept[k] = v; } }, coverMus() {}, bgm() {}, navigator: { userActivation: { hasBeenActive: true } }, Sound: { songAt: () => ['login', 5, 74] } };
  const f = new Function('S', `with (S) { ${src}; return { pick: bgmPick, start: bgmStart, tap: coverTap }; }`)(S);
  A.equal(f.pick(), 'login'); f.tap(); A.equal(f.pick(), ''); A.deepEqual([kept.k, S.mus, S.game.s.sound], ['0', 35, true]);
  f.start(); S.started = true; A.equal(f.pick(), 'rock', 'เข้าเกมแล้วเพลงในเกมยังดัง และเพลงหน้าเข้าเกมไม่เล่นต่อ');
  S.started = false; f.tap(); A.equal(f.pick(), 'login'); A.equal(kept.k, '1');
});
// เคยพลาด: บรรทัดจำค่าไปอยู่หลังตัวเช็กช่องแนบสลิป จึงไม่เคยทำงาน
test('ลากแถบความดังเพลงแล้วจำค่า', async () => {
  const src = ui.match(/dlg\.addEventListener\('change', (async e => \{[\s\S]*?\r?\n\})\);/)[1]; let kept = 0;
  await new Function('musKeep', `return ${src}`)(() => { kept++; })({ target: { id: 'mus' } }); A.equal(kept, 1);
});
