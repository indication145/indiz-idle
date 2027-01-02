// เสียงและดนตรีตอนใช้อัลติ: เสียงจริงจาก sfx.js (ดาบ น้ำ เวท) ผสมกับเสียงสร้างด้วยโค้ด ถ้า sfx.js ยังไม่มาใช้เสียงโค้ดล้วน
// ลำดับแบบ Knights Chronicle: รวมพลัง (เสียงไต่ขึ้น) > กระแทกตรงกับดาเมจ > ดนตรีสั้นประจำธาตุค้างต่อ
// TAP = กลุ่มเสียงโจมตีปกติโดนศัตรู ตามรอยอาวุธ (SHAPE ใน hit.js)
// HIT = เสียงของแต่ละ look, MUSIC = ดนตรีของแต่ละธาตุ (ทุกธาตุอยู่ในบันไดเสียงเดียวกัน ออกซ้อนกันได้ไม่เพี้ยน)
(function () {
'use strict';
const CARE = ['bloom', 'song', 'moonbeam', 'vines', 'dawn', 'revel', 'firmament', 'prism']; // ท่าช่วยทีม: เสียงนุ่ม ไม่มีแรงระเบิด
const hz = m => 440 * 2 ** ((m - 69) / 12); // เลขโน้ต MIDI > ความถี่

// ---------- ปุ่มความดังรวม (แถบลากในตั้งค่า): ทุกเสียงต้องต่อเข้า outOf(c) ห้ามต่อเข้า c.destination ตรงๆ
let level = 1; const outs = new WeakMap(), loud = v => v * v; // หูได้ยินไม่เป็นเส้นตรง ยกกำลังสองแล้วลากครึ่งทางฟังเหมือนดังครึ่งหนึ่ง
// กันเสียงแตก: เปิดดังสุดแล้วเพลง อัลติ เสียงตีดังพร้อมกันเกินเพดานลำโพง จึงกดเฉพาะยอดที่เกิน -3 dB  .82 = หักส่วนที่ตัวกดเสียงเร่งให้เอง (+1.71 dB) เสียงปกติจึงดังเท่าเดิม
const guard = c => { if (!c.createDynamicsCompressor) return c.destination; const d = c.createDynamicsCompressor(), g = c.createGain(); d.threshold.value = -3; d.knee.value = 0; d.ratio.value = 20; d.attack.value = .002; d.release.value = .12; g.gain.value = .821; d.connect(g); g.connect(c.destination); return d; };
const outOf = c => { let g = outs.get(c); if (!g) { g = c.createGain(); g.gain.value = loud(level); g.connect(guard(c)); outs.set(c, g); } return g; };

// ---------- เครื่องเสียง 1 ชุดต่อ 1 context: เสียงแห้ง + เสียงก้อง > กันเสียงแตก > ลำโพง
const rigs = new WeakMap();
const rigOf = c => {
  if (rigs.has(c)) return rigs.get(c);
  const r = { dry: c.createGain(), wet: c.createGain() }, comp = c.createDynamicsCompressor(), room = c.createConvolver(), rate = c.sampleRate;
  const noise = r.noise = c.createBuffer(1, rate * 2, rate), n = noise.getChannelData(0); for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;
  const ir = c.createBuffer(2, rate * 1.5 | 0, rate); for (let h = 0; h < 2; h++) { const d = ir.getChannelData(h); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3.2; } room.buffer = ir;
  comp.threshold.value = -16; comp.ratio.value = 8; comp.attack.value = .003; comp.release.value = .18;
  r.dry.connect(comp); r.wet.connect(room).connect(comp); comp.connect(outOf(c)); rigs.set(c, r); return r;
};

// เสียงจริง: แกะครั้งแรกที่ใช้แล้วเก็บไว้ คืน [บัฟเฟอร์, วินาทีที่ดังสุด]
const clips = {}, root = typeof window === 'undefined' ? globalThis : window;
const clipOf = (c, name) => {
  if (clips[name]) return clips[name]; const q = root.SFX && root.SFX[name]; if (!q) return null;
  const s = atob(q[2]), n = s.length >> 1, b = c.createBuffer(1, n, q[0]), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = ((s.charCodeAt(i * 2) | s.charCodeAt(i * 2 + 1) << 8) << 16 >> 16) / 32768;
  return clips[name] = [b, q[1], n / q[0]];
};

// ---------- เครื่องดนตรี: t = วินาทีในเกมนับจากกดอัลติ (หารด้วยความเร็วเกมให้เอง), d = ความยาว, v = ความดัง
class Kit {
  constructor(c, { rate = 1, vol = 1, at, wet = .45 } = {}) {
    const r = rigOf(c); this.c = c; this.rate = rate; this.t0 = at === undefined ? c.currentTime + .01 : at; this.noise = r.noise; this.end = 0;
    this.bus = c.createGain(); this.bus.gain.value = vol; this.bus.connect(r.dry); const send = c.createGain(); send.gain.value = wet; this.bus.connect(send).connect(r.wet);
  }
  // ขึ้นใน a วินาที แล้วค่อยๆ หาย (hold = ค้างก่อนหาย)
  env(t, d, v, a = .004, hold = 0) { const g = this.c.createGain(), p = g.gain, s = this.t0 + t / this.rate; a = Math.min(a, d * .9); p.setValueAtTime(.0001, s); p.exponentialRampToValueAtTime(Math.max(v, .0002), s + a); if (hold) p.setValueAtTime(Math.max(v, .0002), s + a + hold); p.exponentialRampToValueAtTime(.0001, s + Math.max(d, a + hold + .02)); g.connect(this.bus); this.end = Math.max(this.end, s + d); return [g, s]; }
  tone(t, f, d, v, { to, type = 'sine', a, hold, lp, lpTo, det = 0 } = {}) {
    const [g, s] = this.env(t, d, v, a, hold), o = this.c.createOscillator(); o.type = type; o.detune.value = det; o.frequency.setValueAtTime(f, s); if (to) o.frequency.exponentialRampToValueAtTime(to, s + d);
    if (lp) { const q = this.c.createBiquadFilter(); q.type = 'lowpass'; q.frequency.setValueAtTime(lp, s); if (lpTo) q.frequency.exponentialRampToValueAtTime(lpTo, s + d); o.connect(q).connect(g); } else o.connect(g);
    o.start(s); o.stop(s + d + .02);
  }
  hiss(t, d, v, f, to = f, { type = 'bandpass', q = 1, a, hold } = {}) {
    const [g, s] = this.env(t, d, v, a, hold), b = this.c.createBufferSource(), w = this.c.createBiquadFilter(); b.buffer = this.noise; b.loop = true; w.type = type; w.Q.value = q; w.frequency.setValueAtTime(f, s); w.frequency.exponentialRampToValueAtTime(to, s + d);
    b.connect(w).connect(g); b.start(s, Math.random()); b.stop(s + d + .02);
  }
  // เสียงจริง: จุดดังสุดตรงกับ t พอดี (sp = เร็ว/แหลมขึ้น) คืน false ถ้าไม่มีไฟล์
  clip(t, name, v = 1, sp = 1) {
    const q = clipOf(this.c, name); if (!q) return false; const [b, p, len] = q, s = this.t0 + t / this.rate - p / sp, cut = Math.max(0, this.t0 - s), g = this.c.createGain(), o = this.c.createBufferSource();
    o.buffer = b; o.playbackRate.value = sp; const a = s + cut; g.gain.setValueAtTime(cut ? .0001 : v, a); if (cut) g.gain.exponentialRampToValueAtTime(v, a + .02); o.connect(g).connect(this.bus); o.start(a, cut * sp); this.end = Math.max(this.end, s + len / sp); return true;
  }
  // ---- เสียงประกอบ
  rise(t, end, v = 1) { const d = (end - t) / this.rate, u = this.clip(end, 'rush', .4 * v) ? .6 * v : v; this.hiss(t, d, .16 * u, 300, 5200, { q: 1.4, a: d * .85 }); this.tone(t, 110, d, .05 * v, { to: 440, type: 'sawtooth', a: d * .85, lp: 500, lpTo: 2600 }); }
  boom(t, v = 1) { this.tone(t, 165, .75, .75 * v, { to: 34 }); this.hiss(t, .5, .5 * v, 1500, 90, { type: 'lowpass' }); this.hiss(t, .06, .3 * v, 3200, 1800, { q: .6 }); }
  thud(t, v = 1) { this.tone(t, 130, .28, .45 * v, { to: 46 }); this.hiss(t, .16, .22 * v, 900, 160, { type: 'lowpass' }); }
  swish(t, v = 1, f = 5200) { if (this.clip(t + .04, 'swing' + (1 + (this.sw = (this.sw || 0) + 1) % 3), .5 * v, Math.max(.8, Math.min(1.35, f / 5200)))) v *= .35; this.hiss(t, .2, .3 * v, f, f * .22, { q: 1.6, a: .03 }); }
  steel(t, v = 1, f = 1900) { if (this.clip(t, f < 1000 ? 'ring' : 'steel' + (1 + (this.st = (this.st || 0) + 1) % 2), .42 * v, Math.max(.6, Math.min(1.25, f / 1900)))) v *= .4; for (const [m, g] of [[1, 1], [1.51, .7], [2.74, .5], [4.1, .25]]) this.tone(t, f * m, .5 / Math.sqrt(m), .07 * v * g, { type: 'triangle' }); }
  fire(t, d, v = 1) { this.hiss(t, d, .26 * v, 900, 260, { q: .5, a: .05 }); for (let i = 0; i < d * 9; i++) this.hiss(t + Math.random() * d * this.rate, .03, .16 * v, 2600 + Math.random() * 2400); }
  splash(t, d, v = 1) { if (this.clip(t + .38, 'splash' + (1 + (this.sp = (this.sp || 0) + 1) % 2), .6 * v)) v *= .5; this.hiss(t, d, .3 * v, 500, 1900, { q: .5, a: d * .35 }); this.hiss(t, d, .1 * v, 6000, 2600, { type: 'highpass', a: d * .4 }); }
  // ---- เครื่องดนตรี
  bell(t, m, v = 1, d = 1.3) { const f = hz(m); for (const [k, g] of [[1, 1], [2.76, .4], [5.4, .15]]) this.tone(t, f * k, d / Math.sqrt(k), .1 * v * g); }
  harp(t, m, v = 1) { this.tone(t, hz(m), .8, .13 * v, { type: 'triangle' }); this.tone(t, hz(m + 12), .4, .035 * v); }
  flute(t, m, d, v = 1) { this.tone(t, hz(m), d, .1 * v, { a: .05, hold: d * .4 }); this.hiss(t, d, .012 * v, hz(m) * 2, hz(m) * 2, { q: 6, a: .04 }); }
  brass(t, notes, d, v = 1) { for (const m of notes) for (const det of [-7, 7]) this.tone(t, hz(m), d, .055 * v, { type: 'sawtooth', det, a: .025, hold: d * .3, lp: 2800, lpTo: 600 }); }
  choir(t, notes, d, v = 1) { for (const m of notes) for (const det of [-9, 8]) this.tone(t, hz(m), d, .04 * v, { type: 'triangle', det, a: .14, hold: d * .4, lp: 1700 }); }
}

// ---------- ดนตรีประจำธาตุ (k เครื่อง, T วินาทีที่กระแทก, big = อเวคแล้ว, care = ท่าช่วยทีม)
const run = (k, how, notes, t, gap, v) => notes.forEach((m, i) => k[how](t + i * gap, m, v));
const MUSIC = {
  fire(k, T, big, care) { if (care) { run(k, 'harp', [57, 62, 65], .04, T / 4, .9); k.choir(T, [50, 57, 62, 65], big ? 2.4 : 1.7, 1.2); run(k, 'bell', big ? [74, 77, 81, 86] : [74, 77, 81], T + .1, .12, .6); return; } k.brass(0, [57], .2); k.brass(T * .5, [60], .2); k.brass(T, big ? [38, 50, 57, 62, 65] : [50, 57, 62, 65], big ? 2.2 : 1.5, 1.1); if (big) { k.brass(T + .3, [69], .22); k.brass(T + .45, [72], .22); k.brass(T + .6, [62, 69, 74], 1.2); } },
  water(k, T, big) { run(k, 'harp', [53, 57, 60, 65, 69], .02, T / 5, .9); k.choir(T, [53, 60, 65, 69], big ? 2.4 : 1.7, 1.2); run(k, 'harp', big ? [72, 77, 81, 84, 89] : [72, 77, 81], T + .1, .09, 1); },
  moon(k, T, big) { k.choir(0, [46, 53], T / k.rate + .5, .9); run(k, 'bell', [70, 77], .04, T * .45, .7); k.choir(T, big ? [46, 58, 62, 65, 69] : [58, 62, 65, 69], big ? 2.5 : 1.8, 1.3); run(k, 'bell', big ? [82, 81, 77, 74, 86] : [82, 77, 86], T + .06, .13, .8); },
  leaf(k, T, big) { run(k, 'harp', [55, 60, 64, 67], .02, T / 4, 1); k.choir(T, [48, 55, 64], big ? 2.2 : 1.6, 1); run(k, 'harp', [48, 60, 67], T, .02, 1); k.flute(T + .04, 76, .2); k.flute(T + .2, 79, .2); k.flute(T + .36, 84, big ? 1 : .6); },
};

// ---------- เสียงของแต่ละท่า: เวลาตรงกับภาพใน ult.js (e.n = จำนวนครั้งที่ตี)
const HIT = {
  slash(k, e, T, big) { for (let i = 0; i < (big ? 5 : 3); i++) k.swish(.38 + i * .08, .8, 5600 - i * 500); k.steel(T - .04, 1, 1700); k.boom(T, .8); k.fire(T, .7, .8); },
  wave(k, e, T, big) { k.splash(.12, .9, 1); if (big) k.splash(.42, .9, .8); k.clip(T + .03, 'splash3', .7); k.boom(T, .65); for (let i = 0; i < 6; i++) k.tone(T + .1 + i * .07, 500 + Math.random() * 700, .07, .05, { to: 1500 }); },
  meteor(k, e) { k.clip(.3, 'cast', .4); for (let i = 0; i < e.n; i++) { const d = .1 + i * .22; k.tone(d, 1500, .36 / k.rate, .07, { to: 260, type: 'triangle', a: .1 }); k.boom(d + .36, i === e.n - 1 ? .85 : .5); } },
  inferno(k, e, T) { k.clip(T - .2, 'cast', .35, .84); k.clip(T, 'zap', .28, .8); k.fire(.12, .4, .7); k.boom(T, .85); k.fire(T, 1.1, 1.2); k.tone(T, 70, .9, .12, { to: 40, type: 'sawtooth', lp: 500 }); },
  rain(k, e, T) { for (let i = 0; i < 3; i++) k.swish(i * .03, .6, 6500); const n = Math.min(12, e.n), g = (T - .4) / n; for (let i = 0; i < n; i++) { k.swish(.36 + i * g, .4, 6200); k.thud(.44 + i * g, .35); } k.boom(T, .5); },
  starbow(k, e, T, big) { k.tone(.05, 180, .32 / k.rate, .06, { to: 420, type: 'sawtooth', a: .2, lp: 900 }); for (let i = 0; i < e.n; i++) { k.tone(.36 + i * .1, 2400, .28, .09, { to: 320, type: 'triangle' }); k.swish(.34 + i * .1, .8, 7000); k.thud(.4 + i * .1, .8); } k.clip(T, 'zap', .35, 1.2); k.boom(T, .8); for (let i = 0; i < (big ? 6 : 4); i++) k.bell(T + .15 + i * .08, [84, 88, 91, 96, 91, 100][i], .3, .5); },
  dance(k, e, T) { for (let i = 0; i < e.n; i++) { k.swish(.42 + i * .12, .8, i % 2 ? 6400 : 4800); k.steel(.45 + i * .12, .6, i % 2 ? 2300 : 1900); } k.boom(T, .7); },
  // ดาบโคจร (ชิ้งสั้นๆ ตามรอบ) กวางควบ (เสียงกีบถี่ขึ้น) แล้วดาบไขว้
  crescent(k, e, T, big) { for (let i = 0; i < e.n; i++) { const d = .5 + i * .25; k.swish(d - .18, .8, 5200 + i * 500); k.swish(d - .07, .7, 6400); k.steel(d, .75, i % 2 ? 2100 : 1800); k.thud(d, .5); } if (big) { for (let i = 0; i < 7; i++) k.thud(.24 + i * .075, .35 + i * .06); k.boom(T - .25, .7); k.steel(T, 1, 1500); } k.boom(T, big ? .95 : .7); for (let i = 0; i < 4; i++) k.bell(T + .12 + i * .08, [79, 84, 88, 91][i], .3, .4); },
  // ยกท้องฟ้า: เสียงครางต่ำไต่ขึ้น ระฆังดวงดาว แล้วโดมปิดดังทุ้ม (ร่างอเวคมีโซ่ขาดและแผ่นดินสั่น)
  firmament(k, e, T, big) { k.tone(.05, 70, T + .1, .16, { to: 150 }); k.hiss(.08, T, .06, 500, 2400, { q: 1 }); [60, 67, 72, 76, 79, 84].forEach((m, i) => k.bell(.1 + i * T / 7, m, .5, .9)); k.boom(T, big ? .7 : .45); k.clip(T + .05, 'cure3', .32); k.tone(T, 98, .7, .16, { to: 60 }); if (big) { for (let i = 0; i < 4; i++) k.steel(.1 + i * .04, .4, 1400 + i * 260); for (let i = 0; i < 5; i++) k.thud(.08 + i * T / 6, .4); } },
  // รินน้ำองุ่น พิณรื่นเริง แล้วละอองรักษา (ร่างอเวคมีเสือดาวคำรามและฝีเท้า)
  revel(k, e, T, big) { k.clip(.05, 'splash2', .2); for (let i = 0; i < 6; i++) k.hiss(.06 + i * .06, .12, .07, 900 + i * 150, 1600, { q: 3 }); [67, 71, 74, 79, 78, 74, 79, 83].forEach((m, i) => k.harp(.08 + i * T / 9, m, .9)); k.clip(T, 'cure3', .4); k.tone(T, 130, .5, .14, { to: 65 }); if (big) { for (let i = 0; i < 6; i++) k.thud(.06 + i * T * .11, .28); k.tone(T - .28, 120, .35, .12, { to: 70, type: 'sawtooth', lp: 500 }); k.swish(T - .2, .6, 1500); } },
  // หน้าคัมภีร์ปลิวเป็นสายแล้วลุกไหม้ (ร่างอเวคมีมังกรคำรามเลื้อยรัด)
  grimoire(k, e, T, big) { for (let i = 0; i < 9; i++) k.hiss(.04 + i * .035, .07, .12, 2600 + i * 160, 1500, { q: 1.2 }); k.clip(.05, 'cast', .35); k.fire(.15, T, .5); if (big) { k.tone(.15, 90, T, .1, { to: 190, type: 'sawtooth', lp: 700 }); k.swish(T - .3, .7, 1800); } k.boom(T, big ? .95 : .7); k.fire(T, 1, 1.1); },
  // โซ่พุ่งขึ้นจากพื้นทีละเส้น รัดตึง แล้วขาดพร้อมไฟระเบิด (ร่างอเวคมีอินทรีพุ่งขึ้น)
  shackle(k, e, T, big) { for (let i = 0; i < 4; i++) { k.steel(.06 + i * .05, .35, 1500 + i * 220); k.thud(.06 + i * .05, .35); } k.hiss(.1, T - .05, .1, 900, 2600, { q: 2 }); k.steel(T, 1, 880); k.boom(T, big ? .95 : .75); k.fire(T, .9, 1); if (big) { k.swish(T - .06, .9, 2400); k.tone(T, 620, .5, .07, { to: 1500, type: 'sawtooth', lp: 2600 }); } },
  // ประตูหินครืดขึ้นจากพื้น เสียงโหยของวิญญาณ แล้วมือฉุด (ร่างอเวคมีเซอร์เบอรัสคำรามและงับทุกจังหวะ)
  underworld(k, e, T, big) { k.hiss(.03, .4, .22, 160, 90, { type: 'lowpass' }); for (let i = 0; i < 4; i++) k.thud(.04 + i * .07, .4); k.tone(.1, 330, T, .05, { to: 196, type: 'triangle', a: .3 }); k.tone(.16, 392, T, .04, { to: 220, type: 'triangle', a: .3 }); if (big) { k.clip(.2, 'growl', .75, .7); k.tone(.15, 70, .5, .14, { to: 130, type: 'sawtooth', a: .15, lp: 500 }); } for (let i = 0; i < e.n; i++) { const d = .5 + i * .3; k.boom(d, big ? .75 : .55); k.hiss(d, .16, .25, big ? 3200 : 1400, 500, { q: 2 }); if (big) k.steel(d, .35, 1100 - i * 90); } k.tone(T, 90, .8, .2, { to: 38 }); },
  // โล่พุ่งชน (โลหะทุ้ม + คลื่นซัด) ม้าน้ำควบออกจากโล่ แล้วหอกแทงทะลุ
  aegis(k, e, T, big) { k.splash(.12, .6, .8); k.swish(.36, .9, 3000); k.steel(.5, 1, 760); k.boom(.5, .75); k.splash(.5, .7, .9); if (big) for (let i = 0; i < 6; i++) k.thud(.2 + i * .06, .35 + i * .06); k.swish(T - .1, .9, 6200); k.steel(T, .9, 2000); k.boom(T, big ? .95 : .7); k.clip(T + .03, 'splash3', big ? .7 : .45); },
  claw(k, e, T) { k.clip(.2, 'growl', .55, .85); k.tone(.08, 95, .4 / k.rate, .13, { to: 180, type: 'sawtooth', a: .15, lp: 700 }); for (let i = 0; i < e.n; i++) for (let j = 0; j < 2; j++) k.hiss(.44 + i * .12 + j * .02, .12, .3, 3400, 900, { q: 2.2 }); k.boom(T, .8); },
  firework(k, e, T, big) { for (let i = 0; i < (big ? 7 : 5); i++) { const d = .5 + i * .07; k.tone(d - .28, 700, .26 / k.rate, .04, { to: 1900 + i * 120, a: .05 }); k.thud(d, .9); for (let j = 0; j < 4; j++) k.hiss(d + .08 + Math.random() * .4, .025, .14, 5000 + Math.random() * 3000); } k.boom(T, .7); },
  eclipse(k, e, T) { k.clip(T - .15, 'cast', .4, .75); k.tone(.05, 300, .42 / k.rate, .12, { to: 45, type: 'triangle', a: .2 }); k.swish(.4, 1.2, 4200); k.steel(.47, .8, 1300); k.steel(.54, .7, 1500); k.boom(T, .95); },
  quake(k, e, T, big) { k.steel(T - .1, 1.2, 620); k.boom(T, 1); for (let i = 0; i < (big ? 10 : 7); i++) k.thud(T + .06 + i * .045, .4); k.hiss(T, 1.2, .35, 220, 70, { type: 'lowpass' }); k.fire(T, .8, .8); },
  vines(k, e, T) { k.clip(T, 'cure3', .4); for (let i = 0; i < 7; i++) k.hiss(.1 + i * .06, .14, .13, 700 + i * 90, 1700, { q: 3 }); k.thud(T, .6); k.hiss(T, .9, .07, 4200, 2600, { q: .7, a: .2 }); },
  bloom(k, e, T) { k.hiss(.2, 1, .06, 5200, 3000, { q: .7, a: .3 }); if (!k.clip(T, 'cure1', .5)) [72, 76, 79, 84, 88].forEach((m, i) => k.bell(.25 + i * .07, m, .5, .9)); k.tone(T, 130, .5, .16, { to: 65 }); },
  // แสงสะท้อนทีละจุด แล้วระฆังไล่ขึ้น
  lion(k, e, T, big) { k.tone(T - .12, 190, .55, .3, { to: 82, type: 'sawtooth' }); k.hiss(T - .1, .7, .4, 700, 180, { type: 'lowpass' }); k.boom(T, big ? 1 : .8); if (big) for (let i = 0; i < 6; i++) k.thud(T + .05 + i * .05, .4); },
  prism(k, e, T) { for (let i = 0; i < 6; i++) k.tone(.08 + i * T / 7, 900 + i * 160, .08, .06); [76, 79, 83, 88].forEach((m, i) => k.bell(T + i * .07, m, .5, 1)); k.tone(T, 147, .5, .14, { to: 73 }); },
  dawn(k, e, T) { k.hiss(.15, 1.1, .06, 1200, 4800, { q: .7, a: .5 }); if (!k.clip(T, 'cure1', .5)) [74, 77, 81, 86].forEach((m, i) => k.bell(.25 + i * .08, m, .5, 1)); k.tone(T, 147, .6, .16, { to: 73 }); },
  serpent(k, e, T, big) { k.clip(.24, 'growl', .4, .65); k.splash(.1, .8, .9); k.clip(T + .03, 'splash3', .7); k.boom(T, .8); for (let i = 0; i < (big ? 6 : 4); i++) k.thud(T + .06 + i * .05, .4); },
  axes(k, e, T) { for (let i = 0; i < e.n; i++) { const d = .45 + i * .14; k.swish(d - .16, .8, 4200); k.swish(d - .04, .7, 5600); k.steel(d, .7, i % 2 ? 1700 : 1450); k.thud(d, .5); } k.boom(T, .75); },
  anchor(k, e, T, big) { k.tone(.1, 520, .36 / k.rate, .07, { to: 120, type: 'triangle', a: .1 }); for (let i = 0; i < 5; i++) k.steel(.12 + i * .06, .22, 900 + i % 2 * 260); k.steel(T, 1.1, 520); k.boom(T, .95); k.splash(T - .02, .9, 1); k.clip(T + .05, 'splash3', .7); for (let i = 0; i < (big ? 7 : 5); i++) k.thud(T + .06 + i * .05, .4); },
  starfall(k, e, T, big) { const n = big ? 11 : 7; for (let i = 0; i < n; i++) { const d = T + i * .05; k.tone(d - .3, 2100 - i % 3 * 240, .28 / k.rate, .04, { to: 700, type: 'triangle', a: .08 }); k.bell(d, [89, 86, 82, 94, 77, 91, 84][i % 7], .4, .6); k.thud(d, .3); } k.boom(T, .7); },
  song(k, e, T) { k.clip(T, 'splash2', .16); [65, 69, 72, 77, 76, 72, 77, 81].forEach((m, i) => k.harp(.1 + i * .1, m, 1)); k.tone(T, 130, .5, .16, { to: 65 }); },
  moonbeam(k, e, T) { k.hiss(.15, 1.1, .05, 7000, 4000, { q: .8, a: .4 }); if (!k.clip(T + .35, 'cure2', .5)) [89, 86, 82, 77].forEach((m, i) => k.bell(.2 + i * .09, m, .45, 1.1)); k.tone(T, 117, .6, .16, { to: 58 }); },
};
// เสริมตอนอเวค: กลองรัวก่อนกระแทก เบสดิ่งลึก แล้วแรงสะท้อน (ท่าช่วยทีมได้แค่คอรัสกับประกาย)
const awake = (k, T, care) => {
  if (care) { k.choir(T, [65, 72, 77], 1.8, 1); [89, 93, 96, 101].forEach((m, i) => k.bell(T + .1 + i * .1, m, .3, .8)); return; }
  for (let i = 0, t = .04; t < T - .1; i++, t += .07) k.tone(t, 98, .12, .1 + .25 * t / T, { to: 70 });
  k.clip(T + .3, 'glow', .3); k.tone(T, 82, 1.5, .55, { to: 27 }); k.boom(T + .14, .45); k.hiss(T, 1.6, .12, 5000, 1200, { q: .4 });
};

// ---------- โจมตีปกติโดนศัตรู (hit_sfx.js ผู้ใช้เลือก 2026-12-30): รอยอาวุธใน hit.js > กลุ่มเสียง
const TAP = { slash: 'blade', reap: 'blade', cross: 'blade', chop: 'blade', claw: 'blade', smash: 'heavy', bash: 'heavy', pierce: 'pierce', fork: 'pierce', arrow: 'pierce', magic: 'magic', light: 'magic', petal: 'magic', blast: 'magic', sound: 'magic', splash: 'magic' };
const HITVOL = .6, HITGAP = .13, AGAIN = [1.12, .75, .09], hitBuf = {}; // ดังเทียบกับเสียงปุ่ม (vol ใน admin/sounds.js), วินาทีที่กลุ่มเดียวกันต้องห่างกัน, ตีซ้ำ [สูงขึ้น, เบาลง, ห่างจากครั้งแรกอย่างน้อยกี่วินาที] (ผู้ใช้เลือกแบบ 1)

// ---------- อัลติ: LEAD = วินาทีที่ระเบิดเริ่มในไฟล์ (prep_ult.py), ULTGAP = ท่าที่กระแทกหลายครั้ง ห่างกันกี่วินาที (ตรงกับ hitAt ใน awake.js)
const LEAD = .6, ULTGAP = { meteor: .22, rain: .09, aegis: .3, crescent: .25, claw: .12, underworld: .3, dance: .12, axes: .14 }, ultBuf = {};

// ---------- เสียงพูดตอนใช้อัลติ (voice_sfx.js ผู้ใช้เลือก 2027-01-02) คีย์ = id ฮีโร่ ร่างอเวคต่อท้าย _awake  VOICEVOL = ดังเทียบกับเสียงอัลติ ต้องตรงกับ vol ใน admin/sounds.js
const VOICEVOL = 1.6, voiceBuf = {}; let voices = [];

// เสียงอัลติแบบสร้างด้วยโค้ด (HIT MUSIC ข้างบน) เกมไม่เล่นแล้ว เหลือไว้จนทำเสียงใหม่ครบทุกฮีโร่
// วางเสียงทั้งชุดลงใน context (ทดสอบใช้กับ OfflineAudioContext ได้) music = false เมื่ออัลติออกซ้อนกัน
function score(c, e, kind, T, opt = {}) {
  const k = new Kit(c, opt), big = !!e.awake, care = CARE.includes(e.look), q = Object.assign({}, e, { n: e.n || 1 }), up = Math.min(T, .5);
  k.rise(T - up, T - .03, care ? .35 : 1); (HIT[e.look] || HIT.slash)(k, q, T, big); if (big) awake(k, T, care);
  if (opt.music !== false) (MUSIC[kind] || MUSIC.fire)(k, T, big, care);
  return k;
}

const UIVOL = 1 / 1.7, UIRANK = { tap: 1, open: 2, level: 3, win: 4, fail: 4, reward: 5 }, UISAME = { level: 'reward' }, UIGAP = { level: .3 }, uiBuf = {}, uiAt = {}; let pend = '', uiLive = [];
const uiCut = t => { for (const [s, g] of uiLive) try { const n = ac.currentTime; g.gain.setValueAtTime(UIVOL, n); g.gain.linearRampToValueAtTime(0, n + t); s.stop(n + t + .01); } catch (e) { /* จบไปแล้ว */ } uiLive = []; };
function uiPlay(name) { // UISAME = ใช้ไฟล์เดียวกับเสียงอื่น (อัปเลเวล = รับรางวัล ผู้ใช้กำหนด 2026-12-30) UIGAP = กดค้างอัปรัวต้องห่างพอให้ได้ยินตัวโน้ต
  const c = ctx(), S = typeof UISFX === 'undefined' ? null : UISFX, file = UISAME[name] || name; if (!c || !S || !S[file]) return; const t = Date.now();
  const go = () => {
    if (c.state !== 'running' || Date.now() - t > 400) return; const n = c.currentTime; if (n - (uiAt[name] ?? -9) < (UIGAP[name] || .05)) return; uiAt[name] = n; // ช้าเกินไปแล้วไม่ต้องดัง
    try { const b = uiBuf[file] ||= pcm(c, S[file]), s = c.createBufferSource(), g = c.createGain(); uiCut(.08); s.buffer = b; g.gain.value = UIVOL; s.connect(g).connect(outOf(c)); s.start(n); uiLive.push([s, g]); } catch (e) { /* เสียงพลาดต้องไม่ทำให้เกมหยุด */ }
  };
  if (c.state === 'running') go(); else Promise.resolve(c.resume()).then(go, () => {}); // แตะครั้งแรก: รอเบราว์เซอร์ปลดล็อกเสียง
}
// เสียงอัญเชิญ (gacha_sfx.js) และผลการต่อสู้ (battle_sfx.js ชื่อห้ามซ้ำกัน): รวมแสงดังซ้อนกันได้ทุกครั้งที่คริสตัลเปลี่ยนสี แล้วจางออกเมื่อคริสตัลแตก  เสียงอื่นตัดเฉพาะเสียงเดียวกันที่ยังค้าง หางเสียงจึงไม่ขาด
const gaBuf = {}; let gaLive = [], own = false;
const gaCut = (f, t) => { gaLive = gaLive.filter(([k, s, g]) => { if (!f(k)) return true; try { const n = ac.currentTime; g.gain.setValueAtTime(1, n); g.gain.linearRampToValueAtTime(0, n + t); s.stop(n + t + .01); } catch (e) { /* จบไปแล้ว */ } return false; }); };
function gaPlay(name, rate) {
  const c = ctx(), S = Object.assign({}, typeof GACHASFX === 'undefined' ? null : GACHASFX, typeof BATTLESFX === 'undefined' ? null : BATTLESFX); if (!c || !S[name]) return; const t = Date.now();
  const go = () => {
    if (c.state !== 'running' || Date.now() - t > 400) return; gaCut(k => name === 'charge' ? k !== 'charge' : k === 'charge' || k === name, .12);
    try { const s = c.createBufferSource(), g = c.createGain(), v = [name, s, g]; s.buffer = gaBuf[name] ||= pcm(c, S[name]); s.playbackRate.value = rate; g.gain.value = 1; s.connect(g).connect(outOf(c)); s.onended = () => { gaLive = gaLive.filter(x => x !== v); }; s.start(c.currentTime); gaLive.push(v); } catch (e) { /* เสียงพลาดต้องไม่ทำให้เกมหยุด */ }
  };
  if (c.state === 'running') go(); else Promise.resolve(c.resume()).then(go, () => {});
}
const pcm = (c, [rate, b64]) => { const s = atob(b64), n = s.length >> 1, b = c.createBuffer(1, n, rate), d = b.getChannelData(0); for (let i = 0; i < n; i++) { const v = s.charCodeAt(i * 2) | s.charCodeAt(i * 2 + 1) << 8; d[i] = (v > 32767 ? v - 65536 : v) / 32768; } return b; };

// ---------- เพลงพื้นหลัง (bgm_<ชื่อ>.js จาก make_bgm.py) ไฟล์ใหญ่ จึงโหลดเมื่อถึงฉากที่ใช้เท่านั้น เล่นทีละเพลง สลับแล้วจางเข้าออก
// [เริ่มวน, ยาว] เล่นท่อนเปิดก่อนแล้ววนเฉพาะช่วงนั้น  กลับมาเพลงเดิมเล่นต่อจากที่ค้างไว้ (songPos)  เก็บเสียงที่ถอดแล้ว 2 เพลงล่าสุด (เพลงบทกับเพลงบอสสลับกันบ่อย) ไม่กินแรมมือถือ
let songLv = .7, song = '', songNow = null, songTry = 0, songBuf = []; const songPos = {}, songLoad = {};
const songLen = k => { const [a, L] = root.BGM?.[k]?.[0] || [0, 75]; return a + L; };
const songAt = () => songNow ? songNow.from + Math.max(0, ac.currentTime - songNow.t) : 0; // เล่นไปแล้วกี่วินาทีนับจากต้นเพลง ไม่ตัดรอบ
const songFile = k => root.BGM?.[k] ? Promise.resolve() : songLoad[k] ||= new Promise((ok, no) => { // เลขเวอร์ชันเดียวกับ sound.js จะได้ไม่ค้างเพลงเก่า
  const s = document.createElement('script'), v = document.querySelector('script[src^="sound.js"]')?.getAttribute('src').split('?')[1]; s.src = `bgm_${k}.js` + (v ? '?' + v : ''); s.onload = ok; s.onerror = () => { s.remove(); setTimeout(() => { delete songLoad[k]; if (song === k) song = ''; }, 3e4); no(new Error(k)); }; document.head.append(s);
});
const songCut = t => { if (!songNow) return; const { k, s, g } = songNow, n = ac.currentTime, [a, L] = root.BGM[k][0], at = songAt(); songPos[k] = at < a + L ? at : a + (at - a) % L; songNow = null; try { g.gain.cancelScheduledValues(n); g.gain.setValueAtTime(g.gain.value, n); g.gain.linearRampToValueAtTime(0, n + t); s.stop(n + t + .02); } catch (e) { /* จบไปแล้ว */ } };
async function songPlay(k, fade) {
  const me = ++songTry; songCut(fade); if (!k) return; // songTry = การสั่งครั้งล่าสุด ครั้งเก่าที่โหลดเสร็จทีหลังต้องเลิก ไม่งั้นเพลงเดียวกันดังซ้อนสองชั้น
  try {
    await songFile(k); if (me !== songTry) return; const c = ctx(), [[a, L], b64] = root.BGM[k]; if (!c) return;
    let hit = songBuf.find(x => x[0] === k); if (!hit) { songBuf = songBuf.slice(0, 1); const b = await c.decodeAudioData(Uint8Array.from(atob(b64), x => x.charCodeAt(0)).buffer); if (me !== songTry) return; hit = [k, b]; } songBuf = [hit, ...songBuf.filter(x => x !== hit)].slice(0, 2);
    const s = c.createBufferSource(), g = c.createGain(), n = c.currentTime, from = songPos[k] || 0; s.buffer = hit[1]; s.loop = true; s.loopStart = a; s.loopEnd = a + L;
    g.gain.setValueAtTime(0, n); g.gain.linearRampToValueAtTime(1, n + (from ? fade : .05)); s.connect(g).connect(songOut(c)); s.start(n, from); songNow = { k, s, g, t: n, from };
  } catch (e) { /* โหลดเพลงไม่ได้ก็เล่นต่อแบบเงียบ */ }
}
let songBus = null; const songOut = c => { if (!songBus) { songBus = c.createGain(); songBus.gain.value = loud(songLv); songBus.connect(outOf(c)); } return songBus; };

let ac = null, last = -9, live = [], hits = [], hitAt = {}, hitLast = -9, twiceAt = {}, hitDone = {};
const busy = now => live.some(k => k.end - .5 > now); // อัลติกำลังดัง เสียงตีต้องหลบให้
// ตีรัวหรือโดนหลายตัวพร้อมกันนับเป็นครั้งเดียว ชนิดเดียวกันห่างกันอย่างน้อย gap วินาที และดังพร้อมกันไม่เกิน 4
const room = (now, key, gap) => { hits = hits.filter(k => k.end > now); if (hits.length > 3 || now - (hitAt[key] || -9) < gap) return false; hitAt[key] = now; return true; };
const ctx = () => { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') Promise.resolve(ac.resume()).catch(() => {}); } catch (e) { /* ไม่มีเสียงก็เล่นต่อได้ */ } return ac; };
const Sound = {
  HIT, MUSIC, TAP, AGAIN, ULTGAP, VOICEVOL, score, ctx, out: outOf,
  // ความดังรวม 0-1 มีผลกับเสียงที่กำลังดังอยู่ด้วย  1 = ดังเท่าที่ผู้ใช้ approve ไว้
  volume(v) { level = Math.max(0, Math.min(1, +v || 0)); if (ac) outOf(ac).gain.value = loud(level); return level; },
  // อัลติ (ult_sfx.js แยกรายฮีโร่) e = เหตุการณ์ skill, T = วินาทีที่กระแทกครั้งสุดท้าย, rate = ความเร็วภาพ  ฮีโร่ที่ยังไม่มีไฟล์ = เงียบ
  // ความสูงของเสียงไม่เปลี่ยนตามความเร็ว: ตัดหัวช่วงรวมพลังออกแทน ให้ระเบิดตรงกับดาเมจเสมอ  ครั้งก่อนสุดท้ายดังสั้นและเบาแบบที่ผู้ใช้ฟัง
  ult(e, T, { rate = 1, vol = 1 } = {}) {
    const S = typeof ULTSFX === 'undefined' ? null : ULTSFX; if (!S || !S[e.id]) return; const c = ctx(); if (!c || c.state !== 'running') return; // ยังไม่ปลดล็อกเสียง: ข้ามไป ไม่งั้นค้างไว้แล้วดังพร้อมกันหมด
    const now = c.currentTime; live = live.filter(k => k.end > now); if (live.length > 3) return; const near = now - last < .45; last = now;
    try {
      const b = ultBuf[e.id] ||= pcm(c, S[e.id]), bus = c.createGain(), gap = ULTGAP[e.look] || 0, n = gap ? e.n || 1 : 1, t0 = now + (T - (n - 1) * gap) / rate, cut = Math.max(0, LEAD - (t0 - now)); bus.gain.value = vol * (near ? .5 : 1); bus.connect(outOf(c));
      const play = (t, from, len, v) => { const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; g.gain.setValueAtTime(from && from < LEAD ? 0 : v, t); if (from && from < LEAD) g.gain.linearRampToValueAtTime(v, t + .02); if (len) { g.gain.setValueAtTime(v, t + len - .02); g.gain.linearRampToValueAtTime(0, t + len); } s.connect(g).connect(bus); s.start(t, from); if (len) s.stop(t + len); };
      play(t0 - LEAD + cut, cut, LEAD - cut, 1); for (let i = 0; i < n; i++) play(t0 + i * gap / rate, LEAD, i < n - 1 ? Math.max(.2, gap) / rate : 0, i < n - 1 ? .6 : 1);
      live.push({ bus, end: now + T / rate + b.duration - LEAD });
    } catch (x) { /* เสียงพลาดต้องไม่ทำให้เกมหยุด */ }
  },
  // เสียงพูดตอนใช้อัลติ: พูดทีละคน มีคนพูดอยู่แล้วคนต่อไปไม่พูดทับ  เล่นเร็ว x2 x3 เสียงไม่เร็วตาม และไม่ซ้อนกัน  ฮีโร่ที่ยังไม่มีไฟล์ = เงียบ
  voice(e) {
    const S = typeof VOICESFX === 'undefined' ? null : VOICESFX, k = S && (e.awake && S[e.id + '_awake'] ? e.id + '_awake' : e.id); if (!S || !S[k]) return; const c = ctx(); if (!c || c.state !== 'running') return;
    const now = c.currentTime; voices = voices.filter(v => v.end > now); if (voices.length) return;
    try { const s = c.createBufferSource(), bus = c.createGain(); s.buffer = voiceBuf[k] ||= pcm(c, S[k]); bus.gain.value = VOICEVOL; s.connect(bus).connect(outOf(c)); s.start(now); voices.push({ bus, end: now + s.buffer.duration }); } catch (x) { /* เสียงพลาดต้องไม่ทำให้เกมหยุด */ }
  },
  // ฮีโร่ตีโดน: shape = รอยอาวุธ ('' = ดาเมจอย่างอื่น ไม่มีเสียง)  id = ฮีโร่ มีเสียงของตัวเองใช้เสียงนั้นก่อนเสียงกลุ่ม  again = ครั้งที่สองของตีซ้ำ: เลื่อนให้ห่างจากครั้งแรกพอได้ยินแยกกันทุกความเร็วเกม
  hit(shape, again = false, id = '') {
    const S = typeof HITSFX === 'undefined' ? null : HITSFX, g = S && id && S[id] ? id : TAP[shape]; if (!g || !S || !S[g]) return; const c = ctx(); if (!c || c.state !== 'running') return; const now = c.currentTime;
    if (again) { if (now - (twiceAt[g] || -9) < HITGAP || !room(now, g, -1)) return; twiceAt[g] = now; } else if (!room(now, g, HITGAP)) return;
    const at = again ? Math.max(now, (hitDone[g] || -9) + AGAIN[2]) : now, near = !again && now - hitLast < .08, rate = (.94 + Math.random() * .13) * (again ? AGAIN[0] : 1); hitLast = now; hitDone[g] = at; // สูงต่ำต่างกันเล็กน้อย ตีรัวแล้วไม่ซ้ำเป็นเครื่องจักร
    try { const s = c.createBufferSource(), bus = c.createGain(); s.buffer = hitBuf[g] ||= pcm(c, S[g]); s.playbackRate.value = rate; bus.gain.value = HITVOL * (busy(now) ? .5 : 1) * (near ? .7 : 1) * (again ? AGAIN[1] : 1); s.connect(bus).connect(outOf(c)); s.start(at); hits.push({ bus, end: at + S[g][1].length * 3 / 8 / S[g][0] / rate }); } catch (x) { /* เสียงพลาดต้องไม่ทำให้เกมหยุด */ }
  },
  // เพลงพื้นหลัง: เรียกซ้ำด้วยชื่อเดิมได้ตลอด ไม่เริ่มใหม่  '' = หยุด  songVol = ความดังเพลงแยกจากเอฟเฟกต์ 0-1  songAt = [ชื่อ, เล่นไปกี่วินาที, หนึ่งรอบยาวเท่าไร]
  song(k, fade = .8) { if (k === song) return; song = k; songPlay(k, fade); },
  songVol(v) { songLv = Math.max(0, Math.min(1, +v || 0)); if (songBus) songBus.gain.value = loud(songLv); return songLv; },
  songAt: () => [songNow ? songNow.k : '', songAt(), songLen(songNow ? songNow.k : song)],
  // เสียงปุ่มและเมนู (ui_sfx.js): การกดครั้งเดียวอาจเรียกหลายเสียง เล่นเฉพาะเสียงที่สำคัญสุด  กดรัวแล้วเสียงเดิมจางออกก่อน ไม่ซ้อนกัน
  ui(name) { if (!UIRANK[name] || own && UIRANK[name] < 3) return; if (!pend) setTimeout(() => { const k = pend; pend = ''; if (k) uiPlay(k); }, 0); if (!pend || UIRANK[name] > UIRANK[pend]) pend = name; },
  // เสียงอัญเชิญ charge card sr ssr และผลการต่อสู้ boss win lose  การกดที่มีเสียงนี้แล้วไม่ดังเสียงแตะปุ่มหรือเปิดหน้าต่างซ้ำ
  clip(name, rate = 1) { own = true; setTimeout(() => { own = false; }, 0); if (UIRANK[pend] < 3) pend = ''; gaPlay(name, rate); },
  hush() { gaCut(k => k === 'charge', .12); }, // ข้ามฉากกลางคัน
  stop() { uiCut(0); gaCut(() => true, 0); if (ac) for (const k of live.concat(hits, voices)) { k.bus.gain.cancelScheduledValues(0); k.bus.gain.value = 0; } live = []; hits = []; voices = []; last = -9; },
};
if (typeof window !== 'undefined') window.Sound = Sound;
if (typeof module !== 'undefined') module.exports = Sound;
})();
