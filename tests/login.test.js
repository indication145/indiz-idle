// เข้าด้วย Google ใน member.js: จำลองหน้าเว็บ ไปหน้า Google แล้วกลับมา
const test = require('node:test'), A = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm'), { webcrypto } = require('crypto');
const SRC = fs.readFileSync(path.join(__dirname, '../game/member.js'), 'utf8'), NOW = Date.UTC(2026, 11, 26, 5);
function page(href, store, api = {}) {
  const calls = [], w = { href, gone: '' }, ctx = { window: {}, URL, URLSearchParams, TextEncoder, Uint8Array, AbortSignal, btoa, crypto: webcrypto, performance, Date, document: { querySelector: q => ({ content: q.includes('supabase-key') ? 'k' : q.includes('supabase') ? 'https://x.supabase.co' : '' }) },
    localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; }, removeItem: k => { delete store[k]; } }, history: { replaceState: (a, b, u) => { w.href = String(u); } }, setTimeout,
    fetch: async (u, o) => { const n = u.replace('https://x.supabase.co', ''); calls.push([n, o]); const r = Object.entries(api).find(([k]) => n.includes(k)); const [s, j] = r ? r[1] : n.includes('indiz2_config') ? [200, { open: true, now: NOW }] : [200, {}]; return { ok: s < 400, status: s, json: async () => j }; } };
  const u = new URL(href); ctx.location = { href, protocol: u.protocol, hostname: u.hostname, origin: u.origin, pathname: u.pathname, assign: x => { w.gone = x; } };
  ctx.Core = require('../game/core.js'); vm.runInNewContext(SRC, ctx); return { M: ctx.window.Member, calls, w };
}
const HOME = 'https://game.example/indiz/', LOGIN = { email: 'a@gmail.com', token: 't'.repeat(64), isNew: false, save: null, now: NOW };
test('ไป Google แล้วกลับมา: แลก token ของเกม ยังไม่ถือว่าเข้าบัญชีจนกว่าจะเลือกเซฟ', async () => {
  const store = {}, a = page(HOME + 'index.html', store); await a.M.ready; A.equal(a.M.back, null); await a.M.goGoogle(); const g = new URL(a.w.gone); A.equal(g.searchParams.get('provider'), 'google'); A.equal(g.searchParams.get('redirect_to'), HOME);
  const { v } = JSON.parse(store['indiz-idle-google']); A.ok(v.length >= 43); A.equal(g.searchParams.get('code_challenge'), Buffer.from(await webcrypto.subtle.digest('SHA-256', Buffer.from(v))).toString('base64url')); A.ok(!a.w.gone.includes(v));
  const b = page(HOME + '?code=abc&x=1', store, { 'grant_type=pkce': [200, { access_token: 'jwt' }], indiz2_login: [200, LOGIN] }); A.equal(b.M.coming, true); A.equal(a.M.coming, false); await b.M.ready; A.equal(b.M.back.email, 'a@gmail.com'); A.equal(b.M.email, ''); A.equal(b.w.href, HOME + '?x=1'); A.ok(!store['indiz-idle-google']);
  const p = n => b.calls.find(c => c[0].includes(n)); A.deepEqual(JSON.parse(p('pkce')[1].body), { auth_code: 'abc', code_verifier: v }); A.equal(p('indiz2_login')[1].headers.Authorization, 'Bearer jwt'); A.ok(p('logout')); b.M.use(b.M.back); A.equal(b.M.email, 'a@gmail.com'); A.ok(!JSON.stringify(store).includes('jwt'));
});
test('ลิงก์ที่คนอื่นส่งมา ยกเลิก และบัญชีถูกระงับ', async () => {
  const a = page(HOME + '?code=evil', {}); await a.M.ready; A.equal(a.M.back, null); A.ok(!a.calls.some(c => c[0].includes('token')));
  const s = () => ({ 'indiz-idle-google': '{"v":"' + 'x'.repeat(64) + '"}' }), b = page(HOME + '?error=access_denied', s()); await b.M.ready; A.ok(b.M.back.error);
  const c = page(HOME + '?code=abc', s(), { 'grant_type=pkce': [200, { access_token: 'jwt' }], indiz2_login: [403, { code: 'PT403', message: 'บัญชีนี้ถูกระงับ: โกง' }] }); await c.M.ready; A.match(c.M.back.error, /ระงับ/); A.ok(c.M.open); A.equal(c.M.email, '');
  const d = page(HOME + '?code=abc', s(), { 'grant_type=pkce': [400, {}] }); await d.M.ready; A.match(d.M.back.error, /ไม่สำเร็จ/);
});
