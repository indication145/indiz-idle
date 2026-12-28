// ทดสอบผู้เล่น AI: สมองทดสอบได้เสมอ ส่วน SQL ใช้ PostgreSQL ทดลอง:  PG_URL=postgres://... node --test supabase/ai.test.js  ห้ามชี้ไปโปรเจกต์จริง
const test = require('node:test'), A = require('node:assert'), { execFileSync } = require('child_process'), Core = require('../game/core.js'), { PG_URL } = process.env, o = { skip: !PG_URL && 'ไม่ได้ตั้ง PG_URL' };
const sql = q => execFileSync('psql', [PG_URL, '-v', 'ON_ERROR_STOP=1', '-qAtc', q], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim(), fails = (q, re) => A.throws(() => sql(q), e => re.test(e.stderr)), W = 'ai1@ai.indiz';
test('ขอเล่นและส่งเซฟได้เฉพาะ AI ที่มีรหัส', o, async () => {
  const { play } = await import('./functions/ai-play/play.mjs'), key = sql('select key from indiz.ai_key'), take = (k = key, w = W) => sql(`set role service_role; select public.indiz_ai_take('${k}', '${w}')`), put = (w, s) => sql(`set role service_role; select public.indiz_ai_put('${key}', '${w}', '${JSON.stringify(s)}')`);
  sql(`insert into indiz.members (email) values ('${W}') on conflict do nothing; insert into indiz.ai (email, name, plays) values ('${W}', 'AI ทดสอบ', '[[1200,30]]') on conflict do nothing`); // เซิร์ฟเวอร์ 1 ไม่มี AI แล้ว ใส่เองเพื่อทดสอบฟังก์ชัน
  sql(`update indiz.members set save = null, best = 0, banned = null where email = '${W}'; update indiz.ai set ran = null, plays = '[[1200,30]]' where email = '${W}'; delete from indiz.mail where email = '${W}'`);
  for (const r of ['anon', 'authenticated']) fails(`set role ${r}; select public.indiz_ai_take('${key}', '${W}')`, /permission denied/);
  A.throws(() => take('x'.repeat(64)), e => /รหัสไม่ถูกต้อง/.test(e.stderr)); sql(`insert into indiz.mail (email, ops) values ('${W}', '{"add": {"gems": 7}}')`);
  const b = JSON.parse(take()); A.equal(b.save, null); A.equal(b.mail.length, 1); A.equal(take(), '', 'ขอซ้ำทันทีไม่ได้'); const s = play(Core, { ...b, min: 1 }); put(W, s);
  A.equal(sql(`select best || ' ' || (save->>'name') from indiz.members where email = '${W}'`), `${s.best} ${b.name}`); A.equal(sql(`select count(*) from indiz.mail where email = '${W}' and done is null`), '0');
  sql(`insert into indiz.members (email, best) values ('real@example.com', 3) on conflict do nothing`); A.throws(() => put('real@example.com', s), e => /ไม่ใช่ผู้เล่น AI/.test(e.stderr)); A.equal(take(key, 'real@example.com'), '');
  const on = t => sql(`select indiz.ai_on('${W}', '[[1200,30]]', '2026-12-27 00:00+07'::timestamptz + interval '${t} minutes')`), n = Array.from({ length: 144 }, (_, i) => on(i * 10)).filter(x => x === 't').length; A.equal(n, 3, 'วันละ 30 นาที = 3 รอบ');
  sql(`update indiz.ai set ran = now() - interval '1 hour', plays = '[[0,1440]]' where email = '${W}'; update indiz.members set banned = 'พัก' where email = '${W}'`); A.equal(take(), '', 'ระงับแล้วไม่เล่น'); sql(`update indiz.members set banned = null where email = '${W}'`);
});
test('AI ใช้ token ของรอบบุกอารีน่าและตีบอสโลกผ่านฟังก์ชันจริง', o, async () => {
  const { versus } = await import('./functions/ai-play/versus.mjs'), key = sql('select key from indiz.ai_key'), team = ['suriyan', 'tharawadi', 'chandra', 'phana'], base = Core.cleanSave({ v: 1, best: 40, stage: 40, name: 'คน', heroes: Object.fromEntries(team.map(id => [id, { lv: 50, star: 3, dup: 0 }])), team, teams: [team, [], []] }), J = JSON.stringify(base);
  sql(`insert into indiz.members (email, best, save) values ('foe@example.com', 40, '${J}') on conflict (email) do update set best = 40, save = excluded.save; update indiz.members set save = '${J}', best = 40, banned = null where email = '${W}'; delete from indiz.arena where email = '${W}'; delete from indiz.raid_hits where email = '${W}'; delete from indiz.fights where email = '${W}'; update indiz.ai set ran = null where email = '${W}'`);
  const b = JSON.parse(sql(`set role service_role; select public.indiz_ai_take('${key}', '${W}')`)); A.equal(b.token.length, 64);
  const T = { foe: 'uuid', pts: 'int', match: 'uuid', win: 'boolean', dmg: 'bigint' }, call = async (fn, x) => JSON.parse(sql(`set role service_role; select public.indiz_${fn}('${b.token}'${Object.entries(x).map(([k, v]) => `, ${k} => ${v === null ? 'null' : `'${v}'`}::${T[k]}`).join('')})`)), err = [];
  const s = await versus({ Core, Arena: require('../game/arena.js'), Raid: require('../game/raid.js') }, { save: b.save, now: Date.now(), call, log: e => err.push(e) }); A.deepEqual(err, []); A.equal(s.arena.n, 1); A.equal(s.raid.n, 1); A.ok(s.raid.dmg > 0);
  A.equal(sql(`select (select n || ' ' || (win + lose) || ' ' || pts from indiz.arena where email = '${W}') || ' ' || (select dmg from indiz.raid_hits where email = '${W}')`), `1 1 ${s.arena.pts} ${s.raid.dmg}`);
});
test('เซิร์ฟเวอร์ 2 (รัน server2.sql กับ ai2.sql ก่อน): 10 ตัวแยกจากเซิร์ฟเวอร์ 1 รหัสและ token ใช้ข้ามไม่ได้', o, async () => {
  const { play } = await import('./functions/ai-play/play.mjs'), { versus } = await import('./functions/ai-play/versus.mjs'), k1 = sql('select key from indiz.ai_key'), k2 = sql('select key from indiz2.ai_key'), svc = q => sql(`set role service_role; ${q}`), was = sql(`select md5(string_agg(m::text, '' order by email)) from indiz.members m`);
  A.equal(sql('select count(*) from indiz2.ai'), '10'); A.throws(() => svc(`select public.indiz2_ai_take('${k1}', '${W}')`)); A.throws(() => sql(`set role anon; select public.indiz2_ai_take('${k2}', '${W}')`));
  sql(`update indiz2.ai set ran = null; update indiz2.members set save = null, best = 0, banned = null where email like '%@ai.indiz'`); const w = 'ai4@ai.indiz', b = JSON.parse(svc(`select public.indiz2_ai_take('${k2}', '${w}')`)); A.equal(b.style, 'raid');
  let s = play(Core, { ...b, min: 10 }); const put = () => svc(`select public.indiz2_ai_put('${k2}', '${w}', '${JSON.stringify(s)}')`); put();
  const T = { foe: 'uuid', pts: 'int', match: 'uuid', win: 'boolean', dmg: 'bigint' }, call = async (fn, x) => JSON.parse(svc(`select public.indiz2_${fn}('${b.token}'${Object.entries(x).map(([k, v]) => `, ${k} => ${v === null ? 'null' : `'${v}'`}::${T[k]}`).join('')})`)), err = [];
  s.best = Math.max(s.best, 40); s = await versus({ Core, Arena: require('../game/arena.js'), Raid: require('../game/raid.js') }, { save: s, now: Date.now(), call, style: b.style, log: e => err.push(e) }); put(); A.deepEqual(err, []); A.equal(s.raid.n, 3); A.equal(s.arena.n, 1);
  A.throws(() => svc(`select public.indiz_raid('${b.token}')`)); A.equal(sql(`select md5(string_agg(m::text, '' order by email)) from indiz.members m`), was, 'เซิร์ฟเวอร์ 1 ไม่เปลี่ยน');
});
test('AI แต่ละตัวได้นาทีของตัวเอง ไม่ถูกเรียกพร้อมกัน และยังได้เล่นทุก 10 นาที', o, () => {
  const all = sql(`begin; update indiz2.members set banned = null, save = null where email like '%@ai.indiz'; select string_agg(t || '=' || (select coalesce(string_agg(d, ','), '') from indiz2.ai_due('2026-12-28 20:00+07'::timestamptz + make_interval(mins => t)) d), ' ' order by t) from generate_series(0, 19) t; rollback`).split(' ').map(x => x.split('=')[1]);
  A.ok(all.every(x => x && !x.includes(',')), 'นาทีละตัวเดียว'); A.equal(new Set(all.slice(0, 10)).size, 10); A.deepEqual(all.slice(0, 10), all.slice(10));
});
