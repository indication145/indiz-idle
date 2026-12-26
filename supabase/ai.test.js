// ทดสอบผู้เล่น AI: สมองทดสอบได้เสมอ ส่วน SQL ใช้ PostgreSQL ทดลอง:  PG_URL=postgres://... node --test supabase/ai.test.js  ห้ามชี้ไปโปรเจกต์จริง
const test = require('node:test'), A = require('node:assert'), { execFileSync } = require('child_process'), Core = require('../game/core.js'), { PG_URL } = process.env, o = { skip: !PG_URL && 'ไม่ได้ตั้ง PG_URL' };
const sql = q => execFileSync('psql', [PG_URL, '-v', 'ON_ERROR_STOP=1', '-qAtc', q], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim(), fails = (q, re) => A.throws(() => sql(q), e => re.test(e.stderr)), W = 'ai1@ai.indiz';
test('ขอเล่นและส่งเซฟได้เฉพาะ AI ที่มีรหัส', o, async () => {
  const { play } = await import('./functions/ai-play/play.mjs'), key = sql('select key from indiz.ai_key'), take = (k = key, w = W) => sql(`set role service_role; select public.indiz_ai_take('${k}', '${w}')`), put = (w, s) => sql(`set role service_role; select public.indiz_ai_put('${key}', '${w}', '${JSON.stringify(s)}')`);
  sql(`update indiz.members set save = null, best = 0, banned = null where email = '${W}'; update indiz.ai set ran = null, plays = '[[1200,30]]' where email = '${W}'; delete from indiz.mail where email = '${W}'`);
  for (const r of ['anon', 'authenticated']) fails(`set role ${r}; select public.indiz_ai_take('${key}', '${W}')`, /permission denied/);
  A.throws(() => take('x'.repeat(64)), e => /รหัสไม่ถูกต้อง/.test(e.stderr)); sql(`insert into indiz.mail (email, ops) values ('${W}', '{"add": {"gems": 7}}')`);
  const b = JSON.parse(take()); A.equal(b.save, null); A.equal(b.mail.length, 1); A.equal(take(), '', 'ขอซ้ำทันทีไม่ได้'); const s = play(Core, { ...b, min: 1 }); put(W, s);
  A.equal(sql(`select best || ' ' || (save->>'name') from indiz.members where email = '${W}'`), `${s.best} ${b.name}`); A.equal(sql(`select count(*) from indiz.mail where email = '${W}' and done is null`), '0');
  sql(`insert into indiz.members (email, best) values ('real@example.com', 3) on conflict do nothing`); A.throws(() => put('real@example.com', s), e => /ไม่ใช่ผู้เล่น AI/.test(e.stderr)); A.equal(take(key, 'real@example.com'), '');
  const on = t => sql(`select indiz.ai_on('${W}', '[[1200,30]]', '2026-12-27 00:00+07'::timestamptz + interval '${t} minutes')`), n = Array.from({ length: 144 }, (_, i) => on(i * 10)).filter(x => x === 't').length; A.equal(n, 3, 'วันละ 30 นาที = 3 รอบ');
  sql(`update indiz.ai set ran = now() - interval '1 hour', plays = '[[0,1440]]' where email = '${W}'; update indiz.members set banned = 'พัก' where email = '${W}'`); A.equal(take(), '', 'ระงับแล้วไม่เล่น'); sql(`update indiz.members set banned = null where email = '${W}'`);
});
