// ทดสอบเซิร์ฟเวอร์กับ Stripe จำลอง: npm test
const test = require('node:test'), A = require('node:assert'), http = require('http');
const { createApp } = require('./server.js');
const up = s => new Promise(r => s.listen(0, '127.0.0.1', () => r('http://127.0.0.1:' + s.address().port)));
const sess = {}; let made = 0, fail = false;
const fake = http.createServer((q, r) => { let b = ''; q.on('data', d => b += d).on('end', () => {
  const out = (c, j) => { r.writeHead(c, { 'Content-Type': 'application/json' }); r.end(JSON.stringify(j)); };
  if (fail) return out(500, { error: { message: 'down' } });
  if (q.method === 'POST') { const f = new URLSearchParams(b), id = 'cs_' + ++made; A.equal(q.headers.authorization, 'Bearer sk_test_x'); A.equal(f.get('allowed_payment_method_types[0]'), 'promptpay'); A.ok(q.headers['stripe-version']);
    sess[id] = { id, url: 'https://pay.test/' + id, status: 'open', payment_status: 'unpaid', currency: 'thb', amount_total: +f.get('line_items[0][price_data][unit_amount]'), client_reference_id: f.get('client_reference_id') }; return out(200, sess[id]); }
  out(200, sess[q.url.split('/').pop()]); }); });
const P = 'a'.repeat(32), P2 = 'b'.repeat(32);

test('ซื้อ จ่าย รับของ', async t => {
  const stripe = await up(fake), app = createApp({ key: 'sk_test_x', publicUrl: 'http://localhost', dbFile: ':memory:', stripe }), base = await up(app);
  t.after(() => { app.closeAllConnections(); app.close(); fake.closeAllConnections(); fake.close(); });
  const call = async (n, b) => { const r = await fetch(`${base}/api/shop/${n}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) }); return { c: r.status, ...(await r.json()) }; };
  const wait = () => new Promise(r => setTimeout(r, 2100));
  A.deepEqual(await (await fetch(base + '/api/shop/config')).json(), { enabled: true, test: true });
  // ราคามาจากเซิร์ฟเวอร์ แม้ผู้เล่นส่งราคามาเอง
  A.match((await call('checkout', { player: P, item: 'starter', baht: 1 })).url, /cs_1$/); A.equal(sess.cs_1.amount_total, 3500);
  A.deepEqual(await call('orders', { player: P }), { c: 200, orders: [], pending: 1 });
  sess.cs_1.payment_status = 'paid'; await wait();
  const o = await call('orders', { player: P }); A.equal(o.orders.length, 1); A.equal(o.orders[0].item, 'starter');
  A.equal((await call('orders', { player: P2 })).orders.length, 0);           // คนอื่นไม่เห็น
  await call('ack', { player: P2, ids: [o.orders[0].id] }); A.equal((await call('orders', { player: P })).orders.length, 1); // คนอื่นปิดรายการแทนไม่ได้
  await call('ack', { player: P, ids: [o.orders[0].id] }); A.equal((await call('orders', { player: P })).orders.length, 0);
  A.equal((await call('checkout', { player: P, item: 'starter' })).c, 409);
  // ยอดไม่ตรง ห้ามให้ของ
  await call('checkout', { player: P, item: 'gem3' }); Object.assign(sess.cs_2, { payment_status: 'paid', amount_total: 100 });
  // หมดอายุ
  await call('checkout', { player: P2, item: 'gem1' }); sess.cs_3.status = 'expired'; await wait();
  A.equal((await call('orders', { player: P })).orders.length, 0); A.equal((await call('orders', { player: P2 })).pending, 0);
  // ข้อมูลผิด / Stripe ล่ม / กดรัว
  A.equal((await call('checkout', { player: 'x', item: 'gem1' })).c, 400); A.equal((await call('checkout', { player: P, item: 'zz' })).c, 400); A.equal((await call('constructor', { player: P })).c, 404);
  fail = true; A.equal((await call('checkout', { player: P2, item: 'gem1' })).c, 502); fail = false;
  let c; for (let i = 0; i < 11; i++) c = (await call('checkout', { player: 'c'.repeat(32), item: 'gem1' })).c; A.equal(c, 429);
  // ไฟล์เกมเสิร์ฟได้ แต่ออกนอกโฟลเดอร์ไม่ได้
  A.equal((await fetch(base + '/')).status, 200); A.equal((await fetch(base + '/core.js')).status, 200);
  for (const u of ['/..%2fserver%2fserver.js', '/..%2fserver%2f.env', '/%2e%2e/CLAUDE.md', '/nope.js']) A.equal((await fetch(base + u)).status, 404, u);
});
test('ไม่มีคีย์ = ร้านปิด, คีย์จริงต้องใช้ https', async t => {
  const app = createApp({ dbFile: ':memory:' }), base = await up(app); t.after(() => { app.closeAllConnections(); app.close(); });
  A.equal((await (await fetch(base + '/api/shop/config')).json()).enabled, false);
  A.equal((await fetch(base + '/api/shop/checkout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' })).status, 503);
  A.throws(() => createApp({ key: 'sk_live_x', publicUrl: 'http://a.com', dbFile: ':memory:' }));
});
