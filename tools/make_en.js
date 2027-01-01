// สร้างเกมภาษาอังกฤษจากไฟล์ไทยของจริง: node tools/make_en.js  (deploy รันให้เอง)
// อ่านข้อความไทยใน game/*.js และ index.html แล้วแทนด้วยคำแปลใน tools/en.json > ได้ game/en/*.js กับ game/en/page.js
// ข้อความที่ยังไม่มีคำแปลคงเป็นไทย เกมไม่พัง  ดูว่าขาดอะไร: node tools/make_en.js --todo
// คำเดียวกันแต่ละที่แปลต่างกัน: ใช้คีย์ "คำไทย@@โค้ดในบรรทัดนั้น"
// คีย์: ข้อความไทยหนึ่งช่วง (แบ่งที่แท็ก HTML ที่ไม่ใช่ตัวหนาหรือไอคอน) {0} {1} = ค่าที่เกมเติมให้ ในคำแปลสลับที่ได้แต่ต้องครบ
const fs = require('fs'), path = require('path'), acorn = require('./acorn.js');
const G = path.join(__dirname, '../game'), OUT = path.join(G, 'en'), DICT = path.join(__dirname, 'en.json');
const FILES = ['core', 'scene', 'view', 'summon', 'qr', 'pay', 'member', 'arena', 'arena_ui', 'raid', 'raid_ui', 'maze_ui', 'ui']; // ไฟล์ที่มีข้อความให้ผู้เล่นเห็น
const TH = /[\u0e01-\u0e5b]/, INLINE = /^<\/?(b|i|em|u|s|strong|a)(?=[\s>])/i;
const OLD = 41; // ประกาศเก่าก่อนเลขนี้ไม่ใส่ในชุดอังกฤษ (ยกเว้นเรื่องล้างเซฟ ซึ่งผู้เล่นทุกคนต้องเห็น)
const has = s => TH.test(s.replace(/฿/g, ''));

