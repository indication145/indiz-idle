// วาดฉากต่อสู้ลง canvas ขนาด 480x270 (พิกเซลจริงของเกม)
(function () {
'use strict';
const { DATA, fmt } = Core, W = 480, H = 270, GY = 228, FOOT = 159, CELL = 192;
// ชื่อภาพในโค้ด > ที่อยู่ไฟล์ เช่น h_suriyan_red > assets/heroes/sprites/suriyan_red.png
const DIR = { h: 'heroes/sprites', sk: 'skills', m: 'enemies/monsters', b: 'enemies/bosses', bg: 'world/stages' }, src = n => { const i = n.indexOf('_'); return `assets/${DIR[n.slice(0, i)]}/${n.slice(i + 1)}.png`; };
const names = [];
names.push(...Scene.names);
// มอนสเตอร์ที่ใช้ตั้งแต่บทที่ 2 และบอสกลางบท โหลดพร้อมกันแต่ไม่ให้หน้าเข้าเกมรอ
const early = new Set([...DATA.biomes[0].mons, ...Object.values(DATA.dungeons).flatMap(d => d.mons)]), late = [...DATA.biomes.map(b => 'b_' + b.mid)];
for (const m of Object.keys(DATA.monsters)) (early.has(m) ? names : late).push('m_' + m);
for (const b of new Set([...DATA.biomes, ...Object.values(DATA.dungeons)].map(b => b.boss).filter(Boolean))) names.push('b_' + b);
for (const h of Object.keys(DATA.heroes)) for (const f of ['', '_purple', '_red']) names.push('h_' + h + f);
for (const h of Object.keys(DATA.heroes)) for (const s of ['normal', 'passive', 'ult']) names.push(`sk_${h}_${s}`);
for (const h of Object.keys(DATA.heroes)) names.push(`sk_${h}_passive_red`);
for (const k in DATA.elves) names.push('h_elf_' + k);
for (const h in { ...DATA.ur, ...DATA.soon }) { late.push(...['', '_purple', '_red'].map(f => 'h_' + h + f), ...['normal', 'passive', 'ult', 'passive_red'].map(s => `sk_${h}_${s}`)); } // ฮีโร่ UR และฮีโร่ที่ยังไม่เปิดตัว ไม่ให้หน้าเข้าเกมรอ
const img = {};
let got = 0; // ภาพที่โหลดเสร็จแล้ว บอกหลอดโหลดหน้าเข้าเกม (load.js)
const ready = Promise.all(names.map(n => new Promise(r => { const i = img[n] = new Image(); i.onload = i.onerror = () => { got++; if (window.Boot) Boot.pics(got / names.length); r(); }; i.src = src(n); })));
for (const n of late) (img[n] = new Image()).src = src(n);
// ภาพเอฟเฟกต์อัลติ (sprites/fx/make_fx.py) โหลดตามหลัง ไม่ให้หน้าเข้าเกมรอนาน
const FX = 'lionroar lionroar_s laborseal prism sunmirror sunmirror_s sunclock cerberus hellgate soulhand axe axe_s dragon dragon_s dragon_back bear sun sunblade lavaspike lavadragon tidelance whirl icespout forgehammer slab sunsigil stararrow shadowwolf wing moonpool hammer arrow scythe saber bow meteor lava hippocampus moon stag treant flower shark brazier lyre owl golem moonwing ram wolf phoenix slash wave flame vine blossom bomb burst claws sword_s trident_s hammer_s arrow_s scythe_s saber_s bow_s anchor anchor_s whale astrolabe astrolabe_s star star_s meteor_s moonwing_s ram_s lyre_s sun_s flower_s nscythe scales chain orb judge moonblade spiritstag tideshield tideshield_s pelionspear pelionspear_s wavehorse fireeagle titanshield titanshield_s grimoire grimoire_s drakehead runepage vineleopard chalice chalice_s grapes skytitan eclipseglobe starglobe'.split(' ');
ready.then(() => { for (const n of FX) (img['fx_' + n] = new Image()).src = `assets/effects/${n}.webp`; });

// แถวและจำนวนเฟรมในสไปรต์ชีต  [แถว, จำนวนเฟรม, วินาทีต่อเฟรม]
const SHEET = {
  suriyan:   { idle: [0, 4, .18], run: [1, 6, .09], attack: [2, 9, .08], h: 126 },
  tharawadi: { idle: [0, 4, .18], run: [1, 8, .08], attack: [2, 9, .08] },
  chandra:   { idle: [0, 4, .2], run: [1, 8, .08], attack: [2, 9, .08] },
  circe:     { idle: [0, 4, .2], run: [1, 6, .1], attack: [2, 9, .08], h: 134 },
  orion:     { idle: [0, 4, .2], run: [1, 6, .1], attack: [2, 9, .08], h: 128 },
  phana:     { idle: [0, 4, .2], run: [1, 6, .09], attack: [2, 9, .075], h: 130 },
  pan:       { idle: [0, 4, .2], run: [1, 6, .09], attack: [2, 9, .08] },
  chloris:   { idle: [0, 4, .2], run: [1, 6, .09], attack: [2, 9, .055], h: 124 }, // h = ความสูงแถบเลือด (ไม่ใส่ = 136)
  triton:    { idle: [0, 4, .2], run: [1, 6, .09], attack: [2, 9, .08] },
  hestia:    { idle: [0, 4, .2], run: [1, 6, .09], attack: [2, 6, .08], h: 124 },
  thetis:    { idle: [0, 4, .2], run: [1, 6, .1], attack: [2, 9, .08], h: 117 },
  nyx:       { idle: [0, 4, .2], run: [1, 6, .09], attack: [2, 9, .08], h: 124 },
  hephaestus: { idle: [0, 4, .2], run: [1, 6, .1], attack: [2, 9, .08], h: 118 },
  selene:    { idle: [0, 4, .2], run: [1, 6, .1], attack: [2, 6, .08], h: 118 },
  lycaon:    { idle: [0, 4, .2], run: [1, 6, .09], attack: [2, 9, .05], h: 128 },
  hypnos:    { idle: [0, 4, .2], run: [1, 6, .09], attack: [2, 9, .07], h: 128 },
  eos:       { idle: [0, 4, .2], run: [1, 6, .1], attack: [2, 9, .08], h: 128 },
  proteus:   { idle: [0, 4, .2], run: [1, 6, .1], attack: [2, 9, .07], h: 128 },
  atalanta:  { idle: [0, 4, .2], run: [1, 6, .09], attack: [2, 9, .07], h: 128 },
  glaucus:   { idle: [0, 4, .2], run: [1, 6, .1], attack: [2, 9, .08], h: 128 },
  asteria:   { idle: [0, 4, .2], run: [1, 6, .1], attack: [2, 9, .08], h: 128 },
  artemis:   { idle: [0, 4, .2], run: [1, 6, .09], attack: [2, 9, .07], h: 134 },
  achilles:  { idle: [0, 4, .2], run: [1, 6, .09], attack: [2, 9, .075], h: 122 },
  prometheus: { idle: [0, 4, .2], run: [1, 6, .09], attack: [2, 9, .08], h: 122 },
  medea:     { idle: [0, 4, .2], run: [1, 6, .09], attack: [2, 9, .075], h: 120 },
  dionysus:  { idle: [0, 4, .2], run: [1, 6, .09], attack: [2, 9, .075], h: 124 },
  heracles:  { idle: [0, 4, .2], run: [1, 6, .09], attack: [2, 9, .08], h: 126 },
  theia:     { idle: [0, 4, .2], run: [1, 6, .09], attack: [2, 9, .08], h: 132 },
  hades:     { idle: [0, 4, .2], run: [1, 6, .09], attack: [2, 9, .08], h: 130 },
  atlas:     { idle: [0, 4, .2], run: [1, 6, .09], attack: [2, 9, .08], h: 126 },
  // ภูตธาตุ (sprites/elf/make_elf.py)
  elf_fire: { idle: [0, 4, .2], run: [1, 6, .08], attack: [2, 9, .08], h: 104 },
  elf_water: { idle: [0, 4, .2], run: [1, 6, .08], attack: [2, 9, .08], h: 104 },
  elf_leaf: { idle: [0, 4, .2], run: [1, 6, .08], attack: [2, 9, .08], h: 104 },
  elf_moon: { idle: [0, 4, .2], run: [1, 6, .08], attack: [2, 9, .08], h: 104 },
  // ร่างม่วง/แดงที่จำนวนเฟรมไม่เท่าร่างปกติ
  tharawadi_form: { idle: [0, 4, .18], run: [1, 6, .1], attack: [2, 9, .08] },
  chandra_form:   { idle: [0, 4, .2], run: [1, 6, .1], attack: [2, 9, .08] },
};
// มอนสเตอร์ช่องละ 96 (เท้า y=86) บอสช่องละ 208 (เท้า y=196) หันซ้าย แถว 0 idle แถว 1 attack
// idle [จำนวนเฟรม, วินาทีต่อเฟรม]  attack [จำนวนเฟรม, วินาทีต่อเฟรม, เฟรมที่โดนเป้า]  h ความสูงตัว (ใช้วางแถบเลือด)  fly ลอยสูง bob ลอยขึ้นลง  บอสช่องใหญ่พิเศษ: c ขนาดช่อง, f เท้า, o เยื้องขวา
const MON = (BIG => ({
  lotus:  { idle: [4, .16], attack: [9, .07, 6], h: 55 },
  shroom: { idle: [6, .16], attack: [8, .07, 4], h: 55 },
  bat:    { idle: [9, .08], attack: [9, .07, 4], h: 60, fly: 20 },
  slime:  { idle: [4, .16], attack: [8, .07, 5], h: 59 },
  crab:   { idle: [6, .16], attack: [9, .07, 6], h: 59 },
  wisp:   { idle: [9, .1],  attack: [9, .07, 6], h: 60, fly: 8, bob: 3 },
  // ภาพ NovelAI (sprites/monsters/make_foes.py) บอสกลางบทเป็นภาพช่อง 208 เหมือนบอสด่าน
  stump: { idle: [6, .17], attack: [9, .07, 5], h: 62 },
  jelly: { idle: [6, .17], attack: [9, .07, 5], h: 62, fly: 8, bob: 3 },
  skull: { idle: [6, .17], attack: [9, .07, 5], h: 64 },
  scarab: { idle: [6, .17], attack: [9, .07, 5], h: 50 },
  cobra: { idle: [6, .17], attack: [9, .07, 5], h: 52 },
  urn: { idle: [6, .17], attack: [9, .07, 5], h: 68 },
  icewolf: { idle: [6, .17], attack: [9, .07, 5], h: 56 },
  snowowl: { idle: [6, .12], attack: [9, .07, 5], h: 52, fly: 18 },
  yeti: { idle: [6, .17], attack: [9, .07, 5], h: 58 },
  salam: { idle: [6, .17], attack: [9, .07, 5], h: 56 },
  bird: { idle: [6, .12], attack: [9, .07, 5], h: 62, fly: 18 },
  anvil: { idle: [6, .17], attack: [9, .07, 5], h: 45 },
  lamb: { idle: [6, .17], attack: [9, .07, 5], h: 48 },
  statue: { idle: [6, .17], attack: [9, .07, 5], h: 66 },
  harpy: { idle: [6, .12], attack: [9, .07, 5], h: 60, fly: 16 },
  boar: { idle: [6, .17], attack: [9, .1, 5], h: 156 },
  charybdis: { idle: [6, .17], attack: [9, .1, 5], h: 162 },
  charon: { idle: [6, .17], attack: [9, .1, 5], h: 168 },
  scorpion: { idle: [6, .17], attack: [9, .1, 5], h: 166 },
  griffin: { idle: [6, .17], attack: [9, .1, 5], h: 170 },
  bronzebull: { idle: [6, .17], attack: [9, .1, 5], h: 158 },
  argus: { idle: [6, .17], attack: [9, .1, 5], h: 160 },
  golem:    { idle: [8, .16], attack: [9, .1, 6], h: 175 },
  reef:     { idle: [8, .16], attack: [8, .1, 4], h: 177 },
  night:    { idle: [8, .16], attack: [9, .1, 7], h: 177 },
  // บอสดันเจี้ยน
  cyclops:  { idle: [8, .18], attack: [8, .1, 5], h: 232, ...BIG },
  hydra:    { idle: [8, .16], attack: [9, .1, 6], h: 242, ...BIG },
  medusa:   { idle: [8, .14], attack: [9, .1, 5], h: 235, ...BIG },
  cerberus: { idle: [4, .14], attack: [9, .1, 6], h: 223, ...BIG },
  kraken:   { idle: [8, .16], attack: [9, .1, 6], h: 238, ...BIG },
  ladon:    { idle: [8, .16], attack: [9, .1, 5], h: 244, ...BIG },
  sphinx:   { idle: [8, .18], attack: [9, .1, 5], h: 224, ...BIG },
  typhon:   { idle: [8, .16], attack: [9, .1, 7], h: 239, ...BIG },
  mimic:    { idle: [6, .16], attack: [7, .1, 5], h: 208, ...BIG },
  chimera:  { idle: [4, .2], attack: [8, .1, 5], h: 176 },
  boreas:   { idle: [8, .16], attack: [8, .1, 5], h: 188 },
  talos:    { idle: [8, .16], attack: [9, .1, 7], h: 192 },
  minotaur: { idle: [8, .18], attack: [8, .1, 5], h: 185 },
}))({ c: 288, f: 276, o: 4 }); // BIG = บอสดันเจี้ยนทุกแห่ง ใหญ่กว่าบอสอื่น 1.35 เท่า (ตั้งที่ BIG ใน make_bosses.py ด้วย)
// ภาพฮีโร่ตามร่าง ถ้าไม่มีไฟล์ร่างนั้นใช้ร่างปกติ
const heroImg = (id, form) => { const i = form && img[`h_${id}_${form}`]; return i && i.width ? i : img['h_' + id]; };
const KIND = { fire: ['#ffd24a', '#ff7a2a', '#fff6c8'], water: ['#5fe0ff', '#2a8fe0', '#e6fbff'], moon: ['#c9a6ff', '#7a4fe0', '#fff1b8'], leaf: ['#b8ec6a', '#4fa050', '#f4ffd0'], petal: ['#ff9ec4', '#d9447f', '#fff0f6'], tap: ['#ffffff', '#ffd24a', '#ffffff'] };
// ป้ายสถานะ: taunt ยั่วยุ, up โจมตีเพิ่ม, regen ฟื้นชีวิต, vuln เจ็บเพิ่ม, down โจมตีเบาลง, stun มึน
const ARROW = ['...#...', '..###..', '.#####.', '#######', '..###..', '..###..', '..###..'];
const MARK = {
  taunt: ['#ff8d7a', ['..###..', '..###..', '..###..', '..###..', '.......', '..###..', '..###..']],
  up:    ['#ffd24a', ARROW],
  regen: ['#8df0a0', ['..###..', '..###..', '#######', '#######', '#######', '..###..', '..###..']],
  vuln:  ['#d6a0ff', ['##...##', '###.###', '.#####.', '..###..', '.#####.', '###.###', '##...##']],
  down:  ['#7fc4ff', ARROW.slice().reverse()],
  stun:  ['#ffe97a', ['...#...', '...#...', '#######', '.#####.', '..###..', '.##.##.', '##...##']],
};
const calm = matchMedia('(prefers-reduced-motion: reduce)');

const TINY = new Set(['dot', 'spark', 'suck', 'petal', 'feather', 'bubble', 'note']);

class View {
  constructor(cv, game) { this.cv = cv; this.c = cv.getContext('2d'); this.g = game; this.fx = []; this.pop = []; this.shake = 0; this.banner = null; this.t = 0; this.font = '"Chakra Petch", sans-serif'; this.scene = new Scene(img); this.top = 0; this.hud = 0; this.resize(60); }
  // เพิ่มความสูงท้องฟ้าเหนือฉากเดิม ให้พอดีกับพื้นที่จอแนวตั้ง
  // top = ฟ้าที่ต่อเพิ่มด้านบน, w = ความกว้างฉาก (จอแนวนอนเกิน 480 ได้) พื้นที่ของทีมกว้าง 480 อยู่กลางฉาก เยื้องจากขอบซ้าย ox
  resize(top, w = W) { if (top === this.top && w === this.w) return; this.top = top; this.w = w; this.ox = (w - W) / 2 | 0; this.cv.width = w; this.cv.height = H + top; this.scene.resize(top, w); }

  // เม็ดเล็กๆ ลดตามระดับเอฟเฟกต์: กลางเหลือครึ่ง ต่ำเหลือ 1 ใน 4
  add(p) { if (View.level < 2 && TINY.has(p.k) && (this.thin = (this.thin || 0) + 1) % (View.level ? 2 : 4)) return; if (this.fx.length < 1000) this.fx.push(Object.assign({ t: 0, vx: 0, vy: 0, g: 0 }, p)); }
  burst(x, y, kind, n = 8, sp = 70) {
    const c = KIND[kind] || KIND.tap;
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, s = sp * (.4 + Math.random()); this.add({ k: 'dot', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 20, g: 160, life: .3 + Math.random() * .3, c: c[i % 3], r: 1 + Math.random() * 2 | 0 }); }
  }
  // n = ชนิดตัวเลขใน num.js (hit up down crit hurt heal gold)  ไม่ใส่ = ข้อความธรรมดา
  popup(x, y, text, c, size = 12, n = '', v = 0) {
    if (n && !Num.shows(n)) return;
    if (n) { const o = Num.look(n, n === 'crit' && Num.big(this.pop, v)), R = this.sharp && this.sharp.R || 1, i = Num.pic(text, o, R), p = { num: o, text, pic: i, R, w: i.width / R, h: i.height / R, x: x + (Math.random() * 12 - 6), y: y - 5, t: 0, life: o.life, turn: Math.random() * .5 }; if (this.pop.length < 60 && Num.place(this.pop, p, 12 + this.hud - this.top)) this.pop.push(p); return; }
    if (this.pop.length < 46) this.pop.push({ x: x + (Math.random() * 20 - 10), y, text, c, size, t: 0, life: .85 });
  }

  event(e) {
    const y = GY + (e.y || 0);
    switch (e.type) {
      case 'dmg': {
        const hy = y - (e.boss ? 92 : 30);
        this.popup(e.x, hy - 14, (e.adv > 0 ? '▲' : e.adv < 0 ? '▼' : '') + fmt(e.v), '#fff', 12, e.crit ? 'crit' : e.adv > 0 ? 'up' : e.adv < 0 ? 'down' : 'hit', e.v);
        // โจมตีปกติ: รอยอาวุธ (hit.js) กลางตัวศัตรู และศัตรูสะดุ้งถอย  อย่างอื่นหรือระดับต่ำ: เม็ดสีกระจาย
        const m = e.by && (this.g.mons || []).find(q => Math.abs(q.x - e.x) < 9 && q.y === e.y), sh = m && !m.boss && !m.hero && MON[m.kind];
        if (e.by && this.hitMark(e, e.man ? y - 48 : sh ? y - (sh.fly || 0) - sh.h * .5 : hy)) { if (View.level > 1) this.burst(e.x - 6, hy, e.kind, e.crit ? 5 : 2, 60); if (m && !calm.matches) { m.kick = 1; m.kickBy = (m.boss ? 3 : 5) * (e.crit ? 1.6 : 1); } }
        else this.burst(e.x - 6, hy, e.kind, e.crit ? 9 : 5, 60);
        if (e.crit) this.shake = Math.max(this.shake, 2); break;
      }
      case 'kill':
        for (let i = 0; i < (e.boss ? 26 : 6); i++) this.add({ k: 'coin', x: e.x, y: y - 24, vx: Math.random() * 120 - 60, vy: -80 - Math.random() * 80, g: 300, life: .8, floor: y - 2 });
        this.popup(e.x, y - (e.boss ? 92 : 60), '+' + fmt(e.g), '#ffe07a', 11, 'gold'); this.burst(e.x, y - 26, 'tap', 10, 90); if (e.boss) this.shake = 8; break;
      case 'passive': { // พาสซีฟทำงาน: ไอคอนเล็กลอยเหนือหัว
        this.add({ k: 'icon', id: e.id, x: e.x, y: y - 146, vy: -14, life: .7 });
        const h = DATA.heroes[e.id]; if (h.skills.passive.look === 'slash') this.add({ k: 'slash', x: e.x + 58, y: y - 44, life: .28, kind: h.kind });
        break;
      }
      case 'ouch': if (e.guard) this.add({ k: 'guard', x: e.x, y: y - 48, life: .3 }); this.popup(e.x + 10, y - 96, '-' + fmt(e.v), '#ff8d7a', 11, e.adv > 0 ? 'hurtUp' : e.adv < 0 ? 'hurtDown' : 'hurt'); break;
      case 'heal': this.popup(e.x, y - 110, '+' + fmt(e.v), '#8df0a0', 12, 'heal'); for (let i = 0; i < 7; i++) this.add({ k: 'dot', x: e.x + Math.random() * 50 - 25, y: y - Math.random() * 90, vy: -30, life: .7, c: '#a8ffd8', r: 2 }); break;
      case 'levelup': this.add({ k: 'ring', x: e.x, y: y - 4, life: .5, c: '#ffe07a' }); for (let i = 0; i < 9; i++) this.add({ k: 'dot', x: e.x + Math.random() * 50 - 25, y: y - 4, vy: -60 - Math.random() * 60, life: .6, c: '#ffe07a', r: 2 }); break;
      case 'skill': this.ultStart(e); break; // ภาพอัลติทั้งหมดอยู่ใน ult.js
      case 'shield': this.add({ k: 'guard', x: e.x, y: y - 48, life: .5 }); break;
      case 'block': this.add({ k: 'guard', x: e.x, y: y - 48, life: .3 }); this.popup(e.x + 10, y - 96, 'กันได้', '#9beeff', 11); break;
      case 'buff': this.popup(e.x, y - 118, 'โจมตีเพิ่ม', '#ffd24a', 11); this.burst(e.x, y - 40, 'fire', 6, 50); break;
      case 'revive': this.popup(e.x, y - 118, 'คืนชีพ!', '#fff1b8', 14); this.add({ k: 'ring', x: e.x, y: y - 4, life: .6, c: '#fff1b8' }); this.burst(e.x, y - 40, 'moon', 14, 80); break;
      case 'down': this.burst(e.x, y - 40, 'tap', 12, 60); break;
      case 'foeult': { const b = this.foes(); b.event(Object.assign({}, e, { type: 'skill' })); b.popup(e.x, y - 150, e.name, '#ffb09a', 13); break; }
      case 'boss': this.banner = { text: e.name, sub: e.duel ? 'ขอท้าประลอง!' : 'บอสปรากฏตัว!', t: 0, c: '#ff8d7a' }; this.shake = 5; break;
      case 'stage': this.banner = { text: 'ด่าน ' + Core.stageName(e.st), sub: (s => s.name + ' · ' + s.mood.name)(Scene.info(e.st)), t: 0, c: '#ffe07a' }; break;
      case 'dungeon': if (e.id === 'tower') { const F = Core.towerFloor(e.f); this.banner = { text: 'หอคอย ชั้น ' + e.f, sub: F.bossName + ' รออยู่', t: 0, c: '#ffe07a' }; break; }
        if (e.id === 'maze') { const p = this.g.place(); this.banner = { text: `ชั้น ${(this.g.dg.fl || 0) + 1} ห้อง ${this.g.dg.row + 1}`, sub: p.calm ? 'มอนสเตอร์ 2 คลื่น' : p.bossName + ' รออยู่', t: 0, c: '#8ffbe2' }; break; }
        if (DATA.souls.list[e.id]) { this.banner = { text: DATA.souls.list[e.id].name, sub: 'ดันเจี้ยนพิเศษ ระดับ' + DATA.souls.name, t: 0, c: '#ffb691' }; break; }
        this.banner = { text: DATA.dungeons[e.id].name, sub: (DATA.dungeons[e.id].gold ? 'ดันเจี้ยนทอง ระดับ' : DATA.dungeons[e.id].mat ? 'ดันเจี้ยนวัตถุดิบ ระดับ' : 'ดันเจี้ยนรูน ระดับ') + DATA.dungeon.floors[e.f - 1].name, t: 0, c: '#d6b4ff' }; break;
      case 'stun': this.popup(e.x, y - 104, 'มึน!', '#ffe97a', 14); break;
      case 'rush': this.popup(e.x, y - 126, 'ลดคูลดาวน์', '#ffe08a', 11); this.burst(e.x, y - 50, 'fire', 5, 40); break;
      case 'rise': this.popup(e.x, y - 118, 'ไม่มีวันล้ม!', '#ffe08a', 15); this.add({ k: 'ring', x: e.x, y: y - 4, life: .7, c: '#ffe08a' }); this.burst(e.x, y - 40, 'leaf', 16, 90); break;
      case 'proc': this.popup(e.x, y - 118, e.text, '#9beeff', 12); break;
      case 'fail': this.banner = { text: e.why, sub: e.dg ? e.dg.id === 'tower' ? 'ไม่เสียอะไร อัปทีมแล้วลองใหม่' : e.dg.id === 'maze' ? 'ทีมที่ลงล้มแล้ว ใช้คนที่เหลือสู้ต่อ' : DATA.souls.list[e.dg.id] ? 'ไม่เสียรอบ จัดทีมตามข้อมูลบุกยึดแล้วลองใหม่' : DATA.dungeons[e.dg.id].gold ? 'ไม่เสียสิทธิ์ อัปทีมแล้วลองใหม่' : 'ไม่เสียกุญแจ อัปทีมแล้วลองใหม่' : 'ถอยไปเก็บทองก่อน แล้วค่อยลุยใหม่', t: 0, c: '#ffb3a4' }; break;
    }
  }

  bar(x, y, w, f, c, h = 4) { const k = this.c; x |= 0; y |= 0; k.fillStyle = '#1c0d16'; k.fillRect(x - 1, y - 1, w + 2, h + 2); k.fillStyle = '#55313f'; k.fillRect(x, y, w, h); k.fillStyle = c; k.fillRect(x, y, Math.max(0, Math.round(w * f)), h); k.fillStyle = 'rgba(255,255,255,.35)'; k.fillRect(x, y, Math.max(0, Math.round(w * f)), 1); }
  petal(x, y, i) { const k = this.c, c = KIND.petal; x |= 0; y |= 0; k.fillStyle = c[1]; i % 2 ? k.fillRect(x - 3, y - 1, 6, 4) : k.fillRect(x - 2, y - 3, 4, 6); k.fillStyle = c[0]; i % 2 ? k.fillRect(x - 2, y - 1, 5, 3) : k.fillRect(x - 1, y - 3, 3, 5); k.fillStyle = c[2]; k.fillRect(x, y - 1, 1, 1); }
  note(x, y, c) { const k = this.c; x |= 0; y |= 0; for (const [d, f] of [[1, '#1c0d16'], [0, c]]) { k.fillStyle = f; k.fillRect(x - 4 - d, y - d, 6 + d * 2, 5 + d * 2); k.fillRect(x + 1 - d, y - 10 - d, 2 + d * 2, 11 + d * 2); k.fillRect(x + 1 - d, y - 10 - d, 6 + d * 2, 4 + d * 2); } }
  flask(x, y, t) { const k = this.c, c = KIND.fire; k.save(); k.translate(x | 0, y | 0); k.rotate((t * 14 | 0) * Math.PI / 4); const b = img.fx_bomb; if (b && b.width) { k.drawImage(b, -12, -20); k.restore(); return; } k.fillStyle = '#5a2a1a'; k.fillRect(-7, -6, 14, 13); k.fillRect(-3, -12, 6, 7); k.fillStyle = '#d8f2ff'; k.fillRect(-6, -5, 12, 11); k.fillRect(-2, -9, 4, 5); k.fillStyle = c[1]; k.fillRect(-6, -1, 12, 7); k.fillStyle = c[0]; k.fillRect(-4, 0, 7, 4); k.fillStyle = '#8a5a2a'; k.fillRect(-2, -12, 4, 3); k.restore(); }
  shadow(x, y, r) { const k = this.c; k.fillStyle = 'rgba(20,8,24,.28)'; k.fillRect((x - r) | 0, y | 0, r * 2, 3); k.fillRect((x - r + 4) | 0, (y - 1) | 0, r * 2 - 8, 5); }

  // ภาพที่กำลังโดนตี: ระบายขาวผ่าน canvas สำรอง
  white(i, sx, sy, sw, sh) {
    const o = this.off || (this.off = document.createElement('canvas')); if (o.width !== sw || o.height !== sh) { o.width = sw; o.height = sh; }
    const k = o.getContext('2d'); k.globalCompositeOperation = 'copy'; k.drawImage(i, sx, sy, sw, sh, 0, 0, sw, sh); k.globalCompositeOperation = 'source-atop'; k.fillStyle = 'rgba(255,255,255,.75)'; k.fillRect(0, 0, sw, sh); return o;
  }

  // เฟรมปัจจุบันของฮีโร่: [ภาพ, x, y, ขนาดช่อง, เท้า, ข้อมูลชีต]
  frame(u) {
    const i = heroImg(u.id, this.g.form(u.id)), sh = i !== img['h_' + u.id] && SHEET[u.id + '_form'] || SHEET[u.id], [row, n, spd] = sh[u.act === 'attack' && sh.attack ? 'attack' : u.moving && sh.run ? 'run' : 'idle'];
    return [i, (u.act === 'attack' && sh.attack ? Math.min(n - 1, u.t / spd | 0) : (this.t / spd | 0) % n) * CELL, row * CELL, CELL, FOOT, sh];
  }
  hero(u) {
    const k = this.c, [i, sx, sy, , , sh] = this.frame(u); if (!i.width) return;
    const hit = u.act === 'attack' && u.t >= .28; if (hit && !u.swung && !u.dead && DATA.heroes[u.id].melee && this.g.awake(u.id)) this.awakeSwing(u, DATA.heroes[u.id].kind); u.swung = hit;
    // ตัวตีใกล้ที่ยืนทับคนข้างหน้า: วาดถอยหลังให้เห็นทั้งคู่ (เฉพาะภาพ ไม่กระทบการสู้)
    const us = this.g.units, melee = q => DATA.heroes[q.id].melee, stack = melee(u) && !u.dead && us.slice(0, us.indexOf(u)).some(q => !q.dead && melee(q) && Math.abs(q.x - u.x) < 24);
    u.lag = (u.lag || 0) + ((stack ? 34 : 0) - (u.lag || 0)) * .15;
    let x = Math.round(u.x - u.lag), y = GY + u.y, ox = 0, oy = 0, rot = 0;
    if (!sh.run && u.moving) oy = -Math.abs(Math.sin(this.t * 11)) * 5;
    if (!sh.attack && u.act === 'attack') { const p = Math.min(1, u.t / .4); ox = p < .5 ? -8 * p : -4 + 14 * (p - .5); oy = -Math.sin(p * Math.PI) * 6; }
    this.shadow(x, y - 1, 26);
    const big = this.foe && u.m && u.m.lord ? 1.35 : 1; // บอสดันเจี้ยนพิเศษตัวใหญ่กว่าฮีโร่
    k.save(); k.translate(x + ox, Math.round(y + oy)); k.scale(big, big);
    if (u.dead) { k.globalAlpha = .45; k.rotate(-Math.PI / 2); k.translate(0, 24); }
    if (u.back) k.scale(-1, 1);
    if (u.hurt > 0 && !u.dead) k.drawImage(this.white(i, sx, sy, CELL, CELL), -CELL / 2, -FOOT); else k.drawImage(i, sx, sy, CELL, CELL, -CELL / 2, -FOOT, CELL, CELL);
    k.restore();
    if (u.dead) return; const tall = (sh.h || 136) * big, by = y - tall + (u.y < 0 ? 4 : 0);
    this.bar(x - 20, by, 40, u.hp / u.max, this.foe ? '#ff6f5c' : u.hp / u.max > .35 ? '#7be07a' : '#ff7a5c'); if (this.foe) this.gem(x + 24, by + 2, DATA.heroes[u.id].kind);
    if (u.shield > 0) { k.fillStyle = '#9beeff'; k.fillRect(x - 20, by - 4, Math.max(1, Math.round(40 * Math.min(1, u.shield / u.max))), 3); k.globalAlpha = .65 + Math.sin(this.t * 5) * .15; k.strokeStyle = '#9beeff'; k.lineWidth = 2; k.beginPath(); k.ellipse(x, y - tall * .43, 46, tall * .47, 0, 0, 7); k.stroke(); k.globalAlpha = .16; k.fillStyle = '#9beeff'; k.fill(); k.globalAlpha = 1; }
    this.marks(x, by - 12, [u.tauntT > 0 && 'taunt', u.buffT > 0 && 'up', u.regenT > 0 && 'regen', u.vulnT > 0 && 'vuln', u.weakT > 0 && 'down', u.stunT > 0 && 'stun']); if (u.stunT > 0) this.dizzy(x, by + 14);
  }
  // ดาววนเหนือหัวตอนมึน
  dizzy(x, y, r = 20) {
    const k = this.c; for (let i = 0; i < 4; i++) { const a = this.t * 5 + i * Math.PI / 2, px = Math.round(x + Math.cos(a) * r), py = Math.round(y + Math.sin(a) * r * .3), s = Math.sin(a) > 0 ? 2 : 1; k.fillStyle = '#8a5a10'; k.fillRect(px - s - 1, py - 1, s * 2 + 3, 3); k.fillRect(px - 1, py - s - 1, 3, s * 2 + 3); k.fillStyle = '#ffe97a'; k.fillRect(px - s, py, s * 2 + 1, 1); k.fillRect(px, py - s, 1, s * 2 + 1); }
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
    const c = m.boss ? sh.c || 208 : 96, foot = m.boss ? sh.f || 196 : 86, y = GY + m.y;
    const fly = (sh.fly || 0) + Math.sin(m.t * 3) * (sh.bob || 0);
    // เริ่มท่าโจมตีก่อนดาเมจออก ให้เฟรมที่ฟาดตรงกับตอนฮีโร่เสียเลือดพอดี (ดาเมจออกเมื่อ m.cd ครบ)
    const [an, spd, hit] = sh.attack, wind = hit * spd, at = m.act > 0 ? wind + .35 - m.act : m.cd <= wind ? wind - m.cd : -1;
    const atk = m.hp > 0 && this.g.phase === 'fight' && at >= 0 && at < an * spd;
    const row = atk ? 1 : 0, fr = atk ? Math.min(an - 1, at / spd | 0) : (m.t / sh.idle[1] | 0) % sh.idle[0];
    const near = atk ? Math.max(0, 1 - Math.abs(at - wind) / .24) : 0, lunge = -near * (m.boss ? 14 : 20);
    const sx = m.x + (m.boss ? sh.o ?? 16 : 0) + (m.kick > 0 ? m.kickBy * m.kick ** 2 : 0); // บอสตัวใหญ่ วาดเยื้องขวาไม่ให้บังฮีโร่ตัวหน้า
    this.shadow(sx, y - 1, m.boss ? sh.c ? 96 : 70 : 22);
    k.save(); k.translate(Math.round(sx + lunge), Math.round(y - fly));
    if (m.hp <= 0) { k.globalAlpha = m.die / .45; k.translate((.45 - m.die) * 60, -(.45 - m.die) * 40); }
    if (m.hurt > 0) k.drawImage(this.white(i, fr * c, row * c, c, c), -c / 2, -foot + 2); else k.drawImage(i, fr * c, row * c, c, c, -c / 2, -foot + 2, c, c);
    k.restore();
    if (m.hp > 0 && !m.boss) { this.bar(m.x - 18, y - fly - sh.h - 8, 36, m.hp / m.max, '#ff6f5c'); this.gem(m.x - 21, y - fly - sh.h - 6, m.el); }
    if (m.hp > 0) this.marks(Math.round(sx), Math.round(y - fly - sh.h - 20), [m.vulnT > 0 && 'vuln', m.weakT > 0 && 'down', m.stunT > 0 && 'stun']); if (m.hp > 0 && m.stunT > 0) this.dizzy(sx, y - fly - sh.h - 2, m.boss ? 34 : 18);
  }
  effect(p) {
    const k = this.c; if (p.t < 0) return; const f = p.t / p.life, c = KIND[p.kind] || KIND.tap;
    if (p.k === 'hit') this.hitDraw(p, f);
    else if (p.k === 'dot') { k.fillStyle = p.c; k.fillRect(p.x | 0, p.y | 0, p.r, p.r); }
    else if (p.k === 'note') { k.globalAlpha = Math.min(1, (1 - f) * 2.5); this.note(p.x + Math.sin(p.t * 6) * 4, p.y, p.c); k.globalAlpha = 1; }
    else if (p.k === 'bubble') { k.globalAlpha = Math.min(1, (1 - f) * 2.5); k.strokeStyle = KIND.water[2]; k.lineWidth = 1.5; k.beginPath(); k.arc(p.x, p.y, p.r, 0, 7); k.stroke(); k.fillStyle = '#fff'; k.fillRect((p.x - p.r / 2) | 0, (p.y - p.r / 2) | 0, 2, 2); k.globalAlpha = 1; }
    else if (p.k === 'coin') { const w = [5, 3, 1, 3][(p.t * 14 | 0) % 4]; k.fillStyle = '#8a4a12'; k.fillRect((p.x - w / 2 - 1) | 0, (p.y - 1) | 0, w + 2, 7); k.fillStyle = '#ffd24a'; k.fillRect((p.x - w / 2) | 0, p.y | 0, w, 5); }
    else if (p.k === 'icon') { const i = img[`sk_${p.id}_passive${this.g.awake(p.id) ? '_red' : ''}`]; if (i.width) { k.globalAlpha = Math.min(1, (1 - f) * 3); k.fillStyle = '#f5c95c'; k.fillRect((p.x | 0) - 13, (p.y | 0) - 13, 26, 26); k.drawImage(i, (p.x | 0) - 12, (p.y | 0) - 12, 24, 24); k.globalAlpha = 1; } }
    else if (p.k === 'guard') { k.globalAlpha = 1 - f; k.strokeStyle = '#9beeff'; k.lineWidth = 2; k.beginPath(); k.ellipse(p.x, p.y, 34 + f * 6, 50 + f * 6, 0, 0, 7); k.stroke(); k.globalAlpha = 1; }
    else if (p.k === 'ring') { k.strokeStyle = p.c; k.lineWidth = 3 * (1 - f) + 1; k.beginPath(); k.ellipse(p.x, p.y, 10 + f * 34, 4 + f * 10, 0, 0, 7); k.stroke(); }
    else if (p.k === 'slash') { k.save(); k.translate(p.x, p.y); k.globalAlpha = 1 - f * f; for (let j = 0; j < 3; j++) { k.strokeStyle = c[[1, 0, 2][j]]; k.lineWidth = (13 - j * 4.5) * (1 - f) + 1; k.beginPath(); k.arc(-34, 4, 58, -1.35 + f * .5, -1.35 + f * .5 + Math.min(1, f * 4) * 2.5); k.stroke(); } k.restore(); }
    else if (p.k === 'flask') this.flask(p.x0 + (p.x - p.x0) * f, p.y0 + (p.y - p.y0) * f - Math.sin(f * Math.PI) * 26, p.t);
    else if (p.k === 'petal') { k.globalAlpha = Math.min(1, (1 - f) * 2.5); this.petal(p.x + Math.sin(p.t * 7) * 4, p.y, p.t * 9 | 0); k.globalAlpha = 1; }
    else this.ultEffect(p, f, k, c);
  }
  text(s, x, y, size, c, w = 3, al = 'center') { const k = this.c; k.font = `700 ${size}px ${this.font}`; k.textAlign = al; k.lineJoin = 'round'; k.strokeStyle = '#1c0d16'; k.lineWidth = w; k.strokeText(s, x, y); k.fillStyle = c; k.fillText(s, x, y); }

  // แยกเป็นชั้นๆ ให้อารีน่า (arena_ui.js) วาดสองฝั่งในจอเดียวได้
  shots() {
    const g = this.g, k = this.c;
    for (const p of g.shots) {
      const f = p.t / p.dur, x = p.x + (p.m.x - p.x) * f, y = GY + p.y - 56 + (p.m.y + 24) * f - Math.sin(f * Math.PI) * 14, c = KIND[p.kind];
      if (g.awake(p.id)) this.awakeShot(x, y, p.kind);
      if (DATA.heroes[p.id].skills.normal.look === 'petal') { for (let j = 0; j < 4; j++) this.petal(x - j * 7, y + Math.sin(p.t * 22 + j * 1.7) * 6, j + p.t * 14 | 0); if (Math.random() < .5) this.add({ k: 'petal', x, y, vx: -20, vy: 14, life: .35 }); }
      else if (DATA.heroes[p.id].skills.normal.look === 'flask') { this.flask(x, y - Math.sin(f * Math.PI) * 22, p.t); if (Math.random() < .5) this.add({ k: 'dot', x, y, vx: -20, life: .3, c: c[0], r: 2 }); }
      else if (DATA.heroes[p.id].skills.normal.look === 'note') { for (let j = 0; j < 3; j++) this.note(x - j * 13, y + Math.sin(p.t * 18 + j * 1.5) * 6, j % 2 ? KIND.petal[0] : c[j]); }
      else if (p.kind === 'leaf') { k.fillStyle = '#6b3d22'; k.fillRect((x - 16) | 0, y | 0, 16, 2); k.fillStyle = c[0]; k.fillRect((x - 19) | 0, (y - 2) | 0, 5, 6); k.fillStyle = '#fff'; k.fillRect(x | 0, (y - 1) | 0, 4, 4); }
      else { k.fillStyle = c[1]; k.fillRect((x - 8) | 0, (y - 8) | 0, 16, 16); k.fillStyle = c[0]; k.fillRect((x - 6) | 0, (y - 10) | 0, 12, 20); k.fillRect((x - 10) | 0, (y - 6) | 0, 20, 12); k.fillStyle = c[2]; k.fillRect((x - 4) | 0, (y - 4) | 0, 8, 8); if (Math.random() < .6) this.add({ k: 'dot', x, y, vx: -20, life: .3, c: c[0], r: 2 }); }
    }
  }
  effects(dt) {
    for (const p of this.fx) { if (p.delay > 0) { p.delay -= dt; continue; } p.t += dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.floor && p.y > p.floor) { p.y = p.floor; p.vy *= -.4; } this.effect(p); }
    this.fx = this.fx.filter(p => p.delay > 0 || p.t < p.life);
  }
  // ตัวเลขและข้อความลอย วาดบนผืนผ้าใบคมชัด (Num.layer) เลื่อนตามฉากที่สั่นอยู่
  popups(dt) {
    const L = Num.layer(this); if (!L) return; const k = L.k, t = this.c.getTransform(), m = [t.e, t.f];
    for (const p of this.pop) { p.t += dt; if (p.num && p.t < p.life) { if (p.R !== L.R) { p.pic = Num.pic(p.text, p.num, L.R); p.R = L.R; } Num.back(L, m, p); } }
    const main = this.c; this.c = k; for (const p of this.pop) { if (p.t >= p.life) continue; if (p.num) { Num.draw(L, m, p); continue; } k.setTransform(L.R, 0, 0, L.R, m[0] * L.R, m[1] * L.R); k.globalAlpha = Math.min(1, (p.life - p.t) * 4); this.text(p.text, p.x, p.y - Math.min(1, p.t * 3) * 16, p.size, p.c); }
    this.c = main; k.globalAlpha = 1; this.pop = this.pop.filter(p => p.t < p.life);
  }
  // ทีมฮีโร่ฝั่งศัตรูในหอคอย: วาดผ่าน View อีกตัวที่กลับซ้ายขวา แปลงข้อมูลมอนสเตอร์ใน core.js เป็นหน้าตาเดียวกับฮีโร่ของเรา
  foes() {
    if (this.b) return this.b; const a = this, G = () => a.g, b = this.b = Object.create(View.prototype), T = DATA.tower.duel;
    const wrap = m => { const u = m.view || (m.view = { id: m.hero, lag: 0 }), h = DATA.heroes[m.hero], hit = h.melee ? .48 : .24, fight = G().phase === 'fight' && m.hp > 0, t = m.act > 0 ? hit + .35 - m.act : m.cd <= hit ? hit - m.cd : -1, near = Math.max(0, 1 - Math.abs(t - hit) / .24);
      const f = G().up()[0], go = h.melee && t >= 0 && f ? Math.max(0, m.x - f.x - h.reach) * near : 0; // ตัวตีใกล้พุ่งเข้าไปฟาดแล้วกลับที่เดิม
      if (m.cast > 0) m.cast -= 1 / 60;
      return Object.assign(u, { m, x: W - m.x + go, y: m.y, hp: m.hp, max: m.max, dead: m.hp <= 0, hurt: m.hurt, moving: m.x > m.tx, act: fight && (t >= 0 || m.cast > 0) ? 'attack' : null, t: m.cast > 0 ? .7 - m.cast : t, shield: m.shield || 0, buffT: m.buffT || 0, vulnT: m.vulnT, weakT: m.weakT, stunT: m.stunT }); };
    const g = {
      get units() { return G().mons.filter(m => m.hero).map(wrap); }, get mons() { return G().units.map(u => ({ x: W - u.x, y: u.y, hp: u.hp, max: u.max })); }, nearest() { return this.mons.filter(m => m.hp > 0).sort((p, q) => p.x - q.x)[0] || null; },
      get star() { return (G().mons[0] || {}).star || 1; }, form() { const i = Core.starInfo(this.star); return i.tier ? i.id : ''; }, awake() { return this.form() === 'red'; }, get phase() { return G().phase; },
      // กระสุนของตัวตีไกล: ออกก่อนดาเมจ .24 วินาที
      get shots() { const to = this.nearest(); return to ? this.units.filter(u => !u.dead && !DATA.heroes[u.id].melee && u.act && !(u.m.cast > 0) && u.m.cd > 0 && u.m.cd <= .24).map(u => ({ id: u.id, x: u.x + 26, y: u.y, m: to, t: .24 - u.m.cd, dur: .24, kind: DATA.heroes[u.id].kind })) : []; },
    };
    return Object.assign(b, { cv: a.cv, c: a.c, g, fx: [], pop: [], shake: 0, t: 0, font: a.font, hud: 0, foe: true, popup: (x, ...r) => a.popup(W - x, ...r) });
  }
  draw(dt) {
    this.t += dt; const b = this.g.duel ? this.foes() : null, flip = f => { if (!b) return; const k = this.c; k.save(); k.translate(W, 0); k.scale(-1, 1); f(); k.restore(); };
    if (b) { b.t += dt; b.top = this.top; b.w = this.w; b.ox = this.ox; this.shake = Math.max(this.shake, b.shake); b.shake = 0; } else if (this.b) { this.b.fx = []; this.b.ult = null; this.b.dim = 0; this.b.quakes = null; this.b.cam = null; }
     const g = this.g, k = this.c;
    k.imageSmoothingEnabled = false; k.setTransform(1, 0, 0, 1, 0, this.top);
    this.shake = Math.max(0, this.shake - dt * 14);
    this.scene.back(k, dt, g.sceneStage(), g.scroll);
    if (this.shake > 0 && !calm.matches) k.translate((Math.random() * this.shake - this.shake / 2) | 0, (Math.random() * this.shake - this.shake / 2) | 0);
    if (this.shake > 0 && !this.scene.fade) k.drawImage(this.scene.now.canvas, 0, -this.top);
    k.translate(this.ox, 0);
    for (const m of g.mons) if (m.kick > 0) m.kick -= dt * 5.5; // สะดุ้งตอนโดนตี ภาพล้วน
    const all = [...g.units.map(u => [u.y, () => this.hero(u), u]), ...(b ? b.g.units.map(u => [u.y, () => flip(() => b.hero(u))]) : g.mons.map(m => [m.y, () => this.mon(m)]))].sort((a, b) => a[0] - b[0]);
    this.stage(k, dt, all.map(a => ({ draw: a[1], u: a[2] })), () => { this.ultBack(k, dt); flip(() => b.ultBack(k, dt)); });
    this.shots(); this.effects(dt); flip(() => { b.shots(); b.effects(dt); });
    k.translate(-this.ox, 0); if (!(this.cutA > .3)) this.scene.front(k, g.scroll); k.translate(this.ox, 0); this.lens(k, dt, b); this.popups(dt);
    k.setTransform(1, 0, 0, 1, this.ox, this.top);
    const hy = this.hud; // เลื่อนแถบบอสลงเมื่อปุ่มด้านบนบัง
    if (g.boss && g.boss.hp > 0) { const [bx, bw] = MON[g.boss.kind].c ? this.land ? [140, 156] : [96, 180] : [120, 240]; /* บอสใหญ่: แถบสั้นลง ไม่พาดหน้าบอส */ this.bar(bx, 26 + hy, bw, g.boss.hp / g.boss.max, '#ff5f4c', 8); this.gem(bx - 10, 29 + hy, g.boss.el, 7); this.text(g.biome().bossName, bx, 20 + hy, 12, '#fff', 3, 'left'); this.text(Math.ceil(g.bossT) + ' วิ', bx + bw, 20 + hy, 12, g.bossT < 10 ? '#ff8d7a' : '#ffe07a', 3, 'right'); }
    if (b && g.alive().length) { const l = g.mons, [bx, bw] = this.land ? [165, 190] : [130, 220]; this.bar(bx, 26 + hy, bw, l.reduce((a, m) => a + m.hp, 0) / l.reduce((a, m) => a + m.max, 0), '#ff5f4c', 8); this.text(g.biome().bossName, bx, 20 + hy, 12, '#fff', 3, 'left'); if (g.bossT < Infinity) this.text(Math.ceil(g.bossT) + ' วิ', bx + bw, 20 + hy, 12, g.bossT < 10 ? '#ff8d7a' : '#ffe07a', 3, 'right'); }
    if (this.banner) { const q = this.banner; q.t += dt; if (q.t < 1.7) { k.globalAlpha = Math.min(1, q.t * 5, (1.7 - q.t) * 4); const by = this.land ? hy + 72 : hy ? 106 : g.boss || b ? 92 : 72; this.text(q.text, W / 2, by, 24, q.c, 5); this.text(q.sub, W / 2, by + 20, 12, '#fff', 3); k.globalAlpha = 1; } else this.banner = null; }
  }
}
View.KIND = KIND; View.img = img; View.level = 2; /* ระดับเอฟเฟกต์สกิล 0 ต่ำ 1 กลาง 2 สูง */ window.View = View; window.viewReady = ready; window.heroImg = heroImg;
})();
