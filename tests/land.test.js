// จอนอน: เงื่อนไขใน index.html ต้องตรงกับ ui.js และกฎจอนอนต้องอยู่ใน land.css ที่เดียว
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, '../game', f), 'utf8');
test('เงื่อนไขจอนอนตรงกันทั้ง index.html และ ui.js', () => {
  const css = read('index.html').match(/href="land\.css" media="([^"]+)"/)[1], js = read('ui.js').match(/const land = matchMedia\('([^']+)'\)/)[1]; assert.equal(css, js);
});
test('style.css ไม่มีกฎจอนอนของมือถือ', () => assert.ok(!/orientation:\s*landscape/.test(read('style.css'))));
