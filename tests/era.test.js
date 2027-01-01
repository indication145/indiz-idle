// เลขรอบของเซฟ: ล้างเซฟทั้งเซิร์ฟเวอร์แล้วเซฟรอบก่อนต้องกลับมาไม่ได้ (ฝั่งเกม)  ฝั่งเซิร์ฟเวอร์อยู่ที่ supabase/gacha.test.js
const test = require('node:test'), A = require('node:assert'), fs = require('fs'), path = require('path'), { Game, newSave, cleanSave } = require('../game/core.js');
const ui = fs.readFileSync(path.join(__dirname, '../game/ui.js'), 'utf8'), i = ui.indexOf('const ERANOTE'), src = ui.slice(i, ui.indexOf('\nMember.onEra = eraCheck', i));
const run = (save, era, o = {}) => {
  const log = [], store = { k: 'x' }, S = { KEY: 'k', STEPKEY: 'step', halted: false, started: false, old: save, owed: 5, game: new Game(save), view: {}, Game, dlg: { open: false }, loginShow: () => log.push('login'), location: { reload: () => log.push('reload') }, sessionStorage: { setItem: (k, v) => log.push(k + '=' + v) },
    localStorage: { setItem: (k, v) => { store[k] = v; }, removeItem: k => { delete store[k]; } }, Member: { era, floor: 5, leave: () => log.push('leave'), stamp: s => { if (s.era < 0 && era !== null) s.era = era; return s; } }, ...o };
  const f = new Function('S', `with (S) { ${src}; return { eraCheck, msg: () => eraMsg }; }`)(S); f.eraCheck(); return { S, log: log.join(), store, msg: f.msg() }; };
const play = (o = {}) => ({ ...newSave(), heroes: { suriyan: { lv: 9, star: 1, dup: 0 } }, best: 40, era: 0, ...o });
test('ช่องเลขรอบ: เกมใหม่ยังไม่รู้เลข เซฟเดิมที่ไม่มีช่องนี้ = 0', () => {
  A.equal(new Game(null).s.era, -1); const o = play(); delete o.era; A.equal(new Game(o).s.era, 0); A.equal(cleanSave(o).era, 0); A.equal(cleanSave(play({ era: 3 })).era, 3); A.equal(cleanSave(play({ era: -1 })).era, -1); A.equal(cleanSave(play({ era: 'x' })).era, 0);
});
test('เลขตรงกัน ไม่รู้เลข หรือเซฟใหม่กว่า: ไม่แตะเซฟ', () => {
  for (const [s, e] of [[play(), 0], [play(), null], [play({ era: 2 }), 1]]) { const r = run(s, e); A.equal(r.log, ''); A.equal(r.store.k, 'x'); A.equal(r.S.game.s.best, 40); }
  const n = run(null, 2); A.equal(n.log, ''); A.equal(n.S.game.s.era, 2);
});
test('เซฟรอบก่อน: พักไว้ ออกจากบัญชี เริ่มใหม่', () => {
  const r = run(play(), 1); A.equal(r.log, 'leave'); A.equal(r.store.k, undefined); A.equal(JSON.parse(r.store['k-aside']).best, 40); A.equal(r.S.game.s.era, 1); A.equal(r.S.old, null); A.equal(r.S.owed, 0); A.ok(r.S.game.noHero() && r.msg);
  const live = run(play(), 1, { started: true }); A.equal(live.log, 'leave,step=era,reload'); A.ok(live.S.halted && live.store['k-aside'] && !live.store.k);
  const none = run(play({ heroes: {} }), 1); A.equal(none.store['k-aside'], undefined); A.equal(none.msg, ''); A.equal(none.S.game.s.era, 1);
  A.equal(run(play(), 1, { dlg: { open: true, querySelector: () => 1 } }).log, 'leave,login');
});
