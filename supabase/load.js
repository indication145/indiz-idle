// ทดสอบโหลด: จำลองผู้เล่นหลายร้อยคนเข้าพร้อมกัน บน PostgreSQL จริงที่เปิดขึ้นมาใหม่ในเครื่องนี้ (ทิ้งเมื่อจบ)  ไม่แตะ Supabase จริง
// วิธีใช้:  PGMOD=<โฟลเดอร์ node_modules/pg> node supabase/load.js [จำนวนคน 500] [วินาทีต่อช่วง 30]
//   ต้องมีโปรแกรม PostgreSQL ในเครื่อง (PGBIN=<โฟลเดอร์ bin>)  ตัวเลือก: POOL=10 จำนวนสายที่ PostgREST เปิดกับฐานข้อมูล  CPU=2 จำนวนแกน  SLOW=0 ไม่ลดความเร็วให้เท่าเซิร์ฟเวอร์จริง
// ใช้ของจริง: ไฟล์ SQL ทั้งชุดของเซิร์ฟเวอร์ 2, core.js, สมองกาชาและอารีน่าใน functions/, เวลาตัดคำสั่ง 3 วินาทีแบบ Supabase
// ไม่ได้จำลอง: อินเทอร์เน็ต, PostgREST, เวลาเปิด Edge Function, เพดาน IO ของดิสก์ Supabase  เลขจึงเป็นการประเมิน ไม่ใช่คำรับประกัน
const fs = require('fs'), os = require('os'), path = require('path'), { execFileSync } = require('child_process'), { randomUUID } = require('crypto'), zlib = require('zlib');
const Core = require('../game/core.js'), Arena = require('../game/arena.js'), Raid = require('../game/raid.js'), { Game, newSave, DATA } = Core;
const N = +process.argv[2] || 500, SEC = +process.argv[3] || 30, POOL = +process.env.POOL || 10, CPU = +process.env.CPU || 2, DB = 'indiz2';
if (!process.env.PGMOD) { console.error('ตั้ง PGMOD ก่อน (npm i pg ในโฟลเดอร์อื่น แล้วชี้มาที่ node_modules/pg)'); process.exit(2); }
const { Pool } = require(path.resolve(process.env.PGMOD)), now = () => performance.now(), wait = ms => new Promise(r => setTimeout(r, ms)), pick = a => a[Math.floor(Math.random() * a.length)];

// เวลาเฉลี่ยต่อคำสั่งของ CBT จริง (ms) จาก pg_stat_statements เมื่อ 2027-01-02 ตอนมี 22 บัญชี และยังไม่จำตารางอันดับ (ตอนเทียบจึงปิดการจำ)  ใช้ปรับความเร็วเครื่องนี้ให้ใกล้ของจริง
const REAL = { save: 13.6, arena: 71.7, raid: 50.8, friend: 29.2, map: 17.5, arena_end: 4.8 }, REAL_N = 22;
// ผู้เล่น 1 คนเรียกอะไรกี่ครั้งต่อชั่วโมง  เซฟทุก 60 วินาที ที่เหลือเผื่อไว้สูงกว่าสัดส่วนจริงของ CBT ราว 1.5-3 เท่า
const RATE = { save: 60, friend: 8, config: 6, map: 4, arena: 3, raid: 2, rank: 2, roll: 4, duel: 2, strike: 1 };
const HOURS = 2, DAYS = 30, FREE = { calls: 5e5, out: 5e9, db: 5e8 }; // เล่นคนละกี่ชั่วโมงต่อวัน และโควตาแผนฟรีต่อเดือน

