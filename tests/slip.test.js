// ร้านแบบแนบสลิป: ราคาในฐานข้อมูล การต่อของ game/pay.js และหน้าแอดมิน (ฐานข้อมูลจริงทดสอบใน supabase/slip.test.js)
const test = require('node:test'), A = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm'), { DATA } = require('../game/core.js'), read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
test('ราคาและชื่อแพ็กใน slip.sql ตรงกับ DATA.shop', () => {
  const rows = [...read('supabase/slip.sql').matchAll(/\('(\w+)', '([^']+)', (\d+), (true|false)\)/g)].map(m => [m[1], m[2], +m[3], m[4] === 'true']);
  A.deepEqual(rows.sort(), DATA.shop.map(p => [p.id, p.name, p.baht * 100, !!p.once]).sort());
  A.deepEqual(read('supabase/slip.sql').match(/set off = id in \(([^)]*)\)/)[1].match(/\w+/g), DATA.shop.filter(p => p.off).map(p => p.id));
  for (const s of DATA.servers) A.match(read('supabase/slip.sql'), new RegExp(`pay_box \\(srv, test\\) values .*\\(${s.id}, `));
});
const boot = async reply => {
  const calls = [], w = { location: { protocol: 'https:', hostname: 'game.example' }, document: { readyState: 'complete', querySelector: q => ({ content: q.includes('supabase-key') ? 'pk' : q.includes('indiz-supabase') ? 'https://s' : '' }) }, localStorage: { getItem: () => JSON.stringify({ token: 'T' }) }, Member: { srv: { id: 2 }, slot: k => k }, Core: { DATA }, crypto: globalThis.crypto,
    fetch: async (url, q) => { const k = url.split('/').pop(); calls.push([k, JSON.parse(q.body)]); const r = reply[k]; return { ok: !!r && !r.code, json: async () => r || { code: 'PGRST202' } }; } };
  w.window = w; vm.runInNewContext(read('game/pay.js'), w); await w.Pay.ready; return { Pay: w.Pay, calls };
}, cfg = { use: true, on: true, test: false, waiting: 0 }, copy = o => JSON.parse(JSON.stringify(o));
test('เปิดร้านสลิป: ใช้แทนช่องทางอื่น ส่งราคากับบัญชี และรับของเมื่ออนุมัติ', async () => {
  const { Pay, calls } = await boot({ indiz_slip_config: cfg, indiz_slip_send: { id: 'x' }, indiz_slip_list: { orders: [{ id: 'x', item: 'gem1' }], pending: 1, slips: [{ id: 'x' }] }, indiz_slip_ack: null });
  A.deepEqual([Pay.mode, Pay.slip, Pay.sandbox, Pay.owed, copy(Pay.ways)], ['live', true, false, true, ['slip']]); A.equal(calls.length, 1);
  await Pay.slipSend('gem1', 'IMG'); A.deepEqual(calls[1], ['indiz_slip_send', { item: 'gem1', baht: 69, img: 'IMG', srv: 2, token: 'T' }]);
  A.deepEqual(copy(await Pay.orders('secret')), { orders: [{ id: 'x', item: 'gem1' }], pending: 1 }); A.equal(Pay.waiting, 2); A.equal(Pay.rows.length, 1);
  await Pay.ack('secret', ['x']); A.deepEqual(calls.at(-1), ['indiz_slip_ack', { ids: ['x'], srv: 2, token: 'T' }]); A.ok(!JSON.stringify(calls).includes('secret'));
});
test('ปิดร้านสลิปหรือยังไม่ได้รัน SQL: กลับไปแบบเดิม แต่ของที่อนุมัติแล้วยังรับได้', async () => {
  const old = { enabled: false, test: false, owed: false, ways: ['qr'] }, a = await boot({ config: old }); A.deepEqual([a.Pay.mode, a.Pay.slip, a.Pay.owed], ['off', false, false]);
  const b = await boot({ config: old, indiz_slip_config: { ...cfg, use: false, on: false, waiting: 1 }, indiz_slip_list: { orders: [{ id: 'x', item: 'gem1' }], pending: 0, slips: [] } }); A.deepEqual([b.Pay.mode, b.Pay.owed], ['off', true]); A.equal((await b.Pay.orders('p')).orders.length, 1); // ฟังก์ชัน pay ล่มก็ยังได้
  const c = await boot({ indiz_slip_config: { ...cfg, on: false, test: true } }); A.equal(c.Pay.mode, 'off');
  const d = await boot({ indiz_slip_config: cfg, indiz_slip_send: { code: 'PT409', message: 'ราคาเปลี่ยน' } }); await A.rejects(d.Pay.slipSend('gem1', 'x'), { code: 409, message: 'ราคาเปลี่ยน' });
});
test('เปิดร้านสลิปแล้ว รายการจากช่องทางเดิมที่จ่ายค้างยังถูกถาม และรูปเสียต้องไม่ขึ้นว่าส่งแล้ว', async () => {
  const { Pay, calls } = await boot({ indiz_slip_config: { ...cfg, old: 1 }, indiz_slip_list: { orders: [], pending: 0, slips: [] }, orders: { orders: [{ id: 'o', item: 'gem1' }], pending: 0 }, indiz_slip_send: { error: 'อ่านรูปไม่ได้' } });
  A.deepEqual(copy(await Pay.orders('p')).orders, [{ id: 'o', item: 'gem1' }]); await Pay.ack('p', ['o']); A.equal(calls.at(-1)[0], 'indiz_slip_ack'); await A.rejects(Pay.slipSend('gem1', 'x'), { code: 400, message: 'อ่านรูปไม่ได้' });
});
test('หน้าแอดมิน: รูนสำเร็จรูปส่งได้ครั้งละ 1 ถึง 10 เม็ด แบบเพิ่มเท่านั้น', () => {
  const s = read('game/admin/admin.js'), bad = new Function(s.match(/const runeBad = .*/)[0] + '; return runeBad;')();
  for (const k of ['rune.assault.crit_red', 'rune4.x_red.assault']) { for (const v of [1, 10]) A.equal(bad(k, 'add', v), ''); for (const v of [11, 0, -1, 1.5]) A.ok(bad(k, 'add', v)); A.ok(bad(k, 'set', 1)); } A.equal(bad('gems', 'add', 500), ''); A.match(s, /runeBad\(k, h, v\)/);
});
test('หน้าแอดมิน: ต้องติ๊กว่าเห็นยอดเข้าก่อนอนุมัติ ใส่เหตุผลก่อนปฏิเสธ แสดงรูป data: ได้', () => {
  const s = read('game/admin/admin.js'); A.match(s, /if \(!\$\('slipOk'\)\.checked\) throw/); A.match(s, /if \(!w\) \{ \$\('askE'\)\.textContent/); A.match(read('game/admin/index.html'), /img-src 'self' data:;/); A.match(read('game/admin/index.html'), /data-tab="slip"/);
  for (const f of ['game/terms.html', 'game/privacy.html']) A.doesNotMatch(read(f), /stripe/i, f); A.match(read('game/privacy.html'), /90 วัน/); A.match(read('supabase/slip.sql'), /interval '90 days'/);
});
test('QR พร้อมเพย์: ข้อความตรงมาตรฐาน ยอดตรงแพ็ก และไม่มีเลขจริงในโค้ด', () => {
  const P = require('../game/qr.js'); // ค่าเทียบมาจากไลบรารี promptpay-qr
  A.equal(P.text('081-234-5678', 69), '00020101021229370016A000000677010111011300668123456785802TH5303764540569.006304ED05');
  for (const p of DATA.shop) for (const id of ['0812345678', '1234567890123', '123456789012345']) { const t = P.text(id, p.baht); A.ok(t.includes(`54${String(p.baht.toFixed(2).length).padStart(2, '0')}${p.baht.toFixed(2)}6304`)); const g = P.grid(t); A.equal(g.length, 41); A.ok(g.every(r => r.length === 41 && r.every(v => typeof v === 'boolean'))); }
  for (const v of ['', null, '123', '9812345678', '08123456789']) { A.equal(P.clean(v), ''); A.throws(() => P.text(v, 69)); } A.throws(() => P.text('0812345678', 0));
  for (const f of ['game/index.html', 'game/admin/index.html']) A.match(read(f), /qr\.js/); A.doesNotMatch(read('game/qr.js') + read('supabase/slip.sql'), /\b0[689]\d{8}\b/);
});
test('อ่าน QR ในสลิป: เลขรายการ เวลาโอน และเตือนรายการน่าสงสัย', () => {
  const S = require('../game/admin/slip.js'), P = require('../game/qr.js'), tag = (k, v) => k + String(v.length).padStart(2, '0') + v, crc = s => { let c = 0xffff; for (const b of Buffer.from(s)) { c ^= b << 8; for (let i = 0; i < 8; i++) c = (c & 0x8000 ? c << 1 ^ 0x1021 : c << 1) & 0xffff; } return c.toString(16).toUpperCase().padStart(4, '0'); };
  const make = (b, id) => { const s = tag('00', tag('00', '000001') + tag('01', b) + tag('02', id)) + tag('51', 'TH') + '9104'; return s + crc(s); }, id = '016361201751DPP00001', q = make('004', id);
  A.equal(S.parse(q), '004:' + id); for (const v of ['', null, 'https://x', q.slice(0, -4) + '0000', q.replace('DPP', 'DPQ'), P.text('0812345678', 35)]) A.equal(S.parse(v), ''); // QR รับเงินไม่ใช่ QR สลิป
  const sent = '2026-12-27T13:19:11Z', kinds = o => S.look({ at: sent, near: 0, dup: 0, ...o }).map(v => v[0]).join(); A.equal(new Date(S.at('004:' + id, sent).t).toISOString(), '2026-12-27T13:17:51.000Z');
  A.equal(kinds({ ref: '004:' + id }), 'ok,ok'); A.equal(kinds({ ref: '004:016350201751DPP00001' }), 'ok,bad'); A.equal(kinds({ ref: '004:016361235900DPP00001' }), 'ok,bad'); A.equal(kinds({ ref: '014:2026122712AbCdEf' }), 'ok,ok'); A.equal(kinds({ ref: '014:2026122012AbCdEf' }), 'ok,bad'); A.equal(kinds({ ref: '002:ABCDEFGH12' }), 'ok');
  A.equal(kinds({ ref: '004:' + id, near: 1, dup: 1 }), 'bad,ok,ok'); A.equal(kinds({ ref: '004:' + id, near: 1 }), 'warn,ok,ok'); A.equal(kinds({ ref: '' }), 'warn'); A.equal(kinds({ ref: null }), 'warn');
  A.equal(new Date(S.at('004:016365235900DPP00001', '2027-01-01T01:00:00+07:00').t).toISOString(), '2026-12-31T16:59:00.000Z'); // ข้ามปี
  const a = read('game/admin/admin.js'); A.doesNotMatch(a.match(/async function slipScan[\s\S]*?\n}/)[0], /slip_do/); A.match(read('game/admin/index.html'), /jsqr\.js[\s\S]*slip\.js[\s\S]*admin\.js/); // ไม่อนุมัติเอง
});
