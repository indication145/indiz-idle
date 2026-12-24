// วาดฉากต่อสู้ลง canvas ขนาด 480x270 (พิกเซลจริงของเกม)
(function () {
'use strict';
const { DATA, fmt } = Core, W = 480, H = 270, GY = 228, FOOT = 159, CELL = 192;
const names = [];
names.push(...Scene.names);
for (const m of Object.keys(DATA.monsters)) names.push('m_' + m);
for (const b of DATA.biomes) names.push('b_' + b.boss);
for (const h of Object.keys(DATA.heroes)) for (const f of ['', '_purple', '_red']) names.push('h_' + h + f);
for (const h of Object.keys(DATA.heroes)) for (const s of ['normal', 'passive', 'ult']) names.push(`sk_${h}_${s}`);
const img = {};
const ready = Promise.all(names.map(n => new Promise(r => { const i = img[n] = new Image(); i.onload = i.onerror = () => r(); i.src = `assets/${n}.png`; })));

// แถวและจำนวนเฟรมในสไปรต์ชีต  [แถว, จำนวนเฟรม, วินาทีต่อเฟรม]
const SHEET = {
  suriyan:   { idle: [0, 4, .18], run: [1, 6, .09], attack: [2, 9, .08] },
  tharawadi: { idle: [0, 4, .18], run: [1, 8, .08], attack: [2, 9, .08] },
  chandra:   { idle: [0, 4, .2], run: [1, 8, .08], attack: [2, 9, .08] },
  phana:     { idle: [0, 8, .16], run: [1, 8, .08], attack: [2, 8, .08] },
  pan:       { idle: [0, 4, .2], run: [1, 6, .09], attack: [2, 9, .08] },
  chloris:   { idle: [0, 4, .2], run: [1, 6, .1], attack: [2, 6, .08], h: 108 }, // h = ความสูงแถบเลือด (ไม่ใส่ = 136)
  triton:    { idle: [0, 4, .2], run: [1, 6, .09], attack: [2, 9, .08] },
  hestia:    { idle: [0, 4, .2], run: [1, 6, .09], attack: [2, 6, .08], h: 124 },
  thetis:    { idle: [0, 4, .2], run: [1, 6, .1], attack: [2, 9, .08], h: 117 },
  nyx:       { idle: [0, 4, .2], run: [1, 6, .09], attack: [2, 9, .08], h: 124 },
  hephaestus: { idle: [0, 4, .2], run: [1, 6, .1], attack: [2, 9, .08], h: 118 },
  selene:    { idle: [0, 4, .2], run: [1, 6, .1], attack: [2, 6, .08], h: 118 },
  // ร่างม่วง/แดงที่จำนวนเฟรมไม่เท่าร่างปกติ
  tharawadi_form: { idle: [0, 4, .18], run: [1, 6, .1], attack: [2, 9, .08] },
  chandra_form:   { idle: [0, 4, .2], run: [1, 6, .1], attack: [2, 9, .08] },
  phana_form:     { idle: [0, 4, .2], run: [1, 6, .1], attack: [2, 8, .08] },
};
// มอนสเตอร์ช่องละ 96 (เท้า y=86) บอสช่องละ 192 (เท้า y=178) หันซ้าย แถว 0 idle แถว 1 attack
// idle [จำนวนเฟรม, วินาทีต่อเฟรม]  attack [จำนวนเฟรม, วินาทีต่อเฟรม, เฟรมที่โดนเป้า]  h ความสูงตัว (ใช้วางแถบเลือด)
const MON = {
  lotus:  { idle: [4, .16], attack: [9, .07, 6], h: 55 },
  shroom: { idle: [6, .16], attack: [8, .07, 4], h: 55 },
  bat:    { idle: [9, .08], attack: [9, .07, 4], h: 60 },
  slime:  { idle: [4, .16], attack: [8, .07, 5], h: 59 },
  crab:   { idle: [6, .16], attack: [9, .07, 6], h: 59 },
  wisp:   { idle: [9, .1],  attack: [9, .07, 6], h: 60 },
  golem:  { idle: [6, .2],  attack: [9, .1, 6], h: 119 },
  reef:   { idle: [6, .2],  attack: [9, .1, 6], h: 120 },
  night:  { idle: [8, .16], attack: [9, .1, 6], h: 123 },
};
// ภาพฮีโร่ตามร่าง ถ้าไม่มีไฟล์ร่างนั้นใช้ร่างปกติ
const heroImg = (id, form) => { const i = form && img[`h_${id}_${form}`]; return i && i.width ? i : img['h_' + id]; };
const KIND = { fire: ['#ffd24a', '#ff7a2a', '#fff6c8'], water: ['#5fe0ff', '#2a8fe0', '#e6fbff'], moon: ['#c9a6ff', '#7a4fe0', '#fff1b8'], leaf: ['#b8ec6a', '#4fa050', '#f4ffd0'], petal: ['#ff9ec4', '#d9447f', '#fff0f6'], tap: ['#ffffff', '#ffd24a', '#ffffff'] };
// ป้ายสถานะ: taunt ยั่วยุ, up โจมตีเพิ่ม, regen ฟื้นชีวิต, vuln เจ็บเพิ่ม, down โจมตีเบาลง
const ARROW = ['...#...', '..###..', '.#####.', '#######', '..###..', '..###..', '..###..'];
const MARK = {
  taunt: ['#ff8d7a', ['..###..', '..###..', '..###..', '..###..', '.......', '..###..', '..###..']],
  up:    ['#ffd24a', ARROW],
  regen: ['#8df0a0', ['..###..', '..###..', '#######', '#######', '#######', '..###..', '..###..']],
  vuln:  ['#d6a0ff', ['##...##', '###.###', '.#####.', '..###..', '.#####.', '###.###', '##...##']],
  down:  ['#7fc4ff', ARROW.slice().reverse()],
};
const calm = matchMedia('(prefers-reduced-motion: reduce)');

class View {
  constructor(cv, game) { this.cv = cv; this.c = cv.getContext('2d'); this.g = game; this.fx = []; this.pop = []; this.shake = 0; this.banner = null; this.t = 0; this.font = '"Chakra Petch", sans-serif'; this.scene = new Scene(img); this.top = 0; this.resize(60); }
  // เพิ่มความสูงท้องฟ้าเหนือฉากเดิม ให้พอดีกับพื้นที่จอแนวตั้ง
  resize(top) { if (top === this.top) return; this.top = top; this.cv.height = H + top; this.scene.resize(top); }

  add(p) { if (this.fx.length < 420) this.fx.push(Object.assign({ t: 0, vx: 0, vy: 0, g: 0 }, p)); }
  burst(x, y, kind, n = 8, sp = 70) {
    const c = KIND[kind] || KIND.tap;
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, s = sp * (.4 + Math.random()); this.add({ k: 'dot', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 20, g: 160, life: .3 + Math.random() * .3, c: c[i % 3], r: 1 + Math.random() * 2 | 0 }); }
  }
  popup(x, y, text, c, size = 12) { if (this.pop.length < 46) this.pop.push({ x: x + (Math.random() * 20 - 10), y, text, c, size, t: 0 }); }

  event(e) {
    const y = GY + (e.y || 0);
    switch (e.type) {
      case 'dmg': {
        const hy = y - (e.boss ? 66 : 30);
        this.popup(e.x, hy - 14, (e.adv > 0 ? '▲' : e.adv < 0 ? '▼' : '') + fmt(e.v), e.crit ? '#ffd24a' : e.adv > 0 ? '#9dff8a' : e.adv < 0 ? '#b9b2cc' : '#ffffff', e.crit ? 17 : e.boss ? 13 : 12);
        this.burst(e.x - 6, hy, e.kind, e.crit ? 9 : 5, 60); if (e.crit) this.shake = Math.max(this.shake, 2); break;
      }
      case 'kill':
        for (let i = 0; i < (e.boss ? 26 : 6); i++) this.add({ k: 'coin', x: e.x, y: y - 24, vx: Math.random() * 120 - 60, vy: -80 - Math.random() * 80, g: 300, life: .8, floor: y - 2 });
        this.popup(e.x, y - 60, '+' + fmt(e.g), '#ffe07a', 11); this.burst(e.x, y - 26, 'tap', 10, 90); if (e.boss) this.shake = 8; break;
      case 'passive': { // พาสซีฟทำงาน: ไอคอนเล็กลอยเหนือหัว
        this.add({ k: 'icon', id: e.id, x: e.x, y: y - 146, vy: -14, life: .7 });
        const h = DATA.heroes[e.id]; if (h.skills.passive.look === 'slash') this.add({ k: 'slash', x: e.x + 58, y: y - 44, life: .28, kind: h.kind });
        break;
      }
      case 'ouch': if (e.guard) this.add({ k: 'guard', x: e.x, y: y - 48, life: .3 }); this.popup(e.x + 10, y - 96, '-' + fmt(e.v), e.adv > 0 ? '#ff4f3c' : e.adv < 0 ? '#ffc9bd' : '#ff8d7a', e.adv > 0 ? 13 : 11); break;
      case 'heal': this.popup(e.x, y - 110, '+' + fmt(e.v), '#8df0a0', 12); for (let i = 0; i < 7; i++) this.add({ k: 'dot', x: e.x + Math.random() * 50 - 25, y: y - Math.random() * 90, vy: -30, life: .7, c: '#a8ffd8', r: 2 }); break;
      case 'levelup': this.add({ k: 'ring', x: e.x, y: y - 4, life: .5, c: '#ffe07a' }); for (let i = 0; i < 9; i++) this.add({ k: 'dot', x: e.x + Math.random() * 50 - 25, y: y - 4, vy: -60 - Math.random() * 60, life: .6, c: '#ffe07a', r: 2 }); break;
      case 'skill': {
        this.cut = { id: e.id, name: e.name, t: 0 }; const c = e.look, kind = DATA.heroes[e.id].kind; if (e.awake) this.shake = Math.max(this.shake, 4);
        if (c === 'slash') for (let i = 0; i < (e.awake ? 5 : 3); i++) this.add({ k: 'slash', x: e.x + 60 + i * (e.awake ? 45 : 60), y: GY - 48, delay: .42 + i * .07, life: .3, kind });
        if (c === 'wave') this.add({ k: 'wave', x: e.x + 30, y: GY + 12, delay: .3, life: .85, kind });
        if (c === 'wave' && e.awake) this.add({ k: 'wave', x: e.x + 10, y: GY + 16, delay: .55, life: .85, kind });
        if (c === 'meteor') for (let i = 0; i < e.n; i++) this.add({ k: 'meteor', x: 270 + i % 4 * 48 + Math.random() * 20, y: GY, delay: .1 + i * .22, life: .36, kind });
        if (c === 'vines') for (let i = 0; i < 9; i++) this.add({ k: 'vine', x: e.x - 56 + i * 14, y: GY + 4 + i % 3 * 3, delay: .1 + Math.abs(i - 4) * .05, life: 1.1, h: 34 + Math.abs(i - 4) * 9, kind });
        if (c === 'bloom') for (const u of this.g.units) if (!u.dead) { this.add({ k: 'ring', x: u.x, y: GY + u.y - 4, delay: .3, life: .6, c: KIND.petal[0] }); for (let i = 0; i < (e.awake ? 16 : 10); i++) this.add({ k: 'petal', x: u.x + Math.random() * 60 - 30, y: GY + u.y - Math.random() * 20, vx: Math.random() * 20 - 10, vy: -50 - Math.random() * 50, delay: .25 + Math.random() * .4, life: .9 }); }
        if (c === 'dance') { const t = this.g.nearest(), x = t ? t.x : e.x + 80, ty = GY + (t ? t.y : 0) - 30; for (let i = 0; i < e.n; i++) this.add({ k: 'cross', x: x + Math.random() * 16 - 8, y: ty + Math.random() * 16 - 8, a: (i % 2 ? .7 : -.7) + Math.random() * .5 - .25, delay: .45 + i * .12, life: .26, kind }); }
        if (c === 'firework') for (let i = 0; i < (e.awake ? 7 : 4); i++) { const x = 270 + i * (e.awake ? 28 : 50) + Math.random() * 16, y = GY - 60 - Math.random() * 50, d = .5 + i * .07, col = [KIND.fire, KIND.petal, KIND.water, KIND.leaf][i % 4]; this.add({ k: 'flask', x, y, x0: e.x + 20, y0: GY - 60, delay: .2 + i * .07, life: .3 }); for (let j = 0; j < 20; j++) { const a = j * .314, s = j % 2 ? 95 : 55; this.add({ k: 'dot', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, g: 70, delay: d, life: .55 + Math.random() * .2, c: col[j % 3], r: 3 }); } }
        if (c === 'song') for (const u of this.g.units) if (!u.dead) { this.add({ k: 'ring', x: u.x, y: GY + u.y - 4, delay: .35, life: .6, c: KIND.water[0] }); for (let i = 0; i < (e.awake ? 9 : 6); i++) this.add({ k: i % 2 ? 'bubble' : 'note', x: u.x + Math.random() * 64 - 32, y: GY + u.y - Math.random() * 30, vy: -45 - Math.random() * 40, delay: .15 + Math.random() * .5, life: 1.1, r: 3 + Math.random() * 4 | 0, c: i % 4 ? KIND.water[0] : KIND.petal[0] }); }
        if (c === 'eclipse') { const t = this.g.nearest(), x = t ? t.x : e.x + 80; this.add({ k: 'eclipse', x, y: GY - 118, life: 1.1, r: e.awake ? 34 : 26 }); for (let i = 0; i < (e.awake ? 3 : 2); i++) this.add({ k: 'cross', x, y: GY - 34, a: i * 1.1 - .7, delay: .46 + i * .07, life: .34, kind, r: 66 }); }
        if (c === 'quake') { this.shake = Math.max(this.shake, 4); for (let i = 0; i < (e.awake ? 10 : 7); i++) { const x = e.x + 46 + i * (e.awake ? 27 : 38), d = .4 + i * .04; this.add({ k: 'lava', x, y: GY + 6 + i % 3 * 4, delay: d, life: .7, h: 36 + (i * 37 % 34) + (e.awake ? 16 : 0) }); for (let j = 0; j < 3; j++) this.add({ k: 'dot', x, y: GY - 10, vx: Math.random() * 80 - 40, vy: -120 - Math.random() * 80, g: 320, delay: d, life: .7, c: KIND.fire[j], r: 3 }); } }
        if (c === 'moonbeam') for (const u of this.g.units) { this.add({ k: 'beam', x: u.x, y: GY + u.y, delay: .2, life: 1 }); for (let i = 0; i < 8; i++) this.add({ k: 'dot', x: u.x + Math.random() * 44 - 22, y: GY + u.y - Math.random() * 60, vy: -30 - Math.random() * 30, delay: .3 + Math.random() * .4, life: .8, c: KIND.moon[i % 2 * 2], r: 2 }); }
        if (c === 'rain') for (let i = 0; i < e.n * 1.4; i++) this.add({ k: 'rain', x: 270 + Math.random() * 190, y: GY + Math.random() * 14, delay: .2 + i * .075, life: .2, kind });
        break;
      }
      case 'shield': this.add({ k: 'guard', x: e.x, y: y - 48, life: .5 }); break;
      case 'block': this.add({ k: 'guard', x: e.x, y: y - 48, life: .3 }); this.popup(e.x + 10, y - 96, 'กันได้', '#9beeff', 11); break;
      case 'buff': this.popup(e.x, y - 118, 'โจมตีเพิ่ม', '#ffd24a', 11); this.burst(e.x, y - 40, 'fire', 6, 50); break;
      case 'revive': this.popup(e.x, y - 118, 'คืนชีพ!', '#fff1b8', 14); this.add({ k: 'ring', x: e.x, y: y - 4, life: .6, c: '#fff1b8' }); this.burst(e.x, y - 40, 'moon', 14, 80); break;
      case 'down': this.burst(e.x, y - 40, 'tap', 12, 60); break;
      case 'boss': this.banner = { text: e.name, sub: 'บอสปรากฏตัว!', t: 0, c: '#ff8d7a' }; this.shake = 5; break;
      case 'stage': this.banner = { text: 'ด่าน ' + e.st, sub: (s => s.name + ' · ' + s.mood.name)(Scene.info(e.st)), t: 0, c: '#ffe07a' }; break;
      case 'dungeon': this.banner = { text: DATA.dungeons[e.id].name, sub: 'ดันเจี้ยนรูน ชั้น ' + e.f, t: 0, c: '#d6b4ff' }; break;
      case 'proc': this.popup(e.x, y - 118, e.text, '#9beeff', 12); break;
      case 'fail': this.banner = { text: e.why, sub: e.dg ? 'ไม่เสียกุญแจ อัปทีมแล้วลองใหม่' : 'ถอยไปเก็บทองก่อน แล้วค่อยลุยใหม่', t: 0, c: '#ffb3a4' }; break;
    }
  }

  bar(x, y, w, f, c, h = 4) { const k = this.c; x |= 0; y |= 0; k.fillStyle = '#1c0d16'; k.fillRect(x - 1, y - 1, w + 2, h + 2); k.fillStyle = '#55313f'; k.fillRect(x, y, w, h); k.fillStyle = c; k.fillRect(x, y, Math.max(0, Math.round(w * f)), h); k.fillStyle = 'rgba(255,255,255,.35)'; k.fillRect(x, y, Math.max(0, Math.round(w * f)), 1); }
  petal(x, y, i) { const k = this.c, c = KIND.petal; x |= 0; y |= 0; k.fillStyle = c[1]; i % 2 ? k.fillRect(x - 3, y - 1, 6, 4) : k.fillRect(x - 2, y - 3, 4, 6); k.fillStyle = c[0]; i % 2 ? k.fillRect(x - 2, y - 1, 5, 3) : k.fillRect(x - 1, y - 3, 3, 5); k.fillStyle = c[2]; k.fillRect(x, y - 1, 1, 1); }
  note(x, y, c) { const k = this.c; x |= 0; y |= 0; for (const [d, f] of [[1, '#1c0d16'], [0, c]]) { k.fillStyle = f; k.fillRect(x - 4 - d, y - d, 6 + d * 2, 5 + d * 2); k.fillRect(x + 1 - d, y - 10 - d, 2 + d * 2, 11 + d * 2); k.fillRect(x + 1 - d, y - 10 - d, 6 + d * 2, 4 + d * 2); } }
  flask(x, y, t) { const k = this.c, c = KIND.fire; k.save(); k.translate(x | 0, y | 0); k.rotate((t * 14 | 0) * Math.PI / 4); k.fillStyle = '#5a2a1a'; k.fillRect(-7, -6, 14, 13); k.fillRect(-3, -12, 6, 7); k.fillStyle = '#d8f2ff'; k.fillRect(-6, -5, 12, 11); k.fillRect(-2, -9, 4, 5); k.fillStyle = c[1]; k.fillRect(-6, -1, 12, 7); k.fillStyle = c[0]; k.fillRect(-4, 0, 7, 4); k.fillStyle = '#8a5a2a'; k.fillRect(-2, -12, 4, 3); k.restore(); }
  shadow(x, y, r) { const k = this.c; k.fillStyle = 'rgba(20,8,24,.28)'; k.fillRect((x - r) | 0, y | 0, r * 2, 3); k.fillRect((x - r + 4) | 0, (y - 1) | 0, r * 2 - 8, 5); }

  // ภาพที่กำลังโดนตี: ระบายขาวผ่าน canvas สำรอง
  white(i, sx, sy, sw, sh) {
    const o = this.off || (this.off = document.createElement('canvas')); if (o.width !== sw || o.height !== sh) { o.width = sw; o.height = sh; }
    const k = o.getContext('2d'); k.globalCompositeOperation = 'copy'; k.drawImage(i, sx, sy, sw, sh, 0, 0, sw, sh); k.globalCompositeOperation = 'source-atop'; k.fillStyle = 'rgba(255,255,255,.75)'; k.fillRect(0, 0, sw, sh); return o;
  }

  hero(u) {
    const k = this.c, i = heroImg(u.id, this.g.form(u.id)), sh = i !== img['h_' + u.id] && SHEET[u.id + '_form'] || SHEET[u.id]; if (!i.width) return;
    let a = u.act === 'attack' && sh.attack ? 'attack' : u.moving && sh.run ? 'run' : 'idle';
    const [row, n, spd] = sh[a], fr = a === 'attack' ? Math.min(n - 1, u.t / spd | 0) : (this.t / spd | 0) % n;
    // ตัวตีใกล้ที่ยืนทับคนข้างหน้า: วาดถอยหลังให้เห็นทั้งคู่ (เฉพาะภาพ ไม่กระทบการสู้)
    const us = this.g.units, melee = q => DATA.heroes[q.id].melee, stack = melee(u) && !u.dead && us.slice(0, us.indexOf(u)).some(q => !q.dead && melee(q) && Math.abs(q.x - u.x) < 24);
    u.lag = (u.lag || 0) + ((stack ? 34 : 0) - (u.lag || 0)) * .15;
    let x = Math.round(u.x - u.lag), y = GY + u.y, ox = 0, oy = 0, rot = 0;
    if (!sh.run && u.moving) oy = -Math.abs(Math.sin(this.t * 11)) * 5;
    if (!sh.attack && u.act === 'attack') { const p = Math.min(1, u.t / .4); ox = p < .5 ? -8 * p : -4 + 14 * (p - .5); oy = -Math.sin(p * Math.PI) * 6; }
    this.shadow(x, y - 1, 26);
    k.save(); k.translate(x + ox, Math.round(y + oy));
    if (u.dead) { k.globalAlpha = .45; k.rotate(-Math.PI / 2); k.translate(0, 24); }
    if (u.back) k.scale(-1, 1);
    if (u.hurt > 0 && !u.dead) k.drawImage(this.white(i, fr * CELL, row * CELL, CELL, CELL), -CELL / 2, -FOOT); else k.drawImage(i, fr * CELL, row * CELL, CELL, CELL, -CELL / 2, -FOOT, CELL, CELL);
    k.restore();
    if (u.dead) return; const tall = sh.h || 136, by = y - tall + (u.y < 0 ? 4 : 0);
    this.bar(x - 20, by, 40, u.hp / u.max, u.hp / u.max > .35 ? '#7be07a' : '#ff7a5c');
    if (u.shield > 0) { k.fillStyle = '#9beeff'; k.fillRect(x - 20, by - 4, Math.max(1, Math.round(40 * Math.min(1, u.shield / u.max))), 3); k.globalAlpha = .65 + Math.sin(this.t * 5) * .15; k.strokeStyle = '#9beeff'; k.lineWidth = 2; k.beginPath(); k.ellipse(x, y - tall * .43, 46, tall * .47, 0, 0, 7); k.stroke(); k.globalAlpha = .16; k.fillStyle = '#9beeff'; k.fill(); k.globalAlpha = 1; }
    this.marks(x, by - 12, [u.tauntT > 0 && 'taunt', u.buffT > 0 && 'up', u.regenT > 0 && 'regen']);
  }
  // เม็ดสีบอกธาตุ (ข้างแถบเลือดมอนสเตอร์)
  gem(x, y, el, r = 4) { const k = this.c, c = KIND[el]; x |= 0; y |= 0; for (const [q, f] of [[r + 1, '#1c0d16'], [r, c[1]], [r - 2, c[0]]]) { k.fillStyle = f; for (let j = -q; j <= q; j++) { const w = q - Math.abs(j); k.fillRect(x - w, y + j, w * 2 + 1, 1); } } }
  // ป้ายสถานะ 7x7 เรียงเหนือแถบเลือด
  marks(x, y, l) {
    l = l.filter(Boolean); const k = this.c; x = Math.round(x - l.length * 5);
    l.forEach((n, i) => { const [c, p] = MARK[n]; k.fillStyle = '#1c0d16'; k.fillRect(x + i * 10, y, 9, 9); k.fillStyle = c; p.forEach((row, j) => { for (let q = 0; q < 7; q++) if (row[q] === '#') k.fillRect(x + i * 10 + 1 + q, y + 1 + j, 1, 1); }); });
  }
  mon(m) {
    const k = this.c, i = img[(m.boss ? 'b_' : 'm_') + m.kind], sh = MON[m.kind]; if (!i.width) return;
    if (m.hp <= 0 && (!m.die || m.die < .001)) return;
    const c = m.boss ? 192 : 96, foot = m.boss ? 178 : 86, y = GY + m.y;
    const fly = m.kind === 'bat' ? 20 : m.kind === 'wisp' ? 8 + Math.sin(m.t * 3) * 3 : 0;
    // เริ่มท่าโจมตีก่อนดาเมจออก ให้เฟรมที่ฟาดตรงกับตอนฮีโร่เสียเลือดพอดี (ดาเมจออกเมื่อ m.cd ครบ)
    const [an, spd, hit] = sh.attack, wind = hit * spd, at = m.act > 0 ? wind + .35 - m.act : m.cd <= wind ? wind - m.cd : -1;
    const atk = m.hp > 0 && this.g.phase === 'fight' && at >= 0 && at < an * spd;
    const row = atk ? 1 : 0, fr = atk ? Math.min(an - 1, at / spd | 0) : (m.t / sh.idle[1] | 0) % sh.idle[0];
    const near = atk ? Math.max(0, 1 - Math.abs(at - wind) / .24) : 0, lunge = -near * (m.boss ? 14 : 20);
    this.shadow(m.x, y - 1, m.boss ? 52 : 22);
    k.save(); k.translate(Math.round(m.x + lunge), Math.round(y - fly));
    if (m.hp <= 0) { k.globalAlpha = m.die / .45; k.translate((.45 - m.die) * 60, -(.45 - m.die) * 40); }
    if (m.hurt > 0) k.drawImage(this.white(i, fr * c, row * c, c, c), -c / 2, -foot + 2); else k.drawImage(i, fr * c, row * c, c, c, -c / 2, -foot + 2, c, c);
    k.restore();
    if (m.hp > 0 && !m.boss) { this.bar(m.x - 18, y - fly - sh.h - 8, 36, m.hp / m.max, '#ff6f5c'); this.gem(m.x - 21, y - fly - sh.h - 6, m.el); }
    if (m.hp > 0) this.marks(Math.round(m.x), Math.round(y - fly - sh.h - 20), [m.vulnT > 0 && 'vuln', m.weakT > 0 && 'down']);
  }
  effect(p) {
    const k = this.c; if (p.t < 0) return; const f = p.t / p.life, c = KIND[p.kind] || KIND.tap;
    if (p.k === 'dot') { k.fillStyle = p.c; k.fillRect(p.x | 0, p.y | 0, p.r, p.r); }
    else if (p.k === 'note') { k.globalAlpha = Math.min(1, (1 - f) * 2.5); this.note(p.x + Math.sin(p.t * 6) * 4, p.y, p.c); k.globalAlpha = 1; }
    else if (p.k === 'bubble') { k.globalAlpha = Math.min(1, (1 - f) * 2.5); k.strokeStyle = KIND.water[2]; k.lineWidth = 1.5; k.beginPath(); k.arc(p.x, p.y, p.r, 0, 7); k.stroke(); k.fillStyle = '#fff'; k.fillRect((p.x - p.r / 2) | 0, (p.y - p.r / 2) | 0, 2, 2); k.globalAlpha = 1; }
    else if (p.k === 'eclipse') { const r = p.r * Math.min(1, f * 4); k.globalAlpha = Math.min(1, (1 - f) * 4); for (const [d, q] of [[7, '#7a4fe055'], [3, '#c9a6ff'], [0, '#150a26']]) { k.fillStyle = q; k.beginPath(); k.arc(p.x, p.y, r + d, 0, 7); k.fill(); } k.globalAlpha = 1; }
    else if (p.k === 'lava') { const h = p.h * Math.sin(Math.min(1, f * 1.5) * Math.PI * .75); for (let j = 0; j < 3; j++) { const w = 18 - j * 6, q = h * (1 - j * .22); k.fillStyle = KIND.fire[[1, 0, 2][j]]; k.fillRect((p.x - w / 2) | 0, (p.y - q) | 0, w, q | 0); k.fillRect((p.x - w / 2 - 4) | 0, (p.y - q * .45) | 0, w + 8, (q * .45) | 0); } k.fillStyle = '#4a1a14'; k.fillRect((p.x - 16) | 0, p.y - 2 | 0, 32, 4); }
    else if (p.k === 'beam') { k.globalAlpha = Math.sin(Math.min(1, f * 1.1) * Math.PI) * .5; k.fillStyle = KIND.moon[0]; k.fillRect((p.x - 24) | 0, -this.top, 48, p.y + this.top); k.fillStyle = KIND.moon[2]; k.fillRect((p.x - 13) | 0, -this.top, 26, p.y + this.top); k.beginPath(); k.ellipse(p.x, p.y, 30, 8, 0, 0, 7); k.fill(); k.globalAlpha = 1; }
    else if (p.k === 'coin') { const w = [5, 3, 1, 3][(p.t * 14 | 0) % 4]; k.fillStyle = '#8a4a12'; k.fillRect((p.x - w / 2 - 1) | 0, (p.y - 1) | 0, w + 2, 7); k.fillStyle = '#ffd24a'; k.fillRect((p.x - w / 2) | 0, p.y | 0, w, 5); }
    else if (p.k === 'icon') { const i = img[`sk_${p.id}_passive`]; if (i.width) { k.globalAlpha = Math.min(1, (1 - f) * 3); k.fillStyle = '#f5c95c'; k.fillRect((p.x | 0) - 13, (p.y | 0) - 13, 26, 26); k.drawImage(i, (p.x | 0) - 12, (p.y | 0) - 12, 24, 24); k.globalAlpha = 1; } }
    else if (p.k === 'guard') { k.globalAlpha = 1 - f; k.strokeStyle = '#9beeff'; k.lineWidth = 2; k.beginPath(); k.ellipse(p.x, p.y, 34 + f * 6, 50 + f * 6, 0, 0, 7); k.stroke(); k.globalAlpha = 1; }
    else if (p.k === 'ring') { k.strokeStyle = p.c; k.lineWidth = 3 * (1 - f) + 1; k.beginPath(); k.ellipse(p.x, p.y, 10 + f * 34, 4 + f * 10, 0, 0, 7); k.stroke(); }
    else if (p.k === 'slash') { k.save(); k.translate(p.x, p.y); k.globalAlpha = 1 - f * f; for (let j = 0; j < 3; j++) { k.strokeStyle = c[[1, 0, 2][j]]; k.lineWidth = (13 - j * 4.5) * (1 - f) + 1; k.beginPath(); k.arc(-34, 4, 58, -1.35 + f * .5, -1.35 + f * .5 + Math.min(1, f * 4) * 2.5); k.stroke(); } k.restore(); }
    else if (p.k === 'cross') { const r = (p.r || 40) * Math.min(1, f * 3); k.save(); k.translate(p.x, p.y); k.rotate(p.a); k.globalAlpha = 1 - f * f; for (let j = 0; j < 3; j++) { const h = (9 - j * 3) * (1 - f) + 1; k.fillStyle = c[[1, 0, 2][j]]; k.beginPath(); k.moveTo(-r, 0); k.lineTo(0, -h); k.lineTo(r, 0); k.lineTo(0, h); k.fill(); } k.restore(); }
    else if (p.k === 'flask') this.flask(p.x0 + (p.x - p.x0) * f, p.y0 + (p.y - p.y0) * f - Math.sin(f * Math.PI) * 26, p.t);
    else if (p.k === 'petal') { k.globalAlpha = Math.min(1, (1 - f) * 2.5); this.petal(p.x + Math.sin(p.t * 7) * 4, p.y, p.t * 9 | 0); k.globalAlpha = 1; }
    else if (p.k === 'vine') { const h = p.h * Math.min(1, f * 4) * (f > .8 ? (1 - f) * 5 : 1); for (let j = 0; j < h; j += 3) { const x = (p.x + Math.sin(j * .16 + p.x) * 4) | 0, y = (p.y - j) | 0; k.fillStyle = c[1]; k.fillRect(x - 2, y, 5, 3); k.fillStyle = c[0]; k.fillRect(x - 1, y, 2, 3); if (j % 12 === 6) { k.fillStyle = c[0]; k.fillRect(j % 24 === 6 ? x + 3 : x - 6, y - 1, 4, 3); } } }
    else if (p.k === 'wave') { const x = p.x + f * 240; for (let j = 0; j < 26; j++) { const h = Math.sin(j / 26 * Math.PI) * 78 * Math.sin(Math.min(1, f * 1.4) * Math.PI * .75), xx = (x - 60 + j * 5) | 0; k.fillStyle = c[1]; k.fillRect(xx, (p.y - h) | 0, 5, h | 0); k.fillStyle = c[0]; k.fillRect(xx, (p.y - h) | 0, 5, Math.min(h, 14) | 0); k.fillStyle = c[2]; k.fillRect(xx, (p.y - h - 2) | 0, 5, h > 8 ? 5 : 0); } }
    else if (p.k === 'meteor') { const x = p.x - (1 - f) * 130, y = p.y - 20 - (1 - f) * 210; for (let j = 7; j >= 0; j--) { k.fillStyle = c[j > 4 ? 1 : j > 1 ? 0 : 2]; const s = 17 - j * 1.8; k.fillRect((x - j * 7 - s / 2) | 0, (y - j * 11 - s / 2) | 0, s | 0, s | 0); } }
    else if (p.k === 'rain') { const y = p.y - (1 - f) * 200, x = p.x - (1 - f) * 60; k.fillStyle = c[1]; k.fillRect((x - 5) | 0, (y - 18) | 0, 2, 9); k.fillStyle = c[0]; k.fillRect((x - 3) | 0, (y - 12) | 0, 2, 9); k.fillStyle = c[2]; k.fillRect((x - 1) | 0, (y - 5) | 0, 3, 6); }
  }
  text(s, x, y, size, c, w = 3, al = 'center') { const k = this.c; k.font = `700 ${size}px ${this.font}`; k.textAlign = al; k.lineJoin = 'round'; k.strokeStyle = '#1c0d16'; k.lineWidth = w; k.strokeText(s, x, y); k.fillStyle = c; k.fillText(s, x, y); }

  draw(dt) {
    this.t += dt; const g = this.g, k = this.c;
    k.imageSmoothingEnabled = false; k.setTransform(1, 0, 0, 1, 0, this.top);
    this.shake = Math.max(0, this.shake - dt * 14);
    this.scene.back(k, dt, g.sceneStage(), g.scroll);
    if (this.shake > 0 && !calm.matches) k.translate((Math.random() * this.shake - this.shake / 2) | 0, (Math.random() * this.shake - this.shake / 2) | 0);
    if (this.shake > 0 && !this.scene.fade) k.drawImage(this.scene.now.canvas, 0, -this.top);
    const all = [...g.units.map(u => [u.y, () => this.hero(u)]), ...g.mons.map(m => [m.y, () => this.mon(m)])].sort((a, b) => a[0] - b[0]);
    for (const a of all) a[1]();
    for (const p of g.shots) {
      const f = p.t / p.dur, x = p.x + (p.m.x - p.x) * f, y = GY + p.y - 56 + (p.m.y + 24) * f - Math.sin(f * Math.PI) * 14, c = KIND[p.kind];
      if (DATA.heroes[p.id].skills.normal.look === 'petal') { for (let j = 0; j < 4; j++) this.petal(x - j * 7, y + Math.sin(p.t * 22 + j * 1.7) * 6, j + p.t * 14 | 0); if (Math.random() < .5) this.add({ k: 'petal', x, y, vx: -20, vy: 14, life: .35 }); }
      else if (DATA.heroes[p.id].skills.normal.look === 'flask') { this.flask(x, y - Math.sin(f * Math.PI) * 22, p.t); if (Math.random() < .5) this.add({ k: 'dot', x, y, vx: -20, life: .3, c: c[0], r: 2 }); }
      else if (DATA.heroes[p.id].skills.normal.look === 'note') { for (let j = 0; j < 3; j++) this.note(x - j * 13, y + Math.sin(p.t * 18 + j * 1.5) * 6, j % 2 ? KIND.petal[0] : c[j]); }
      else if (p.kind === 'leaf') { k.fillStyle = '#6b3d22'; k.fillRect((x - 16) | 0, y | 0, 16, 2); k.fillStyle = c[0]; k.fillRect((x - 19) | 0, (y - 2) | 0, 5, 6); k.fillStyle = '#fff'; k.fillRect(x | 0, (y - 1) | 0, 4, 4); }
      else { k.fillStyle = c[1]; k.fillRect((x - 8) | 0, (y - 8) | 0, 16, 16); k.fillStyle = c[0]; k.fillRect((x - 6) | 0, (y - 10) | 0, 12, 20); k.fillRect((x - 10) | 0, (y - 6) | 0, 20, 12); k.fillStyle = c[2]; k.fillRect((x - 4) | 0, (y - 4) | 0, 8, 8); if (Math.random() < .6) this.add({ k: 'dot', x, y, vx: -20, life: .3, c: c[0], r: 2 }); }
    }
    for (const p of this.fx) { if (p.delay > 0) { p.delay -= dt; continue; } p.t += dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.floor && p.y > p.floor) { p.y = p.floor; p.vy *= -.4; } this.effect(p); }
    this.fx = this.fx.filter(p => p.delay > 0 || p.t < p.life);
    this.scene.front(k, g.scroll);
    for (const p of this.pop) { p.t += dt; k.globalAlpha = Math.min(1, (0.85 - p.t) * 4); if (p.t < .85) this.text(p.text, p.x, p.y - Math.min(1, p.t * 3) * 16, p.size, p.c); }
    k.globalAlpha = 1; this.pop = this.pop.filter(p => p.t < .85);
    k.setTransform(1, 0, 0, 1, 0, this.top);
    if (g.boss && g.boss.hp > 0) { this.bar(120, 26, 240, g.boss.hp / g.boss.max, '#ff5f4c', 8); this.gem(110, 29, g.boss.el, 7); this.text(g.biome().bossName, 120, 20, 12, '#fff', 3, 'left'); this.text(Math.ceil(g.bossT) + ' วิ', 360, 20, 12, g.bossT < 10 ? '#ff8d7a' : '#ffe07a', 3, 'right'); }
    if (this.cut) { this.cut.t += dt; const t = this.cut.t; if (t < 1) { k.globalAlpha = Math.min(1, t * 8, (1 - t) * 5); k.fillStyle = 'rgba(28,13,22,.72)'; k.fillRect(0, 34, 210, 54); const ic = img[`sk_${this.cut.id}_ult`]; if (ic.width) k.drawImage(ic, 6, 37); this.text(this.cut.name, 64, 67, 16, '#ffe07a', 3, 'left'); k.globalAlpha = 1; } else this.cut = null; }
    if (this.banner) { const q = this.banner; q.t += dt; if (q.t < 1.7) { k.globalAlpha = Math.min(1, q.t * 5, (1.7 - q.t) * 4); const by = g.boss ? 92 : 72; this.text(q.text, W / 2, by, 24, q.c, 5); this.text(q.sub, W / 2, by + 20, 12, '#fff', 3); k.globalAlpha = 1; } else this.banner = null; }
  }
}
window.View = View; window.viewReady = ready; window.heroImg = heroImg;
})();