// ---------- เปิด PostgreSQL ชั่วคราว ค่าเดียวกับแผนฟรี
const root = process.getuid && process.getuid() === 0, dir = fs.mkdtempSync(path.join(os.tmpdir(), 'indiz-load-')), port = 54000 + process.pid % 1000;
const bin = process.env.PGBIN || (() => { const b = '/usr/lib/postgresql'; try { return path.join(b, fs.readdirSync(b).sort((x, y) => y - x)[0], 'bin'); } catch (e) { return ''; } })();
const pg = (f, ...a) => root ? execFileSync('runuser', ['-u', 'postgres', '--', path.join(bin, f), ...a], { stdio: ['ignore', 'ignore', 'pipe'], cwd: dir }) : execFileSync(path.join(bin, f), a, { stdio: ['ignore', 'ignore', 'pipe'], cwd: dir });
const CG = '/sys/fs/cgroup/cpu/indiz-load-' + process.pid, CA = CG.replace('/cpu/', '/cpuacct/'); let up = false, caged = false;
function boot() {
  if (root) execFileSync('chown', ['postgres', dir]);
  pg('initdb', '-D', dir + '/d', '-U', 'postgres', '-A', 'trust', '--locale=C.UTF-8', '-E', 'UTF8');
  pg('pg_ctl', '-D', dir + '/d', '-w', '-l', dir + '/log', '-o', `-p ${port} -k ${dir} -c listen_addresses= -c max_connections=60 -c shared_buffers=280MB -c effective_cache_size=480MB -c work_mem=2184kB -c max_wal_size=1GB`, 'start'); up = true;
}
// จำกัดแรงเครื่องของฐานข้อมูล (ต้องเป็น root และเครื่องรองรับ cgroup v1) ไม่ได้ก็วิ่งเต็มแรงแล้วบอกในผล
function cage(cores) {
  try {
    if (!caged) { fs.mkdirSync(CG); fs.mkdirSync(CA); const top = fs.readFileSync(dir + '/d/postmaster.pid', 'utf8').split('\n')[0]; for (const p of [top, ...execFileSync('pgrep', ['-P', top], { encoding: 'utf8' }).trim().split('\n')]) for (const d of [CG, CA]) fs.writeFileSync(d + '/cgroup.procs', p); caged = true; }
    fs.writeFileSync(CG + '/cpu.cfs_period_us', '20000'); fs.writeFileSync(CG + '/cpu.cfs_quota_us', String(Math.max(1000, Math.round(cores * 20000)))); return true;
  } catch (e) { return false; }
}
const used = () => { try { return +fs.readFileSync(CA + '/cpuacct.usage', 'utf8') / 1e6; } catch (e) { return NaN; } };
function shut() { if (up) { up = false; try { pg('pg_ctl', '-D', dir + '/d', '-m', 'immediate', 'stop'); } catch (e) { /* ปิดไปแล้ว */ } } for (const d of [CG, CA]) try { fs.rmdirSync(d); } catch (e) { /* ไม่มี */ } fs.rmSync(dir, { recursive: true, force: true }); }
process.on('exit', shut); for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => process.exit(1));

// ---------- ผู้เล่นจำลอง: เซฟจากเกมจริง ขนาดใกล้ค่ากลางของ CBT (50 KB)
function saves(n) {
  return Array.from({ length: n }, (_, i) => {
    const g = new Game(newSave()); g.s.gems = 1e7; for (let k = 0; k < 18 + i % 8; k++) g.pull(10, 'd'); g.s.best = g.s.stage = 60 + i * 11; for (let k = 0; k < 10 + i * 1.3; k++) g.loot('golem', 4, true);
    for (const h of Object.values(g.s.heroes)) { h.star = 9; h.lv = 300; } for (const id of g.s.team) g.autoEquip(id); g.s.arena.def = [...g.s.team]; Object.assign(g.s, { pulls: 0, pity: 0, ssr: 0, gems: 1e7, ticket: 0, freeDay: '', kills: 9999 }); return JSON.stringify(g.s);
  });
}
const mail = i => `p${i}@load.test`, uid = i => '00000000-0000-4000-8000-' + String(i).padStart(12, '0');

