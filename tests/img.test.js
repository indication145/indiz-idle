// ย่อภาพตอนขึ้นเว็บ (tools/pack_img.py): กันชื่อชนและกันลืมขั้นตอน  ภาพเหมือนเดิมทุกพิกเซลหรือไม่ สคริปต์ตรวจเองทุกไฟล์
const test = require('node:test'), A = require('node:assert'), fs = require('fs'), path = require('path'), R = f => path.join(__dirname, '..', f);
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(d + '/' + e.name) : d + '/' + e.name);
test('ภาพ .png กับ .webp ห้ามชื่อเดียวกัน ไม่งั้นย่อภาพตอนขึ้นเว็บไม่ได้', () => {
  const l = walk(R('game/assets')), w = new Set(l.filter(f => f.endsWith('.webp')).map(f => f.slice(0, -5))); A.deepEqual(l.filter(f => f.endsWith('.png') && w.has(f.slice(0, -4))), []);
});
test('deploy ย่อภาพหลังสร้างชุดอังกฤษ และก่อนใส่เลขเวอร์ชัน', () => {
  const s = fs.readFileSync(R('.github/workflows/deploy.yml'), 'utf8'), at = ['tools/make_en.js', 'tools/pack_img.py game', '.github/stamp.sh'].map(k => s.lastIndexOf(k)); A.ok(at[0] > 0 && at[0] < at[1] && at[1] < at[2], at.join());
});
