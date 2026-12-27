// โหลดเกมใหม่เองเมื่อเว็บมีเวอร์ชันใหม่: ต้องไม่วน ไม่ขัดผู้เล่น และกลับมาหน้าเดิม
const test = require('node:test'), A = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const read = f => fs.readFileSync(path.join(__dirname, '../game', f), 'utf8'), OLD = 'aaaaaaaaaaaa', NEW = 'bbbbbbbbbbbb';
function page({ build = OLD, web = NEW, store = {}, href = 'https://game.example/', full } = {}) {
  const w = { asked: 0 }, ctx = { window: {}, URL, AbortSignal, Date, setInterval() {}, document: { querySelector: () => ({ content: build }), addEventListener() {} },
    location: { href, replace: x => { w.gone = x; }, reload: () => { w.gone = 'reload'; } }, sessionStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { if (full) throw new Error('full'); store[k] = v; } },
    fetch: async () => { w.asked++; if (web === null) throw new Error('offline'); return { ok: true, text: async () => web }; } };
  vm.runInNewContext(read('update.js'), ctx); return { U: ctx.window.Update, w, store };
}
const FREE = { busy: false, dialog: false, idle: 1e4, hidden: false };
test('เวอร์ชันเดิม เน็ตหลุด หน้า error หรือเปิดจากเครื่อง ไม่โหลดใหม่', async () => {
  for (const o of [{ web: OLD }, { web: null }, { web: '<html>404</html>' }, { build: '' }]) { const { U } = page(o); A.equal(await U.check(), ''); A.equal(U.ready(FREE), false); }
});
test('มีเวอร์ชันใหม่: รอผู้เล่นว่าง ไม่ขัดตอนสู้หรือจ่ายเงิน', async () => {
  const { U } = page(); A.equal(U.ready(FREE), false); A.equal(await U.check(), NEW); A.equal(U.ready(FREE), true);
  A.equal(U.ready({ ...FREE, busy: true, idle: 1e9 }), false); A.equal(U.ready({ ...FREE, idle: 1000 }), false); A.equal(U.ready({ ...FREE, dialog: true }), false); A.equal(U.ready({ ...FREE, dialog: true, idle: 130e3 }), true); A.equal(U.ready({ ...FREE, idle: 0, hidden: true }), true);
});
test('โหลดแล้วกลับมาหน้าเดิมครั้งเดียว', async () => {
  const p = page(); await p.U.check(); p.U.go('heroes'); A.equal(p.w.gone, 'https://game.example/?b=' + NEW);
  const q = page({ build: NEW, store: p.store }); A.equal(q.U.back.tab, 'heroes'); A.equal(q.U.back.done, true); A.equal(await q.U.check(), ''); A.equal(page({ build: NEW, store: p.store }).U.back, null);
});
test('โหลดแล้วยังได้ไฟล์เก่า: ไม่วน รอแล้วค่อยลองใหม่', async () => {
  const p = page(); await p.U.check(); p.U.go('battle'); const o = { store: p.store, href: p.w.gone }, q = page(o); A.equal(q.U.back.done, false); A.equal(await q.U.check(), '');
  const k = Object.keys(p.store)[0], m = JSON.parse(p.store[k]); m.at -= 700e3; p.store[k] = JSON.stringify(m); const r = page(o); A.equal(await r.U.check(), NEW); r.U.go('battle'); A.equal(r.w.gone, 'reload');
  const f = page({ full: true }); await f.U.check(); A.equal(f.U.go('battle'), false); A.equal(f.w.gone, undefined); A.equal(await f.U.check(), '');
});
test('หน้าเกมบันทึกเซฟก่อนโหลดใหม่ และไม่ขัดตอนจ่ายเงินหรือสู้', () => {
  const ui = read('ui.js'), html = read('index.html'); A.ok(html.indexOf('src="update.js"') < html.indexOf('src="ui.js"') && html.includes('src="update.js"'));
  A.match(ui, /store\(\); if \(!saveOk \|\| !Update\.go\(tab\)\)/); const b = ui.match(/const updBusy = .*/)[0]; for (const k of ['paying', 'game.dg', 'game.re', 'arenaUI.on', 'raidUI.on', 'Member.hold', 'halted', 'input']) A.ok(b.includes(k), k);
});
