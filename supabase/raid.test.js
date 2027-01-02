// ทดสอบ raid.sql กับ PostgreSQL จริง (รัน setup.sql arena.sql raid.sql ก่อน):  PG_URL=postgres://... node --test supabase/raid.test.js   ห้ามชี้ไปโปรเจกต์จริง
const test = require('node:test'), A = require('node:assert'), { execFileSync } = require('child_process'), Core = require('../game/core.js'), login = require('./login.js'), R = Core.DATA.raid;
const { PG_URL } = process.env, o = { skip: PG_URL ? false : 'ไม่ได้ตั้ง PG_URL' };
const sql = q => execFileSync('psql', [PG_URL, '-qAtc', q], { encoding: 'utf8', stdio: 'pipe' }).trim(), lit = v => v === null ? 'null' : typeof v === 'object' ? `'${JSON.stringify(v).replace(/'/g, "''")}'::jsonb` : typeof v === 'string' ? `'${v}'` : String(v);
const call = (n, ...a) => JSON.parse(sql(`set role ${/^raid_/.test(n) ? 'service_role' : 'anon'}; select public.indiz_${n}(${a.map(lit).join(', ')})`)), bad = (re, n, ...a) => A.throws(() => call(n, ...a), e => re.test(e.stderr), n);
const tag = 'rd' + process.pid, u = {}, HERO = { lv: 200, star: 3, dup: 1 };
const join = (k, best = 30) => { u[k] = JSON.parse(sql(login(`${tag}${k}@example.com`))).token; call('save', u[k], { ...Core.newSave(), heroes: { suriyan: HERO, pan: HERO }, team: ['pan', 'suriyan'], teams: [['pan', 'suriyan'], [], []], name: 'ชื่อ' + k, best, stage: best }); };
if (PG_URL) sql("insert into indiz.conf values ('top', 0) on conflict (k) do update set v = 0"); // ไม่จำตารางอันดับ จะได้เห็นผลทันที (การจำทดสอบใน board.test.js)
test('บอสโลก: เลือดรวม สิทธิ์ อันดับ ขึ้นสัปดาห์ใหม่ และไม่หลุดข้อมูลส่วนตัว', o, () => {
  sql('delete from indiz.raid_hits; delete from indiz.raid'); join('new', R.need); bad(/ผ่านด่าน/, 'raid', u.new); bad(/ผ่านด่าน/, 'raid_fight', u.new); bad(/ถูกเปิดที่เครื่องอื่น/, 'raid', 'x');
  join('a'); join('b'); let r = call('raid', u.a); A.equal(r.max, R.base); A.equal(r.total, 0); A.equal(r.n, 0); A.equal(r.rank, null); A.equal(r.prev, null); A.deepEqual(r.top, []); A.equal(r.week, Core.arenaDay(Date.now()).week);
  const f = call('raid_fight', u.a); A.ok(Number.isInteger(f.seed)); bad(/ไม่พบ/, 'raid_end', u.b, f.match, 5); r = call('raid_end', u.a, f.match, 5000); A.equal(r.dmg, 5000); A.equal(r.total, 5000); A.equal(r.n, 1); A.equal(r.rank, 1); { const d = call('raid_end', u.a, f.match, 9e5); A.deepEqual([d.hit, d.dmg, d.total], [5000, 5000, 5000], 'ส่งซ้ำได้ผลเดิม'); }
  const g = call('raid_fight', u.b); r = call('raid_end', u.b, g.match, 9e12); A.equal(r.dmg, R.cap); A.equal(r.total, R.cap + 5000); A.equal(r.people, 2); { const h = call('raid_fight', u.a); A.equal(call('raid_end', u.a, h.match, -50).dmg, 5000); }
  call('raid_fight', u.a); bad(/วันนี้ครบแล้ว/, 'raid_fight', u.a); r = call('raid', u.a); A.equal(r.n, R.daily); A.equal(r.rank, 2); A.deepEqual(r.top.map(p => [p.name, p.dmg, p.me]), [['ชื่อb', R.cap, false], ['ชื่อa', 5000, true]]); A.deepEqual(r.top[0].team.map(h => h.id), ['pan', 'suriyan']); A.ok(!JSON.stringify(r).includes('example.com'));
  sql(`update indiz.members set hidden = true where email like '${tag}b@%'`); r = call('raid', u.a); A.equal(r.top.length, 1); A.equal(r.rank, 1);
  sql(`alter table indiz.raid_hits drop constraint raid_hits_week_fkey; update indiz.raid_hits set week = week - 7, day = day - 7; update indiz.raid set week = week - 7, total = 3000000; alter table indiz.raid_hits add constraint raid_hits_week_fkey foreign key (week) references indiz.raid`);
  r = call('raid', u.a); A.equal(r.max, 3000000); A.equal(r.total, 0); A.equal(r.n, 0); A.equal(r.dmg, 0); A.equal(r.prev.total, 3000000); A.equal(r.prev.max, R.base); A.equal(r.prev.week, Core.arenaDay(Date.now() - 7 * 864e5).week);
  for (const q of ['select * from indiz.raid', 'select * from indiz.raid_hits', "select indiz.raid_row('a')"]) A.throws(() => sql(`set role anon; ${q}`), /permission denied/);
  A.equal(sql(`select indiz.remove('${tag}a@example.com')`), 'ลบแล้ว');
});
