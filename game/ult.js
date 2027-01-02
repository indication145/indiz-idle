// ภาพตอนใช้อัลติ: ฉากมืดลง วงเวทใต้เท้า รวมพลัง แล้วปล่อยท่าตาม look ของสกิล (ดาเมจออกที่ราววินาทีที่ .5)
// ต่อจาก view.js: ULT = ท่าของแต่ละ look, DRAW = วิธีวาดเอฟเฟกต์แต่ละชนิด
(function () {
'use strict';
const { DATA } = Core, { KIND } = View, GY = 228, P = View.prototype, PI = Math.PI, LIFE = 1.15;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const rnd = (a, b) => a + Math.random() * (b - a), sin = Math.sin, cos = Math.cos;

// แสงฟุ้ง: ไล่สีวงกลมวาดเก็บไว้ครั้งเดียวต่อสี แล้วซ้อนแบบบวกแสง
const glows = {};
const glowImg = c => glows[c] || (glows[c] = (() => { const o = document.createElement('canvas'); o.width = o.height = 64; const k = o.getContext('2d'), g = k.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, c); g.addColorStop(.35, c + '88'); g.addColorStop(1, c + '00'); k.fillStyle = g; k.fillRect(0, 0, 64, 64); return o; })());
const glow = (k, c, x, y, r, a = 1, ry = r) => { if (a <= 0 || r <= 0) return; const q = k.globalAlpha, op = k.globalCompositeOperation; k.globalAlpha = Math.min(1, a); k.globalCompositeOperation = 'lighter'; k.drawImage(glowImg(c), x - r, y - ry, r * 2, ry * 2); k.globalAlpha = q; k.globalCompositeOperation = op; };
View.glow = glow; // ฉากกาชา (summon.js) ใช้ด้วย
// เข้าเร็วออกช้า
const env = (f, i = .15, o = .4) => Math.min(1, f / i, (1 - f) / o);
// เสี้ยวพระจันทร์กว้าง w หันไปทางขวา
const crescent = (k, r, w) => { k.beginPath(); k.arc(0, 0, r, -PI / 2, PI / 2); k.ellipse(0, 0, Math.max(.1, r - w), r, 0, PI / 2, -PI / 2, true); k.fill(); };

const DRAW = {
  // ฝุ่นแสงวิ่งเข้าหาตัว
  suck(v, p, f, k) { const e = 1 - f * f, x = p.x + cos(p.a + f) * p.d * e, y = p.y + sin(p.a + f) * p.d * e * .8, s = f > .5 ? 3 : 2; k.fillStyle = p.c; k.fillRect(x | 0, y | 0, s, s); k.globalAlpha = .4; k.fillRect((x + cos(p.a + f) * 5) | 0, (y + sin(p.a + f) * 4) | 0, 2, 2); k.globalAlpha = 1; },
  glow(v, p, f, k) { glow(k, p.c, p.x, p.y, p.r * (.5 + .5 * Math.min(1, f * 5)), (1 - f) * (p.a || 1), (p.ry || p.r) * (.5 + .5 * Math.min(1, f * 5))); },
  // คลื่นกระแทกบนพื้น
  shock(v, p, f, k, c) { const e = 1 - (1 - f) ** 3; k.globalAlpha = 1 - f; for (const [w, q] of [[7, c[1]], [3, c[0]], [1, c[2]]]) { k.strokeStyle = q; k.lineWidth = w * (1 - f) + 1; k.beginPath(); k.ellipse(p.x, p.y, p.r * e, p.r * e * .24, 0, 0, 7); k.stroke(); } k.globalAlpha = 1; },
  // เสาแสงจากพื้นขึ้นฟ้า
  pillar(v, p, f, k, c) { const w = p.w * (1 - f * f), a = env(f, .12, .5); k.save(); k.globalCompositeOperation = 'lighter'; for (const [m, q, o] of [[1, c[1], .35], [.6, c[0], .45], [.25, c[2], .8]]) { k.globalAlpha = a * o; k.fillStyle = q; k.fillRect((p.x - w * m) | 0, -v.top, Math.max(1, w * m * 2 | 0), p.y + v.top); } k.restore(); glow(k, c[0], p.x, p.y, p.w * 2.6, a, p.w * .9); },
  // ประกายกากบาท
  spark(v, p, f, k) { const r = p.r * sin(f * PI); k.fillStyle = p.c; k.fillRect((p.x - r) | 0, p.y | 0, r * 2 | 0, 1); k.fillRect(p.x | 0, (p.y - r) | 0, 1, r * 2 | 0); k.fillRect((p.x - 1) | 0, (p.y - 1) | 0, 3, 3); },
  // เสี้ยวดาบพุ่งไปข้างหน้า
  arc(v, p, f, k, c) {
    const x = p.x + p.go * (1 - (1 - f) ** 2), a = env(f, .12, .45), r = p.r * (.75 + .25 * Math.min(1, f * 3));
    glow(k, c[1], x + r * .4, p.y, r * 1.5, a * .55);
    k.save(); k.translate(x, p.y); k.rotate(p.a || 0); if (p.n) { k.restore(); View.pic(k, p.n, x, p.y, r * 2, a * .3, (p.a || 0) - .7, .62, .5); View.pic(k, p.n, x + 12, p.y, r * 2, a, (p.a || 0) - .75, .62, .5); return; } k.globalAlpha = a; for (const [q, d, w] of [[c[1], 0, .62], [c[0], 3, .42], [c[2], 5, .2]]) { k.fillStyle = q; crescent(k, r - d, r * w * (1 - f * .5)); } k.restore();
  },
  // รอยฟันเส้นตรงคมยาว
  cut(v, p, f, k, c) {
    const r = p.r * Math.min(1, f * 5), h = (p.h || 9) * (1 - f) ** 1.5; glow(k, c[0], p.x, p.y, p.r * .7, (1 - f) * .5);
    k.save(); k.translate(p.x, p.y); k.rotate(p.a); k.globalAlpha = Math.min(1, (1 - f) * 2); for (const [q, m] of [[c[1], 1], [c[0], .65], [c[2], .3]]) { k.fillStyle = q; k.beginPath(); k.moveTo(-r, 0); k.lineTo(0, -h * m - .5); k.lineTo(r, 0); k.lineTo(0, h * m + .5); k.fill(); } k.restore();
  },
  // รอยกรงเล็บ 3 แฉกโค้งขนานกัน กรีดจากบนลงล่าง (s = ทิศซ้าย/ขวา)
  claw(v, p, f, k, c) {
    const g = Math.min(1, f * 4), h = 7 * (1 - f) ** 1.3 + .5, a = Math.min(1, (1 - f) * 2); glow(k, c[1], p.x, p.y, p.r * 1.1, (1 - f) * .6);
    k.save(); k.translate(p.x, p.y); k.scale(p.s, 1);
    if (c === KIND.moon) { const R = p.r * 1.15; k.beginPath(); k.rect(-R, -R, R * 2, R * 2 * g); k.clip(); View.pic(k, 'claws', 0, 0, R * 2, a, 0); }
    else { k.rotate(p.a); k.globalAlpha = a; for (let i = -1; i < 2; i++) { const r = p.r * (i ? .82 : 1), x = i * 19, y = -r + r * 2 * g, b = 22 * g; for (const [q, m] of [[c[1], 1], [c[0], .62], [c[2], .28]]) { k.fillStyle = q; k.beginPath(); k.moveTo(x, -r); k.quadraticCurveTo(x + b + h * m, (y - r) / 2, x, y); k.quadraticCurveTo(x + b - h * m, (y - r) / 2, x, -r); k.fill(); } } }
    k.restore();
  },
  // คลื่นยักษ์ม้วนตัว วาดเป็นแท่งพิกเซล 3 ชั้น
  tide(v, p, f, k, c) {
    const head = p.x + f * p.go, up = Math.min(1, f * 4) * Math.min(1, (1 - f) * 3), H = p.h * up, w = p.h * 2.1; if (up <= 0) return;
    glow(k, c[1], head - 40, p.y - H * .5, H * 1.3, .5 * up);
    k.save(); k.beginPath(); k.rect(head - 700, -v.top - 20, 1400, p.y + v.top + 20); k.clip(); // ผุดจากพื้น
    for (const [d, m, a] of [[w * .62, .72, .55], [0, 1, 1]]) View.pic(k, 'wave', head - d + 30, p.y + 6 + (1 - up) * p.h * m + sin(p.t * 9 + d) * 3, w * m, a, sin(p.t * 5 + d) * .03, .75, 1); k.restore();
    if (f < .85) for (let j = 0; j < 3; j++) v.add({ k: 'dot', x: head + rnd(-60, 30), y: p.y - H * rnd(.4, 1), vx: rnd(10, 90), vy: rnd(-90, -10), g: 260, life: .45, c: c[j ? 2 : 0], r: 2 + j % 2 });
  },
  // ดาวตก
  comet(v, p, f, k, c) {
    const e = f * f * .4 + f * .6, dx = .5, L = 210, x = p.x - (1 - e) * L * dx, y = p.y - 8 - (1 - e) * L;
    if (c === KIND.moon) { glow(k, c[0], x, y, 44, .8); View.pic(k, 'meteor_s', x, y, 0, 1, .3, .74, .72); }
    else {
    k.save(); k.globalCompositeOperation = 'lighter'; for (const [q, w, l, a] of [[c[1], 13, 120, .55], [c[0], 8, 84, .7], [c[2], 4, 50, .9]]) { k.globalAlpha = a; k.fillStyle = q; k.beginPath(); k.moveTo(x - w, y); k.lineTo(x + w, y); k.lineTo(x - l * dx, y - l); k.fill(); } k.restore();
    glow(k, c[0], x, y, 30, .9); for (const [q, r] of [[c[1], 10], [c[0], 8], [c[2], 5]]) { k.fillStyle = q; k.beginPath(); k.arc(x, y, r, 0, 7); k.fill(); }
    }
    v.add({ k: 'dot', x: x + rnd(-6, 6), y: y - rnd(4, 20), vx: rnd(-20, 10), vy: -20, life: .35, c: c[Math.random() * 3 | 0], r: 2 });
  },
  // ลูกธนูแสง
  arrow(v, p, f, k, c) {
    const x = p.x - (1 - f) * p.dx, y = p.y - (1 - f) * p.dy, a = Math.atan2(p.dy, p.dx); k.save(); k.translate(x, y); k.rotate(a);
    if (c === KIND.leaf) { k.globalAlpha = .5; k.fillStyle = c[1]; k.fillRect(-88, -3, 60, 6); k.globalAlpha = .8; k.fillStyle = c[0]; k.fillRect(-76, -1, 40, 2); k.restore(); View.pic(k, 'arrow_s', x, y, 0, 1, a - PI / 2, .5, 1); return; }
    k.globalAlpha = .5; k.fillStyle = c[1]; k.fillRect(-52, -2, 40, 4); k.globalAlpha = .8; k.fillStyle = c[0]; k.fillRect(-34, -1, 26, 2); k.globalAlpha = 1; k.fillStyle = c[2]; k.fillRect(-14, -1, 14, 2); k.beginPath(); k.moveTo(3, 0); k.lineTo(-5, -4); k.lineTo(-5, 4); k.fill(); k.restore();
  },
  // เถาวัลย์ยักษ์มีใบ
  vineBig(v, p, f, k, c) {
    const g = Math.min(1, f * 5) * (f > .8 ? (1 - f) * 5 : 1), W = p.h; glow(k, c[1], p.x, p.y - W * .6, W * .8, g * .4);
    k.save(); k.beginPath(); k.rect(p.x - W, p.y - W * 2, W * 2, W * 2); k.clip(); k.translate(p.x, 0); k.scale(p.m || 1, 1); View.pic(k, 'vine', 0, p.y + 3 + (1 - g) * W * 1.5, W, 1, sin(p.t * 3 + p.s) * .03, .5, 1); k.restore();
  },
  // ดอกไม้บานบนพื้น
  flower(v, p, f, k, c) {
    const g = Math.min(1, f * 4), a = env(f, .1, .35), w = p.r * 2.1 * g * (1 + sin(p.t * 6) * .03); glow(k, c[0], p.x, p.y - 6, p.r * 1.6 * g, a * .7, p.r * .9 * g); View.pic(k, 'blossom', p.x, p.y + 11, w, a, 0, .5, 1);
  },
  // เส้นโน้ตโบกสะบัดผ่านทั้งทีม
  staff(v, p, f, k, c) {
    const a = env(f, .15, .35), w = p.w * Math.min(1, f * 2.6); k.globalAlpha = a; for (let l = 0; l < 5; l++) { k.fillStyle = c[l % 2 ? 0 : 2]; for (let x = 0; x < w; x += 4) k.fillRect((p.x + x) | 0, (p.y + l * 8 + sin(x * .035 - p.t * 6) * 13) | 0, 4, l === 2 ? 2 : 1); }
    for (let i = 0; i < 6; i++) { const x = (p.t * 90 + i * p.w / 6) % p.w; if (x < w) v.note(p.x + x, p.y + 14 + (i % 3 - 1) * 9 + sin(x * .035 - p.t * 6) * 13, c[i % 2 ? 0 : 2]); } k.globalAlpha = 1;
  },
  // เสาลาวา
  geyser(v, p, f, k, c) {
    const h = p.h * sin(Math.min(1, f * 1.6) * PI * .78) * (f > .7 ? (1 - f) / .3 : 1); if (h < 1) return; glow(k, c[1], p.x, p.y - h * .45, 34, .7, h * .8 + 10);
    if (c === KIND.fire) { const H = p.h * 1.35, W = H * .5; k.save(); k.beginPath(); k.rect(p.x - W, p.y - H * 2, W * 2, H * 2 + 4); k.clip(); View.pic(k, 'flame', p.x + sin(p.t * 24 + p.x) * 1.5, p.y + 5 + (1 - h / p.h) * H, W * (1 + sin(p.t * 19 + p.x) * .06), 1, 0, .5, 1); k.restore(); return; }
    for (const [q, w, m] of [['#8a2413', 11, 1], [c[1], 9, .94], [c[0], 5, .8], [c[2], 2, .6]]) { k.fillStyle = q; for (let j = 0; j < h * m; j += 4) { const e = w * (1 - j / h * .55) + sin(j * .3 + p.t * 22 + p.x) * 1.5, o = sin(j * .12 + p.t * 16 + p.x) * 2; k.fillRect((p.x - e + o) | 0, (p.y - j - 4) | 0, e * 2 | 0, 4); } }
  },
  // รอยแยกบนพื้น
  crack(v, p, f, k, c) { const n = p.n * Math.min(1, f * 5) | 0, a = Math.min(1, (1 - f) * 2.5); glow(k, c[1], p.x + p.n * 5, p.y, p.n * 7, a * .5, 22); k.globalAlpha = a; for (let i = 0; i < n; i++) { const y = p.y + ((i * 7) % 5 - 2) * 2 | 0, x = p.x + i * 10 | 0; k.fillStyle = '#3a120e'; k.fillRect(x - 1, y - 3, 12, 8); k.fillStyle = c[1]; k.fillRect(x, y - 1, 11, 4); k.fillStyle = c[0]; k.fillRect(x + 1, y, 8, 2); } k.globalAlpha = 1; },
  // พลุ: ลูกไฟแตกเป็นวง
  boom(v, p, f, k) {
    const e = 1 - (1 - f) ** 3, R = p.r * e; glow(k, p.c[0], p.x, p.y, p.r * 1.1, (1 - f) * .8); View.pic(k, 'burst', p.x, p.y, R * 1.9, (1 - f) * 1.5, p.s); k.globalAlpha = Math.min(1, (1 - f) * 2);
    for (let i = 0; i < 24; i++) { const a = i * PI / 12 + p.s, r = R * (i % 2 ? 1 : .62), d = f * f * 16; for (let j = 0; j < 4; j++) { const q = r * (1 - j * .1 * (1 - f)); k.fillStyle = p.c[j ? (j > 1 ? 1 : 0) : 2]; const s = j ? 2 : 3; k.fillRect((p.x + cos(a) * q) | 0, (p.y + sin(a) * q + d) | 0, s, s); } } k.globalAlpha = 1;
  },
  // ลำแสงจันทร์
  moonray(v, p, f, k, c) { const a = env(f, .2, .4), w = p.w * Math.min(1, f * 5); k.save(); k.globalCompositeOperation = 'lighter'; for (const [m, q, o] of [[1, c[1], .22], [.7, c[0], .16], [.35, c[2], .2]]) { k.globalAlpha = a * o; k.fillStyle = q; k.beginPath(); k.moveTo(p.x - w * m * .45 + 26, -v.top); k.lineTo(p.x + w * m * .45 + 26, -v.top); k.lineTo(p.x + w * m, p.y); k.lineTo(p.x - w * m, p.y); k.fill(); } k.restore(); glow(k, c[2], p.x, p.y, w * 1.5, a * .5, w * .5); },
  // กลุ่มดาวนายพราน: ดาวผุดทีละดวงแล้วลากเส้นต่อกัน
  constel(v, p, f, k, c) {
    const a = env(f, .12, .3), s = p.r, S = [[-.62, -.8], [.5, -.72], [-.3, .06], [0, -.02], [.3, -.1], [-.5, .82], [.66, .76], [-.02, -1.12]], L = [[0, 7], [7, 1], [0, 2], [1, 4], [2, 3], [3, 4], [2, 5], [4, 6], [5, 6]];
    glow(k, c[1], p.x, p.y, s * 1.7, a * .55); k.save(); k.globalAlpha = a; k.lineWidth = 2; k.strokeStyle = c[0]; L.forEach(([i, j], n) => { const g = Math.max(0, Math.min(1, f * 7 - n * .22)); if (!g) return; const [x, y] = S[i], [X, Y] = S[j]; k.beginPath(); k.moveTo(p.x + x * s, p.y + y * s); k.lineTo(p.x + (x + (X - x) * g) * s, p.y + (y + (Y - y) * g) * s); k.stroke(); });
    S.forEach(([x, y], n) => { if (f * 9 < n * .25) return; const r = (n < 2 || n === 5 || n === 6 ? 5 : 3) + sin(p.t * 12 + n) * 1; const X = p.x + x * s | 0, Y = p.y + y * s | 0; glow(k, c[0], X, Y, r * 2.4, a * .8); k.globalAlpha = a; k.fillStyle = c[2]; k.fillRect(X - r * 2, Y, r * 4 + 1, 1); k.fillRect(X, Y - r * 2, 1, r * 4 + 1); k.fillRect(X - 2, Y - 2, 5, 5); }); k.restore();
  },
  // ศรแสงพุ่งทะลุแถวศัตรูแนวนอน ทิ้งหางยาว (p.w = ความหนา)
  lance(v, p, f, k, c) {
    const e = Math.min(1, f * 2.4), x = p.x + p.go * e, l = Math.min(p.go * e, 260), a = f < .42 ? 1 : (1 - f) / .58, w = p.w; k.save(); k.globalCompositeOperation = 'lighter';
    for (const [q, m, o] of [[c[1], 1, .55], [c[0], .55, .75], [c[2], .2, 1]]) { k.globalAlpha = a * o; k.fillStyle = q; k.beginPath(); k.moveTo(x - l, p.y); k.lineTo(x - w * 2, p.y - w * m); k.lineTo(x - w * 3, p.y - w * m * 2.1); k.lineTo(x + w * 2.4 * m, p.y); k.lineTo(x - w * 3, p.y + w * m * 2.1); k.lineTo(x - w * 2, p.y + w * m); k.fill(); } k.restore(); glow(k, c[0], x - w, p.y, w * 5, a * .8);
    if (f < .42) for (let i = 0; i < 2; i++) v.add({ k: 'dot', x: x - rnd(0, 40), y: p.y + rnd(-w, w), vx: rnd(-90, -10), vy: rnd(-50, 50), life: .4, c: c[i * 2], r: 2 + i });
  },
  // ดาวตก: ภาพ star ร่วงเฉียงจากซ้ายบน ถึงพื้นตอนจบ (s = ขนาด, w = ชื่อภาพ)
  fallstar(v, p, f, k, c) { const e = f * f, L = p.L || 230, x = p.x - (1 - e) * L * .55, y = p.y - (1 - e) * L, s = p.s || 1; glow(k, c[0], x, y, 40 * s, .8); View.pic(k, p.w, x, y, 0, Math.min(1, f * 6), 0, .74, .74, s); if (Math.random() < .5) v.add({ k: 'dot', x: x + rnd(-8, 4), y: y - rnd(0, 20), vx: rnd(-30, 5), vy: -20, life: .45, c: c[Math.random() * 3 | 0], r: 2 }); },
  // ลำแสงสะท้อนเป็นเส้นหักผ่านจุดใน p.l ทีละช่วง ถึงจุดสุดท้ายที่ p.hit (w = ความหนา)
  ray(v, p, f, k, c) {
    const L = p.l, n = L.length - 1, g = Math.min(1, p.t / p.hit) * n, a = Math.min(1, (p.life - p.t) * 4), i = Math.min(n - 1, g | 0), u = Math.min(1, g - i), X = L[i][0] + (L[i + 1][0] - L[i][0]) * u, Y = L[i][1] + (L[i + 1][1] - L[i][1]) * u, w = p.w * (1 + sin(p.t * 40) * .12);
    k.save(); k.globalCompositeOperation = 'lighter'; k.lineJoin = k.lineCap = 'round'; for (const [q, m, o] of [[c[1], 2.6, .22], ['#ffd24a', 1.3, .6], ['#fffbe6', .55, 1]]) { k.globalAlpha = a * o; k.strokeStyle = q; k.lineWidth = w * m; k.beginPath(); k.moveTo(L[0][0], L[0][1]); for (let j = 1; j <= i; j++) k.lineTo(L[j][0], L[j][1]); k.lineTo(X, Y); k.stroke(); } k.restore();
    if (g < n) glow(k, '#fff3b0', X, Y, w * 4.5, a * .8); if (g < n) for (let j = 0; j < 2; j++) v.add({ k: 'dot', x: X, y: Y, vx: rnd(-70, 70), vy: rnd(-70, 50), g: 160, life: .4, c: c[j * 2], r: 2 + j });
  },
  // กระจกทองลอย: ผุดขึ้นก่อนลำแสงมาถึง แล้ววาบตอนโดนแสงที่ p.hit
  glass(v, p, f, k, c) { const g = 1 - (1 - Math.min(1, p.t / .16)) ** 3, a = Math.min(1, p.t * 9, (p.life - p.t) * 4), h = p.t > p.hit ? Math.max(0, 1 - (p.t - p.hit) / .35) : 0, y = p.y - 6 * g + 6 + sin(p.t * 5 + p.x) * 1.5; glow(k, c[0], p.x, y, p.w * (.75 + h * .6), a * (.3 + h * .35)); View.pic(k, p.n, p.x, y, p.w * g * (1 + h * .16), a, sin(p.t * 4 + p.x) * .1); },
  // นาฬิกาแสงบนพื้นรอบเพื่อน: 12 ขีดติดทีละขีด เข็มกวาดเร็วครบรอบ = คูลดาวน์ลดลง
  dial(v, p, f, k, c) {
    const g = 1 - (1 - Math.min(1, p.t / .2)) ** 3, a = env(f, .12, .35), r = p.r * g, s = calm.matches ? 1 : Math.min(1, p.t / p.spin), h = s * PI * 2 * (p.n || 1) - PI / 2; glow(k, c[1], p.x, p.y, r * 1.5, a * .5, r * .5);
    k.save(); k.translate(p.x, p.y); k.scale(1, .32); k.globalAlpha = a; for (const [q, w, R] of [['#5a2410', 5, 1], ['#ffd24a', 3, 1], ['#fff3b0', 1, .78]]) { k.strokeStyle = q; k.lineWidth = w; k.beginPath(); k.arc(0, 0, r * R, 0, 7); k.stroke(); }
    k.globalAlpha = a * .35; k.fillStyle = c[0]; k.beginPath(); k.moveTo(0, 0); k.arc(0, 0, r * .76, -PI / 2, Math.min(h, PI * 1.5)); k.fill(); k.globalAlpha = a;
    for (let i = 0; i < 12; i++) { const b = i * PI / 6 - PI / 2, on = s * 12 * (p.n || 1) >= i; k.strokeStyle = on ? '#fffbe6' : '#b07a2a'; k.lineWidth = i % 3 ? 3 : 5; k.beginPath(); k.moveTo(cos(b) * r * .84, sin(b) * r * .84); k.lineTo(cos(b) * r * .97, sin(b) * r * .97); k.stroke(); }
    k.strokeStyle = '#fffbe6'; k.lineWidth = 4; k.beginPath(); k.moveTo(0, 0); k.lineTo(cos(h) * r * .74, sin(h) * r * .74); k.stroke(); k.restore();
  },
  // เส้นแสงสีโค้งจากปริซึมไปหาเพื่อน (cx, cy = จุดดัดโค้ง, hue = สี 3 ระดับ)
  hue(v, p, f, k) {
    const e = Math.min(1, p.t / p.hit), s = e * e * (3 - 2 * e), tail = Math.max(0, (p.t - p.hit) / (p.life - p.hit)), at = u => { const q = 1 - u; return [q * q * p.x + 2 * q * u * p.cx + u * u * p.tx, q * q * p.y + 2 * q * u * p.cy + u * u * p.ty]; }, N = 26, h = p.hue;
    k.save(); k.lineCap = 'round'; for (const [q, w, o] of [[h[1], 11, .45], [h[0], 6, 1], [h[2], 2, 1]]) { k.strokeStyle = q; k.lineWidth = w * (1 - tail * .7); k.globalAlpha = o * (1 - tail); k.beginPath(); for (let i = 0; i <= N; i++) { const [x, y] = at(tail + (s - tail) * i / N); k[i ? 'lineTo' : 'moveTo'](x, y); } k.stroke(); } k.restore();
    const [x, y] = at(s); glow(k, h[0], x, y, 17, (1 - tail) * .7); if (e < 1 && Math.random() < .3) v.add({ k: 'dot', x: x + rnd(-4, 4), y: y + rnd(-4, 4), vx: rnd(-25, 25), vy: rnd(-30, 20), life: .45, c: h[Math.random() * 3 | 0], r: 2 + (Math.random() * 2 | 0) });
  },
  // แสงรุ่งอรุณ: ครึ่งดวงอาทิตย์โผล่จากพื้น แผ่ลำแสงเป็นพัด
  // หัวราชสีห์เงาคำราม: ลอยขึ้นหลังตัว อ้าปากโตขึ้นที่ p.hit แล้วจางไปข้างหน้า (n = ภาพ w = กว้าง)  up = ผุดจากพื้น ส่วนใต้พื้นมองไม่เห็น
  roar(v, p, f, k, c) {
    const g = 1 - (1 - Math.min(1, p.t / .2)) ** 3, h = Math.max(0, 1 - Math.abs(p.t - p.hit) / .2), a = Math.min(1, p.t * 8, (p.life - p.t) * 3.5) * (p.a || 1), s = (.72 + .28 * g) * (1 + h * .14), o = calm.matches ? 0 : sin(p.t * 70) * h * 2.5, y = p.y + (p.up || 0) * (1 - g);
    k.save(); if (p.up) { k.beginPath(); k.rect(-v.ox - 20, -v.top - 20, 1600, GY + 10 + v.top + 20); k.clip(); } glow(k, c[1], p.x, y, p.w * .6 * s, a * .5); if (h > .3) View.pic(k, p.n, p.x - 7, y, p.w, a * .3, 0, .5, .5, s * 1.08); View.pic(k, p.n, p.x + o + Math.max(0, p.t - p.hit) * 40, y + o * .5, p.w, a, 0, .5, .5, s); k.restore();
  },
  // คลื่นเสียงโค้ง ))) พุ่งแนวนอนจากปากสิงโตไปหาศัตรู
  howl(v, p, f, k, c) { const e = f * (2 - f), x = p.x + p.go * e, y = p.y + (p.ty - p.y) * e, r = p.r * (.35 + .65 * e), a = Math.min(1, f * 8, (1 - f) * 2.6); k.save(); k.globalCompositeOperation = 'lighter'; k.lineCap = 'round'; for (const [w, q, o] of [[9, c[1], .35], [4, c[0], .75], [1.6, c[2], 1]]) { k.globalAlpha = a * o; k.strokeStyle = q; k.lineWidth = w * (1 - f * .5); k.beginPath(); k.ellipse(x - r * .55, y, r * .55, r, 0, -1.05, 1.05); k.stroke(); } k.restore(); },
  // ใบมะกอกปลิวหมุน
  olive(v, p, f, k, c) { const x = p.x0 + p.vx * p.t, y = p.y + sin(p.t * 9 + p.s) * 7 + (p.vy || 0) * p.t; k.save(); k.globalAlpha = Math.min(1, f * 8, (1 - f) * 3); k.translate(x, y); k.rotate(p.t * 7 + p.s); k.fillStyle = '#2c5a2c'; k.beginPath(); k.ellipse(0, 0, p.r + 1, p.r * .42 + 1, 0, 0, 7); k.fill(); k.fillStyle = p.s % 2 > 1 ? '#7cc04a' : '#b8d86a'; k.beginPath(); k.ellipse(0, 0, p.r, p.r * .42, 0, 0, 7); k.fill(); k.fillStyle = '#f4ffd0'; k.fillRect(-p.r * .7, 0, p.r * 1.4, 1); k.restore(); },
  sunrise(v, p, f, k, c) {
    const a = env(f, .2, .35) * (p.a || .8), r = p.r * Math.min(1, f * 3), R = r * 4.2, s = calm.matches ? 0 : p.t * .35; glow(k, c[1], p.x, p.y, r * 3.2, a * .55); glow(k, KIND.petal[0], p.x, p.y - r, r * 2.4, a * .3);
    k.save(); k.translate(p.x, p.y); k.beginPath(); k.rect(-R, -R, R * 2, R); k.clip(); k.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 18; i++) { const g = i * PI / 9 + s, w = i % 2 ? .05 : .085; k.globalAlpha = a * (i % 2 ? .2 : .3); k.fillStyle = i % 3 ? c[0] : KIND.petal[0]; k.beginPath(); k.moveTo(0, 0); k.lineTo(cos(g - w) * R, sin(g - w) * R); k.lineTo(cos(g + w) * R, sin(g + w) * R); k.fill(); }
    for (const [q, m, o] of [[c[1], 1, .35], [c[0], .8, .4], [c[2], .55, .5]]) { k.globalAlpha = a * o; k.fillStyle = q; k.beginPath(); k.arc(0, 0, r * m, 0, 7); k.fill(); } k.restore();
  },
  // มังกรน้ำเลื้อยเป็นคลื่นไปหาเป้า หัวนำ ลำตัวตาม (go = ระยะ, h = ความสูงคลื่น, r = ความอ้วน)
  serpent(v, p, f, k, c) {
    const E = u => { u = Math.max(0, Math.min(1, u * 1.9)); return u * u * (3 - 2 * u); }, big = p.r >= 30, at = u => [p.x + p.go * u, p.y - sin(u * PI) * p.h - sin(u * 13 - p.t * 7) * p.r * .5 * (1 - u * .4)], e = E(f), a = Math.min(1, f * 8, (1 - f) * 3.2), [x, y] = at(e), w = p.r * 9.5;
    glow(k, c[1], x - w * .3, y, w * .6, a * .7);
    for (const [d, o] of big ? [[.05, .18], [.025, .32], [0, 1]] : [[.04, .25], [0, 1]]) { const u = E(f - d), [X, Y] = at(u), [X2, Y2] = at(u + .02); View.pic(k, big ? 'dragon' : 'dragon_s', X, Y, w, a * o, Math.max(-.5, Math.min(.5, Math.atan2(Y2 - Y, X2 - X) * .45)), .86, .22); }
    if (f < .7) for (let i = 0; i < (big ? 4 : 2); i++) v.add({ k: 'dot', x: x - rnd(.2, .95) * w, y: y + rnd(0, .6) * w, vx: rnd(-60, 20), vy: rnd(-90, 10), g: 260, life: .5, c: c[i % 3], r: 2 + i % 2 });
  },
  // ขวานสองคมหมุนขว้างไปแล้วย้อนกลับ
  axe(v, p, f, k, c) {
    const e = sin(Math.min(1, f) * PI), x = p.x + p.go * e, y = p.y + sin(f * PI * 2) * p.dy, a = Math.min(1, f * 8, (1 - f) * 6), r = p.r, g = (calm.matches ? f * 6 : p.t * 24) * (p.s || 1); glow(k, c[0], x, y, r * 1.9, a * .8);
    k.save(); k.translate(x, y); k.globalAlpha = a * .5; k.lineWidth = r * .22; k.strokeStyle = c[0]; for (const o of [0, PI]) { k.beginPath(); k.arc(0, 0, r * .92, g + o - 1.9 * (p.s || 1), g + o, (p.s || 1) < 0); k.stroke(); }
    k.restore(); View.pic(k, 'axe_s', x, y, r * 1.6, a, g, .5, .62); if (Math.random() < .7) v.add({ k: 'dot', x, y, vx: rnd(-60, 60), vy: rnd(-60, 30), g: 80, life: .5, c: c[Math.random() * 3 | 0], r: 3 });
  },
  // ดาบจันทร์เสี้ยวโคจรเป็นวงรีรอบเป้า (x0,y0 = จุดขว้าง, r = รัศมี, a = มุมเริ่ม, n = กี่รอบ, w = ขนาดดาบ) พุ่งออกจากมือแล้วเข้าวงโคจร ด้านไกลเล็กและจางกว่า
  // โล่พุ่งไปชนเป้า (ถึงที่ p.hit) เด้งแล้วจาง หน้าโล่หันเฉียงไปทางศัตรู
  bash(v, p, f, k, c) {
    const u = Math.min(1, p.t / p.hit), e = u * u * u, late = Math.max(0, (p.t - p.hit) / (p.life - p.hit)), a = Math.min(1, p.t * 9) * (1 - late * late), s = .55 + .45 * Math.min(1, u * 2) + (late ? .18 * sin(Math.min(1, late * 2) * PI) : 0);
    for (let i = 3; i >= 0; i--) { const q = Math.max(0, e - i * .07), x = p.x + p.go * q - late * 16; if (!i) glow(k, c[0], x, p.y, p.w * .8, a * .5); k.save(); k.translate(x, p.y); k.scale(.66, 1); View.pic(k, p.n, 0, 0, p.w, a * (i ? .26 - i * .06 : 1), 0, .5, .5, s); k.restore(); }
    if (u < 1) for (let i = 0; i < 2; i++) v.add({ k: 'dot', x: p.x + p.go * e - rnd(10, 40), y: p.y + rnd(-34, 34), vx: rnd(-90, -10), vy: rnd(-40, 30), g: 120, life: .4, c: c[i * 2], r: 2 + i });
  },
  // คัมภีร์กางลอยข้างตัว: ผุดขึ้น ลอยขึ้นลง แล้วจาง
  tome(v, p, f, k, c) { const g = 1 - (1 - Math.min(1, p.t / .16)) ** 3, a = Math.min(1, p.t * 9, (p.life - p.t) * 5), y = p.y + sin(p.t * 7) * 3; glow(k, c[1], p.x, y, p.w * .8, a * .6); View.pic(k, p.n, p.x, y, p.w, a, sin(p.t * 5) * .05, .5, .5, .4 + .6 * g); if (p.t < p.life - .3) v.add({ k: 'dot', x: p.x + rnd(-p.w * .35, p.w * .35), y: y - p.w * .2, vx: rnd(-20, 30), vy: rnd(-90, -40), life: .4, c: c[Math.random() * 3 | 0], r: 2 }); },
  // สายน้ำองุ่น: ไหลจากจอก (x, y) อ้อมไปท้ายทีมที่ p.a แล้วพลิ้วผ่านเพื่อนทุกคนไปถึง p.b
  stream(v, p, f, k) {
    const N = 64, s = Math.min(1.5, p.t / p.hit * 1.1), a = Math.min(1, p.t * 12, (p.life - p.t) * 4);
    const at = u => { if (u < .28) { const q = u / .28; return [p.x + (p.a - p.x) * q, p.y + (GY - 44 - p.y) * q - sin(q * PI) * 34]; } const q = (u - .28) / .72; return [p.a + (p.b - p.a) * q, GY - 44 + sin(q * PI * 5) * 24]; };
    const L = []; for (let i = 0; i <= N; i++) { const u = s - (N - i) / N * .7; if (u >= 0 && u <= 1) L.push([...at(u), sin(i / N * PI)]); } if (L.length < 2) return;
    k.save(); for (const [col, d] of [[WINE[1], 3], [WINE[0], 0], [WINE[2], -4]]) { k.globalAlpha = a * (d > 0 ? .75 : 1); k.fillStyle = col; for (const [x, y, w] of L) { const r = 2 + 7 * w + d; if (r > .5) { k.beginPath(); k.arc(x, y - (d < 0 ? 2 : 0), r, 0, 7); k.fill(); } } } k.restore();
    const m = L[L.length - 1]; for (let i = 0; i < 2; i++) v.add({ k: 'dot', x: m[0], y: m[1], vx: rnd(-40, 40), vy: rnd(-70, 10), g: 160, life: .45, c: WINE[i * 2], r: 2 + i });
  },
  // เถาองุ่นงอกขึ้นข้างเพื่อน ออกพวงองุ่นที่ปลาย แล้วแตกเป็นละอองที่ p.hit
  tendril(v, p, f, k) {
    const g = 1 - (1 - Math.min(1, p.t / (p.hit * .85))) ** 2, a = Math.min(1, (p.life - p.t) * 3), n = 22, m = n * g | 0, at = i => [p.x + sin(i * .5 + p.m) * (3 + i * .35) * p.m, p.y - i * p.h / n]; k.save(); k.globalAlpha = a;
    for (const [c, w] of [['#24501c', 5], ['#6aa83a', 2]]) { k.strokeStyle = c; k.lineWidth = w; k.beginPath(); for (let i = 0; i <= m; i++) k[i ? 'lineTo' : 'moveTo'](...at(i)); k.stroke(); }
    for (let i = 3; i < m; i += 4) { const [x, y] = at(i), d = i % 8 < 4 ? 1 : -1; k.fillStyle = '#24501c'; k.beginPath(); k.ellipse(x + d * 6, y - 2, 7, 5, d * -.5, 0, 7); k.fill(); k.fillStyle = '#8fd04c'; k.beginPath(); k.ellipse(x + d * 6, y - 3, 5, 3, d * -.5, 0, 7); k.fill(); } k.restore();
    const [x, y] = at(m); if (p.t < p.hit) View.pic(k, 'grapes', x, y, 8 + 20 * g, a, sin(p.t * 9) * .12, .5, .1);
    else if (!p.pop) { p.pop = 1; for (let i = 0; i < 10; i++) v.add({ k: 'dot', x, y: y + 10, vx: rnd(-80, 80), vy: rnd(-90, 20), g: 200, life: rnd(.4, .7), c: WINE[i % 3], r: 2 + i % 3 }); }
  },
  // ลูกโลกดวงดาวลอยจากบ่า (x, y) ขึ้นไปยอดโดม (tx, ty) ถึงตอน p.hit แล้วเปล่งแสง
  lift(v, p, f, k, c) { const u = Math.min(1, p.t / p.hit), s = u * u * (3 - 2 * u), x = p.x + (p.tx - p.x) * s, y = p.y + (p.ty - p.y) * s + (u >= 1 ? sin((p.t - p.hit) * 5) * 2 : 0), a = Math.min(1, p.t * 10, (p.life - p.t) * 4), h = Math.max(0, 1 - Math.abs(p.t - p.hit) / .22); glow(k, c[1], x, y, p.w * (.8 + h), a * (.5 + h * .5)); View.pic(k, p.n, x, y, p.w * (1 + h * .12), a, sin(p.t * 3) * .12); if (u < 1) v.add({ k: 'dot', x: x + rnd(-10, 10), y: y + p.w * .4, vx: rnd(-12, 12), vy: rnd(10, 50), life: .45, c: c[Math.random() * 3 | 0], r: 2 }); },
  // โดมท้องฟ้าคลุมทีม: กางจากยอดลงมาถึงพื้น มีเส้นแวงหมุน ดวงดาว และเส้นกลุ่มดาว (วาดด้วยโค้ด)
  sky(v, p, f, k, c) {
    const g = 1 - (1 - Math.min(1, p.t / .3)) ** 3, a = Math.min(1, p.t * 8, (p.life - p.t) * 3), R = p.r, H = p.h, top = p.y - H, low = top + H * g; if (g < .03) return; k.save(); k.beginPath(); k.rect(p.x - R - 8, top - 8, R * 2 + 16, low - top + 8); k.clip();
    const L = k.createLinearGradient(0, top, 0, p.y); L.addColorStop(0, '#2a1c7a'); L.addColorStop(1, '#6a4ae000'); k.fillStyle = L; k.globalAlpha = a * .5; k.beginPath(); k.ellipse(p.x, p.y, R, H, 0, PI, PI * 2); k.fill();
    k.strokeStyle = c[1]; k.lineWidth = 1; for (let i = 0; i < 6; i++) { const q = cos(p.t * .9 + i * PI / 6); k.globalAlpha = a * .3; k.beginPath(); k.ellipse(p.x, p.y, Math.abs(q) * R, H, 0, q > 0 ? PI * 1.5 : PI, q > 0 ? PI * 2 : PI * 1.5); k.stroke(); }
    const S = STARS.map(([u, h]) => [p.x + (u - .5) * 2 * R * Math.sqrt(1 - h * h) * .94, p.y - h * H * .96]); k.globalAlpha = a * .75; k.strokeStyle = p.gold ? '#ffe08a' : c[0]; k.beginPath(); S.forEach(([x, y], i) => { if (i % 4) { k.moveTo(...S[i - 1]); k.lineTo(x, y); } }); k.stroke();
    S.forEach(([x, y], i) => { const r = 1 + (sin(p.t * 9 + i * 2) > .2) + (i % 3 === 0); k.globalAlpha = a; k.fillStyle = i % 3 ? '#fff' : p.gold ? '#ffe08a' : c[0]; k.fillRect(x - r | 0, y | 0, r * 2 + 1, 1); k.fillRect(x | 0, y - r | 0, 1, r * 2 + 1); });
    k.globalAlpha = a; k.lineWidth = 3; k.strokeStyle = p.gold ? '#ffd24a' : c[1]; k.beginPath(); k.ellipse(p.x, p.y, R, H, 0, PI, PI * 2); k.stroke(); k.lineWidth = 1; k.strokeStyle = '#fff'; k.beginPath(); k.ellipse(p.x, p.y, R - 2, H - 2, 0, PI, PI * 2); k.stroke(); k.restore();
  },
  // หน้าคัมภีร์ปลิวจาก (x, y) ไปหมุนล้อม (cx, cy) แล้วหุบเข้าลุกไหม้ที่ p.hit
  leafpage(v, p, f, k, c) {
    const t = p.t, u = Math.min(1, t / .3), e = 1 - (1 - u) ** 2, z = Math.max(0, Math.min(1, (t - p.hit + .1) / .1)), o = p.a + t * 9, r = p.r * (1 - z * .75), X = p.cx + cos(o) * r, Y = p.cy + sin(o) * r * .42 + p.h * (1 - z), x = p.x + (X - p.x) * e, y = p.y + (Y - p.y) * e - sin(u * PI) * 34, a = t < p.hit ? Math.min(1, t * 12) * (sin(o) < 0 && u === 1 ? .6 : 1) : Math.max(0, 1 - (t - p.hit) / (p.life - p.hit));
    if (t >= p.hit) return glow(k, c[0], X, Y, 26 * a, a); glow(k, c[1], x, y, 16, a * .5); k.save(); k.translate(x, y); k.rotate(sin(t * 11 + p.a) * .6); k.scale(Math.max(.25, Math.abs(cos(t * 8 + p.a * 2))), 1); View.pic(k, 'runepage', 0, 0, 22, a, 0, .5, .5); k.restore();
    if (Math.random() < .5) v.add({ k: 'dot', x, y, vx: rnd(-20, 20), vy: rnd(-30, 20), life: .35, c: c[Math.random() * 3 | 0], r: 2 });
  },
  // โซ่ติดไฟเส้นหนึ่ง: พุ่งขึ้นจากพื้น (x, y) ไปมัดที่ (tx, ty) ตึงและสั่นรอ แล้วแตกกระจายที่ p.hit  p.s = ขนาดข้อโซ่
  bind(v, p, f, k, c) {
    const t = p.t, s = p.s || 1, g = 1 - (1 - Math.min(1, t / .16)) ** 3, broke = t >= p.hit, a = Math.min(1, t * 14) * (broke ? Math.max(0, 1 - (t - p.hit) / (p.life - p.hit)) : 1), dx = p.tx - p.x, dy = p.ty - p.y, L = Math.hypot(dx, dy) || 1, n = Math.max(3, L / (9 * s) | 0), m = Math.ceil(n * g), r = Math.atan2(dy, dx), nx = -dy / L, ny = dx / L, pull = broke ? 0 : Math.min(1, t / p.hit) * 1.6;
    glow(k, c[1], p.x + dx * g * .5, p.y + dy * g * .5, L * .4, a * .35); k.save(); k.globalAlpha = a;
    for (let i = 0; i < m; i++) { const u = (i + .5) / n, w = sin(u * PI * 3 + t * 30) * 7 * (1 - g) * s + sin(t * 90 + i) * pull, o = broke ? (t - p.hit) * (i % 2 ? 90 : -90) * (.4 + u) : 0, X = p.x + dx * u + nx * (w + o), Y = p.y + dy * u + ny * (w + o) + (broke ? (t - p.hit) ** 2 * 380 : 0), q = r + (broke ? (t - p.hit) * (i % 2 ? 9 : -9) : 0); for (const [lw, col] of [[4.6 * s, '#2a1208'], [2.2 * s, i % 2 ? c[0] : '#b8622a']]) { k.strokeStyle = col; k.lineWidth = lw; k.beginPath(); if (i % 2) k.ellipse(X, Y, 6 * s, 3.4 * s, q, 0, 7); else { k.moveTo(X - cos(q) * 5 * s, Y - sin(q) * 5 * s); k.lineTo(X + cos(q) * 5 * s, Y + sin(q) * 5 * s); } k.stroke(); } }
    k.restore(); if (!broke) { const u = Math.random() * g; v.add({ k: 'dot', x: p.x + dx * u, y: p.y + dy * u, vx: rnd(-15, 15), vy: rnd(-70, -20), life: .4, c: c[Math.random() * 3 | 0], r: 2 + (Math.random() * 2 | 0) }); }
  },
  // โล่ศิลาผุดขึ้นจากพื้นหน้าเพื่อน ค้างไว้แล้วจาง
  ward(v, p, f, k, c) { const g = 1 - (1 - Math.min(1, p.t / .2)) ** 3, a = Math.min(1, (p.life - p.t) * 4), i = View.img['fx_' + p.n], H = i && i.width ? p.w * i.height / i.width : p.w * 1.5; glow(k, c[1], p.x, p.y - H * .5, p.w * .9, a * .4 * g); k.save(); k.beginPath(); k.rect(p.x - p.w, p.y - H * 1.4, p.w * 2, H * 1.4 + 3); k.clip(); View.pic(k, p.n, p.x, p.y + 4 + (1 - g) * H, p.w, a * .92, 0, .5, 1); k.restore(); },
  // หอกพุ่งแนวนอนทะลุเป้า (ปลายถึงเป้าที่ p.hit)  p.from = ซ่อนส่วนที่ยังไม่พ้นเส้นนี้ (หอกพุ่งออกมาจากโล่)
  pierce(v, p, f, k, c) {
    const w0 = p.hit - .12, u = p.t < w0 ? 0 : (p.t - w0) / .12, e = u < 1 ? u * u : 1 + (u - 1) * .22, x = p.x + p.go * e, a = Math.min(1, p.t * 10, (p.life - p.t) * 5), h = p.w * .1; k.save(); if (p.from) { k.beginPath(); k.rect(p.from, -v.top - 10, 1400, 400 + v.top); k.clip(); }
    if (u > 0) for (const [q, w, o] of [[c[1], h * 1.5, .45], [c[0], h, .6], [c[2], h * .4, .9]]) { k.globalAlpha = a * o * Math.min(1, u); k.fillStyle = q; k.beginPath(); k.moveTo(x - p.w * 1.7, p.y); k.lineTo(x - p.w * .35, p.y - w); k.lineTo(x + 8, p.y); k.lineTo(x - p.w * .35, p.y + w); k.fill(); }
    View.pic(k, p.n, x, p.y, p.w, a, 0, 1, .5); k.restore();
    if (u > 0 && u < 2) for (let i = 0; i < 3; i++) v.add({ k: 'dot', x: x - rnd(0, p.w * .5), y: p.y + rnd(-12, 12), vx: rnd(-30, 110), vy: rnd(-130, 10), g: 320, life: .5, c: c[i], r: 2 + i % 2 });
  },
  // ประตูยมโลกผุดจากพื้น (ส่วนที่ยังอยู่ใต้พื้นมองไม่เห็น) สั่นตอนเปิด แล้วจมกลับ
  hellgate(v, p, f, k, c) {
    const g = 1 - (1 - Math.min(1, p.t / .3)) ** 3, out = Math.max(0, 1 - (p.life - p.t) / .3), H = p.w * 1.5, y = p.y + (1 - g + out * out) * H, a = Math.min(1, (p.life - p.t) * 6), j = p.t < .3 && !calm.matches ? sin(p.t * 90) * 2 : 0;
    glow(k, c[0], p.x, p.y - H * .5, p.w * .9 * g, a * .5, H * .7); k.save(); k.beginPath(); k.rect(p.x - p.w, p.y - H * 1.4, p.w * 2, H * 1.4); k.clip(); View.pic(k, 'hellgate', p.x + j, y + 2, p.w, a, 0, .5, 1); k.restore();
    if (Math.random() < .7) v.add({ k: 'dot', x: p.x + rnd(-p.w * .5, p.w * .5), y: p.y - rnd(0, 8), vx: rnd(-20, 20), vy: rnd(-70, -20), life: .5, c: c[Math.random() * 3 | 0], r: 2 });
  },
  // มือวิญญาณพุ่งขึ้นจากพื้น คว้าตอน p.hit แล้วฉุดกลับลงไป
  grasp(v, p, f, k, c) {
    const up = Math.min(1, p.t / p.hit), dn = Math.max(0, (p.t - p.hit) / (p.life - p.hit)), h = (1 - (1 - up) ** 2) * (1 - dn * dn), W = 54 * p.s, H = 81 * p.s; if (h < .03) return;
    glow(k, c[0], p.x, p.y - H * h * .6, W * .9, .55 * h, H * .6); k.save(); k.beginPath(); k.rect(p.x - W * 1.5, p.y - H * 1.5, W * 3, H * 1.5); k.clip(); k.translate(p.x, p.y + H * (1 - h)); k.scale(p.m, 1); View.pic(k, 'soulhand', 0, 0, W, .95, sin(p.t * 12 + p.x) * .09, .5, 1); k.restore();
  },
  orbit(v, p, f, k, c) {
    const at = u => { const g = p.a + u * p.n * PI * 2, o = Math.min(1, u / .22), e = 1 - (1 - o) ** 2; return [p.x0 + (p.x + cos(g) * p.r - p.x0) * e, p.y0 + (p.y + sin(g) * p.r * .3 - p.y0) * e, .84 + sin(g) * .16 * e]; }, a = Math.min(1, f * 10, (1 - f) * 6), spin = calm.matches ? f * 6 : p.t * 22;
    for (let i = 5; i >= 0; i--) { const u = f - i * .028; if (u < 0) continue; const [x, y, s] = at(u); if (!i) glow(k, c[0], x, y, p.w * .95, a * .55); View.pic(k, 'moonblade', x, y, p.w * s, a * (i ? .3 - i * .045 : s), spin - i * .5, .5, .5); }
    if (Math.random() < .6) { const [x, y] = at(f); v.add({ k: 'dot', x, y, vx: rnd(-50, 50), vy: rnd(-60, 20), g: 90, life: .45, c: c[Math.random() * 3 | 0], r: 2 }); }
  },
  // วงเวทบนพื้นหมุนช้าๆ มีดาวหกแฉก
  sigil(v, p, f, k, c) { const a = env(f, .15, .3), R = p.r * Math.min(1, f * 5); glow(k, c[1], p.x, p.y, R * 1.3, a * .7, R * .45); k.save(); k.translate(p.x, p.y); k.scale(1, .28); k.rotate((calm.matches ? 0 : p.t) * 1.6); k.globalAlpha = a; for (const [q, w] of [[c[1], 7], [c[2], 3]]) { k.strokeStyle = q; k.lineWidth = w; for (const r of [1, .86, .42]) { k.beginPath(); k.arc(0, 0, R * r, 0, 7); k.stroke(); } for (let s = 0; s < 2; s++) { k.beginPath(); for (let i = 0; i < 3; i++) { const g = i * PI * 2 / 3 + s * PI; k[i ? 'lineTo' : 'moveTo'](cos(g) * R * .86, sin(g) * R * .86); } k.closePath(); k.stroke(); } } k.restore(); },
  feather(v, p, f, k, c) { k.globalAlpha = Math.min(1, (1 - f) * 2.5, f * 6); const x = p.x + sin(p.t * 4 + p.s) * 9 | 0, y = p.y | 0, d = sin(p.t * 4 + p.s) > 0 ? 1 : -1; k.fillStyle = c[0]; k.fillRect(x - 3, y + 1, 7, 2); k.fillStyle = '#fff'; k.fillRect(x - 3 + d, y - 1, 6, 2); k.fillRect(x + d * 3, y - 2, 2, 2); k.globalAlpha = 1; },
};

