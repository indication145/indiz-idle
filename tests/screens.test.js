// กันลืม: หน้าจอใหม่ทุกหน้าต้องอยู่ในตัวตรวจหน้าจอ tests/ui-check.js (ผู้ใช้กำหนด 2026-12-31)
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), { PAGES, SKIP } = require('./ui-check.js');
const read = f => fs.readFileSync(path.join(__dirname, '../game', f), 'utf8'), cmds = PAGES.map(p => p[1]).join('\n');
// ชื่อฟังก์ชันที่เปิดหน้าต่างด้วย show() ในไฟล์นั้น
function openers(src) { // ui.js ดูเฉพาะฟังก์ชันชั้นนอกสุด ไฟล์อื่นอยู่ในกล่องครอบอีกชั้น
  const top = src.includes('const PANEL = {');
  const out = new Set(); let fn = '';
  for (const l of src.split('\n')) { const m = l.match(/^ {0,4}(?:async )?(?:function (\w+)\(|const (\w+) = (?:async )?(?:\w+|\([^)]*\)) =>|(\w+)\([^)]*\) \{)/); if (m && !(l[0] === ' ' && (top || m[2] && l.startsWith('    ')))) fn = m[1] || m[2] || m[3]; if (/(^|[^.\w])show\(/.test(l) && !/function show\(/.test(l)) out.add(fn); }
  return [...out];
}
test('ทุกหน้าต่างอยู่ในตัวตรวจหน้าจอ', () => {
  for (const f of ['ui.js', 'arena_ui.js', 'raid_ui.js', 'maze_ui.js']) { const miss = openers(read(f)).filter(n => !SKIP[n] && !new RegExp(`\\b${n}\\(`).test(cmds));
    assert.deepEqual(miss, [], `${f}: หน้าใหม่ยังไม่อยู่ใน PAGES ของ tests/ui-check.js ใส่แล้วรัน node tests/ui-check.js <หน้า>`); }
});
test('ทุกแท็บเมนูอยู่ในตัวตรวจหน้าจอ', () => {
  const s = read('ui.js'), body = s.slice(s.indexOf('const PANEL = {'), s.indexOf('\n};', s.indexOf('const PANEL = {'))), tabs = [...body.matchAll(/^  (\w+): \(\) =>/gm)].map(m => m[1]);
  assert.ok(tabs.length > 10); assert.deepEqual(tabs.filter(t => !new RegExp(`openTab\\('${t}'\\)`).test(cmds)), []);
});
