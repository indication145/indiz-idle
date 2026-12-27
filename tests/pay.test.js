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
  A.deepEqual(await s.run('checkout', { ...who, item: 'starter', baht: 35 }), { url: 'https://old', old: true }); A.ok(!s.f.log.includes('new'));
});
test('จ่ายแล้วต้องตรงทั้งยอด สกุลเงิน เลขรายการ และโหมด', async () => {
  const due = [{ id: 'a', item: 'gem1', session: 'cs_a', satang: 6900 }], good = { payment_status: 'paid', client_reference_id: 'a', currency: 'thb', amount_total: 6900, livemode: false };
  const marks = async more => { const s = await mk({}, http({ reply: { ...good, ...more } }), fake({ due })); await s.run('orders', who); return s.f.log.filter(x => x === 'mark').length; };
  A.equal(await marks(), 1); for (const m of [{ amount_total: 100 }, { currency: 'usd' }, { client_reference_id: 'b' }, { livemode: true }, { payment_status: 'unpaid', status: 'complete' }]) A.equal(await marks(m), 0, JSON.stringify(m));
});
test('game/pay.js: เว็บจริงถาม Supabase พร้อมบัญชีของเซิร์ฟเวอร์ที่เลือก localhost ไม่แตะ Supabase', async () => {
  const src = fs.readFileSync(path.join(__dirname, '../game/pay.js'), 'utf8'), boot = async host => {
    const calls = [], w = { location: { protocol: 'https:', hostname: host }, document: { readyState: 'complete', querySelector: q => ({ content: q.includes('supabase-key') ? 'pk' : q.includes('indiz-supabase') ? 'https://s' : '' }) }, localStorage: { getItem: k => k === 'indiz-idle-member-2' ? '{"token":"T2"}' : null },
      Member: { srv: { id: 2 }, slot: k => k + '-2' }, Core: { DATA }, crypto: globalThis.crypto, fetch: async (url, q) => { if (url.includes('/rpc/indiz_slip_')) return { ok: false, json: async () => ({ code: 'PGRST202' }) }; calls.push([url, q ? JSON.parse(q.body) : null]); return { ok: true, json: async () => ({ enabled: true, test: true, url: 'u' }) }; } };
    w.window = w; vm.runInNewContext(src, w); await w.Pay.ready; return { Pay: w.Pay, calls }; };
  const s = await boot('game.example'); A.deepEqual(s.calls[0], ['https://s/functions/v1/pay/config', { srv: 2, token: 'T2' }]); A.equal(s.Pay.mode, 'live'); A.equal(s.Pay.account, true);
  A.deepEqual([...s.Pay.ways], ['qr']); await s.Pay.checkout('player-secret', 'gem1', 'card'); A.deepEqual(s.calls[1], ['https://s/functions/v1/pay/checkout', { item: 'gem1', way: 'card', baht: 69, srv: 2, token: 'T2' }]);
  const l = await boot('localhost'); A.equal(l.calls[0][0], '/api/shop/config'); A.equal(l.Pay.account, false);
});
test('แยกคีย์ตามเซิร์ฟเวอร์: TEST ใช้ sandbox, CBT ใช้คีย์จริง ใส่สลับกันร้านปิด', async () => {
  const { shops, MODE } = await load(); A.deepEqual(Object.keys(MODE).sort(), DATA.servers.map(x => String(x.id)).sort()); A.deepEqual(MODE, { 1: 'test', 2: 'live' });
  const mk2 = o => { const h = http(), f = fake(); return { h, f, run: shops({ testKey: 'sk_test_T', liveKey: 'rk_live_L', open: true, site: 'https://g/', log: () => {}, http: h, rpc: f.rpc, ...o }) }; }, buy = (s, srv) => s.run('checkout', { srv, token: 't', item: 'gem1', baht: 69 });
  const s = mk2(); await buy(s, 1); await buy(s, 2); A.deepEqual(s.h.calls.map(c => c.q.headers.Authorization), ['Bearer sk_test_T', 'Bearer rk_live_L']);
  A.equal((await s.run('config', { srv: 1, token: 't' })).test, true); A.deepEqual(await s.run('config', { srv: 2, token: 'other' }), { enabled: true, test: false, owed: true, ways: ['qr'] });
  const x = mk2({ testKey: 'sk_live_L', liveKey: 'sk_test_T' }); for (const srv of [1, 2]) await A.rejects(buy(x, srv), { code: 503 }); A.equal(x.h.calls.length, 0);
  const c = mk2({ open: false }); await buy(c, 1); await A.rejects(buy(c, 2), { code: 503 }); for (const srv of [3, 'constructor', '__proto__']) await A.rejects(buy(c, srv), { code: 400 });
});

