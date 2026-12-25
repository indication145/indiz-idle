// ฉากเปิดกาชา: คริสตัลชาร์จพลัง สีไล่ขึ้นทีละระดับจนถึงระดับที่ได้จริง แล้วแตกออก (ไม่หลอกสีที่สูงกว่าของจริง)
// Summon.play(canvas, ['N','SSR',...], { step(i), burst(k), done() }) คืนฟังก์ชันสำหรับแตะข้าม / Summon.sparks(canvas, ระดับ) = ประกายโปรยบนการ์ด
(function () {
'use strict';
const TIER = ['N', 'R', 'SR', 'SSR'], COL = { N: ['#dfe5f2', '#7f8aa6'], R: ['#8fd0ff', '#2f7fd0'], SR: ['#e0b0ff', '#9a4fe0'], SSR: ['#ffe07a', '#ff9d2e'], RED: ['#ffb0a0', '#e0392a'] };
const glow = View.glow, PI = Math.PI, rnd = (a, b) => a + Math.random() * (b - a), sin = Math.sin, cos = Math.cos, clamp = v => Math.max(0, Math.min(1, v)), out = f => 1 - (1 - f) ** 3;
const CHARGE = .9, STEP = .62;

// วนวาดจนกว่า canvas จะถูกถอดหรือหน้าต่างปิด ความละเอียดไม่เกิน 2 เท่า
function loop(cv, draw) {
  const k = cv.getContext('2d'); let last = performance.now(), W = 0, H = 0;
  const tick = now => {
    if (!cv.isConnected || !cv.closest('dialog').open) return; const d = Math.min(2, devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight;
    if (w !== W || h !== H) { W = w; H = h; cv.width = w * d; cv.height = h * d; } k.setTransform(d, 0, 0, d, 0, 0);
    const dt = Math.min(.05, Math.max(0, (now - last) / 1000)); last = now; if (draw(k, W, H, dt) !== false) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
// ประกายสี่แฉก
const star = (k, x, y, r, c) => { k.fillStyle = c; k.beginPath(); for (let i = 0; i < 8; i++) { const a = i * PI / 4 - PI / 2, q = i % 2 ? r * .18 : r; k.lineTo(x + cos(a) * q, y + sin(a) * q); } k.fill(); };
const bolt = (k, x, y, a, len, c) => { k.strokeStyle = c; k.beginPath(); k.moveTo(x, y); for (let i = 1; i < 7; i++) { const r = len * i / 6; k.lineTo(x + cos(a) * r + rnd(-9, 9), y + sin(a) * r + rnd(-9, 9)); } k.lineWidth = 4; k.globalAlpha = .4; k.stroke(); k.lineWidth = 1.5; k.globalAlpha = 1; k.stroke(); };
// คริสตัลเจียระไน cr = รอยร้าว 0-1
function crystal(k, x, y, r, c, spin, cr) {
  const w = r * .62, P = [-1, -.32 + sin(spin) * .3, .42 + sin(spin) * .3, 1]; k.save(); k.translate(x, y);
  for (let i = 0; i < 3; i++) { const a = P[i] * w, b = P[i + 1] * w; k.fillStyle = [c[1], '#fff', c[0]][i]; k.globalAlpha = i === 1 ? .95 : .9; k.beginPath(); k.moveTo(0, -r); k.lineTo(b, -r * .22); k.lineTo(a, -r * .22); k.fill(); k.fillStyle = [c[0], c[0], c[1]][i]; k.beginPath(); k.moveTo(a, -r * .22); k.lineTo(b, -r * .22); k.lineTo(0, r); k.fill(); }
  k.globalAlpha = 1; k.strokeStyle = '#fff'; k.lineWidth = 1.6; k.beginPath(); k.moveTo(0, -r); k.lineTo(w, -r * .22); k.lineTo(0, r); k.lineTo(-w, -r * .22); k.closePath(); k.stroke();
  if (cr > 0) { k.lineWidth = 2.5; k.beginPath(); for (const L of [[0, -.6, .2, -.2, -.05, .1, .15, .5], [.2, -.2, .45, -.05], [-.05, .1, -.35, -.1, -.45, -.18], [-.05, .1, -.18, .45]]) { const n = Math.max(2, Math.ceil(L.length / 2 * cr)); for (let i = 0; i < Math.min(n, L.length / 2); i++) k[i ? 'lineTo' : 'moveTo'](L[i * 2] * r, L[i * 2 + 1] * r); } k.stroke(); }
  k.restore();
}

function play(cv, list, on) {
  const best = Math.max(...list.map(r => TIER.indexOf(r))), top = best === 3, n = list.length, hold = top ? .62 : .2, B = CHARGE + STEP * best + hold, END = B + (n > 1 ? 2.1 : .75);
  let t = 0, level = 0, burst = false, over = false, kick = 0, wait = 0; const bits = [], sky = Array.from({ length: 70 }, () => [Math.random(), Math.random(), rnd(.6, 1.8), rnd(0, 6)]), rings = [];
  const fin = () => { if (!over) { over = true; on.done(); } };
  loop(cv, (k, W, H, dt) => {
    if (over) return false; t += dt; const cx = W / 2, cy = H * .43, u = Math.min(W, H * .62) / 390, c = COL[TIER[level]], q = t - B;
    // เลื่อนระดับสี
    const next = Math.min(best, Math.max(0, Math.floor((t - CHARGE) / STEP) + 1)); if (next > level && t < B) { level = next; kick = 1; rings.push([0, COL[TIER[level]][0]]); on.step(level); for (let i = 0; i < 26 + level * 10; i++) { const a = rnd(0, 6.28), s = rnd(80, 300) * u; bits.push({ x: cx, y: cy, vx: cos(a) * s, vy: sin(a) * s, l: rnd(.4, .9), t: 0, r: rnd(2, 5), c: COL[TIER[level]][i % 2] }); } }
    if (q >= 0 && !burst) { burst = true; level = best; kick = 1; on.burst(TIER[best]); rings.push([0, '#fff'], [-.12, COL[TIER[best]][0]]); for (let i = 0; i < (top ? 130 : 60); i++) { const a = rnd(0, 6.28), s = rnd(60, top ? 560 : 380) * u; bits.push({ x: cx, y: cy, vx: cos(a) * s, vy: sin(a) * s, g: 160, l: rnd(.6, 1.6), t: 0, r: rnd(2, 7), c: i % 5 ? COL[TIER[best]][i % 2] : '#fff', sh: i % 3 === 0, a }); } }
    kick = Math.max(0, kick - dt * 2.6);
    // พื้นหลัง
    k.globalAlpha = 1; k.globalCompositeOperation = 'source-over'; const g = k.createRadialGradient(cx, cy, 0, cx, cy, H * .7); g.addColorStop(0, ['#3b2a7c', '#1f3a86', '#4b2490', '#6a3c08'][level]); g.addColorStop(.5, ['#1a1240', '#101c48', '#22104a', '#2a1404'][level]); g.addColorStop(1, '#080414'); k.fillStyle = g; k.fillRect(0, 0, W, H);
    for (const s of sky) { k.globalAlpha = .4 + sin(t * 2 + s[3]) * .35; k.fillStyle = '#fff'; k.fillRect(s[0] * W, s[1] * H, s[2], s[2]); } k.globalAlpha = 1;
    // เงียบมืดชั่วครู่ก่อน SSR แตก
    const hush = top && q < 0 && q > -.42 ? 1 : 0; wait += (hush - wait) * Math.min(1, dt * 14);
    const pow = clamp(t / CHARGE) * (.45 + level * .2), jit = q < 0 ? (pow * 3 + (top && q > -hold ? 5 : 0)) * u : kick * 12 * u; k.save(); k.translate(rnd(-jit, jit) * .5, rnd(-jit, jit) * .5);
    glow(k, c[1], cx, cy, (190 + level * 60) * u * (1 + kick * .4), pow * (1 - wait * .8) * (q > 0 ? clamp(1.6 - q) : 1));
    // แฉกแสง
    k.save(); k.translate(cx, cy); k.rotate(t * (.25 + level * .15)); k.globalCompositeOperation = 'lighter'; const R = (230 + level * 90 + (q > 0 ? 200 : 0)) * u, ray = k.createRadialGradient(0, 0, 10, 0, 0, R); ray.addColorStop(0, c[0]); ray.addColorStop(1, c[1] + '00'); k.fillStyle = ray; k.globalAlpha = pow * .42 * (1 - wait) * (n > 1 && q > .5 ? .5 : 1); for (let i = 0; i < 12; i++) { k.rotate(PI / 6); const w = R * (i % 2 ? .07 : .13); k.beginPath(); k.moveTo(0, 0); k.lineTo(R, -w); k.lineTo(R, w); k.fill(); } k.restore();
    // วงเวทซ้อนกัน
    const M = 132 * u * out(clamp(t * 1.8)) * (q > 0 ? 1 + q * 1.5 : 1), ma = q > 0 ? clamp(1 - q * 1.6) : 1; k.strokeStyle = c[0]; for (const [r, dir, sides] of [[1, 1, 4], [.78, -1, 3]]) { k.save(); k.translate(cx, cy); k.rotate(dir * t * (.5 + level * .5)); k.globalAlpha = ma * .85; k.lineWidth = 2; k.beginPath(); k.arc(0, 0, M * r, 0, 7); k.stroke(); k.lineWidth = 1; k.beginPath(); k.arc(0, 0, M * r * .93, 0, 7); k.stroke(); for (let s = 0; s < 2; s++) { k.beginPath(); for (let i = 0; i <= sides; i++) { const a = i * 2 * PI / sides + s * PI / sides; k.lineTo(cos(a) * M * r * .93, sin(a) * M * r * .93); } k.stroke(); } for (let i = 0; i < 24; i++) { k.rotate(PI / 12); k.fillStyle = c[0]; k.fillRect(M * r * .945, -1, M * .04, i % 3 ? 2 : 5); } k.restore(); }
    k.globalAlpha = 1;
    if (q < 0) {
      if (Math.random() < dt * 60) { const a = rnd(0, 6.28), d = rnd(150, 260) * u; bits.push({ in: 1, a, d, x: 0, y: 0, l: rnd(.4, .7), t: 0, r: rnd(2, 4), c: c[bits.length % 2] }); }
      if (level > 1 && Math.random() < dt * (level * 7) && !hush) { k.save(); k.globalCompositeOperation = 'lighter'; bolt(k, cx, cy, rnd(0, 6.28), rnd(110, 190) * u, c[0]); k.restore(); }
      glow(k, c[0], cx, cy, 90 * u * (1 + kick * .8), .9 - wait * .6); crystal(k, cx, cy + sin(t * 3) * 5 * u, (62 + kick * 16) * u * out(clamp(t * 2.2)), c, t * (1.5 + level), top && level === 3 ? clamp((q + hold) / hold) : 0);
      if (wait > .02) { k.fillStyle = `rgba(4,2,12,${wait * .55})`; k.fillRect(-20, -20, W + 40, H + 40); glow(k, '#ffffff', cx, cy, 46 * u, wait); }
    }
    // เสาแสงตอนแตก
    if (q >= 0 && best > 1) { const f = clamp(q / (top ? 1.3 : .8)), w = (top ? 92 : 50) * u * (1 - f * f); k.save(); k.globalCompositeOperation = 'lighter'; for (const [m, col, a] of [[1, c[1], .4], [.6, c[0], .5], [.25, '#fff', .8]]) { k.globalAlpha = a * (1 - f); k.fillStyle = col; k.fillRect(cx - w * m, 0, w * m * 2, H); } k.restore(); }
    for (const r of rings) { r[0] += dt; const f = r[0] / .7; if (f < 0 || f > 1) continue; k.globalAlpha = 1 - f; k.strokeStyle = r[1]; k.lineWidth = 9 * (1 - f) * u + 1; k.beginPath(); k.arc(cx, cy, out(f) * 330 * u, 0, 7); k.stroke(); } k.globalAlpha = 1;
    for (const b of bits) { b.t += dt; const f = b.t / b.l; if (f >= 1) continue; if (b.in) { const e = 1 - f * f; b.x = cx + cos(b.a + f) * b.d * e; b.y = cy + sin(b.a + f) * b.d * e; } else { b.vy += (b.g || 0) * dt; b.vx *= 1 - dt * 1.6; b.vy *= 1 - dt * 1.6; b.x += b.vx * dt; b.y += b.vy * dt; } k.globalAlpha = b.in ? f : 1 - f; k.fillStyle = b.c; if (b.sh) { k.save(); k.translate(b.x, b.y); k.rotate(b.a + b.t * 6); k.beginPath(); k.moveTo(0, -b.r * 2); k.lineTo(b.r, 0); k.lineTo(0, b.r * 2); k.lineTo(-b.r, 0); k.fill(); k.restore(); } else k.fillRect(b.x - b.r / 2, b.y - b.r / 2, b.r, b.r); }
    for (let i = bits.length; i--;) if (bits[i].t >= bits[i].l) bits.splice(i, 1);
    k.globalAlpha = 1;
    // อัญเชิญหลายครั้ง: ดวงดาวพุ่งออกมาเรียงแถว สีและป้ายบอกระดับจริงของแต่ละตัว
    if (q > .1 && n > 1) { const per = Math.min(5, n), rows = Math.ceil(n / per), gap = Math.min(74 * u, W / (per + .4)); list.forEach((r, i) => { const f = clamp((q - .1 - i * .05) / .45), e = out(f), x = cx + (i % per - (per - 1) / 2) * gap * e, y = cy + ((Math.floor(i / per) - (rows - 1) / 2) * 104 * u) * e - sin(f * PI) * 40 * u, col = COL[r], T = TIER.indexOf(r), z = (15 + T * 4) * u * (1 + sin(t * 5 + i) * .08) * e; if (!f) return;
      glow(k, col[1], x, y, z * (T === 3 ? 4.2 : 2.6), .9); glow(k, col[0], x, y, z * 1.7, 1); star(k, x, y, z * 1.25, '#fff'); if (T === 3) { k.save(); k.translate(x, y); k.rotate(t * 1.4); star(k, 0, 0, z * 1.7, '#fff3c4'); k.restore(); }
      if (f === 1) { k.font = `800 ${(T === 3 ? 17 : 13) * u}px sans-serif`; k.textAlign = 'center'; k.lineJoin = 'round'; k.strokeStyle = '#120a22'; k.lineWidth = 4; k.strokeText(r, x, y + 42 * u); k.fillStyle = col[0]; k.fillText(r, x, y + 42 * u); } }); }
    k.restore();
    if (q >= 0) { const a = clamp(1 - q / .45) * (top ? .9 : .6); if (a) { k.globalAlpha = a; k.fillStyle = top ? '#fff6d8' : c[0]; k.fillRect(0, 0, W, H); k.globalAlpha = 1; } if (n === 1 && t > END - .25) { k.globalAlpha = clamp((t - END + .25) / .25); k.fillStyle = '#120a22'; k.fillRect(0, 0, W, H); k.globalAlpha = 1; } }
    if (t >= END) { fin(); return false; }
  });
  return () => { if (t < B) t = B; else fin(); };
}

function sparks(cv, r) {
  const c = COL[r], l = Array.from({ length: r === 'SSR' || r === 'RED' ? 46 : 18 }, () => ({ x: Math.random(), y: Math.random(), v: rnd(.05, .16), r: rnd(3, 9), p: rnd(0, 6) })); let t = 0;
  loop(cv, (k, W, H, dt) => { t += dt; k.clearRect(0, 0, W, H); for (const s of l) { s.y -= s.v * dt; if (s.y < -.03) { s.y = 1.03; s.x = Math.random(); } const a = .5 + sin(t * 3 + s.p) * .5, x = (s.x + sin(t + s.p) * .015) * W, y = s.y * H; glow(k, c[0], x, y, s.r * 2.4, a * .8); k.globalAlpha = a; star(k, x, y, s.r, '#fff'); k.globalAlpha = 1; } });
}
window.Summon = { play, sparks };
})();
