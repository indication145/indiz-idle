// ระบบสู้ของอารีน่า: ฮีโร่ 4 คน กับฮีโร่ 4 คน ไม่ยุ่งกับหน้าจอ ใช้สกิล รูน ดาว และโบนัสทีมชุดเดียวกับ core.js
// แต่ละฝั่งคือ Side (ต่อจาก Game) ที่คิดว่าตัวเองอยู่ซ้ายหันขวาเสมอ อีกฝั่งมองเห็นผ่าน mirror ที่กลับด้านแกน x (480 - x)
// ผลขึ้นกับทีมและ seed เท่านั้น (เดินเวลาทีละ STEP) เซิร์ฟเวอร์จึงคิดผลด้วยไฟล์นี้ (supabase/functions/arena/) แล้วให้เกมเล่นภาพตาม
(function (root) {
'use strict';
const Core = typeof module !== 'undefined' && module.exports ? require('./core.js') : root.Core, { DATA, Game } = Core, A = DATA.arena, W = 480, STEP = 1 / 30;
const has = (o, k) => typeof k === 'string' && Object.hasOwn(o, k);
const seeded = seed => { let x = (Math.abs(Math.floor(seed)) % 2147483646) + 1; for (let i = 0; i < 5; i++) x = x * 16807 % 2147483647; return () => (x = x * 16807 % 2147483647) / 2147483647; };

// ข้อมูลทีมที่ใช้สู้: { name, icon, pts, team, heroes: { id: { star } }, runes: [รูนที่ทีมใส่] }
const snapOf = (s, team) => ({ name: s.name, icon: s.icon, pts: s.arena.pts, team: team.slice(), heroes: Object.fromEntries(team.map(id => [id, { star: s.heroes[id].star }])), runes: s.runes.list.filter(r => team.includes(r.by)).map(r => Object.assign({}, r)) });
// รูนย่อจาก indiz.arena_thin (supabase/arena.sql) > รูนปกติ  รูนเต็มผ่านไปเฉยๆ
const thick = (l, team) => (Array.isArray(l) ? l : []).map((q, i) => { if (!Array.isArray(q)) return q; const [who, at, set, star, lv, g, sub, x] = q, f = Array.isArray(sub) ? sub : [];
  return { id: i + 1, set, c: DATA.runes.slots[at], star, lv, g, by: team[who], at, sub: [0, 3, 6].filter(k => k < f.length).map(k => f.slice(k, k + 3)), x }; });
// ข้อมูลจากคนอื่นต้องผ่านที่นี่ก่อนเสมอ คืน null ถ้าไม่มีทีมที่ใช้ได้
function cleanSnap(o) {
  o = o && typeof o === 'object' ? o : {}; const team = [...new Set((Array.isArray(o.team) ? o.team : []).filter(k => has(DATA.heroes, k)))].slice(0, DATA.slots.length), hs = o.heroes && typeof o.heroes === 'object' ? o.heroes : {};
  if (!team.length) return null;
  const s = Core.cleanSave({ v: 1, best: 1, name: o.name, icon: o.icon, heroes: Object.fromEntries(team.map(id => [id, { lv: 1, star: (hs[id] || {}).star, dup: 0 }])), runes: { list: thick(o.runes, Array.isArray(o.team) ? o.team : []) }, arena: { pts: o.pts } });
  return s && Object.assign(snapOf(s, team), typeof o.id === 'string' ? { id: o.id } : {}, o.bot ? { bot: true } : {});
}

class Side extends Game {
  constructor(snap, rnd, arena) {
    super({ v: 1, guide: 0, best: 1, stage: 1, name: snap.name, auto: true, heroes: Object.fromEntries(snap.team.map(id => [id, { lv: 1, star: snap.heroes[id].star, dup: 0 }])), team: snap.team, teams: [snap.team, [], []], teamNo: 0, runes: { list: snap.runes, next: 1e9, stone: 0, keys: 0, keyT: 0, floor: {} } }, rnd);
    this.arena = arena; this.snap = snap; this.phase = 'run'; this.ev = []; this.mons = [];
  }
  stat(id, team) { const o = super.stat(id, team), k = (A.tune[id] || [1, 1])[+this.awake(id)] / this.redMul(id); o.atk *= k; o.hp *= A.hp * k; return o; }
  meet(foe) { this.foe = foe; this.mons = foe.units.map(mirror); }
  begin() { this.phase = 'fight'; for (const u of this.up()) { const v = this.sk(u.id, 'passive').waveShield; if (v) { this.passive(u); this.up().forEach(w => this.shield(w, v, 1e9, u.id)); } } }
  // เป้าหมาย: คนที่ยั่วยุ ไม่งั้นคนแรกตามลำดับทีมที่ยังไม่ล้ม
  nearest() { const l = this.alive(); return l.find(m => m.u.tauntT > 0) || l[0] || null; }
  inReach(u, front, dt) {
    const d = DATA.heroes[u.id]; if (!d.melee) return super.inReach(u, front, dt);
    if (front.x - u.x > d.reach + 2) return this.moveTo(u, front.x - d.reach, dt); // เดินเข้าหาอย่างเดียว ไม่ถอยหนีกันไปมา
    u.t += dt; u.moving = u.back = false; return true;
  }
  // อัลติออกทีละคนทั้งสนาม เว้นกัน A.ultGap วินาที ไม่งั้นเอฟเฟกต์ 8 คนทับกันจนมองไม่เห็น
  cast(id) { const g = this.arena; if (g.t < g.ultAt || !super.cast(id)) return false; g.ultAt = g.t + A.ultGap; return true; }
  strike(id, m, dmg, o = {}) { this.by = this.units.find(u => u.id === id); const r = super.strike(id, m, dmg, o); this.by = null; return r; }
  land(u, m, a) { this.basic = true; super.land(u, m, a); this.basic = false; }
  splash(...a) { this.basic = false; super.splash(...a); }
  // ตีฮีโร่อีกฝั่ง: รวมสิ่งที่ลดดาเมจของฝั่งรับเหมือนตอนมอนสเตอร์ตีใน core.js
  hit(m, dmg, o = {}) {
    if (!m || m.hp <= 0) return; const u = m.u, by = this.by, F = this.foe, basic = this.basic, r = F.runeStat(u.id), ps = F.sk(u.id, 'passive');
    if (m.vulnT > 0) dmg *= 1 + m.vuln; if (by && by.weakT > 0) dmg *= 1 - by.weak; if (o.crit) dmg *= o.critMul || 2;
    dmg *= (.92 + this.rnd() * .16) * this.arena.rage() * F.guard() * (1 - F.bondSum().guard) / (1 + r.def) * (1 - r.tough) * (ps.lowAt && u.hp / u.max < ps.lowAt ? 1 - ps.lowGuard : 1);
    if (o.by) this.meterAdd(o.by, 'out', dmg); F.meterAdd(u.id, 'in', dmg); // สถิติบนจอ (meterSum) ไม่มีผลกับการสู้
    const block = Math.min(u.shield || 0, dmg); if (block) { u.shield -= block; F.meterAdd(u.id, 'block', block); } u.hp -= dmg - block; u.hurt = .16;
    if (block >= dmg) F.emit('block', { x: u.x, y: u.y, v: block }); else this.emit('dmg', { x: m.x, y: m.y, v: dmg - block, crit: !!o.crit, boss: true, man: true, kind: o.kind, adv: o.adv || 0, by: o.mark ? o.by : '', again: !!(o.mark && this.again) });
    if (u.hp <= 0) F.riseUp(u);
    if (u.hp <= 0) { Object.assign(u, { hp: 0, dead: true, act: null, moving: false }); F.emit('down', { x: u.x, y: u.y, id: u.id }); return; }
    // สวนกลับเฉพาะตอนโดนโจมตีปกติ และการสวนกลับไม่ทำให้สวนกันไปมา
    if (!basic || !by) return; const back = F.mons.find(q => q.u === by);
    if (r.counter && this.rnd() < r.counter) { F.emit('proc', { x: u.x, y: u.y, text: 'สวนกลับ!' }); F.strike(u.id, back, F.stat(u.id).atk, { kind: 'tap' }); }
    if (ps.counter && this.rnd() < ps.counter) { F.passive(u); F.strike(u.id, back, F.atk(u) * ps.counterMul, { kind: DATA.heroes[u.id].kind }); }
  }
  step(dt) {
    this.time += dt; this.tickFx(dt); for (const j of this.jobs) j.t -= dt;
    const due = this.jobs.filter(j => j.t <= 0); this.jobs = this.jobs.filter(j => j.t > 0); due.forEach(j => j.fn());
    const front = this.phase === 'fight' && this.nearest();
    for (const u of this.units) { u.hurt = Math.max(0, u.hurt - dt); if (u.dead) continue; if (front) this.unitAct(u, front, dt); else { this.moveTo(u, this.phase === 'run' ? this.spot(u.id).x : u.x, dt, this.phase === 'run'); if (u.x === this.spot(u.id).x) u.moving = false; } }
    for (const p of this.shots) { p.t += dt; if (p.t >= p.dur && !p.done) { p.done = true; this.landShot(p); } } this.shots = this.shots.filter(p => !p.done);
  }
  hpPart() { return this.units.reduce((a, u) => a + u.hp, 0) / this.units.reduce((a, u) => a + u.max, 0); }
}
// ฮีโร่อีกฝั่งในสายตาของเรา: x กลับด้าน ค่าอื่นอ่านเขียนที่ตัวจริง
function mirror(u) {
  const m = { u, id: u.id, el: DATA.heroes[u.id].kind, get x() { return W - u.x; } };
  for (const k of ['y', 'hp', 'max', 'vuln', 'weak', 'vulnT', 'weakT', 'stunT', 'stunCd', 'cd']) Object.defineProperty(m, k, { get: () => u[k], set: v => { u[k] = v; } });
  return m;
}

class Arena {
  constructor(me, foe, seed) {
    const rnd = seeded(seed); this.time = 0; this.t = 0; this.result = ''; this.acc = 0; this.ultAt = 0;
    this.me = new Side(me, rnd, this); this.foe = new Side(foe, rnd, this); this.me.meet(this.foe); this.foe.meet(this.me);
  }
  rage() { return 1 + Math.max(0, this.t - A.rage) * A.rageUp; } // t = เวลาตั้งแต่เริ่มปะทะ
  step() {
    if (this.result) return; this.time += STEP; if (this.time >= 1.4) { if (!this.t) { this.me.begin(); this.foe.begin(); } this.t += STEP; this.me.meter.t = this.foe.meter.t = this.t; }
    const l = Math.round(this.time / STEP) % 2 ? [this.me, this.foe] : [this.foe, this.me]; for (const s of l) s.step(STEP); // สลับกันได้ลงมือก่อน
    const a = this.me.up().length, b = this.foe.up().length;
    if (!b || !a || this.t >= A.limit) { this.result = a && !b ? 'win' : 'lose'; for (const s of l) { s.phase = 'end'; s.jobs = []; s.shots = []; } }
  }
  tick(dt) { this.acc += dt; while (this.acc >= STEP) { this.acc -= STEP; this.step(); } }
  run() { while (!this.result) { this.step(); this.me.ev.length = this.foe.ev.length = 0; } return this.result === 'win'; }
}

// คู่ซ้อมเติมให้ครบเมื่อผู้เล่นจริงไม่พอ: ดาวกับรูนเพิ่มตามคะแนน ชุดเดิมทุกครั้งที่ seed เท่าเดิม
const NAMES = ['อคิลลีส', 'อาเรียดเน', 'แพนโดรา', 'เธซีอุส', 'เพอร์ซิอุส', 'อตาลันตา', 'ออร์ฟิอุส', 'คัสซานดรา', 'เฮกเตอร์', 'เพเนโลพี', 'เจสัน', 'ไซคี', 'อีคารัส', 'ดาฟเน', 'เมเดีย', 'อาแจ็กซ์'];
function bot(pts, seed) {
  const rnd = seeded(seed), any = l => l[Math.floor(rnd() * l.length)], ids = Object.keys(DATA.heroes), by = c => ids.filter(id => DATA.heroes[id].cls === c), d = Math.max(0, pts - A.floor), lv = d / 50, base = 1 + d / 200 + (d / 300) ** 2;
  const team = []; for (const c of ['defense', 'support', 'attack', 'hybrid']) team.push(any(by(c)));
  if (rnd() < .4) team[3] = any(by('attack').filter(id => !team.includes(id))); if (pts < 950) team.splice(1, 1); // ช่วงต้นคู่ซ้อมมี 3 คน
  const g = new Game({ heroes: Object.fromEntries(team.map(id => [id, { lv: 1, star: Math.max(1, Math.min(DATA.maxStar, Math.round(base + rnd() * 1.4 - .7))), dup: 0 }])), best: 1 }, rnd), rs = Math.min(6, Math.floor(d / 130)), sets = Object.keys(DATA.runes.sets);
  if (rs) for (const id of team) { const set = any(sets); DATA.runes.slots.forEach((c, at) => { if (at < Math.min(6, 2 + lv / 2)) { const r = g.newRune(rs, set); g.s.runes.list.push(Object.assign(r, { c, by: id, at, lv: Math.min(15, Math.floor(lv)) })); } }); }
  const name = any(NAMES); return Object.assign(snapOf(Object.assign(g.s, { name, icon: team[0], arena: { pts } }), g.lineUp(team)), { bot: true, seed });
}
const api = { Arena, Side, bot, snapOf, cleanSnap, seeded, power: snap => new Side(snap, () => .5).power() };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.ArenaCore = api;
})(typeof window !== 'undefined' ? window : globalThis);