// ภาพเอฟเฟกต์ effects/<n>.webp (sprites/fx/make_fx.py) กว้าง w (0 = ขนาดจริง x m) จุด (ax, ay) ของภาพอยู่ที่ x, y
View.pic = (k, n, x, y, w, a = 1, rot = 0, ax = .5, ay = .5, m = 1) => { const i = View.img['fx_' + n]; if (!i || !i.width || a <= 0) return; const s = (w ? w / i.width : 1) * m; k.save(); k.translate(x | 0, y | 0); if (rot) k.rotate(rot); k.globalAlpha = Math.min(1, a); k.drawImage(i, -i.width * s * ax | 0, -i.height * s * ay | 0, i.width * s | 0, i.height * s | 0); k.restore(); };

const team = v => v.g.units.filter(u => !u.dead), hitX = v => { const l = v.g.mons.filter(m => m.hp > 0); return l.length ? l.reduce((a, m) => a + m.x, 0) / l.length : 350; };
const first = (v, e) => { const m = v.g.nearest(); return m ? { x: m.x, y: GY + m.y - (m.boss ? 84 : 30) } : { x: e.x + 80, y: GY - 34 }; };
const boomAt = (v, x, y, d, kind, r) => { v.add({ k: 'glow', x, y: y - 8, r: r * 1.5, c: KIND[kind][0], delay: d, life: .4 }); v.add({ k: 'shock', x, y, r, kind, delay: d, life: .5 }); for (let j = 0; j < 9; j++) v.add({ k: 'dot', x, y: y - 6, vx: rnd(-110, 110), vy: rnd(-150, -40), g: 340, delay: d, life: .55, c: KIND[kind][j % 3], r: 2 + j % 2 }); };

