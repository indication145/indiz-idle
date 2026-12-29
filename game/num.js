// ตัวเลขในสนามรบ (ดาเมจ เลือดที่ฟื้น ทอง) เป็นตัวเลขพิกเซลวาดเอง คมบนจอทุกขนาด และจัดที่ว่างให้เอง ไม่ทับกัน
// Num.mode: 0 ปิด, 1 ปกติ, 2 อลังการ (ผู้ใช้กำหนด 2026-12-29) เลือกในตั้งค่า จำในเครื่องไม่อยู่ในเซฟ
(function () {
const KEY = 'indiz-idle-num', INK = '#1c0d16';
// ตัวละ 8 แถว เส้นตั้งหนา 2 จุดเสมอ จะได้ขยาย 1.5 และ 2 เท่าแล้วเส้นหนาเท่ากัน
const G = {
  0: '.####. ###### ##..## ##..## ##..## ##..## ###### .####.', 1: '..## .### #### ..## ..## ..## ..## ..##', 2: '#####. ###### ....## ..#### .####. ###... ###### ######',
  3: '#####. ###### ....## .##### .##### ....## ###### #####.', 4: '##..## ##..## ##..## ###### ###### ....## ....## ....##', 5: '###### ###### ##.... #####. ###### ....## ###### #####.',
  6: '.##### ###### ##.... #####. ###### ##..## ###### .####.', 7: '###### ###### ....## ...### ..###. ..##.. ..##.. ..##..', 8: '.####. ###### ##..## .####. ###### ##..## ###### .####.',
  9: '.####. ###### ##..## ###### .##### ....## ###### #####.', '.': '.. .. .. .. .. .. ## ##', ',': '.. .. .. .. .. ## ## #.', '+': '...... ..##.. ..##.. ###### ###### ..##.. ..##.. ......', '-': '..... ..... ..... ##### ##### ..... ..... .....',
  K: '##..## ##.### #####. ####.. ####.. #####. ##.### ##..##', M: '##....## ###..### ######## ######## ##.##.## ##....## ##....## ##....##', B: '#####. ###### ##..## #####. ###### ##..## ###### #####.', T: '###### ###### ..##.. ..##.. ..##.. ..##.. ..##.. ..##..', Q: '.####. ###### ##..## ##..## ##..## ##.### ###### .###.#',
  '▲': '...##... ...##... ..####.. ..####.. .######. .######. ######## ########', '▼': '######## ######## .######. .######. ..####.. ..####.. ...##... ...##...',
};
for (const c in G) G[c] = G[c].split(' ');
// สีไล่จากบนลงล่าง ความหมายเดิม: ขาว = ปกติ, เขียว ▲ = ธาตุชนะ, เทาม่วง ▼ = ธาตุแพ้, ส้ม = คริ มีประกายระเบิดข้างหลัง
const C = {
  hit: ['#ffffff', '#ffffff', '#c3cdf2'], up: ['#ecffd8', '#9dff8a', '#3ec45a'], down: ['#dedaea', '#b9b2cc', '#8a80a8'], crit: ['#fff0a0', '#ffa63a', '#ff5a1c'],
  hurt: ['#ffd3c4', '#ff8d7a', '#dc4536'], hurtUp: ['#ff9c80', '#ff4f3c', '#b01c22'], hurtDown: ['#fff0ea', '#ffc9bd', '#d8988c'], heal: ['#dcffe2', '#8df0a0', '#3db466'], gold: ['#fff8cc', '#ffe07a', '#e29f2c'],
};
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), mix = (l, f) => { const a = hex(l[f < .5 ? 0 : 1]), b = hex(l[f < .5 ? 1 : 2]), t = f < .5 ? f * 2 : f * 2 - 1; return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t))})`; };
// ขยายรูปตัวเลขเป็น 1.5 หรือ 2 เท่า ลบมุมหยักให้ (Scale2x)
function grow(g, s) {
  const h = g.length, w = g[0].length, at = (x, y) => y >= 0 && y < h && x >= 0 && x < w && g[y][x] === '#', H2 = Math.round(h * s), W2 = Math.round(w * s), out = [];
  for (let y = 0; y < H2; y++) { let r = ''; for (let x = 0; x < W2; x++) {
    if (s === 1) { r += at(x, y) ? '#' : '.'; continue; }
    if (s === 2) { const i = x >> 1, j = y >> 1, dx = x & 1 ? 1 : -1, dy = y & 1 ? 1 : -1, a = at(i + dx, j), b = at(i, j + dy); r += (a === b && at(i - dx, j) !== a && at(i, j - dy) !== b ? a : at(i, j)) ? '#' : '.'; continue; }
    const u = n => n % 3 === 1 ? [(n / 3 | 0) * 2, (n / 3 | 0) * 2 + 1] : [(n / 3 | 0) * 2 + (n % 3 ? 1 : 0)]; let on = false; for (const i of u(x)) for (const j of u(y)) on = on || at(i, j); r += on ? '#' : '.'; } out.push(r); }
  return out;
}
const shape = {}, glyph = (c, s) => shape[c + s] || (shape[c + s] = s === 3 ? grow(grow(G[c] || G['-'], 2), 1.5) : grow(G[c] || G['-'], s));
const made = new Map();
// ภาพตัวเลขทั้งก้อน วาดครั้งเดียวแล้วจำไว้  o = { c: สี, s: ขนาด 1 1.5 2 3, crit: ตัวเอียงขอบหนา, rich: ขอบสองชั้น }
function pic(text, o) {
  const id = [text, o.c, o.s, o.crit, o.rich].join(); let p = made.get(id); if (p) return p;
  const s = o.s, b = o.crit ? s > 2 ? 3 : 2 : o.rich ? 2 : 1, gap = s > 1 ? 2 : 1, l = [...text].map(c => [c, glyph(c, s)]), h = 8 * s, lean = y => o.crit ? (h - 1 - y) / 4 | 0 : 0; let w = b * 2 - gap + lean(0); for (const [, g] of l) w += g[0].length + gap;
  p = document.createElement('canvas'); p.width = w; p.height = h + b * 2 + 1; const k = p.getContext('2d');
  const each = f => { let x = b; for (const [c, g] of l) { g.forEach((r, y) => { for (let i = 0; i < r.length; i++) if (r[i] === '#') f(x + i + lean(y), y + b, c, y); }); x += g[0].length + gap; } };
  k.fillStyle = INK; each((x, y) => k.fillRect(x - b, y - b, b * 2 + 1, b * 2 + 2)); // ขอบดำ ล่างหนากว่า 1 จุดเป็นเงา
  if (o.rich && !o.crit) { k.fillStyle = '#4a3a78'; each((x, y) => k.fillRect(x - 1, y - 1, 3, 3)); }
  const col = { '▲': C.up, '▼': C.down }; each((x, y, c, r) => { k.fillStyle = mix(col[c] || C[o.c], r / (h - 1)); k.fillRect(x, y, 1, 1); });
  if (made.size > 240) made.delete(made.keys().next().value); made.set(id, p); return p;
}
// ประกายระเบิดสีแดงหลังเลขคริ (เข้มกว่าเลขส้ม จะได้ไม่กลืนกัน) (ผู้ใช้ส่งรูปตัวอย่าง 2026-12-29) แฉกโผล่บนล่างของตัวเลข  v = แบบที่ 0-2 จะได้ไม่เหมือนกันทุกอัน
const SPIKE = [[1, .84, .96, .76, 1, .88, .8, 1, .82, .94, .78, .98], [.86, 1, .78, .94, .82, 1, .96, .8, 1, .76, .9, .84], [.94, .78, 1, .86, .98, .76, .88, 1, .8, .96, 1, .82]];
function burst(w, h, v = 0) {
  const rx = Math.round(w * .06) * 8 + 6, ry = Math.round(h * .98), id = ['b', rx, ry, v].join(); let p = made.get(id); if (p) return p; const W = rx * 2 + 5, H = ry * 2 + 5, n = 12, pt = [];
  for (let i = 0; i < n * 2; i++) { const a = (i + v * .4) / n * Math.PI, r = i % 2 ? .56 : SPIKE[v][i / 2]; pt.push([W / 2 + Math.cos(a) * rx * r, H / 2 + Math.sin(a) * ry * r]); }
  const inn = (x, y) => { let on = false; for (let i = 0, j = pt.length - 1; i < pt.length; j = i++) { const [ax, ay] = pt[i], [bx, by] = pt[j]; if (ay > y !== by > y && x < (bx - ax) * (y - ay) / (by - ay) + ax) on = !on; } return on; }, l = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (inn(x + .5, y + .5)) l.push([x, y]);
  p = document.createElement('canvas'); p.width = W; p.height = H; const k = p.getContext('2d'); k.fillStyle = INK; for (const [x, y] of l) k.fillRect(x - 1, y - 1, 3, 3); k.fillStyle = '#d8321f'; for (const [x, y] of l) k.fillRect(x, y, 1, 1);
  if (made.size > 240) made.delete(made.keys().next().value); made.set(id, p); return p;
}
const calm = matchMedia('(prefers-reduced-motion: reduce)');
let peak = 0; // คริแรงสุดช่วงนี้ ค่อยๆ ลดลงทุกครั้งที่ติดคริ เปลี่ยนด่านแล้วเทียบกับของใหม่ได้เอง
const Num = {
  mode: 1, C, G, pic, burst,
  // ตัวเลขชนิดนี้แสดงไหม: ปิด = ซ่อนดาเมจที่ทำ ที่รับ และเลือดที่ฟื้น ทองที่ได้ยังขึ้น
  shows: c => !!Num.mode || c === 'gold',
  // อลังการ: คริที่แรงระดับสูงสุดช่วงนี้ ได้เลขยักษ์ทีละอัน อันอื่นขนาดปกติ จอจะได้ไม่รก
  big(list, v) { const on = Num.mode === 2 && v >= peak * .85 && !list.some(q => q.num && q.num.big && q.t < .5); peak = Math.max(v, peak * .95); return on; },
  look(c, big = false) { const crit = c === 'crit', rich = Num.mode === 2 && (crit || c === 'hit' || c === 'up' || c === 'down'); return { c, crit, rich, big, s: big ? 3 : crit ? 2 : /^(hit|up|down)$/.test(c) ? 1.5 : 1, life: rich ? big ? 1.3 : crit ? 1.1 : .9 : .85 }; },
  can: text => [...text].every(c => c in G), // ทองเยอะมากมีหน่วย aa ab ใช้ฟอนต์ธรรมดาแทน
  // หาที่ว่าง: ชนตัวเลขที่ยังอยู่ให้ขยับขึ้น สูงสุดราว 4 ชั้น เต็มแล้วเอาตัวเก่าสุดออก (คริอยู่ก่อนตัวธรรมดา)  คืน false = ไม่มีที่
  place(list, p, top = -1e9) {
    const hit = y => list.filter(q => q.num && q.t < q.life && Math.abs(q.x - p.x) < (q.w + p.w) / 2 && Math.abs(q.y - y) < (q.h + p.h) / 2); let y = Math.max(p.y, top);
    for (let i = 0; i < 12; i++) { const l = hit(y); if (!l.length) { p.y = y; return true; } const up = Math.min(...l.map(q => q.y - (q.h + p.h) / 2)); if (p.y - up > 70 || up < top) break; y = up; }
    y = Math.max(p.y, top); const l = hit(y); if (!p.num.crit && l.some(q => q.num.crit)) return false; for (const q of l) q.t = 9; p.y = y; return true;
  },
  // ตำแหน่ง ขนาด ความเข้มตามเวลา: ลอยขึ้นเล็กน้อย แบบอลังการเด้งเข้ามาก่อน
  pose(p) {
    const o = p.num, move = !calm.matches, t = p.t, y = p.y + (move ? (1 - Math.min(1, t * 6)) ** 2 * 9 : 0) - (move && o.rich ? Math.max(0, 1 - (p.life - t) * 4) * 7 : 0); let z = 1;
    if (move && o.rich) { const f = o.crit ? t / .16 : t / .1; z = f < 1 ? (o.crit ? 2.1 : 1.5) - (o.crit ? 1.2 : .5) * f : o.crit && t < .24 ? .9 + (t - .16) / .08 * .1 : 1; }
    return { y, z, a: Math.max(0, Math.min(1, (p.life - t) * 5)) };
  },
  put(k, i, x, y, z) { const w = i.width * z, h = i.height * z; k.drawImage(i, Math.round(x - w / 2), Math.round(y - h / 2), Math.round(w), Math.round(h)); },
  // ชั้นหลัง วาดก่อนตัวเลขทุกตัว ประกายของอันใหม่จะได้ไม่บังเลขอันเก่า
  back(k, p) {
    const o = p.num, t = p.t; if (!o.crit) return; const { y, a } = Num.pose(p), move = !calm.matches;
    if (o.rich && t > .1 && t < .5) { const f = (t - .1) / .4, N = o.big ? 20 : 12; k.save(); k.translate(p.x | 0, y | 0); k.globalAlpha = (1 - f) * .95; for (let i = 0; i < N; i++) { const r = i / N * 6.283 + p.turn, cx = Math.cos(r) * (p.w / 2 + 2), cy = Math.sin(r) * (p.h / 2 + 2), g = 2 + f * (o.big ? 26 : 16), n = (i % 2 ? 2 : 3) + (o.big ? 1 : 0); k.fillStyle = i % 3 ? '#ffd24a' : '#ff8a2a'; for (let j = 0; j < 4; j++) { const m = 1 + (g + j * 3 * (1 - f)) / 30; k.fillRect(cx * m - n / 2 | 0, cy * m - n / 2 | 0, n, n); } } k.restore(); }
    k.globalAlpha = a; Num.put(k, burst(p.w, p.h, p.turn * 6 | 0), p.x, y, !move ? 1 : t < .08 ? .4 + t * 10 : o.rich && t < .2 ? 1.2 - (t - .08) / .12 * .2 : 1);
  },
  draw(k, p) {
    const o = p.num, { y, z, a } = Num.pose(p); k.globalAlpha = a; Num.put(k, p.pic, p.x, y, z);
    if (o.crit && o.rich && !calm.matches && p.t < .1) { k.globalAlpha = .5 * (1 - p.t / .1); k.globalCompositeOperation = 'lighter'; Num.put(k, p.pic, p.x, y, z); k.globalCompositeOperation = 'source-over'; }
  },
  set(n) { Num.mode = n; try { localStorage.setItem(KEY, n); } catch (e) { /* จำได้เฉพาะรอบนี้ */ } },
};
try { const v = localStorage.getItem(KEY); if (/^[012]$/.test(v)) Num.mode = +v; } catch (e) { /* ใช้แบบปกติ */ }
window.Num = Num;
})();
