// เอฟเฟกต์เฉพาะร่างอเวค (ดาวแดง) ต่อจาก ult.js: ฟ้าเปลี่ยนเป็นแดนของธาตุ ร่างเงายักษ์ ท่าปิดฉากของแต่ละ look และโจมตีปกติแบบอเวค
// เป็นภาพล้วน ไม่ยุ่งกับดาเมจ  FINISH = ท่าปิดฉากหน้าตัวละคร, SPIRIT = ภาพคู่กายหลังตัวละคร, REALM = สีฟ้าของแต่ละธาตุ
(function () {
'use strict';
const { KIND } = View, { DRAW, olives, hands, chains, potion, cheer, tipsy, WINE, span, GY, glow, crescent, env, rnd, team, hitX, first, boomAt } = View.fx, P = View.prototype, PI = Math.PI, sin = Math.sin, cos = Math.cos, INK = '#1c0d16';
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const REALM = { fire: ['#2a0710', '#8f1f12', '#ff9a3a'], water: ['#04123a', '#0d4a8f', '#5fd0ff'], moon: ['#0d0530', '#4a1f96', '#c08cff'], leaf: ['#04261f', '#1b6b3c', '#c8f07a'] };
const SIDES = { fire: 5, water: 6, moon: 8, leaf: 4 };
const CARE = ['bloom', 'song', 'moonbeam', 'vines', 'dawn', 'revel', 'firmament', 'prism']; // ท่าช่วยทีม: แสงนุ่ม ไม่มีแรงระเบิด
const poly = (k, l) => { k.beginPath(); l.forEach(([x, y], i) => k[i ? 'lineTo' : 'moveTo'](x, y)); k.closePath(); };

// ---------- อาวุธยักษ์เป็นภาพ effects/<ชื่อ>.webp (ปลายอยู่ล่างสุดของภาพ ปักที่ p.x, p.y)
Object.assign(DRAW, {
  // ร่วงจากฟ้าใน .3 วินาทีแรก ปักพื้น แล้วสลายเป็นแสง
  weapon(v, p, f, k, c) {
    const t = p.t, fall = Math.max(0, 1 - t / .3), y = p.y - fall * 270, a = Math.min(1, t * 10, (p.life - t) * 3.2), s = p.s || 1;
    k.save(); k.globalCompositeOperation = 'lighter'; for (const [w, q, o] of p.thin ? [[13, c[1], .25], [6, c[0], .35], [2, c[2], .6]] : [[30, c[1], .3], [15, c[0], .4], [5, c[2], .7]]) { k.globalAlpha = o * (t < .3 ? 1 : Math.max(0, 1 - (t - .3) * 3)); k.fillStyle = q; k.fillRect((p.x - w) | 0, -v.top, w * 2, Math.max(0, y - 60 + v.top)); } k.restore();
    glow(k, c[1], p.x, y - 70 * s, 70 * s, a * .8, 130 * s); glow(k, c[0], p.x, y - 10, 60, a);
    View.pic(k, p.w, p.x, y + 12, 0, a, p.a || 0, .5, 1, s);
    if (t > .3 && t < .42) for (let i = 0; i < 4; i++) v.add({ k: 'dot', x: p.x, y: p.y, vx: rnd(-190, 190), vy: rnd(-230, -60), g: 420, life: .6, c: c[i % 3], r: 2 + i % 3 });
  },
  // ดาบเพลิงยักษ์กวาดแนวนอน: ชี้ไปข้างหลัง ยืดยาวขึ้น แล้วเหวี่ยงผ่านหน้าจอไปหาศัตรู (ถึงศัตรูที่ p.hit)  p.go = ระยะถึงปลายดาบ
  sweep(v, p, f, k, c) {
    const t = p.t, h = p.hit, w0 = h - .22, e = t < w0 ? 0 : Math.min(1.12, (t - w0) / .22), q = PI * (1 - (e < 1 ? e * e * (3 - 2 * e) : e)), g = Math.min(1, t / w0) ** .6, a = Math.min(1, t * 9, (p.life - t) * 4), L = p.go * (.35 + .65 * g);
    const at = o => [cos(o) * L, sin(o) * L * .26]; // ปลายดาบวิ่งบนวงรีแนวราบ
    if (e > 0) { const z = Math.max(0, 1 - Math.max(0, t - h) * 3.4), from = Math.min(PI, q + 2.3 * z); k.save(); k.translate(p.x, p.y); for (const [col, m, o] of [[c[1], .5, .55], [c[0], .72, .6], [c[2], .9, .8]]) { k.globalAlpha = a * z * o; k.fillStyle = col; k.beginPath(); for (let i = 0; i <= 18; i++) { const [x, y] = at(q + (from - q) * i / 18); k.lineTo(x, y); } for (let i = 18; i >= 0; i--) { const u = i / 18, [x, y] = at(q + (from - q) * u), r = 1 - (1 - m) * (1 - u); k.lineTo(x * r, y * r - 5 * (1 - u)); } k.fill(); } k.restore(); }
    const [x, y] = at(q), d = Math.hypot(x, y); k.save(); k.translate(p.x, p.y); k.rotate(Math.atan2(y, x) - PI / 2); k.scale(1.05 + .35 * sin(q), Math.max(.3, d / 240)); View.pic(k, 'sunblade', 0, 0, 0, a, 0, .5, .13); k.restore();
    if (t < h + .1) for (let i = 0; i < 2; i++) { const u = rnd(.4, 1); v.add({ k: 'dot', x: p.x + x * u, y: p.y + y * u, vx: rnd(-20, 20), vy: rnd(-70, -20), life: .4, c: c[i], r: 2 + i }); }
  },
  // แทงขึ้นจากพื้นแล้วจมกลับ: แท่งหินลาวา (ค่าเริ่มต้น) หรือภาพ p.n ที่สูงเป็น p.h เท่าของความกว้าง
  spike(v, p, f, k, c) {
    const u = Math.min(1, p.t / .11), g = (1 - (1 - u) ** 3) * Math.min(1, (p.life - p.t) * 5), W = p.w, H = W * (p.h || 1.6); glow(k, c[1], p.x, p.y, W * .7, g * .45, W * .22);
    k.save(); k.beginPath(); k.rect(p.x - W, p.y - H * 1.6, W * 2, H * 1.6 + 5); k.clip(); k.translate(p.x, 0); k.scale(p.m || 1, 1); View.pic(k, p.n || 'lavaspike', 0, p.y + 6 + (1 - g) * H, W, 1, 0, .5, 1); k.restore();
    if (p.t < .12) for (let i = 0; i < 3; i++) v.add({ k: 'dot', x: p.x + rnd(-W * .25, W * .25), y: p.y - 4, vx: rnd(-90, 90), vy: rnd(-260, -120), g: 520, life: .6, c: i || p.n ? c[i] : '#2a1a20', r: 2 + i });
  },
  // ตรีศูลยักษ์แทงทะลุแนวนอน: เงื้อหลังตัว น้ำหมุนรอบด้าม แล้วพุ่งผ่านศัตรูทั้งแถว (ถึงศัตรูที่ p.hit)  p.go = ระยะที่ปลายไปถึงตอน p.hit
  thrust(v, p, f, k, c) {
    const t = p.t, w0 = p.hit - .13, e = t < w0 ? 0 : (t - w0) / .13, back = Math.min(1, t / w0), x = p.x - 26 * back + (e ? (p.go + 26) * Math.min(1, e * e) + Math.max(0, e - 1) * 90 : 0), y = p.y, a = Math.min(1, t * 9, (p.life - t) * 4.5), m = .58 + .42 * Math.min(1, e); // เงื้อเล็ก พุ่งแล้วเต็มขนาด
    if (e > 0) { const l = Math.min(330, x - p.x + 150), z = a * Math.min(1, e); k.save(); for (const [q, w, o] of [[c[1], 30, .5], [c[0], 19, .65], [c[2], 8, .9]]) { k.globalAlpha = z * o; k.fillStyle = q; poly(k, [[x - l, y], [x - 60, y - w], [x + 8, y], [x - 60, y + w]]); k.fill(); } k.restore(); }
    View.pic(k, 'tidelance', x, y + (e ? 0 : sin(t * 60) * back * 1.5), 0, a, -PI / 2, .5, 1, m);
    k.save(); k.lineWidth = 3; for (let i = 0; i < 4; i++) { const X = x - (215 - i * 42) * m, u = t * 16 + i * 1.3; k.globalAlpha = a * .8; k.strokeStyle = c[i % 2 ? 2 : 0]; k.beginPath(); k.ellipse(X, y, 7 * m, 20 * m * back, 0, u, u + 3.4); k.stroke(); } k.restore();
    if (e > 0 && t < p.hit + .12) for (let i = 0; i < 3; i++) v.add({ k: 'dot', x: x - rnd(0, 90), y: y + rnd(-14, 14), vx: rnd(-40, 90), vy: rnd(-130, 10), g: 320, life: .5, c: c[i], r: 2 + i % 2 });
  },
  // ค้อนยักษ์ในมือ เหวี่ยงจากหลังข้ามหัวลงทุบพื้นข้างหน้า (ถึงพื้นที่ p.hit) แล้วค้างไว้ครู่หนึ่ง
  smash(v, p, f, k, c) {
    const t = p.t, w0 = p.hit - .16, e = t < w0 ? 0 : Math.min(1, (t - w0) / .16), A = -3.5 - .25 * Math.min(1, t / w0), q = A + (.42 - A) * e * e, a = Math.min(1, t * 9, (p.life - t) * 4.5), L = 118;
    const z = e ? Math.max(0, 1 - Math.max(0, t - p.hit) * 5) : 0; if (z) { const from = q - Math.min(q - A, 1.9 * z); k.save(); for (const [col, m, o] of [[c[1], .55, .45], [c[0], .74, .5], [c[2], .92, .7]]) { k.globalAlpha = a * z * o; k.fillStyle = col; k.beginPath(); for (let i = 0; i <= 16; i++) { const u = from + (q - from) * i / 16; k.lineTo(p.x + cos(u) * L, p.y + sin(u) * L); } for (let i = 16; i >= 0; i--) { const u = from + (q - from) * i / 16, R = L * (1 - (1 - m) * i / 16); k.lineTo(p.x + cos(u) * R, p.y + sin(u) * R); } k.fill(); } k.restore(); }
    View.pic(k, 'forgehammer', p.x, p.y, 0, a, q - PI / 2, .5, 0, .78);
  },
  // สมอติดโซ่ในมือ: ควงเหนือหัว เหวี่ยงออกไปเกี่ยวท้ายแถว (ถึงที่ p.hit) แล้วกระชากลากพื้นกลับมา  p.go = จุดที่สมอไปตก
  hook(v, p, f, k, c) {
    const t = p.t, w0 = p.hit - .17, w1 = p.hit + .1, back = .34, a = Math.min(1, t * 9, (p.life - t) * 5), sp = o => [p.x + cos(o) * 88, p.y - 60 + sin(o) * 20], end = -.5; let x, y, m = .62, sag = 6;
    if (t < w0) [x, y] = sp(end - (1 - t / w0) * 9); // ควง
    else if (t < p.hit) { const u = (t - w0) / .17, [X, Y] = sp(end); x = X + (p.go - X) * u; y = Y + (GY - 14 - Y) * u * u - sin(u * PI) * 26; m = .62 + .3 * u; sag = 4; }
    else { const u = Math.max(0, Math.min(1, (t - w1) / back)), q = u * u * (3 - 2 * u); x = p.go + (p.x + 74 - p.go) * q; y = GY - 14; m = .92; sag = t < w1 ? 20 : 2;
      if (u > 0 && u < 1) { for (let i = 0; i < 4; i++) v.add({ k: 'dot', x: x + rnd(-10, 46), y: GY + rnd(-4, 10), vx: rnd(-120, 60), vy: rnd(-230, -70), g: 480, life: rnd(.35, .65), c: c[i % 3], r: rnd(2, 5) | 0 }); }
      if (u > 0) { k.save(); for (const [q, h, o] of [[c[1], 26, .45], [c[0], 17, .6], [c[2], 8, .85]]) { k.globalAlpha = a * o * (1 - u * .5); k.fillStyle = q; poly(k, [[x - 10, GY + 12], [x + 14, GY + 4 - h], [Math.min(p.go + 20, x + 150), GY + 12]]); k.fill(); } k.restore(); } }
    const dx = p.x - x, dy = p.y - (t < w0 ? 40 : 0) - y, d = Math.hypot(dx, dy) || 1, R = 66 * m, hx = p.x, hy = y + dy, ex = x + dx / d * R, ey = y + dy / d * R, L = Math.hypot(ex - hx, ey - hy), n = Math.max(2, L / 9 | 0), mx = (hx + ex) / 2, my = (hy + ey) / 2 + sag * 2;
    // โซ่ทอง: ข้อหน้าตรงสลับข้อหันข้าง
    k.save(); k.globalAlpha = a; let px = hx, py = hy; for (let i = 1; i <= n; i++) { const u = i / n, X = (1 - u) ** 2 * hx + 2 * u * (1 - u) * mx + u * u * ex, Y = (1 - u) ** 2 * hy + 2 * u * (1 - u) * my + u * u * ey, r = Math.atan2(Y - py, X - px); for (const [w, q] of [[5, '#2a1608'], [2.4, i % 2 ? '#ffcf5a' : '#c98a2a']]) { k.strokeStyle = q; k.lineWidth = w; k.beginPath(); if (i % 2) k.ellipse((X + px) / 2, (Y + py) / 2, 6, 3.4, r, 0, 7); else { k.moveTo(px, py); k.lineTo(X, Y); } k.stroke(); } px = X; py = Y; } k.restore();
    View.pic(k, 'anchor', x, y, 0, a, Math.atan2(dy, dx) + PI / 2, .5, .5, m);
  },
  // ศรดาวพุ่งเฉียงลงจากฟ้ามาปักพื้นที่ x, y (ถึงตอน p.hit) แล้วปักค้างไว้ก่อนจาง s = ขนาด
  drop(v, p, f, k, c) {
    const u = Math.min(1, p.t / p.hit), e = u * u * .4 + u * .6, L = p.y + v.top + 60, x = p.x - (1 - e) * L * .42, y = p.y - (1 - e) * L, a = Math.min(1, (p.life - p.t) * 4), s = p.s || 1;
    if (u < 1 || p.t < p.hit + .1) { const o = u < 1 ? 1 : 1 - (p.t - p.hit) / .1; k.save(); k.globalCompositeOperation = 'lighter'; for (const [q, w, m] of [[c[1], 6, .35], ['#ffd24a', 3, .6], ['#fffbe0', 1, .9]]) { k.globalAlpha = m * o; k.fillStyle = q; poly(k, [[x - (17 + w) * s, y - 40 * s], [x - (17 - w) * s, y - 40 * s], [x - 88 * s, y - 208 * s]]); k.fill(); } k.restore(); }
    View.pic(k, 'stararrow', x, y + 5, 0, a, -.4, .5, 1, s);
  },
  // ฟีนิกซ์พุ่งเฉียงลงมาชนเป้าที่ x, y (ชนตอน p.hit) แล้วแตกเป็นไฟ
  dive(v, p, f, k, c) {
    const at = u => { const e = u * u * .6 + u * .4; return [p.x - (1 - e) * 330, p.y - 30 - (1 - e) * 250]; }, u = Math.min(1, p.t / p.hit), late = Math.max(0, (p.t - p.hit) / (p.life - p.hit)), flap = sin(p.t * 26) * .07;
    for (let i = 3; i >= 0; i--) { const q = u - i * .07; if (q < 0) continue; const [x, y] = at(q); if (!i) glow(k, c[1], x, y, 110, .6 * (1 - late)); View.pic(k, 'phoenix', x, y, 300 * (1 + late * .3), Math.min(1, p.t * 9) * (1 - late) * (i ? .26 - i * .06 : 1), .3 + flap, .84, .72); }
    if (u < 1) { const [x, y] = at(u); for (let i = 0; i < 3; i++) v.add({ k: 'dot', x: x - rnd(20, 130), y: y - rnd(10, 90), vx: rnd(-50, 10), vy: rnd(-20, 40), g: 60, life: .5, c: c[i], r: 2 + i }); }
  },
  // กวางวิญญาณควบผ่านทั้งแถวจากซ้ายไปขวา (go = ระยะ) ตัวโยกตามจังหวะก้าว มีเงาตามหลัง
  charge(v, p, f, k, c) {
    const at = u => p.x + p.go * u, a = env(f, .12, .22), hop = u => -Math.abs(sin(u * PI * 3)) * 13, tilt = u => sin(u * PI * 6) * .05;
    for (let i = 3; i >= 0; i--) { const u = f - i * .05; if (u < 0) continue; const x = at(u), y = p.y + hop(u); if (!i) glow(k, c[1], x, y - p.w * .3, p.w * .62, a * .5); View.pic(k, 'spiritstag', x, y, p.w, a * (i ? .26 - i * .06 : .96), tilt(u), .6, 1); }
    for (let i = 0; i < 2; i++) v.add({ k: 'dot', x: at(f) - rnd(0, p.w * .5), y: p.y - rnd(0, 26), vx: rnd(-110, -20), vy: rnd(-90, -10), g: 120, life: .5, c: c[i * 2], r: 2 + i });
  },
  prowl(v, p, f, k) { prowl(k, p, p.t, 0); const [x, y] = prowlAt(p, p.t); if (p.t < p.hit) for (let i = 0; i < 2; i++) v.add({ k: 'dot', x: x + rnd(-40, 20), y: y - rnd(4, 40), vx: rnd(-20, 20), vy: rnd(-50, -10), life: .4, c: WINE[i * 2], r: 2 + i }); },
  // มังกรเพลิงลำตัวยาว: ออกจากคัมภีร์ (x, y) แล้วขดรอบ cx ไต่ขึ้น รัดแน่นก่อน p.hit แล้วสลายเป็นไฟ (ลำตัววาดด้วยโค้ด หัวเป็นภาพ drakehead)
  coil(v, p, f, k, c) {
    const t = p.t, N = 78, go = Math.min(1, t / (p.hit * .82)), s = go * (2 - go), hug = Math.max(0, Math.min(1, (t - p.hit + .13) / .13)), a = Math.min(1, t * 12) * (t < p.hit ? 1 : Math.max(0, 1 - (t - p.hit) / .3)), R = p.r * (1 - .3 * hug), out = t > p.hit ? (t - p.hit) * 60 : 0;
    const at = u => { if (u < .2) { const q = u / .2, X = p.cx - R, Y = GY + 2; return [p.x + (X - p.x) * q, p.y + (Y - p.y) * q * q - sin(q * PI) * 26, 1]; } const q = (u - .2) / .8, o = PI - q * PI * 4.5, r = R * (1 - q * .28) + out; return [p.cx + cos(o) * r, GY + 2 - q * 104 + sin(o) * r * .26, sin(o)]; };
    const L = []; for (let i = 0; i <= N; i++) { const u = s - (N - i) / N * .86; if (u >= 0) L.push([...at(u), i / N]); } if (L.length < 2) return;
    glow(k, c[1], p.cx, GY - 50, 120 * s, a * .45); k.save();
    for (const back of [1, 0]) for (const [col, d, q] of [['#5a0c14', 3, 1], ['#d8341c', 0, 1], ['#ff8a2e', -4, 1]]) for (let i = 0; i < L.length; i++) { const [x, y, z, n] = L[i]; if ((z < -.05) !== !!back) continue; const r = 3 + 9 * Math.min(1, n * 1.8) + d; if (r < 1) continue; k.globalAlpha = a * q * (back ? .6 : 1); k.fillStyle = col; k.beginPath(); k.arc(x, y + (d < 0 ? 2 : 0), r, 0, 7); k.fill(); if (d < 0 && i % 2) { k.fillStyle = '#ffd98a'; k.fillRect(x - r * .5, y + 1, r, 2); } if (!d && i % 4 === 0) { k.fillStyle = c[1]; poly(k, [[x - 5, y - r + 2], [x + sin(t * 20 + i) * 3, y - r - 9], [x + 5, y - r + 2]]); k.fill(); } }
    k.restore(); const [x, y] = L[L.length - 1], [x0, y0] = L[Math.max(0, L.length - 5)], w = Math.atan2(y - y0, x - x0); k.save(); k.translate(x, y); k.rotate(w * .8); k.scale(1, cos(w) < 0 ? -1 : 1); View.pic(k, 'drakehead', 0, -4, 78, a, 0, .35, .55); k.restore();
    for (let i = 0; i < 2; i++) { const m = L[Math.random() * L.length | 0]; v.add({ k: 'dot', x: m[0], y: m[1], vx: rnd(-20, 20), vy: rnd(-70, -20), life: .4, c: c[i], r: 2 + i }); }
  },
  // อินทรีเพลิงพุ่งขึ้นจากใต้ดินเฉียงไปขวา (ส่วนที่ยังอยู่ใต้พื้นมองไม่เห็น)
  soar(v, p, f, k, c) {
    const at = u => { const q = 1 - (1 - u) ** 2; return [p.x + 150 * u * u, p.y + 60 - 250 * q]; }, a = Math.min(1, (1 - f) * 3); k.save(); k.beginPath(); k.rect(-v.ox - 20, -v.top - 20, 1400, p.y + v.top + 20); k.clip();
    for (let i = 3; i >= 0; i--) { const u = f - i * .05; if (u < 0) continue; const [x, y] = at(u); if (!i) glow(k, c[1], x, y, p.w * .5, a * .5); View.pic(k, 'fireeagle', x, y, p.w * (.8 + .25 * u), a * (i ? .24 - i * .05 : 1), -.85 + .5 * u, .55, .5); } k.restore();
    const [x, y] = at(f); if (y < p.y) for (let i = 0; i < 3; i++) v.add({ k: 'dot', x: x + rnd(-70, 40), y: Math.min(p.y, y + rnd(0, 60)), vx: rnd(-50, 30), vy: rnd(-20, 70), g: 60, life: .55, c: c[i], r: 2 + i });
  },
  // โล่ยักษ์ตั้งเฉียงเป็นประตู: ขยายออก สั่นตอนหอกพุ่งผ่าน (p.hit) แล้วหุบ
  gate(v, p, f, k, c) {
    const g = 1 - (1 - Math.min(1, p.t / .2)) ** 3, out = Math.min(1, (p.life - p.t) * 5), kick = p.t > p.hit - .06 && p.t < p.hit + .12 ? 1.08 : 1, s = g * kick * (.8 + .2 * out); glow(k, c[0], p.x, p.y, p.w * .7 * g, out * .55);
    k.save(); k.translate(p.x, p.y); k.scale(.52, 1); View.pic(k, 'tideshield', 0, 0, p.w, out, 0, .5, .5, s); k.lineWidth = 3; for (let i = 0; i < 3; i++) { const u = (p.t * 1.6 + i / 3) % 1, r = p.w * .5 * s * (.25 + u * .95); k.globalAlpha = out * (1 - u) * .8; k.strokeStyle = c[i % 2 ? 2 : 0]; k.beginPath(); k.arc(0, 0, r, 0, 7); k.stroke(); } k.restore();
  },
  // ตรา 12 ภารกิจ: ติดทีละดวงเป็นวงรอบตัว หมุน แล้วพุ่งรวมที่หมัด (tx, ty) ตอน p.hit
  seals(v, p, f, k, c) {
    const u = Math.max(0, Math.min(1, (p.t - p.go) / (p.hit - p.go))), s = u * u * u, spin = calm.matches ? 0 : p.t * 2.2; for (let i = 0; i < 12; i++) {
      const on = Math.min(1, Math.max(0, p.t - i * .016) * 9); if (!on) continue; const b = i * PI / 6 - PI / 2 + spin + u * 1.6, x = (p.x + cos(b) * p.r) * (1 - s) + p.tx * s, y = (p.y + sin(b) * p.r * .86) * (1 - s) + p.ty * s, w = p.w * on * (1 - s * .55);
      glow(k, c[0], x, y, w * .8, .5 * on); View.pic(k, 'laborseal', x, y, w, on); }
    if (u > 0) glow(k, '#ffe08a', p.tx, p.ty, 14 + 46 * s, .9 * s);
  },
  // เซอร์เบอรัสพุ่งออกจากประตูที่ p.x (ส่วนที่ยังไม่พ้นประตูมองไม่เห็น) งับเป้าที่ p.to ตามเวลาใน p.at ถอยตั้งหลักแล้วพุ่งซ้ำทุกครั้ง
  maul(v, p, f, k, c) {
    const L = p.at, end = L[L.length - 1], at = t => { if (t < L[0]) { const u = Math.max(0, t / L[0]); return [p.x - 60 + (p.to - p.x + 60) * u * u, -sin(u * PI) * 26, (.5 - u) * -.3, .8 + .1 * u]; } if (t >= end) return [p.to + (t - end) * 150, 0, .06, 1.12]; const i = L.findIndex(q => q > t), u = (t - L[i - 1]) / (L[i] - L[i - 1]), s = sin(u * PI); return [p.to - s * 62, -s * 18, (.5 - u) * -.34, .9 + i / L.length * .3]; };
    const a = Math.min(1, (p.life - p.t) * 4); k.save(); k.beginPath(); k.rect(p.x, -v.top - 10, 1400, 400 + v.top); k.clip();
    for (let i = 2; i >= 0; i--) { const t = p.t - i * .035; if (t < 0) continue; const [x, y, r, s] = at(t); if (!i) glow(k, c[1], x - 60, p.y - 60, p.w * .6, a * .5); View.pic(k, 'cerberus', x + 34, p.y + y, p.w * s, a * (i ? .28 - i * .08 : 1), r, .88, 1); } k.restore();
    const [x] = at(p.t); for (let i = 0; i < 2; i++) v.add({ k: 'dot', x: Math.max(p.x, x - rnd(20, p.w * .7)), y: p.y - rnd(0, 60), vx: rnd(-70, 10), vy: rnd(-90, -20), life: .5, c: c[i], r: 2 + i });
  },
  // อาชาคลื่นควบออกจากโล่ที่ x วิ่งไปขวา ส่วนที่ยังไม่พ้นโล่มองไม่เห็น
  stampede(v, p, f, k, c) {
    const at = u => p.x - 20 + p.go * u, a = Math.min(1, (1 - f) * 4), hop = u => -Math.abs(sin(u * PI * 3)) * 10; k.save(); k.beginPath(); k.rect(p.x, -v.top - 10, 1400, 400 + v.top); k.clip();
    for (let i = 2; i >= 0; i--) { const u = f - i * .06; if (u < 0) continue; const x = at(u), y = p.y + hop(u); if (!i) glow(k, c[1], x, y - p.w * .3, p.w * .6, a * .45); View.pic(k, 'wavehorse', x + 40, y, p.w * (.75 + .25 * Math.min(1, u * 3)), a * (i ? .26 - i * .07 : .97), sin(u * PI * 6) * .04, .9, 1); } k.restore();
    for (let i = 0; i < 3; i++) v.add({ k: 'dot', x: Math.max(p.x, at(f) - rnd(0, p.w * .6)), y: p.y - rnd(0, 30), vx: rnd(-90, 30), vy: rnd(-150, -30), g: 340, life: .5, c: c[i], r: 2 + i });
  },
  // ดาบจันทร์เสี้ยวสองเล่มหุบเข้าหากันเหมือนกรรไกร ตัดไขว้ตรงเป้าตอน p.hit
  shears(v, p, f, k, c) {
    const u = Math.min(1, p.t / p.hit), e = u * u * u, late = Math.max(0, (p.t - p.hit) / (p.life - p.hit)), a = Math.min(1, u * 4) * (1 - late * late); glow(k, c[0], p.x, p.y, p.w * .9, a * .4);
    for (const d of [1, -1]) for (let i = 2; i >= 0; i--) { const q = Math.max(0, e - i * .1), x = p.x - d * (1 - q) * p.go + d * late * 34; k.save(); k.translate(x, p.y); k.scale(d, 1); View.pic(k, 'moonblade', 0, 0, p.w, a * (i ? .3 - i * .1 : 1), 2.5 - q * 2.2 - late * .3, .5, .5); k.restore(); }
  },
  // หมาป่าเงากระโจนผ่านเป้า (ถึงเป้าที่ f = .5) d = ทิศ  มีเงาตามหลัง
  pounce(v, p, f, k, c) {
    for (let i = 3; i >= 0; i--) { const u = f - i * .055; if (u < 0) continue; const x = p.x + p.d * (u - .5) * 2 * p.go, y = p.y - sin(u * PI) * p.h, a = env(u, .16, .3) * (i ? .3 - i * .07 : 1); if (!i) glow(k, '#c8203a', x, y - p.w * .3, p.w * .6, a * .45); k.save(); k.translate(x, y); k.scale(p.d, 1); View.pic(k, 'shadowwolf', 0, 0, p.w, a, (u - .5) * .5, .5, 1); k.restore(); }
    if (f > .4 && f < .62) for (let i = 0; i < (p.boss ? 4 : 1); i++) v.add({ k: 'dot', x: p.x + rnd(-14, 14), y: p.y - rnd(16, 56), vx: p.d * rnd(40, 190), vy: rnd(-130, 20), g: 280, life: .45, c: i % 2 ? c[0] : '#ff4f5c', r: 2 + i % 2 });
  },
  // ดวงวิญญาณลอยจากน้ำขึ้นไปหาเพื่อน (ถึงตัวตอนจบ)
  soul(v, p, f, k, c) {
    const at = u => [p.x + (p.tx - p.x) * u * u + p.s * sin(u * PI) * 26, p.y + (p.ty - p.y) * u - sin(u * PI) * 34]; const a = Math.min(1, f * 6); for (let i = 6; i >= 0; i--) { const u = f - i * .035; if (u < 0) continue; const [x, y] = at(u), r = 4.5 - i * .5; if (!i) glow(k, c[0], x, y, 14, a * .4); k.globalAlpha = a * (1 - i / 8); k.fillStyle = i ? c[0] : '#fffbe0'; k.beginPath(); k.arc(x, y, r, 0, 7); k.fill(); } k.globalAlpha = 1;
  },
  // แสงวาบทั้งจอ (ครั้งเดียวต่ออัลติ ลดความแรงเมื่อผู้เล่นตั้งลดการเคลื่อนไหว)
  flash(v, p, f, k, c) { k.globalAlpha = (1 - f) ** 2 * (calm.matches ? .15 : p.a); k.fillStyle = c[2]; k.fillRect(-v.ox - 10, -v.top - 10, v.w + 20, 300 + v.top); k.globalAlpha = 1; },
  // เส้นพุ่งเข้าหาจุดปะทะจากขอบจอ
  lines(v, p, f, k, c) { k.save(); k.translate(p.x, p.y); k.globalCompositeOperation = 'lighter'; for (let i = 0; i < 26; i++) { const a = i * PI / 13 + (i * 37 % 10) * .02, r = 90 + (i * 53 % 60) + f * 130, w = .014 + (i % 3) * .008; k.globalAlpha = (1 - f) * .75; k.fillStyle = c[i % 3]; poly(k, [[cos(a) * r, sin(a) * r], [cos(a - w) * 560, sin(a - w) * 560], [cos(a + w) * 560, sin(a + w) * 560]]); k.fill(); } k.restore(); },
  // โดมระเบิด
  dome(v, p, f, k, c) { const e = 1 - (1 - f) ** 3, r = p.r * e; glow(k, c[0], p.x, p.y, p.r * 1.7 * e, (1 - f) * (p.a || 1)); k.save(); k.globalCompositeOperation = 'lighter'; for (const [q, m, o] of [[c[1], 1, .4], [c[0], .8, .35], [c[2], .5, .5]]) { k.globalAlpha = (1 - f) * o * (p.a || 1); k.fillStyle = q; k.beginPath(); k.arc(p.x, p.y, Math.max(0, r * m), PI, 0); k.fill(); } k.globalAlpha = 1 - f; k.strokeStyle = c[2]; k.lineWidth = 4 * (1 - f) + 1; k.beginPath(); k.arc(p.x, p.y, r, PI, 0); k.stroke(); k.restore(); },
  // อุกกาบาตยักษ์ลูกปิดท้าย
  mega(v, p, f, k, c) {
    const e = f * f, L = 300, x = p.x - (1 - e) * L * .5, y = p.y - 20 - (1 - e) * L, r = p.r;
    glow(k, c[0], x, y, r * 3, 1); View.pic(k, c === KIND.moon ? 'meteor' : 'lava', x, y, r * 7.5, 1, .35, .74, .72);
    for (let i = 0; i < 3; i++) v.add({ k: 'dot', x: x + rnd(-r, r), y: y - rnd(0, 40), vx: rnd(-40, 10), vy: -30, life: .5, c: c[i], r: 3 });
  },
  // พายุหมุน
  twister(v, p, f, k, c) { const a = env(f, .15, .35), H = p.h * Math.min(1, f * 4); glow(k, c[1], p.x, p.y - H / 2, 70, a * .7, H * .6); for (let j = 0; j < H; j += 5) { const w = 10 + j / p.h * p.r, o = sin(j * .06 + p.t * 5) * 8, s = sin(j * .22 - p.t * 20); k.globalAlpha = a * .55; k.fillStyle = c[1]; k.fillRect((p.x + o - w) | 0, (p.y - j) | 0, w * 2 | 0, 3); k.globalAlpha = a; k.fillStyle = c[j % 10 ? 0 : 2]; k.fillRect((p.x + o + s * w - w * .3) | 0, (p.y - j) | 0, w * .6 | 0, 3); } k.globalAlpha = 1; },
  // รอยแยกมิติ: แผลดำขอบเรืองแสงพาดทั้งจอ
  rift(v, p, f, k, c) { const r = p.r * Math.min(1, f * 7), h = p.h * Math.min(1, f * 6) * Math.min(1, (1 - f) * 2.6); glow(k, c[1], p.x, p.y, p.r * .8, Math.min(1, (1 - f) * 2) * .8, p.r * .4); k.save(); k.translate(p.x, p.y); k.rotate(p.a); for (const [q, m] of [[c[1], 1.5], [c[0], 1.22], [c[2], 1.08], ['#0a0316', .9]]) { k.fillStyle = q; k.beginPath(); k.moveTo(-r, 0); for (let i = 1; i < 12; i++) k.lineTo(-r + r * i / 6, -h * m * sin(i / 12 * PI) * (i % 2 ? 1 : .7)); k.lineTo(r, 0); for (let i = 11; i > 0; i--) k.lineTo(-r + r * i / 6, h * m * sin(i / 12 * PI) * (i % 2 ? .7 : 1)); k.fill(); } k.restore(); },
  // อาวุธเหวี่ยงเป็นวงผ่านศัตรู (หมุนรอบ p.x, p.y)
  swing(v, p, f, k, c) { const e = 1 - (1 - f) ** 3, r = -1.9 + e * 2.9, a = Math.min(1, f * 9, (1 - f) * 3.5); glow(k, c[1], p.x, p.y, 130, a * .6); for (const [d, o] of [[.34, .16], [.17, .3], [0, 1]]) View.pic(k, p.w, p.x, p.y, 0, a * o, r - d * (1 - e), .5, .5, p.s || 1); },
  // เปลวออร่ารอบตัวร่างอเวค (ใช้ตอนโจมตีปกติด้วย)
  aura(v, p, f, k, c) { const a = env(f, .15, .4); k.save(); k.globalCompositeOperation = 'lighter'; for (let i = 0; i < 9; i++) { const o = i - 4, h = (p.h - Math.abs(o) * 11) * (.75 + .25 * sin(p.t * 17 + i * 2.1)), x = p.x + o * p.w / 4.5; for (const [q, m, w] of [[c[1], 1, 8], [c[0], .7, 5], [c[2], .4, 2]]) { k.globalAlpha = a * (p.a || .4); k.fillStyle = q; poly(k, [[x - w, p.y], [x + w, p.y], [x + w * .6, p.y - h * m * .5], [x + sin(p.t * 9 + i) * 5, p.y - h * m], [x - w * .6, p.y - h * m * .5]]); k.fill(); } } k.restore(); },
});

// ---------- ท่าปิดฉาก: t = เวลาที่ดาเมจก้อนหลักออก
const slam = (v, x, t, kind, r = 130, a = 1) => { v.add({ k: 'dome', x, y: GY + 6, r, a, kind, delay: t, life: .6 }); v.add({ k: 'shock', x, y: GY + 6, r: r * 1.7, kind, delay: t, life: .6 }); v.add({ k: 'shock', x, y: GY + 6, r: r * 1.1, kind, delay: t + .14, life: .6 }); v.add({ k: 'lines', x, y: GY - 50, kind, delay: t, life: .32 }); };
// ตำแหน่งเสือดาววิญญาณ: [x, y, หันซ้าย, อยู่หลังทีม, เอียง]
const prowlAt = (p, t) => {
  const run = p.hit * .68; if (t < run) { const o = t / run * PI * 2, s = sin(o); return [p.cx + cos(o) * p.r, GY + 6 + s * 20 - Math.abs(sin(o * 4)) * 7, s > 0, s < 0, 0]; }
  const u = Math.min(1.15, (t - run) / (p.hit - run)), x = p.cx + p.r; return [x + (p.to - x) * u, GY - sin(Math.min(1, u) * PI) * 58, 0, 0, (u - .5) * .7];
};
// วาดเสือดาวเฉพาะตอนอยู่หน้าทีม (back = 0) หรือหลังทีม (back = 1 เรียกจาก q.floor) มีเงาตามหลัง 2 ภาพ
const prowl = (k, p, t, back) => { for (let i = 2; i >= 0; i--) { const s = t - i * .045; if (s < 0) continue; const [x, y, left, far, w] = prowlAt(p, s), a = Math.min(1, s * 8, Math.max(0, 1 - (s - p.hit) / .16)); if (!!far !== !!back || a <= 0) continue; if (!i) glow(k, WINE[0], x, y - 34, 74, a * .45); k.save(); k.translate(x, y); k.rotate(w); k.scale(left ? -1 : 1, 1); View.pic(k, 'vineleopard', 0, 0, far ? 118 : 134, a * (i ? .3 - i * .08 : .95), 0, .5, 1); k.restore(); } };
// ภาพวงกลมบนพื้นใต้เท้า (วาดหลังตัวละคร ใช้ใน q.floor) R = รัศมี spin = รอบหมุน
const ground = (k, n, x, R, c, a, rot = 0) => { const i = View.img['fx_' + n], w = R * 2; if (!i || !i.width || w < 2) return; glow(k, c, x, GY + 8, w * .62, a * .5, w * .2); k.save(); k.globalAlpha = a; k.translate(x, GY + 8); k.scale(w / i.width, w / i.width * .3); k.rotate(calm.matches ? 0 : rot); k.drawImage(i, -i.width / 2, -i.height / 2); k.restore(); };
// พื้นแยกเป็นเหวจาก x0 ไป x1: g = แยกไปถึงไหน (0-1), o = อ้ากว้างแค่ไหน แสงทองเขียวพุ่งจากก้นเหว
const chasm = (k, x0, x1, g, o, a, c) => {
  const n = 17, X = x0 + (x1 - x0) * g, up = [], dn = [], zig = i => ((i * 53) % 11 - 5) * .8; for (let i = 0; i <= n; i++) { const u = i / n, x = x0 + (x1 - x0) * u; if (x > X) break; const w = sin(Math.min(1, (u + .05) / Math.max(.1, g)) * PI * .96 + .04) * (5 + 6 * u) * o, z = i % 2 ? 3.4 : -2.2; up.push([x + zig(i), GY + 9 - w * .8 + z]); dn.unshift([x - zig(i + 3), GY + 11 + w + z * .8]); } if (up.length < 2) return;
  const l = [...up, [X + 12, GY + 10], ...dn], m = (x0 + X) / 2; glow(k, c[0], m, GY + 8, (X - x0) * .6, a * .4, 34); k.save(); k.globalAlpha = a; k.lineJoin = 'miter'; poly(k, l); k.strokeStyle = '#1c130c'; k.lineWidth = 7; k.stroke(); k.strokeStyle = '#7d6a46'; k.lineWidth = 3; k.stroke(); k.fillStyle = '#08130d'; k.fill();
  k.lineCap = 'round'; for (const [w, q] of [[6, '#1f7a3c'], [3.4, '#b8ec6a'], [1.4, '#fff3c0']]) { k.beginPath(); up.forEach(([x, y], i) => { const d = dn[dn.length - 1 - i]; k[i ? 'lineTo' : 'moveTo']((x + d[0]) / 2, (y + d[1]) / 2 + 1); }); k.strokeStyle = q; k.lineWidth = w * o; k.stroke(); } // ลาวาแสงก้นเหว
  k.globalCompositeOperation = 'lighter'; for (let i = 1; i < up.length; i += 2) { const [x, y] = up[i], h = (40 + (i * 29) % 46) * o, b = y + 10, w = k.createLinearGradient(0, b - h, 0, b); w.addColorStop(0, 'rgba(184,236,106,0)'); w.addColorStop(.78, i % 4 === 1 ? 'rgba(255,224,138,.5)' : 'rgba(140,220,90,.42)'); w.addColorStop(1, 'rgba(184,236,106,0)'); k.fillStyle = w; poly(k, [[x - 13, b - h], [x + 13, b - h], [x + 4, b], [x - 4, b]]); k.fill(); } k.restore(); // แสงพุ่งจากเหว
};
const FINISH = {
  // เฮราคลีส: ตรา 12 ภารกิจติดเป็นวงรอบตัวแล้วรวมที่หมัด ชกพื้นแยกเป็นเหววิ่งไปใต้ศัตรู หัวราชสีห์ทองคำรามผุดจากเหว
  lion(v, e, kind, t) {
    const q = v.ult, c = KIND[kind], y = GY + (e.y || 0), fx = e.x + 34, x0 = e.x + 46, x = Math.max(x0 + 90, Math.min(hitX(v), 396 + v.ox)), x1 = Math.min(474 + v.ox, x + 96), go = t - .1;
    q.floor = k => { const u = (q.t - go) / .14; if (u <= 0) return; chasm(k, x0, x1, 1 - (1 - Math.min(1, u)) ** 2, Math.min(1, u * .8) * Math.min(1, Math.max(0, t + .72 - q.t) * 5), Math.min(1, Math.max(0, (t + .8 - q.t) * 4)), c); };
    v.add({ k: 'seals', x: e.x, y: y - 62, r: 70, w: 27, tx: fx, ty: y - 26, go: .22, hit: go, delay: 0, life: go + .02, kind }); v.add({ k: 'shock', x: fx, y: GY + 8, r: 90, kind, delay: go, life: .45 }); v.add({ k: 'glow', x: fx, y: y - 20, r: 70, c: '#ffe08a', a: .9, delay: go, life: .3 });
    v.add({ k: 'roar', n: 'lionroar', x: x - 6, y: GY - 78, up: 120, w: 196, hit: .2, delay: t - .08, life: .74, kind }); for (let i = 0; i < 3; i++) v.add({ k: 'howl', x: x + 30, y: GY - 80, ty: GY - 84, go: 130, r: 80, delay: t + .06 + i * .1, life: .4, kind });
    for (let i = 0; i < 26; i++) { const s = rnd(0, 1), X = x0 + (x1 - x0) * s; v.add({ k: 'dot', x: X, y: GY + 4, vx: rnd(-90, 130), vy: rnd(-330, -130), g: 640, delay: go + s * .14, life: rnd(.5, .85), c: i % 3 ? ['#5b4a30', '#7d6a46'][i % 2] : c[0], r: rnd(3, 7) | 0 }); }
    v.add({ k: 'shock', x, y: GY + 8, r: 190, kind, delay: t, life: .5 }); v.add({ k: 'shock', x, y: GY + 8, r: 120, kind, delay: t + .12, life: .5 }); v.add({ k: 'dome', x, y: GY + 6, r: 92, a: .35, kind, delay: t, life: .35 }); v.add({ k: 'lines', x, y: GY - 50, kind, delay: t, life: .28 }); olives(v, x0, x1 - x0 + 60, go, 20);
  },
  // เฮลิออสฟันดาบเพลิงยักษ์กวาดทั้งแถว รอยแยกวิ่งไปตามพื้น แล้วแท่งหินลาวาแทงขึ้นจากข้างล่างไล่ไปทีละแท่ง (ไม่มีอะไรตกจากฟ้า ผู้ใช้กำหนด)
  slash(v, e, kind, t) {
    const x = hitX(v), end = Math.min(470 + v.ox, x + 100), x0 = e.x + 62; v.add({ k: 'sweep', x: e.x + 14, y: GY - 34, go: Math.max(190, Math.min(320, x + 50 - e.x)), hit: t - .04, kind, delay: .04, life: t + .24 });
    v.add({ k: 'cut', x: x + 10, y: GY - 36, r: 190, h: 10, a: -.05, delay: t, life: .34, kind }); v.add({ k: 'shock', x, y: GY + 6, r: 150, kind, delay: t, life: .5 }); v.add({ k: 'crack', x: x0 - 10, y: GY + 9, n: Math.max(8, (end - x0) / 10 | 0), delay: t + .02, life: 1.15, kind });
    const n = end - x0 > 170 ? 5 : 3; for (let i = 0; i < n; i++) v.add({ k: 'spike', x: x0 + 16 + (end - x0 - 30) * i / (n - 1), y: GY + 8 + i % 2 * 7, w: n > 3 ? [64, 88, 124, 92, 70][i] : [74, 124, 84][i], m: i % 2 ? -1 : 1, delay: t + .14 + i * .07, life: .92 - i * .04, kind });
    v.add({ k: 'shock', x: (x0 + end) / 2, y: GY + 8, r: 170, kind, delay: t + .3, life: .5 });
  },
  // แอมฟิไทรต์: น้ำวนเปิดใต้เท้าศัตรู (วาดหลังตัวละคร) ตรีศูลแทงทะลุแนวนอน แล้วเสาน้ำผลึกระเบิดขึ้นจากน้ำวน
  wave(v, e, kind, t) {
    const x = hitX(v), q = v.ult, R = 118; q.floor = (k, a) => ground(k, 'whirl', x, R * (1 - (1 - Math.min(1, q.t / .4)) ** 3) * (q.t > t ? 1.08 : 1), KIND[kind][1], a, q.t * -7);
    for (let i = 0; i < 26; i++) v.add({ k: 'suck', x, y: GY + 4, a: rnd(-3.1, 0), d: rnd(70, 150), delay: rnd(.05, t - .15), life: rnd(.22, .34), c: KIND[kind][i % 3] });
    v.add({ k: 'thrust', x: e.x + 84, y: GY - 42, go: Math.max(60, x + 30 - e.x), hit: t - .04, kind, delay: .04, life: t + .2 }); v.add({ k: 'shock', x, y: GY + 8, r: 150, kind, delay: t, life: .5 });
    for (const [o, w, d] of [[0, 150, .1], [-74, 84, .22], [74, 84, .22]]) { v.add({ k: 'spike', n: 'icespout', h: 1.47, x: x + o, y: GY + (o ? 14 : 8), w, m: o < 0 ? -1 : 1, delay: t + d, life: .85, kind }); v.add({ k: 'shock', x: x + o, y: GY + 8, r: w * .7, kind, delay: t + d, life: .4 }); }
    for (const u of team(v)) for (let i = 0; i < 6; i++) v.add({ k: 'bubble', x: u.x + rnd(-28, 28), y: GY + u.y - rnd(0, 24), vy: rnd(-80, -35), delay: rnd(.4, .9), life: 1, r: rnd(2, 6) | 0 });
  },
  meteor(v, e, kind, t) { const x = hitX(v); v.add({ k: 'mega', x, y: GY, r: 36, kind, delay: t - .42, life: .42 }); slam(v, x, t, kind, 170); v.add({ k: 'pillar', x, y: GY + 6, w: 50, delay: t, life: .6, kind }); },
  rain(v, e, kind, t) { const x = hitX(v); v.add({ k: 'weapon', w: 'arrow', x, y: GY + 8, a: -.18, kind, delay: t - .3, life: .95 }); slam(v, x, t, kind, 130); v.add({ k: 'twister', x, y: GY + 10, h: 190, r: 60, delay: t + .02, life: .75, kind }); for (let i = 0; i < 24; i++) v.add({ k: 'dot', x: rnd(200, 480), y: rnd(-40, GY), vx: rnd(90, 190), vy: rnd(-20, 40), delay: rnd(.2, t), life: rnd(.5, .9), c: KIND[kind][i % 3], r: 2 + i % 3 }); },
  // เฮเฟสตัส: ทุบพื้นด้วยค้อนในมือ แผ่นดินยกตัวเป็นคลื่นวิ่งไปหาศัตรู แผ่นหน้าจมแล้วแผ่นถัดไปสูงขึ้นเรื่อยๆ
  quake(v, e, kind, t) {
    const x0 = e.x + 118, end = Math.min(478 + v.ox, hitX(v) + 96), n = Math.max(4, Math.min(8, Math.round((end - x0) / 28) + 1));
    v.add({ k: 'smash', x: e.x + 12, y: GY - 46, hit: t - .04, kind, delay: .04, life: t + .42 });
    v.add({ k: 'shock', x: x0, y: GY + 8, r: 150, kind, delay: t, life: .5 }); v.add({ k: 'dome', x: x0, y: GY + 6, r: 58, a: .45, delay: t, life: .35, kind });
    for (let i = 0; i < 14; i++) v.add({ k: 'dot', x: x0 + rnd(-24, 24), y: GY, vx: rnd(-150, 190), vy: rnd(-300, -120), g: 620, delay: t, life: rnd(.5, .8), c: i % 3 ? '#5a3a2c' : KIND[kind][1], r: rnd(3, 7) | 0 });
    for (let i = 0; i < n; i++) { const u = i / (n - 1), x = x0 + (end - x0) * u, w = 56 + 80 * u, d = t + .04 + i * .055; v.add({ k: 'spike', n: 'slab', h: .95, x, y: GY + 9 + i % 2 * 5, w, delay: d, life: .6 + .34 * u, kind }); v.add({ k: 'shock', x, y: GY + 8, r: w * .6, kind, delay: d, life: .35 }); }
  },
  // เซอร์ซี: วงเวทสุริยะเปิดเป็นเป้าบนพื้นใต้ศัตรู ฟีนิกซ์พุ่งลงมาชนกลางวง ไฟระเบิดกระจายออกสองข้าง
  inferno(v, e, kind, t) {
    const x = hitX(v), q = v.ult, c = KIND[kind], R = 124; q.floor = (k, a) => ground(k, 'sunsigil', x, R * (1 - (1 - Math.min(1, q.t / .35)) ** 3) * (q.t > t ? 1.1 : 1), c[1], a, q.t * 2.4);
    v.add({ k: 'dive', x, y: GY, hit: t - .06, delay: .06, life: t + .1, kind });
    for (let i = 0; i < 9; i++) { const o = i - 4, d = Math.abs(o); v.add({ k: 'spike', n: 'flame', h: 1.65, x: x + o * 30, y: GY + 10 + i % 2 * 4, w: 78 - d * 11, m: i % 2 ? -1 : 1, delay: t + d * .05, life: .85 - d * .05, kind }); }
    v.add({ k: 'shock', x, y: GY + 8, r: 200, kind, delay: t, life: .5 }); v.add({ k: 'shock', x, y: GY + 8, r: 120, kind, delay: t + .12, life: .5 }); v.add({ k: 'dome', x, y: GY + 8, r: 120, a: .5, kind, delay: t, life: .4 }); v.add({ k: 'crack', x: x - 80, y: GY + 10, n: 16, delay: t, life: .9, kind });
    for (let i = 0; i < 34; i++) v.add({ k: 'dot', x: x + rnd(-20, 20), y: GY - rnd(0, 30), vx: rnd(-260, 260), vy: rnd(-300, -60), g: 420, delay: t + rnd(0, .06), life: rnd(.5, 1), c: c[i % 3], r: 2 + i % 3 });
  },
  // โอไรออน: ศรดาวพุ่งเฉียงลงจากฟ้า ระลอกละดอกใหญ่ตรงกับดาเมจ ดอกเล็กปักตามรอบๆ (ผู้ใช้เลือกแบบตกลงมา)
  starbow(v, e, kind, t) {
    const x = Math.min(hitX(v), 400 + v.ox), n = e.n || 3, hit = .2, put = (X, y, s, d) => { v.add({ k: 'drop', x: X, y, s, hit, delay: d - hit, life: hit + .55, kind }); v.add({ k: 'shock', x: X, y, r: 46 * s, delay: d, life: .4, kind }); for (let i = 0; i < 5; i++) v.add({ k: 'dot', x: X, y, vx: rnd(-150, 150), vy: rnd(-220, -60), g: 420, delay: d, life: .5, c: i % 2 ? '#ffd24a' : KIND[kind][i % 3], r: 2 + i % 2 }); };
    for (let i = 0; i < 10; i++) put(x - 117 + (i * 7 % 10) * 26, GY + (i % 2 ? -4 : 12), .8, t + .04 + i * .05);
    for (let i = 0; i < n; i++) put(x + [0, -62, 62][i % 3], GY + 8, i ? 1.5 : 2, t + i * .13);
    v.add({ k: 'dome', x, y: GY + 6, r: 84, a: .35, kind, delay: t, life: .35 }); v.add({ k: 'crack', x: x - 60, y: GY + 10, n: 12, delay: t, life: .8, kind });
    for (const u of team(v)) { v.add({ k: 'shock', x: u.x, y: GY + u.y, r: 34, delay: t, life: .5, kind }); v.add({ k: 'spark', x: u.x + rnd(-14, 14), y: GY + u.y - rnd(40, 80), r: 8, delay: t + rnd(0, .2), life: .4, c: '#ffd24a' }); }
  },
  // อาร์เทมิส: ดาบคู่โคจรขังศัตรูไว้ กวางเทพควบพุ่งชนทั้งแถว แล้วดาบสองเล่มหุบตัดไขว้ปิดท้าย (3 จังหวะตรงกับดาเมจ .5 .75 1.0)
  crescent(v, e, kind, t) {
    const x = Math.min(hitX(v), 400 + v.ox), y = GY - 38, c = KIND[kind], mid = Math.max(.5, t - .25), x0 = Math.min(e.x, 60) - 90;
    for (const a of [PI, 0]) v.add({ k: 'orbit', x, y, x0: e.x + 20, y0: GY - 46, r: 98, a, n: 1.5, w: 78, delay: .16, life: t - .28, kind });
    v.add({ k: 'cut', x, y, r: 130, h: 8, a: -.1, delay: .5, life: .3, kind }); v.add({ k: 'shock', x, y: GY + 6, r: 130, kind, delay: .5, life: .45 });
    const go = x + 230 - x0, reach = (x - x0) / go, len = .8; v.add({ k: 'charge', x: x0, y: GY + 12, go, w: 184, delay: Math.max(.02, mid - reach * len), life: len, kind });
    v.add({ k: 'lines', x, y: GY - 50, kind, delay: mid, life: .28 }); v.add({ k: 'shock', x, y: GY + 8, r: 150, kind, delay: mid, life: .45 }); v.add({ k: 'dome', x, y: GY + 6, r: 80, a: .3, delay: mid, life: .3, kind });
    for (let i = 0; i < 16; i++) v.add({ k: 'dot', x: x + rnd(-40, 40), y: GY - rnd(0, 20), vx: rnd(20, 260), vy: rnd(-220, -50), g: 420, delay: mid + rnd(0, .05), life: rnd(.4, .8), c: i % 3 ? c[i % 2] : '#ffd24a', r: 2 + i % 3 });
    v.add({ k: 'shears', x, y: y - 6, go: 170, w: 116, hit: .24, delay: t - .24, life: .7, kind }); for (const s of [.62, -.62]) v.add({ k: 'cut', x, y: y - 6, r: 175, h: 12, a: s, delay: t, life: .42, kind });
    v.add({ k: 'shock', x, y: GY + 8, r: 190, kind, delay: t, life: .5 }); v.add({ k: 'crack', x: x - 60, y: GY + 10, n: 12, delay: t, life: .8, kind });
    for (let i = 0; i < 22; i++) v.add({ k: 'dot', x: x + rnd(-16, 16), y: y + rnd(-16, 16), vx: rnd(-240, 240), vy: rnd(-220, 60), g: 320, delay: t, life: rnd(.4, .8), c: i % 3 ? c[i % 2 * 2] : '#ffd24a', r: 2 + i % 3 });
  },
  // แอตลาส: ไททันแห่งดวงดาวลุกขึ้นจากพื้นหลังทีม ชูสองมือรับลูกโลกสุริยคราส โซ่ทองขาดกระจาย แล้วกางท้องฟ้าคลุมทั้งทีม
  firmament(v, e, kind, t) {
    const [x, r] = span(v, 60), q = v.ult, c = KIND[kind], W = 186, up = GY - 158;
    q.floor = k => { const g = 1 - (1 - Math.min(1, q.t / (t * .8))) ** 3, a = Math.min(1, q.t * 6, Math.max(0, (t + .75 - q.t) * 3)); if (a <= 0) return; glow(k, c[1], x, GY - 100, 150 * g, a * .4); k.save(); k.beginPath(); k.rect(x - W, GY - 400, W * 2, 410); k.clip(); View.pic(k, 'skytitan', x, GY + 14 + (1 - g) * 200, W, a * .85, 0, .5, 1); k.restore(); };
    v.add({ k: 'lift', n: 'eclipseglobe', x: e.x, y: GY - 90, tx: x, ty: up, w: 66, hit: t - .08, life: t + .85, kind }); v.add({ k: 'sky', x, y: GY + 14, r, h: 158, gold: 1, delay: t - .04, life: 1, kind });
    for (let i = 0; i < 26; i++) v.add({ k: 'dot', x: e.x + rnd(-14, 14), y: GY - rnd(30, 70), vx: rnd(-170, 170), vy: rnd(-190, -30), g: 420, floor: GY + 8, delay: .12, life: rnd(.5, .9), c: i % 2 ? '#ffd24a' : '#a86a10', r: 2 + i % 3 });
    v.add({ k: 'crack', x: x - r * .6, y: GY + 9, n: Math.max(8, r / 9 | 0), delay: .06, life: 1, kind }); for (const d of [0, .12]) v.add({ k: 'shock', x, y: GY + 8, r: r + 20 + d * 200, kind, delay: t + .2 + d, life: .55 }); cheer(v, t + .16, kind, 12);
  },
  // ธีอา: ปริซึมยักษ์ผุดจากพื้นหลังทีม รับลำแสงขาวจากกระจก แล้วแตกเป็นแสง 4 สีของธาตุโค้งเข้าหาเพื่อน นาฬิกาสุริยะยักษ์หมุนใต้เท้าทั้งทีม
  prism(v, e, kind, t) {
    const l = team(v).slice().sort((a, b) => a.x - b.x), [x, r] = span(v, 48), q = v.ult, c = KIND[kind], i0 = View.img.fx_prism, z = i0 && i0.width ? i0.height / i0.width : 1.7, H = Math.min(150 * z, GY + v.top - 4), W = H / z, top = GY + 10 - H * .74, hit = t * .5, R = Math.max(96, r);
    q.floor = k => {
      const a = Math.min(1, q.t * 6, Math.max(0, (t + .95 - q.t) * 3)), g = 1 - (1 - Math.min(1, q.t / .3)) ** 3, lit = q.t > hit ? Math.max(0, 1 - (q.t - hit) / .6) : 0; if (a <= 0) return;
      ground(k, 'sunclock', x, R * g, c[0], a, q.t * q.t * 2.6); glow(k, c[0], x, top + 20, 90 + lit * 30, a * (.3 + lit * .25));
      k.save(); k.beginPath(); k.rect(x - W, GY - 520, W * 2, 528); k.clip(); View.pic(k, 'prism', x, GY + 10 + (1 - g) * H, W * (1 + lit * .05), a, 0, .5, 1); k.restore();
    };
    v.add({ k: 'glass', n: 'sunmirror', x: e.x + 34, y: GY + (e.y || 0) - 62, w: 40, hit: .16, delay: 0, life: t + .4, kind }); v.add({ k: 'ray', l: [[e.x + 30, GY + (e.y || 0) - 62], [x, top]], w: 5, hit: hit - .14, delay: .14, life: t - .1, kind });
    for (let j = 0; j < 9; j++) v.add({ k: 'spark', x: x + rnd(-36, 36), y: top + rnd(-40, 60), r: rnd(5, 12), delay: hit + rnd(0, .5), life: rnd(.25, .45), c: '#fffbe6' });
    const hues = ['fire', 'water', 'leaf', 'moon'], n = Math.max(4, l.length); for (let j = 0; j < n; j++) { const u = l[j % l.length], s = (j - (n - 1) / 2) / n; v.add({ k: 'hue', x, y: top, cx: (x + u.x) / 2 + s * 300, cy: top - 50 + Math.abs(s) * 50, tx: u.x, ty: GY + u.y - 46, hit: t - hit, delay: hit, life: t - hit + .45, hue: KIND[hues[j % 4]] }); }
    l.forEach((u, j) => { const h = KIND[hues[j % 4]]; v.add({ k: 'glow', x: u.x, y: GY + u.y - 46, r: 42, c: h[0], a: .45, delay: t, life: .45 }); v.add({ k: 'dial', x: u.x, y: GY + u.y + 4, r: 30, spin: .45, n: 2, delay: t - .05, life: .95, kind }); for (let m = 0; m < 10; m++) v.add({ k: 'dot', x: u.x + rnd(-22, 22), y: GY + u.y - rnd(0, 30), vx: rnd(-12, 12), vy: rnd(-95, -45), delay: t + rnd(0, .3), life: rnd(.6, 1), c: h[m % 3], r: 2 + m % 2 }); });
    for (const d of [0, .14]) v.add({ k: 'shock', x, y: GY + 8, r: R + 20 + d * 160, kind, delay: t + d, life: .55 }); cheer(v, t, kind, 6);
  },
  // ไดโอนีซุส: เสือดาววิญญาณวิ่งล้อมทีมหนึ่งรอบ (หน้าแล้วอ้อมหลัง) เถาองุ่นงอกตามรอยเท้า แล้วกระโจนข้ามไปสลายเป็นละอองม่วงใส่ศัตรู
  revel(v, e, kind, t) {
    const l = team(v), xs = l.map(u => u.x), x = hitX(v), q = v.ult, o = { cx: (Math.min(...xs) + Math.max(...xs)) / 2, r: (Math.max(...xs) - Math.min(...xs)) / 2 + 58, to: x, hit: t };
    q.floor = k => prowl(k, o, q.t, 1); v.add({ k: 'prowl', ...o, x, y: GY, life: t + .3, kind }); v.add({ k: 'tome', n: 'chalice', x: e.x + 40, y: GY - 92, w: 62, delay: .02, life: t + .5, kind });
    for (const u of l) for (const m of [1, -1]) v.add({ k: 'tendril', x: u.x + m * 22, y: GY + u.y + (m > 0 ? 5 : -2), h: m > 0 ? 82 : 66, m, hit: t - .25, delay: .2, life: t + .35, kind });
    cheer(v, t - .05, kind, 12); tipsy(v, x, t, 26); v.add({ k: 'dome', x: o.cx, y: GY + 8, r: o.r + 16, a: .28, kind, delay: t - .1, life: .8 });
  },
  // เมเดีย: คัมภีร์ยักษ์กางข้างตัว มังกรเพลิงเลื้อยออกจากหน้ากระดาษ ขดรัดศัตรูทั้งกลุ่มขึ้นไปสองรอบ แล้วระเบิดเป็นไฟทั้งตัว
  grimoire(v, e, kind, t) {
    const x = Math.min(hitX(v), 400 + v.ox), c = KIND[kind], bx = e.x + 48, by = GY - 70; v.add({ k: 'tome', n: 'grimoire', x: bx, y: by, w: 104, delay: .02, life: t + .5, kind });
    v.add({ k: 'coil', x: bx + 10, y: by, cx: x, r: 88, hit: t - .1, delay: .1, life: t + .2, kind }); v.add({ k: 'sigil', x, y: GY + 8, r: 118, delay: .2, life: t + .3, kind });
    for (let i = 0; i < 9; i++) { const o = i - 4, d = Math.abs(o); v.add({ k: 'spike', n: 'flame', h: 1.7, x: x + o * 26, y: GY + 10 + i % 2 * 4, w: 74 - d * 11, m: i % 2 ? -1 : 1, delay: t + d * .035, life: .8 - d * .05, kind }); }
    v.add({ k: 'shock', x, y: GY + 8, r: 200, kind, delay: t, life: .5 }); v.add({ k: 'dome', x, y: GY + 6, r: 100, a: .4, kind, delay: t, life: .4 }); v.add({ k: 'lines', x, y: GY - 60, kind, delay: t, life: .28 }); potion(v, t, kind, 10);
    for (let i = 0; i < 28; i++) v.add({ k: 'dot', x: x + rnd(-80, 80), y: GY - rnd(0, 110), vx: rnd(-220, 220), vy: rnd(-220, 20), g: 260, delay: t, life: rnd(.5, .9), c: c[i % 3], r: 2 + i % 3 });
  },
  // โพรมีธีอุส: โซ่เพลิงเส้นใหญ่มัดศัตรูทั้งกลุ่ม พื้นแยกเป็นไฟ อินทรีเพลิงพุ่งขึ้นจากใต้ดินกระชากโซ่ขาด โล่เทพผุดหน้าเพื่อนทุกคน
  shackle(v, e, kind, t) {
    const x = Math.min(hitX(v), 400 + v.ox), c = KIND[kind]; chains(v, x, t, kind, 1.6, 124);
    v.add({ k: 'crack', x: x - 90, y: GY + 10, n: 18, delay: .2, life: t + .5, kind }); v.add({ k: 'soar', x: x - 36, y: GY + 10, w: 236, delay: t - .1, life: 1, kind });
    for (let i = 0; i < 7; i++) { const o = i - 3, d = Math.abs(o); v.add({ k: 'spike', n: 'flame', h: 1.5, x: x + o * 34, y: GY + 10 + i % 2 * 4, w: 58 - d * 9, m: i % 2 ? -1 : 1, delay: t + d * .04, life: .7 - d * .05, kind }); }
    v.add({ k: 'shock', x, y: GY + 8, r: 190, kind, delay: t, life: .5 }); v.add({ k: 'dome', x, y: GY + 6, r: 90, a: .35, kind, delay: t, life: .35 }); v.add({ k: 'lines', x, y: GY - 50, kind, delay: t, life: .28 });
    for (const u of team(v)) { v.add({ k: 'ward', n: 'titanshield', x: u.x + 28, y: GY + u.y + 8, w: 46, delay: t + rnd(0, .06), life: 1, kind }); v.add({ k: 'shock', x: u.x + 28, y: GY + u.y + 6, r: 34, delay: t, life: .5, kind }); }
    for (let i = 0; i < 24; i++) v.add({ k: 'dot', x: x + rnd(-60, 60), y: GY - rnd(0, 90), vx: rnd(-220, 220), vy: rnd(-300, -60), g: 440, delay: t, life: rnd(.5, .9), c: i % 4 ? c[i % 3] : '#b8622a', r: 2 + i % 3 });
  },
  // อคิลลีส: โล่ยักษ์ตั้งเป็นประตูน้ำวน อาชาคลื่นควบทะลักออกมาชนทั้งแถว แล้วหอกยักษ์พุ่งทะลุกลางโล่ (2 จังหวะตรงกับดาเมจ .5 .8)
  // ฮาเดส: ประตูยมโลกผุดขึ้นข้างตัว เซอร์เบอรัสสามหัวพุ่งออกมางับทุกตัวตามจังหวะดาเมจ มือวิญญาณฉุดขาศัตรูไว้
  underworld(v, e, kind, t) {
    const gx = e.x + 66, x = Math.max(gx + 96, Math.min(hitX(v), 400 + v.ox)), c = KIND[kind], at = Array.from({ length: e.n }, (_, i) => .5 + i * .3), s = .16;
    v.add({ k: 'hellgate', x: gx, y: GY + 8, w: 124, delay: .01, life: t + .5, kind }); v.add({ k: 'crack', x: gx - 40, y: GY + 10, n: 9, delay: .04, life: t + .3, kind }); hands(v, x, e.n, 4, .72, kind);
    v.add({ k: 'maul', x: gx, to: x, y: GY + 14, w: 236, at: at.map(q => q - s), delay: s, life: t - s + .45, kind });
    at.forEach((d, i) => { for (const m of [1, -1]) v.add({ k: 'claw', x: x + 34, y: GY - 40 + i % 2 * 10, r: i === e.n - 1 ? 60 : 38, s: m, a: .4, delay: d + (m < 0 ? .05 : 0), life: .2, kind }); for (let j = 0; j < 9; j++) v.add({ k: 'dot', x, y: GY - 46, vx: rnd(-140, 220), vy: rnd(-180, 40), g: 300, delay: d, life: rnd(.4, .7), c: j % 4 ? c[j % 3] : '#ffd24a', r: 2 + j % 3 }); });
    v.add({ k: 'dome', x, y: GY + 6, r: 110, a: .35, delay: t, life: .4, kind }); v.add({ k: 'lines', x, y: GY - 50, kind, delay: t, life: .28 }); v.add({ k: 'crack', x: x - 70, y: GY + 10, n: 14, delay: t, life: .8, kind });
  },
  aegis(v, e, kind, t) {
    const gx = e.x + 74, x = Math.max(gx + 90, Math.min(hitX(v), 400 + v.ox)), y = GY - 66, c = KIND[kind], len = .62, go = x + 250 - gx, mid = Math.min(.5, t - .2);
    v.add({ k: 'gate', x: gx, y, w: 158, hit: t, delay: .02, life: t + .45, kind });
    for (let i = 0; i < 16; i++) v.add({ k: 'suck', x: gx, y, a: rnd(-3.1, 3.1), d: rnd(70, 130), delay: rnd(0, .16), life: rnd(.16, .26), c: c[i % 3] });
    v.add({ k: 'stampede', x: gx, y: GY + 12, go, w: 196, delay: mid - (x - gx - 40) / go * len, life: len, kind }); v.add({ k: 'tide', x: gx, y: GY + 20, go: 420 + v.ox, h: 58, delay: .3, life: .8, kind });
    v.add({ k: 'shock', x, y: GY + 8, r: 160, kind, delay: mid, life: .45 }); v.add({ k: 'dome', x, y: GY + 6, r: 84, a: .3, delay: mid, life: .3, kind });
    for (let i = 0; i < 18; i++) v.add({ k: 'dot', x: x + rnd(-40, 40), y: GY - rnd(0, 30), vx: rnd(20, 260), vy: rnd(-240, -60), g: 420, delay: mid + rnd(0, .05), life: rnd(.4, .8), c: c[i % 3], r: 2 + i % 3 });
    v.add({ k: 'pierce', n: 'pelionspear', x: gx + 10, y: GY - 54, go: x + 80 - gx, w: 268, from: gx, hit: .2, delay: t - .2, life: .62, kind }); v.add({ k: 'lines', x, y: GY - 50, kind, delay: t, life: .28 });
    v.add({ k: 'cut', x, y: GY - 54, r: 200, h: 12, a: 0, delay: t, life: .4, kind }); v.add({ k: 'shock', x, y: GY + 8, r: 190, kind, delay: t, life: .5 }); v.add({ k: 'crack', x: x - 70, y: GY + 10, n: 14, delay: t, life: .8, kind });
    for (let i = 0; i < 20; i++) v.add({ k: 'dot', x: x + rnd(-10, 40), y: GY - 54 + rnd(-14, 14), vx: rnd(-60, 320), vy: rnd(-200, 40), g: 320, delay: t, life: rnd(.4, .8), c: i % 4 ? c[i % 3] : '#ffd24a', r: 2 + i % 3 });
  },
  // ไลคาออน: ฝูงหมาป่าเงาพุ่งกัดสลับซ้ายขวาทีละตัวตามจังหวะข่วน ตัวจ่าฝูงยักษ์กระโจนปิดท้าย
  claw(v, e, kind, t) {
    const q = first(v, e), n = Math.max(1, e.n - 1); for (let i = 0; i < n; i++) v.add({ k: 'pounce', x: q.x, y: GY + 4 + i % 3 * 5, d: i % 2 ? -1 : 1, w: 104 + i % 3 * 12, go: 170, h: 34 + i % 4 * 12, delay: .45 + i * .12 - .19, life: .38, kind });
    v.add({ k: 'pounce', x: q.x, y: GY + 12, d: 1, w: 236, go: 250, h: 46, boss: 1, delay: t - .24, life: .56, kind });
    for (const s of [1, -1]) v.add({ k: 'claw', x: q.x, y: q.y - 6, r: 88, s, a: .5, delay: t + (s < 0 ? .09 : 0), life: .5, kind }); v.add({ k: 'shock', x: q.x, y: GY + 6, r: 170, kind, delay: t, life: .5 }); v.add({ k: 'crack', x: q.x - 60, y: GY + 10, n: 12, delay: t, life: .7, kind });
  },
  eclipse(v, e, kind, t) { const q = first(v, e); v.add({ k: 'rift', x: q.x - 20, y: q.y - 6, r: 330, h: 24, a: -.32, delay: t, life: .95, kind }); v.add({ k: 'swing', w: 'scythe', x: q.x + 10, y: q.y - 66, s: .78, delay: t - .22, life: .8, kind }); slam(v, q.x, t, kind, 140); },
  firework(v, e, kind, t) { const l = [KIND.fire, KIND.petal, KIND.water, KIND.leaf, KIND.moon]; for (let i = 0; i < 6; i++) { const x = [350, 210, 440, 110, 300, 400][i], y = GY - [170, 185, 150, 165, 120, 90][i] - Math.min(50, v.top * .2), d = t + i * .13; v.add({ k: 'boom', x, y, r: i ? 78 : 120, s: i, c: l[i % 5], delay: d, life: .95 }); v.add({ k: 'boom', x, y, r: i ? 44 : 70, s: i + .2, c: l[(i + 1) % 5], delay: d + .05, life: .8 }); for (let j = 0; j < 9; j++) v.add({ k: 'dot', x: x + rnd(-50, 50), y: y + rnd(-10, 30), vx: rnd(-10, 10), vy: 40, g: 90, delay: d + .3, life: rnd(.6, 1), c: l[i % 5][j % 3], r: 2 }); } slam(v, hitX(v), t, kind, 140); },
  vines(v, e, kind, t) { v.add({ k: 'dome', x: e.x, y: GY + 6, r: 135, a: .35, kind, delay: t, life: .9 }); for (const u of team(v)) v.add({ k: 'pillar', x: u.x, y: GY + u.y, w: 16, delay: t, life: .7, kind }); for (let i = 0; i < 34; i++) v.add({ k: 'dot', x: e.x + rnd(-170, 170), y: GY - rnd(90, 210), vx: rnd(-25, 25), vy: rnd(25, 70), delay: rnd(.2, 1), life: rnd(.7, 1.1), c: KIND[kind][i % 3], r: 2 + i % 3 }); },
  bloom(v) { for (const u of team(v)) v.add({ k: 'pillar', x: u.x, y: GY + u.y, w: 13, delay: .42, life: .7, kind: 'petal' }); for (let i = 0; i < 60; i++) v.add({ k: 'petal', x: rnd(-v.ox, 480 + v.ox), y: rnd(-v.top * .5, GY - 40), vx: rnd(30, 90), vy: rnd(20, 70), delay: rnd(.2, 1), life: rnd(.8, 1.3) }); },
  song(v, e, kind) { const l = team(v), x = l.reduce((a, u) => a + u.x, 0) / l.length; for (let i = 0; i < 4; i++) v.add({ k: 'shock', x, y: GY + 4, r: 220, kind: i % 2 ? 'petal' : kind, delay: .35 + i * .2, life: .8 }); v.add({ k: 'dome', x, y: GY + 8, r: 170, a: .3, kind, delay: .45, life: 1 }); for (let i = 0; i < 30; i++) v.add({ k: i % 3 ? 'bubble' : 'note', x: x + rnd(-170, 170), y: GY - rnd(0, 60), vy: rnd(-120, -50), delay: rnd(.2, 1), life: 1.1, r: 2 + i % 9, c: KIND[i % 2 ? kind : 'petal'][0] }); },
  // เซเลเน่: ทะเลสาบจันทร์เปิดใต้เท้าทีม ปีกยักษ์คู่กางโอบจากด้านหลัง ดวงวิญญาณลอยขึ้นจากน้ำเข้าสู่เพื่อนแต่ละคน
  moonbeam(v, e, kind, t) {
    const l = v.g.units, x = l.reduce((a, u) => a + u.x, 0) / l.length, q = v.ult, c = KIND[kind], R = Math.max(110, Math.max(...l.map(u => Math.abs(u.x - x))) + 56);
    q.floor = (k, a) => {
      ground(k, 'moonpool', x, R * (1 - (1 - Math.min(1, q.t / .4)) ** 3), c[0], a, q.t * .5);
      const g = Math.min(1, Math.max(0, (q.t - .12) / (t - .08))), o = g < 1 ? 1 - (1 - g) ** 3 : 1, w = 196; for (const d of [1, -1]) { k.save(); k.translate(x, GY - 22); k.scale(d, 1); k.rotate(-1.15 * (1 - o) + sin(q.t * 3.2) * .035 * o); View.pic(k, 'wing', -8, 0, w, a * Math.min(1, g * 2.5) * .92, 0, .06, .86, .7 + .3 * o); k.restore(); }
    };
    for (const u of l) { const y = GY + u.y; for (let i = 0; i < 4; i++) { const s = i % 2 ? 1 : -1; v.add({ k: 'soul', x: u.x + s * rnd(26, 60), y: y + 10, tx: u.x, ty: y - 42, s, delay: .1 + i * .07, life: t + .12 - .1, kind }); } v.add({ k: 'shock', x: u.x, y, r: 48, delay: t, life: .6, kind }); v.add({ k: 'glow', x: u.x, y: y - 42, r: 40, a: .25, c: '#fff1b8', delay: t + .05, life: .5 }); v.add({ k: 'spark', x: u.x + rnd(-14, 14), y: y - rnd(50, 90), r: 9, delay: t + rnd(.05, .3), life: .4, c: '#fff' }); }
    for (let i = 0; i < 26; i++) v.add({ k: 'feather', x: x + rnd(-R, R), y: GY + rnd(-10, 14), vy: rnd(-95, -45), s: rnd(0, 6), delay: t + rnd(-.1, .6), life: 1.1, kind }); for (let i = 0; i < 3; i++) v.add({ k: 'shock', x, y: GY + 8, r: R * 1.1, kind, delay: .3 + i * .26, life: .8 });
  },
};
// เวลาที่ดาเมจก้อนหลัก/ก้อนสุดท้ายออก
const hitAt = e => ({ meteor: .46 + (e.n - 1) * .22, dance: .45 + (e.n - 1) * .12, claw: .45 + (e.n - 1) * .12, axes: .45 + (e.n - 1) * .14, crescent: .5 + (e.n - 1) * .25, aegis: .5 + (e.n - 1) * .3, underworld: .5 + (e.n - 1) * .3, shackle: .62, grimoire: .72, revel: .8, prism: .6, firmament: .66, rain: .3 + e.n * .09 })[e.look] || .5;
View.hitAt = hitAt;
View.awakeStart = function (v, e, q, kind) {
  const t = hitAt(e), care = CARE.includes(e.look); q.life = Math.max(1.75, t + .85); q.id = e.id; q.hit = t; q.stars = Array.from({ length: 46 }, () => [Math.random(), Math.random(), Math.random()]);
  const clean = View.clean(e.id); if (!clean) v.add({ k: 'aura', x: e.x, y: q.y, h: 130, w: 46, a: .2, kind, delay: .02, life: q.life - .25 });
  if (FINISH[e.look]) FINISH[e.look](v, e, kind, t);
  // หลายองค์ปล่อยพร้อมกันได้: วาบไม่ถี่กว่า .7 วินาที
  const at = v.t + t; if (!(at - v.flashAt < .7 && at >= v.flashAt)) { v.flashAt = at; v.add({ k: 'flash', kind: e.look === 'bloom' ? 'petal' : kind, a: care ? .3 : clean ? .28 : .55, delay: t, life: .28 }); }
  for (let i = 0; i < (clean ? 12 : 30); i++) v.add({ k: 'dot', x: rnd(-v.ox, 480 + v.ox), y: GY + rnd(-10, 14), vx: rnd(-12, 12), vy: rnd(-130, -45), delay: t + rnd(0, .4), life: rnd(.6, 1.1), c: KIND[kind][i % 3], r: 2 + i % 2 });
  return { t, v: care ? 3 : 12 };
};

// ---------- หลังตัวละคร
// ภาพคู่กายหลังตัวละคร แยกตามฮีโร่ (ตัวใหม่ที่ไม่มีในตารางใช้เงาของตัวเอง v.spirit)
// n = effects/<n>.webp, up = ลอยกลางอากาศสูงจากหัวเท่าไร (ไม่ใส่ = ผุดจากพื้น), m = ย่อภาพ, hide = ไม่วาดภาพ, dx = เยื้องจากตัว, c = สีแสง, clean = ท่าที่ภาพเยอะอยู่แล้ว ตัดวงเวทบนฟ้า เสาแสง และแสงรอบตัวออก (อ่านผ่าน View.clean), solo = เป็นดวงจันทร์เองแล้ว ไม่ต้องวาดดวงบนฟ้าซ้ำ
const SPIRIT = {
  suriyan: { n: 'lavadragon', dx: -62, c: '#c8321a', a: .3, solo: 1, clean: 1 }, tharawadi: { n: 'hippocampus', dx: -50, a: .35, solo: 1, clean: 1 }, chandra: { n: 'moon', up: 128, solo: 1 }, phana: { n: 'stag' }, orion: { n: 'bow', hide: 1, solo: 1, clean: 1 }, circe: { n: 'sunsigil', up: 126, m: .5, solo: 1, clean: 1 },
  pan: { n: 'treant' }, chloris: { n: 'flower', up: 118, c: '#ff8fc0' }, triton: { n: 'shark', up: 80 }, hestia: { n: 'brazier' }, thetis: { n: 'lyre', up: 122 }, nyx: { n: 'owl', up: 96 },
  hephaestus: { n: 'golem', dx: -88, a: .35, clean: 1 }, selene: { n: 'moonwing', up: 128, m: .52, solo: 1, c: '#fff1b8', clean: 1 }, lycaon: { n: 'wolf', m: .62, dx: -66, c: '#ff4f5c', a: .35, clean: 1 }, hypnos: { n: 'ram', up: 158, dx: -44 },
  eos: { n: 'sun', up: 140, c: '#ff8fc0' }, proteus: { n: 'dragon_back', dx: -6 }, atalanta: { n: 'bear', dx: 6, c: '#ffd24a' }, glaucus: { n: 'whale', dx: -84, a: .35, clean: 1 }, asteria: { n: 'astrolabe', up: 128, solo: 1, c: '#fff1b8' }, artemis: { n: 'spiritstag', hide: 1, solo: 1, clean: 1 }, achilles: { n: 'tideshield', hide: 1, solo: 1, clean: 1 }, prometheus: { n: 'fireeagle', hide: 1, solo: 1, clean: 1 }, medea: { n: 'grimoire', hide: 1, solo: 1, clean: 1 }, theia: { n: 'prism', hide: 1, solo: 1, clean: 1 }, heracles: { n: 'lionroar', hide: 1, solo: 1, clean: 1 }, dionysus: { n: 'vineleopard', hide: 1, solo: 1, clean: 1 }, atlas: { n: 'skytitan', hide: 1, solo: 1, clean: 1 }, hades: { n: 'hellgate', hide: 1, solo: 1, clean: 1 },
};
View.clean = id => !!(SPIRIT[id] && SPIRIT[id].clean);
const spirit = (v, k, q, S, g, a, c) => {
  const i = View.img['fx_' + S.n], fit = S.up ? 1 : (S.m || 1) * Math.min(1, (GY + v.top) / i.height), W = i.width * fit, H = i.height * fit, /* จอเตี้ย: ย่อให้เห็นทั้งตัว */ t = calm.matches ? 0 : q.t, hit = q.t > q.hit - .15 && q.t < q.hit + .3 ? 1.06 : 1, x = Math.max(q.x + (S.dx || 0), W * .4 - v.ox);
  if (S.up) { const y = q.y - S.up + sin(t * 3) * 3, m = S.m || 1; glow(k, S.c || c[1], x, y, W * .65 * g * m, a * .7); View.pic(k, S.n, x, y, W * g * hit * m, a, sin(t * 1.5) * .03); }
  else { glow(k, S.c || c[1], x, GY - H * .5, W * .65 * g, a * (S.a || .7)); View.pic(k, S.n, x, GY + 8 + (1 - g) * H * .4 + sin(t * 4) * 2, W * hit, a, 0, .5, 1); }
};
View.awakeBack = function (v, k, q, dt) {
  const f = q.t / q.life, a = env(f, .12, .22), c = KIND[q.kind], [top, mid, low] = REALM[q.kind] || REALM.moon, L = -10 - v.ox, W = v.w + 20, T = -v.top - 10, spin = calm.matches ? 0 : q.t, g = 1 - (1 - Math.min(1, q.t / .4)) ** 3;
  // ฟ้าเปลี่ยนเป็นแดนของธาตุ
  const sky = k.createLinearGradient(0, T, 0, GY); sky.addColorStop(0, top); sky.addColorStop(.65, mid); sky.addColorStop(1, low); k.globalAlpha = a * (q.cut ? .07 : .82); k.fillStyle = sky; k.fillRect(L, T, W, GY - T); k.globalAlpha = a * (q.cut ? .05 : .45); k.fillStyle = top; k.fillRect(L, GY, W, 52);
  // ดาว สะเก็ดไฟ ฟอง หรือใบไม้ ลอยเต็มฟ้า
  const wind = { fire: [14, -70], water: [0, -45], moon: [-10, 8], leaf: [80, 30] }[q.kind] || [0, 0], H = GY - T; for (const [i, j, s] of q.stars) { const x = L + (((i * W + wind[0] * spin * (1 + s)) % W) + W) % W, y = T + (((j * H + wind[1] * spin * (1 + s)) % H) + H) % H, r = 1 + (s * 3 | 0); k.globalAlpha = a * (.45 + .55 * Math.abs(sin(q.t * 5 + s * 9))); k.fillStyle = c[s > .6 ? 2 : 0]; k.fillRect(x | 0, y | 0, r, r); if (s > .82) { k.fillRect((x - 3) | 0, y + 1 | 0, 9, 1); k.fillRect(x + 1 | 0, (y - 3) | 0, 1, 9); } }
  // วงเวทยักษ์กลางฟ้า
  if (!View.clean(q.id)) {
  const cx = 240, cy = GY - 128 - Math.min(60, v.top * .25), R = 116 * g, n = SIDES[q.kind] || 6; glow(k, c[1], cx, cy, R * 1.6, a * .7);
  k.save(); k.translate(cx, cy); k.globalCompositeOperation = 'lighter'; k.globalAlpha = a * .6; k.strokeStyle = c[0]; k.lineWidth = 3; for (const r of [1, .9, .5]) { k.beginPath(); k.arc(0, 0, R * r, 0, 7); k.stroke(); }
  k.lineWidth = 2; for (const d of [1, -1]) { k.save(); k.rotate(spin * .9 * d); poly(k, Array.from({ length: n }, (_, i) => [cos(i * 2 * PI / n) * R * .9, sin(i * 2 * PI / n) * R * .9])); k.stroke(); k.restore(); }
  k.rotate(-spin * .5); k.fillStyle = c[2]; for (let i = 0; i < 24; i++) { k.rotate(PI / 12); k.fillRect(R * .93, -2, i % 3 ? 5 : 11, i % 3 ? 2 : 4); } k.restore();
  }
  q.top = () => { // วาดหลังดวงดาวใหญ่ ก่อนตัวละคร  q.floor = ภาพบนพื้นของท่านั้น (ตั้งใน FINISH)
    const S = SPIRIT[q.id], own = S && View.img['fx_' + S.n]; if (own && own.width) { q.solo = S.solo; if (!S.hide) spirit(v, k, q, S, g, a, c); }
    if (q.floor) q.floor(k, a); k.globalAlpha = 1; // ความโปร่งของดาวบนฟ้าค้างอยู่ ไม่คืนแล้วตัวละครจะโปร่งแสงตาม
    const u = v.g.units.find(u => u.id === q.id); if (u && !(own && own.width)) v.spirit(u, 2.3 * g, a * .55, c[0]);
  };
};
// ร่างเงายักษ์: ท่าเดียวกับฮีโร่ ย้อมสีธาตุ
P.spirit = function (u, s, a, col) {
  const k = this.c, [i, sx, sy, cell, foot] = this.frame(u); if (!i.width || s < .1) return;
  const o = this.off2 || (this.off2 = document.createElement('canvas')); if (o.width !== cell) o.width = o.height = cell; const z = o.getContext('2d'); z.globalCompositeOperation = 'copy'; z.drawImage(i, sx, sy, cell, cell, 0, 0, cell, cell); z.globalCompositeOperation = 'source-atop'; z.globalAlpha = .62; z.fillStyle = col; z.fillRect(0, 0, cell, cell); z.globalAlpha = 1;
  k.save(); k.imageSmoothingEnabled = false; k.globalAlpha = a; k.drawImage(o, u.x - 18 - cell / 2 * s, GY + 14 - foot * s, cell * s, cell * s); k.restore();
};

// ---------- โจมตีปกติแบบอเวค: ตัวตีใกล้มีเสี้ยวดาบและออร่า กระสุนมีหางแสง
P.awakeSwing = function (u, kind) { if (!View.level) return; const y = GY + u.y; this.add({ k: 'arc', x: u.x + 26, y: y - 42, go: 46, r: 46, a: u.combo ? .3 : -.25, life: .26, kind }); this.add({ k: 'aura', x: u.x, y, h: 78, w: 30, life: .34, kind }); u.combo = !u.combo; };
P.awakeShot = function (x, y, kind) { if (!View.level) return; const c = KIND[kind], k = this.c; glow(k, c[1], x, y, 36, .8); glow(k, c[0], x - 16, y, 26, .7, 12); if (Math.random() < .5) this.add({ k: 'spark', x: x - rnd(4, 20), y: y + rnd(-9, 9), r: 5, life: .25, c: c[2] }); };
})();
