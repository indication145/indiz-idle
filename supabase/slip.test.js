// ทดสอบ slip.sql กับ PostgreSQL จริงในเครื่อง (PGlite)  PGLITE=<โฟลเดอร์>/node_modules/@electric-sql/pglite node --test supabase/slip.test.js
const test = require('node:test'), A = require('node:assert'), fs = require('fs'), path = require('path'), { pathToFileURL } = require('url'), { PGLITE } = process.env;
const read = f => fs.readFileSync(path.join(__dirname, f), 'utf8'), jpg = n => Buffer.concat([Buffer.from([255, 216, 255, 224]), Buffer.alloc(400, n)]).toString('base64');
test('ส่งสลิป ตรวจ รับของ แยกบัญชีและเซิร์ฟเวอร์', { skip: !PGLITE && 'ไม่ได้ตั้ง PGLITE' }, async () => {
  const { PGlite } = await import(pathToFileURL(path.join(path.resolve(PGLITE), 'dist/index.js'))), db = new PGlite();
  await db.exec(`create role anon; create role authenticated; create role service_role; grant usage on schema public to anon, authenticated; create schema auth; create table auth.users (id uuid primary key, email text); create table auth.identities (user_id uuid, provider text, identity_data jsonb, last_sign_in_at timestamptz);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('t.uid', true), '')::uuid $$; grant usage on schema auth to anon, authenticated; alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;`);
  for (const f of ['setup.sql', 'arena.sql', 'raid.sql', 'admin.sql', 'server2.sql', 'pay.sql', 'slip.sql', 'slip.sql']) await db.exec(read(f)); // slip รันซ้ำได้
  const uid = '00000000-0000-0000-0000-000000000001'; await db.exec(`insert into auth.users values ('${uid}', 'boss@x'), ('00000000-0000-0000-0000-000000000002', 'z@x')`); await db.exec("select indiz.admin_add('boss@x')");
  for (const [s, e, t] of [['indiz', 'a@x', 'A'], ['indiz', 'b@x', 'B'], ['indiz2', 'a@x', 'A2'], ['indiz2', 'b@x', 'B2']]) await db.query(`insert into ${s}.members (email, token) values ($1, encode(sha256(convert_to($2, 'UTF8')), 'hex'))`, [e, t]);
  await db.exec("insert into indiz.pay_testers values ('a@x')");
  const as = (role, who = '') => async (fn, ...v) => { await db.exec(`set role ${role}; set t.uid = '${who}'`); try { return (await db.query(`select public.indiz_${fn}(${v.map((_, i) => '$' + (i + 1)).join(', ')}) as r`, v)).rows[0].r; } finally { await db.exec('reset role'); } };
  const p = as('anon'), ad = as('authenticated', uid), no = (f, code) => A.rejects(f, e => e.code === code || A.fail(e.code + ' ' + e.message));
  // ปิดอยู่: ซื้อไม่ได้ เปิดร้านต้องมี QR กับชื่อ
  A.deepEqual(await p('slip_config', 2, 'A2'), { use: false, on: false, test: false, waiting: 0 }); await no(p('slip_open', 2, 'A2', 'gem1'), 'PT503'); await no(ad('admin_slip_box', 2, true, null, null), 'PT400'); await no(ad('admin_slip_box', 2, null, null, 'AAAA'), 'PT400');
  await ad('admin_slip_box', 2, true, 'ร้านทดสอบ', jpg(9)); await ad('admin_slip_box', 1, true, 'ร้านทดสอบ', jpg(9));
  A.deepEqual(await p('slip_config', 2, 'A2'), { use: true, on: true, test: false, waiting: 0 }); A.equal((await p('slip_config', 2, 'zzz')).on, true); A.deepEqual(await p('slip_open', 2, 'A2', 'gem1'), { pp: '', qr: jpg(9), name: 'ร้านทดสอบ', test: false, baht: 69 });
  // เลขพร้อมเพย์: ใช้แทนรูปได้ ผิดรูปแบบไม่รับ ลบเลขแล้วกลับไปใช้รูป
  for (const v of ['123', '9812345678', 'x']) await no(ad('admin_slip_box', 2, null, null, null, v), 'PT400'); const box = await ad('admin_slip_box', 2, null, null, null, '081-234 5678'); A.equal(box.pp, '0812345678'); A.equal(box.open, true);
  let o = await p('slip_open', 2, 'A2', 'gem1'); A.deepEqual([o.pp, o.qr], ['0812345678', null]); await ad('admin_slip_box', 2, true, 'ร้านทดสอบ', null); A.equal((await p('slip_open', 2, 'A2', 'gem1')).pp, '0812345678');
  await db.exec('update indiz.pay_box set qr = null where srv = 2'); A.equal((await p('slip_config', 2, 'A2')).use, true); await no(ad('admin_slip_box', 2, null, null, null, ''), 'PT400'); await ad('admin_slip_box', 2, null, null, jpg(9), ''); A.equal((await p('slip_open', 2, 'A2', 'gem1')).qr, jpg(9));
  A.ok(!JSON.stringify((await db.query('select data from indiz2.audit')).rows).includes('0812345678')); // บันทึกไม่เก็บเลขเต็ม
  A.equal((await p('slip_config', 1, 'A')).on, true); A.equal((await p('slip_config', 1, 'B')).on, false); await no(p('slip_open', 1, 'B', 'gem1'), 'PT503'); // TEST เฉพาะผู้ทดสอบ
  // ส่ง: ราคา รูป และบัญชีต้องถูก กดซ้ำได้รายการเดิม
  await no(p('slip_send', 2, 'zzz', 'gem1', 69, jpg(1)), 'PT401'); await no(p('slip_send', 2, 'A2', 'gem1', 1, jpg(1)), 'PT409'); await no(p('slip_send', 2, 'A2', 'nope', 69, jpg(1)), 'PT400'); await no(p('slip_send', 2, 'A2', 'gem1', 69, Buffer.alloc(400, 1).toString('base64')), 'PT400'); await no(p('slip_send', 2, 'A2', 'gem1', 69, '<svg>'.repeat(99)), 'PT400');
  const { id } = await p('slip_send', 2, 'A2', 'gem1', 69, jpg(1)); A.equal((await p('slip_send', 2, 'A2', 'gem1', 69, jpg(1))).id, id);
  const w = await p('slip_list', 2, 'A2'); A.equal(w.pending, 1); A.deepEqual(w.orders, []); A.equal(w.slips[0].state, 'pending'); A.equal((await p('slip_list', 2, 'B2')).slips.length, 0); A.equal((await p('slip_list', 1, 'A')).slips.length, 0);
  // แอดมินเท่านั้นที่ดูและอนุมัติ
  const row = (await ad('admin_slips', 2, 'pending', 0)); A.equal(row.pending, 1); A.equal(row.list[0].email, 'a@x'); A.equal(+row.list[0].baht, 69); A.equal(row.list[0].live, true); A.equal(row.box.qr, true); A.equal((await ad('admin_slips', 1, 'pending', 0)).pending, 0);
  A.equal((await ad('admin_slip_img', id)).img, jpg(1)); const z = as('authenticated', '00000000-0000-0000-0000-000000000002');
  for (const [f, ...v] of [['admin_slips', 2, 'pending', 0], ['admin_slip_img', id], ['admin_slip_ref', id, ''], ['admin_slip_do', id, true, null], ['admin_slip_box', 2, false, null, null]]) { await no(z(f, ...v), 'PT403'); await no(p(f, ...v), '42501'); }
  await no(ad('admin_slip_do', id, false, ' '), 'PT400'); await ad('admin_slip_do', id, false, 'ยอดไม่เข้า'); A.equal((await p('slip_list', 2, 'A2')).slips[0].why, 'ยอดไม่เข้า'); await no(ad('admin_slip_do', id, false, 'x'), 'PT409');
  await ad('admin_slip_do', id, true, null); await no(ad('admin_slip_do', id, true, null), 'PT409'); await no(ad('admin_slip_do', id, false, 'x'), 'PT409'); // กดซ้ำไม่ได้ของซ้ำ
  A.deepEqual((await p('slip_list', 2, 'A2')).orders, [{ id, item: 'gem1' }]); A.equal((await p('slip_config', 2, 'A2')).waiting, 1); A.equal(+(await ad('admin_slips', 2, 'done', 0)).sum, 69);
  await p('slip_ack', 2, 'B2', [id]); A.equal((await p('slip_list', 2, 'A2')).orders.length, 1); await p('slip_ack', 2, 'A2', [id]); A.equal((await p('slip_list', 2, 'A2')).orders.length, 0); // คนอื่นรับแทนไม่ได้
  // รูปซ้ำข้ามบัญชีมีเตือน แพ็กครั้งเดียวได้ครั้งเดียว
  const c = await p('slip_send', 2, 'B2', 'starter', 35, jpg(1)); A.equal(+(await ad('admin_slips', 2, 'pending', 0)).list[0].same, 1); await no(p('slip_send', 2, 'B2', 'starter', 35, jpg(2)), 'PT409');
  await ad('admin_slip_do', c.id, false, 'รูปซ้ำ'); const d = await p('slip_send', 2, 'B2', 'starter', 35, jpg(3)); await ad('admin_slip_do', d.id, true, null); await no(ad('admin_slip_do', c.id, true, null), 'PT409'); await no(p('slip_open', 2, 'B2', 'starter'), 'PT409');
  for (const n of [4, 5, 6]) await p('slip_send', 2, 'B2', 'gem1', 69, jpg(n)); await no(p('slip_send', 2, 'B2', 'gem1', 69, jpg(7)), 'PT409'); // รอตรวจไม่เกิน 3
  // เลขรายการโอนจาก QR: เงินก้อนเดียวอนุมัติได้รายการเดียว แม้รูปต่างกันหรือคนละบัญชี  รายการทดสอบไม่ปนเงินจริง
  const [k, m] = (await ad('admin_slips', 2, 'pending', 0)).list, R = '004:016361201751ABC00001'; A.equal(k.ref, null); await no(ad('admin_slip_ref', k.id, 'x'), 'PT400');
  A.deepEqual(await ad('admin_slip_ref', m.id, ''), { ref: '', near: 0, dup: 0 }); A.deepEqual(await ad('admin_slip_ref', k.id, R), { ref: R, near: 0, dup: 0 }); A.deepEqual(await ad('admin_slip_ref', m.id, R), { ref: R, near: 1, dup: 0 }); A.equal((await ad('admin_slip_ref', m.id, '')).ref, R);
  await ad('admin_slip_do', k.id, true, null); A.equal((await ad('admin_slips', 2, 'pending', 0)).list.find(v => v.id === m.id).dup, 1); await no(ad('admin_slip_do', m.id, true, null), 'PT409'); await ad('admin_slip_do', m.id, false, 'สลิปซ้ำ'); await no(ad('admin_slip_do', m.id, true, null), 'PT409');
  // ปิดร้านแล้วของที่อนุมัติยังรับได้  เซิร์ฟเวอร์ TEST ไม่นับเป็นเงินจริง
  await ad('admin_slip_box', 2, false, null, null); A.equal((await p('slip_list', 2, 'B2')).orders.length, 2); A.equal((await p('slip_config', 2, 'B2')).use, false);
  const e = await p('slip_send', 1, 'A', 'plus', 399, jpg(8)); A.equal((await ad('admin_slip_ref', e.id, R)).near, 0); await ad('admin_slip_do', e.id, true, null); A.equal(+(await ad('admin_slips', 1, 'done', 0)).sum, 0); A.equal((await db.query('select live from indiz.pay_orders where id = $1', [e.id])).rows[0].live, false);
  // ลบรูปหลัง 90 วัน  บันทึกแอดมินแยกเซิร์ฟเวอร์  ตารางเรียกตรงไม่ได้
  await db.exec("update indiz.pay_slips set done = now() - interval '91 days' where done is not null"); await ad('admin_slips', 2, 'done', 0); A.equal((await ad('admin_slip_img', id)).img, null); A.equal((await db.query('select count(*)::int as n from indiz.pay_slips where img is null and done is null')).rows[0].n, 0);
  A.ok((await db.query("select count(*)::int as n from indiz2.audit where act like 'slip%'")).rows[0].n >= 6); A.equal((await db.query("select count(*)::int as n from indiz.audit where act = 'slip_ok'")).rows[0].n, 1);
  for (const r of ['anon', 'authenticated']) { await db.exec('set role ' + r); for (const q of ['select * from indiz.pay_slips', "select indiz.slip_who(2, 'A2', 'gem1')"]) await A.rejects(db.query(q), /permission denied/); await db.exec('reset role'); }
});
