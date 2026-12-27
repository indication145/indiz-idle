// ภาพใหญ่ในหน้าฮีโร่ทั้ง 3 ร่างต้องตัวเท่ากัน: node --test tests/form-art.test.js
const { test } = require('node:test'), A = require('node:assert'), fs = require('fs'), path = require('path'), G = path.join(__dirname, '../game'), { DATA } = require('../game/core.js');
const ui = fs.readFileSync(path.join(G, 'ui.js'), 'utf8'), css = fs.readFileSync(path.join(G, 'style.css'), 'utf8');
test('มีภาพใหญ่ครบ 3 ร่าง และฉากหลังประจำตัว', () => { for (const id of Object.keys(DATA.heroes)) for (const f of [`cover_${id}`, `art_${id}_purple`, `art_${id}_red`, `hbg_${id}`]) A.ok(fs.existsSync(path.join(G, 'assets', f + '.webp')), f); for (const id of Object.keys(DATA.elves)) A.ok(fs.existsSync(path.join(G, 'assets', `hbg_elf_${id}.webp`)), id); });
test('ภาพใหญ่ใช้ standPic ทุกที่ ไม่ขยายจนล้นแบบเดิม และไม่เผยสีฉากตอนยังเป็นเงาดำ', () => { A.equal(ui.split('standPic(').length - 1, 4); A.ok(!/\.stand>img\.full\{[^}]*cover/.test(css)); A.ok(css.includes('.lure .hbg')); });
