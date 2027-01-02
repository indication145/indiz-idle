// สัญญาณสดบอกเครื่องเดิมว่าบัญชีถูกเข้าที่เครื่องอื่น (signal.js) กับการถามเซิร์ฟเวอร์ซ้ำใน ui.js
const test = require('node:test'), A = require('node:assert'), fs = require('fs'), path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, '../game', f), 'utf8');
function lab() {
  const socks = [], timers = [], sent = []; let beat = null;
  class WS { constructor(u) { this.u = u; this.out = []; socks.push(this); } send(t) { this.out.push(JSON.parse(t)); } close() { this.shut = true; } get(m) { this.onmessage({ data: JSON.stringify(m) }); } }
  const w = {}; new Function('window', 'WebSocket', 'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'fetch', read('signal.js'))(w, WS, (f, ms) => timers.push({ f, ms }), () => {}, f => { beat = f; return 1; }, () => {}, async (u, o) => { sent.push({ u, b: JSON.parse(o.body) }); });
  return { L: w.Signal, socks, timers, sent, beat: () => beat() };
}
test('ต่อห้องของบัญชี รับสัญญาณจากเครื่องอื่น ไม่รับของตัวเอง', async () => {
  const l = lab(); let n = 0; l.L.listen('https://x.co', 'K', 'r1', () => n++); const s = l.socks[0]; A.match(s.u, /^wss:\/\/x\.co\/realtime\/v1\/websocket\?apikey=K/); s.onopen(); A.equal(s.out[0].event, 'phx_join'); A.equal(s.out[0].topic, 'realtime:r1');
  const t = 'realtime:r1'; s.get({ topic: t, event: 'phx_reply', payload: { status: 'ok' } }); A.equal(n, 0); s.get({ topic: t, event: 'broadcast', payload: { event: 'in', payload: { from: 'other' } } }); A.equal(n, 1);
  await l.L.ping('https://x.co', 'K', 'r1'); const m = l.sent[0].b.messages[0]; A.equal(m.topic, 'r1'); s.get({ topic: t, event: 'broadcast', payload: { event: 'in', payload: m.payload } }); A.equal(n, 1); s.get({ topic: 'realtime:r2', event: 'broadcast', payload: { event: 'in', payload: {} } }); A.equal(n, 1); s.onmessage({ data: 'พัง' }); A.equal(n, 1);
  l.L.listen('https://x.co', 'K', 'r1', () => {}); A.equal(l.socks.length, 1); l.L.listen('', '', '', null); A.ok(s.shut); l.L.poke(); A.equal(l.socks.length, 1);
});
test('สายขาด เต็มโควตา หรือเงียบ: ต่อใหม่ช้าลงเรื่อยๆ ไม่รัว', () => {
  const l = lab(); l.L.listen('https://x.co', 'K', 'r', () => {}); const wait = []; for (let i = 0; i < 9; i++) { l.socks.at(-1).onclose(); const t = l.timers.pop(); wait.push(t.ms); t.f(); } A.ok(wait[0] >= 2500 && wait[0] <= 5000); A.ok(wait[8] >= 15e4 && wait[8] <= 3e5); A.equal(l.socks.length, 10);
  l.socks.at(-1).get({ topic: 'realtime:r', event: 'phx_reply', payload: { status: 'error' } }); A.equal(l.timers.length, 1); l.L.poke(); A.equal(l.socks.length, 11);
  const s = l.socks.at(-1); s.onopen(); s.get({ topic: 'realtime:r', event: 'phx_reply', payload: { status: 'ok' } }); l.beat(); A.equal(s.out.at(-1).event, 'heartbeat'); A.ok(!s.shut); l.beat(); A.ok(s.shut, 'ไม่มีคำตอบ = ต่อใหม่');
});
test('สัญญาณแค่ให้ถามเซิร์ฟเวอร์ ไม่ถี่กว่า 5 วินาที และรอสุ่มเสร็จก่อน', () => {
  const ui = read('ui.js'), i = ui.indexOf('let rcAt = '), src = ui.slice(i, ui.indexOf('\nasync function sync', i)), T = []; let now = 1e4, n = 0;
  const S = { halted: false, rolling: false, Member: { email: 'a' }, performance: { now: () => now }, sync: () => n++, setTimeout: (f, ms) => { T.push({ f, ms }); return 1; } }, f = new Function('S', `with (S) { ${src}; return recheck; }`)(S);
  f(); A.equal(n, 1); f(); f(); f(); A.equal(n, 1); A.equal(T.length, 1); A.equal(T[0].ms, 5000); now += 5000; S.rolling = true; T.pop().f(); A.equal(n, 1); S.rolling = false; T.pop().f(); A.equal(n, 2); now += 9999; S.halted = true; f(); A.equal(n, 2); S.halted = false; S.Member.email = ''; f(); A.equal(n, 2); A.ok(!src.includes('kicked'));
});
test('ไม่ส่งอีเมลออกไปกับสัญญาณ', () => { const m = read('member.js'); A.match(m, /SHA-256', new TextEncoder\(\)\.encode\(email/); A.ok(!/email/i.test(read('signal.js').replace(/\/\/.*/g, ''))); });
