// ทดสอบกล่องจดหมายใน setup.sql และ admin.sql กับ PostgreSQL ทดลอง:  PG_URL=postgres://... node --test supabase/mail.test.js  ห้ามชี้ไปโปรเจกต์จริง
// ฐานทดลองต้องมี role anon authenticated service_role กับ auth.users (id uuid, email text) และ auth.uid() ที่อ่านจาก request.uid
const test = require('node:test'), A = require('node:assert'), { execFileSync } = require('child_process'), { newSave } = require('../game/core.js'), login = require('./login.js'), { PG_URL } = process.env, o = { skip: !PG_URL && 'ไม่ได้ตั้ง PG_URL' };
const sql = q => execFileSync('psql', [PG_URL, '-v', 'ON_ERROR_STOP=1', '-qAtc', q], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim(), q = v => v === null || v === undefined ? 'null' : typeof v === 'number' ? v : `'${(typeof v === 'object' ? JSON.stringify(v) : v).replace(/'/g, "''")}'`;
const fails = (f, re) => A.throws(f, e => re.test(e.stderr)), tag = 'm' + process.pid, who = n => `${tag}${n}@example.com`, U = '11111111-1111-1111-1111-111111111111';
const adm = (n, ...a) => JSON.parse(sql(`set request.uid = '${U}'; select public.indiz_admin_${n}(${a.map(q).join(', ')})`)), save = (token, mail = []) => JSON.parse(sql(`select public.indiz_save(${q(token)}, ${q({ ...newSave(), heroes: { suriyan: { lv: 1, star: 1, dup: 0 } }, mail })})`)).mail;
let k = 0; const send = (e, ops, note = '', ...more) => adm('send', e, ops, note, `${tag}-key-${k++}`, ...more);
test('ส่ง รับ หมดเวลา และสิทธิ์', o, () => {
  sql(`insert into auth.users values ('${U}', 'gm@example.com') on conflict do nothing`); sql(`select indiz.admin_add('gm@example.com')`);
  const t = Object.fromEntries(['a', 'b'].map(n => [n, JSON.parse(sql(login(who(n)))).token]));
  A.equal(send(who('a'), { add: { gems: 5 } }, 'ขอโทษ', 'ชดเชย', 'sorry', 7).count, 1); let m = save(t.a); A.equal(m.length, 1); A.deepEqual(Object.keys(m[0]).sort(), ['at', 'id', 'kind', 'note', 'ops', 'title', 'until']); A.deepEqual([m[0].kind, m[0].title, m[0].note], ['sorry', 'ชดเชย', 'ขอโทษ']); A.ok(Math.abs(Date.parse(m[0].until) - Date.now() - 7 * 864e5) < 6e4); A.equal(save(t.b).length, 0);
  A.equal(save(t.a, [m[0].id]).length, 0); A.ok(adm('get', who('a')).mail[0].done);
  A.ok(send(null, { add: { gems: 1 } }).count >= 2); m = save(t.b); A.deepEqual([m[0].kind, m[0].until], ['gift', null]);
  send(who('b'), { set: { gems: 9 } }, '', '', 'gift', 7); m = save(t.b).find(x => x.kind === 'fix'); A.equal(m.until, null); send(who('b'), { add: { gems: -9 } }); A.equal(save(t.b).filter(x => x.kind === 'fix').length, 2);
  A.equal(send(who('b'), {}, 'สวัสดี', 'ข่าว', 'info', 0).count, 1); sql(`update indiz.mail set until = now() - interval '1 minute' where email = '${who('b')}' and kind = 'info'`); A.ok(!save(t.b).some(x => x.kind === 'info'));
  const p = adm('me').pending; sql(`update indiz.mail set until = now() + interval '1 day' where email = '${who('b')}' and kind = 'info'`); A.equal(adm('me').pending, p + 1); const id = save(t.b).find(x => x.kind === 'info').id; A.ok(adm('cancel', id).ok); fails(() => adm('cancel', id), /รับไปแล้ว/);
  for (let i = 0; i < 55; i++) sql(`insert into indiz.mail (email, ops) values ('${who('b')}', '{"add": {"gold": 1}}')`); send(who('b'), { set: { gold: 1 } }); m = save(t.b); A.equal(m.length, 50); A.equal(m.filter(x => x.kind === 'fix').length, 3);
});
test('ข้อมูลผิดถูกปฏิเสธ กดซ้ำไม่ส่งซ้ำ แบบเก่า 4 ค่ายังใช้ได้', o, () => {
  fails(() => send(null, { set: { gems: 1 } }), /เฉพาะการเพิ่ม/); fails(() => send(null, { add: { gems: -1 } }), /เฉพาะการเพิ่ม/); fails(() => send(who('a'), {}), /ต้องมีของหรือข้อความ/); fails(() => send(who('a'), { add: {} }, 'x'), /1 ถึง 60/);
  fails(() => send(who('a'), { add: { gems: 1 } }, '', '', 'zzz'), /ประเภท/); fails(() => send(who('a'), { add: { gems: 1 } }, '', '', 'gift', 999), /จำนวนวัน/); fails(() => send('no@example.com', { add: { gems: 1 } }), /ไม่พบผู้เล่น/);
  const a = [who('a'), { add: { gems: 1 } }, 'x', tag + '-same-key']; A.equal(adm('send', ...a).count, 1); A.equal(adm('send', ...a).again, true);
  fails(() => sql(`select public.indiz_admin_send('${who('a')}', '{"add": {"gems": 1}}', '', '${tag}-nobody')`), /ไม่มีสิทธิ์/);
  for (const [r, w] of [['anon', 'f'], ['authenticated', 't']]) A.equal(sql(`select has_function_privilege('${r}', 'public.indiz_admin_send(text, jsonb, text, text, text, text, int)', 'execute')`), w); A.equal(sql(`select count(*) from pg_proc where proname = 'indiz_admin_send'`), '1');
});
