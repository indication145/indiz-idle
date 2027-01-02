// ที่อยู่ภาพใน game/assets/ (แยกโฟลเดอร์ตามหมวด): node --test tests/assets.test.js
// ทุกที่ที่เกมเรียกต้องมีไฟล์จริง เทียบตัวพิมพ์เล็กใหญ่ด้วย เพราะเว็บจริงแยก แต่ Windows ไม่แยก
const test = require('node:test'), A = require('node:assert'), fs = require('fs'), path = require('path'), G = path.join(__dirname, '../game') + '/';
const walk = d => fs.readdirSync(G + d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(d + '/' + e.name) : d + '/' + e.name), all = walk('assets'), has = new Set(all);
const code = ['', 'admin/'].flatMap(d => fs.readdirSync(G + d).filter(f => /\.(js|css|html|json)$/.test(f) && !/_sfx\.js$|^bgm_|^jsqr/.test(f)).map(f => d + f));
test('ไม่มีไฟล์วางชั้นนอกสุด และไม่มีชื่อชนกันเมื่อไม่แยกตัวพิมพ์', () => { A.deepEqual(all.filter(f => f.split('/').length < 3), []); A.equal(new Set(all.map(f => f.toLowerCase())).size, all.length); });
test('ที่อยู่ภาพทุกจุดในโค้ดมีไฟล์จริง ช่องที่มาจากตัวแปรต้องมีไฟล์ที่เข้าแบบ', () => { let n = 0;
  for (const f of code) { const s = fs.readFileSync(G + f, 'utf8');
    for (const m of s.matchAll(/assets\/((?:\$\{(?:[^{}]|\{[^{}]*\})*\}|[\w.\/-])+)/g)) { const p = m[1]; if (!/\.(png|webp|svg)$/.test(p) || p.startsWith('$')) continue; n++; // ขึ้นต้นด้วยตัวแปร = ตรวจข้อถัดไป
      if (!p.includes('$')) { A.ok(has.has('assets/' + p), `${f}: ${p}`); continue; }
      const re = new RegExp('^assets/' + p.split(/\$\{(?:[^{}]|\{[^{}]*\})*\}/).map(x => x.replace(/[.\-]/g, '\\$&')).join('[\\w-]*') + '$'); A.ok(all.some(a => re.test(a)), `${f}: ${p}`); } }
  A.ok(n > 120, 'เจอแค่ ' + n); });
test('ภาพสนามรบที่เรียกด้วยชื่อสั้นใน view.js มีไฟล์ครบ', () => { const asked = [], C = require('../game/core.js'), window = {}, src = f => fs.readFileSync(G + f, 'utf8');
  const Image = function () { Object.defineProperty(this, 'src', { set: v => { asked.push(v); if (this.onload) this.onload(); } }); }, document = { createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => ({}) }) }), addEventListener() {} };
  const Scene = new Function('window', 'document', 'Core', 'Image', src('scene.js') + '\nreturn window.Scene;')(window, document, C, Image); new Function('window', 'document', 'Core', 'Image', 'Scene', 'matchMedia', src('view.js'))(window, document, C, Image, Scene, () => ({ matches: false }));
  A.ok(asked.length > 250, 'เรียกแค่ ' + asked.length); for (const p of asked) A.ok(has.has(p), p); });
