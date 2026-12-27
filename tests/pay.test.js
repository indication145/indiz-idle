// ร้านค้าบน Supabase: กติกาใน supabase/functions/pay/pay.mjs และการต่อของ game/pay.js  (ฐานข้อมูลจริงทดสอบใน supabase/pay.test.js)
const test = require('node:test'), A = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm'), { DATA } = require('../game/core.js');
const load = () => import('../supabase/functions/pay/pay.mjs'), who = { srv: 1, token: 't' };
// rpc ปลอม: ผู้ทดสอบคือ token 't'
const fake = (o = {}) => { const log = []; return { log, rpc: async (fn, b) => { log.push(fn); if (fn === 'me') return { tester: b.token === 't' }; if (fn === 'due') return o.due || []; if (fn === 'new') return 'id-1'; if (fn === 'list') return { orders: [], pending: 0 }; return null; } }; };
const http = (o = {}) => { const calls = [], f = async (url, q) => { calls.push({ url, q }); return { ok: !o.fail, status: o.fail ? 400 : 200, json: async () => o.reply || { id: 'cs_1', url: 'https://checkout.stripe.com/x' } }; }; f.calls = calls; return f; };
const mk = async (o, h = http(), f = fake()) => ({ run: (await load()).shop({ key: 'sk_test_x', site: 'https://g/', log: () => {}, http: h, rpc: f.rpc, ...o }), h, f });

test('ราคาและชื่อแพ็กตรงกับ DATA.shop', async () => {
  const { ITEMS } = await load(); A.deepEqual(Object.keys(ITEMS).sort(), DATA.shop.map(p => p.id).sort());
  for (const p of DATA.shop) A.deepEqual([ITEMS[p.id].name, ITEMS[p.id].baht, !!ITEMS[p.id].once], [p.name, p.baht, !!p.once], p.id);
});
test('ใครซื้อได้: คีย์ทดสอบเฉพาะผู้ทดสอบ คีย์จริงต้องเปิดสวิตช์', async () => {
  const on = async (o, w = who) => (await (await mk(o)).run('config', w)).enabled;
  A.equal(await on({}), true); A.equal(await on({}, { srv: 1, token: 'other' }), false); A.equal(await on({}, {}), false); A.equal(await on({ open: true }, { token: 'other' }), false);
  A.equal(await on({ key: '' }), false); A.equal(await on({ key: 'sk_live_x' }), false); A.equal(await on({ key: 'sk_live_x', open: true }, { token: 'other' }), true);
  for (const [o, w] of [[{}, { token: 'other' }], [{ key: 'sk_live_x' }, who], [{ key: '' }, who]]) { const s = await mk(o); await A.rejects(s.run('checkout', { ...w, item: 'gem1', baht: 69 }), { code: 503 }); A.equal(s.h.calls.length, 0); }
});
test('เปิดหน้าจ่าย: พร้อมเพย์เท่านั้น ราคาจากเซิร์ฟเวอร์ ต้องเข้าบัญชี', async () => {
  const s = await mk(); A.deepEqual(await s.run('checkout', { ...who, item: 'gem1', baht: 69 }), { url: 'https://checkout.stripe.com/x' });
  const q = s.h.calls[0].q, f = q.body; A.equal(f.get('allowed_payment_method_types[0]'), 'promptpay'); A.equal(f.get('line_items[0][price_data][unit_amount]'), '6900'); A.equal(f.get('client_reference_id'), 'id-1'); A.equal(f.get('success_url'), 'https://g/?paid=1'); A.ok(q.headers['Stripe-Version']); A.ok(s.f.log.includes('session'));
  await A.rejects(s.run('checkout', { ...who, item: 'gem1', baht: 1 }), { code: 409 }); for (const item of ['nope', '__proto__', 5]) await A.rejects(s.run('checkout', { ...who, item, baht: 69 }), { code: 400 });
  for (const n of ['checkout', 'orders', 'ack']) await A.rejects(s.run(n, { item: 'gem1', baht: 69 }), { code: 401 });
  await A.rejects(s.run('constructor', who), { code: 404 });
  const x = await mk({}, http({ fail: true, reply: { error: { message: 'no' } } })); await A.rejects(x.run('checkout', { ...who, item: 'gem1', baht: 69 }), { code: 502 }); A.equal(x.f.log.at(-1), 'mark');
});
test('แพ็กซื้อครั้งเดียว: หน้าจ่ายเดิมยังเปิดอยู่ให้ใช้หน้าเดิม', async () => {
  const due = [{ id: 'a', item: 'starter', session: 'cs_a', satang: 3500 }], s = await mk({}, http({ reply: { status: 'open', payment_status: 'unpaid', url: 'https://old' } }), fake({ due }));
  A.deepEqual(await s.run('checkout', { ...who, item: 'starter', baht: 35 }), { url: 'https://old' }); A.ok(!s.f.log.includes('new'));
});
test('จ่ายแล้วต้องตรงทั้งยอด สกุลเงิน เลขรายการ และโหมด', async () => {
  const due = [{ id: 'a', item: 'gem1', session: 'cs_a', satang: 6900 }], good = { payment_status: 'paid', client_reference_id: 'a', currency: 'thb', amount_total: 6900, livemode: false };
  const marks = async more => { const s = await mk({}, http({ reply: { ...good, ...more } }), fake({ due })); await s.run('orders', who); return s.f.log.filter(x => x === 'mark').length; };
  A.equal(await marks(), 1); for (const m of [{ amount_total: 100 }, { currency: 'usd' }, { client_reference_id: 'b' }, { livemode: true }, { payment_status: 'unpaid', status: 'complete' }]) A.equal(await marks(m), 0, JSON.stringify(m));
});
test('game/pay.js: เว็บจริงถาม Supabase พร้อมบัญชีของเซิร์ฟเวอร์ที่เลือก localhost ไม่แตะ Supabase', async () => {
  const src = fs.readFileSync(path.join(__dirname, '../game/pay.js'), 'utf8'), boot = async host => {
    const calls = [], w = { location: { protocol: 'https:', hostname: host }, document: { readyState: 'complete', querySelector: q => ({ content: q.includes('supabase-key') ? 'pk' : q.includes('indiz-supabase') ? 'https://s' : '' }) }, localStorage: { getItem: k => k === 'indiz-idle-member-2' ? '{"token":"T2"}' : null },
      Member: { srv: { id: 2 }, slot: k => k + '-2' }, Core: { DATA }, crypto: globalThis.crypto, fetch: async (url, q) => { calls.push([url, q ? JSON.parse(q.body) : null]); return { ok: true, json: async () => ({ enabled: true, test: true, url: 'u' }) }; } };
    w.window = w; vm.runInNewContext(src, w); await w.Pay.ready; return { Pay: w.Pay, calls }; };
  const s = await boot('game.example'); A.deepEqual(s.calls[0], ['https://s/functions/v1/pay/config', { srv: 2, token: 'T2' }]); A.equal(s.Pay.mode, 'live'); A.equal(s.Pay.account, true);
  await s.Pay.checkout('player-secret', 'gem1'); A.deepEqual(s.calls[1], ['https://s/functions/v1/pay/checkout', { item: 'gem1', baht: 69, srv: 2, token: 'T2' }]);
  const l = await boot('localhost'); A.equal(l.calls[0][0], '/api/shop/config'); A.equal(l.Pay.account, false);
});
