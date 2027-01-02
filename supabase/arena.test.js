// ทดสอบ arena.sql กับ PostgreSQL จริง (รัน setup.sql และ arena.sql ก่อน):  PG_URL=postgres://... node --test supabase/arena.test.js   ห้ามชี้ไปโปรเจกต์จริง
const test = require('node:test'), A = require('node:assert'), { execFileSync } = require('child_process'), Core = require('../game/core.js'), { cleanSnap } = require('../game/arena.js'), login = require('./login.js');
const { PG_URL } = process.env, o = { skip: PG_URL ? false : 'ไม่ได้ตั้ง PG_URL' };
const sql = q => execFileSync('psql', [PG_URL, '-qAtc', q], { encoding: 'utf8', stdio: 'pipe' }).replace(/\r/g, '').trim(), lit = v => v === null ? 'null' : typeof v === 'object' ? `'${JSON.stringify(v).replace(/'/g, "''")}'::jsonb` : typeof v === 'string' ? `'${v}'` : String(v);
const JUDGE = ['arena_open', 'arena_fight', 'arena_end'], call = (n, ...a) => JSON.parse(sql(`set role ${JUDGE.includes(n) ? 'service_role' : 'anon'}; select public.indiz_${n}(${a.map(lit).join(', ')})`)), bad = (re, n, ...a) => A.throws(() => call(n, ...a), e => re.test(e.stderr), n);
const tag = 'ar' + process.pid, u = {}, HERO = { lv: 200, star: 3, dup: 1 };
const join = (k, best = 30, more = {}) => { const j = JSON.parse(sql(login(`${tag}${k}@example.com`))); u[k] = j.token; call('save', j.token, { ...Core.newSave(), heroes: { suriyan: HERO, pan: HERO, chloris: HERO }, team: ['pan', 'suriyan'], name: 'ชื่อ' + k, best, stage: best, ...more }); };
if (PG_URL) sql("insert into indiz.conf values ('top', 0) on conflict (k) do update set v = 0"); // ไม่จำตารางอันดับ จะได้เห็นผลทันที (การจำทดสอบใน board.test.js)
test('แผนที่: ทีมลงด่านของผู้เล่น', o, () => { // อยู่ไฟล์นี้เพราะไม่ต้องใช้ PostgREST
  join('m', 60, { teams: [['chloris'], ['pan', 'suriyan', 'zzz', 'pan'], []], teamNo: 1, team: ['chloris'] }); const one = () => call('map', u.m, null).list.find(p => p.me), h = id => ({ id, star: 3, lv: 200, runes: [] });
  A.deepEqual(one().team, [h('pan'), h('suriyan')]); A.ok(!JSON.stringify(call('map', u.m, null)).includes('example.com')); A.throws(() => sql("set role anon; select indiz.stage_team('{}')"), /permission denied/);
  for (const [more, want] of [[{ teams: 'x', teamNo: 'y' }, ['pan', 'suriyan']], [{ teams: [[], [], []], teamNo: 1e12 }, ['pan', 'suriyan']], [{ teams: null, team: { a: 1 } }, []], [{ teams: [[5, null, { a: 1 }, 'pan']], teamNo: 0 }, ['pan']]]) { join('m', 60, more); A.deepEqual(one().team, want.map(h)); }
});
test('อารีน่า: คู่ต่อสู้ คะแนน สิทธิ์ และไม่หลุดข้อมูลส่วนตัว', o, () => {
  sql('delete from indiz.members'); join('new', 5); bad(/ผ่านด่าน/, 'arena', u.new); bad(/ถูกเปิดที่เครื่องอื่น/, 'arena', 'x');
  const rune = (id, by) => ({ id, set: 'rage', c: 'red', star: 5, lv: 3, sub: [], by, at: 0, lock: false });
  join('a'); join('b', 40, { arena: { def: ['chloris', 'pan', 'zzz', 'pan'] }, runes: { list: [rune(1, 'chloris'), rune(2, 'suriyan'), rune(3, '')] } }); join('c', 50, { team: 'x', arena: 5, runes: null });
  let r = call('arena', u.a); A.equal(r.pts, Core.DATA.arena.pts); A.equal(r.n, 0); A.equal(r.rank, null); A.equal(r.foes.length, 2); A.deepEqual(r.top, []); A.ok(!JSON.stringify(r).includes('example.com')); A.ok(!JSON.stringify(r).includes('"lv":200'));
  const b = r.foes.find(f => f.name === 'ชื่อb'); A.deepEqual(b.team, ['chloris', 'pan']); A.equal(b.runes.length, 1); A.deepEqual(cleanSnap(b).heroes, { chloris: { star: 3 }, pan: { star: 3 } }); A.equal(cleanSnap(r.foes.find(f => f.name === 'ชื่อc')), null);
  const m = call('arena_fight', u.a, b.id, null); A.ok(Number.isInteger(m.seed)); bad(/ไม่พบ/, 'arena_end', u.b, m.match, true); const e = call('arena_end', u.a, m.match, true); A.deepEqual(e, { match: m.match, win: true, pts: 920, delta: Core.arenaDelta(900, 900, true) }); A.deepEqual(call('arena_end', u.a, m.match, false), e); bad(/สู้ไม่ได้แล้ว/, 'arena_fight', u.a, b.id, null);
  r = call('arena', u.a); A.equal(r.foes.length, 1); A.equal(r.rank, 1); A.deepEqual(r.log, [{ def: false, win: true, name: 'ชื่อb', delta: 20 }]); A.equal(r.top[0].me, true); A.deepEqual(r.top[0].team, [{ id: 'pan', star: 3, runes: [] }, { id: 'suriyan', star: 3, runes: [] }]); const d = call('arena', u.b); A.equal(d.pts, 895); A.deepEqual(d.log, [{ def: true, win: false, name: 'ชื่อa', delta: -5 }]);
  let p = 920; for (const [pts, win] of [[770, false], [1100, true], [900, false], [1000, true]]) { const q = call('arena_fight', u.a, null, pts), foe = Math.max(800, Math.min(p + 150, Math.max(p - 150, pts))), want = Math.max(800 - p, Core.arenaDelta(p, foe, win)); const z = call('arena_end', u.a, q.match, win); A.equal(z.delta, want, `${p} ${pts}`); p = z.pts; }
  { const q = call('arena_fight', u.b, null, 900); call('arena_end', u.b, q.match, true); const t = call('arena', u.a).top.find(p => p.name === 'ชื่อb'); A.deepEqual(t.team, [{ id: 'chloris', star: 3, runes: [[0, 'rage', 5, 3]] }, { id: 'pan', star: 3, runes: [] }]); A.ok(!('runes' in t)); } // ทีมตั้งรับ ไม่ใช่ทีมลงด่าน
  sql(`update indiz.arena set n = 10 where email like '${tag}a@%'`); bad(/สิทธิ์หมดแล้ว/, 'arena_fight', u.a, null, 900);
  sql(`update indiz.arena set day = day - 7, week = week - 7, n_at = n_at - interval '7 days', pts = 1201 where email like '${tag}a@%'`); r = call('arena', u.a); A.equal(r.pts, Core.arenaSoft(1201)); A.equal(r.n, 0); A.equal(r.win + r.lose, 0);
  const [day, week] = sql('select d || \' \' || w from indiz.arena_now()').split(' '); A.deepEqual(Core.arenaDay(Date.now()), { day, week });
  sql(`update indiz.members set hidden = true where email like '${tag}b@%'`); A.ok(!call('arena', u.c).foes.some(f => f.name === 'ชื่อb'));
  for (const q of ['select * from indiz.arena', 'select * from indiz.fights', "select indiz.arena_row('a')", "select indiz.arena_team('{}')"]) A.throws(() => sql(`set role anon; ${q}`), /permission denied/);
  A.equal(sql(`select indiz.remove('${tag}b@example.com')`), 'ลบแล้ว'); A.equal(sql('select count(*) from indiz.fights'), '0');
});
test('เซิร์ฟเวอร์คิดผลเอง: เครื่องผู้เล่นส่งผลหรือเลือก seed เองไม่ได้ ส่งซ้ำไม่เสียสิทธิ์ซ้ำ', o, async () => {
  const { duel } = await import('../supabase/functions/arena/duel.mjs'), arena = require('../game/arena.js'), { randomUUID } = require('crypto'), game = async () => ({ Core, Arena: arena });
  sql('delete from indiz.members'); const rune = (id, by, at) => ({ id, set: 'rage', c: Core.DATA.runes.slots[at], star: 6, lv: 15, sub: [], by, at, lock: false }), T = ['suriyan', 'pan'];
  join('a', 30, { runes: { list: [rune(1, 'pan', 0), rune(2, 'chloris', 0)] } }); join('b', 40, { arena: { def: ['chloris', 'pan'] } }); const tk = u.a, all = ['open(text, uuid, uuid, int, jsonb)', 'fight(text, uuid, int)', 'end(text, uuid, boolean)'];
  for (const s of ['indiz', 'indiz2']) for (const f of all) for (const r of ['anon', 'authenticated']) if (sql(`select to_regprocedure('public.${s}_arena_${f}') is not null`) === 't') A.equal(sql(`select has_function_privilege('${r}', 'public.${s}_arena_${f}', 'execute')`), 'f', s + f + r);
  let cut = ''; const rpc = async (fn, b) => { const n = fn.replace('indiz_', ''); if (cut === n) { cut = ''; throw new Error('หลุด'); } try { return n === 'arena_open' ? call(n, b.token, b.key, b.foe, b.bot, b.team) : call(n, b.token, b.match, b.win); } catch (e) { throw Object.assign(new Error(e.stderr), { code: 400 }); } }, go = b => duel({ rpc, game }, { db: 'indiz', token: tk, key: randomUUID(), team: T, ...b });
  let r = call('arena', tk); A.equal(r.bots.length, Core.DATA.arena.foes); A.deepEqual(r.bots.map(b => b[1]), Core.DATA.arena.bots.map(d => Math.max(800, 900 + d))); const id = r.foes[0].id;
  const x = await go({ foe: id }); A.deepEqual(x.me.team, T); A.equal(x.me.runes.length, 1); A.deepEqual(x.foe.team, ['chloris', 'pan']); A.equal(x.win, new arena.Arena(cleanSnap(x.me), cleanSnap(x.foe), x.seed).run()); A.equal(x.delta, Core.arenaDelta(900, 900, x.win)); A.ok(!JSON.stringify(x).includes('example.com'));
  await A.rejects(go({ foe: id }), /สู้ไม่ได้แล้ว/); await A.rejects(go({ bot: 12345 }), /สู้ไม่ได้แล้ว/); await A.rejects(go({ bot: r.bots[0][0], team: ['circe'] }), /ยังไม่มีฮีโร่/); A.equal(call('arena', tk).n, 1); // สู้ไม่ได้ = ไม่เสียสิทธิ์
  const [seed, pts] = call('arena', tk).bots[2], key = randomUUID(), b = { bot: seed, key }; cut = 'arena_end'; await A.rejects(go(b), /หลุด/); const y = await go(b); A.equal(y.n, 2); A.deepEqual(y.foe.team, arena.bot(pts, seed).team); A.equal(y.win, new arena.Arena(cleanSnap(y.me), cleanSnap(y.foe), y.seed).run());
  A.deepEqual(await go(b), { done: true, win: y.win, pts: y.pts, delta: y.delta }); r = call('arena', tk); A.deepEqual([r.n, r.pts, r.win + r.lose], [2, y.pts, 2]);
});
test('หลายคนเปิดอารีน่าครั้งแรกและบุกกันไปมาพร้อมกัน ต้องไม่ล็อกชนกัน', o, async () => {
  const run = require('util').promisify(require('child_process').execFile), N = 10, em = i => `${tag}p${i}@example.com`, tk = i => `${tag}tok${i}`, mine = `email like '${tag}p%'`, save = JSON.stringify({ ...Core.newSave(), heroes: { pan: HERO }, team: ['pan'], best: 30 });
  sql(`insert into indiz.members (email, best, save, token) select '${tag}p' || i || '@example.com', 30, '${save}', encode(sha256(convert_to('${tag}tok' || i, 'UTF8')), 'hex') from generate_series(0, ${N - 1}) i`);
  const all = f => Promise.all(Array.from({ length: N }, (_, i) => run('psql', [PG_URL, '-v', 'ON_ERROR_STOP=1', '-qAt', ...f(i).flatMap(q => ['-c', q])]).then(() => '', e => e.stderr))).then(l => A.deepEqual(l.filter(Boolean), []));
  for (let k = 0; k < 6; k++) {
    sql(`delete from indiz.fights where ${mine}; delete from indiz.arena where ${mine}`);
    await all(i => [`begin; select from public.indiz_arena('${tk(i)}'); select pg_sleep(.05); commit`]); A.equal(sql(`select count(*) from indiz.arena where ${mine}`), String(N));
    sql(`update indiz.arena a set match = md5(a.email)::uuid, seed = 1, foe_pts = 900, foe = '${tag}p' || (substr(split_part(a.email, '@', 1), ${tag.length + 2})::int # 1) || '@example.com' where ${mine}`); // จับคู่บุกกันเอง
    await all(i => [`begin; select from public.indiz_arena_end('${tk(i)}', md5('${em(i)}')::uuid, true); select pg_sleep(.05); commit`]); A.equal(sql(`select count(*) from indiz.fights where ${mine}`), String(N));
  }
});
test('เปลี่ยนคู่: ได้คนใหม่ทั้งชุด มาจากคนที่คะแนนใกล้สุดเท่านั้น คนน้อยก็ยังมีคู่', o, () => {
  const D = Core.DATA.arena; sql('delete from indiz.members'); join('me'); const save = JSON.stringify({ ...Core.newSave(), heroes: { pan: HERO }, team: ['pan'], best: 30 }), ids = () => call('arena', u.me).foes.map(f => f.id).sort();
  sql(`insert into indiz.members (email, best, save) select '${tag}s' || i || '@example.com', 30, '${save}' from generate_series(1, 20) i`); call('arena', u.me);
  sql(`update indiz.arena set pts = 900 + substring(email from 's([0-9]+)@')::int * 10 where email like '${tag}s%'`); const near = new Set(sql(`select id from indiz.arena where email like '${tag}s%' order by pts limit ${D.pool}`).split('\n'));
  let was = ids(); for (let i = 0; i < 5; i++) { const now = ids(); A.equal(now.length, D.foes); A.ok(now.every(id => near.has(id)), 'คะแนนใกล้'); if (i) A.ok(!now.some(id => was.includes(id)), 'ไม่ซ้ำชุดก่อน'); was = now; }
  sql(`delete from indiz.members where email like '${tag}s%' and substring(email from 's([0-9]+)@')::int > 3`); for (let i = 0; i < 3; i++) A.equal(ids().length, 3);
});
