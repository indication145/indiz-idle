// ส่องรูนของผู้เล่นอื่นในหน้าทีม: เห็นชุด สี ดาว เลขบวก แต่ห้ามเห็นออปชัน (ผู้ใช้กำหนด 2026-12-31)
const test = require('node:test'), A = require('node:assert'), fs = require('fs'), path = require('path'), Core = require('../game/core.js'), { DATA } = Core;
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), ui = read('game/ui.js'), line = s => { const i = ui.indexOf(s); A.ok(i > 0, s); return i; };
const cleanLook = new Function('RU', ui.slice(line('const cleanLook ='), line('const cleanPeer =')) + '; return cleanLook;')(DATA.runes);
test('ล้างข้อมูลรูนจากเซิร์ฟเวอร์: ช่อง สี ค่าเกิน และของแปลกปลอม', () => {
  A.equal(cleanLook(undefined), null); A.equal(cleanLook('x'), null); A.deepEqual(cleanLook([]), Array(6).fill(null)); // เซิร์ฟเวอร์เก่าไม่ส่งมา = ไม่มีข้อมูล ไม่ใช่ไม่ได้ใส่
  const l = cleanLook([[2, 'rage', 6, 15, [['crit', .3]]], [0, 'rage', 99, -5], [1, '<img>', 6, 1], [9, 'rage', 6, 1], null, 5, [4, '__proto__', 1, 1]]);
  A.deepEqual(l[2], { set: 'rage', c: DATA.runes.slots[2], star: 6, lv: 15 }); A.deepEqual(l[0], { set: 'rage', c: DATA.runes.slots[0], star: DATA.runes.maxStar, lv: 0 }); A.equal(l.filter(Boolean).length, 2);
});
test('หน้าส่องรูนไม่มีออปชัน และไม่ผูกกับกล่องออปชันของรูนเรา', () => {
  const src = ui.slice(line('const lookHtml ='), line('let lookTeam')); for (const w of ['.sub', 'data-tip', 'tile(', 'runeMain', 'x4', 'data-rune']) A.ok(!src.includes(w), w);
});
test('รูน 6 ดาว +15 ไฟลุกทุกที่ที่วาดรูน และเอฟเฟกต์ต่ำไม่ขยับ', () => {
  const maxed = new Function('RU', ui.slice(line('const maxed ='), line('const tile =')) + '; return maxed;')(DATA.runes); A.equal(maxed({ star: 6, lv: 14 }), ''); A.equal(maxed({ star: 5, lv: 15 }), ''); A.equal(maxed({ star: 6, lv: 15 }), ' mx');
  A.equal((ui.match(/s\$\{r\.star\}[^"]*" (?:\$\{attr\}|role)/g) || []).filter(m => m.includes('maxed(r)')).length, 2); const css = read('game/style.css'); A.ok(css.includes('html:not(.fxlow) .rune.mx::before{animation:rnfire')); A.ok(!/\.rune\.mx[^{,]*::after|rune_spark/.test(css), 'ไม่มีประกาย'); for (const a of ['items/runes/fire.png']) A.ok(fs.existsSync(path.join(__dirname, '../game/assets', a)), a);
});

test('แถบกรองออปชันรูนพับอยู่ กดปุ่มจึงกาง และเอาตัวที่เลือกออกได้ทีละอัน', () => {
  const ui = require('node:fs').readFileSync(require('node:path').join(__dirname, '../game/ui.js'), 'utf8');
  require('node:assert').match(ui, /let filO = false;/); require('node:assert').match(ui, /filOpen\(\) \{ filO = !filO;/);
  require('node:assert').match(ui, /\$\{filO \? `<div class="ofil"/);
});
