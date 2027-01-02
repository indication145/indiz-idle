// รอยอาวุธตอนโจมตีปกติโดนศัตรู (ผู้ใช้เลือกแนวนี้ 2026-12-30) ภาพล้วน ไม่แตะดาเมจ
// WEAPON = รูปรอยของแต่ละฮีโร่ (ฮีโร่ใหม่ต้องเพิ่มที่นี่), SHAPE = วิธีวาดแต่ละรอย, COLOR = สีไล่ขอบถึงแกนตามธาตุ
// อัลติไม่มีรอยนี้ เพราะมีภาพของตัวเองใน ult.js  ระดับเอฟเฟกต์: สูง = รอยกับเม็ดสี, กลาง = รอยอย่างเดียว, ต่ำ = เม็ดสีแบบเดิม
(function () {
const S = 96, N = 7, MAX = 10; // S = ขนาดผืนของรอย, N = จำนวนเฟรม, MAX = รอยพร้อมกันบนจอ
const WEAPON = {
  suriyan: 'slash', proteus: 'slash', nyx: 'reap', triton: 'cross', artemis: 'cross', atalanta: 'chop', lycaon: 'claw', tharawadi: 'pierce', achilles: 'pierce', hades: 'fork',
  hephaestus: 'smash', glaucus: 'smash', prometheus: 'smash', atlas: 'smash', heracles: 'smash', pan: 'bash', hypnos: 'bash', phana: 'arrow', orion: 'arrow',
  chandra: 'magic', circe: 'magic', medea: 'magic', selene: 'light', eos: 'light', theia: 'light', asteria: 'light', chloris: 'petal', hestia: 'blast', thetis: 'sound', dionysus: 'splash',
  elf_fire: 'blast', elf_water: 'splash', elf_leaf: 'bash', elf_moon: 'light',
};
const COLOR = { fire: ['#c8321a', '#ff7a2a', '#ffd24a', '#fffbe0'], water: ['#1c62b8', '#2a9fe8', '#7be8ff', '#ffffff'], leaf: ['#2f7a3c', '#5cb84e', '#b8ec6a', '#fbffe6'], moon: ['#5a32b8', '#8f62f0', '#d3b4ff', '#fffbe0'], petal: ['#b8326e', '#ff7fb0', '#ffc2da', '#ffffff'], grape: ['#5e2390', '#a044d8', '#d99aff', '#fff4ff'] };
const TINT = { chloris: 'petal', dionysus: 'grape' }; // สีของรอยที่ไม่ใช่สีธาตุ ตามของที่ปา
const LIFE = { splash: .34, petal: .34, smash: .3, blast: .3, sound: .32 }; // วินาที ไม่ใส่ = .24

const PI = Math.PI, cl = v => v < 0 ? 0 : v > 1 ? 1 : v, turn = (x, y, a) => [x * Math.cos(a) + y * Math.sin(a), y * Math.cos(a) - x * Math.sin(a)];
// ชิ้นส่วน คืนความเข้ม 0 (ว่าง) ถึง 1 (แกนกลาง)
const arc = (x, y, f, R, a0, a1, w) => { const u = (Math.atan2(y, x) - a0) / (a1 - a0), tail = cl((f - .3) / .7); if (u < tail || u > cl(f * 2.6 + .15)) return 0; const q = Math.sin(PI * cl(u * .85 + .12)) * w * (1 - tail * .6); return cl(1 - Math.abs(Math.hypot(x, y) - R + q * .4) / q); };
const star = (x, y, r, n, p, thin = .32) => { const a = ((Math.atan2(y, x) + p) / (PI * 2) * n % 1 + 1) % 1; return r <= 0 ? 0 : cl(1 - Math.hypot(x, y) / (r * (thin + (1 - thin) * (Math.abs(a - .5) * 2) ** 2.2))); };
const ring = (x, y, r, w, flat = 1) => cl(1 - Math.abs(Math.hypot(x, y / flat) - r) / w);
const line = (x, y, l0, l1, w) => x <= l0 || x >= l1 ? 0 : cl(1 - Math.abs(y) / (w * Math.sin(PI * cl((x - l0) / (l1 - l0) * .92 + .04))));
const swipe = (x, y, f, L, w) => { const t = cl((f - .3) / .7); return line(x, y, -L + t * L * 1.7, -L + cl(f * 2.8) * L * 2, w * (1 - t * .5)); }; // เส้นที่วิ่งผ่านแล้วหดตามหัว
const slash = (x, y, f, a = .15, R = 38, w = 11) => { const [p, q] = turn(x, y, a); return arc(p + R * .42, q, f, R, -1.5, 1.45, w); };
const SHAPE = {
  slash: (x, y, f) => slash(x, y, f),
  reap: (x, y, f) => slash(x, y - 4, f, .75, 44, 9),
  cross: (x, y, f) => Math.max(swipe(...turn(x, y, .72), f, 38, 6.5), swipe(...turn(x, y, 2.42), cl(f * 1.15 - .15), 38, 6.5)),
  chop: (x, y, f) => Math.max(slash(x + 12, y + 3, f, .3, 32, 9), slash(x - 12, y - 3, cl(f * 1.18 - .18), .3, 32, 9)),
  claw: (x, y, f) => { const [a, b] = turn(x, y, 1.05), c = b - a * a / 150; return Math.max(swipe(a, c + 13, f, 24, 3.8), swipe(a, c, f, 33, 4.8), swipe(a, c - 13, f, 24, 3.8)); },
  pierce: (x, y, f) => { const t = cl((f - .25) / .75); return Math.max(line(x, y, -44 + t * 74, -44 + cl(f * 3) * 88, 7 * (1 - t * .5)), f > .15 ? ring(x - 6, y, 8 + f * 14, 3 * (1 - f) + .6, 1.7) * .8 : 0); },
  fork: (x, y, f) => { const t = cl((f - .25) / .75), p = y => line(x, y, -42 + t * 72, -42 + cl(f * 3) * 86, 5.5 * (1 - t * .5)); return Math.max(p(y - 9), p(y + 9), f > .15 ? ring(x - 6, y, 8 + f * 16, 3 * (1 - f) + .6, 1.7) * .7 : 0); }, // ทวนสองง่าม
  smash: (x, y, f) => Math.max(f < .55 ? star(x, y, 40 * cl(.55 + f * 1.6), 9, .2, .4) * (1 - f) * 1.5 : 0, ring(x, y - 22, 16 + f * 30, 4.5 * (1 - f) + .8, .3)),
  bash: (x, y, f) => { const e = 1 - Math.abs(y) / 40; let m = e > 0 ? cl(1 - Math.abs(x + 12 - f * 26 + y * y / 70) / (8 * e * (1 - f * .6))) : 0; for (const a of [-.5, 0, .5]) { const [p, q] = turn(x + 6, y, a); m = Math.max(m, line(p, q, 14 + f * 18, 22 + f * 24, 2.8 * (1 - f) + .5)); } return m; },
  arrow: (x, y, f) => { let m = f < .5 ? star(x, y, 24 * cl(.5 + f * 2), 4, 0, .22) * 1.3 : 0; for (const a of [-.55, -.2, .2, .55]) { const [p, q] = turn(x, y, a); m = Math.max(m, line(p, q, 6 + cl(f * 1.5) * 26, 14 + cl(f * 1.5) * 32, 3.2 * (1 - f) + .5)); } return m; },
  magic: (x, y, f) => Math.max(ring(x, y, 7 + f * 27, 5 * (1 - f) + .7), f < .6 ? star(x, y, 34 * Math.sin(PI * cl(f * 1.3 + .2)), 4, 0, .16) * 1.2 : 0),
  light: (x, y, f) => { let m = star(x, y, 42 * Math.sin(PI * cl(f * .8 + .2)), 4, 0, .13) * 1.4; [[-20, -15], [19, -20], [21, 16], [-17, 20]].forEach(([a, b], i) => { m = Math.max(m, star(x - a * (.7 + f * .7), y - b * (.7 + f * .7), 12 * Math.sin(PI * cl(f * 1.5 - i * .12)), 4, 0, .18) * 1.3); }); return m; },
  blast: (x, y, f) => { let m = f < .5 ? cl(1.6 - Math.hypot(x, y) / (12 + f * 18)) * (1 - f * .7) : 0; for (let i = 0; i < 7; i++) { const a = i * .9 + .3, r = 9 + 25 * Math.sqrt(f); m = Math.max(m, cl(1.2 - Math.hypot(x - Math.cos(a) * r, y - Math.sin(a) * r * .85 + f * 6) / ((9 - i % 3 * 1.5) * (1 - f * .75))) * (1 - f * .5)); } return m; },
  sound: (x, y, f) => { const d = Math.atan2(y, x + 20), w = Math.abs(d) < 1 ? 1 : 0; let m = 0; for (let i = 0; i < 3; i++) { const t = f * 1.3 - i * .16; if (t > 0 && t < 1) m = Math.max(m, w * cl(1 - Math.abs(Math.hypot(x + 20, y) - 10 - t * 46) / ((5 * (1 - t) + .8) * Math.cos(d * 1.4)))); } return m; },
  petal: (x, y, f) => { let m = 0; for (let i = 0; i < 6; i++) { const a = i * PI / 3 + f * 1.9, r = 8 + 30 * (1 - (1 - f) ** 2), [p, q] = turn(x - Math.cos(a) * r, y - Math.sin(a) * r * .8, a + 1.2), L = 9.5 * (1 - f * .5); if (Math.abs(p) < L) m = Math.max(m, cl(1 - Math.abs(q) / (5.4 * (1 - (p / L) ** 2) + .01))); } return m; },
  splash: (x, y, f) => { let m = ring(x, y - 16, 10 + f * 26, 4 * (1 - f) + .7, .3) * .9; for (let i = 0; i < 7; i++) { const a = -2.75 + i * .39, v = 58 + i * 37 % 22; m = Math.max(m, cl(1.25 - Math.hypot(x - Math.cos(a) * v * .72 * f, (y - 12 - Math.sin(a) * v * 1.25 * f - 48 * f * f) * .72) / ((5.2 - i % 3) * (1 - f * .55)))); } return m; },
};
// วาดเฟรมละครั้งเดียวแล้วจำไว้ ตอนสู้จึงแค่แปะภาพ
const made = {}, rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
// z = ขยายกี่เท่า วาดใหม่ตามขนาดจริง พิกเซลจะได้ไม่แตก
function frame(shape, el, i, z = 1) {
  const id = [shape, el, i, z].join(), D = Math.round(S * z); if (made[id]) return made[id];
  const cv = made[id] = document.createElement('canvas'); cv.width = cv.height = D; const k = cv.getContext('2d'), d = k.createImageData(D, D), c = COLOR[el].map(rgb), F = SHAPE[shape], f = (i + .4) / N;
  for (let y = 0, o = 0; y < D; y++) for (let x = 0; x < D; x++, o += 4) { const v = F((x + .5 - D / 2) / z, (y + .5 - D / 2) / z, f); if (v > .02) { const q = c[v < .24 ? 0 : v < .5 ? 1 : v < .74 ? 2 : 3]; d.data[o] = q[0]; d.data[o + 1] = q[1]; d.data[o + 2] = q[2]; d.data[o + 3] = 255; } }
  k.putImageData(d, 0, 0); return cv;
}

const P = View.prototype, FLIP = new Set(['slash', 'reap', 'cross', 'chop', 'claw']);
// e = เหตุการณ์ dmg ที่มี by (id ฮีโร่ที่โจมตีปกติ)  y = กลางตัวศัตรู
P.hitMark = function (e, y) {
  const shape = WEAPON[e.by]; if (!shape || !View.level) return false;
  const live = this.fx.filter(p => p.k === 'hit' && p.t < p.life); if (live.length >= MAX) live[0].t = 9; // ตีถี่หรือโดนหลายตัวพร้อมกัน เอารอยเก่าสุดออก จอจะได้ไม่รก
  this.add({ k: 'hit', shape, el: TINT[e.by] || e.kind, x: e.x, y, z: 1 + (e.boss && !e.man ? .35 : 0) + (e.crit ? .25 : 0), life: LIFE[shape] || .24, flip: FLIP.has(shape) && (this.hand = !this.hand) });
  return true;
};
P.hitDraw = function (p, f) { const k = this.c, i = frame(p.shape, COLOR[p.el] ? p.el : 'moon', Math.min(N - 1, f * N | 0), p.z); k.save(); k.translate(Math.round(p.x), Math.round(p.y)); if (p.flip) k.scale(1, -1); k.drawImage(i, -i.width >> 1, -i.height >> 1); k.restore(); };
View.WEAPON = WEAPON; View.SHAPE = SHAPE; View.hitFrame = frame;
})();