test('กลับมาจากหน้าจ่ายเงินแล้วเข้าเกมเอง ไม่ค้างที่หน้าเข้าเกม', () => {
  const ui = require('fs').readFileSync(require('path').join(__dirname, '../game/ui.js'), 'utf8');
  A.match(ui, /const paidBack = new URLSearchParams\(location\.search\)\.has\('paid'\)/); A.match(ui, /viewReady\.then\(.*if \(paidBack && srvOk && old && !game\.noHero\(\)\) start\(\);/);
});

// ---------- ChillPay (Sandbox เซิร์ฟเวอร์ 1 TEST) ----------
const UID = '0123abcd-4567-89ab-cdef-0123456789ab', NO = '0123abcd456789abcdef', CP = { merchant: 'M000001', apiKey: 'K+/=', md5Key: 'SECRET', route: '1' }, md5 = s => require('crypto').createHash('md5').update(s).digest('hex');
const cpFake = (status = {}, pay = {}) => { const calls = [], f = async (url, q) => { calls.push({ url, f: q.body }); return { ok: true, status: 200, json: async () => /PaymentStatus/.test(url) ? { TransactionId: 77, Amount: 6900, OrderNo: NO, PaymentStatus: 0, Currency: '764', ...status }
  : { Status: 0, Code: 200, Message: 'Success', TransactionId: 77, PaymentUrl: 'https://sandbox-cdnv3.chillpay.co/x', ExpiredDate: '20300101000000', ...pay } }; }; f.calls = calls; return f; };
const cpRpc = (due = []) => { const log = []; return { log, rpc: async (fn, b) => { log.push([fn, b]); return fn === 'me' ? { tester: b.token === 't' } : fn === 'due' ? due : fn === 'new' ? UID : fn === 'list' ? { orders: [], pending: 0 } : null; } }; };
const cpShops = async (h, f, o) => (await load()).shops({ testKey: 'sk_test_T', liveKey: 'sk_live_L', chill: CP, site: 'https://g/', log: () => {}, http: h, rpc: f.rpc, ...o });
const ses = (end = Date.now() + 6e4) => `cp|77|${end}|https://sandbox-cdnv3.chillpay.co/x`, buy1 = { srv: 1, token: 't', item: 'gem1', baht: 69 };
test('ChillPay: เปิดรายการพร้อมเพย์ที่ Sandbox CheckSum ต่อค่าตามลำดับในคู่มือ', async () => {
  const h = cpFake(), f = cpRpc(), run = await cpShops(h, f); A.deepEqual(await run('checkout', buy1, '203.0.113.9'), { url: 'https://sandbox-cdnv3.chillpay.co/x' });
  A.equal(h.calls[0].url, 'https://sandbox-appsrv2.chillpay.co/api/v2/Payment/'); const b = Object.fromEntries(h.calls[0].f);
  A.equal(b.CheckSum, md5(`M000001${NO}${NO}6900Indiz Idle gem1bank_qrcode764TH1203.0.113.9K+/=SECRET`)); A.match(b.OrderNo, /^[0-9a-z]{1,20}$/i); A.ok(!JSON.stringify(b).includes('SECRET'));
  const s = f.log.find(x => x[0] === 'session')[1]; A.equal(s.id, UID); A.match(s.session, /^cp\|77\|\d+\|https:/); A.equal(f.log.find(x => x[0] === 'new')[1].live, false);
  await run('checkout', buy1, '2001:db8::1'); A.equal(h.calls.at(-1).f.get('IPAddress'), '127.0.0.1');
});
test('ChillPay: ตอบผิดปกติ = ไม่พาไปจ่าย', async () => {
  for (const pay of [{ Status: 1, Code: 2009 }, { PaymentUrl: 'https://evil.example/x' }, { PaymentUrl: 'http://a.chillpay.co/x' }, { TransactionId: 0 }]) { const f = cpRpc(), run = await cpShops(cpFake({}, pay), f); await A.rejects(run('checkout', buy1), { code: 502 }); A.deepEqual(f.log.at(-1), ['mark', { id: UID, ok: false }]); }
});
test('ChillPay: ให้ของเฉพาะที่ถามสถานะแล้วจ่ายจริง ยอดและเลขตรง', async () => {
  const marks = async (st, session = ses()) => { const f = cpRpc([{ id: UID, item: 'gem1', satang: 6900, session }]), h = cpFake(st), run = await cpShops(h, f); await run('orders', buy1); A.equal(h.calls[0].f.get('CheckSum'), md5('M00000177K+/=SECRET')); return f.log.filter(x => x[0] === 'mark').map(x => x[1].ok); };
  A.deepEqual(await marks({}), [true]); A.deepEqual(await marks({ PaymentStatus: 23 }), [true]); for (const s of [1, 2, 3]) A.deepEqual(await marks({ PaymentStatus: s }), [false]);
  for (const st of [{ Amount: 100 }, { OrderNo: 'x' }, { Currency: '840' }, { PaymentStatus: 9 }, { PaymentStatus: 21 }, { PaymentStatus: '0' }, { TransactionId: 0, OrderNo: null, PaymentStatus: 9, ReturnCode: 1001 }, { TransactionId: 0 }]) A.deepEqual(await marks(st), [], JSON.stringify(st));
  A.deepEqual(await marks({ PaymentStatus: 9 }, ses(Date.now() - 6e4)), []); A.deepEqual(await marks({ PaymentStatus: 9 }, ses(Date.now() - 2 * 864e5)), [false]); // หมดอายุแล้วรอผลที่มาช้าอีก 1 วัน
});
test('ChillPay: ใช้เฉพาะเซิร์ฟเวอร์ TEST กับผู้ทดสอบ คีย์ไม่ครบกลับไปใช้ Stripe และรายการ Stripe ที่ค้างยังเช็กได้', async () => {
  const urls = async (o, w = buy1, due = []) => { const h = cpFake(), run = await cpShops(h, cpRpc(due), o); await run(w === 'orders' ? 'orders' : 'checkout', w === 'orders' ? buy1 : w).catch(() => {}); return h.calls.map(c => new URL(c.url).hostname); };
  A.deepEqual(await urls({ open: true }, { ...buy1, srv: 2 }), ['api.stripe.com']); A.deepEqual(await urls({}, { ...buy1, token: 'other' }), []); A.deepEqual(await urls({ chill: { ...CP, md5Key: '' } }), ['api.stripe.com']);
  A.deepEqual(await urls({}, 'orders', [{ id: UID, item: 'gem1', satang: 6900, session: 'cs_1' }]), ['api.stripe.com']); A.deepEqual(await urls({ testKey: '' }), ['sandbox-appsrv2.chillpay.co']);
});
test('ChillPay: ในโค้ดมีแต่ที่อยู่ Sandbox', () => { const src = fs.readFileSync(path.join(__dirname, '../supabase/functions/pay/chillpay.mjs'), 'utf8'); A.deepEqual([...new Set(src.match(/https:\/\/[a-z0-9.-]+/g))], ['https://sandbox-appsrv2.chillpay.co']); });

test('ChillPay: ยังไม่มีผลจ่าย ได้รายการว่าง = รอจ่าย ส่วนคำตอบที่มีรหัสผิดพลาดหรือไม่ครบ = เช็กไม่สำเร็จ', async () => {
  const { chillpay } = await import('../supabase/functions/pay/chillpay.mjs'), empty = { TransactionId: 0, Amount: 0, OrderNo: null, PaymentStatus: 9, PaymentDescription: '', Currency: null, RouteNo: 0 };
  const look = (j, end = Date.now() + 6e4) => chillpay({ merchant: 'M1', apiKey: 'a', md5Key: 'b' }, async () => new Response(JSON.stringify(j))).look({ id: '11111111-1111-4111-8111-111111111111', satang: 6900, session: `cp|77|${end}|https://x.chillpay.co/q` });
  A.deepEqual(await look(empty), { state: 'open', url: 'https://x.chillpay.co/q' });
  A.deepEqual(await look(empty, Date.now() - 6e4), { state: 'open' });
  for (const j of [{ ...empty, ReturnCode: 1001 }, { ...empty, PaymentStatus: 0 }, { ...empty, OrderNo: 'x' }, { ...empty, TransactionId: 78 }, {}]) await A.rejects(look(j));
});
test('เลือกช่องทางจ่าย: ChillPay มีพร้อมเพย์กับบัตร ไม่ส่งมา = พร้อมเพย์ Stripe มีแค่พร้อมเพย์ ค่าแปลกไม่เปิดรายการ', async () => {
  const h = cpFake(), f = cpRpc(), run = await cpShops(h, f); A.deepEqual((await run('config', buy1)).ways, ['qr', 'card']);
  for (const [way, want] of [[undefined, 'bank_qrcode'], ['qr', 'bank_qrcode'], ['card', 'creditcard']]) {
    await run('checkout', { ...buy1, way }, '1.2.3.4'); const b = h.calls.at(-1).f; A.equal(b.get('ChannelCode'), want); A.equal(b.get('CheckSum'), md5(`M000001${NO}${NO}6900Indiz Idle gem1${want}764TH11.2.3.4K+/=SECRET`));
  }
  const n = h.calls.length; for (const way of ['creditcard', '__proto__', 'constructor', 5, '']) await A.rejects(run('checkout', { ...buy1, way }), { code: 400 }); A.equal(h.calls.length, n);
  const s = await mk(); A.deepEqual((await s.run('config', who)).ways, ['qr']); await A.rejects(s.run('checkout', { ...who, item: 'gem1', baht: 69, way: 'card' }), { code: 400 }); A.equal(s.h.calls.length, 0);
  const ui = fs.readFileSync(path.join(__dirname, '../game/ui.js'), 'utf8'), html = fs.readFileSync(path.join(__dirname, '../game/index.html'), 'utf8');
  for (const w of ['qr', 'card']) { A.match(ui, new RegExp(`const WAY = .*${w}: \\['${w}'`)); A.ok(html.includes(`id="i-${w}"`)); }
});
