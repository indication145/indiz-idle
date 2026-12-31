// จอนอน: เงื่อนไขใน index.html ต้องตรงกับ ui.js และกฎจอนอนต้องอยู่ใน land.css ที่เดียว
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, '../game', f), 'utf8');
test('เงื่อนไขจอนอนตรงกันทั้ง index.html และ ui.js', () => {
  const css = read('index.html').match(/href="land\.css" media="([^"]+)"/)[1], js = read('ui.js').match(/const land = matchMedia\('([^']+)'\)/)[1]; assert.equal(css, js);
});
test('style.css ไม่มีกฎจอนอนของมือถือ', () => assert.ok(!/orientation:\s*landscape/.test(read('style.css'))));
test('หมุนจอไปกลับแล้วแถบบนไม่หาย: กรอบเกมตรึงกับจอ และดึงหน้าที่เลื่อนค้างกลับ', () => {
  assert.match(read('style.css'), /^#app\{position:fixed;inset:0;/m); assert.ok(!/#app\{[^}]*position:(?!fixed)/.test(read('land.css')));
  const js = read('ui.js'); assert.ok(js.includes('scrollTo(0, 0)') && js.includes("['resize', 'orientationchange']"));
});
