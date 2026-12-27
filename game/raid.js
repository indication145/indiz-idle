// ระบบสู้ของบอสโลก: ทีมเรา 4 คน กับบอส 1 ตัวที่ไม่มีวันตายในรอบเดียว คะแนนคือดาเมจรวม ไม่ยุ่งกับหน้าจอ
// ใช้ Side ของ arena.js (ทุกคนเลเวลเท่ากัน ไม่นับสมบัติ) ผลขึ้นกับทีม seed และธาตุประจำสัปดาห์เท่านั้น จึงคิดผลก่อนแล้วค่อยเล่นภาพ
// ตัวเลขทั้งหมดอยู่ที่ DATA.raid ใน core.js  สกิลบอสอยู่ใน SKILL ข้างล่าง
(function (root) {
'use strict';
const node = typeof module !== 'undefined' && module.exports, Core = node ? require('./core.js') : root.Core, { Side, seeded } = node ? require('./arena.js') : root.ArenaCore, { DATA, Game } = Core, R = DATA.raid, STEP = 1 / 30;

class RaidSide extends Side {
  stat(id, team) { const o = Game.prototype.stat.call(this, id, team); o.hp *= R.hp; return o; } // ไม่ใช้ตัวคูณสมดุลของอารีน่า
  nearest() { return this.mons[0]; }
  inReach(u, front, dt) { return Game.prototype.inReach.call(this, u, front, dt); }
  hit(m, dmg, o = {}) {
    if (this.phase !== 'fight') return; const by = this.by;
    if (m.vulnT > 0) dmg *= 1 + m.vuln; if (by && by.weakT > 0) dmg *= 1 - by.weak; if (o.crit) dmg *= o.critMul || 2;
    dmg *= .92 + this.rnd() * .16; const like = by && DATA.heroes[by.id].kind === this.arena.el; if (like) dmg *= 1 + R.favor;
    this.arena.total += dmg; if (by) by.dealt = (by.dealt || 0) + dmg; m.hurt = .1;
    this.emit('dmg', { x: m.x, y: m.y, v: dmg, crit: !!o.crit, boss: true, kind: o.kind, adv: like ? 1 : 0 });
    if (m.mirrorT > 0 && by && !by.dead && !(by.mirrorT > 0)) { by.mirrorT = SKILL.scales.every; this.lose(by, by.max * SKILL.scales.back, 1); } // ตราชั่งกรรม: ตีแล้วเจ็บเอง แต่ไม่ถึงตาย
  }
  // เสียเลือดโดยไม่คิดเกราะ (โล่กันได้) เหลืออย่างน้อย min
  lose(u, v, min = 0) { const k = Math.min(u.shield || 0, v); if (k) u.shield -= k; v = Math.min(v - k, Math.max(0, u.hp - min)); if (v <= 0) return; u.hp -= v; u.hurt = .12; this.emit('ouch', { x: u.x, y: u.y, v, adv: 0 }); }
  // โดนบอสตี: แรงคงที่ + ส่วนของชีวิตสูงสุด (part) ทีมดาวสูงจึงยังต้องมีคนกันและคนรักษา  เกราะ โล่ พาสซีฟลดดาเมจได้ตามปกติ
  blow(u, q, skill = true) { const b = this.arena.boss; this.wound(u, b, (R.atk * q.mul + u.max * q.part) * this.arena.rage(), skill); }
  tickFx(dt) { super.tickFx(dt); for (const u of this.units) for (const k of ['weakT', 'stunT', 'mirrorT']) if (u[k] > 0) u[k] -= dt; }
  unitAct(u, front, dt) { if (u.stunT > 0) { u.act = null; u.pending = u.moving = false; u.t += dt; return; } super.unitAct(u, front, dt); }
  revive(w, part, by) { w.weakT = w.stunT = 0; super.revive(w, part, by); }
}

// สกิลบอส: wind = เตือนก่อนกี่วินาที, pose = ท่าที่วาด, aim = เลือกเป้าตอนเริ่มร่าย, hit = ผลตอนร่ายเสร็จ
const S = R.skills, SKILL = {
  scythe: { ...S.scythe, pose: 'attack', aim: g => g.up(), hit: (g, b, l) => l.forEach(u => g.blow(u, S.scythe)) },
  chain:  { ...S.chain, pose: 'cast', aim: g => g.some(S.chain.n), hit: (g, b, l) => l.forEach(u => { const safe = u.shield > 0; g.blow(u, S.chain); if (u.dead) return; if (safe) g.emit('proc', { x: u.x, y: u.y, text: 'โล่กันตรึง!' }); else { u.stunT = S.chain.stun; g.emit('stun', { x: u.x, y: u.y, id: u.id }); } }) },
  orb:    { ...S.orb, pose: 'cast', aim: g => g.up().sort((p, q) => (q.dealt || 0) - (p.dealt || 0)).slice(0, 1), hit: (g, b, l) => l.forEach(u => { g.blow(u, S.orb); if (!u.dead) g.weaken(u, S.orb); }) },
  scales: { ...S.scales, pose: 'cast', aim: () => [], hit: (g, b) => { b.mirrorT = S.scales.time; } },
  judge:  { ...S.judge, pose: 'cast', aim: g => g.up(), hit: (g, b, l) => l.forEach(u => { u.shield = 0; g.blow(u, S.judge); }) },
};
RaidSide.prototype.some = function (n) { const l = this.up(), o = []; while (l.length && o.length < n) o.push(l.splice(Math.floor(this.rnd() * l.length), 1)[0]); return o; };

class Raid {
  constructor(snap, el, seed) {
    this.el = el; this.time = this.t = this.acc = this.total = this.ultAt = 0; this.result = false; this.next = R.first; this.n = 0; this.raged = false;
    this.me = new RaidSide(snap, seeded(seed), this);
    this.boss = { kind: R.boss, boss: true, el: R.el, x: 600, tx: 372, y: 4, hp: 1, max: 1, atk: R.atk, cd: 1.6, every: R.every, hurt: 0, t: 0, act: 0, cast: null, mirrorT: 0, swing: -1 }; this.me.mons = [this.boss];
  }
  rage() { return 1 + Math.max(0, this.t - R.rage) * R.rageUp; }
  step() {
    if (this.result) return; const b = this.boss, g = this.me; this.time += STEP; b.t += STEP; b.hurt = Math.max(0, b.hurt - STEP); b.x = Math.max(b.tx, b.x - 210 * STEP);
    if (this.time >= 1.4) { if (!this.t) g.begin(); this.t += STEP; this.act(STEP); } g.step(STEP);
    if (!g.up().length || this.t >= R.time) { this.result = true; g.phase = 'end'; g.jobs = []; g.shots = []; b.cast = null; }
  }
  // จังหวะบอส: ตีปกติใส่คนหน้า (หรือคนที่ยั่วยุ) สลับกับร่ายสกิลตามลำดับ
  act(dt) {
    const b = this.boss, g = this.me; if (b.mirrorT > 0) b.mirrorT -= dt; if (b.swing >= 0 && (b.swing += dt) > .9) b.swing = -1;
    if (!this.raged && this.t >= R.rage) { this.raged = true; this.n = 0; this.next = 2; b.hp = .29; g.emit('rage', {}); } // hp ต่ำ = พาสซีฟที่ทำงานตอนศัตรูเลือดน้อยใช้ได้ช่วงพิโรธ
    if (b.cast) { const c = b.cast; if ((c.t -= dt) > 0) return; b.cast = null; const l = c.l.filter(u => !u.dead); g.emit('raidhit', { k: c.k, at: l.map(u => ({ x: u.x, y: u.y })) }); SKILL[c.k].hit(g, b, l); return; }
    this.next -= dt; b.cd -= dt;
    if (this.next <= 0 && b.swing < 0) { const o = this.raged ? R.orderRage : R.order, k = o[this.n++ % o.length], q = SKILL[k], l = q.aim(g); b.cast = { k, t: q.wind, dur: q.wind, l }; this.next = this.raged ? R.gapRage : R.gap; b.cd = Math.max(b.cd, .9); g.emit('raidcast', { k, name: q.name, wind: q.wind, at: l }); return; }
    if (b.swing < 0 && b.cd <= .5 && this.next > .5) { b.swing = 0; b.hitDue = true; }
    if (b.hitDue && b.swing >= .5) { b.hitDue = false; b.cd = b.every; const up = g.up(), u = up.find(w => w.tauntT > 0) || up[0]; if (u) g.blow(u, R.hit, false); }
  }
  tick(dt) { this.acc += dt; while (this.acc >= STEP) { this.acc -= STEP; this.step(); } }
  run() { while (!this.result) { this.step(); this.me.ev.length = 0; } return Math.round(this.total); }
}
const api = { Raid, RaidSide, SKILL };
if (node) module.exports = api; else root.RaidCore = api;
})(typeof window !== 'undefined' ? window : globalThis);
