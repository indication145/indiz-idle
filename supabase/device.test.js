// เครื่องที่จำไว้ (indiz_resume indiz_forget ใน setup.sql) กับ member.js ตัวจริง:  PGLITE=<โฟลเดอร์>/node_modules/@electric-sql/pglite node --test supabase/device.test.js
const test = require('node:test'), A = require('node:assert'), { PGLITE } = process.env, o = { skip: !PGLITE && 'ไม่ได้ตั้ง PGLITE' };
for (const s of ['indiz', 'indiz2']) test(`${s}: สลับเครื่องไม่ต้องเข้า Google ใหม่`, o, async () => {
  const { lab, rich } = require('./lab.js'), login = require('./login.js'), L = await lab(s), { db, one } = L;
  const google = async e => { await db.exec('reset role'); try { return (await db.exec(login(e).replace(/request\.uid/g, 't.uid').replace('public.indiz_login()', `public.${s}_login() r`))).at(-1).rows[0].r; } finally { await db.exec('reset role'); } };
  const open = async () => { const d = L.device('x'); await d.S.Member.ready; return d.S.Member; }, enter = async (M, e) => { const r = await google(e); M.use(r); return r; }, n = async e => (await one(`select count(*)::int n from ${s}.devices where email = $1`, [e])).n, age = (e, d) => db.exec(`update ${s}.devices set at = now() - interval '${d} days' where email = '${e}'; update ${s}.members set seen = now() - interval '${d} days' where email = '${e}'`);
  const e = 'a@gmail.com', phone = await open(), pc = await open(), sv = rich(); A.equal(phone.device, '');
  const r = await enter(phone, e); A.match(r.dev, /^[0-9a-f]{64}$/); A.equal(r.isNew, true); A.equal(phone.device, e); A.equal(await phone.save(sv), true); await enter(pc, e);
  A.ok(!JSON.stringify((await db.query(`select * from ${s}.devices`)).rows).includes(r.dev)); // เก็บเฉพาะแฮช
  // มือถือหลุด แล้วกลับมาด้วยปุ่มเดียว คอมหลุดแทน วนได้เรื่อยๆ
  A.equal(await phone.save(sv), false); A.equal(phone.email, ''); A.equal(phone.device, e);
  for (const [a, b] of [[phone, pc], [pc, phone], [phone, pc]]) { const q = await a.resume(); A.equal(q.email, e); A.ok(Object.keys(q.save.heroes).length); A.equal(q.dev, undefined); a.use(q); A.equal(await a.save({ ...sv, name: 'ใหม่' }), true); A.equal(await b.save(sv), false); }
  A.equal((await pc.resume()).save.name, 'ใหม่'); A.equal(await n(e), 2);
  // เล่นต่อเนื่องเกิน 7 วันโดยไม่ได้กดเข้าใหม่ (seen ใหม่ at เก่า) เครื่องยังไม่ถูกลืม แม้สลับไปเครื่องอื่นแล้ว
  const now = await pc.resume(); pc.use(now); await db.exec(`update ${s}.devices set at = now() - interval '9 days' where k = (select device from ${s}.members where email = '${e}')`); A.equal(await pc.save(sv), true);
  phone.use(await phone.resume()); pc.use(await pc.resume()); A.equal(await n(e), 2);
  // ไม่ได้เล่นเกิน 7 วัน = ต้องเข้า Google
  await age(e, 6.9); phone.use(await phone.resume()); await age(e, 7.1); await A.rejects(phone.resume(), x => x.code === 401); A.equal(phone.device, ''); await db.exec(`insert into ${s}.conf values ('keep', 14)`); pc.use(await pc.resume()); await db.exec(`delete from ${s}.conf where k = 'keep'`);
  // ออกจากบัญชี = ลืมเครื่องนี้  ลืมเครื่องอื่น = เหลือเครื่องนี้
  await enter(phone, e); await enter(phone, e); await new Promise(f => setTimeout(f, 50)); A.equal(await n(e), 2); A.equal(await phone.forgetOthers(), 1); await A.rejects(pc.resume(), x => x.code === 401); phone.use(await phone.resume());
  await phone.leave(); await phone.forgetMe(); A.equal(await n(e), 0); A.equal(phone.device, '');
  // กุญแจมั่วใช้ไม่ได้ ไม่แตะเครื่องคนอื่น
  await enter(pc, 'b@gmail.com'); for (const k of ['', null, 'x', r.dev]) { await A.rejects(L.call('anon', s + '_resume', { dev: k }), /Google อีกครั้ง/); A.equal((await L.call('anon', s + '_forget', { dev: k, others: true })).ok, false); } A.equal(await n('b@gmail.com'), 1);
  // ระงับ: เข้าไม่ได้แม้มีกุญแจ  ไม่เกิน 8 เครื่อง  เซฟรอบเก่าไม่ส่งกลับ
  await db.exec(`update ${s}.members set banned = 'โกง' where email = 'b@gmail.com'`); await A.rejects(pc.resume(), x => x.code === 403 && /ระงับ/.test(x.message)); A.equal(pc.device, 'b@gmail.com');
  const many = await open(); let last; for (let i = 0; i < 12; i++) last = await google('c@gmail.com'); A.equal(await n('c@gmail.com'), 8); many.use(last); A.equal(await many.save(sv), true); await db.exec(`insert into ${s}.conf values ('era', 1) on conflict (k) do update set v = 1`); A.equal((await many.resume()).save, null);
  for (const q of ['enter(text, text)', 'keep_days()']) A.equal((await one(`select has_function_privilege('anon', '${s}.${q}', 'execute') p`)).p, false); await db.exec('set role anon'); await A.rejects(db.query(`select * from ${s}.devices`), /permission denied/); await db.exec('reset role'); await db.close();
});
