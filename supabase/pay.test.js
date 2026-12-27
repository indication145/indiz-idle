// ทดสอบ pay.sql + functions/pay/pay.mjs กับ PostgreSQL จริงในเครื่อง (PGlite ไม่ต้องลงฐานข้อมูล) ใช้ Stripe ปลอม
// ลงนอกโปรเจกต์: npm i @electric-sql/pglite  แล้วรัน  PGLITE=<โฟลเดอร์>/node_modules/@electric-sql/pglite node --test supabase/pay.test.js
const test = require('node:test'), A = require('node:assert'), fs = require('fs'), path = require('path'), { pathToFileURL } = require('url'), { PGLITE } = process.env, o = { skip: !PGLITE && 'ไม่ได้ตั้ง PGLITE' };
const read = f => fs.readFileSync(path.join(__dirname, f), 'utf8');
const ARGS = { me: ['srv', 'token'], new: ['srv', 'token', 'item', 'satang', 'live', 'once'], session: ['id', 'session'], due: ['srv', 'token', 'live', 'force'], mark: ['id', 'ok'], list: ['srv', 'token', 'live'], ack: ['srv', 'token', 'ids'] };
test('ซื้อ จ่าย รับของ แจ้งรับ แยกบัญชีและเซิร์ฟเวอร์', o, async () => {
  const { PGlite } = await import(pathToFileURL(path.join(path.resolve(PGLITE), 'dist/index.js'))), { shop } = await import('./functions/pay/pay.mjs'), db = new PGlite();
  await db.exec(`create role anon; create role authenticated; create role service_role; create schema auth; create table auth.identities (user_id uuid, provider text, identity_data jsonb, last_sign_in_at timestamptz);
    create function auth.uid() returns uuid language sql as 'select null::uuid'; alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;`);
  const setup = read('setup.sql'), pay = read('pay.sql'); await db.exec(setup); await db.exec(pay); await db.exec(pay); // รันซ้ำได้
  await db.exec(setup.replace(/\bindiz(?=\.|_)/g, 'indiz2').replace(/\b(schema|exists) indiz\b/g, '$1 indiz2')); // เซิร์ฟเวอร์ 2
  for (const [s, e, t] of [['indiz', 'a@x', 'A'], ['indiz', 'b@x', 'B'], ['indiz2', 'a@x', 'A2']]) await db.query(`insert into ${s}.members (email, token) values ($1, encode(sha256(convert_to($2, 'UTF8')), 'hex'))`, [e, t]);
  await db.exec("insert into indiz.pay_testers values ('a@x')");
  const rpc = async (fn, b) => {
    A.deepEqual(Object.keys(b).sort(), [...ARGS[fn]].sort(), fn); await db.exec('set role service_role');
    try { return (await db.query(`select public.indiz_pay_${fn}(${ARGS[fn].map((k, i) => `${k} => $${i + 1}`)}) as r`, ARGS[fn].map(k => b[k]))).rows[0].r; }
    catch (e) { const m = /^PT(4\d\d)$/.exec(e.code); throw m ? Object.assign(new Error(e.message), { code: +m[1] }) : e; } finally { await db.exec('reset role'); }
  };
  let n = 0; const S = {}, http = async (url, q) => {
    if (q.method !== 'POST') return { ok: true, json: async () => S[url.split('/').pop()] };
    const f = q.body, id = 'cs_' + ++n; S[id] = { id, url: 'https://pay/' + id, status: 'open', payment_status: 'unpaid', currency: 'thb', livemode: false, amount_total: +f.get('line_items[0][price_data][unit_amount]'), client_reference_id: f.get('client_reference_id') };
    return { ok: true, json: async () => S[id] };
  };
  const run = shop({ key: 'sk_test_x', rpc, http, site: 'https://g/', log: (...a) => A.fail(a.join(' ')) }), a = { srv: 1, token: 'A' }, b = { srv: 1, token: 'B' }, a2 = { srv: 2, token: 'A2' }, none = { orders: [], pending: 0 };
  const wait = () => db.exec("update indiz.pay_orders set checked = '-infinity'"), on = async w => (await run('config', w)).enabled;
  A.deepEqual([await on(a), await on(b), await on({ srv: 3, token: 'A' }), await on({ srv: 1, token: 'zzz' })], [true, false, false, false]);
  const u = await run('checkout', { ...a, item: 'starter', baht: 35 }); A.deepEqual(await run('checkout', { ...a, item: 'starter', baht: 35 }), { ...u, old: true }); A.equal(n, 1); // หน้าเดิม
  A.deepEqual(await run('orders', a), { orders: [], pending: 1 }); S.cs_1.payment_status = 'paid'; S.cs_1.status = 'complete'; await wait();
  const l = await run('orders', a), ids = l.orders.map(x => x.id); A.equal(ids.length, 1); A.equal(l.orders[0].item, 'starter'); A.equal(l.pending, 0); A.deepEqual(await run('orders', a), l); // ยังไม่แจ้งรับ = ได้ซ้ำ
  A.deepEqual(await run('orders', b), none); A.deepEqual(await run('orders', a2), none);
  await run('ack', { ...b, ids }); await run('ack', { ...a2, ids }); A.equal((await run('orders', a)).orders.length, 1); // คนอื่นหรือเซิร์ฟเวอร์อื่นแจ้งแทนไม่ได้
  await run('ack', { ...a, ids }); A.deepEqual(await run('orders', a), none); await A.rejects(run('checkout', { ...a, item: 'starter', baht: 35 }), { code: 409 });
  await run('checkout', { ...a2, item: 'starter', baht: 35 }); // เซิร์ฟเวอร์ 2 ซื้อแพ็กครั้งเดียวของตัวเองได้
  await run('checkout', { ...a, item: 'gem1', baht: 69 }); S['cs_' + n].status = 'expired'; await wait(); A.deepEqual(await run('orders', a), none);
  await A.rejects(rpc('new', { srv: 1, token: 'B', item: 'gem1', satang: 6900, live: false, once: false }), { code: 403 }); // ฐานข้อมูลกันคนที่ไม่ใช่ผู้ทดสอบอีกชั้น
  await db.exec("insert into indiz.hits values ('pay:a@x', 10, now() + interval '5 minutes') on conflict (k) do update set n = 10"); await A.rejects(run('checkout', { ...a, item: 'gem1', baht: 69 }), { code: 429 });
  for (const role of ['anon', 'authenticated']) {
    await db.exec('set role ' + role);
    for (const q of ["public.indiz_pay_list(1, 'A', false)", 'public.indiz_pay_mark(gen_random_uuid(), true)', "public.indiz_pay_new(1, 'A', 'gem1', 1, false, false)", "indiz.pay_who(1, 'A')"]) await A.rejects(db.query('select ' + q), /permission denied/, role + ' ' + q);
    await db.exec('reset role');
  }
});
