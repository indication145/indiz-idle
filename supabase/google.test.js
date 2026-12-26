// ทดสอบป้ายและตัวกรอง "ผูก Google" ใน admin.sql กับ PostgreSQL ทดลอง:  PG_URL=postgres://... node --test supabase/google.test.js  ห้ามชี้ไปโปรเจกต์จริง
const test = require('node:test'), A = require('node:assert'), { execFileSync } = require('child_process'), login = require('./login.js'), { PG_URL } = process.env, o = { skip: !PG_URL && 'ไม่ได้ตั้ง PG_URL' };
const sql = q => execFileSync('psql', [PG_URL, '-v', 'ON_ERROR_STOP=1', '-qAtc', q], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim(), P = 'l' + process.pid, U = '22222222-2222-2222-2222-222222222222';
const adm = (n, a) => JSON.parse(sql(`set request.uid = '${U}'; set role authenticated; select public.indiz_admin_${n}(${a})`)), list = g => adm('list', `'${P}', 'seen', 0${g === undefined ? '' : ', ' + g}`), add = (e, best = 1) => sql(`insert into indiz.members (email, best) values ('${e}', ${best})`);
test('แยกคนที่ผูก Google แล้วกับยังไม่ผูก ตรงกับบัญชีที่ indiz_login ใช้จริง', o, () => {
  sql(`insert into auth.users values ('${U}', 'gm2@example.com') on conflict do nothing`); sql("select indiz.admin_add('gm2@example.com')");
  const a = P + 'a@gmail.com', b = P + 'b@gmail.com', dot = P + '.c@gmail.com', x = P + 'd@gmail.com', xd = P + '.d@gmail.com', bad = P + 'e@gmail.com', pw = P + 'f@gmail.com';
  sql(login(a)); add(b); add(dot, 5); sql(login(P + 'c@gmail.com')); add(x, 1); add(xd, 50); sql(login(x)); add(bad); add(pw); const gone = P + 'z@gmail.com'; sql(login(gone)); sql(`select indiz.remove('${gone}')`); // ลบสมาชิกแล้วแต่ยังมีชื่อใน Google ต้องไม่ทำให้ตัวกรองเพี้ยน
  for (const [e, k] of [[bad, { verified: false }], [pw, { provider: 'email' }]]) A.throws(() => sql(login(e, k)));
  const on = list(true), off = list(false), all = list(); A.deepEqual(on.list.map(r => r.email).sort(), [a, dot, x].sort()); A.deepEqual(off.list.map(r => r.email).sort(), [b, xd, bad, pw].sort());
  A.equal(on.total, 3); A.equal(off.total, 4); A.equal(all.total, 7); A.ok(on.list.every(r => r.google === true) && off.list.every(r => r.google === false));
  A.equal(adm('get', `'${a}'`).google, true); A.equal(adm('get', `'${b}'`).google, false); const m = adm('me', ''); A.ok(m.google >= 3 && m.google <= m.members);
  add(P + '9@ai.indiz'); A.equal(list(false).total, 4, 'AI ไม่อยู่ในกลุ่มยังไม่ผูก'); A.equal(list().total, 8);
  A.throws(() => sql("set role anon; select public.indiz_admin_list('', 'seen', 0, true)"), e => /permission denied/.test(e.stderr)); A.equal(sql("select count(*) from pg_proc where proname = 'indiz_admin_list'"), '1');
});
