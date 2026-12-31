// ลำดับเข้าเกม: แตะเริ่ม > เลือกเซิร์ฟเวอร์ > เข้าสู่ระบบ > เข้าเกม (ผู้ใช้กำหนด 2026-12-31)
const test = require('node:test'), A = require('node:assert'), fs = require('fs'), path = require('path'), { DATA } = require('../game/core.js');
const read = f => fs.readFileSync(path.join(__dirname, '../game', f), 'utf8'), ui = read('ui.js');
const step = (name, end) => { const i = ui.indexOf(name); A.ok(i > 0, name); return ui.slice(i, ui.indexOf(end, i)); };
test('แตะเริ่มแล้วไปเลือกเซิร์ฟเวอร์ก่อนเสมอ ไม่เข้าเกมทันที', () => {
  A.ok(ui.includes("b.id === 'start') enter();")); const src = step('const enter = ', '\n');
  const run = (started, manySrv) => { const log = []; new Function('started', 'manySrv', 'srvShow', 'loginShow', src + '; enter();')(started, manySrv, () => log.push('srv'), () => log.push('login')); return log.join(); };
  A.equal(run(false, true), 'srv'); A.equal(run(false, false), 'login'); A.equal(run(true, true), ''); A.ok(!ui.includes("'เล่นต่อ ด่าน '")); A.ok(!read('index.html').includes('id="srv"'));
});
test('เลือกเซิร์ฟเวอร์: ตัวเดิมไปขั้นเข้าสู่ระบบ ตัวอื่นโหลดใหม่แล้วไปต่อเอง', async () => {
  const src = step('async function setSrv(', '\nfunction loginShow').split('// ขั้นเข้าสู่ระบบ')[0], go = async (id, started) => {
    const log = [], b = {}, S = { Member: { srv: { id: 1 }, setServer: () => true }, dlg: { close: () => log.push('close'), querySelectorAll: () => [b] }, $: () => b, STEPKEY: 'k', sessionStorage: { setItem: k => log.push(k) }, started, srvOk: false, loginShow: () => log.push('login'), store: () => log.push('store'), sync: async () => log.push('sync'), setTimeout: f => 0, location: { reload: () => log.push('reload') }, toast() {} };
    await new Function('S', `with (S) { ${src}; return setSrv(${id}); }`)(S); return log.join(); };
  A.equal(await go(1, false), 'login'); A.equal(await go(1, true), 'close'); A.equal(await go(2, false), 'k,reload'); A.equal(await go(2, true), 'k,store,sync,reload');
});
test('ทุกเซิร์ฟเวอร์มีภาพการ์ด และไฟล์มีจริง', () => { const bg = eval('(' + ui.match(/SRVBG = (\{.*?\})/)[1] + ')'); for (const s of DATA.servers) A.ok(fs.existsSync(path.join(__dirname, `../game/assets/${bg[s.id]}.webp`)), s.name); });
test('เข้าบัญชีแล้วมีสองเซฟ: บัญชีไกลกว่าทุกด้านใช้เลย เครื่องไกลกว่าแม้ด้านเดียวต้องถาม', () => {
  const run = (cloud, mine) => {
    const log = [], S = { Core: { cleanSave: s => s }, game: { s: mine, claimGift: () => null }, Member: { use() {} }, useCloud: s => { log.push('cloud'); return s; }, store() {}, sync: () => new Promise(() => {}), toast() {}, now: () => 0, away: 0, closed: null, choose: null, dlg: { open: false }, welcome() {}, back: null, show: () => log.push('ask'), lineOf: () => '' };
    new Function('S', `with (S) { ${step('const ahead', '\nlet joining')}\n; ${step('function joined(', '\nlet choose')}; joined({ save: S.cloud }); }`)(Object.assign(S, { cloud })); return log.join(); };
  const at = o => ({ name: 'a', pulls: 50, kills: 500, best: 100, tower: 20, heroes: {}, ...o });
  A.equal(run(at(), at({ name: 'b', pulls: 5, kills: 40, best: 12, tower: 0 })), 'cloud'); for (const k of ['pulls', 'kills', 'best', 'tower']) A.equal(run(at(), at({ name: 'b', [k]: 9999 })), 'ask', k);
  A.equal(run(at(), at({ kills: 600 })), ''); A.equal(run(null, at()), ''); A.equal(run(at(), at({ name: 'b', best: 1, pulls: 0 })), 'cloud');
});
