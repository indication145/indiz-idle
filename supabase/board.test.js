// ทดสอบตารางอันดับที่จำไว้ใช้ร่วมกัน (indiz.board ใน setup.sql):  PGLITE=<โฟลเดอร์ @electric-sql/pglite> node --test supabase/board.test.js
const test = require('node:test'), A = require('node:assert'), { PGLITE } = process.env, { lab } = require(PGLITE ? './lab.js' : 'node:path'), { newSave } = require('../game/core.js');
test('อันดับจำไว้ใช้ร่วมกัน: แถวตัวเองล่าสุดเสมอ หมดอายุแล้วสร้างใหม่ ไม่หลุดอีเมล ซ่อนแล้วหายทันที', { skip: !PGLITE && 'ไม่ได้ตั้ง PGLITE' }, async () => {
  for (const s of ['indiz', 'indiz2']) {
    const L = await lab(s), { db } = L, call = (n, b) => L.call('anon', `${s}_${n}`, b), T = { stage: t => call('map', { token: t, page: null }).then(r => r.list), tower: t => call('rank', { token: t, kind: 'tower' }).then(r => r.list), arena: t => call('rank', { token: t, kind: 'arena' }).then(r => r.list), raid: t => call('raid', { token: t }).then(r => r.top) };
    const put = (e, best, tower) => db.query(`update ${s}.members set best = $2, save = save || $3 where email = $1`, [e, best, { tower }]), names = l => l.map(p => p.name), me = l => names(l.filter(p => p.me));
    for (const [i, e] of ['a@x', 'b@x', 'c@x'].entries()) await L.member(e, { ...newSave(), name: e[0], heroes: { pan: { lv: 1, star: 1, dup: 0 } }, team: ['pan'], best: 60 - i, stage: 60 - i, tower: 30 - i });
    await db.exec(`insert into ${s}.arena (email, week, day, pts, win) select m.email, t.w, t.d, 1000 - ascii(m.email), 1 from ${s}.members m, ${s}.arena_now() t; insert into ${s}.raid (week, max) select t.w, 1000000 from ${s}.arena_now() t; insert into ${s}.raid_hits (email, week, day, dmg) select m.email, t.w, t.d, 1000 - ascii(m.email) from ${s}.members m, ${s}.arena_now() t; update ${s}.members set best = 60 - ascii(email) + 97`);
    const push = { stage: e => put(e, 99, 30), tower: e => put(e, 50, 90), arena: e => db.query(`update ${s}.arena set pts = 2000 where email = $1`, [e]), raid: e => db.query(`update ${s}.raid_hits set dmg = 5000 where email = $1`, [e]) };
    for (const k of Object.keys(T)) {
      const l = await T[k]('a@x'); A.deepEqual([names(l), me(l)], [['a', 'b', 'c'], ['a']], k); A.deepEqual(me(await T[k]('b@x')), ['b'], k); A.ok(!JSON.stringify(l).includes('@') && !('email' in l[0]), k);
      await push[k]('c@x'); A.deepEqual(names(await T[k]('a@x')), ['a', 'b', 'c'], k + ' คนอื่นยังเห็นของที่จำไว้'); A.deepEqual(names(await T[k]('c@x')), ['c', 'a', 'b'], k + ' เจ้าตัวเห็นของใหม่');
      await db.exec(`update ${s}.boards set at = at - interval '21 seconds'`); A.deepEqual(names(await T[k]('a@x')), ['c', 'a', 'b'], k + ' ครบเวลา');
      await put('c@x', 58, 28); await db.exec(`update ${s}.arena set pts = 800 where email = 'c@x'; update ${s}.raid_hits set dmg = 1 where email = 'c@x'; update ${s}.boards set at = at - interval '1 hour'`);
    }
    for (const k of Object.keys(T)) await T[k]('a@x'); await db.exec(`update ${s}.members set hidden = true where email = 'b@x'`); for (const k of Object.keys(T)) A.deepEqual(names(await T[k]('a@x')), ['a', 'c'], k + ' ซ่อน');
    await db.exec(`update ${s}.members set banned = 'x' where email = 'c@x'`); for (const k of Object.keys(T)) A.deepEqual(names(await T[k]('a@x')), ['a'], k + ' ระงับ');
    await db.exec(`update ${s}.members set banned = null, hidden = false; insert into ${s}.conf values ('top', 0)`); A.equal((await T.raid('a@x')).length, 3); await push.raid('c@x'); A.deepEqual(names(await T.raid('a@x'))[0], 'c', 'ปิดการจำ'); A.equal((await L.one(`select count(*)::int n from ${s}.boards`)).n, 0);
    await db.exec('set role anon'); for (const q of [`select * from ${s}.boards`, `select ${s}.stage_list()`, `select ${s}.board('x', 'select 1', '', null, '', '')`]) await A.rejects(db.query(q), /permission denied/); await db.exec('reset role');
  }
});
