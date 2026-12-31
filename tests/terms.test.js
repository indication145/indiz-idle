// หน้าเงื่อนไขการซื้อต้องตรงกับร้านค้าจริง
const test = require('node:test'), A = require('node:assert'), fs = require('fs'), path = require('path'), Core = require('../game/core.js'), { DATA } = Core, read = f => fs.readFileSync(path.join(__dirname, '../game', f), 'utf8');
test('ชื่อ ราคา และวันแจ้งล้างเซฟตรงกับ DATA มีลิงก์ครบทุกจุด', () => {
  const h = read('terms.html'), en = read('terms_en.html'), T = JSON.parse(fs.readFileSync(path.join(__dirname, '../tools/en.json'), 'utf8')), live = DATA.shop.filter(p => !p.off);
  for (const [src, re, day, name] of [[h, /data-item="(\w+)"><td>(.*?)<\/td><td>(\d+) บาท/g, '30 วัน', p => p.name], [en, /data-item="(\w+)"><td>(.*?)<\/td><td>THB (\d+)</g, '30 days', p => T[p.name]]]) {
    const rows = [...src.matchAll(re)]; A.deepEqual(rows.map(r => r[1]).sort(), live.map(p => p.id).sort());
    for (const [, id, label, baht] of rows) { const p = live.find(p => p.id === id); A.ok(label.startsWith(name(p)), id); A.equal(+baht, p.baht); A.equal(label.includes(day), p.days === 30); if (p.need) A.match(label, new RegExp(`(ด่าน|stage) ${Core.stageName(p.need)} `)); }
  }
  if (DATA.cbt) for (const s of [h, en]) A.equal(+/data-wipe>(\d+)</.exec(s)[1], DATA.cbt.wipe);
  A.match(read('index.html'), /id="legal"><a href="terms\.html"/); A.equal(read('ui.js').split('${TERMS}').length, 3); A.match(read('privacy.html'), /href="terms\.html"/);
});
test('ฉบับอังกฤษมีหัวข้อและรายการครบเท่าฉบับไทย ลิงก์หากันได้ โหมดอังกฤษเปิดฉบับอังกฤษ', () => {
  for (const f of ['terms', 'privacy']) {
    const th = read(f + '.html'), en = read(f + '_en.html'), n = (s, re) => (s.match(re) || []).length; for (const re of [/<h2/g, /<li>/g, /<tr/g, /mailto:/g]) A.equal(n(en, re), n(th, re), f + re);
    A.match(en, /<html lang="en">/); A.match(th, new RegExp(`href="${f}_en\\.html"`)); A.match(en, new RegExp(`href="${f}\\.html"`)); A.doesNotMatch(en.replace('อ่านภาษาไทย', ''), /[\u0e01-\u0e5b]/); A.doesNotMatch(en, /stripe/i);
  }
  const M = require('../tools/make_en.js'), ui = M.run(M.load()).out.ui; A.match(ui, /terms_en\.html/); A.match(ui, /privacy_en\.html/); A.doesNotMatch(ui, /href=\\?"(terms|privacy)\.html/); A.match(read('lang.js'), /#legal a/);
});
