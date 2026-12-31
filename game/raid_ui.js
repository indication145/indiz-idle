// หน้าจอบอสโลก: หน้าหลัก เตรียมสู้ ฉากสู้ ผล รางวัล อันดับ  ระบบสู้อยู่ใน raid.js สิทธิ์และรางวัลอยู่ใน core.js
// ui.js เรียก RaidUI(ตัวช่วย) ครั้งเดียว แล้วใช้ panel() load() act() frame() แบบเดียวกับ arena_ui.js
(function () {
'use strict';
const { DATA, fmt } = Core, R = DATA.raid, { Raid } = RaidCore, { snapOf, cleanSnap, power } = ArenaCore, { glow, rnd } = View.fx, W = 480, GY = 228, STAGE = 26, PI = Math.PI, BLUE = ['#5fe0ff', '#2a5fff', '#e6fbff'];
const pc = v => Math.round(v * 100) + '%', S = R.skills;
// คำอธิบายสกิลบอส ตัวเลขอ่านจาก DATA.raid เสมอ
const INFO = {
  scythe: { pic: 'nscythe', tag: 'โดนทั้งทีม', text: `เหวี่ยงเคียวฟันทุกคนในทีม`, tip: 'ใช้โล่หรือตัวรักษาทั้งทีม' },
  chain:  { pic: 'chain', tag: 'ตรึง 1 คน', text: `สุ่มมัด ${S.chain.n} คน ขยับและใช้สกิลไม่ได้ ${S.chain.stun} วินาที`, tip: 'ถ้ามีโล่อยู่จะไม่โดนตรึง' },
  orb:    { pic: 'orb', tag: 'คนที่ตีแรงสุด', text: `ยิงใส่คนที่ทำดาเมจสูงสุด และลดพลังโจมตี ${pc(S.orb.weak)} นาน ${S.orb.weakT} วินาที`, tip: 'อย่าพึ่งตัวตีแรงคนเดียว' },
  scales: { pic: 'scales', tag: 'สะท้อนดาเมจ', text: `${S.scales.time} วินาที ใครตีบอสจะเสียเลือดตัวเองครั้งละ ${pc(S.scales.back)} (ไม่ถึงตาย)`, tip: 'ตัวตีหลายครั้งเจ็บสุด โล่กันได้' },
  judge:  { pic: 'judge', tag: 'ช่วงพิโรธ', text: `ดาบพิพากษาตกใส่ทุกคน ทำลายโล่ทั้งหมดก่อนโดน`, tip: 'รักษาเลือดให้เต็มก่อนดาบตก' },
};
const img = {}, need = { boss: 'b_nemesis', aura: 'fx_nemesis_aura' }, art = () => { for (const k in need) if (!img[k]) (img[k] = new Image()).src = `assets/${need[k]}.webp`; };

const big = v => fmt(v * R.shown), NUMS = { dmg: 1, ouch: 1, heal: 1 }; // เลขดาเมจและเลือดบอสที่โชว์ทุกตัวต้องผ่าน big()
// ฉากสู้: ทีมเราวาดด้วย View ตัวเดิม บอสและสกิลบอสวาดที่นี่ (b.cast = กำลังร่าย c.t เหลือกี่วินาที)
class RaidView {
  constructor(cv, fight) { this.v = new View(cv, fight.me); this.fight = fight; this.say = null; this.sweep = 0; this.blink = 0; this.red = 0; }
  resize(top, w) { this.v.resize(top, w); }
  events() {
    const v = this.v, l = this.fight.me.ev;
    for (const e of l) {
      if (e.type === 'raidcast') this.say = { text: e.name, sub: INFO[e.k].tag, t: 0, life: e.wind + .5 };
      else if (e.type === 'raidhit') this.hit(e);
      else if (e.type === 'rage') { this.say = { text: 'เนเมซิสพิโรธ!', sub: 'บอสตีแรงขึ้นเรื่อยๆ', t: 0, life: 2, big: true }; v.shake = 7; }
      else if (e.type === 'stun') v.popup(e.x, GY + e.y - 118, 'ถูกตรึง!', '#ffe07a', 13);
      else { v.event(NUMS[e.type] ? { ...e, v: e.v * R.shown } : e); if (e.type === 'skill') v.popup(e.x, GY + e.y - 150, e.name, '#ffe07a', 13); }
    }
    l.length = 0;
  }
  hit(e) {
    const v = this.v, boom = (x, y, r) => { v.add({ k: 'glow', x, y, r: r * 1.5, c: BLUE[1], life: .5 }); v.add({ k: 'glow', x, y, r: r * .8, c: BLUE[2], life: .3 }); v.add({ k: 'shock', x, y: y + 44, r: r * 1.4, life: .5, kind: 'water' }); for (let i = 0; i < 7; i++) v.add({ k: 'spark', x: x + rnd(-r, r) * .7, y: y + rnd(-r, r) * .8, r: rnd(5, 12), life: rnd(.2, .5), c: BLUE[2] }); for (let i = 0; i < 9; i++) v.add({ k: 'dot', x, y, vx: rnd(-110, 110), vy: rnd(-150, 20), g: 260, life: .6, c: BLUE[i % 3], r: 3 }); };
    if (e.k === 'scythe') { this.sweep = .45; v.shake = 6; } else if (e.k === 'judge') { this.red = .5; v.shake = 9; } else if (e.k !== 'scales') v.shake = 4;
    if (e.k !== 'scales') for (const p of e.at) boom(p.x, GY + p.y - 46, e.k === 'judge' ? 62 : 44);
  }
  boss(dt) {
    const { v, fight } = this, b = fight.boss, k = v.c, i = img.boss, a = img.aura, x = b.x + 6, y = GY + b.y, c = b.cast, up = c ? Math.min(1, (c.dur - c.t) * 5) : 0, big = (fight.raged ? 1.16 : 1) + up * .12 + Math.sin(b.t * 5) * .02;
    v.shadow(x, y - 1, 34); if (!i || !i.width) return;
    if (a.width) { const w = 190 * big, h = 236 * big, f = (b.t / .1 | 0) % 8 * 208; k.save(); k.globalAlpha = .5; k.drawImage(a, f, 0, 208, 256, x - w / 2, y - h + 16, w, h); k.globalCompositeOperation = 'lighter'; k.globalAlpha = .85; k.drawImage(a, f, 0, 208, 256, x - w / 2, y - h + 16, w, h); k.restore(); }
    const pose = c && c.k !== 'scythe' ? 2 : b.swing >= 0 || c ? 1 : 0, fr = pose === 2 ? (b.t / .12 | 0) % 8 : pose ? c ? Math.min(3, (c.dur - c.t) / c.dur * 4 | 0) : Math.min(8, b.swing / .1 | 0) : this.sweep > 0 ? Math.min(8, 5 + (.45 - this.sweep) / .12 | 0) : (b.t / .14 | 0) % 8, row = this.sweep > 0 && !pose ? 1 : pose;
    const lunge = row === 1 && fr >= 4 && fr < 8 ? -16 : 0, dx = Math.round(x - 134 + lunge), dy = Math.round(y - 244);
    k.drawImage(this.rim(i, fr, row), dx, dy); k.drawImage(i, fr * 256, row * 256, 256, 256, dx, dy, 256, 256);
    if (b.hurt > 0 && this.blink <= 0) this.blink = .5; if (this.blink > .42) { k.globalAlpha = .5; k.drawImage(v.white(i, fr * 256, row * 256, 256, 256), dx, dy); k.globalAlpha = 1; } // โดนตีรัวตลอด กะพริบขาวห่างๆ ไม่ให้มองไม่เห็นตัว
    if (b.vulnT > 0 || b.weakT > 0) v.marks(x, y - 150, [b.vulnT > 0 && 'vuln', b.weakT > 0 && 'down']);
  }
  // เส้นขอบเรืองฟ้ารอบตัวบอส 1 พิกเซล (คิดครั้งเดียวต่อเฟรมภาพ)
  rim(i, fr, row) {
    const key = row * 9 + fr, m = this.rims || (this.rims = {}); if (m[key]) return m[key]; const o = m[key] = document.createElement('canvas'); o.width = o.height = 256; const q = o.getContext('2d');
    for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) q.drawImage(i, fr * 256, row * 256, 256, 256, x, y, 256, 256); q.globalCompositeOperation = 'source-in'; q.fillStyle = 'rgba(96,220,255,.75)'; q.fillRect(0, 0, 256, 256); return o;
  }
  // วงเตือนใต้เท้าคนที่กำลังจะโดน
  mark(x, y, p, c = '#ff5f4c') { const k = this.v.c; k.save(); k.globalAlpha = .25 + p * .35; k.fillStyle = c; k.beginPath(); k.ellipse(x, y, 32, 9, 0, 0, 7); k.fill(); k.globalAlpha = .9; k.strokeStyle = c; k.lineWidth = 2; k.beginPath(); k.ellipse(x, y, 32 + (1 - p) * 26, 9 + (1 - p) * 8, 0, 0, 7); k.stroke(); k.restore(); }
  skills(dt) {
    const { v, fight } = this, k = v.c, b = fight.boss, c = b.cast, bx = b.x + 6, by = GY + b.y; this.sweep = Math.max(0, this.sweep - dt); this.red = Math.max(0, this.red - dt);
    if (c) {
      const p = 1 - Math.max(0, c.t) / c.dur, l = c.l.filter(u => !u.dead), e = Math.min(1, p * 3); for (const u of l) this.mark(u.x, GY + u.y, p);
      if (c.k === 'scythe') { glow(k, BLUE[1], bx, by - 120, 90, e * .7); View.pic(k, 'nscythe', bx + 6, by - 128, 0, e, .5 + p * p * .7, .5, .5, .5 + e * .5); }
      if (c.k === 'scales') { glow(k, '#ffd24a', bx, by - 150, 80, e * .8); View.pic(k, 'scales', bx, by - 150 - (1 - e) * 20, 0, e, Math.sin(p * 9) * .06); }
      if (c.k === 'chain') for (const u of l) View.pic(k, 'chain', u.x, GY + u.y - 52, 0, e * .9, (1 - p) * 1.2, .5, .5, 1.9 - p * .9);
      if (c.k === 'orb') for (const u of l) { const f = Math.max(0, (p - .6) / .4), g = f * f, x0 = bx - 52, y0 = by - 128, x = x0 + (u.x - x0) * g, y = y0 + (GY + u.y - 50 - y0) * g; glow(k, '#8a5cff', x, y, 70, e); View.pic(k, 'orb', x, y, 0, 1, f ? -2.2 : 0, .5, .5, .25 + Math.min(1, p / .6) * .75); if (f) v.add({ k: 'dot', x, y, vx: rnd(20, 60), vy: rnd(-30, 30), life: .4, c: BLUE[Math.random() * 3 | 0], r: 3 }); }
      if (c.k === 'judge') for (const u of l) { const f = Math.max(0, (p - .86) / .14), y = GY + u.y - 122 - (1 - e) * 50 + f * f * 118; glow(k, BLUE[1], u.x, y - 60, 54, e * .8); View.pic(k, 'judge', u.x, y, 0, e, 0, .5, 1, .56); }
    }
    if (b.mirrorT > 0) { const a = Math.min(1, b.mirrorT * 2), t = b.t; k.save(); k.globalAlpha = a * (.5 + Math.sin(t * 8) * .15); k.strokeStyle = '#ffd24a'; k.lineWidth = 3; k.beginPath(); k.ellipse(bx, by - 72, 74, 90, 0, 0, 7); k.stroke(); k.globalAlpha *= .22; k.fillStyle = '#ffe9a8'; k.fill(); k.restore(); View.pic(k, 'scales', bx, by - 172, 0, a, Math.sin(t * 4) * .08, .5, .5, .62); }
    for (const u of fight.me.units) if (u.stunT > 0 && !u.dead) View.pic(k, 'chain', u.x, GY + u.y - 52, 0, Math.min(1, u.stunT * 4), 0, .5, .5, 1 + Math.sin(b.t * 9) * .02);
    // เคียวกวาดผ่านทั้งทีมจากขวาไปซ้าย
    if (this.sweep > 0) { const f = 1 - this.sweep / .45, a = Math.min(1, (1 - f) * 3); for (const [d, o] of [[.16, .25], [.08, .45], [0, 1]]) { const q = Math.max(0, f - d); View.pic(k, 'nscythe', bx - 40 - q * 330, by - 64 + Math.sin(q * PI) * 14, 0, a * o, 1.2 - q * 5.5, .5, .5, 1.15); } }
  }
  draw(dt) {
    const { v, fight } = this, k = v.c, calm = matchMedia('(prefers-reduced-motion: reduce)').matches; v.t += dt; v.shake = Math.max(0, v.shake - dt * 14);
    k.imageSmoothingEnabled = false; k.setTransform(1, 0, 0, 1, 0, v.top); v.scene.back(k, dt, STAGE, 0);
    if (fight.raged) { k.fillStyle = `rgba(30,60,220,${.16 + Math.sin(v.t * 3) * .04})`; k.fillRect(0, -v.top, v.w, v.top + 270); }
    this.blink -= dt; if (v.shake > 0 && !calm) k.translate((Math.random() * v.shake - v.shake / 2) | 0, (Math.random() * v.shake - v.shake / 2) | 0);
    k.translate(v.ox, 0); v.ultBack(k, dt); this.boss(dt); for (const u of v.g.units.slice().sort((p, q) => p.y - q.y)) v.hero(u); v.shots(); this.skills(dt); v.effects(dt);
    k.translate(-v.ox, 0); v.scene.front(k, 0); if (this.red > 0 && !calm && View.level) { k.fillStyle = `rgba(190,230,255,${this.red * .7})`; k.fillRect(0, -v.top, v.w, v.top + 270); }
    k.translate(v.ox, 0); v.lens(k, dt); v.popups(dt); k.setTransform(1, 0, 0, 1, 0, v.top);
    const q = this.say; if (q && (q.t += dt) < q.life) { const y = v.land ? 82 - v.top : 34 - Math.min(150, Math.max(0, v.top - 20)); k.globalAlpha = Math.min(1, q.t * 6, (q.life - q.t) * 4); const cx = v.w / 2; k.fillStyle = 'rgba(16,10,40,.86)'; k.fillRect(cx - 130, y - 24, 260, 46); k.fillStyle = q.big ? '#ff5f4c' : '#ffd24a'; k.fillRect(cx - 130, y - 24, 260, 2); k.fillRect(cx - 130, y + 20, 260, 2); v.text(q.text, cx, y - 1, 20, q.big ? '#ff8d7a' : '#ffe07a', 4); v.text(q.sub, cx, y + 14, 11, '#fff', 3); k.globalAlpha = 1; }
  }
}

window.RaidView = RaidView;
window.RaidUI = function (ui) {
  const { $, ico, show, open, sheet, toast, portrait, rim, elem, stars, esc, SND, dlg } = ui, me = () => ui.game(), EL = DATA.elements;
  let info = null, at = 0, loading = false, busy = false, team = null, live = null, who = null;
  const week = () => me().raidBox().week, fav = () => Core.raidEl(week()), teamNo = () => (me().s.teams[team] || []).length ? team : me().s.teamNo, gem = ui.elk;
  const solo = () => { const a = me().raidBox(); a.part = Math.max(0, 1 - a.dmg / R.base); }; // ไม่มีเซิร์ฟเวอร์ = ตีคนเดียว
  function take(r) { // คำตอบจากเซิร์ฟเวอร์: เลือดบอส สิทธิ์ และดาเมจของเรายึดตามเซิร์ฟเวอร์
    const a = me().raidBox(), int = v => Number.isFinite(+v) ? Math.max(0, Math.floor(+v)) : 0; if (r.week !== a.week) return; // ข้ามสัปดาห์พอดี รอโหลดใหม่
    const max = Math.max(1, int(r.max)); a.n = Math.min(R.daily, int(r.n)); a.dmg = Math.max(a.dmg, int(r.dmg)); a.best = Math.max(a.best, int(r.best)); a.part = Math.max(0, 1 - int(r.total) / max);
    info = { max, total: int(r.total), people: int(r.people), rank: r.rank ? int(r.rank) : null, top: (Array.isArray(r.top) ? r.top : info && info.top || []).slice(0, 50).map(p => Object.assign(ui.cleanPeer(p), { dmg: int(p.dmg) })) };
  }
  async function load(fresh) {
    art(); if (!me().raidOpen() || loading) return; const g = me(); if (who !== g) { who = g; info = null; at = 0; }
    if (!fresh && Date.now() - at < 6e4) return; loading = true; let r = null; try { await settle(g); r = await Member.raid('', {}); } finally { loading = false; } if (me() !== g) return load(true); at = Date.now(); g.raidBox();
    if (r && !r.error) { take(r); const o = r.prev && g.raidPrev(String(r.prev.week), Math.max(0, 1 - r.prev.total / Math.max(1, r.prev.max))); if (o) g.raidWon = o; ui.store(); } else { if (r) toast(r.error); if (!Member.email) solo(); }
    if (ui.tab() === 'raid') ui.redraw(); ui.refresh();
  }
  const faces = s => `<span class="afaces">${s.team.map(id => `<span class="af"><span class="tile">${portrait(id, ui.formOf(s.heroes[id].star))}${rim(id, 1)}${elem(id)}</span>${stars(s.heroes[id].star)}<small>${DATA.heroes[id].name}</small></span>`).join('')}</span>`;
  const foes = () => `<div class="rskills">${Object.entries(INFO).map(([k, q]) => `<div><span class="rpic"><img src="assets/fx_${q.pic}.webp" alt=""></span><p><b>${S[k].name}</b><em>${q.tag}</em><br>${q.text}<small>วิธีรับมือ: ${q.tip}</small></p></div>`).join('')}</div>`;
  function panel() {
    const g = me(); if (!g.raidOpen()) return sheet('บอสโลก', `<div class="dglock">${ico('lock')}<p>ผ่านด่าน ${Core.stageName(R.need)} เพื่อเปิดบอสโลก<br>ร่วมมือกับผู้เล่นทุกคนล้มเทพีเนเมซิส</p></div>`, ui.mapSeg());
    if (!info && !Member.email) solo(); const a = g.raidBox(), left = g.raidLeft(), el = fav(), max = info ? info.max : R.base, hp = Math.max(0, max - (info ? info.total : a.dmg)), [m, t] = g.raidGot(a), ready = g.raidReady(), nx = R.mine[m];
    return sheet('บอสโลก', `<div class="rboss" role="img" aria-label="${R.name} ${R.title}"><span class="rart"></span><div class="rwho"><small>${R.title}</small><b>${R.name}</b></div><div class="rhp"><div class="row"><b>${hp ? `เลือดบอส ${big(hp)}` : 'บอสล้มแล้ว ตีเก็บดาเมจต่อได้'}</b><span>${pc(a.part)}</span></div><div class="rbar"><i style="transform:scaleX(${a.part})"></i>${R.team.slice(0, 3).map(q => `<s style="left:${q.at * 100}%"></s>`).join('')}</div></div></div>
      <div class="rgo"><button class="btn red" data-act="raidPrep" ${left ? '' : 'disabled'}>เข้าสู้<small>${left ? `เหลือวันนี้ ${left}/${R.daily} ครั้ง` : `กลับมาเต็มเวลา ${DATA.resetHour}:00 น.`}</small></button></div>
      <p class="rfav">${gem(el)}สัปดาห์นี้ฮีโร่<b>ธาตุ${EL[el].name}</b> ตีบอสแรงขึ้น ${pc(R.favor)}</p>
      <div class="rme"><span><small>ดาเมจของคุณสัปดาห์นี้</small><b>${big(a.dmg)}</b></span><span><small>สูงสุดต่อครั้ง</small><b>${big(a.best)}</b></span><span><small>อันดับ</small><b>${info && info.rank ? info.rank : '-'}</b></span></div>
      ${info ? `<p class="note">มีผู้เล่นร่วมตีแล้ว ${fmt(info.people)} คน</p>` : `<p class="note">${Member.email ? 'กำลังโหลดเลือดบอสของทุกคน...' : 'โหมดซ้อม: ยังไม่ได้เข้าบัญชี จึงตีบอสคนเดียว'}</p>`}
      <h3 class="ghead">สกิลของบอส</h3>${foes()}`,
    ui.mapSeg() + `<div class="rbtns"><button class="plain mini${ready ? ' dot' : ''}" data-act="raidPrize">${ico('ticket')}รางวัล${ready ? ` ${ready}` : ''}</button><button class="plain mini" data-act="raidRank">${ico('arena')}อันดับ</button><button class="plain mini" data-act="raidHelp">${ico('info')}กติกา</button></div>`);
  }
  function prep() {
    const g = me(), no = teamNo(), mine = snapOf(g.s, g.s.teams[no]), el = fav(), n = mine.team.filter(id => DATA.heroes[id].kind === el).length;
    show('เตรียมสู้บอสโลก', `<div class="aprep"><div class="row"><b>ทีมของคุณ</b><span class="pw">${ico('battle')}<b>${fmt(power(mine))}</b></span></div>
      <div class="seg wide tnos" role="group" aria-label="เลือกทีม">${g.s.teams.map((t, k) => `<button data-rteam="${k}" aria-pressed="${k === no}" ${t.length ? '' : 'disabled'}>ทีม ${k + 1}${t.length ? '' : '<small>ว่าง</small>'}</button>`).join('')}</div>${faces(mine)}
      <p class="rfav">${gem(el)}ธาตุ${EL[el].name}ตีแรงขึ้น ${pc(R.favor)} ในทีมนี้มี <b>${n} คน</b></p>
      <p class="note">ทุกคนเลเวลเท่ากัน วัดที่ดาว รูน และการจัดทีม สู้ ${R.time} วินาทีหรือจนล้มทั้งทีม ยิ่งรอดนานยิ่งได้ดาเมจมาก</p></div>
      <div class="go"><button class="btn red" data-act="raidGo" ${g.raidLeft() ? '' : 'disabled'}>เข้าสู้<small>เหลือวันนี้ ${g.raidLeft()} ครั้ง</small></button></div>`);
  }
  // เข้าบัญชีแล้ว: เซิร์ฟเวอร์คิดดาเมจเอง (กันโกง) เครื่องนี้ได้ทีม seed และดาเมจมาเล่นภาพ  โหมดซ้อม: คิดในเครื่อง  บันทึกผลก่อนแล้วค่อยเล่นภาพ ปิดเกมกลางคันผลไม่หาย
  let pend = null; // ส่งไปแล้วแต่ยังไม่รู้ผล (เน็ตหลุด) ถามใหม่ด้วยรหัสเดิมตอน load()
  const book = (g, r, t) => { const a = g.raidBox(), { best, dmg } = a, ok = g.raidDone(+r.hit, undefined, t); a.dmg = dmg; take(r); /* ดาเมจรวมยึดตามเซิร์ฟเวอร์ ไม่นับซ้ำ */ ui.store(); return ok && { dmg: Math.max(0, +r.hit || 0), best: r.hit > best }; };
  async function settle(g) {
    const p = pend; if (!p) return; if (p.g !== g) { pend = null; return; } const r = await Member.strike(p.body); if (!r || pend !== p) return; pend = null;
    if (!r.error && me() === g && book(g, r, p.body.team)) toast(`บอสโลก: ดาเมจ ${big(r.hit)}`);
  }
  async function go() {
    const g = me(); if (busy || !g.raidOpen() || !g.raidLeft()) return; busy = true; const mine = snapOf(g.s, g.s.teams[teamNo()]), b = dlg.querySelector('[data-act=raidGo]'); if (b) b.disabled = true;
    const stop = t => { toast(t); dlg.close(); load(true); }, OFF = 'ติดต่อเซิร์ฟเวอร์ไม่ได้ ลองใหม่อีกครั้ง';
    try {
      if (!Member.email) { const el = fav(), seed = Math.floor(Math.random() * 2e9), dmg = new Raid(mine, el, seed).run(), best = dmg > g.raidBox().best; if (!g.raidDone(dmg, undefined, mine.team)) return; solo(); ui.store(); return stage(mine, el, seed, { dmg, best }); }
      if (!Member.judged) return stop(OFF);
      const t = Date.now(); await settle(g); if (pend) return stop(OFF); if (me() === g) await ui.sync(); if (me() !== g) return; if (Member.savedAt < t) return stop(OFF); // ทีมและรูนล่าสุดต้องถึงเซิร์ฟเวอร์ก่อน
      const body = { key: crypto.randomUUID(), team: mine.team }, r = await Member.strike(body) || await Member.strike(body); if (me() !== g) return;
      if (!r) { pend = { g, body }; return stop('ติดต่อเซิร์ฟเวอร์ไม่ได้ ถ้าตีไปแล้วดาเมจจะตามมาเอง'); } if (r.error) return stop(r.error);
      const out = book(g, r, mine.team), snap = cleanSnap(r.me); if (!out || !snap) return stop(`บอสโลก: ดาเมจ ${big(r.hit)}`); // ผลที่ตามมาทีหลังไม่มีภาพ
      stage(snap, Core.raidEl(r.week), r.seed, out);
    } finally { busy = false; }
  }
  function stage(mine, el, seed, out) {
    SND.foe();
    open(`<div class="arena raid"><div class="rhud"><span class="aicons">${mine.team.map(id => `<span class="ppic">${portrait(id, ui.formOf(mine.heroes[id].star))}<i></i></span>`).join('')}</span><span class="atime" id="rTime"></span><span class="rdmg"><small>ดาเมจ</small><b id="rDmg">0</b></span></div><div class="afield"><canvas width="480" height="330" role="img" aria-label="ทีมของคุณสู้กับบอสโลกเนเมซิส"></canvas></div><div class="abar"><button class="btn quiet" data-act="raidFast">เร็ว x${me().pace()}</button><button class="btn gold" data-act="raidSkip">ข้ามไปดูผล</button></div></div>`, true);
    const fight = new Raid(mine, el, seed), cv = dlg.querySelector('canvas'); live = { fight, cv, view: new RaidView(cv, fight), out, end: 0, faces: [...dlg.querySelectorAll('.aicons .ppic')] }; fit();
  }
  function fit() { if (!live) return; const b = live.cv.parentNode, w = b.clientWidth, h = b.clientHeight; if (!w || !h) return; live.view.v.land = ui.land.matches; if (ui.land.matches) { const [top, W, z] = ui.wide(w, h); live.view.resize(top, W); live.cv.style.width = W * z + 'px'; return; }
    const cw = Math.min(w, h * 480 / 330); live.view.resize(Math.max(60, Math.min(900, Math.ceil(h / cw * 480) - 270))); live.cv.style.width = cw + 'px'; }
  addEventListener('resize', fit);
  function frame(real) {
    if (!live) return; if (!live.cv.isConnected || !dlg.open) return result(); const { fight, view } = live, dt = Math.min(real, .1) * me().pace();
    fight.tick(dt); for (const e of fight.me.ev) if (SND[e.type]) SND[e.type](e, me().pace()); else if (e.type === 'raidhit') SND.burst(); else if (e.type === 'raidcast') SND.rise(0); view.events(); view.draw(dt);
    fight.me.units.forEach((u, j) => { const f = live.faces[j]; f.classList.toggle('down', u.dead); f.lastChild.style.transform = `scaleX(${Math.max(0, u.hp / u.max)})`; });
    const set = (id, s) => { if ($(id).textContent !== s) $(id).textContent = s; }; set('rTime', String(Math.max(0, Math.ceil(R.time - fight.t)))); set('rDmg', big(fight.total)); $('rTime').classList.toggle('rage', fight.raged);
    if (fight.result && (live.end += real) > 1.1) result();
  }
  function result() {
    if (!live) return; const { out, cv } = live, other = dlg.open && !cv.isConnected; live = null; ui.redraw(); ui.refresh(); if (other) return toast(`บอสโลก: ดาเมจ ${big(out.dmg)}`);
    const g = me(), a = g.raidBox(), n = g.raidReady(), nx = R.mine[g.raidGot(a)[0]]; SND.ok();
    show('จบการต่อสู้', `<div class="ares w">${ico('raid')}<p>ดาเมจครั้งนี้</p><b>${big(out.dmg)}</b>${out.best ? '<p class="rnew">สถิติใหม่ของสัปดาห์!</p>' : ''}<p>รวมสัปดาห์นี้ ${big(a.dmg)}${nx ? ` · อีก ${big(nx.at - a.dmg)} ถึงรางวัลถัดไป` : ''}</p><p>เลือดบอสเหลือ ${pc(a.part)}</p></div>${n ? `<div class="go"><button class="btn gold" data-act="raidPrize">ดูรางวัล ${n} ขั้น</button></div>` : ui.OK('ตกลง')}`);
  }
  function prize(got) {
    const g = me(), a = g.raidBox(), [m, t] = g.raidGot(a), ready = g.raidReady(), row = (q, name, done, ok) => `<div class="rstep ${done ? 'got' : ok ? 'ok' : ''}"><b>${name}</b><ul>${ui.prizes(g.prize(Core.raidPrize(q, a.week))).map(([i, n]) => `<li>${i}${n.toLocaleString('en')}</li>`).join('')}</ul><em>${done ? 'รับแล้ว' : ok ? 'ถึงแล้ว' : ''}</em></div>`;
    show('รางวัลบอสโลก', `${got ? ui.prizeBox(got) : ''}<h3 class="shead">ดาเมจของคุณ ${big(a.dmg)}</h3>${R.mine.map((q, i) => row(q, big(q.at), i < a.mine, i < m)).join('')}
      <h3 class="shead">เลือดบอสเหลือ ${pc(a.part)}</h3><p class="note">รางวัลรวมของทุกคน ต้องร่วมตีอย่างน้อย 1 ครั้งในสัปดาห์นี้</p>${R.team.map((q, i) => row(q, q.at ? `ไม่เกิน ${pc(q.at)}` : 'บอสล้ม', i < a.team, i < t)).join('')}
      <p class="note">เริ่มใหม่ทุกคืนวันอาทิตย์ ${DATA.resetHour}:00 น. รางวัลที่ยังไม่กดรับจะได้ให้เอง</p><div class="go"><button class="btn gold" data-act="raidClaim" ${ready ? '' : 'disabled'}>${ready ? `รับทั้งหมด ${ready} ขั้น` : 'ยังไม่มีรางวัลให้รับ'}</button></div>`);
  }
  function rankShow() {
    ui.peerList(rankShow); const l = info && info.top;
    show('อันดับดาเมจสัปดาห์นี้', `${l ? l.length ? l.map((p, i) => `<button class="prow ${p.me ? 'me1' : ''}" data-peer="${ui.peerAt(p)}"><em>${i + 1}</em>${ui.facePic(p)}<div><b>${esc(p.name)}${p.me ? ' (คุณ)' : ''}</b><small>แตะเพื่อดูทีม</small></div><span class="pst">${big(p.dmg)}</span>${ico('next')}</button>`).join('') : '<p class="note">สัปดาห์นี้ยังไม่มีใครตี มาเป็นคนแรกกัน</p>' : '<p class="note">เข้าบัญชีก่อน จึงจะเห็นอันดับผู้เล่น</p>'}<p class="note">อันดับไว้โชว์ฝีมือ ไม่มีรางวัลเพิ่ม</p>${ui.OK('ปิด')}`);
  }
  const help = () => show('กติกาบอสโลก', `<ul class="ahelp"><li>ผู้เล่นทุกคนช่วยกันลดเลือดบอสตัวเดียวกัน ตีได้วันละ ${R.daily} ครั้ง</li><li>ทุกคนเลเวลเท่ากัน ไม่นับสมบัติ นับดาว รูน และโบนัสทีม</li><li>สู้ ${R.time} วินาที หรือจนล้มทั้งทีม คะแนนคือดาเมจรวม</li><li>บอสร่ายสกิลใส่ทีมทุกราว ${R.gap} วินาที วงแดงใต้เท้าคือคนที่กำลังจะโดน</li><li>หลัง ${R.rage} วินาที บอสพิโรธ ตีแรงขึ้นวินาทีละ ${pc(R.rageUp)}</li><li>แต่ละสัปดาห์มีธาตุที่ตีบอสแรงขึ้น ${pc(R.favor)} วนครบทุกธาตุ</li><li>เริ่มบอสตัวใหม่ทุกคืนวันอาทิตย์ ${DATA.resetHour}:00 น.</li></ul><h3 class="shead">สกิลของบอส</h3>${foes()}${ui.OK('ปิด')}`);
  return {
    panel, load, frame, get on() { return !!live; },
    // รางวัลค้างจากสัปดาห์ก่อน: เรียกจาก refresh()
    weekly() { const g = me(); if (!g.raidOpen()) return; g.raidBox(); if (g.s.raid.old && Member.email && !loading && Date.now() - at > 6e5) load(true); const w = g.raidWon; if (!w || dlg.open) return; g.raidWon = null; ui.store(); SND.gift(); show('จบสัปดาห์บอสโลก', `<div class="ares w">${ico('raid')}<p>รางวัลที่ยังไม่ได้รับ</p></div>${ui.prizeBox(w)}${ui.OK('รับรางวัล')}`); },
    // ข้อความในประกาศ (newsShow ใน ui.js)
    news: () => `<h3 class="shead">ใหม่ บอสโลก ${R.name}</h3><div class="rboss" role="img" aria-label="${R.name} ${R.title}"><span class="rart"></span><div class="rwho"><small>${R.title}</small><b>${R.name}</b></div></div>
      <ul><li>ผู้เล่นทุกคนช่วยกันลดเลือดบอสตัวเดียวกัน ตีได้<b>วันละ ${R.daily} ครั้ง</b> ครั้งละ ${R.time} วินาที</li><li>เปิดเมื่อผ่านด่าน ${Core.stageName(R.need)} เข้าได้ที่ปุ่มบอสโลกในหน้าผจญภัยหรือหน้าแผนที่</li><li>ทุกคนเลเวลเท่ากัน ไม่นับสมบัติ วัดที่ดาว รูน และการจัดทีม</li><li>แต่ละสัปดาห์มี 1 ธาตุที่ตีบอสแรงขึ้น ${pc(R.favor)}</li><li>เริ่มใหม่ทุกคืนวันอาทิตย์ ${DATA.resetHour}:00 น.</li></ul>
      <h3 class="shead">ระวังสกิลของบอส</h3>${foes()}
      <h3 class="shead">รางวัลทุกสัปดาห์</h3><ul><li><b>ส่วนตัว ${R.mine.length} ขั้น</b> ตามดาเมจรวมของคุณ</li><li><b>รางวัลรวม ${R.team.length} ขั้น</b> เมื่อเลือดบอสลดถึง ${R.team.map(q => pc(q.at)).join(' ')} ทุกคนที่ร่วมตีได้เหมือนกัน</li><li>ได้ทอง หินเสริมรูน หินธาตุ หินอเวค และตั๋วสุ่ม อันดับไว้โชว์ฝีมือ ไม่มีรางวัลเพิ่ม</li></ul>
      <p class="note">ปุ่มคลังรูนในหน้าผจญภัยถูกซ่อนบนบางขนาดจอ เข้าได้จากหน้าดันเจี้ยนรูน</p>`,
    act: { raidPrep: prep, raidGo: go, raidRank: rankShow, raidHelp: help, raidPrize: () => prize(), raidClaim() { const o = me().raidClaim(); if (!o) return; ui.after(); SND.gift(); prize(o); ui.redraw(); }, raidSkip: () => result(), raidFast(b) { b.textContent = 'เร็ว x' + me().nextSpeed(); } },
    click(d) { if (!d.rteam) return false; team = +d.rteam; prep(); return true; },
  };
};
})();
