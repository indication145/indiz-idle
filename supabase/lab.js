// ห้องทดลองของเทสต์ฐานข้อมูล: PGlite + member.js และ ui.js ตัวจริง ใช้ร่วมกันใน gacha.test.js กับ wipe.test.js (ตั้ง PGLITE ก่อน)
const A = require('node:assert'), fs = require('fs'), path = require('path'), { randomUUID, webcrypto } = require('crypto'), { pathToFileURL } = require('url'), { PGLITE } = process.env, Core = require('../game/core.js'), { DATA, Game, newSave } = Core;
const at = f => path.join(__dirname, f), read = f => fs.readFileSync(at(f), 'utf8'), ui = read('../game/ui.js'), cut = (a, b) => { const i = ui.indexOf(a); A.ok(i > 0, a); return ui.slice(i, ui.indexOf(b, i)); }, J = v => JSON.parse(JSON.stringify(v)), SSR = id => DATA.heroes[id].rare === 'SSR';
async function lab(s, lv) {
  const { PGlite } = await import(pathToFileURL(path.join(path.resolve(PGLITE), 'dist/index.js'))), { roll } = await import('./functions/gacha/gacha.mjs'), db = new PGlite();
  await db.exec(`create role anon; create role authenticated; create role service_role; create schema auth; grant usage on schema auth to anon, authenticated; create table auth.users (id uuid primary key, email text); create table auth.identities (user_id uuid, provider text, identity_data jsonb, last_sign_in_at timestamptz);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('t.uid', true), '')::uuid $$; create function auth.jwt() returns jsonb language sql as $$ select '{}'::jsonb $$; alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;`);
  for (const f of ['setup.sql', 'arena.sql', 'raid.sql', 'admin.sql', 'friend.sql', 'code.sql', 'gacha.sql', 'server2.sql', 'pay.sql', 'guard.sql', 'setup.sql', 'gacha.sql', 'server2.sql']) await db.exec(read(f));
  const level = v => db.query(`insert into ${s}.conf values ('roll', $1) on conflict (k) do update set v = excluded.v`, [v]), one = async (q, v) => (await db.query(q, v)).rows[0]; if (lv) await level(lv);
  let line = Promise.resolve(); const call = (role, n, b) => line = line.catch(() => {}).then(async () => { const k = Object.keys(b); await db.exec('set role ' + role); try { return (await db.query(`select public.${n}(${k.map((x, i) => `"${x}" => $${i + 1}`).join(', ')}) r`, k.map(x => b[x] && typeof b[x] === 'object' ? JSON.stringify(b[x]) : b[x]))).rows[0].r; } finally { await db.exec('reset role'); } });
  const rpc = async (n, b) => { try { return await call('service_role', n, b); } catch (e) { throw /^PT4/.test(e.code) ? Object.assign(e, { code: +e.code.slice(2) }) : e; } }, edge = (b, rnd) => roll({ rpc, game: async () => Core, ...(rnd && { rnd }) }, { db: s, key: randomUUID(), ...b });
  // เครื่องผู้เล่น 1 เครื่อง  net = ตัดคำขอหรือคำตอบของชื่อที่ระบุ 1 ครั้ง
  const device = (email, token, save) => {
    const store = { 'indiz-idle-server': s === 'indiz' ? '1' : '2', 'indiz-idle-dev': '1' }, log = [], net = { before: '', after: '' }, loc = { protocol: 'https:', hostname: 'x.io', href: 'https://x.io/g/', origin: 'https://x.io', pathname: '/g/' }; if (token) store[s === 'indiz' ? 'indiz-idle-member' : 'indiz-idle-member-2'] = JSON.stringify({ email, token });
    const fetch_ = async (u, o) => {
      const fn = u.split('/').pop(), name = fn.replace(/^indiz2?_/, ''), b = JSON.parse(o.body); log.push(name); if (net.before === name) { net.before = ''; throw new Error('หลุดก่อน'); } let r;
      try { r = { ok: true, status: 200, json: async () => out }; var out = u.includes('/functions/') ? await edge(b) : await call('anon', fn, b); } catch (e) { const c = typeof e.code === 'number' ? e.code : +String(e.code).slice(2), j = u.includes('/functions/') ? { error: e.message } : { code: e.code, message: e.message }; r = { ok: false, status: c || 500, json: async () => j }; }
      if (net.after === name) { net.after = ''; throw new Error('หลุดหลัง'); } return r;
    };
    const w = { Core, location: loc, localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } }, document: { querySelector: q => ({ content: q.includes('"indiz-supabase"') ? 'https://s' : q.includes('key') ? 'k' : '' }) }, history: { replaceState() {} }, fetch: fetch_ }; w.window = w;
    new Function('w', `with (w) { ${read('../game/member.js')} }`)(w);
    const S = { Core, Game, Member: w.Member, crypto: webcrypto, game: new Game(save ? J(save) : newSave()), KEY: 'save', localStorage: w.localStorage, $: () => ({ classList: { remove() {} } }), dlg: {}, halted: false, toast: m => m && log.push(m), store() { store.save = JSON.stringify(S.game.s); }, drawSkills() {}, redraw() {}, kicked: () => log.push('kicked') };
    S.swap = s2 => { S.game = new Game(s2); }; Object.assign(S, new Function('S', `with (S) { ${cut('async function sync(', '\n// บัญชีถูกเปิด')}\n${cut('const late = ms', '\n// ---------- ประกาศทั้งเซิร์ฟเวอร์')}; return { roll, sync }; }`)(S));
    return { S, log, net, store, get s() { return S.game.s; }, pull: (n = 10, banner = S.game.s.banner) => S.roll(g => g.pull(n, 'x'), { kind: 'pull', n, banner }) };
  };
  const member = async (email, save) => { await db.query(`insert into ${s}.members (email, token, save, best) values ($1, encode(sha256(convert_to($1, 'UTF8')), 'hex'), $2, 1)`, [email, save || null]); const d = device(email, email, save); await d.S.Member.ready; return d; };
  const cloud = async email => (await one(`select save from ${s}.members where email = $1`, [email])).save, book = async email => (await db.query(`select * from ${s}.rolls where email = $1 order by n`, [email])).rows;
  return { db, one, level, call, edge, device, member, cloud, book };
}
const rich = (o = {}) => { const g = new Game(newSave()); g.s.gems = 1e5; g.pull(10, 'd'); Object.assign(g.s, { name: 'ก', gems: 50000, freeDay: Core.arenaDay(Date.now()).day }, o); return J(g.s); }, heroes = s => JSON.stringify(Object.entries(s.heroes).map(([k, h]) => [k, h.dup]).sort());
module.exports = { lab, rich, heroes, read, ui, cut, J, SSR };