// แบ่งข้อความ (ค่าที่เติม = \u0001เลข\u0002) เป็นช่วง แล้วส่งช่วงที่มีไทยให้ f แปล
function parts(s, f) {
  const unit = t => { if (!has(t)) return t; const m = t.match(/^(\s*)([\s\S]*?)(\s*)$/), map = [];
    const key = m[2].replace(/\s+/g, ' ').replace(/\u0001(\d+)\u0002/g, (_, n) => { map.push(n); return `{${map.length - 1}}`; }), v = f(key, map);
    return v == null ? t : m[1] + v.replace(/\{(\d+)\}/g, (_, n) => `\u0001${map[n]}\u0002`) + m[3]; };
  const attr = t => t.replace(/="([^"]*)"/g, (a, v) => has(v) ? `="${unit(v)}"` : a);
  let out = '', buf = '';
  for (const t of s.split(/(<\/?[a-zA-Z][^>]*>)/)) {
    if (!/^<\/?[a-zA-Z]/.test(t) || !t.endsWith('>')) buf += t;
    else if (INLINE.test(t) && !has(t)) buf += t;
    else { out += unit(buf) + attr(t); buf = ''; }
  }
  return out + unit(buf);
}
const trim = src => src.replace(/<details \$\{game\.s\.news < (\d+)[\s\S]*?<\/details>/g, (t, n) => +n <= OLD && !t.includes('ล้างเซฟ') ? '' : t);
// ข้อความทั้งหมดในไฟล์ js: คืนรายการแก้ [เริ่ม, จบ, ข้อความใหม่]
function script(src, f) {
  const ed = [], tree = acorn.parse(src, { ecmaVersion: 'latest' }), at = [];
  const walk = n => {
    if (!n || typeof n !== 'object') return; if (Array.isArray(n)) return n.forEach(walk);
    if (n.type === 'Literal' && typeof n.value === 'string' && has(n.value)) { const v = parts(n.value, (k, m) => f(k, [], n.start)); if (v !== n.value) at.push([n.start, n.end, () => JSON.stringify(v)]); }
    if (n.type === 'Literal' && n.value === 'th-TH') at.push([n.start, n.end, () => "'en-GB'"]); // วันที่และเวลา
    if (n.type === 'TemplateLiteral') {
      const s = n.quasis.map((q, i) => q.value.raw + (i < n.expressions.length ? `\u0001${i}\u0002` : '')).join('');
      n.expressions.forEach(walk);
      if (has(s)) { const v = parts(s, (k, m) => { const r = f(k, m.map(i => src.slice(n.expressions[i].start, n.expressions[i].end)), n.start); return r == null ? r : r.replace(/`/g, '\\`'); });
        if (v !== s) at.push([n.start, n.end, sub => '`' + v.replace(/\u0001(\d+)\u0002/g, (_, i) => '${' + sub(n.expressions[i].start, n.expressions[i].end) + '}') + '`']); }
      return;
    }
    for (const k in n) if (k !== 'type' && k !== 'start' && k !== 'end') walk(n[k]);
  };
  walk(tree); at.sort((a, b) => a[0] - b[0] || b[1] - a[1]);
  const sub = (a, b) => { let o = '', p = a; for (const [s, e, v] of at) { if (s < p || e > b) continue; if (s === a && e === b && sub.skip === s) continue; o += src.slice(p, s) + v(sub); p = e; } return o + src.slice(p, b); };
  return sub(0, src.length);
}
// หน้า index.html: เก็บเป็นตาราง ไทย > อังกฤษ ให้ lang.js แทนตอนเปิดหน้า
function page(f) {
  const h = fs.readFileSync(path.join(G, 'index.html'), 'utf8').split('<body>')[1].replace(/<!--[\s\S]*?-->/g, ''), o = {}, add = t => { t = t.trim(); if (has(t)) { const v = f(t, [], 0); if (v != null) o[t] = v; } };
  for (const t of h.split(/(<[^>]*>)/)) if (t.startsWith('<')) for (const m of t.matchAll(/="([^"]*)"/g)) add(m[1]); else add(t);
  return o;
}
// รายการสคริปต์ชุดอังกฤษ ลำดับเดียวกับ index.html: [ไฟล์, async]
function scripts() {
  const h = fs.readFileSync(path.join(G, 'index.html'), 'utf8').split('Lang.load();</script>')[1].split('<!-- จบรายการ -->')[0]; if (h.includes('<!--')) throw new Error('ห้ามมีคอมเมนต์ในรายการสคริปต์ของ index.html');
  return [...h.matchAll(/<script src="([a-z_]+)\.js[^"]*"( async)?>/g)].map(m => [(FILES.includes(m[1]) ? 'en/' : '') + m[1] + '.js', m[2] ? 1 : 0]);
}
function run(dict) {
  const miss = new Map(), used = new Set(), bad = [], out = {}; let file = '', src = '';
  const ctx = {}; for (const k in dict) { const [a, b] = k.split('@@'); if (b) (ctx[a] = ctx[a] || []).push([b, k]); }
  const f = (k, ex, at) => { let v = dict[k]; const o = ctx[k]; used.add(k);
    if (o && at) { const line = src.slice(src.lastIndexOf('\n', at) + 1, (src.indexOf('\n', at) + 1 || src.length + 1) - 1), c = o.find(x => line.includes(x[0])); if (c) { v = dict[c[1]]; used.add(c[1]); } }
    if (v == null) { if (!miss.has(k)) miss.set(k, { file, line: at ? src.slice(0, at).split('\n').length : 0, ex }); return null; }
    const want = (k.match(/\{\d+\}/g) || []).sort().join(), got = [...new Set(v.match(/\{\d+\}/g) || [])].sort().join(); if (want !== got) { bad.push(k); return null; } return v; };
  for (const n of FILES) { file = n; src = fs.readFileSync(path.join(G, n + '.js'), 'utf8'); if (n === 'ui') src = trim(src); out[n] = script(src, f); acorn.parse(out[n], { ecmaVersion: 'latest' }); }
  file = 'index'; src = ''; out.page = { text: page(f), js: scripts() };
  return { out, miss, bad, used, extra: Object.keys(dict).filter(k => !used.has(k)) };
}
const load = () => fs.existsSync(DICT) ? JSON.parse(fs.readFileSync(DICT, 'utf8')) : {};
module.exports = { run, scripts, load, parts, script, has, FILES, G, DICT };
if (require.main === module) {
  const r = run(load());
  if (process.argv[2] === '--todo') { for (const [k, m] of r.miss) console.log(JSON.stringify(k) + (m.ex.length ? '  // ' + m.ex.map(e => e.slice(0, 70)).join(' | ') : '') + `  @${m.file}:${m.line}`); }
  else {
    fs.mkdirSync(OUT, { recursive: true });
    for (const n of FILES) fs.writeFileSync(path.join(OUT, n + '.js'), '// สร้างจาก tools/make_en.js ห้ามแก้เอง\n' + r.out[n]);
    fs.writeFileSync(path.join(OUT, 'page.js'), 'window.PAGE_EN = ' + JSON.stringify(r.out.page) + ';\n');
  }
  console.error(`แปลแล้ว ${r.used.size - r.miss.size}/${r.used.size}  ค่า {0} ไม่ครบ ${r.bad.length}  คำแปลที่ไม่ใช้แล้ว ${r.extra.length}`); r.bad.forEach(k => console.error('ไม่ครบ:', k));
}