// ท่าของแต่ละ look: (v วิว, e เหตุการณ์, kind ธาตุ, big = อเวคแล้ว)
const mini = (v, w, x, t, kind, a) => v.add({ k: 'weapon', w, x, y: GY + 6, a, thin: 1, delay: t - .3, life: .95, kind }); // อาวุธย่อส่วนปักลงมา (ร่างปกติ) t = เวลาปัก
// จุดดาวบนโดมท้องฟ้าของแอตลาส [ซ้ายขวา 0-1, สูง 0-1] เส้นกลุ่มดาวเชื่อมทีละ 4 ดวง
const STARS = [[.1, .3], [.2, .52], [.3, .42], [.36, .62], [.16, .74], [.3, .86], [.46, .8], [.42, .95], [.58, .9], [.66, .72], [.8, .8], [.9, .6], [.6, .5], [.72, .4], [.84, .46], [.94, .24]];
// กลางทีมกับครึ่งความกว้างที่คลุมทุกคน
const span = (v, m) => { const l = team(v).map(u => u.x), a = Math.min(...l), b = Math.max(...l); return [(a + b) / 2, (b - a) / 2 + m]; };
// สีน้ำองุ่นของไดโอนีซุส: กลาง เข้ม สว่าง
const WINE = ['#a03cf0', '#4a1478', '#ecc0ff'];
// ละอองรักษารอบเพื่อนทุกคน: ใบเขียว ทอง และม่วง
const cheer = (v, t, kind, n) => { for (const u of team(v)) { v.add({ k: 'shock', x: u.x, y: GY + u.y + 2, r: 34, kind, delay: t, life: .6 }); for (let i = 0; i < n; i++) v.add({ k: 'dot', x: u.x + rnd(-22, 22), y: GY + u.y - rnd(0, 24), vx: rnd(-10, 10), vy: rnd(-85, -40), delay: t + rnd(0, .3), life: rnd(.6, 1), c: [KIND[kind][0], '#ffe9a0', WINE[2]][i % 3], r: 2 + i % 2 }); } };
// น้ำองุ่นสาดกระจายใส่ศัตรู มีวงมึนงงลอยขึ้น
const tipsy = (v, x, t, n) => { v.add({ k: 'shock', x, y: GY + 6, r: 90, kind: 'moon', delay: t, life: .5 }); for (let i = 0; i < n; i++) { v.add({ k: 'dot', x: x + rnd(-60, 60), y: GY - rnd(20, 60), vx: rnd(-90, 90), vy: rnd(-150, -20), g: 320, delay: t, life: rnd(.5, .8), c: WINE[i % 3], r: 2 + i % 3 }); if (i % 2) v.add({ k: 'bubble', x: x + rnd(-60, 60), y: GY - rnd(10, 50), vy: rnd(-60, -25), delay: t + rnd(0, .25), life: .9, r: 3 + i % 4 }); } };
// ไออุ่นจากหม้อยาเมเดีย: ละอองทองลอยขึ้นรอบเพื่อนทุกคน
const potion = (v, t, kind, n) => { for (const u of team(v)) { v.add({ k: 'shock', x: u.x, y: GY + u.y + 2, r: 32, kind, delay: t, life: .6 }); for (let i = 0; i < n; i++) v.add({ k: 'dot', x: u.x + rnd(-20, 20), y: GY + u.y - rnd(0, 20), vx: rnd(-8, 8), vy: rnd(-80, -40), delay: t + rnd(0, .3), life: rnd(.6, 1), c: i % 2 ? '#ffe9a0' : KIND[kind][0], r: 2 + i % 2 }); } };
// โซ่ไขว้มัดศัตรูรอบ x: พุ่งขึ้นจากพื้นทีละคู่ แตกพร้อมกันที่ t
const chains = (v, x, t, kind, s, h) => { [[-112, 62, 1], [112, -62, 1], [-78, 96, .55], [78, -96, .55]].forEach(([a, b, q], i) => { const d = .06 + i * .05; v.add({ k: 'bind', x: x + a, y: GY + 12 - i % 2 * 6, tx: x + b, ty: GY - h * q, s, hit: t - d, delay: d, life: t - d + .5, kind }); v.add({ k: 'shock', x: x + a, y: GY + 10, r: 34, kind, delay: d, life: .35 }); }); };
// มือวิญญาณรอบ x: ระลอกที่ i คว้าตอน .5 + i * .3 แล้วฉุดลงพื้น
const hands = (v, x, n, m, s, kind) => { for (let i = 0; i < n; i++) { const d = .5 + i * .3; for (let j = 0; j < m; j++) { const o = j - (m - 1) / 2; v.add({ k: 'grasp', x: x + o * 44 + (i % 2 ? 20 : 0), y: GY + 8 + j % 2 * 6, s: s * (1.15 - Math.abs(o) * .12), m: j % 2 ? -1 : 1, hit: .3, delay: d - .3, life: .62, kind }); } v.add({ k: 'shock', x, y: GY + 8, r: 130, kind, delay: d, life: .45 }); for (let j = 0; j < 9; j++) v.add({ k: 'dot', x: x + rnd(-90, 90), y: GY - rnd(0, 40), vx: rnd(-30, 30), vy: rnd(-120, -40), delay: d, life: rnd(.5, .9), c: KIND[kind][j % 3], r: 2 + j % 2 }); } };
// ใบมะกอกปลิวจาก x ไปทางขวาระยะ go เริ่มที่ t จำนวน n
const olives = (v, x, go, t, n) => { for (let i = 0; i < n; i++) { const life = rnd(.45, .7); v.add({ k: 'olive', x, x0: x + rnd(-10, 20), y: GY - rnd(20, 104), vx: go / life * rnd(.8, 1.15), vy: rnd(-10, 50), s: rnd(0, 6), r: rnd(4, 7), delay: t + rnd(0, .25), life }); } };
const ULT = {
  slash(v, e, kind, big) {
    const clean = big && View.clean(e.id), n = clean ? 0 : big ? 5 : 3; for (let i = 0; i < n; i++) v.add({ k: 'arc', x: e.x + 24 + i * 14, y: GY - 50 - (i % 2) * 8, go: 250, r: 52 + i * 7, a: (i % 2 ? .28 : -.22), delay: .38 + i * .08, life: .5, kind, n: 'slash' }); if (!big) mini(v, 'sword_s', hitX(v), .5, kind);
    for (let i = 0; i < (clean ? 0 : 30); i++) v.add({ k: 'dot', x: e.x + 40 + i * 9, y: GY + rnd(-6, 8), vx: rnd(-10, 40), vy: rnd(-90, -20), delay: .42 + i * .012, life: rnd(.4, .8), c: KIND[kind][i % 3], r: 2 + i % 2 });
    if (!clean) boomAt(v, hitX(v), GY + 2, .5, kind, 110);
  },
  wave(v, e, kind, big) { if (!big) mini(v, 'trident_s', hitX(v), .5, kind); for (let i = 0; i < (big ? View.clean(e.id) ? 0 : 2 : 1); i++) v.add({ k: 'tide', x: e.x - 10, y: GY + 16 + i * 4, go: 470, h: (big ? 128 : 104) - i * 24, delay: .18 + i * .24, life: .95, kind }); for (const u of team(v)) v.add({ k: 'shock', x: u.x, y: GY + u.y, r: 34, delay: .4, life: .6, kind }); },
  meteor(v, e, kind) { for (let i = 0; i < e.n; i++) { const x = 270 + i % 4 * 48 + rnd(0, 20), d = .1 + i * .22; v.add({ k: 'comet', x, y: GY, delay: d, life: .36, kind }); boomAt(v, x, GY, d + .36, kind, 62); } for (let i = 0; i < 16; i++) v.add({ k: 'spark', x: rnd(0, 480), y: rnd(-v.top + 40, 80), r: rnd(3, 8), delay: rnd(0, .8), life: rnd(.3, .6), c: KIND[kind][i % 2 * 2] }); },
  rain(v, e, kind) {
    for (let i = 0; i < 6; i++) v.add({ k: 'arrow', x: e.x + 60 + i * 12, y: -60 - i * 8, dx: 60 + i * 8, dy: -230, delay: i * .03, life: .26, kind });
    const n = Math.min(24, e.n * 2.6 | 0), gap = Math.min(.075, e.n * .1 / n); for (let i = 0; i < n; i++) { const x = rnd(268, 468), y = GY + rnd(-4, 14), d = .24 + i * gap; v.add({ k: 'arrow', x, y, dx: 70, dy: 240, delay: d, life: .2, kind }); v.add({ k: 'glow', x, y, r: 20, ry: 11, c: KIND[kind][0], delay: d + .2, life: .22 }); for (let j = 0; j < 3; j++) v.add({ k: 'dot', x, y, vx: rnd(-60, 60), vy: rnd(-100, -30), g: 300, delay: d + .2, life: .35, c: KIND[kind][j], r: 2 }); }
  },
  vines(v, e, kind, big) {
    for (const [o, h, d] of [[-62, 104, .16], [62, 104, .16], [-104, 74, .26], [104, 74, .26]]) v.add({ k: 'vineBig', x: e.x + o, y: GY + 8, s: o, m: o < 0 ? -1 : 1, delay: d, life: 1.1, h, kind });
    v.add({ k: 'glow', x: e.x, y: GY - 45, r: 100, c: KIND[kind][1], a: .8, delay: .3, life: .9 }); v.add({ k: 'shock', x: e.x, y: GY, r: 100, kind, delay: .3, life: .7 });
    for (let i = 0; i < 22; i++) v.add({ k: 'dot', x: e.x + rnd(-70, 70), y: GY - rnd(0, 40), vx: rnd(-25, 25), vy: rnd(-70, -25), delay: rnd(.2, .7), life: rnd(.5, .9), c: KIND[kind][i % 3], r: 2 + i % 3 });
  },
  bloom(v, e, kind, big) { for (const u of team(v)) { v.add({ k: 'flower', x: u.x, y: GY + u.y + 2, r: big ? 48 : 40, delay: .25, life: 1, kind: 'petal' }); for (let i = 0; i < (big ? 18 : 13); i++) v.add({ k: 'petal', x: u.x + rnd(-34, 34), y: GY + u.y - rnd(0, 24), vx: rnd(-14, 14), vy: rnd(-105, -45), delay: rnd(.25, .65), life: rnd(.8, 1.2) }); v.add({ k: 'spark', x: u.x + rnd(-20, 20), y: GY + u.y - rnd(30, 80), r: 9, delay: rnd(.4, .7), life: .4, c: '#fff0f6' }); } },
  dance(v, e, kind, big) {
    const t = first(v, e); if (!big) for (const d of [1, -1]) mini(v, 'saber_s', t.x + d * 6, .45, kind, d * .6); for (let i = 0; i < e.n; i++) { const d = .45 + i * .12; v.add({ k: 'cut', x: t.x + rnd(-10, 10), y: t.y + rnd(-10, 10), r: 84, h: 8, a: (i % 2 ? .6 : -.6) + rnd(-.3, .3), delay: d, life: .3, kind }); for (let j = 0; j < 5; j++) v.add({ k: 'dot', x: t.x, y: t.y, vx: rnd(-150, 150), vy: rnd(-150, 40), g: 260, delay: d, life: .45, c: KIND[kind][j % 3], r: 2 + j % 2 }); }
    boomAt(v, t.x, GY + 2, .45 + (e.n - 1) * .12, kind, 74);
  },
  claw(v, e, kind, big) {
    const t = first(v, e), clean = big && View.clean(e.id); for (let i = 0; i < e.n; i++) { const d = .45 + i * .12, x = t.x + rnd(-14, 14), y = t.y + rnd(-12, 8); v.add({ k: 'claw', x, y, r: clean ? 40 : big ? 66 : 56, s: i % 2 ? -1 : 1, a: rnd(.25, .6), delay: d, life: .34, kind }); for (let j = 0; j < 5; j++) v.add({ k: 'dot', x, y, vx: rnd(40, 170) * (i % 2 ? -1 : 1), vy: rnd(-120, 60), g: 260, delay: d + .05, life: .45, c: KIND[kind][j % 3], r: 2 + j % 2 }); }
    if (!clean) boomAt(v, t.x, GY + 2, .45 + (e.n - 1) * .12, kind, big ? 100 : 80);
  },
  firework(v, e, kind, big) { const n = big ? 7 : 5; for (let i = 0; i < n; i++) { const x = 268 + i * (big ? 30 : 46) + rnd(-6, 10), y = GY - (i % 2 ? 110 : 58) - rnd(0, 26), d = .5 + i * .07, c = [KIND.fire, KIND.petal, KIND.water, KIND.leaf][i % 4]; v.add({ k: 'flask', x, y, x0: e.x + 20, y0: GY - 60, delay: d - .3, life: .3 }); v.add({ k: 'boom', x, y, r: rnd(46, 62), s: rnd(0, 1), c, delay: d, life: .7 }); for (let j = 0; j < 4; j++) v.add({ k: 'spark', x: x + rnd(-46, 46), y: y + rnd(-36, 44), r: rnd(3, 7), delay: d + rnd(.2, .5), life: .3, c: c[2] }); } },
  song(v, e, kind, big) { const l = team(v), a = Math.min(...l.map(u => u.x)) - 50, b = Math.max(...l.map(u => u.x)) + 60; v.add({ k: 'staff', x: a, y: GY - 84, w: b - a, delay: .1, life: 1.1, kind }); for (const u of l) { v.add({ k: 'shock', x: u.x, y: GY + u.y, r: 40, delay: .45, life: .6, kind }); v.add({ k: 'glow', x: u.x, y: GY + u.y - 45, r: 58, c: KIND[kind][1], a: .8, delay: .45, life: .6 }); for (let i = 0; i < (big ? 9 : 7); i++) v.add({ k: 'bubble', x: u.x + rnd(-36, 36), y: GY + u.y - rnd(0, 30), vy: rnd(-95, -40), delay: rnd(.2, .8), life: 1, r: rnd(2, 8) | 0 }); } },
  eclipse(v, e, kind, big) { const t = first(v, e); if (!big) v.add({ k: 'swing', w: 'scythe_s', x: t.x - 24, y: t.y - 24, delay: .32, life: .75, kind }); v.add({ k: 'arc', x: t.x - 74, y: t.y - 14, go: 70, r: big ? 96 : 80, a: .35, delay: .4, life: .5, kind }); for (let i = 0; i < (big ? 3 : 2); i++) v.add({ k: 'cut', x: t.x, y: t.y, a: i * 1.1 - .7, r: 130, h: 11, delay: .47 + i * .07, life: .42, kind }); boomAt(v, t.x, GY + 2, .5, kind, 100); for (let i = 0; i < 16; i++) v.add({ k: 'dot', x: t.x + rnd(-60, 60), y: t.y + rnd(-30, 40), vx: rnd(-20, 20), vy: rnd(-90, -20), delay: rnd(.5, .8), life: .7, c: i % 3 ? KIND.moon[i % 2] : '#1a0b2e', r: 3 }); },
  quake(v, e, kind, big) { if (!big) mini(v, 'hammer_s', Math.min(hitX(v), e.x + 150), .4, kind); const n = big ? View.clean(e.id) ? 0 : 10 : 7; v.add({ k: 'crack', x: e.x + 30, y: GY + 8, n: Math.max(6, (470 - e.x - 30) / 10 | 0), delay: .36, life: 1, kind }); for (let i = 0; i < n; i++) { const x = e.x + 48 + i * (big ? 27 : 38), d = .4 + i * .045; v.add({ k: 'geyser', x, y: GY + 8 + i % 3 * 3, delay: d, life: .75, h: 62 + (i * 37 % 40) + (big ? 26 : 0), kind }); for (let j = 0; j < 4; j++) v.add({ k: 'dot', x, y: GY - 10, vx: rnd(-60, 60), vy: rnd(-230, -110), g: 380, delay: d, life: .8, c: j === 3 ? '#5a2a1a' : KIND.fire[j], r: j === 3 ? 5 : 3 }); } v.add({ k: 'shock', x: e.x + 30, y: GY + 4, r: 130, delay: .4, life: .6, kind }); },
  // วงเวทใต้ศัตรู ผลึกไฟผุดเป็นวงแล้วเผาทั้งแถว
  inferno(v, e, kind, big) {
    if (big && View.clean(e.id)) return; // ร่างอเวคใช้ท่าใน awake.js
    const x = hitX(v), n = big ? 9 : 7; v.add({ k: 'sigil', x, y: GY + 6, r: big ? 150 : 124, delay: .12, life: 1.05, kind });
    for (let i = 0; i < n; i++) { const o = i - (n - 1) / 2, g = x + o * (big ? 31 : 34); v.add({ k: 'geyser', x: g, y: GY + 8 + (i % 2 ? 5 : -3), h: 124 - Math.abs(o) * 15 + (big ? 26 : 0), delay: .46 + Math.abs(o) * .05, life: .8, kind }); v.add({ k: 'spark', x: g, y: GY - rnd(40, 120), r: 8, delay: rnd(.5, .9), life: .35, c: KIND[kind][2] }); }
    for (let i = 0; i < 26; i++) v.add({ k: 'dot', x: x + rnd(-130, 130), y: GY - rnd(0, 30), vx: rnd(-20, 20), vy: rnd(-150, -60), delay: rnd(.2, .8), life: rnd(.5, .9), c: KIND[kind][i % 3], r: 2 + i % 2 });
    boomAt(v, x, GY + 2, .5, kind, 120);
  },
  // อาร์เทมิส: ดาบคู่โคจรตัดรอบศัตรูทั้งกลุ่ม 2 รอบ แล้วบินกลับมือ
  crescent(v, e, kind, big) {
    if (big && View.clean(e.id)) return; // ร่างอเวคใช้ท่าใน awake.js
    const x = hitX(v), y = GY - 34, n = e.n, end = .5 + (n - 1) * .25; for (const a of [PI, 0]) v.add({ k: 'orbit', x, y, x0: e.x + 20, y0: GY - 44, r: 84, a, n: 2, w: 62, delay: .2, life: end + .12, kind });
    for (let i = 0; i < n; i++) { const d = .5 + i * .25; v.add({ k: 'cut', x, y: y + (i % 2 ? 8 : -6), r: 120, h: 8, a: i % 2 ? .12 : -.12, delay: d, life: .32, kind }); v.add({ k: 'shock', x, y: GY + 4, r: 110, kind, delay: d, life: .45 }); for (let j = 0; j < 8; j++) v.add({ k: 'dot', x: x + rnd(-60, 60), y: GY - rnd(6, 60), vx: rnd(-110, 110), vy: rnd(-130, -20), g: 260, delay: d, life: .5, c: KIND[kind][j % 3], r: 2 + j % 2 }); }
  },
  // ฮาเดส: ประตูยมโลกผุดจากพื้น วงวิญญาณเปิดใต้ศัตรู มือวิญญาณผุดขึ้นคว้าแล้วฉุดลงทีละระลอก
  underworld(v, e, kind, big) {
    if (big && View.clean(e.id)) return; // ร่างอเวคใช้ท่าใน awake.js
    const x = hitX(v), T = .5 + (e.n - 1) * .3; v.add({ k: 'hellgate', x: Math.min(e.x + 72, x - 40), y: GY + 8, w: 74, delay: .02, life: T + .4, kind }); v.add({ k: 'sigil', x, y: GY + 8, r: 118, delay: .1, life: T + .2, kind }); hands(v, x, e.n, 5, .8, kind);
  },
  // แอตลาส: ยกลูกโลกดวงดาวจากบ่าขึ้นไปเหนือทีม แล้วกางท้องฟ้าเป็นโดมคลุมทุกคน
  firmament(v, e, kind, big) {
    if (big && View.clean(e.id)) return; // ร่างอเวคใช้ท่าใน awake.js
    const [x, r] = span(v, 46); v.add({ k: 'lift', n: 'starglobe', x: e.x, y: GY - 84, tx: x, ty: GY - 142, w: 46, hit: .4, life: 1.1, kind }); v.add({ k: 'sky', x, y: GY + 12, r, h: 146, delay: .4, life: 1, kind }); v.add({ k: 'shock', x, y: GY + 8, r: r + 14, kind, delay: .62, life: .5 }); cheer(v, .62, kind, 6);
  },
  // ธีอา: ลำแสงจากกระจกในมือสะท้อนกระจกลอยหักไปมาผ่านเพื่อนทีละคน คนที่โดนแสงมีนาฬิกาแสงหมุนใต้เท้า
  prism(v, e, kind, big) {
    if (big && View.clean(e.id)) return; // ร่างอเวคใช้ท่าใน awake.js
    const l = team(v).slice().sort((a, b) => b.x - a.x), T = .58, P = [[e.x + 24, GY + (e.y || 0) - 52]]; l.forEach((u, i) => { P.push([i ? (l[i - 1].x + u.x) / 2 : u.x + 34, GY - 148 + i % 2 * 12], [u.x, GY + u.y - 44]); });
    const n = P.length - 1, w = d => .08 + d / n * (T - .08); v.add({ k: 'ray', l: P, w: 3.4, hit: T - .08, delay: .08, life: .82, kind });
    l.forEach((u, i) => { const [x, y] = P[i * 2 + 1], d = w(i * 2 + 1), q = w(i * 2 + 2); v.add({ k: 'glass', n: 'sunmirror_s', x, y, w: 30, hit: d, delay: 0, life: 1.1, kind }); v.add({ k: 'dial', x: u.x, y: GY + u.y + 4, r: 34, spin: .5, delay: q, life: .95, kind }); v.add({ k: 'glow', x: u.x, y: GY + u.y - 44, r: 34, c: '#ffe08a', a: .4, delay: q, life: .4 }); });
    cheer(v, T, kind, 6);
  },
  // ไดโอนีซุส: จอกทองลอยข้างตัว สายน้ำองุ่นไหลพลิ้วผ่านเพื่อนทุกคนแล้วสาดใส่ศัตรู พวงองุ่นแตกเป็นละอองรักษา
  revel(v, e, kind, big) {
    if (big && View.clean(e.id)) return; // ร่างอเวคใช้ท่าใน awake.js
    const l = team(v), x = hitX(v), bx = e.x + 30, by = GY - 66; v.add({ k: 'tome', n: 'chalice_s', x: bx, y: by, w: 40, delay: 0, life: 1.05, kind });
    v.add({ k: 'stream', x: bx, y: by - 14, a: Math.min(...l.map(u => u.x)) - 26, b: x + 20, hit: .56, delay: .06, life: 1, kind }); for (const u of l) v.add({ k: 'tendril', x: u.x + 20, y: GY + u.y + 4, h: 62, m: 1, hit: .45, delay: .05, life: 1.05, kind }); cheer(v, .5, kind, 6); tipsy(v, x, .58, 12);
  },
  // เมเดีย: หน้าคัมภีร์ปลิวออกจากเล่มเป็นสาย หมุนล้อมศัตรูทั้งกลุ่ม แล้วลุกไหม้พร้อมกัน เพื่อนได้ไออุ่นจากหม้อยา
  grimoire(v, e, kind, big) {
    if (big && View.clean(e.id)) return; // ร่างอเวคใช้ท่าใน awake.js
    const x = hitX(v), c = KIND[kind], bx = e.x + 34, by = GY - 62; v.add({ k: 'tome', n: 'grimoire_s', x: bx, y: by, w: 52, delay: 0, life: .95, kind });
    for (let i = 0; i < 14; i++) { const d = .04 + i * .014; v.add({ k: 'leafpage', x: bx, y: by, cx: x, cy: GY - 34, a: i * 2.4, r: 46 + i % 3 * 22, h: (i % 5 - 2) * 13, hit: .5 - d, delay: d, life: .5 - d + .25, kind }); }
    for (let i = 0; i < 7; i++) { const o = i - 3; v.add({ k: 'geyser', x: x + o * 30, y: GY + 8 + i % 2 * 4, h: 88 - Math.abs(o) * 16, delay: .5 + Math.abs(o) * .03, life: .65, kind }); } v.add({ k: 'shock', x, y: GY + 8, r: 140, kind, delay: .5, life: .45 }); potion(v, .5, kind, 6);
  },
  // โพรมีธีอุส: โซ่ติดไฟพุ่งขึ้นจากพื้นสองข้างมัดศัตรูไขว้กัน รัดแน่นแล้วระเบิด โล่ศิลาผุดหน้าเพื่อนทุกคน
  shackle(v, e, kind, big) {
    if (big && View.clean(e.id)) return; // ร่างอเวคใช้ท่าใน awake.js
    const x = hitX(v), c = KIND[kind]; chains(v, x, .5, kind, 1, 92); for (const u of team(v)) v.add({ k: 'ward', n: 'titanshield_s', x: u.x + 24, y: GY + u.y + 6, w: 30, delay: .5 + rnd(0, .06), life: .85, kind });
    v.add({ k: 'shock', x, y: GY + 8, r: 130, kind, delay: .5, life: .45 }); for (let i = -1; i < 2; i++) v.add({ k: 'geyser', x: x + i * 44, y: GY + 8, h: 74 - Math.abs(i) * 18, delay: .5 + Math.abs(i) * .05, life: .6, kind });
    for (let i = 0; i < 16; i++) v.add({ k: 'dot', x: x + rnd(-50, 50), y: GY - rnd(10, 70), vx: rnd(-160, 160), vy: rnd(-200, -30), g: 420, delay: .5, life: rnd(.4, .8), c: c[i % 3], r: 2 + i % 3 });
  },
  // อคิลลีส: โล่น้ำวนพุ่งชนทั้งแถว แล้วแทงหอกทะลุตามแนวเดียวกัน
  aegis(v, e, kind, big) {
    if (big && View.clean(e.id)) return; // ร่างอเวคใช้ท่าใน awake.js
    const x = hitX(v), y = GY - 42, T = .5 + (e.n - 1) * .3; v.add({ k: 'bash', n: 'tideshield_s', x: e.x + 40, y, go: x - e.x - 40, w: 92, hit: .34, delay: .16, life: .62, kind }); v.add({ k: 'tide', x: e.x, y: GY + 18, go: 460, h: 56, delay: .3, life: .8, kind });
    v.add({ k: 'shock', x, y: GY + 6, r: 130, kind, delay: .5, life: .45 }); for (let i = 0; i < 14; i++) v.add({ k: 'dot', x: x + rnd(-20, 30), y: y + rnd(-30, 30), vx: rnd(-60, 220), vy: rnd(-200, -20), g: 380, delay: .5, life: rnd(.4, .8), c: KIND[kind][i % 3], r: 2 + i % 3 });
    v.add({ k: 'pierce', n: 'pelionspear_s', x: e.x + 40, y, go: x + 60 - e.x, w: 150, hit: .24, delay: T - .24, life: .5, kind }); v.add({ k: 'cut', x, y, r: 150, h: 8, a: 0, delay: T, life: .32, kind }); v.add({ k: 'shock', x, y: GY + 6, r: 110, kind, delay: T, life: .45 });
  },
  // กลุ่มดาวเหนือศัตรู ศรแสงทะลุทั้งแถว 3 ระลอก ดาวตกตาม
  // เฮราคลีส: เงาหัวราชสีห์คำรามหลังตัว คลื่นเสียงกับใบมะกอกพุ่งแนวนอนกวาดศัตรูทั้งแถว
  lion(v, e, kind, big) {
    if (big && View.clean(e.id)) return; // ร่างอเวคใช้ท่าใน awake.js
    const x = hitX(v), X = e.x + 46, y = GY + (e.y || 0) - 134, c = KIND[kind], go = Math.max(90, x - X + 40); v.add({ k: 'roar', n: 'lionroar_s', x: e.x - 4, y, w: 112, hit: .42, delay: .02, life: .95, kind });
    for (let i = 0; i < 5; i++) v.add({ k: 'howl', x: X, y, ty: GY - 42, go, r: 62, delay: .3 + i * .075, life: .36, kind });
    olives(v, X, go, .32, 16); v.add({ k: 'shock', x, y: GY + 6, r: 130, kind, delay: .5, life: .5 }); v.add({ k: 'cut', x, y: GY - 42, r: 130, h: 9, a: 0, delay: .5, life: .3, kind });
    for (let i = 0; i < 16; i++) v.add({ k: 'dot', x: x + rnd(-60, 50), y: GY - rnd(4, 70), vx: rnd(40, 240), vy: rnd(-140, 10), g: 240, delay: .5 + rnd(0, .1), life: rnd(.4, .7), c: c[i % 3], r: 2 + i % 3 });
  },
  starbow(v, e, kind, big) {
    if (big && View.clean(e.id)) return; // ร่างอเวคใช้ท่าใน awake.js
    const x = hitX(v), y = GY - 150 - Math.min(40, v.top * .15); v.add({ k: 'constel', x: x - 10, y, r: big ? 66 : 56, delay: .04, life: 1.1, kind });
    for (let i = 0; i < e.n; i++) { const d = .4 + i * .1, h = GY - 50 + [0, 20, -20][i % 3]; v.add({ k: 'lance', x: e.x + 26, y: h, go: 470, w: big ? 12 : 9, delay: d - .1, life: .42, kind }); v.add({ k: 'shock', x, y: GY + 4, r: 60 + i * 26, kind, delay: d, life: .45 }); for (let j = 0; j < 8; j++) v.add({ k: 'dot', x: x + rnd(-80, 80), y: h + rnd(-12, 12), vx: rnd(20, 180), vy: rnd(-120, 40), g: 260, delay: d, life: .5, c: KIND[kind][j % 3], r: 2 + j % 2 }); }
    for (let i = 0; i < (big ? 12 : 8); i++) { const q = x + rnd(-110, 110), d = .5 + i * .035; v.add({ k: 'arrow', x: q, y: GY + rnd(-4, 12), dx: 24, dy: 200, delay: d, life: .2, kind }); v.add({ k: 'glow', x: q, y: GY, r: 20, ry: 11, c: KIND[kind][0], delay: d + .2, life: .22 }); }
    for (const u of team(v)) { v.add({ k: 'shock', x: u.x, y: GY + u.y, r: 30, delay: .45, life: .5, kind }); v.add({ k: 'spark', x: u.x + rnd(-14, 14), y: GY + u.y - rnd(40, 80), r: 8, delay: rnd(.45, .7), life: .4, c: KIND[kind][2] }); }
    boomAt(v, x, GY + 2, .5, kind, 110);
  },
  // อรุณรุ่งกลางทีม ขนนกแสงโปรยและเสาแสงอุ่นให้ทุกคน
  dawn(v, e, kind, big) {
    const l = team(v), x = l.reduce((a, u) => a + u.x, 0) / l.length; v.add({ k: 'sunrise', x, y: GY + 6, r: big ? 60 : 48, delay: .15, life: 1.05, kind });
    for (const u of l) { v.add({ k: 'moonray', x: u.x, y: GY + u.y + 2, w: 22, delay: .35, life: .85, kind }); v.add({ k: 'shock', x: u.x, y: GY + u.y, r: 40, delay: .5, life: .55, kind }); for (let i = 0; i < (big ? 8 : 6); i++) v.add({ k: 'feather', x: u.x + rnd(-32, 32), y: GY + u.y - rnd(70, 140), vy: rnd(35, 70), s: rnd(0, 6), delay: rnd(.2, .6), life: 1, kind: i % 2 ? 'petal' : kind }); for (let i = 0; i < 6; i++) v.add({ k: 'dot', x: u.x + rnd(-24, 24), y: GY + u.y, vx: rnd(-10, 10), vy: rnd(-120, -50), delay: rnd(.45, .8), life: .7, c: KIND[kind][i % 3], r: 2 + i % 2 }); v.add({ k: 'spark', x: u.x + rnd(-16, 16), y: GY + u.y - rnd(40, 80), r: 9, delay: rnd(.5, .75), life: .4, c: '#fff6c8' }); }
  },
  // มังกรน้ำพุ่งจากดาบ กวาดทั้งแถวแล้วระเบิดเป็นคลื่น
  serpent(v, e, kind, big) {
    const x = hitX(v); v.add({ k: 'serpent', x: e.x + 14, y: GY - 34, go: 480 + v.ox - e.x, h: 74, r: big ? 19 : 15, delay: .16, life: 1, kind }); if (big) v.add({ k: 'serpent', x: e.x + 4, y: GY - 14, go: 440 + v.ox - e.x, h: -10, r: 11, delay: .28, life: .95, kind });
    for (let i = 0; i < 4; i++) v.add({ k: 'geyser', x: x - 66 + i * 44, y: GY + 8 + i % 2 * 4, h: 60 + i % 2 * 26, delay: .5 + i * .05, life: .7, kind }); for (let i = 0; i < 14; i++) v.add({ k: 'bubble', x: x + rnd(-120, 120), y: GY - rnd(0, 30), vy: rnd(-95, -40), delay: rnd(.45, .8), life: .9, r: rnd(2, 7) | 0 }); boomAt(v, x, GY + 2, .5, kind, 118);
  },
  // ขวานคู่หมุนผ่านทั้งแถวแล้วย้อนกลับ รอบละ 1 คู่
  axes(v, e, kind, big) {
    const x = hitX(v), go = Math.min(480 + v.ox - 20, x + 90) - e.x - 20; for (let i = 0; i < e.n; i++) { const d = .45 + i * .14; for (const s of [1, -1]) v.add({ k: 'axe', x: e.x + 20, y: GY - 44 + s * 12, go: go - i * 14, dy: s * 26, r: big ? 34 : 27, s, delay: d - .25, life: .66, kind }); v.add({ k: 'cut', x: x + rnd(-30, 30), y: GY - 44 + rnd(-12, 12), a: i % 2 ? .35 : -.35, r: 130, h: 9, delay: d, life: .32, kind }); v.add({ k: 'shock', x, y: GY + 4, r: 70 + i * 20, delay: d, life: .45, kind }); }
    for (let i = 0; i < 26; i++) v.add({ k: 'dot', x: x + rnd(-120, 120), y: GY - rnd(0, 90), vx: rnd(-90, 90), vy: rnd(-110, -20), g: 90, delay: rnd(.4, .95), life: rnd(.5, .9), c: KIND[kind][i % 3], r: 2 + i % 3 }); boomAt(v, x, GY + 2, .45 + (e.n - 1) * .14, kind, 105);
  },
  // สมอเรือทิ้งดิ่งลงกลางศัตรู น้ำพุ่งไล่ออกสองข้าง
  anchor(v, e, kind, big) {
    if (big && View.clean(e.id)) return; // ร่างอเวคใช้ท่าโซ่ใน awake.js
    const x = hitX(v), n = big ? 9 : 7; if (!big) mini(v, 'anchor_s', x, .5, kind); v.add({ k: 'tide', x: e.x - 10, y: GY + 18, go: 460, h: big ? 84 : 64, delay: .3, life: .9, kind });
    for (let i = 0; i < n; i++) { const o = i - (n - 1) / 2; v.add({ k: 'geyser', x: x + o * 32, y: GY + 8 + i % 2 * 4, h: 112 - Math.abs(o) * 16 + (big ? 24 : 0), delay: .5 + Math.abs(o) * .05, life: .75, kind }); }
    for (let i = 0; i < 16; i++) v.add({ k: 'bubble', x: x + rnd(-120, 120), y: GY - rnd(0, 30), vy: rnd(-95, -40), delay: rnd(.5, .85), life: .9, r: rnd(2, 7) | 0 }); boomAt(v, x, GY + 2, .5, kind, 118);
  },
  // ดาวตกทั้งแถวศัตรู ประกายดาวลอยขึ้นรอบเพื่อนทุกคน
  starfall(v, e, kind, big) {
    const x = hitX(v), n = big ? 11 : 7; for (let i = 0; i < n; i++) { const q = x + ((i * 5 % n) / (n - 1) - .5) * 230, d = .5 + i * .05; v.add({ k: 'fallstar', w: 'star_s', x: q, y: GY + i % 3 * 5, s: i ? .7 + i % 3 * .15 : 1.15, delay: d - .34, life: .34, kind }); v.add({ k: 'shock', x: q, y: GY + 4, r: 34, delay: d, life: .4, kind }); for (let j = 0; j < 4; j++) v.add({ k: 'dot', x: q, y: GY, vx: rnd(-80, 80), vy: rnd(-140, -40), g: 300, delay: d, life: .5, c: KIND[kind][j % 3], r: 2 + j % 2 }); }
    for (const u of team(v)) { v.add({ k: 'shock', x: u.x, y: GY + u.y, r: 34, delay: .5, life: .55, kind }); for (let i = 0; i < 5; i++) v.add({ k: 'spark', x: u.x + rnd(-26, 26), y: GY + u.y - rnd(10, 95), r: rnd(5, 10), delay: rnd(.5, .95), life: .4, c: i % 2 ? '#fff6c8' : '#dff1ff' }); }
    boomAt(v, x, GY + 2, .5, kind, 100);
  },
  moonbeam(v, e, kind, big) {
    if (big && View.clean(e.id)) return; // ร่างอเวคใช้ท่าใน awake.js
    for (const u of v.g.units) { v.add({ k: 'moonray', x: u.x, y: GY + u.y + 2, w: 30, delay: .2, life: 1.05, kind }); for (let i = 0; i < 6; i++) v.add({ k: 'feather', x: u.x + rnd(-28, 28), y: GY + u.y - rnd(70, 130), vy: rnd(35, 70), s: rnd(0, 6), delay: rnd(.2, .6), life: 1, kind }); v.add({ k: 'spark', x: u.x + rnd(-18, 18), y: GY + u.y - rnd(30, 90), r: 9, delay: rnd(.4, .8), life: .4, c: '#fff' }); } },
};
// ท่าที่มีดวงดาวใหญ่ลอยหลังฉาก
// ร่างปกติ: ภาพเล็กลอยหลังตัว [ภาพ, สูงจากเท้า] (ร่างอเวคใช้ SPIRIT ใน awake.js ตัวใหญ่กว่า) ใช้แทนดวงดาวใน ORB
const MINI = { eos: ['sun_s', 138], asteria: ['astrolabe_s', 138], selene: ['moonwing_s', 138], hypnos: ['ram_s', 152], thetis: ['lyre_s', 142], chloris: ['flower_s', 132], orion: ['bow_s', 122] };
const CARE = ['bloom', 'song', 'moonbeam', 'vines', 'dawn', 'revel', 'firmament', 'prism']; // ท่าช่วยทีม
const ORB = { slash: 'sun', meteor: 'moon', eclipse: 'dark', moonbeam: 'moon', claw: 'moon', inferno: 'sun', dawn: 'sun' };