async function main() {
  boot(); const pool = new Pool({ host: dir, port, user: 'postgres', database: 'postgres', max: POOL, connectionTimeoutMillis: 10000 }), own = new Pool({ host: dir, port, user: 'postgres', database: 'postgres', max: 1 }), q = async (t, v) => (await own.query(t, v)).rows;
  pool.on('error', () => {}); own.on('error', () => {});
  await own.query(`create role anon; create role authenticated; create role service_role; create schema auth; grant usage on schema auth to anon, authenticated; create table auth.users (id uuid primary key, email text); create table auth.identities (user_id uuid, provider text, identity_data jsonb, last_sign_in_at timestamptz); create index on auth.identities (user_id);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('t.uid', true), '')::uuid $$; create function auth.jwt() returns jsonb language sql as $$ select '{}'::jsonb $$; alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;`);
  for (const f of ['setup.sql', 'arena.sql', 'raid.sql', 'admin.sql', 'friend.sql', 'code.sql', 'gacha.sql', 'server2.sql']) await own.query(fs.readFileSync(path.join(__dirname, f), 'utf8'));
  await q(`insert into ${DB}.conf values ('roll', 1) on conflict (k) do update set v = 1`);
  const shapes = saves(40), people = Array.from({ length: N }, (_, i) => { const s = JSON.parse(shapes[i % 40]); s.name = 'ผู้เล่น ' + i; return { i, token: mail(i), s, foes: null, bots: null, busy: Promise.resolve() }; });
  const add = async (a, b) => { // อันดับเต็ม 50 แถวตั้งแต่แรก = กรณีหนักสุดของหน้าอันดับ
    for (const p of people.slice(a, b)) { await q(`insert into ${DB}.members (email, token, save, best) values ($1, encode(sha256(convert_to($1, 'UTF8')), 'hex'), $2, $3)`, [mail(p.i), JSON.stringify(p.s), p.s.best]); await q(`insert into auth.identities values ($1, 'google', $2, now())`, [uid(p.i), { email: mail(p.i), email_verified: 'true' }]); }
    await q(`insert into ${DB}.arena (email, week, day, pts, win, lose) select m.email, t.w, t.d, 900 + floor(random() * 400)::int, 3, 2 from ${DB}.members m, ${DB}.arena_now() t on conflict do nothing`);
    await q(`insert into ${DB}.raid (week, max) select t.w, 1000000 from ${DB}.arena_now() t on conflict do nothing`); await q(`insert into ${DB}.raid_hits (email, week, day, dmg, best) select m.email, t.w, t.d, 1000, 1000 from ${DB}.members m, ${DB}.arena_now() t on conflict do nothing`);
    await q(`insert into ${DB}.friends (a, b, ok) select a.email, b.email, true from ${DB}.members a join ${DB}.members b on a.email < b.email and random() < 10.0 / (select count(*) from ${DB}.members) on conflict do nothing`).catch(e => { if (!add.told) { add.told = true; console.log('  (ข้ามเพื่อน: ' + e.message + ')'); } });
    await q('analyze');
  };

  // ---------- เรียกแบบ PostgREST: ต่อคิวขอสาย (เกิน 10 วินาที = ล้มเหลว ตามค่าเริ่มต้นของ PostgREST) เปิดธุรกรรม ตั้งสิทธิ์ เรียกฟังก์ชัน
  let stat = null; const gz = {}; const fresh = () => ({ t: {}, err: {}, said: {}, out: 0, edge: 0, t0: now(), cpu: used() });
  const args = b => Object.keys(b).map((k, i) => `"${k}" => $${i + 1}`).join(', ');
  async function call(name, b, { role = 'anon', who = '', at = now() } = {}) {
    const st = stat, c = await pool.connect().catch(e => { const k = name + ': รอคิวเกิน 10 วินาที'; st.err[k] = (st.err[k] || 0) + 1; throw Object.assign(e, { code: 'QUEUE' }); }), mine = st.t[name] = st.t[name] || { ms: [], size: 0 }; let bad = null;
    try {
      await c.query(`begin; set local role ${role}; set local statement_timeout = '${role === 'anon' ? 3 : 8}s'; set local lock_timeout = '8s'; set local t.uid = '${who}'`);
      const r = (await c.query(`select public.${DB}_${name}(${args(b)})::text r`, Object.values(b).map(v => v && typeof v === 'object' ? JSON.stringify(v) : v))).rows[0].r; await c.query('commit'); mine.size += Buffer.byteLength(r || ''); if (!gz[name]) gz[name] = zlib.gzipSync(r).length / Buffer.byteLength(r); return JSON.parse(r);
    } catch (e) { bad = e; await c.query('rollback').catch(() => {}); const k = `${name}: ${/^PT4/.test(e.code) ? e.code.slice(2) + ' ' : ''}${e.message}`, o = /^PT4/.test(e.code) ? st.said : st.err; o[k] = (o[k] || 0) + 1; throw /^PT4/.test(e.code) ? Object.assign(e, { code: +e.code.slice(2) }) : e; }
    finally { c.release(); if (!bad || !/^PT4|^4/.test(String(bad.code))) mine.ms.push(now() - at); }
  }
  const { roll } = await import('./functions/gacha/gacha.mjs'), { duel, strike } = await import('./functions/arena/duel.mjs'), rpc = (n, b) => call(n.replace(DB + '_', ''), b, { role: 'service_role' });
  // ผลสู้ใช้ตัวแทน เพราะของจริงคิดบนเครื่องของ Edge Function ไม่ใช่ในฐานข้อมูล (วัดเวลาคิดจริงแยกด้านล่าง)  หน่วงเท่าเวลาคิดจริง
  let think = 0; const hits = []; const fake = async () => { await wait(think); return { Core, Arena: { cleanSnap: Arena.cleanSnap, bot: Arena.bot, Arena: class { run() { return Math.random() < .5; } } }, Raid: { Raid: class { run() { const d = 1000 + Math.floor(Math.random() * 9000); return d; } } } }; };
  const edge = async (name, run) => { const st = stat, t = now(), m = st.t[name] = st.t[name] || { ms: [], size: 0, edge: true }; st.edge++; const r = await run(); m.ms.push(now() - t); m.size += Buffer.byteLength(JSON.stringify(r)); return r; };
  const ACT = {
    config: (p, o) => call('config', {}, o), save: (p, o) => call('save', { token: p.token, save: p.s }, o), friend: (p, o) => call('friend', { token: p.token }, o), map: (p, o) => call('map', { token: p.token, page: Math.random() < .5 ? null : Math.floor((p.s.best - 1) / 10) }, o),
    rank: (p, o) => call('rank', { token: p.token, kind: Math.random() < .5 ? 'tower' : 'arena' }, o), raid: (p, o) => call('raid', { token: p.token, lite: true }, o),
    async arena(p, o) { const r = await call('arena', { token: p.token, lite: true }, o); p.foes = r.foes; p.bots = r.bots; },
    async roll(p, o) { await ACT.save(p, o); const r = await edge('กาชา', () => roll({ rpc, game: async () => Core }, { db: DB, token: p.token, key: randomUUID(), kind: 'pull', n: 10, banner: 'all' })), g = new Game(p.s); if (!r.row || !g.applyRoll(r.row)) throw new Error('ผลสุ่มใส่เซฟไม่ได้'); p.s = g.s; p.rolled = (p.rolled || 0) + 1; await ACT.save(p); },
    async duel(p, o) { await ACT.save(p, o); if (!p.foes) await ACT.arena(p); const f = p.foes.pop(), b = pick(p.bots)[0]; await edge('อารีน่า', () => duel({ rpc, game: fake }, { db: DB, token: p.token, key: randomUUID(), foe: f ? f.id : null, bot: f ? null : b, team: p.s.team })); p.fights = (p.fights || 0) + 1; p.foes = null; },
    async strike(p, o) { if ((p.hits || 0) >= 3) return; p.hits = (p.hits || 0) + 1; await ACT.save(p, o); const r = await edge('บอสโลก', () => strike({ rpc, game: fake }, { db: DB, token: p.token, key: randomUUID(), team: p.s.team })); hits.push(r.hit); },
    async login(p, o) { await ACT.config(p, o); const r = await call('login', {}, { role: 'authenticated', who: uid(p.i) }); p.token = r.token; await ACT.save(p); await ACT.friend(p); },
  };
  // ผู้เล่นคนเดียวทำทีละอย่าง แต่ไม่รอคนอื่น  เวลานับจากตอนที่ตั้งใจจะกด จึงรวมเวลาต่อคิว
  const go = (p, a) => p.busy = p.busy.then(() => ACT[a](p, { at: now() })).catch(e => { if (e.code === undefined) stat.err[a + ': ' + e.message] = (stat.err[a + ': ' + e.message] || 0) + 1; });
  const pct = (a, p) => a[Math.min(a.length - 1, Math.floor(a.length * p))] || 0, f0 = v => Math.round(v).toLocaleString('en-US'), HEAD = 600; // ส่วนหัว HTTP ต่อคำตอบโดยประมาณ
  async function phase(title, plan) { // plan = [[วินาที, คน, สิ่งที่ทำ], ...]
    stat = fresh(); plan.sort((a, b) => a[0] - b[0]); const t = now(), jobs = []; for (const [s, p, a] of plan) { const left = s * 1000 - (now() - t); if (left > 1) await wait(left); jobs.push(go(p, a)); } const end = now(); await Promise.all(jobs); const late = now() - end, all = []; stat.sec = (now() - t) / 1000;
    console.log(`\n== ${title}`); const rows = []; for (const [k, m] of Object.entries(stat.t).sort((a, b) => b[1].ms.length - a[1].ms.length)) { m.ms.sort((a, b) => a - b); if (!m.ms.length) continue; if (!m.edge) all.push(...m.ms); rows.push({ คำสั่ง: k, ครั้ง: m.ms.length, 'กลาง ms': f0(pct(m.ms, .5)), 'ช้าสุด 5% ms': f0(pct(m.ms, .95)), 'ช้าสุด ms': f0(m.ms.at(-1)), 'ตอบกลับ KB': (m.size / m.ms.length / 1000).toFixed(1) }); }
    console.table(rows); all.sort((a, b) => a - b); const bad = Object.values(stat.err).reduce((a, b) => a + b, 0), load = (used() - stat.cpu) / (stat.sec * 1000 * cores) * 100, r = { n: all.length, p95: pct(all, .95), bad, load, work: (used() - stat.cpu) / 1000 / cores };
    console.log(`รวม ${f0(all.length)} คำสั่ง = ${f0(all.length / stat.sec)} ครั้ง/วิ  ช้าสุด 5% = ${f0(r.p95)} ms  ล้มเหลว ${bad}  ฐานข้อมูลใช้แรงเครื่อง ${isNaN(load) ? '?' : f0(load)}%  ค้างหลังจบ ${(late / 1000).toFixed(1)} วิ`);
    for (const [k, n] of [...Object.entries(stat.err).map(x => [...x, 'ล้มเหลว']), ...Object.entries(stat.said).map(x => [...x, 'เซิร์ฟเวอร์ปฏิเสธ'])].map(([k, n, w]) => [w + ' ' + k, n])) console.log(`  ${k} x${n}`); return r;
  }
  const mix = (sec, mul = 1, skip = []) => { const o = []; for (const [a, h] of Object.entries(RATE)) { if (skip.includes(a)) continue; const n = Math.round(N * h * sec / 3600 * mul); for (let k = 0; k < n; k++) o.push([a === 'save' ? (k + Math.random()) / n * sec : Math.random() * sec, a === 'save' ? people[k % N] : pick(people), a]); } return o; };
  const solo = async (who, k = 12) => { const o = {}; for (const a of Object.keys(REAL)) { if (a === 'arena_end') continue; stat = fresh(); for (let i = 0; i < k; i++) await ACT[a](people[i % who]); const m = stat.t[a].ms.slice(2); o[a] = m.reduce((x, y) => x + y, 0) / m.length; } return o; };

  // ---------- 1) ปรับความเร็วให้ใกล้ของจริงที่จำนวนคนเท่า CBT
  const few = Math.min(REAL_N, N); let cores = CPU; await add(0, few); const held = cage(CPU); await q(`insert into ${DB}.conf values ('top', 0)`); const base = await solo(few); await q(`delete from ${DB}.conf where k = 'top'`); const keys = Object.keys(base), slow = Math.max(1, Math.exp(keys.reduce((a, k) => a + Math.log(REAL[k] / base[k]), 0) / keys.length));
  console.log(`ผู้เล่น ${N} คน  เซฟเฉลี่ย ${f0(people.reduce((a, p) => a + JSON.stringify(p.s).length, 0) / N / 1000)} KB  สายฐานข้อมูล ${POOL}`);
  console.log('เวลาต่อคำสั่งตอนไม่มีใครใช้ (ms) ที่ ' + few + ' คน:', keys.map(k => `${k} ${base[k].toFixed(1)} (จริง ${REAL[k]})`).join('  '));
  if (held && process.env.SLOW !== '0') { cores = CPU / slow; cage(cores); console.log(`เครื่องนี้เร็วกว่าของจริงราว ${slow.toFixed(1)} เท่า จึงจำกัดแรงฐานข้อมูลเหลือ ${cores.toFixed(2)} แกน`); } else console.log(`เครื่องนี้เร็วกว่าของจริงราว ${slow.toFixed(1)} เท่า และไม่ได้จำกัดแรง เลขข้างล่างจึงดีเกินจริง`);
  cage(CPU); await add(few, N); const big = await solo(Math.min(50, N)); if (held && process.env.SLOW !== '0') cage(cores);
  console.log(`เวลาต่อคำสั่งเมื่อมี ${N} คน (ms ความเร็วของจริงโดยประมาณ):`, keys.map(k => `${k} ${(big[k] * slow).toFixed(0)}`).join('  '));

  const gap = async f => { const t = now(); await f(); return ((now() - t) * slow).toFixed(0); }, week = (await q(`select w::text from ${DB}.arena_now()`))[0].w; await q(`select ${DB}.arena_top($1, $2)`, [mail(0), week]);
  console.log(`  ตารางอันดับ 50 คน: สร้างใหม่ราว ${await gap(() => q(`select ${DB}.arena_list($1)`, [week]))} ms  ใช้ของที่จำไว้ ${await gap(() => q(`select ${DB}.arena_top($1, $2)`, [mail(0), week]))} ms`);

  // ---------- 2) เวลาคิดของ Edge Function (เพดาน CPU ต่อครั้งของ Supabase = 2 วินาที)
  const snap = (await q(`select ${DB}.arena_team(save) t from ${DB}.members order by email limit 12`)).map(r => Arena.cleanSnap({ ...r.t, pts: 900 })), time = f => { const a = []; for (let i = 0; i < 12; i++) { const t = now(); f(i); a.push(now() - t); } a.sort((x, y) => x - y); return [pct(a, .5), a.at(-1)]; };
  const fight = time(i => new Arena.Arena(snap[i], snap[(i + 1) % 12], 77 + i).run()), boss = time(i => new Raid.Raid(snap[i], 'fire', 77 + i).run()), gacha = time(i => { const g = new Game(Core.cleanSave(JSON.parse(shapes[i]))); g.pull(10, 'd'); }); think = fight[0];
  console.log(`\nเวลาคิดของ Edge Function ในเครื่องนี้ (กลาง / นานสุด ms): อารีน่า ${f0(fight[0])} / ${f0(fight[1])}  บอสโลก ${f0(boss[0])} / ${f0(boss[1])}  กาชา ${f0(gacha[0])} / ${f0(gacha[1])}  เพดานของ Supabase 2,000`);

  // ---------- 3) เล่นปกติ  4) ทุกคนเข้าเกมพร้อมกัน  5) รีเซ็ต 23:00 ทุกคนมาพร้อมกัน
  const size0 = +(await q('select pg_database_size(current_database()) n'))[0].n, normal = await phase(`เล่นปกติ ${N} คนพร้อมกัน ${SEC} วินาที`, mix(SEC)), cost = Object.fromEntries(Object.entries(stat.t).map(([k, m]) => [k, m.size / Math.max(1, m.ms.length)]));
  const rush = await phase(`เข้าเกมพร้อมกัน ${N} คนใน ${SEC} วินาที`, people.map(p => [Math.random() * SEC, p, 'login']));
  const peak = await phase(`รีเซ็ต 23:00: ทุกคนเปิดอารีน่า สู้ ตีบอสโลก และสุ่ม ภายใน ${SEC} วินาที`, people.flatMap(p => { const s = Math.random() * SEC * .7; return ['arena', 'duel', 'raid', 'strike', 'roll'].map((a, i) => [s + i * SEC * .06, p, a]); }));
  // ---------- 6) หาจุดที่เริ่มไม่ไหว: เพิ่มคนที่เล่นปกติไปเรื่อยๆ
  console.log(`งานช่วงนี้ทั้งหมดใช้แรงฐานข้อมูลเต็มที่ ${f0(peak.work)} วินาที${peak.bad ? ' (ยังไม่รวมคำสั่งที่ล้มเหลว)' : ''} = ต้องกระจายกันมานานกว่านี้จึงจะไม่ต่อคิวยาว`);
  let top = normal.bad || normal.p95 > 1000 ? 0 : N, stop = 0; for (const m of [2, 3, 4, 6, 8, 12]) { if (!top) break; await wait(1500); const r = await phase(`เทียบเท่า ${f0(N * m)} คนเล่นปกติ 10 วินาที`, mix(10, m, ['strike'])); if (r.bad || r.p95 > 1000) { stop = N * m; break; } top = N * m; }

  // ---------- 7) ข้อมูลต้องถูกทุกแถวหลังโดนรุม
  await Promise.all(people.map(p => p.busy)); stat = fresh(); for (const p of people) if (p.rolled) await ACT.save(p); const ok = [], check = (t, v) => ok.push([v, t]), n = async t => +(await q(t))[0].n;
  check('ผลสุ่มในสมุดครบทุกครั้งที่ผู้เล่นได้รับ', await n(`select count(*) n from ${DB}.rolls`) === people.reduce((a, p) => a + (p.rolled || 0), 0));
  check('เซฟทุกคนตามทันสมุดการสุ่ม', await n(`select count(*) n from ${DB}.roll_state r join ${DB}.members m on m.email = r.email where r.seq <> ${DB}.num(m.save->'roll')`) === 0);
  check('เลือดบอสที่ลด = ดาเมจทุกครั้งรวมกัน', await n(`select sum(total) n from ${DB}.raid`) === hits.reduce((a, b) => a + b, 0));
  check('ดาเมจรายคนรวมกันเท่าเลือดที่ลด', await n(`select sum(dmg) - ${N * 1000} n from ${DB}.raid_hits`) === hits.reduce((a, b) => a + b, 0));
  check('จำนวนไฟต์อารีน่าครบ', await n(`select sum(win + lose) - ${N * 5} n from ${DB}.arena`) === people.reduce((a, p) => a + (p.fights || 0), 0));
  check('ไม่มีล็อกชนกัน (deadlock)', await n(`select deadlocks n from pg_stat_database where datname = current_database()`) === 0);
  console.log('\n== ความถูกต้องของข้อมูล'); for (const [v, t] of ok) console.log(`${v ? 'ผ่าน' : 'ไม่ผ่าน'}  ${t}`);

  // ---------- 8) โควตาต่อเดือน ถ้า N คนเล่นทุกวัน
  const H = N * HOURS * DAYS, calls = (RATE.roll + RATE.duel + RATE.strike) * H, EDGE = { roll: 'กาชา', duel: 'อารีน่า', strike: 'บอสโลก' }; let out = 0, tiny = 0; for (const [k, h] of Object.entries(RATE)) out += h * H * ((cost[EDGE[k] || k] || 0) + HEAD) + (EDGE[k] ? 2 * h * H * ((cost.save || 0) + HEAD) : 0);
  for (const [k, h] of Object.entries(RATE)) tiny += h * H * ((cost[EDGE[k] || k] || 0) * (EDGE[k] ? .3 : gz[k] || 1) + HEAD) + (EDGE[k] ? 2 * h * H * ((cost.save || 0) + HEAD) : 0);
  const inner = H * (RATE.roll * ((cost.roll_open || 0) + (cost.roll_end || 0)) + RATE.duel * ((cost.arena_open || 0) + (cost.arena_end || 0)) + RATE.strike * ((cost.raid_open || 0) + (cost.raid_end || 0))), size = +(await q('select pg_database_size(current_database()) n'))[0].n;
  const full = +(await q(`select avg(pg_column_size(save)) n from ${DB}.members`))[0].n * (1 + 5 + 7) * N, part = (v, m) => `${f0(v / m * 100)}% ของแผนฟรี`;
  console.log(`\n== ต่อเดือน ถ้า ${N} คนเล่นทุกวัน วันละ ${HOURS} ชั่วโมง`); console.table([{ เรื่อง: 'เรียก Edge Function', จำนวน: f0(calls) + ' ครั้ง', เทียบ: part(calls, FREE.calls) }, { เรื่อง: 'ข้อมูลส่งถึงผู้เล่น (ก่อนบีบอัด)', จำนวน: (out / 1e9).toFixed(1) + ' GB', เทียบ: part(out, FREE.out) }, { เรื่อง: 'ข้อมูลส่งถึงผู้เล่น (ถ้าบีบอัด)', จำนวน: (tiny / 1e9).toFixed(1) + ' GB', เทียบ: part(tiny, FREE.out) }, { เรื่อง: 'ฐานข้อมูลส่งให้ Edge Function', จำนวน: (inner / 1e9).toFixed(1) + ' GB', เทียบ: part(inner, FREE.out) }, { เรื่อง: 'เซฟกับเซฟสำรองเต็มชุด', จำนวน: f0(full / 1e6) + ' MB', เทียบ: part(full, FREE.db) }]);
  console.log('ข้อมูลส่งถึงผู้เล่น แยกตามคำสั่ง (GB/เดือน):', Object.entries(RATE).map(([k, h]) => [k, h * H * ((cost[EDGE[k] || k] || 0) + HEAD) / 1e9]).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, v]) => `${k} ${v.toFixed(1)}`).join('  '));
  console.log(`ฐานข้อมูลระหว่างทดสอบโตจาก ${f0(size0 / 1e6)} เป็น ${f0(size / 1e6)} MB`);
  console.log(`\nสรุป: ${top ? `เล่นปกติไหวถึงราว ${f0(top)} คน${stop ? ` เริ่มไม่ไหวราว ${f0(stop)} คน` : ' (ยังไม่เจอจุดที่ไม่ไหว)'}` : `${N} คนเล่นปกติไม่ไหว`}  เข้าเกมพร้อมกัน ${rush.bad ? 'มีล้มเหลว ' + rush.bad : 'ไม่ล้มเหลว'} ช้าสุด 5% ${f0(rush.p95)} ms  ช่วงรีเซ็ต ${peak.bad ? 'มีล้มเหลว ' + peak.bad : 'ไม่ล้มเหลว'} ช้าสุด 5% ${f0(peak.p95)} ms`);
  await pool.end(); await own.end(); process.exitCode = ok.every(x => x[0]) ? 0 : 1;
}
main().catch(e => { console.error(e); process.exitCode = 1; }).finally(() => process.exit());
