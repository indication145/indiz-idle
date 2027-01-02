// เพิ่มเกมลงหน้าจอโฮม: manifest ครบตามที่ Android ต้องการ และขนาดไอคอนตรงจริง
const test = require('node:test'), A = require('node:assert'), fs = require('fs'), path = require('path'), G = path.join(__dirname, '../game'), read = f => fs.readFileSync(path.join(G, f), 'utf8');
test('manifest และไอคอนพร้อมติดตั้ง', () => {
  const m = JSON.parse(read('manifest.json')); A.equal(m.display, 'standalone'); A.deepEqual([m.id, m.start_url, m.scope], ['./', './', './']); A.ok(m.name && m.short_name.length <= 12);
  for (const i of m.icons) { const b = fs.readFileSync(path.join(G, i.src)); A.equal(`${b.readUInt32BE(16)}x${b.readUInt32BE(20)}`, i.sizes); }
  for (const s of ['192x192', '512x512']) A.ok(m.icons.some(i => i.sizes === s && i.purpose === 'any')); A.ok(m.icons.some(i => i.purpose === 'maskable'));
  const h = read('index.html'); A.match(h, /rel="manifest" href="manifest\.json"/); A.match(h, /rel="apple-touch-icon"/); A.ok(h.includes(`name="theme-color" content="${m.theme_color}"`));
});
test('ไฟล์เกมทุกไฟล์อ่านได้ ไม่มีชื่อซ้ำหรือวงเล็บขาด', () => { const vm = require('vm'); for (const f of fs.readdirSync(G).filter(f => f.endsWith('.js'))) A.doesNotThrow(() => new vm.Script(read(f), { filename: f })); });
test('หน้าเกมซูมด้วยสองนิ้วไม่ได้ หน้าอ่านข้อความยังซูมได้', () => {
  A.match(read('index.html'), /name="viewport" content="[^"]*maximum-scale=1, user-scalable=no/); A.match(read('style.css'), /html,body\{[^}]*touch-action:pan-x pan-y/);
  const u = read('ui.js'); A.ok(u.includes("e.touches.length > 1 && e.cancelable") && u.includes("'gesturestart'"));
  for (const f of ['terms.html', 'privacy.html']) A.doesNotMatch(read(f), /user-scalable|maximum-scale/);
});
test('ไม่มีแถบเลื่อนทั้งเกม และเมาส์ปาดเลื่อนได้', () => {
  const s = read('style.css'), l = read('land.css'), u = read('ui.js'); A.ok(s.includes('*{scrollbar-width:none}*::-webkit-scrollbar{display:none}')); A.equal((s + l).match(/scrollbar-(width|color)/g).length, 1);
  A.ok(u.includes("swipe = e.pointerType === 'mouse'") && u.includes('if (drag || td || rd || mv ||')); // นิ้วใช้การเลื่อนของเบราว์เซอร์ ที่ลากทำอย่างอื่นไม่โดนแย่ง
});
