// เลือกเซิร์ฟเวอร์: ข้อมูลในเครื่องและฟังก์ชันบนฐานข้อมูลต้องแยกขาดจากกัน
const test = require('node:test'), A = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm'), { webcrypto } = require('crypto'), Core = require('../game/core.js'), { make, read } = require('../supabase/make_server2.js');
const SRC = fs.readFileSync(path.join(__dirname, '../game/member.js'), 'utf8'), HOME = 'https://game.example/';
function page(store, { href = HOME, sb = true, fail } = {}) {
  const calls = [], w = {}, u = new URL(href), ctx = { Core, window: {}, URL, URLSearchParams, TextEncoder, Uint8Array, AbortSignal, btoa, crypto: webcrypto, performance, Date, setTimeout, history: { replaceState() {} },
    document: { querySelector: q => ({ content: !sb ? '' : q.includes('supabase-key') ? 'k' : q.includes('supabase') ? 'https://x.supabase.co' : '' }) }, location: { href, protocol: u.protocol, hostname: u.hostname, origin: u.origin, pathname: u.pathname, assign: x => { w.gone = x; } },
    localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { if (fail) throw new Error('full'); store[k] = String(v); }, removeItem: k => { delete store[k]; } },
    fetch: async (a, o) => { calls.push([a, o]); return { ok: true, status: 200, json: async () => a.includes('token?') ? { access_token: 'jwt' } : a.includes('_login') ? { email: 'a@b.c', token: 't', save: null } : { open: true, now: Date.UTC(2026, 11, 27) } }; } };
  vm.runInNewContext(SRC, ctx); return { M: ctx.window.Member, calls, w };
}
const SAVE = { heroes: { circe: {} }, shop: {} };
test('ผู้เล่นทั่วไปเห็นเฉพาะ CBT: ไม่ว่าเคยอยู่เซิร์ฟเวอร์ทดสอบ พิมพ์เลือกเอง หรือกลับจาก Google', async () => {
  const dev = Core.DATA.servers.filter(s => s.dev); A.deepEqual(dev.map(s => s.id), [1]);
  for (const s of [{}, { 'indiz-idle-server': '1', 'indiz-idle-member': '{"email":"a@b.c","token":"old"}', 'indiz-idle-save': '{}' }, { 'indiz-idle-dev': '0' }]) {
    const old = JSON.stringify(s), p = page(s); await p.M.ready; A.equal(p.M.srv.id, 2); A.deepEqual([...p.M.servers].map(x => x.id), [2]); A.equal(p.M.email, ''); A.equal(p.M.setServer(1), false); A.ok(p.calls.every(c => c[0].includes('/rpc/indiz2_'))); A.equal(JSON.stringify(s), old); }
  const g = { 'indiz-idle-google': '{"v":"x","s":1}' }, b = page(g, { href: HOME + '?code=abc' }); await b.M.ready; A.equal(b.M.srv.id, 2); A.ok(!b.calls.some(c => c[0].includes('/rpc/indiz_')));
});
test('ทีมงานเปิดด้วย ?dev=1 เครื่องนั้นเห็นทั้งสอง เริ่มที่ CBT และ ?dev=0 ซ่อนกลับ', () => {
  const s = {}, p = page(s, { href: HOME + '?dev=1' }); A.deepEqual([...p.M.servers].map(x => x.id), [1, 2]); A.equal(p.M.srv.id, 2); A.equal(p.M.setServer(1), true); A.equal(page(s).M.srv.id, 1);
  const q = page(s, { href: HOME + '?dev=0' }); A.equal(q.M.srv.id, 2); A.equal(q.M.servers.length, 1); A.equal(page(s).M.servers.length, 1);
});
test('เครื่องทีมงานอยู่เซิร์ฟเวอร์ทดสอบต่อด้วยคีย์เดิม เซฟและบัญชีไม่หาย', async () => {
  const p = page({ 'indiz-idle-dev': '1', 'indiz-idle-server': '1', 'indiz-idle-member': '{"email":"a@b.c","token":"old"}' }); await p.M.ready; A.equal(p.M.srv.id, 1); A.equal(p.M.email, 'a@b.c'); A.equal(p.M.slot('indiz-idle-save'), 'indiz-idle-save');
  await p.M.save(SAVE); A.ok(p.calls.length > 1 && p.calls.every(c => c[0].includes('/rpc/indiz_')));
});
test('เซิร์ฟเวอร์ 2 ไม่เห็นบัญชีของเซิร์ฟเวอร์ 1 และเรียกเฉพาะ indiz2_', async () => {
  const s = { 'indiz-idle-dev': '1', 'indiz-idle-member': '{"email":"a@b.c","token":"old"}' }; A.equal(page(s).M.setServer(2), true); const p = page(s); await p.M.ready; A.equal(p.M.srv.id, 2); A.equal(p.M.email, ''); A.equal(p.M.slot('indiz-idle-save'), 'indiz-idle-save-2'); A.equal(p.M.slot('indiz-idle-save', 1), 'indiz-idle-save');
  p.M.use({ email: 'a@b.c', token: 'new' }); await p.M.save(SAVE); await p.M.map(0); await p.M.arena('', {}); await p.M.raid('', {}); await p.M.shout(['circe', 'circe']); A.equal(p.calls.length, 6); A.ok(p.calls.every(c => c[0].includes('/rpc/indiz2_')));
  A.match(s['indiz-idle-member'], /old/); A.match(s['indiz-idle-member-2'], /new/); await p.M.leave(); A.match(s['indiz-idle-member'], /old/); A.equal(page(s).M.setServer(1), true); A.equal(page(s).M.email, 'a@b.c');
});
test('กลับจาก Google เข้าเซิร์ฟเวอร์ที่กดเข้า แม้อีกแท็บเปลี่ยนไปแล้ว', async () => {
  const s = { 'indiz-idle-dev': '1', 'indiz-idle-server': '2' }; await page(s).M.goGoogle(); s['indiz-idle-server'] = '1';
  const p = page(s, { href: HOME + '?code=abc' }); await p.M.ready; A.equal(p.M.srv.id, 2); A.ok(p.calls.some(c => c[0].endsWith('/rpc/indiz2_login'))); A.ok(!p.calls.some(c => c[0].includes('/rpc/indiz_'))); A.equal(s['indiz-idle-server'], '2');
});
test('ค่าที่จำไว้ผิด บันทึกไม่ได้ และเซิร์ฟเวอร์ Node', async () => {
  for (const v of ['9', 'x', '', 'null']) A.equal(page({ 'indiz-idle-dev': '1', 'indiz-idle-server': v }).M.srv.id, 2); A.equal(page({}).M.setServer(9), false); A.equal(page({}, { fail: true }).M.setServer(2), false);
  const n = page({ 'indiz-idle-server': '2' }, { sb: false }); await n.M.ready; A.equal(n.M.servers.length, 1); A.equal(n.calls.length, 0); // ห้ามปนกับบัญชีของเซิร์ฟเวอร์ 1
});
test('server2.sql ตรงกับไฟล์ต้นทาง และไม่แตะข้อมูลเซิร์ฟเวอร์ 1', () => {
  const q = read('server2.sql'); A.equal(q, make(), 'รัน node supabase/make_server2.js ใหม่');
  const code = q.replace(/--.*$/gm, ''); A.deepEqual([...new Set(code.match(/(?<![a-z0-9@.])indiz(?![a-z0-9])\.?\w*/g))], ['indiz.admins']); A.ok(!/(insert into|update|delete from|drop \w+( if exists)?) (public\.)?indiz[._]/.test(code));
  for (const f of ['setup', 'arena', 'raid', 'admin', 'friend', 'code']) for (const [, n] of read(f + '.sql').matchAll(/function public\.indiz_(\w+)/g)) A.ok(code.includes('function public.indiz2_' + n + '('), n);
  A.equal(new Set(Core.DATA.servers.map(s => s.id)).size, Core.DATA.servers.length); A.equal(new Set(Core.DATA.servers.map(s => s.db)).size, Core.DATA.servers.length); A.equal(Core.DATA.servers[0].db, 'indiz');
});

test('หน้าทีมงานในหน้าแอดมิน: เปิดเกมเซิร์ฟเวอร์ทดสอบด้วยลิงก์เดียวกับที่เกมรู้จัก และเรียกฟังก์ชันที่มีใน dev.sql', () => {
  const fs = require('fs'), path = require('path'), read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), js = read('game/admin/admin.js'), q = read('supabase/dev.sql'), A = require('node:assert');
  A.match(read('game/admin/index.html'), /data-tab="devs"/); A.match(js, /href="\.\.\/\?dev=1"/); A.match(read('game/member.js'), /searchParams\.get\('dev'\)/);
  for (const f of ['devs', 'dev']) { A.ok(js.includes(`slipApi('${f}'`), f); const b = q.split(`function public.indiz_admin_${f}(`)[1]; A.match(b.slice(0, 400), /a text := indiz\.admin\(\)/, f); }
});
