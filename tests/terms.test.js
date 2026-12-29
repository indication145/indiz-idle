// หน้าเงื่อนไขการซื้อต้องตรงกับร้านค้าจริง
const test = require('node:test'), A = require('node:assert'), fs = require('fs'), path = require('path'), Core = require('../game/core.js'), { DATA } = Core, read = f => fs.readFileSync(path.join(__dirname, '../game', f), 'utf8');
test('ชื่อ ราคา และวันแจ้งล้างเซฟตรงกับ DATA มีลิงก์ครบทุกจุด', () => {
  const h = read('terms.html'), rows = [...h.matchAll(/data-item="(\w+)"><td>(.*?)<\/td><td>(\d+) บาท/g)], en = h.slice(h.indexOf('id="en"'));
  A.deepEqual(rows.map(r => r[1]).sort(), DATA.shop.filter(p => !p.off).map(p => p.id).sort());
  for (const p of DATA.shop.filter(p => p.need)) { const s = Core.stageName(p.need); A.ok(rows.find(r => r[1] === p.id)[2].includes(`ด่าน ${s} `)); A.ok(en.includes(s)); }
  for (const [, id, name, baht] of rows) { const p = DATA.shop.find(p => p.id === id); A.ok(name.startsWith(p.name), id); A.equal(+baht, p.baht); A.equal(name.includes('30 วัน'), p.days === 30); A.match(en, new RegExp(`\\b${p.baht}\\b`)); }
  if (DATA.cbt) for (const m of h.matchAll(/data-wipe>(\d+)</g)) A.equal(+m[1], DATA.cbt.wipe);
  A.match(read('index.html'), /id="legal"><a href="terms\.html"/); A.equal(read('ui.js').split('${TERMS}').length, 3); A.match(read('privacy.html'), /href="terms\.html"/);
});
