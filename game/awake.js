// เอฟเฟกต์เฉพาะร่างอเวค (ดาวแดง) ต่อจาก ult.js: ฟ้าเปลี่ยนเป็นแดนของธาตุ ร่างเงายักษ์ ท่าปิดฉากของแต่ละ look และโจมตีปกติแบบอเวค
// เป็นภาพล้วน ไม่ยุ่งกับดาเมจ  FINISH = ท่าปิดฉากหน้าตัวละคร, SPIRIT = ภาพคู่กายหลังตัวละคร, REALM = สีฟ้าของแต่ละธาตุ
(function () {
'use strict';
const { KIND } = View, { DRAW, GY, glow, crescent, env, rnd, team, hitX, first, boomAt } = View.fx, P = View.prototype, PI = Math.PI, sin = Math.sin, cos = Math.cos, INK = '#1c0d16';
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const REALM = { fire: ['#2a0710', '#8f1f12', '#ff9a3a'], water: ['#04123a', '#0d4a8f', '#5fd0ff'], moon: ['#0d0530', '#4a1f96', '#c08cff'], leaf: ['#04261f', '#1b6b3c', '#c8f07a'] };
const SIDES = { fire: 5, water: 6, moon: 8, leaf: 4 };
const CARE = ['bloom', 'song', 'moonbeam', 'vines', 'dawn']; // ท่าช่วยทีม: แสงนุ่ม ไม่มีแรงระเบิด
const poly = (k, l) => { k.beginPath(); l.forEach(([x, y], i) => k[i ? 'lineTo' : 'moveTo'](x, y)); k.closePath(); };

// ---------- อาวุธยักษ์เป็นภาพ fx_<ชื่อ> (ปลายอยู่ล่างสุดของภาพ ปักที่ p.x, p.y)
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
  // ศรวิ่งโค้งไปปักที่ tx, ty (ถึงตอนจบ life) up = โค้งขึ้น (ลบ) หรือลง
  seek(v, p, f, k, c) {
    const mx = (p.x + p.tx) / 2 - 20, my = (p.y + p.ty) / 2 + p.up, at = u => [(1 - u) ** 2 * p.x + 2 * u * (1 - u) * mx + u * u * p.tx, (1 - u) ** 2 * p.y + 2 * u * (1 - u) * my + u * u * p.ty], u = f * f * .5 + f * .5, [x, y] = at(u), [X, Y] = at(Math.max(0, u - .04)), r = f ? Math.atan2(y - Y, x - X) : 0;
    k.save(); k.lineCap = 'round'; for (const [q, w, o] of [[c[1], 9, .4], ['#ffd24a', 5, .7], ['#fffbe0', 2, 1]]) { k.strokeStyle = q; for (let i = 0; i < 8; i++) { const a = u * (1 - i * .07), b = u * (1 - (i + 1) * .07); k.globalAlpha = o * (1 - i / 8); k.lineWidth = w * (1 - i / 10); k.beginPath(); k.moveTo(...at(a)); k.lineTo(...at(b)); k.stroke(); } } k.restore();
    View.pic(k, 'stararrow', x, y, 0, 1, r - PI / 2, .5, 1);
  },
  // ดาวห้าแฉก: มุมติดตอนศรปัก เส้นลากต่อกัน สว่างขึ้นจนระเบิดที่ p.end
  starnet(v, p, f, k, c) {
    const t = p.t, e = t / p.end, a = t < p.end ? 1 : Math.max(0, 1 - (t - p.end) / .3), z = t < p.end ? 1 : 1 + (t - p.end) * 1.2, at = i => [p.x + (p.P[i][0] - p.x) * z, p.y + (p.P[i][1] - p.y) * z]; k.save(); k.lineCap = 'round';
    for (const [q, w, o] of [[c[1], 8, .4], ['#ffd24a', 4, .8], ['#fffbe0', 1.5 + e, 1]]) { k.strokeStyle = q; k.globalAlpha = a * o; k.lineWidth = w; for (let i = 0; i < 5; i++) { const g = Math.max(0, Math.min(1, (t - (p.at[i + 1] ?? p.at[4] + .06) + .06) / .06)); if (!g) continue; const [x, y] = at(i), [X, Y] = at((i + 1) % 5); k.beginPath(); k.moveTo(x, y); k.lineTo(x + (X - x) * g, y + (Y - y) * g); k.stroke(); } }
    for (let i = 0; i < 5; i++) { if (t < p.at[i]) continue; const [x, y] = at(i), r = 6 + sin(t * 24 + i) * 1.5 + e * 3; glow(k, '#ffd24a', x, y, r * 2.6, a * .6); k.globalAlpha = a; k.fillStyle = '#fffbe0'; poly(k, Array.from({ length: 8 }, (_, j) => { const h = j * PI / 4, R = j % 2 ? r * .36 : r * 1.5; return [x + cos(h) * R, y + sin(h) * R]; })); k.fill(); } k.restore();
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
// ภาพวงกลมบนพื้นใต้เท้า (วาดหลังตัวละคร ใช้ใน q.floor) R = รัศมี spin = รอบหมุน
const ground = (k, n, x, R, c, a, rot = 0) => { const i = View.img['fx_' + n], w = R * 2; if (!i || !i.width || w < 2) return; glow(k, c, x, GY + 8, w * .62, a * .5, w * .2); k.save(); k.globalAlpha = a; k.translate(x, GY + 8); k.scale(w / i.width, w / i.width * .3); k.rotate(calm.matches ? 0 : rot); k.drawImage(i, -i.width / 2, -i.height / 2); k.restore(); };
const FINISH = {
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
  // เซอร์ซี: วงเวทสุริยะเปิดบนพื้นใต้ศัตรู เปลวไฟล้อมวง แล้วฟีนิกซ์เกิดใหม่ผุดขึ้นจากวงเวท (วาดหลังศัตรู) กระพือปีกและทะยานขึ้นฟ้า
  inferno(v, e, kind, t) {
    const x = hitX(v), q = v.ult, c = KIND[kind], R = 124; q.floor = (k, a) => {
      ground(k, 'sunsigil', x, R * (1 - (1 - Math.min(1, q.t / .35)) ** 3), c[1], a, q.t * 2.4);
      const u = q.t - t + .16; if (u < 0) return; const g = 1 - (1 - Math.min(1, u / .22)) ** 3, up = Math.max(0, (u - .78) / .42), y = GY + 10 + (1 - g) * 230 - sin(u * 7) * 4 * g - up * up * 260, A = Math.min(1, a * 1.4) * Math.max(0, 1 - up), f = 1 + sin(u * 15) * .07;
      glow(k, c[1], x, y - 120, 150, A * g * .6); k.save(); k.beginPath(); k.rect(-v.ox - 10, -v.top - 10, v.w + 20, GY + 18 + v.top); k.clip(); k.translate(x, 0); k.scale(f, 1); View.pic(k, 'phoenix_back', 0, y, 268, A, 0, .5, 1); k.restore();
    };
    for (let i = 0; i < 22; i++) v.add({ k: 'suck', x, y: GY + 4, a: rnd(-3.1, 0), d: rnd(70, 150), delay: rnd(.05, t - .15), life: rnd(.22, .34), c: c[i % 3] });
    for (let i = 0; i < 5; i++) { const g = PI * i / 4; v.add({ k: 'spike', n: 'flame', h: 1.65, x: x - cos(g) * R * .92, y: GY + 10 + sin(g) * R * .24, w: 34 + sin(g) * 12, m: i % 2 ? -1 : 1, delay: .16 + i * .035, life: t + .72 - i * .035, kind }); }
    v.add({ k: 'shock', x, y: GY + 8, r: 180, kind, delay: t, life: .55 }); v.add({ k: 'dome', x, y: GY + 8, r: 112, a: .35, kind, delay: t, life: .45 });
    for (let i = 0; i < 26; i++) v.add({ k: 'dot', x: x + rnd(-110, 110), y: GY + rnd(-10, 14), vx: rnd(-14, 14), vy: rnd(-210, -80), delay: t + rnd(0, .7), life: rnd(.6, 1), c: c[i % 3], r: 2 + i % 3 });
  },
  // โอไรออน: ศรดาวพุ่งออกเป็นพัด วิ่งโค้งไปปักทีละมุม ลากเส้นต่อกันเป็นดาวห้าแฉกคร่อมศัตรู แล้วระเบิดพร้อมกันทุกมุม
  starbow(v, e, kind, t) {
    const x = Math.min(hitX(v), 400 + v.ox), y = GY - 58, R = 84, P5 = Array.from({ length: 5 }, (_, i) => [x + sin(i * PI * 4 / 5) * R, y - cos(i * PI * 4 / 5) * R * .8]), at = P5.map((_, i) => t - .1 + i * .06), end = t + .5;
    P5.forEach(([X, Y], i) => { v.add({ k: 'seek', x: e.x + 24, y: GY - 48, tx: X, ty: Y, up: [-120, 60, -80, 40, -30][i], delay: at[i] - .32, life: .32, kind }); v.add({ k: 'shock', x: X, y: Y, r: 26, delay: at[i], life: .3, kind }); });
    v.add({ k: 'starnet', P: P5, at: at.map(u => u - at[0]), end: end - at[0], x, y, delay: at[0], life: end - at[0] + .3, kind });
    for (const [X, Y] of P5) { v.add({ k: 'glow', x: X, y: Y, r: 44, c: '#ffd24a', delay: end, life: .35 }); for (let i = 0; i < 7; i++) v.add({ k: 'dot', x: X, y: Y, vx: rnd(-170, 170), vy: rnd(-190, 60), g: 260, delay: end, life: rnd(.4, .7), c: i % 2 ? '#ffd24a' : KIND[kind][i % 3], r: 2 + i % 3 }); }
    v.add({ k: 'shock', x, y: GY + 6, r: 170, kind, delay: end, life: .5 }); v.add({ k: 'dome', x, y: GY + 6, r: 100, a: .4, kind, delay: end, life: .4 });
    for (const u of team(v)) { v.add({ k: 'shock', x: u.x, y: GY + u.y, r: 34, delay: t, life: .5, kind }); v.add({ k: 'spark', x: u.x + rnd(-14, 14), y: GY + u.y - rnd(40, 80), r: 8, delay: t + rnd(0, .2), life: .4, c: '#ffd24a' }); }
  },
  // มังกรยักษ์ดิ่งจากฟ้าลงกลางศัตรู คลื่นซัดตาม
  serpent(v, e, kind, t) { const x = hitX(v); v.add({ k: 'serpent', x: -v.ox - 40, y: GY - 60, go: x + 130 + v.ox, h: 130, r: 34, kind, delay: t - .4, life: 1.15 }); slam(v, x, t, kind, 165); v.add({ k: 'tide', x: 60, y: GY + 18, go: 470, h: 96, delay: t - .1, life: .95, kind }); for (const o of [-96, 0, 96]) v.add({ k: 'twister', x: x + o, y: GY + 10, h: o ? 160 : 210, r: o ? 30 : 46, delay: t + .05, life: .95, kind }); },
  // กลอคัส: ควงสมอติดโซ่เหนือหัว เหวี่ยงไปเกี่ยวท้ายแถวศัตรู แล้วกระชากลากกลับมา น้ำแตกตามรอยลาก
  anchor(v, e, kind, t) {
    const go = Math.min(462 + v.ox, hitX(v) + 48), end = t + .44; v.add({ k: 'hook', x: e.x + 16, y: GY - 44, go, hit: t - .03, kind, delay: .03, life: t + .62 });
    v.add({ k: 'shock', x: go, y: GY + 8, r: 130, kind, delay: t, life: .5 }); v.add({ k: 'dome', x: go, y: GY + 6, r: 54, a: .4, kind, delay: t, life: .35 }); v.add({ k: 'crack', x: e.x + 80, y: GY + 10, n: Math.max(4, (go - e.x - 80) / 10 | 0), delay: t + .12, life: .8, kind });
    for (let i = 0; i < 5; i++) v.add({ k: 'shock', x: go - (go - e.x - 90) * i / 4, y: GY + 8, r: 60, kind, delay: t + .12 + i * .075, life: .4 });
    v.add({ k: 'shock', x: e.x + 90, y: GY + 8, r: 120, kind, delay: end, life: .5 }); for (let i = 0; i < 18; i++) v.add({ k: 'dot', x: e.x + 90 + rnd(-24, 24), y: GY, vx: rnd(-150, 150), vy: rnd(-290, -110), g: 560, delay: end, life: rnd(.5, .8), c: KIND[kind][i % 3], r: rnd(3, 6) | 0 });
  },
  // ดาวตกยักษ์ลงกลางศัตรู ดาวดวงเล็กร่วงทั้งจอ เสาแสงให้ทั้งทีม
  starfall(v, e, kind, t) { const x = hitX(v); v.add({ k: 'fallstar', w: 'star', x, y: GY - 6, L: 330, delay: t - .42, life: .42, kind }); slam(v, x, t, kind, 150); v.add({ k: 'pillar', x, y: GY + 6, w: 34, delay: t, life: .6, kind }); for (let i = 0; i < 12; i++) v.add({ k: 'fallstar', w: 'star_s', x: -v.ox + 40 + i * (440 + v.ox * 2) / 11, y: GY - 60 - i * 37 % 110, s: .5 + i % 3 * .1, L: 170, delay: .25 + (i * 5 % 12) * .08, life: .45, kind }); for (const u of team(v)) v.add({ k: 'pillar', x: u.x, y: GY + u.y, w: 8, delay: t, life: .65, kind }); },
  // ขวานทองยักษ์จามจากฟ้า กรงเล็บหมีตะปบซ้ำ
  axes(v, e, kind, t) { const x = hitX(v); v.add({ k: 'weapon', w: 'axe', x, y: GY + 10, kind, delay: t - .3, life: 1.15 }); slam(v, x, t, kind, 160); for (const s of [1, -1]) v.add({ k: 'claw', x: x + s * 50, y: GY - 60, r: 112, s, a: .4, delay: t + .12 + (s < 0 ? .1 : 0), life: .5, kind: 'fire' }); v.add({ k: 'twister', x, y: GY + 10, h: 200, r: 64, delay: t + .02, life: .85, kind }); },
  // อรุณเต็มฟ้า: เสาแสงให้ทุกคน ขนนกทองและกลีบชมพูโปรยทั้งจอ
  dawn(v, e, kind) { const l = team(v), x = l.reduce((a, u) => a + u.x, 0) / l.length; v.add({ k: 'sunrise', x, y: GY + 8, r: 96, a: .45, delay: .3, life: 1.3, kind }); v.add({ k: 'dome', x, y: GY + 8, r: 180, a: .12, kind, delay: .45, life: 1 }); for (const u of l) v.add({ k: 'pillar', x: u.x, y: GY + u.y, w: 5, delay: .45, life: .6, kind }); for (let i = 0; i < 44; i++) v.add({ k: 'feather', x: rnd(-v.ox, 480 + v.ox), y: rnd(-v.top * .5, GY - 60), vy: rnd(40, 90), s: rnd(0, 6), delay: rnd(.2, 1), life: 1.1, kind: i % 2 ? 'petal' : kind }); },
  dance(v, e, kind, t) { const q = first(v, e); for (const d of [1, -1]) v.add({ k: 'weapon', w: 'saber', x: q.x + d * 10, y: GY + 8, a: d * .55, kind, delay: t - .3 + (d < 0 ? .06 : 0), life: 1.1 }); for (const a of [-.62, .62]) v.add({ k: 'cut', x: q.x, y: q.y, r: 330, h: 26, a, delay: t, life: .5, kind }); slam(v, q.x, t, kind, 120); for (const o of [-70, 70]) v.add({ k: 'twister', x: q.x + o, y: GY + 10, h: 150, r: 28, delay: .3, life: t + .3, kind }); },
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
const hitAt = e => ({ meteor: .46 + (e.n - 1) * .22, dance: .45 + (e.n - 1) * .12, claw: .45 + (e.n - 1) * .12, axes: .45 + (e.n - 1) * .14, rain: .3 + e.n * .09 })[e.look] || .5;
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
// n = fx_<n>, up = ลอยกลางอากาศสูงจากหัวเท่าไร (ไม่ใส่ = ผุดจากพื้น), m = ย่อภาพที่ลอย, dx = เยื้องจากตัว, c = สีแสง, clean = ท่าที่ภาพเยอะอยู่แล้ว ตัดวงเวทบนฟ้า เสาแสง และแสงรอบตัวออก (อ่านผ่าน View.clean), solo = เป็นดวงจันทร์เองแล้ว ไม่ต้องวาดดวงบนฟ้าซ้ำ
const SPIRIT = {
  suriyan: { n: 'lavadragon', dx: -62, c: '#c8321a', a: .3, solo: 1, clean: 1 }, tharawadi: { n: 'hippocampus', dx: -50, a: .35, solo: 1, clean: 1 }, chandra: { n: 'moon', up: 128, solo: 1 }, phana: { n: 'stag' }, orion: { n: 'bow', up: 116, dx: -24, c: '#ffd24a', clean: 1 }, circe: { n: 'sunsigil', up: 132, m: .66, solo: 1, clean: 1 },
  pan: { n: 'treant' }, chloris: { n: 'flower', up: 118, c: '#ff8fc0' }, triton: { n: 'shark', up: 80 }, hestia: { n: 'brazier' }, thetis: { n: 'lyre', up: 122 }, nyx: { n: 'owl', up: 96 },
  hephaestus: { n: 'golem', dx: -88, a: .35, clean: 1 }, selene: { n: 'moonwing', up: 138, m: .8, solo: 1, c: '#fff1b8', clean: 1 }, lycaon: { n: 'wolf', dx: -52, c: '#ff4f5c', a: .35, clean: 1 }, hypnos: { n: 'ram', up: 158, dx: -44 },
  eos: { n: 'sun', up: 140, c: '#ff8fc0' }, proteus: { n: 'dragon_back', dx: -6 }, atalanta: { n: 'bear', dx: 6, c: '#ffd24a' }, glaucus: { n: 'whale', dx: -84, a: .35, clean: 1 }, asteria: { n: 'astrolabe', up: 128, solo: 1, c: '#fff1b8' },
};
View.clean = id => !!(SPIRIT[id] && SPIRIT[id].clean);
const spirit = (v, k, q, S, g, a, c) => {
  const i = View.img['fx_' + S.n], fit = S.up ? 1 : Math.min(1, (GY + v.top) / i.height), W = i.width * fit, H = i.height * fit, /* จอเตี้ย: ย่อให้เห็นทั้งตัว */ t = calm.matches ? 0 : q.t, hit = q.t > q.hit - .15 && q.t < q.hit + .3 ? 1.06 : 1, x = Math.max(q.x + (S.dx || 0), W * .4 - v.ox);
  if (S.up) { const y = q.y - S.up + sin(t * 3) * 3, m = S.m || 1; glow(k, S.c || c[1], x, y, W * .65 * g * m, a * .7); View.pic(k, S.n, x, y, W * g * hit * m, a, sin(t * 1.5) * .03); }
  else { glow(k, S.c || c[1], x, GY - H * .5, W * .65 * g, a * (S.a || .7)); View.pic(k, S.n, x, GY + 8 + (1 - g) * H * .4 + sin(t * 4) * 2, W * hit, a, 0, .5, 1); }
};
View.awakeBack = function (v, k, q, dt) {
  const f = q.t / q.life, a = env(f, .12, .22), c = KIND[q.kind], [top, mid, low] = REALM[q.kind] || REALM.moon, L = -10 - v.ox, W = v.w + 20, T = -v.top - 10, spin = calm.matches ? 0 : q.t, g = 1 - (1 - Math.min(1, q.t / .4)) ** 3;
  // ฟ้าเปลี่ยนเป็นแดนของธาตุ
  const sky = k.createLinearGradient(0, T, 0, GY); sky.addColorStop(0, top); sky.addColorStop(.65, mid); sky.addColorStop(1, low); k.globalAlpha = a * .82; k.fillStyle = sky; k.fillRect(L, T, W, GY - T); k.globalAlpha = a * .45; k.fillStyle = top; k.fillRect(L, GY, W, 52);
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
    const S = SPIRIT[q.id], own = S && View.img['fx_' + S.n]; if (own && own.width) { q.solo = S.solo; spirit(v, k, q, S, g, a, c); }
    if (q.floor) q.floor(k, a);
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
