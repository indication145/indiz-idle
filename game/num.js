// ตัวเลขในสนามรบ (ดาเมจ เลือดที่ฟื้น ทอง) วาดบนผืนผ้าใบแยกที่ละเอียดเท่าจอจริง (layer) จึงคมกว่าฉากพิกเซลด้านล่าง และจัดที่ว่างให้เอง ไม่ทับกัน
// Num.mode: 0 ปิด, 1 ปกติ, 2 อลังการ (ผู้ใช้กำหนด 2026-12-29) เลือกในตั้งค่า จำในเครื่องไม่อยู่ในเซฟ
(function () {
const KEY = 'indiz-idle-num', INK = '#1c0d16', FONT = '"Chakra Petch", sans-serif';
// สีไล่จากบนลงล่าง ความหมายเดิม: ขาว = ปกติ, ชมพูม่วง ▲ = ธาตุชนะ (เดิมเขียว ผู้ใช้ให้เปลี่ยน 2027-01-02 เพราะเหมือนเลขรักษา), เทาม่วง ▼ = ธาตุแพ้, ส้ม = คริ มีประกายระเบิดข้างหลัง
const C = {
  hit: ['#ffffff', '#ffffff', '#c3cdf2'], up: ['#ffe2f8', '#ff7fd8', '#cf2fb0'], down: ['#dedaea', '#b9b2cc', '#8a80a8'], crit: ['#fff0a0', '#ffa63a', '#ff5a1c'],
  hurt: ['#ffd3c4', '#ff8d7a', '#dc4536'], hurtUp: ['#ff9c80', '#ff4f3c', '#b01c22'], hurtDown: ['#fff0ea', '#ffc9bd', '#d8988c'], heal: ['#dcffe2', '#8df0a0', '#3db466'], gold: ['#fff8cc', '#ffe07a', '#e29f2c'],
};
const grad = (k, l, y0, y1) => { const g = k.createLinearGradient(0, y0, 0, y1); l.forEach((c, i) => g.addColorStop(l.length < 2 ? 0 : i / (l.length - 1), c)); return g; };
const made = new Map(), keep = (id, p) => { if (made.size > 90) made.delete(made.keys().next().value); made.set(id, p); return p; };
if (document.fonts && document.fonts.load) document.fonts.load('700 20px "Chakra Petch"').then(() => made.clear(), () => {}); // ฟอนต์มาช้า วาดใหม่ด้วยฟอนต์จริง
// ภาพตัวเลขทั้งก้อน วาดครั้งเดียวแล้วจำไว้  o = { c: สี, s: ขนาด 1 1.5 2 3 (สูง 8 หน่วยฉากต่อ 1), crit: ตัวเอียง, rich: ขอบสองชั้น }  R = จุดจอจริงต่อ 1 หน่วยฉาก
function pic(text, o, R = 1) {
  const id = [text, o.c, o.s, o.crit, o.rich, R.toFixed(3)].join(); let p = made.get(id); if (p) return p;
  p = document.createElement('canvas'); let k = p.getContext('2d'); const h = Math.max(7, Math.round(8 * o.s * R)), font = `700 ${(h / .7).toFixed(1)}px ${FONT}`, b = Math.max(1.5, R * (o.crit ? o.s > 2 ? 2.4 : 1.9 : o.rich ? 1.7 : 1.3)), arrow = /^[▲▼]/.test(text) ? text[0] : '', t = arrow ? text.slice(1) : text;
  k.font = font; const aw = arrow ? Math.round(h * .95) : 0, lean = o.crit ? .22 : 0, pad = Math.ceil(b + 1), tw = Math.ceil(k.measureText(t).width);
  p.width = tw + aw + pad * 2 + Math.ceil(h * lean); p.height = h + pad * 2 + Math.ceil(b * .4); k = p.getContext('2d'); k.font = font; k.lineJoin = 'round'; k.textAlign = 'left';
  const y0 = pad, y1 = pad + h, tri = () => { k.beginPath(); const l = pad, r = pad + aw * .86, m = (l + r) / 2; arrow === '▲' ? (k.moveTo(m, y0), k.lineTo(r, y1), k.lineTo(l, y1)) : (k.moveTo(l, y0), k.lineTo(r, y0), k.lineTo(m, y1)); k.closePath(); }, lay = f => { k.save(); k.transform(1, 0, -lean, 1, lean * y1, 0); k.translate(pad + aw, y1); f(); k.restore(); };
  // ขอบดำ (ล่างหนากว่าเล็กน้อยเป็นเงา) > ขอบชั้นใน > เนื้อไล่สี
  k.strokeStyle = INK; k.lineWidth = b * 2; for (const d of [b * .4, 0]) { k.save(); k.translate(0, d); if (arrow) { tri(); k.stroke(); } lay(() => k.strokeText(t, 0, 0)); k.restore(); }
  if (o.rich && !o.crit) { k.strokeStyle = '#5a48a0'; k.lineWidth = b * .9; if (arrow) { tri(); k.stroke(); } lay(() => k.strokeText(t, 0, 0)); }
  if (arrow) { tri(); k.fillStyle = grad(k, arrow === '▲' ? C.up : C.down, y0, y1); k.fill(); }
  lay(() => { k.fillStyle = k.strokeStyle = grad(k, C[o.c], -h, 0); k.lineWidth = h * .045; k.strokeText(t, 0, 0); k.fillText(t, 0, 0); });
  return keep(id, p);
}
// ประกายระเบิดสีแดงหลังเลขคริ (เข้มกว่าเลขส้ม จะได้ไม่กลืนกัน ผู้ใช้ส่งรูปตัวอย่าง 2026-12-29) แฉกโผล่บนล่างของตัวเลข  w h = ขนาดตัวเลขเป็นจุดจอจริง  v = แบบที่ 0-2 จะได้ไม่เหมือนกันทุกอัน
const SPIKE = [[1, .84, .96, .76, 1, .88, .8, 1, .82, .94, .78, .98], [.86, 1, .78, .94, .82, 1, .96, .8, 1, .76, .9, .84], [.94, .78, 1, .86, .98, .76, .88, 1, .8, .96, 1, .82]];
function burst(w, h, v = 0, R = 1) {
  const rx = Math.round(w * .06) * 8 + 6 * R, ry = Math.round(h * .98), id = ['b', rx | 0, ry, v].join(); let p = made.get(id); if (p) return p; const b = Math.max(1, R * 1.2), n = 12; p = document.createElement('canvas'); const W = p.width = Math.ceil(rx * 2 + b * 4), H = p.height = Math.ceil(ry * 2 + b * 4), k = p.getContext('2d');
  k.beginPath(); for (let i = 0; i < n * 2; i++) { const a = (i + v * .4) / n * Math.PI, r = i % 2 ? .56 : SPIKE[v][i / 2]; k[i ? 'lineTo' : 'moveTo'](W / 2 + Math.cos(a) * rx * r, H / 2 + Math.sin(a) * ry * r); } k.closePath();
  k.lineJoin = 'miter'; k.miterLimit = 3; k.strokeStyle = INK; k.lineWidth = b * 2; k.stroke(); k.fillStyle = grad(k, ['#ff5a2c', '#d8321f', '#b01c1c'], H * .1, H * .9); k.fill(); return keep(id, p);
}
const calm = matchMedia('(prefers-reduced-motion: reduce)');
let peak = 0; // คริแรงสุดช่วงนี้ ค่อยๆ ลดลงทุกครั้งที่ติดคริ เปลี่ยนด่านแล้วเทียบกับของใหม่ได้เอง
const Num = {
  mode: 1, C, pic, burst,
  // ตัวเลขชนิดนี้แสดงไหม: ปิด = ซ่อนดาเมจที่ทำ ที่รับ และเลือดที่ฟื้น ทองที่ได้ยังขึ้น
  shows: c => !!Num.mode || c === 'gold',
  // อลังการ: คริที่แรงระดับสูงสุดช่วงนี้ ได้เลขยักษ์ทีละอัน อันอื่นขนาดปกติ จอจะได้ไม่รก
  big(list, v) { const on = Num.mode === 2 && v >= peak * .85 && !list.some(q => q.num && q.num.big && q.t < .5); peak = Math.max(v, peak * .95); return on; },
  look(c, big = false) { const crit = c === 'crit', rich = Num.mode === 2 && (crit || c === 'hit' || c === 'up' || c === 'down'); return { c, crit, rich, big, s: big ? 3 : crit ? 2 : /^(hit|up|down)$/.test(c) ? 1.5 : 1, life: rich ? big ? 1.3 : crit ? 1.1 : .9 : .85 }; },
  // หาที่ว่าง: ชนตัวเลขที่ยังอยู่ให้ขยับขึ้น สูงสุดราว 4 ชั้น เต็มแล้วเอาตัวเก่าสุดออก (คริอยู่ก่อนตัวธรรมดา)  คืน false = ไม่มีที่
  place(list, p, top = -1e9) {
    const hit = y => list.filter(q => q.num && q.t < q.life && Math.abs(q.x - p.x) < (q.w + p.w) / 2 && Math.abs(q.y - y) < (q.h + p.h) / 2 - .01); let y = Math.max(p.y, top);
    for (let i = 0; i < 12; i++) { const l = hit(y); if (!l.length) { p.y = y; return true; } const up = Math.min(...l.map(q => q.y - (q.h + p.h) / 2)); if (p.y - up > 70 || up < top) break; y = up; }
    y = Math.max(p.y, top); const l = hit(y); if (!p.num.crit && l.some(q => q.num.crit)) return false; for (const q of l) q.t = 9; p.y = y; return true;
  },
  // ตำแหน่ง ขนาด ความเข้มตามเวลา: ลอยขึ้นเล็กน้อย แบบอลังการเด้งเข้ามาก่อน
  pose(p) {
    const o = p.num, move = !calm.matches, t = p.t, y = p.y + (move ? (1 - Math.min(1, t * 6)) ** 2 * 9 : 0) - (move && o.rich ? Math.max(0, 1 - (p.life - t) * 4) * 7 : 0); let z = 1;
    if (move && o.rich) { const f = o.crit ? t / .16 : t / .1; z = f < 1 ? (o.crit ? 2.1 : 1.5) - (o.crit ? 1.2 : .5) * f : o.crit && t < .24 ? .9 + (t - .16) / .08 * .1 : 1; }
    return { y, z, a: Math.max(0, Math.min(1, (p.life - t) * 5)) };
  },
  // ผืนผ้าใบคมชัดทับฉากพอดี  v = View  คืน { k, R }  ไม่มีอะไรต้องวาด = ซ่อนไว้ มือถือจะได้ไม่เปลืองแรง
  layer(v) {
    const cv = v.cv; let L = v.sharp; if (!L) { L = v.sharp = { cv: document.createElement('canvas'), n: 0 }; L.cv.className = 'numcv'; L.cv.setAttribute('aria-hidden', 'true'); L.k = L.cv.getContext('2d'); } if (L.cv.previousSibling !== cv) cv.after(L.cv);
    if (!v.pop.length) { if (L.on) { L.on = false; L.cv.style.visibility = 'hidden'; } return null; }
    const d = Math.min(3, window.devicePixelRatio || 1), css = parseFloat(cv.style.width) || cv.clientWidth, id = [d, css, cv.width, cv.height].join();
    if (L.id !== id) { L.id = id; L.n = 0; L.cv.width = Math.round(css * d); L.R = L.cv.width / cv.width; L.cv.height = Math.round(cv.height * L.R); L.cv.style.width = L.cv.width / d + 'px'; L.cv.style.height = L.cv.height / d + 'px'; }
    if (L.n++ % 60 === 0) { L.cv.style.margin = 0; const r = L.cv.getBoundingClientRect(), dx = Math.round(r.left * d) / d - r.left, dy = r.bottom - Math.round(r.bottom * d) / d; L.cv.style.margin = `0 0 ${dy.toFixed(3)}px ${dx.toFixed(3)}px`; } // ให้ตรงจุดจอพอดี ไม่งั้นเบลอครึ่งจุด
    if (!L.on) { L.on = true; L.cv.style.visibility = 'visible'; } L.k.setTransform(1, 0, 0, 1, 0, 0); L.k.clearRect(0, 0, L.cv.width, L.cv.height); return L;
  },
  // วาดภาพ i ให้กลางอยู่ที่จุด x y ของฉาก  m = [เลื่อน x, เลื่อน y] ของฉากตอนนี้ ลงจุดเต็มเสมอเมื่อไม่ได้ขยาย
  put(L, m, i, x, y, z = 1) { const w = i.width * z, h = i.height * z; L.k.setTransform(1, 0, 0, 1, 0, 0); L.k.drawImage(i, Math.round((x + m[0]) * L.R - w / 2), Math.round((y + m[1]) * L.R - h / 2), Math.round(w), Math.round(h)); },
  // ชั้นหลัง วาดก่อนตัวเลขทุกตัว ประกายของอันใหม่จะได้ไม่บังเลขอันเก่า
  back(L, m, p) {
    const o = p.num, t = p.t, k = L.k, R = L.R; if (!o.crit) return; const { y, a } = Num.pose(p), move = !calm.matches;
    if (o.rich && t > .1 && t < .5) { const f = (t - .1) / .4, N = o.big ? 20 : 12; k.setTransform(R, 0, 0, R, (p.x + m[0]) * R, (y + m[1]) * R); k.globalAlpha = (1 - f) * .95; for (let i = 0; i < N; i++) { const r = i / N * 6.283 + p.turn, cx = Math.cos(r) * (p.w / 2 + 2), cy = Math.sin(r) * (p.h / 2 + 2), g = 2 + f * (o.big ? 26 : 16), n = (i % 2 ? 1.2 : 1.8) + (o.big ? .7 : 0), e = 1 + (g + 9 * (1 - f)) / 30, s = 1 + g / 30; k.strokeStyle = i % 3 ? '#ffd24a' : '#ff8a2a'; k.lineWidth = n; k.lineCap = 'round'; k.beginPath(); k.moveTo(cx * s, cy * s); k.lineTo(cx * e, cy * e); k.stroke(); } }
    k.globalAlpha = a; Num.put(L, m, burst(p.pic.width, p.pic.height, p.turn * 6 | 0, R), p.x, y, !move ? 1 : t < .08 ? .4 + t * 10 : o.rich && t < .2 ? 1.2 - (t - .08) / .12 * .2 : 1);
  },
  draw(L, m, p) {
    const o = p.num, k = L.k, { y, z, a } = Num.pose(p); k.globalAlpha = a; Num.put(L, m, p.pic, p.x, y, z);
    if (o.crit && o.rich && !calm.matches && p.t < .1) { k.globalAlpha = .5 * (1 - p.t / .1); k.globalCompositeOperation = 'lighter'; Num.put(L, m, p.pic, p.x, y, z); k.globalCompositeOperation = 'source-over'; }
  },
  set(n) { Num.mode = n; try { localStorage.setItem(KEY, n); } catch (e) { /* จำได้เฉพาะรอบนี้ */ } },
};
try { const v = localStorage.getItem(KEY); if (/^[012]$/.test(v)) Num.mode = +v; } catch (e) { /* ใช้แบบปกติ */ }
window.Num = Num;
})();
