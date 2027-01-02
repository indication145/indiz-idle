// รับของที่ซื้อ: collect() ใน ui.js กับ member.js ตัวจริง  แจ้ง "รับแล้ว" ได้ต่อเมื่อเซฟที่มีของขึ้นบัญชีแล้วเท่านั้น
const test = require('node:test'), A = require('node:assert'), fs = require('fs'), path = require('path'), Core = require('../game/core.js'), { Game, newSave } = Core, read = f => fs.readFileSync(path.join(__dirname, '../game', f), 'utf8').replace(/\r/g, '');
const ui = read('ui.js'), cut = (a, b) => { const i = ui.indexOf(a), j = ui.indexOf(b, i); A.ok(i > 0 && j > 0, a); return ui.slice(i, j); }, sleep = ms => new Promise(r => setTimeout(r, ms));
function boot(orders, save) {
  const store = { 'indiz-idle-server': '2', 'indiz-idle-member-2': JSON.stringify({ email: 'a@x', token: 'T' }) }, loc = { protocol: 'https:', hostname: 'x.io', href: 'https://x.io/g/', origin: 'https://x.io', pathname: '/g/' }, reply = o => ({ ok: true, json: async () => o });
  const w = { Core, location: loc, localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } }, document: { querySelector: q => ({ content: q.includes('"indiz-supabase"') ? 'https://s' : q.includes('key') ? 'k' : '' }) }, history: { replaceState() {} },
    fetch: async (u, o) => u.endsWith('_save') ? (await save(JSON.parse(o.body).save), reply({ ok: true, mail: [] })) : reply({ open: true, now: Date.now() }) }; w.window = w; new Function('w', `with (w) { ${read('member.js')} }`)(w);
  const acked = [], S = { Core, Member: w.Member, DATA: Core.DATA, game: new Game({ ...newSave(), heroes: { suriyan: { lv: 5, star: 2, dup: 0 } }, team: ['suriyan'], teams: [['suriyan'], [], []], gems: 100 }), Pay: { account: true, mode: 'live', owed: true, who: () => 'T', orders: async () => ({ orders, pending: 0 }), ack: async (p, l) => { acked.push(...l); } }, store() {}, saveOk: true, thanks() {}, toast() {}, halted: false, rolling: false, kicked() {} };
  Object.assign(S, new Function('S', `with (S) { ${cut('async function sync(', '\n// บัญชีถูกเปิด')}\n${cut('let collecting = false;', "\naddEventListener('pageshow'")}; return { sync, collect }; }`)(S)); return { S, acked };
}
test('เซฟเก่าที่ค้างส่งไปถึง แต่เซฟที่มีของส่งไม่ถึง: ห้ามแจ้งว่ารับแล้ว', async () => {
  let n = 0; const { S, acked } = boot([{ id: 'u1', item: 'gem1' }], async () => { if (++n === 1) return sleep(40); await sleep(90); throw new Error('เน็ตหลุด'); }); await S.Member.ready; await sleep(5); S.sync(); await sleep(5); await S.collect(); A.equal(n, 2); A.deepEqual(acked, []);
});
test('แพ็กที่เกมรุ่นนี้ไม่รู้จัก: ให้เฉพาะของที่รู้จัก ที่เหลือรอเกมรุ่นใหม่', async () => {
  const { S, acked } = boot([{ id: 'u1', item: 'newpack' }, { id: 'u2', item: 'gem1' }], async () => {}); await S.Member.ready; await S.collect(); A.deepEqual(acked, ['u2']); A.ok(S.game.s.gems > 100); A.deepEqual([...S.game.s.shop.receipts], ['u2']);
});
