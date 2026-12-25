// ฉากหลังของด่าน: ภาพ 7 ชั้นเลื่อนไม่เท่ากัน + แสงและอากาศเฉพาะด่าน
// ภาพ assets/bg_<ฉาก>_<ชั้น>.png สร้างจาก sprites/scenes/make_scenes.py
(function () {
'use strict';
const W = 480, H = 270, FADE = .8;
let TOP = 0; // ท้องฟ้าที่ต่อเพิ่มเหนือภาพเดิม (พิกเซล) สำหรับจอแนวตั้ง พิกัด y ติดลบได้ถึง -TOP
// [ชั้น, ความเร็วเทียบกับพื้น] เรียงหลังไปหน้า (fg วาดทีหลัง อยู่หน้าตัวละคร)
const LAYERS = [['sky', 0], ['cloud', .04], ['far', .1], ['hill', .22], ['mid', .45], ['gr', 1], ['fg', 1.25]];

// moods = 5 ด่านของฉาก ด่านที่ 5 คือบอส  name ชื่อช่วงเวลา, tint [สี, โหมดผสม, ความเข้ม], fx [ชนิด, จำนวน]
const SCENES = {
  meadow: { rays: [330, '#fff3c0'], moods: [
    { name: 'ยามเช้า', tint: ['#ffd9a0', 'soft-light', .45], fx: [['pollen', 14], ['bird', 4]], rays: .1 },
    { name: 'ยามสาย', fx: [['butterfly', 5], ['bird', 3], ['pollen', 8]] },
    { name: 'ลมทุ่งพัด', tint: ['#c8ffe0', 'soft-light', .35], fx: [['leaf', 22], ['bird', 5]], wind: 5 },
    { name: 'ยามเย็น', tint: ['#ffb066', 'multiply', .5], fx: [['pollen', 22], ['bird', 6]], rays: .13 },
    { name: 'ฟ้าครึ้มก่อนศึก', tint: ['#8f86b8', 'multiply', .72], fx: [['leaf', 26], ['ember', 16]], wind: 9 } ] },
  forest: { rays: [250, '#fbffd8'], falls: [[130, 30], [168, 12], [400, 22], [640, 40], [690, 14], [880, 24]], moods: [
    { name: 'แสงแรก', fx: [['pollen', 20], ['butterfly', 4]], rays: .16 },
    { name: 'หมอกบาง', tint: ['#dff7ea', 'soft-light', .4], fx: [['fog', 5], ['leaf', 8]], rays: .08 },
    { name: 'ฝนโปรย', tint: ['#7fa6b0', 'multiply', .55], fx: [['rain', 70], ['fog', 3]] },
    { name: 'หิ่งห้อยยามค่ำ', tint: ['#3f6796', 'multiply', .72], fx: [['firefly', 30]] },
    { name: 'ป่าอาถรรพ์', tint: ['#5f8f9c', 'multiply', .7], fx: [['fog', 5], ['spore', 26], ['ember', 10]] } ] },
  beach: { water: [166, 196, '#fff3cf'], moods: [
    { name: 'แดดบ่าย', tint: ['#ffe9b8', 'soft-light', .5], fx: [['bird', 6]] },
    { name: 'ตะวันคล้อย', fx: [['bird', 4], ['pollen', 10]] },
    { name: 'ลมทะเล', tint: ['#ffc0d8', 'soft-light', .4], fx: [['petal', 18], ['bird', 7]], wind: 6 },
    { name: 'แสงสุดท้าย', tint: ['#b87aa8', 'multiply', .5], fx: [['firefly', 12], ['bird', 3]] },
    { name: 'ทะเลเดือด', tint: ['#c0566c', 'multiply', .55], fx: [['ember', 34], ['bird', 3]], wind: 9 } ] },
  village: { water: [174, 208, '#ffe2c4'], stars: 80, moods: [
    { name: 'โพล้เพล้', tint: ['#ffc6a0', 'soft-light', .5], fx: [['bird', 5]] },
    { name: 'คืนลอยโคม', fx: [['skylantern', 14]] },
    { name: 'หิ่งห้อยริมน้ำ', tint: ['#7f8be0', 'multiply', .35], fx: [['firefly', 28]] },
    { name: 'ฝนค่ำ', tint: ['#6f7cb8', 'multiply', .55], fx: [['rain', 80]] },
    { name: 'คลื่นลมแรง', tint: ['#8a5a92', 'multiply', .6], fx: [['rain', 50], ['ember', 18]], wind: 10 } ] },
  city: { stars: 130, moods: [
    { name: 'จันทร์เต็มดวง', fx: [['petal', 14]] },
    { name: 'งานโคมลอย', tint: ['#ffb080', 'soft-light', .35], fx: [['skylantern', 18]] },
    { name: 'ฝนดาวตก', tint: ['#8fa4ff', 'soft-light', .4], fx: [['shooting', 5], ['petal', 8]] },
    { name: 'หมอกราตรี', tint: ['#6a78c8', 'multiply', .45], fx: [['fog', 6], ['firefly', 14]] },
    { name: 'คืนต้องสาป', tint: ['#a8527c', 'multiply', .6], fx: [['ember', 30], ['fog', 3]] } ] },
  eclipse: { stars: 130, corona: [240, 92, 47], moods: [
    { name: 'เริ่มคราส', fx: [['stardust', 20]] },
    { name: 'กลีบบุปผาปลิว', tint: ['#ff9cd4', 'soft-light', .35], fx: [['petal', 30]] },
    { name: 'ดาวร่วง', tint: ['#7fb0ff', 'soft-light', .45], fx: [['shooting', 6], ['stardust', 14]] },
    { name: 'ม่านวิญญาณ', tint: ['#5f8fc8', 'multiply', .5], fx: [['spore', 34], ['fog', 4]] },
    { name: 'คราสเต็มดวง', tint: ['#c03a5c', 'multiply', .55], fx: [['ember', 40], ['stardust', 12]] } ] },
};

const names = [];
for (const s of Object.keys(SCENES)) for (const [l] of LAYERS) names.push(`bg_${s}_${l}`);
const mod = (a, n) => ((a % n) + n) % n;
const hash = n => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

// อนุภาคคำนวณตำแหน่งจากเวลาโดยตรง ไม่ต้องเก็บสถานะ  a,b,c = เลขสุ่มประจำตัว 0-1
const wrap = (x, pad = 20) => mod(x, W + pad * 2) - pad;
const FX = {
  pollen(k, t, s, a, b, c) { k.globalAlpha = .35 + .4 * Math.sin(t * 1.5 + a * 9); k.fillStyle = '#fff6c0'; k.fillRect(wrap(a * 520 + t * (5 + c * 8) - s * .6) | 0, (60 + b * 150 + Math.sin(t * .8 + c * 9) * 8) | 0, 1 + (c > .7), 1 + (c > .7)); },
  bird(k, t, s, a, b, c) {
    const x = wrap(a * 90 + b * 420 - t * (9 + c * 5) - s * .05, 60) | 0, y = (36 + b * 60 + a * 16 + Math.sin(t + a * 9) * 3) | 0, f = Math.sin(t * 7 + a * 20) > 0 ? -2 : 1;
    k.globalAlpha = .75; k.fillStyle = '#3a3658'; k.fillRect(x, y, 2, 1); k.fillRect(x - 2, y + (f < 0 ? -1 : 0), 2, 1); k.fillRect(x + 2, y + (f < 0 ? -1 : 0), 2, 1); k.fillRect(x - 4, y + f, 2, 1); k.fillRect(x + 4, y + f, 2, 1);
  },
  butterfly(k, t, s, a, b, c) { const x = wrap(a * 520 + t * 10 + Math.sin(t * 1.3 + b * 9) * 16 - s) | 0, y = (178 + b * 34 + Math.sin(t * 2.1 + a * 9) * 9) | 0, w = Math.sin(t * 16 + a * 9) > 0 ? 3 : 1; k.fillStyle = ['#ffd24a', '#ff9db4', '#ffffff'][c * 3 | 0]; k.fillRect(x - w, y - 1, w, 3); k.fillRect(x + 1, y - 1, w, 3); k.fillStyle = '#3a2438'; k.fillRect(x, y, 1, 3); },
  leaf(k, t, s, a, b, c, w) { drift(k, t, s, a, b, c, w, ['#8fcf5a', '#d8c04a', '#5aa84e']); },
  petal(k, t, s, a, b, c, w) { drift(k, t, s, a, b, c, w, ['#ffc4e0', '#ff9cc8', '#fff0f8']); },
  rain(k, t, s, a, b, c) { const sp = 330 + c * 120, y = mod(b * (300 + TOP) + t * sp, 300 + TOP) - 20 - TOP, x = wrap(a * 520 - t * 70 - s) | 0, l = 6 + c * 7; k.globalAlpha = .28 + c * .25; k.fillStyle = '#d6ecff'; k.fillRect(x + 1, y | 0, 1, l / 2 | 0); k.fillRect(x, (y + l / 2) | 0, 1, l / 2 | 0); const g = 214 + b * 46; if (y > 252 - c * 20) { k.fillRect(x - 2, g | 0, 1, 1); k.fillRect(x + 2, g | 0, 1, 1); k.fillRect(x - 1, (g + 1) | 0, 3, 1); } },
  firefly(k, t, s, a, b, c) { const g = Math.max(0, Math.sin(t * (1 + c) + a * 20)); if (g < .05) return; const x = wrap(a * 520 + Math.sin(t * .7 + b * 9) * 18 - s * .7) | 0, y = (120 + b * 100 + Math.sin(t * .9 + c * 9) * 12) | 0; k.fillStyle = '#e8ff8a'; k.globalAlpha = g * .16; k.fillRect(x - 3, y - 2, 7, 5); k.fillRect(x - 2, y - 3, 5, 7); k.globalAlpha = g * .4; k.fillRect(x - 1, y - 1, 3, 3); k.globalAlpha = g; k.fillStyle = '#fbffd8'; k.fillRect(x, y, 1, 1); },
  spore(k, t, s, a, b, c) { const y = 226 - mod(b * 150 + t * (8 + c * 9), 150), x = wrap(a * 520 + Math.sin(t + b * 9) * 9 - s * .7) | 0; k.fillStyle = c > .5 ? '#7ff0e4' : '#a8b8ff'; k.globalAlpha = .2; k.fillRect(x - 1, (y - 1) | 0, 4, 4); k.globalAlpha = .85; k.fillRect(x, y | 0, 2, 2); },
  ember(k, t, s, a, b, c) { const l = mod(b + t * (.13 + c * .14), 1), y = 264 - l * 210; k.globalAlpha = (1 - l) * .95; k.fillStyle = l < .35 ? '#ffe08a' : l < .7 ? '#ff8a3c' : '#e0423c'; k.fillRect(wrap(a * 520 - t * 14 + Math.sin(t * 2 + c * 9) * 9 - s * .8) | 0, y | 0, 1 + (c > .5), 1 + (c > .5)); },
  stardust(k, t, s, a, b, c) { const p = Math.max(0, Math.sin(t * (1.4 + c) + a * 30)), x = wrap(a * 520 - s * .25) | 0, y = (40 + b * 150 - Math.sin(t * .4 + c * 9) * 8) | 0; k.fillStyle = c > .5 ? '#ffe6f8' : '#b4fbf0'; k.globalAlpha = p; k.fillRect(x, y, 1, 1); if (p > .6) { k.globalAlpha = p * .5; k.fillRect(x - 1, y, 3, 1); k.fillRect(x, y - 1, 1, 3); } },
  shooting(k, t, s, a, b, c, w, i) { const cy = 3.2 + a * 3, q = mod(t + b * cy, cy), n = Math.floor((t + b * cy) / cy), f = q / .7; if (f > 1) return; const x = 120 + hash(n * 7 + i) * 380 - f * 130, y = 8 - TOP * .7 * hash(n * 5 + i) + hash(n * 3 + i) * 60 + f * 62; for (let j = 0; j < 26; j++) { k.globalAlpha = (1 - j / 26) * Math.min(1, (1 - f) * 3); k.fillStyle = j < 5 ? '#ffffff' : '#a9c4ff'; k.fillRect((x + j * 1.6) | 0, (y - j * .76) | 0, j < 3 ? 2 : 1, j < 3 ? 2 : 1); } },
  skylantern(k, t, s, a, b, c) {
    const y = (200 - mod(b * (230 + TOP) + t * (5 + c * 5), 230 + TOP)) | 0, z = c > .55 ? 2 : 1, x = wrap(a * 520 + Math.sin(t * .5 + b * 9) * 7 - s * .12) | 0;
    k.fillStyle = '#ff9a4a'; k.globalAlpha = .13 + .04 * Math.sin(t * 5 + a * 9); k.fillRect(x - 4 * z, y - 3 * z, 8 * z + 1, 8 * z); k.fillRect(x - 3 * z, y - 4 * z, 6 * z + 1, 10 * z);
    k.globalAlpha = 1; k.fillStyle = '#e8703a'; k.fillRect(x - z, y - 2 * z, 2 * z + 1, 4 * z); k.fillStyle = '#ffc46a'; k.fillRect(x - z, y - z, 2 * z, 3 * z); k.fillStyle = '#fff3c0'; k.fillRect(x, y + z, z, z);
  },
  fog(k, t, s, a, b, c) { const x = wrap(a * 900 - t * (4 + c * 6) - s * .5, 210), y = 176 + b * 40; k.fillStyle = '#e6f2f4'; for (let j = 0; j < 7; j++) { const w = 250 * Math.sin((j + 1) / 8 * Math.PI) + Math.sin(t * .3 + j * 2 + a * 9) * 14; k.globalAlpha = .075; k.fillRect((x - w / 2 + (j % 2) * 12) | 0, (y + j * 4) | 0, w | 0, 7); } },
};
function drift(k, t, s, a, b, c, w, cs) {
  const v = 14 + c * 12 + w * 9, x = wrap(a * 520 - t * v - s) | 0, y = mod(b * (290 + TOP) + t * (13 + c * 12), 290 + TOP) - 10 - TOP + Math.sin(t * 1.7 + a * 9) * 7, f = Math.sin(t * 4 + b * 20);
  k.globalAlpha = .9; k.fillStyle = cs[c * 3 | 0]; f > .3 ? k.fillRect(x, y | 0, 3, 2) : f > -.3 ? k.fillRect(x, y | 0, 2, 2) : k.fillRect(x, y | 0, 2, 3);
}
const FRONT = { leaf: 1, petal: 1, rain: 1, ember: 1, firefly: 1 }; // ชนิดที่ครึ่งหนึ่งลอยอยู่หน้าตัวละคร

class Scene {
  constructor(img) {
    this.img = img; this.t = 0; this.key = null; this.fade = 0; this.calm = matchMedia('(prefers-reduced-motion: reduce)');
    const mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; const k = c.getContext('2d'); k.imageSmoothingEnabled = false; return k; };
    this.now = mk(); this.old = mk();
  }
  resize(top) { TOP = top; for (const k of [this.now, this.old]) { k.canvas.height = H + top; k.setTransform(1, 0, 0, 1, 0, top); k.imageSmoothingEnabled = false; } this.fade = 0; }
  // ฟ้าที่ต่อเพิ่ม (วาดครั้งเดียวต่อฉาก): ปูลาย 8x4 จากมุมซ้ายบนของ sky ซึ่งไม่มีดาว แล้วทับด้วยแสงของแถวบนสุดแบบเบลอที่จางหายไปด้านบน  มุมซ้ายบน 8x4 ของภาพ sky จึงห้ามมีดาว
  skyTop(id, sky) {
    const key = id + TOP; if (this.capKey === key) return this.cap;
    const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const k = c.getContext('2d'); k.imageSmoothingEnabled = false; return k; }, k = mk(W, TOP), tile = mk(8, 4), small = mk(24, 1), glow = mk(W, TOP);
    tile.drawImage(sky, 0, 0, 8, 4, 0, 0, 8, 4); k.translate(0, TOP % 4); k.fillStyle = k.createPattern(tile.canvas, 'repeat'); k.fillRect(0, -4, W, TOP + 4); k.setTransform(1, 0, 0, 1, 0, 0);
    small.imageSmoothingEnabled = glow.imageSmoothingEnabled = true; small.imageSmoothingQuality = 'high'; small.drawImage(sky, 0, 0, W, 4, 0, 0, 24, 1); glow.drawImage(small.canvas, 0, 0, 24, 1, 0, 0, W, TOP);
    const g = glow.createLinearGradient(0, TOP, 0, Math.max(0, TOP - 140)); g.addColorStop(0, '#000'); g.addColorStop(1, '#0000'); glow.globalCompositeOperation = 'destination-in'; glow.fillStyle = g; glow.fillRect(0, 0, W, TOP);
    k.drawImage(glow.canvas, 0, 0); this.capKey = key; return this.cap = k.canvas;
  }
  // ต่อฟ้าด้านบน: ฟ้าจาก skyTop แล้วเติมดาว เมฆ หรือพุ่มไม้ (ป่า)
  above(k, s, x, t) {
    if (!TOP) return; const sky = this.img[`bg_${s.id}_sky`]; if (sky && sky.width) k.drawImage(this.skyTop(s.id, sky), 0, -TOP);
    if (s.def.stars) { k.fillStyle = '#fff'; for (let i = 0; i < TOP / 4; i++) { k.globalAlpha = .25 + .55 * hash(i + 300) * (.7 + .3 * Math.sin(t * 2 + i)); k.fillRect(hash(i + 400) * W | 0, -(hash(i + 500) * TOP | 0) - 1, 1, 1); } k.globalAlpha = 1; }
    if (s.id !== 'forest') { k.globalAlpha = .7; this.tile(k, s.id, 'cloud', x * .7 + 300, -TOP * .5 | 0, 78); this.tile(k, s.id, 'cloud', x * .5 + 620, -TOP * .95 | 0, 78); k.globalAlpha = 1; }
  }
  canopy(k, x) {
    const i = this.img.bg_forest_mid; if (!TOP || !i || !i.width) return;
    for (let n = 1; n * 20 < TOP + 24; n++) { const o = Math.floor(mod(x + n * 137, i.width)), y = -n * 20; for (const X of [-o, i.width - o]) k.drawImage(i, 0, 0, i.width, 28, X, y, i.width, 28); k.fillStyle = 'rgba(8,30,34,.13)'; k.fillRect(0, -TOP, W, TOP + y + 20); }
  }
  // ด่าน -> ฉากและบรรยากาศ รอบถัดไป (ด่าน 31+) สลับลำดับบรรยากาศให้ไม่ซ้ำเดิม
  static info(st) {
    const sc = Core.sceneOf(st), i = (st - 1) % 5, round = Math.floor((st - 1) / (Core.DATA.biomes.length * Core.DATA.perBiome));
    const def = SCENES[sc.id], boss = i === 4;
    return { id: sc.id, name: sc.name, def, boss, mood: def.moods[boss ? 4 : (i + round) % 4], off: st * 173 };
  }
  tile(k, id, l, x, y = 0, h = H) { const i = this.img[`bg_${id}_${l}`]; if (!i || !i.width) return; const w = i.width; x = -Math.floor(mod(x, w)); k.drawImage(i, 0, 0, w, h, x, y, w, h); if (x + w < W) k.drawImage(i, 0, 0, w, h, x + w, y, w, h); }
  fx(k, m, scroll, front) {
    if (this.calm.matches) return;
    for (const [type, n] of m.fx || []) for (let i = 0; i < n; i++) if ((!!FRONT[type] && i % 2 === 1) === front) FX[type](k, this.t, scroll, hash(i * 3 + 1), hash(i * 3 + 2), hash(i * 3 + 3), m.wind || 0, i);
    k.globalAlpha = 1;
  }

  back(main, dt, st, scroll) {
    this.t += dt; const s = this.cur = Scene.info(st), k = this.now, t = this.calm.matches ? 0 : this.t, d = s.def, m = s.mood;
    if (this.key !== st) { if (this.key !== null) { this.old.drawImage(k.canvas, 0, -TOP); this.fade = FADE; } this.key = st; }
    this.fade = Math.max(0, this.fade - dt);
    for (const [l, sp] of LAYERS) {
      if (l === 'fg') break;
      const x = scroll * sp + (sp > 0 && sp < 1 ? s.off : 0) + (l === 'cloud' ? t * (3 + (m.wind || 0)) : 0);
      if (l === 'cloud') this.above(k, s, x, t);
      this.tile(k, s.id, l, x);
      if (l === 'mid' && s.id === 'forest') this.canopy(k, x);
      if (l === 'sky') this.skyLife(k, d, t);
      if (l === 'far' && d.falls) this.falls(k, d.falls, x, t);
      if (l === 'hill' && m.rays) this.rays(k, d.rays, m.rays, t);
    }
    this.fx(k, m, scroll, false);
    if (m.tint) { k.globalCompositeOperation = m.tint[1]; k.globalAlpha = m.tint[2]; k.fillStyle = m.tint[0]; k.fillRect(0, -TOP, W, H + TOP); k.globalCompositeOperation = 'source-over'; k.globalAlpha = 1; }
    if (s.boss) this.vignette(k, t);
    main.drawImage(k.canvas, 0, -TOP);
    if (this.fade > 0) { main.globalAlpha = this.fade / FADE; main.drawImage(this.old.canvas, 0, -TOP); main.globalAlpha = 1; }
  }
  front(main, scroll) {
    main.globalAlpha = 1 - this.fade / FADE; this.tile(main, this.cur.id, 'fg', scroll * 1.25); main.globalAlpha = 1;
    this.fx(main, this.cur.mood, scroll, true);
  }

  skyLife(k, d, t) {
    if (d.stars) for (let i = 0; i < 26; i++) { const p = Math.sin(t * (1 + hash(i) * 2) + i * 5); if (p < .5) continue; const x = hash(i + 50) * W | 0, y = hash(i + 90) * d.stars * .8 | 0; if (d.corona && Math.hypot(x - d.corona[0], y - d.corona[1]) < 60) continue; k.globalAlpha = (p - .5) * 1.6; k.fillStyle = '#fff'; k.fillRect(x, y, 1, 1); if (i % 4 === 0) { k.globalAlpha *= .5; k.fillRect(x - 1, y, 3, 1); k.fillRect(x, y - 1, 1, 3); } }
    if (d.water) { const [a, b, c] = d.water; k.fillStyle = c; for (let i = 0; i < 60; i++) { const q = t * (.5 + hash(i)) + hash(i + 7), n = Math.floor(q), p = Math.sin((q - n) * Math.PI), v = hash(i * 5 + n), w = 2 + v * 9; k.globalAlpha = p * .65; k.fillRect(hash(i * 3 + n * 1.7) * W | 0, (a + v * (b - a)) | 0, w | 0, 1); } }
    if (d.corona) { const [x, y, r] = d.corona; k.strokeStyle = '#ffd9a8'; for (let i = 0; i < 3; i++) { const f = mod(t * .16 + i / 3, 1); k.globalAlpha = (1 - f) * .28; k.lineWidth = 2; k.beginPath(); k.arc(x, y, r + f * 46, 0, 7); k.stroke(); } }
    k.globalAlpha = 1;
  }
  falls(k, list, off, t) {
    k.fillStyle = '#ffffff';
    for (const [fx, w] of list) { const x = mod(fx - Math.floor(off), 960); for (const X of [x, x - 960]) { if (X > W || X + w < 0) continue; for (let i = 0; i < w; i += 2) { const y = mod(t * (70 + hash(i) * 40) + hash(i + fx) * 60, 60); k.globalAlpha = .6; for (let j = 0; j < 2; j++) { const Y = 136 + y + j * 60; if (Y < 204) k.fillRect((X + i) | 0, Y | 0, 1, 7); } } } }
    k.globalAlpha = 1;
  }
  rays(k, [sx, c], a, t) {
    k.fillStyle = c; k.globalCompositeOperation = 'screen';
    for (let i = 0; i < 6; i++) { const x = sx - 190 + i * 62 + Math.sin(t * .2 + i) * 9, w = 12 + hash(i) * 22; k.globalAlpha = a * (.65 + .35 * Math.sin(t * .6 + i * 2)); k.beginPath(); k.moveTo(x + 70 + TOP * .55, -4 - TOP); k.lineTo(x + 70 + TOP * .55 + w * .6, -4 - TOP); k.lineTo(x - 50 + w * 1.7, 214); k.lineTo(x - 50, 214); k.fill(); }
    k.globalCompositeOperation = 'source-over'; k.globalAlpha = 1;
  }
  vignette(k, t) {
    if (!this.vg) { this.vg = k.createRadialGradient(W / 2, 140, 110, W / 2, 140, 300); this.vg.addColorStop(0, 'rgba(30,4,24,0)'); this.vg.addColorStop(1, 'rgba(30,4,24,.9)'); }
    k.globalAlpha = .75 + Math.sin(t * 2) * .12; k.fillStyle = this.vg; k.fillRect(0, -TOP, W, H + TOP); k.globalAlpha = 1;
  }
}
Scene.names = names; window.Scene = Scene;
})();