View.fx = { DRAW, olives, hands, chains, potion, cheer, tipsy, WINE, span, GY, glow, crescent, env, rnd, team, hitX, first, boomAt };

// วงแสงที่ตัวและจุดที่โดน แทนภาพท่า ใช้ตอนตั้งต่ำ (มีแค่นี้) และกลาง (บวกแสงระเบิดกับประกาย)
const plain = (v, e, kind) => {
  const y = GY + (e.y || 0), at = View.hitAt(e); v.add({ k: 'shock', x: e.x, y, r: 46, kind, life: .4 });
  if (CARE.includes(e.look)) for (const u of team(v)) v.add({ k: 'shock', x: u.x, y: GY + u.y, r: 30, delay: at, life: .4, kind }); else v.add({ k: 'shock', x: hitX(v), y: GY + 4, r: 70, delay: at, life: .4, kind });
  if (!View.level) return; const c = KIND[kind], l = CARE.includes(e.look) ? team(v) : [{ x: hitX(v), y: 0 }];
  for (const u of l) { const n = 16 / l.length; v.add({ k: 'glow', x: u.x, y: GY + u.y - 40, r: l.length > 1 ? 50 : 100, c: c[0], delay: at, life: .4 }); for (let i = 0; i < n; i++) v.add({ k: 'dot', x: u.x + rnd(-24, 24), y: GY + u.y - rnd(0, 50), vx: rnd(-90, 90), vy: rnd(-130, -40), g: 200, delay: at, life: rnd(.4, .7), c: c[i % 3], r: 3 }); }
};
// ระดับเอฟเฟกต์สกิล (View.level ตั้งใน ui.js): 2 สูง = เต็ม, 1 กลาง = ไม่มีภาพท่าและภาพคู่กาย (ผู้ใช้กำหนด) เหลือฉากมืด วงเวท แสงระเบิด จอสั่นครึ่งเดียว, 0 ต่ำ = plain อย่างเดียว
P.ultStart = function (e) {
  const cut = View.cut && !this.foe; // คัตซีนแยกจากระดับเอฟเฟกต์ (ผู้ใช้กำหนด) มีได้ทุกระดับ
  if (cut) this.cuts = (this.cuts || []).filter(s => s.id !== e.id).concat({ id: e.id, kind: DATA.heroes[e.id].kind, t: 0, at: View.hitAt(e), life: View.cutLife(e), care: CARE.includes(e.look) });
  if (!View.level) return plain(this, e, DATA.heroes[e.id].kind); if (View.level < 2) e = Object.assign({}, e, { awake: false });
  const kind = DATA.heroes[e.id].kind, c = KIND[kind], big = e.awake, y = GY + (e.y || 0);
  const q = this.ult = { t: 0, life: LIFE, x: e.x, y, kind, big, id: e.id, look: e.look, tx: hitX(this), cut };
  for (let i = 0; i < (big ? 26 : 18); i++) this.add({ k: 'suck', x: e.x, y: y - 48, a: rnd(0, 6.28), d: rnd(50, 95), delay: rnd(0, .14), life: rnd(.2, .32), c: c[i % 3] });
  const clean = big && View.clean(e.id); if (!clean) this.add({ k: 'glow', x: e.x, y: y - 48, r: 78, c: c[0], delay: .32, life: .38 }); this.add({ k: 'shock', x: e.x, y, r: 74, kind, delay: .34, life: .45 }); if (big && !clean) this.add({ k: 'pillar', x: e.x, y, w: 26, delay: .06, life: .55, kind });
  if (View.level < 2) plain(this, e, kind); else if (ULT[e.look]) ULT[e.look](this, e, kind, big);
  // กล้องซูมเข้าหาตัวตอนรวมพลัง แล้วกระแทกไปที่ศัตรูตรงจังหวะดาเมจ (ท่าช่วยทีมซูมนุ่มๆ อยู่ที่ตัว)
  const care = CARE.includes(e.look), at = View.hitAt(e); this.cam = { t: 0, at, x: e.x, tx: care ? e.x : q.tx, z: big ? .13 : .07, care };
  if (!big && !care) this.add({ k: 'lines', x: q.tx, y: GY - 50, kind, delay: at, life: .24 });
  if (big) { this.quakes = (this.quakes || []).concat(View.awakeStart(this, e, q, kind)); return; } // ฉากอเวคอยู่ใน awake.js
  this.quakes = (this.quakes || []).concat({ t: .5, v: (e.look === 'quake' ? 6 : care ? 0 : 4) * (View.level < 2 ? .5 : 1) });
};

