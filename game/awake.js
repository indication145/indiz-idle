// เอฟเฟกต์เฉพาะร่างอเวค (ดาวแดง) ต่อจาก ult.js: ฟ้าเปลี่ยนเป็นแดนของธาตุ ร่างเงายักษ์ ท่าปิดฉากของแต่ละ look และโจมตีปกติแบบอเวค
// เป็นภาพล้วน ไม่ยุ่งกับดาเมจ  FINISH = ท่าปิดฉากหน้าตัวละคร, BACK = ของใหญ่หลังตัวละคร, REALM = สีฟ้าของแต่ละธาตุ
(function () {
'use strict';
const { KIND } = View, { DRAW, GY, glow, crescent, env, rnd, team, hitX, first, boomAt } = View.fx, P = View.prototype, PI = Math.PI, sin = Math.sin, cos = Math.cos, INK = '#1c0d16';
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const REALM = { fire: ['#2a0710', '#8f1f12', '#ff9a3a'], water: ['#04123a', '#0d4a8f', '#5fd0ff'], moon: ['#0d0530', '#4a1f96', '#c08cff'], leaf: ['#04261f', '#1b6b3c', '#c8f07a'] };
const SIDES = { fire: 5, water: 6, moon: 8, leaf: 4 };
const CARE = ['bloom', 'song', 'moonbeam', 'vines', 'dawn']; // ท่าช่วยทีม: แสงนุ่ม ไม่มีแรงระเบิด
const poly = (k, l) => { k.beginPath(); l.forEach(([x, y], i) => k[i ? 'lineTo' : 'moveTo'](x, y)); k.closePath(); };

// ---------- อาวุธยักษ์ (ปลายอยู่ที่ 0,0 ชี้ลง) m = ความหนาของชั้นสี
const WEAPON = {
  sword: m => [[0, 0], [17 * m, -30], [15 * m, -140], [44 * m, -148], [44 * m, -158], [6 * m, -158], [6 * m, -200], [-6 * m, -200], [-6 * m, -158], [-44 * m, -158], [-44 * m, -148], [-15 * m, -140], [-17 * m, -30]],
  trident: m => [[0, 0], [9 * m, -22], [6 * m, -60], [24, -62], [26 - 4 * m, -34], [32, -14], [32 + 7 * m, -36], [34 + 4 * m, -76], [5 * m, -78], [5 * m, -205], [-5 * m, -205], [-5 * m, -78], [-34 - 4 * m, -76], [-32 - 7 * m, -36], [-32, -14], [-26 + 4 * m, -34], [-24, -62], [-6 * m, -60], [-9 * m, -22]],
  hammer: m => [[52 * m, 0], [58 * m, -10], [58 * m, -52], [52 * m, -62], [8 * m, -62], [8 * m, -200], [-8 * m, -200], [-8 * m, -62], [-52 * m, -62], [-58 * m, -52], [-58 * m, -10], [-52 * m, 0]],
  axe: m => [[0, 0], [14 * m, -6], [60 * m, 0], [78 * m, -46], [60 * m, -96], [14 * m, -80], [7 * m, -84], [7 * m, -215], [-7 * m, -215], [-7 * m, -84], [-14 * m, -80], [-60 * m, -96], [-78 * m, -46], [-60 * m, 0], [-14 * m, -6]],
  arrow: m => [[0, 0], [20 * m, -40], [6 * m, -34], [5 * m, -160], [20 * m, -178], [20 * m, -210], [0, -192], [-20 * m, -210], [-20 * m, -178], [-5 * m, -160], [-6 * m, -34], [-20 * m, -40]],
};
Object.assign(DRAW, {
  // ร่วงจากฟ้าใน .3 วินาทีแรก ปักพื้น แล้วสลายเป็นแสง
  weapon(v, p, f, k, c) {
    const t = p.t, fall = Math.max(0, 1 - t / .3), y = p.y - fall * 270, a = Math.min(1, t * 10, (p.life - t) * 3.2), s = p.s || 1;
    k.save(); k.globalCompositeOperation = 'lighter'; for (const [w, q, o] of [[30, c[1], .3], [15, c[0], .4], [5, c[2], .7]]) { k.globalAlpha = o * (t < .3 ? 1 : Math.max(0, 1 - (t - .3) * 3)); k.fillStyle = q; k.fillRect((p.x - w) | 0, -v.top, w * 2, Math.max(0, y - 60 + v.top)); } k.restore();
    glow(k, c[1], p.x, y - 70 * s, 70 * s, a * .8, 130 * s); glow(k, c[0], p.x, y - 10, 60, a);
    k.save(); k.translate(p.x | 0, y | 0); k.rotate(p.a || 0); k.scale(s, s); k.globalAlpha = a; k.lineJoin = 'round'; poly(k, WEAPON[p.w](1)); k.strokeStyle = INK; k.lineWidth = 5; k.stroke();
    for (const [q, m] of [[c[1], 1], [c[0], .7], [c[2], .34]]) { k.fillStyle = q; poly(k, WEAPON[p.w](m)); k.fill(); } k.restore();
    if (t > .3 && t < .42) for (let i = 0; i < 4; i++) v.add({ k: 'dot', x: p.x, y: p.y, vx: rnd(-190, 190), vy: rnd(-230, -60), g: 420, life: .6, c: c[i % 3], r: 2 + i % 3 });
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
    k.save(); k.globalCompositeOperation = 'lighter'; for (const [q, w, l, a] of [[c[1], 1.25, 240, .6], [c[0], .85, 180, .7], [c[2], .45, 110, .9]]) { k.globalAlpha = a; k.fillStyle = q; poly(k, [[x - r * w, y], [x + r * w, y], [x - l * .5, y - l]]); k.fill(); } k.restore();
    glow(k, c[0], x, y, r * 3, 1); for (const [q, m] of [[INK, 1.12], [c[1], 1], [c[0], .78], [c[2], .5]]) { k.fillStyle = q; k.beginPath(); k.arc(x, y, r * m, 0, 7); k.fill(); }
    for (let i = 0; i < 3; i++) v.add({ k: 'dot', x: x + rnd(-r, r), y: y - rnd(0, 40), vx: rnd(-40, 10), vy: -30, life: .5, c: c[i], r: 3 });
  },
  // พายุหมุน
  twister(v, p, f, k, c) { const a = env(f, .15, .35), H = p.h * Math.min(1, f * 4); glow(k, c[1], p.x, p.y - H / 2, 70, a * .7, H * .6); for (let j = 0; j < H; j += 5) { const w = 10 + j / p.h * p.r, o = sin(j * .06 + p.t * 5) * 8, s = sin(j * .22 - p.t * 20); k.globalAlpha = a * .55; k.fillStyle = c[1]; k.fillRect((p.x + o - w) | 0, (p.y - j) | 0, w * 2 | 0, 3); k.globalAlpha = a; k.fillStyle = c[j % 10 ? 0 : 2]; k.fillRect((p.x + o + s * w - w * .3) | 0, (p.y - j) | 0, w * .6 | 0, 3); } k.globalAlpha = 1; },
  // รอยแยกมิติ: แผลดำขอบเรืองแสงพาดทั้งจอ
  rift(v, p, f, k, c) { const r = p.r * Math.min(1, f * 7), h = p.h * Math.min(1, f * 6) * Math.min(1, (1 - f) * 2.6); glow(k, c[1], p.x, p.y, p.r * .8, Math.min(1, (1 - f) * 2) * .8, p.r * .4); k.save(); k.translate(p.x, p.y); k.rotate(p.a); for (const [q, m] of [[c[1], 1.5], [c[0], 1.22], [c[2], 1.08], ['#0a0316', .9]]) { k.fillStyle = q; k.beginPath(); k.moveTo(-r, 0); for (let i = 1; i < 12; i++) k.lineTo(-r + r * i / 6, -h * m * sin(i / 12 * PI) * (i % 2 ? 1 : .7)); k.lineTo(r, 0); for (let i = 11; i > 0; i--) k.lineTo(-r + r * i / 6, h * m * sin(i / 12 * PI) * (i % 2 ? .7 : 1)); k.fill(); } k.restore(); },
  // นกฟีนิกซ์โฉบจากซ้ายบนลงกลางศัตรู (ถึงพื้นที่ f = .5) แล้วพุ่งขึ้นฟ้า
  bird(v, p, f, k, c) {
    const d = f < .5, e = d ? (f * 2) ** 1.6 : (f - .5) * 2, x = d ? p.x - (1 - e) * 250 : p.x + e * 110, y = d ? p.y - 46 - (1 - e) * 190 : p.y - 46 - e * e * 330, r = d ? .62 : -.95, flap = sin(p.t * 22) * .22, s = p.s;
    glow(k, c[1], x, y, 120 * s, .8); glow(k, c[0], x, y, 70 * s, .9); k.save(); k.translate(x, y); k.rotate(r); k.scale(s, s); k.globalAlpha = Math.min(1, (1 - f) * 4);
    for (const w of [1, -1]) { k.save(); k.scale(1, w); k.rotate(flap); fan(k, c, 8, 118, -2.5, -1.15, 9); k.restore(); }
    for (const [q, m] of [[c[1], 1], [c[0], .7], [c[2], .4]]) { k.fillStyle = q; for (const t of [-.24, 0, .24]) { k.save(); k.rotate(t); poly(k, [[0, -8 * m], [-120 * m, sin(p.t * 16 + t * 9) * 9], [0, 8 * m]]); k.fill(); k.restore(); } k.beginPath(); k.ellipse(4, 0, 30 * m, 13 * m, 0, 0, 7); k.fill(); k.beginPath(); k.arc(33, 0, 10 * m, 0, 7); k.fill(); } k.fillStyle = c[2]; poly(k, [[41, -4], [55, 0], [41, 4]]); k.fill(); k.restore();
    for (let i = 0; i < 3; i++) v.add({ k: 'dot', x: x + rnd(-40, 20), y: y + rnd(-30, 30), vx: rnd(-50, 20), vy: rnd(-20, 40), g: 60, life: .6, c: c[i], r: 2 + i });
  },
  // เปลวออร่ารอบตัวร่างอเวค (ใช้ตอนโจมตีปกติด้วย)
  aura(v, p, f, k, c) { const a = env(f, .15, .4); k.save(); k.globalCompositeOperation = 'lighter'; for (let i = 0; i < 9; i++) { const o = i - 4, h = (p.h - Math.abs(o) * 11) * (.75 + .25 * sin(p.t * 17 + i * 2.1)), x = p.x + o * p.w / 4.5; for (const [q, m, w] of [[c[1], 1, 8], [c[0], .7, 5], [c[2], .4, 2]]) { k.globalAlpha = a * (p.a || .4); k.fillStyle = q; poly(k, [[x - w, p.y], [x + w, p.y], [x + w * .6, p.y - h * m * .5], [x + sin(p.t * 9 + i) * 5, p.y - h * m], [x - w * .6, p.y - h * m * .5]]); k.fill(); } } k.restore(); },
});

// ---------- ท่าปิดฉาก: t = เวลาที่ดาเมจก้อนหลักออก
const slam = (v, x, t, kind, r = 130) => { v.add({ k: 'dome', x, y: GY + 6, r, kind, delay: t, life: .6 }); v.add({ k: 'shock', x, y: GY + 6, r: r * 1.7, kind, delay: t, life: .6 }); v.add({ k: 'shock', x, y: GY + 6, r: r * 1.1, kind, delay: t + .14, life: .6 }); v.add({ k: 'lines', x, y: GY - 50, kind, delay: t, life: .32 }); };
const FINISH = {
  slash(v, e, kind, t) { const x = hitX(v); v.add({ k: 'weapon', w: 'sword', x, y: GY + 10, kind, delay: t - .3, life: 1.15 }); slam(v, x, t, kind, 150); for (let i = 0; i < 7; i++) v.add({ k: 'geyser', x: x - 108 + i * 36, y: GY + 10, h: 70 + (i * 41 % 50), delay: t + .06 + Math.abs(i - 3) * .06, life: .7, kind }); },
  wave(v, e, kind, t) { const x = hitX(v); v.add({ k: 'weapon', w: 'trident', x, y: GY + 10, kind, delay: t - .3, life: 1.15 }); slam(v, x, t, kind, 140); for (const o of [-84, 84]) v.add({ k: 'twister', x: x + o, y: GY + 10, h: 170, r: 34, delay: t + .05, life: 1, kind }); },
  meteor(v, e, kind, t) { const x = hitX(v); v.add({ k: 'mega', x, y: GY, r: 36, kind, delay: t - .42, life: .42 }); slam(v, x, t, kind, 170); v.add({ k: 'pillar', x, y: GY + 6, w: 50, delay: t, life: .6, kind }); },
  rain(v, e, kind, t) { const x = hitX(v); v.add({ k: 'weapon', w: 'arrow', x, y: GY + 8, a: -.18, kind, delay: t - .3, life: .95 }); slam(v, x, t, kind, 130); v.add({ k: 'twister', x, y: GY + 10, h: 190, r: 60, delay: t + .02, life: .75, kind }); for (let i = 0; i < 24; i++) v.add({ k: 'dot', x: rnd(200, 480), y: rnd(-40, GY), vx: rnd(90, 190), vy: rnd(-20, 40), delay: rnd(.2, t), life: rnd(.5, .9), c: KIND[kind][i % 3], r: 2 + i % 3 }); },
  quake(v, e, kind, t) { const x = hitX(v); v.add({ k: 'weapon', w: 'hammer', x, y: GY + 8, kind, delay: t - .3, life: 1.1 }); slam(v, x, t, kind, 165); for (let i = 0; i < 6; i++) { const d = t + .05 + i * .05; v.add({ k: 'mega', x: x - 130 + i * 52, y: GY + 4, r: 9, kind, delay: d + .15, life: .36 }); } },
  inferno(v, e, kind, t) { const x = hitX(v); v.add({ k: 'bird', x, y: GY, s: 1.15, kind, delay: t - .4, life: .84 }); slam(v, x, t, kind, 170); v.add({ k: 'pillar', x, y: GY + 6, w: 56, delay: t, life: .7, kind }); for (const o of [-96, 96]) v.add({ k: 'twister', x: x + o, y: GY + 10, h: 165, r: 32, delay: t + .06, life: .95, kind }); },
  // ศรยักษ์ทะลุทั้งจอ แล้วปักลงจากฟ้าอีกดอก
  starbow(v, e, kind, t) { const x = hitX(v); v.add({ k: 'lance', x: e.x - 20, y: GY - 54, go: 620, w: 34, delay: t - .14, life: .7, kind }); v.add({ k: 'weapon', w: 'arrow', x, y: GY + 8, kind, delay: t - .1, life: 1.05 }); slam(v, x, t, kind, 165); slam(v, x, t + .22, kind, 110); v.add({ k: 'pillar', x, y: GY + 6, w: 48, delay: t + .2, life: .65, kind }); for (let i = 0; i < 9; i++) v.add({ k: 'comet', x: x - 130 + i * 33, y: GY + 4, delay: t + .1 + (i * 5 % 9) * .045, life: .3, kind }); },
  // มังกรยักษ์ดิ่งจากฟ้าลงกลางศัตรู คลื่นซัดตาม
  serpent(v, e, kind, t) { const x = hitX(v); v.add({ k: 'serpent', x: -v.ox - 40, y: GY - 60, go: x + 130 + v.ox, h: 130, r: 34, kind, delay: t - .4, life: 1.15 }); slam(v, x, t, kind, 165); v.add({ k: 'tide', x: 60, y: GY + 18, go: 470, h: 96, delay: t - .1, life: .95, kind }); for (const o of [-96, 0, 96]) v.add({ k: 'twister', x: x + o, y: GY + 10, h: o ? 160 : 210, r: o ? 30 : 46, delay: t + .05, life: .95, kind }); },
  // ขวานทองยักษ์จามจากฟ้า กรงเล็บหมีตะปบซ้ำ
  axes(v, e, kind, t) { const x = hitX(v); v.add({ k: 'weapon', w: 'axe', x, y: GY + 10, kind, delay: t - .3, life: 1.15 }); slam(v, x, t, kind, 160); for (const s of [1, -1]) v.add({ k: 'claw', x: x + s * 50, y: GY - 60, r: 112, s, a: .4, delay: t + .12 + (s < 0 ? .1 : 0), life: .5, kind: 'fire' }); v.add({ k: 'twister', x, y: GY + 10, h: 200, r: 64, delay: t + .02, life: .85, kind }); },
  // อรุณเต็มฟ้า: เสาแสงให้ทุกคน ขนนกทองและกลีบชมพูโปรยทั้งจอ
  dawn(v, e, kind) { const l = team(v), x = l.reduce((a, u) => a + u.x, 0) / l.length; v.add({ k: 'sunrise', x, y: GY + 8, r: 96, delay: .3, life: 1.3, kind }); v.add({ k: 'dome', x, y: GY + 8, r: 180, a: .3, kind, delay: .45, life: 1 }); for (const u of l) v.add({ k: 'pillar', x: u.x, y: GY + u.y, w: 14, delay: .45, life: .75, kind }); for (let i = 0; i < 44; i++) v.add({ k: 'feather', x: rnd(-v.ox, 480 + v.ox), y: rnd(-v.top * .5, GY - 60), vy: rnd(40, 90), s: rnd(0, 6), delay: rnd(.2, 1), life: 1.1, kind: i % 2 ? 'petal' : kind }); },
  dance(v, e, kind, t) { const q = first(v, e); for (const a of [-.62, .62]) v.add({ k: 'cut', x: q.x, y: q.y, r: 330, h: 26, a, delay: t, life: .5, kind }); slam(v, q.x, t, kind, 120); for (const o of [-70, 70]) v.add({ k: 'twister', x: q.x + o, y: GY + 10, h: 150, r: 28, delay: .3, life: t + .3, kind }); },
  claw(v, e, kind, t) { const q = first(v, e); for (const s of [1, -1]) v.add({ k: 'claw', x: q.x, y: q.y - 10, r: 150, s, a: .5, delay: t + (s < 0 ? .09 : 0), life: .55, kind }); slam(v, q.x, t, kind, 130); v.add({ k: 'rift', x: q.x, y: q.y, r: 190, h: 9, a: -.5, delay: t + .06, life: .6, kind }); },
  eclipse(v, e, kind, t) { const q = first(v, e); v.add({ k: 'rift', x: q.x - 20, y: q.y - 6, r: 330, h: 24, a: -.32, delay: t, life: .95, kind }); v.add({ k: 'arc', x: q.x - 120, y: q.y - 20, go: 130, r: 150, a: .3, delay: t - .14, life: .55, kind }); slam(v, q.x, t, kind, 140); },
  firework(v, e, kind, t) { const l = [KIND.fire, KIND.petal, KIND.water, KIND.leaf, KIND.moon]; for (let i = 0; i < 6; i++) { const x = [350, 210, 440, 110, 300, 400][i], y = GY - [170, 185, 150, 165, 120, 90][i] - Math.min(50, v.top * .2), d = t + i * .13; v.add({ k: 'boom', x, y, r: i ? 78 : 120, s: i, c: l[i % 5], delay: d, life: .95 }); v.add({ k: 'boom', x, y, r: i ? 44 : 70, s: i + .2, c: l[(i + 1) % 5], delay: d + .05, life: .8 }); for (let j = 0; j < 9; j++) v.add({ k: 'dot', x: x + rnd(-50, 50), y: y + rnd(-10, 30), vx: rnd(-10, 10), vy: 40, g: 90, delay: d + .3, life: rnd(.6, 1), c: l[i % 5][j % 3], r: 2 }); } slam(v, hitX(v), t, kind, 140); },
  vines(v, e, kind, t) { v.add({ k: 'dome', x: e.x, y: GY + 6, r: 135, a: .35, kind, delay: t, life: .9 }); for (const u of team(v)) v.add({ k: 'pillar', x: u.x, y: GY + u.y, w: 16, delay: t, life: .7, kind }); for (let i = 0; i < 34; i++) v.add({ k: 'dot', x: e.x + rnd(-170, 170), y: GY - rnd(90, 210), vx: rnd(-25, 25), vy: rnd(25, 70), delay: rnd(.2, 1), life: rnd(.7, 1.1), c: KIND[kind][i % 3], r: 2 + i % 3 }); },
  bloom(v) { for (const u of team(v)) v.add({ k: 'pillar', x: u.x, y: GY + u.y, w: 13, delay: .42, life: .7, kind: 'petal' }); for (let i = 0; i < 60; i++) v.add({ k: 'petal', x: rnd(-v.ox, 480 + v.ox), y: rnd(-v.top * .5, GY - 40), vx: rnd(30, 90), vy: rnd(20, 70), delay: rnd(.2, 1), life: rnd(.8, 1.3) }); },
  song(v, e, kind) { const l = team(v), x = l.reduce((a, u) => a + u.x, 0) / l.length; for (let i = 0; i < 4; i++) v.add({ k: 'shock', x, y: GY + 4, r: 220, kind: i % 2 ? 'petal' : kind, delay: .35 + i * .2, life: .8 }); v.add({ k: 'dome', x, y: GY + 8, r: 170, a: .3, kind, delay: .45, life: 1 }); for (let i = 0; i < 30; i++) v.add({ k: i % 3 ? 'bubble' : 'note', x: x + rnd(-170, 170), y: GY - rnd(0, 60), vy: rnd(-120, -50), delay: rnd(.2, 1), life: 1.1, r: 2 + i % 9, c: KIND[i % 2 ? kind : 'petal'][0] }); },
  moonbeam(v, e, kind) { for (const u of v.g.units) { v.add({ k: 'pillar', x: u.x, y: GY + u.y, w: 13, delay: .42, life: .7, kind }); v.add({ k: 'shock', x: u.x, y: GY + u.y, r: 60, delay: .45, life: .7, kind }); } for (let i = 0; i < 36; i++) v.add({ k: 'feather', x: rnd(-v.ox, 480 + v.ox), y: rnd(-v.top * .5, GY - 60), vy: rnd(40, 90), s: rnd(0, 6), delay: rnd(.2, 1), life: 1.1, kind }); },
};
// เวลาที่ดาเมจก้อนหลัก/ก้อนสุดท้ายออก
const hitAt = e => ({ meteor: .46 + (e.n - 1) * .22, dance: .45 + (e.n - 1) * .12, claw: .45 + (e.n - 1) * .12, axes: .45 + (e.n - 1) * .14, rain: .3 + e.n * .09 })[e.look] || .5;
View.awakeStart = function (v, e, q, kind) {
  const t = hitAt(e), care = CARE.includes(e.look); q.life = Math.max(1.75, t + .85); q.id = e.id; q.hit = t; q.stars = Array.from({ length: 46 }, () => [Math.random(), Math.random(), Math.random()]);
  v.add({ k: 'aura', x: e.x, y: q.y, h: 130, w: 46, a: .2, kind, delay: .02, life: q.life - .25 });
  if (FINISH[e.look]) FINISH[e.look](v, e, kind, t);
  // หลายองค์ปล่อยพร้อมกันได้: วาบไม่ถี่กว่า .7 วินาที
  const at = v.t + t; if (!(at - v.flashAt < .7 && at >= v.flashAt)) { v.flashAt = at; v.add({ k: 'flash', kind: e.look === 'bloom' ? 'petal' : kind, a: care ? .3 : .55, delay: t, life: .28 }); }
  for (let i = 0; i < 30; i++) v.add({ k: 'dot', x: rnd(-v.ox, 480 + v.ox), y: GY + rnd(-10, 14), vx: rnd(-12, 12), vy: rnd(-130, -45), delay: t + rnd(0, .4), life: rnd(.6, 1.1), c: KIND[kind][i % 3], r: 2 + i % 2 });
  return { t, v: care ? 3 : 12 };
};

// ---------- หลังตัวละคร
const fan = (k, c, n, r, a0, a1, w) => { for (let i = 0; i < n; i++) { const g = a0 + (a1 - a0) * i / (n - 1), l = r * (1 - Math.abs(i / (n - 1) - .35) * .5); k.save(); k.rotate(g); for (const [q, m] of [[c[1], 1], [c[0], .8], [c[2], .45]]) { k.fillStyle = q; k.beginPath(); k.ellipse(l * .55, 0, l * .5 * m, w * m, 0, 0, 7); k.fill(); } k.restore(); } };
const WOLF = up => { const h = [[8, -30], [18, -40], [31, -78], [37, -34], [42, -16], [56, -4], [46, 0], [58, 14], [44, 14], [48, 28], [34, 24], [30, 38], [20, 36], [15, 50 + up], [0, 56 + up]]; return [...h, ...h.slice(0, -1).reverse().map(([x, y]) => [-x, y])]; };
const BACK = {
  // ปีกแสง
  moonbeam(v, k, q, g, a, c) { const s = 1 + sin(q.t * 5) * .04; for (const d of [1, -1]) { k.save(); k.translate(q.x + d * 10, q.y - 62); k.scale(d * g * s, g); k.globalAlpha = a * .8; fan(k, [c[1], c[0], '#fffbe6'], 8, 128, -1.35, .55, 9); k.restore(); } },
  // ปีกฟีนิกซ์กางสูงกับวงสุริยะหลังตัว
  inferno(v, k, q, g, a, c) {
    const s = 1 + sin(q.t * 6) * .05, y = q.y - 66; k.save(); k.translate(q.x, y - 26); k.rotate((calm.matches ? 0 : q.t) * .4); k.globalAlpha = a * .9; for (const [q2, w] of [[c[1], 7], [c[2], 3]]) { k.strokeStyle = q2; k.lineWidth = w; k.beginPath(); k.arc(0, 0, 62 * g, 0, 7); k.stroke(); } k.fillStyle = c[0]; for (let i = 0; i < 16; i++) { k.rotate(PI / 8); poly(k, [[68 * g, -4], [(i % 2 ? 92 : 112) * g, 0], [68 * g, 4]]); k.fill(); } k.restore();
    for (const d of [1, -1]) { k.save(); k.translate(q.x + d * 8, y); k.scale(d * g * s, g); k.globalAlpha = a * .85; fan(k, c, 10, 165, -1.45, .5, 11); k.restore(); }
  },
  // วงสุริยะผลึกมรกตกับคันธนูทองยักษ์หลังตัว ง้างแล้วดีดตอนปล่อย
  starbow(v, k, q, g, a, c) {
    const x = q.x, y = q.y - 70, G = ['#ffd75e', '#a8691c', '#fff3b8'], pull = q.t < q.hit - .12 ? Math.min(1, q.t / (q.hit - .12)) : 0; glow(k, '#ffd24a', x, y, 150 * g, a * .6);
    k.save(); k.translate(x - 8, y - 12); k.rotate((calm.matches ? 0 : q.t) * .35); k.globalAlpha = a * .9; for (const [q2, w] of [[G[1], 9], [G[0], 5], [G[2], 2]]) { k.strokeStyle = q2; k.lineWidth = w; k.beginPath(); k.arc(0, 0, 70 * g, 0, 7); k.stroke(); } for (let i = 0; i < 16; i++) { k.rotate(PI / 8); const l = (i % 2 ? 104 : 122) * g; for (const [q2, m] of [[INK, 1.3], [i % 2 ? G[0] : '#2fc48a', 1], [i % 2 ? G[2] : '#c8ffe4', .4]]) { k.fillStyle = q2; poly(k, [[80 * g, 0], [92 * g, -6 * m], [l, 0], [92 * g, 6 * m]]); k.fill(); } } k.restore();
    k.save(); k.translate(x + 34, y); k.scale(g, g); k.globalAlpha = a * .95; k.lineCap = 'round'; const B = 34 - pull * 8, H = 128 - pull * 12; for (const [q2, w] of [[INK, 17], [G[1], 13], [G[0], 9], [G[2], 3]]) { k.strokeStyle = q2; k.lineWidth = w; for (const d of [1, -1]) { k.beginPath(); k.moveTo(B, 0); k.bezierCurveTo(B + 22, d * 44, B - 4, d * 84, -8, d * (H - 14)); k.quadraticCurveTo(-22, d * H, -6, d * (H + 14)); k.stroke(); } }
    for (const d of [1, -1]) for (const [q2, m] of [[INK, 1.25], ['#2fc48a', 1], ['#c8ffe4', .4]]) { k.fillStyle = q2; poly(k, [[B + 12, d * 40], [B + 12 + 10 * m, d * 56], [B + 6, d * (56 + 24 * m)], [B + 6 - 8 * m, d * 56]]); k.fill(); }
    k.strokeStyle = c[2]; k.lineWidth = 2; k.beginPath(); k.moveTo(-8, 14 - H); k.lineTo(-8 - pull * 62, 0); k.lineTo(-8, H - 14); k.stroke(); if (pull) for (const [q2, w] of [[c[1], 9], [c[0], 5], [c[2], 2]]) { k.strokeStyle = q2; k.lineWidth = w; k.beginPath(); k.moveTo(-8 - pull * 62, 0); k.lineTo(74 - pull * 40, 0); k.stroke(); } k.restore();
  },
  // ปีกรุ่งอรุณ 2 คู่ ทองกับชมพู หน้าวงสุริยะ
  dawn(v, k, q, g, a, c) {
    const s = 1 + sin(q.t * 5) * .04, y = q.y - 64, P2 = KIND.petal; glow(k, P2[0], q.x, y, 190 * g, a * .5); k.save(); k.translate(q.x, y - 22); k.rotate((calm.matches ? 0 : q.t) * .3); k.globalAlpha = a * .95; for (const [q2, w] of [['#a8691c', 8], [c[0], 5], [c[2], 2]]) { k.strokeStyle = q2; k.lineWidth = w; for (const r of [58, 78]) { k.beginPath(); k.arc(0, 0, r * g, 0, 7); k.stroke(); } } for (let i = 0; i < 24; i++) { k.rotate(PI / 12); k.fillStyle = i % 2 ? c[0] : P2[0]; poly(k, [[84 * g, -4], [(i % 2 ? 104 : 128) * g, 0], [84 * g, 4]]); k.fill(); } k.restore();
    for (const [C, n, r, a0, a1, w, dy] of [[[P2[1], P2[0], P2[2]], 7, 118, .15, .95, 10, 16], [[c[1], c[0], '#fffdf0'], 10, 168, -1.4, .1, 11, 0]]) for (const d of [1, -1]) { k.save(); k.translate(q.x + d * 9, y + dy); k.scale(d * g * s, g); k.globalAlpha = a * .88; fan(k, C, n, r, a0, a1, w); k.restore(); }
  },
  // มังกรน้ำเขาทองขดตัวหลังโพรทูส อ้าปากตอนดาเมจออก
  serpent(v, k, q, g, a, c) {
    const x = q.x, y = GY + 4, H = 214 * g, t = calm.matches ? 0 : q.t; glow(k, c[1], x, y - H * .6, 170 * g, a * .8); const L = []; for (let i = 0; i < 44; i++) { const u = i / 43, r = 30 - Math.abs(u - .35) * 22; L.push([x - 8 + sin(u * 7.2 + 2.6 + t * 1.6) * (74 - u * 34) * g, y - u * H * .9 - 8, Math.max(9, r) * g]); }
    k.globalAlpha = a * .95; for (const [q2, m, d] of [[INK, 1.12, 0], ['#134f9c', 1, 0], [c[1], .8, -.1], [c[0], .42, -.35], [c[2], .13, -.6]]) { k.fillStyle = q2; for (const [X, Y, r] of L) { k.beginPath(); k.arc(X + r * d, Y, r * m, 0, 7); k.fill(); } }
    k.fillStyle = c[2]; for (let i = 3; i < 42; i += 4) { const [X, Y, r] = L[i]; poly(k, [[X - r * .9, Y + 6 * g], [X - r * 1.55, Y - 8 * g], [X - r * .7, Y - 8 * g]]); k.fill(); }
    const [X, Y] = L[43], open = q.t > q.hit - .15 && q.t < q.hit + .4 ? 1 : .35; k.save(); k.translate(X + 6 * g, Y - 14 * g); k.rotate(.12 + sin(t * 3) * .05); k.scale(2.5 * g, 2.5 * g); View.dragon(k, c, open, INK); k.restore(); glow(k, '#ffe07a', X + 32 * g, Y - 28 * g, 22 * g, a * .9);
  },
  // หมีทองยักษ์คำรามหลังอตาลันตา
  axes(v, k, q, g, a, c) {
    const x = q.x + 6, y = q.y - 104, s = 1.55 * g, up = q.t > q.hit - .15 ? 10 : 2, G = ['#ffd75e', '#c07f22', '#fff3b8']; glow(k, '#ffd24a', x, y, 190 * g, a * .75); k.save(); k.translate(x, y); k.scale(s, s); k.globalAlpha = a * .95; const C = (q2, i, j, r, r2 = r) => { k.fillStyle = q2; k.beginPath(); k.ellipse(i, j, r, r2, 0, 0, 7); k.fill(); };
    for (const [q2, m] of [[INK, 3], [G[1], 0]]) { C(q2, 0, 62, 74 + m, 40 + m); for (const d of [1, -1]) { C(q2, d * 35, -33, 15 + m); C(q2, d * 30, 14, 24 + m, 22 + m); } C(q2, 0, -4, 46 + m, 42 + m); C(q2, 0, 28 + up * .6, 25 + m, 22 + up * .6 + m); }
    for (const d of [1, -1]) { C('#7a4316', d * 35, -33, 8); C(G[0], d * 24, 10, 20, 17); } C(G[0], 0, -12, 40, 30); C(G[2], 0, -26, 20, 11); C('#5a1420', 0, 30 + up * .6, 16, 10 + up); C('#e0566a', 0, 38 + up, 9, 5); C(G[2], 0, 13, 21, 13); C(INK, 0, 6, 9, 6); k.fillStyle = '#fff'; for (const d of [1, -1]) { poly(k, [[d * 14, 21], [d * 7, 21], [d * 10, 33 + up * .4]]); k.fill(); poly(k, [[d * 11, 41 + up * 1.4], [d * 5, 42 + up * 1.4], [d * 8, 32 + up]]); k.fill(); k.fillStyle = INK; poly(k, [[d * 9, -8], [d * 29, -19], [d * 25, -4]]); k.fill(); k.fillStyle = '#8dffb0'; poly(k, [[d * 13, -8], [d * 26, -14], [d * 23, -6]]); k.fill(); k.fillStyle = '#fff'; }
    k.restore(); for (const d of [1, -1]) glow(k, '#6bff9a', x + d * 20 * s, y - 10 * s, 24 * s, a * .8);
  },
  // วงคลื่นเสียงซ้อนกับปีกน้ำ
  song(v, k, q, g, a, c) { for (const d of [1, -1]) { k.save(); k.translate(q.x + d * 8, q.y - 58); k.scale(d * g, g); k.globalAlpha = a * .7; fan(k, c, 6, 112, -1.1, .7, 11); k.restore(); } k.strokeStyle = c[2]; k.lineWidth = 2; for (let i = 0; i < 5; i++) { const f = (q.t * .7 + i / 5) % 1; k.globalAlpha = a * (1 - f); k.beginPath(); k.arc(q.x, q.y - 60, 30 + f * 190, 0, 7); k.stroke(); } },
  // ดอกบัวยักษ์
  bloom(v, k, q, g, a) { const c = KIND.petal; glow(k, c[0], q.x, GY - 70, 190 * g, a * .8); k.save(); k.translate(q.x, GY - 12); k.scale(g, g); for (const [n, r, w, o, m] of [[9, 215, 25, .5, 1.35], [7, 172, 23, .65, 1.1], [5, 130, 20, .8, .75]]) { k.globalAlpha = a * o; fan(k, c, n, r, -PI / 2 - m, -PI / 2 + m, w); } k.restore(); },
  // ต้นไม้โลก
  vines(v, k, q, g, a, c) {
    const x = q.x, y = GY + 6, H = 175 * g; glow(k, c[0], x, y - H, 170 * g, a * .7); k.globalAlpha = a * .95; for (const [q2, m] of [[INK, 1.15], ['#4a3222', 1], ['#7a5632', .5]]) { k.fillStyle = q2; poly(k, [[x - 40 * m, y], [x - 13 * m, y - H * .4], [x - 16 * m, y - H], [x + 16 * m, y - H], [x + 13 * m, y - H * .4], [x + 40 * m, y]]); k.fill(); }
    for (const [q2, m, o] of [['#12382a', 1.12, 5], [c[1], 1, 0], ['#7cc452', .62, -6], [c[0], .3, -10]]) { k.fillStyle = q2; for (let i = 0; i < 26; i++) { const s = i * 2.4, d = 19 * Math.sqrt(i); k.beginPath(); k.arc(x + cos(s) * d * 1.3 * g, y - H - 4 + sin(s) * d * .55 * g + o * g + sin(q.t * 3 + i) * 2, (24 - i % 4 * 3) * m * g, 0, 7); k.fill(); } }
  },
  // หัวหมาป่าเงาหน้าดวงจันทร์
  claw(v, k, q, g, a, c) {
    const x = 340, y = GY - 128 - Math.min(40, v.top * .15), s = 1.5 * g, up = q.t > q.hit - .1 ? 5 : 0; k.save(); k.translate(x, y); k.scale(s, s); k.globalAlpha = a * .95;
    for (const [q2, m] of [[c[0], 1.07], ['#160830', 1]]) { k.fillStyle = q2; poly(k, WOLF(up).map(([i, j]) => [i * m, j * m])); k.fill(); }
    for (const [q2, l] of [['#3a2168', [[-9, -30], [0, -14], [9, -30], [13, 6], [17, 26], [11, 40], [0, 44], [-11, 40], [-17, 26], [-13, 6]]], ['#523391', [[0, -8], [8, 8], [11, 26], [0, 32], [-11, 26], [-8, 8]]], ['#0a0316', [[-8, 25], [8, 25], [4, 34], [-4, 34]]], ['#3a2168', [[-24, -32], [-29, -62], [-16, -36]]], ['#3a2168', [[24, -32], [29, -62], [16, -36]]]]) { k.fillStyle = q2; poly(k, l); k.fill(); }
    k.fillStyle = '#5a0f2a'; poly(k, [[-12, 40], [12, 40], [8, 50 + up], [-8, 50 + up]]); k.fill();
    for (const d of [1, -1]) { k.fillStyle = '#ff4f5c'; poly(k, [[d * 13, 2], [d * 31, -9], [d * 25, 4]]); k.fill(); k.fillStyle = '#fff1b8'; k.fillRect(d * 23 - 1, -4, 3, 4); k.fillStyle = c[2]; poly(k, [[d * 6, 38], [d * 13, 36], [d * 9, 50 + up]]); k.fill(); } k.restore(); for (const d of [1, -1]) glow(k, '#ff4f5c', x + d * 20 * s, y - 2, 26 * s, a * .9);
  },
};
View.awakeBack = function (v, k, q, dt) {
  const f = q.t / q.life, a = env(f, .12, .22), c = KIND[q.kind], [top, mid, low] = REALM[q.kind] || REALM.moon, L = -10 - v.ox, W = v.w + 20, T = -v.top - 10, spin = calm.matches ? 0 : q.t, g = 1 - (1 - Math.min(1, q.t / .4)) ** 3;
  // ฟ้าเปลี่ยนเป็นแดนของธาตุ
  const sky = k.createLinearGradient(0, T, 0, GY); sky.addColorStop(0, top); sky.addColorStop(.65, mid); sky.addColorStop(1, low); k.globalAlpha = a * .82; k.fillStyle = sky; k.fillRect(L, T, W, GY - T); k.globalAlpha = a * .45; k.fillStyle = top; k.fillRect(L, GY, W, 52);
  // ดาว สะเก็ดไฟ ฟอง หรือใบไม้ ลอยเต็มฟ้า
  const wind = { fire: [14, -70], water: [0, -45], moon: [-10, 8], leaf: [80, 30] }[q.kind] || [0, 0], H = GY - T; for (const [i, j, s] of q.stars) { const x = L + (((i * W + wind[0] * spin * (1 + s)) % W) + W) % W, y = T + (((j * H + wind[1] * spin * (1 + s)) % H) + H) % H, r = 1 + (s * 3 | 0); k.globalAlpha = a * (.45 + .55 * Math.abs(sin(q.t * 5 + s * 9))); k.fillStyle = c[s > .6 ? 2 : 0]; k.fillRect(x | 0, y | 0, r, r); if (s > .82) { k.fillRect((x - 3) | 0, y + 1 | 0, 9, 1); k.fillRect(x + 1 | 0, (y - 3) | 0, 1, 9); } }
  // วงเวทยักษ์กลางฟ้า
  const cx = 240, cy = GY - 128 - Math.min(60, v.top * .25), R = 116 * g, n = SIDES[q.kind] || 6; glow(k, c[1], cx, cy, R * 1.6, a * .7);
  k.save(); k.translate(cx, cy); k.globalCompositeOperation = 'lighter'; k.globalAlpha = a * .6; k.strokeStyle = c[0]; k.lineWidth = 3; for (const r of [1, .9, .5]) { k.beginPath(); k.arc(0, 0, R * r, 0, 7); k.stroke(); }
  k.lineWidth = 2; for (const d of [1, -1]) { k.save(); k.rotate(spin * .9 * d); poly(k, Array.from({ length: n }, (_, i) => [cos(i * 2 * PI / n) * R * .9, sin(i * 2 * PI / n) * R * .9])); k.stroke(); k.restore(); }
  k.rotate(-spin * .5); k.fillStyle = c[2]; for (let i = 0; i < 24; i++) { k.rotate(PI / 12); k.fillRect(R * .93, -2, i % 3 ? 5 : 11, i % 3 ? 2 : 4); } k.restore();
  q.top = () => { // วาดหลังดวงดาวใหญ่ ก่อนตัวละคร
    k.save(); if (BACK[q.look]) BACK[q.look](v, k, q, g, a, c); k.restore();
    const u = v.g.units.find(u => u.id === q.id); if (u && !BACK[q.look]) v.spirit(u, 2.3 * g, a * .55, c[0]);
  };
};
// ร่างเงายักษ์: ท่าเดียวกับฮีโร่ ย้อมสีธาตุ
P.spirit = function (u, s, a, col) {
  const k = this.c, [i, sx, sy, cell, foot] = this.frame(u); if (!i.width || s < .1) return;
  const o = this.off2 || (this.off2 = document.createElement('canvas')); if (o.width !== cell) o.width = o.height = cell; const z = o.getContext('2d'); z.globalCompositeOperation = 'copy'; z.drawImage(i, sx, sy, cell, cell, 0, 0, cell, cell); z.globalCompositeOperation = 'source-atop'; z.globalAlpha = .62; z.fillStyle = col; z.fillRect(0, 0, cell, cell); z.globalAlpha = 1;
  k.save(); k.imageSmoothingEnabled = false; k.globalAlpha = a; k.drawImage(o, u.x - 18 - cell / 2 * s, GY + 14 - foot * s, cell * s, cell * s); k.restore();
};

// ---------- โจมตีปกติแบบอเวค: ตัวตีใกล้มีเสี้ยวดาบและออร่า กระสุนมีหางแสง
P.awakeSwing = function (u, kind) { const y = GY + u.y; this.add({ k: 'arc', x: u.x + 26, y: y - 42, go: 46, r: 46, a: u.combo ? .3 : -.25, life: .26, kind }); this.add({ k: 'aura', x: u.x, y, h: 78, w: 30, life: .34, kind }); u.combo = !u.combo; };
P.awakeShot = function (x, y, kind) { const c = KIND[kind], k = this.c; glow(k, c[1], x, y, 36, .8); glow(k, c[0], x - 16, y, 26, .7, 12); if (Math.random() < .5) this.add({ k: 'spark', x: x - rnd(4, 20), y: y + rnd(-9, 9), r: 5, life: .25, c: c[2] }); };
})();