// คัตซีนอัลติ (ผู้ใช้ให้เพิ่ม 2027-01-02): ฉากดำสนิท เหลือฮีโร่ที่ใช้ท่าตัวใหญ่ใต้ไฟส่อง พอท่าโดนจึงค่อยเห็นคนอื่นลางๆ  ภาพล้วน เกมไม่หยุดและดาเมจไม่เปลี่ยน
// list = [{ draw, u: ฮีโร่ฝั่งเรา }] เรียงหลังไปหน้า  back = วาด ultBack  ชื่อท่าอยู่ใน cutScene() ของ ui.js  ปล่อยพร้อมกันหลายคน = เด่นทุกคน
View.cut = false; View.cutLife = e => Math.max(e.awake ? 1.75 : 1.3, View.hitAt(e) + .8);
P.stage = function (k, dt, list, back) {
  const l = this.cuts = (this.cuts || []).filter(s => (s.t += dt) < s.life); let A = 0;
  for (const s of l) { s.a = Math.min(1, s.t / .09, (s.life - s.t) / .25); A = Math.max(A, s.a * (s.t < s.at ? 1 : Math.max(s.care ? .5 : .74, 1 - (s.t - s.at) * 2))); }
  this.cutA = View.cut ? A : 0; if (!this.cutA) { back(); for (const o of list) o.draw(); return; }
  const on = o => o.u && !o.u.dead && l.find(s => s.id === o.u.id); for (const o of list) if (!on(o)) o.draw();
  k.fillStyle = `rgba(3,1,8,${(A * .97).toFixed(3)})`; k.fillRect(-20 - this.ox, -this.top - 20, this.w + 40, 310 + this.top);
  for (const o of list) { const s = on(o); if (!s) continue; const c = KIND[s.kind], x = o.u.x, y = GY + o.u.y; // ลำแสงส่องจากบนลงที่ตัว
    k.save(); k.globalCompositeOperation = 'lighter'; const g = k.createLinearGradient(0, -this.top, 0, y); g.addColorStop(0, c[0] + '00'); g.addColorStop(1, c[0] + '66'); k.globalAlpha = s.a; k.fillStyle = g; k.beginPath(); k.moveTo(x - 16, -this.top); k.lineTo(x + 16, -this.top); k.lineTo(x + 82, y); k.lineTo(x - 82, y); k.fill(); k.restore(); glow(k, c[0], x, y, 100, s.a * .7, 24); }
  back();
  for (const o of list) if (on(o)) o.draw(); // ขนาดเท่าเดิม ไม่ขยาย (ผู้ใช้กำหนด)
};
// ชั้นหลังตัวละคร: ฉากมืด ดวงดาวใหญ่ แฉกแสง วงเวท
P.ultBack = function (k, dt) {
  const q = this.ult, on = q && q.t < q.life - .3 ? 1 : 0; this.dim = (this.dim || 0) + (on - (this.dim || 0)) * Math.min(1, dt * (on ? 11 : 6));
  if (this.quakes) this.quakes = this.quakes.filter(s => { if ((s.t -= dt) > 0) return true; this.shake = Math.max(this.shake, s.v); });
  if (this.dim > .02 && !this.cutA) { k.fillStyle = `rgba(14,6,32,${(this.dim * .58).toFixed(3)})`; k.fillRect(-10 - this.ox, -this.top - 10, this.w + 20, 290 + this.top); }
  if (!q) return; q.t += dt; const f = q.t / q.life; if (f >= 1) { this.ult = null; return; }
  const c = KIND[q.kind], a = env(f, .16, .3), spin = calm.matches ? 0 : q.t, orb = View.level > 1 && ORB[q.look];
  if (q.big) View.awakeBack(this, k, q, dt);
  const m = View.level > 1 && !q.big && MINI[q.id]; if (m) { const g = Math.min(1, f * 5), y = q.y - m[1] + sin(q.t * 4) * 3; glow(k, c[0], q.x, y, 95 * g, a * .8); View.pic(k, m[0], q.x, y, 0, a, 0, .5, .5, g < 1 ? .4 + g * .6 : 1); }
  if (orb && !q.solo && !m) this.orb(k, orb, orb === 'sun' ? q.x + 60 : 350, GY - 142 - Math.min(40, this.top * .15), (q.big ? 48 : 38) * Math.min(1, f * 5), a, c);
  if (q.top) q.top();
  const clean = q.big && View.clean(q.id);
  if (!clean) { k.save(); k.translate(q.x, q.y - 48); k.rotate(spin * .7); k.globalCompositeOperation = 'lighter'; k.globalAlpha = a * .3; const ray = k.createRadialGradient(0, 0, 20, 0, 0, 230); ray.addColorStop(0, c[0]); ray.addColorStop(1, c[1] + '00'); k.fillStyle = ray; for (let i = 0; i < 10; i++) { k.rotate(PI / 5); k.beginPath(); k.moveTo(0, 0); k.lineTo(230, -17 - i % 2 * 13); k.lineTo(230, 17 + i % 2 * 13); k.fill(); } k.restore();
  glow(k, c[1], q.x, q.y - 46, 96, a * .75); }
  // วงเวทใต้เท้า
  const R = (q.big ? 58 : 48) * Math.min(1, f * 6); glow(k, c[0], q.x, q.y + 2, R * 1.35, a * (clean ? .3 : .8), R * .45);
  k.save(); k.translate(q.x, q.y + 2); k.scale(1, .3); k.rotate(spin * 2.2); k.globalAlpha = a; k.strokeStyle = c[2]; k.lineWidth = 3; for (const r of [1, .82]) { k.beginPath(); k.arc(0, 0, R * r, 0, 7); k.stroke(); } k.strokeStyle = c[0]; for (let s = 0; s < 2; s++) { k.beginPath(); for (let i = 0; i < 3; i++) { const g = i * PI * 2 / 3 + s * PI; k[i ? 'lineTo' : 'moveTo'](cos(g) * R * .82, sin(g) * R * .82); } k.closePath(); k.stroke(); } k.restore();
};
// ซูมทั้งฉากด้วยการวาดภาพที่เสร็จแล้วซ้ำลงไป เรียกก่อนวาดตัวเลขและแถบบอส  b = View ของฝั่งศัตรู (กลับซ้ายขวา)
P.lens = function (k, dt, b) {
  let best = 0, x = 0; for (const v of b ? [this, b] : [this]) {
    const m = v.cam; if (!m) continue; m.t += dt; const u = m.t - m.at; if (u > .45) { v.cam = null; continue; }
    const z = m.z * (u < 0 ? (1 - (1 - m.t / m.at) ** 2) * .8 : (1 - u / .45) ** 2 * (m.care ? .8 : 1.2)), go = Math.max(0, Math.min(1, (u + .12) / .14)), px = m.x + (m.tx - m.x) * go;
    if (z > best) { best = z; x = v === this ? px : 480 - px; }
  }
  if (best < .004 || calm.matches) return; const w = this.w, h = 270 + this.top, z = 1 + best, X = Math.max(0, Math.min(w, x + this.ox)), Y = GY - 50 + this.top;
  k.save(); k.setTransform(1, 0, 0, 1, 0, 0); k.globalAlpha = 1; k.imageSmoothingEnabled = false; k.drawImage(this.cv, X - X / z, Y - Y / z, w / z, h / z, 0, 0, w, h); k.restore();
};
P.orb = function (k, type, x, y, r, a, c) {
  if (type === 'sun') { glow(k, '#ff7a2a', x, y, r * 3, a * .8); glow(k, '#ffd24a', x, y, r * 1.9, a); k.globalAlpha = a; k.fillStyle = '#ffd24a'; k.beginPath(); k.arc(x, y, r, 0, 7); k.fill(); k.fillStyle = '#fff6c8'; k.beginPath(); k.arc(x, y, r * .78, 0, 7); k.fill(); }
  else if (type === 'dark') { glow(k, c[1], x, y, r * 3, a); glow(k, c[0], x, y, r * 1.8, a); k.globalAlpha = a; k.fillStyle = c[2]; k.beginPath(); k.arc(x, y, r + 2, 0, 7); k.fill(); k.fillStyle = '#12071f'; k.beginPath(); k.arc(x - 1, y + 1, r, 0, 7); k.fill(); }
  else { glow(k, c[1], x, y, r * 2.8, a * .9); k.globalAlpha = a; k.fillStyle = c[2]; k.beginPath(); k.arc(x, y, r, 0, 7); k.fill(); k.fillStyle = '#e3cf9c'; for (const [i, j, s] of [[-.35, -.2, .2], [.3, .25, .26], [.1, -.5, .13], [-.3, .45, .14]]) { k.beginPath(); k.arc(x + i * r, y + j * r, s * r, 0, 7); k.fill(); } }
  k.globalAlpha = 1;
};
P.ultEffect = function (p, f, k, c) { if (DRAW[p.k]) DRAW[p.k](this, p, f, k, c); };
})();
