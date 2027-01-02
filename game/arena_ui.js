// หน้าจออารีน่า: รายชื่อคู่ จัดทีมก่อนสู้ ฉากสู้ ผล อันดับ และร้านเหรียญ  ระบบสู้อยู่ใน arena.js สิทธิ์และคะแนนอยู่ใน core.js
// ui.js เรียก ArenaUI(ตัวช่วย) ครั้งเดียว แล้วใช้ panel() load() act() frame()
(function () {
'use strict';
const { DATA, fmt } = Core, A = DATA.arena, H = DATA.heroes, { Arena, bot, snapOf, cleanSnap, power } = ArenaCore, W = 480, GY = 228, STAGE = 24; // STAGE = ด่านที่ยืมฉากมาใช้

// วาดสองฝั่งในจอเดียว: ฝั่งเราวาดปกติ ฝั่งคู่ต่อสู้วาดใน View อีกตัวที่กลับซ้ายขวา (ตัวเลขไม่กลับ)
const big = v => v * A.shown, NUMS = { dmg: 1, ouch: 1, heal: 1 }; // เลขที่โชว์ทุกตัวต้องผ่าน big()
class ArenaView {
  constructor(cv, fight) {
    const a = this.a = new View(cv, fight.me), b = this.b = Object.create(View.prototype); this.fight = fight;
    Object.assign(b, { cv, c: a.c, g: fight.foe, fx: [], pop: [], shake: 0, t: 0, font: a.font, top: a.top, w: a.w, ox: a.ox, hud: 0, foe: true, popup: (x, ...r) => a.popup(W - x, ...r) });
  }
  resize(top, w) { const { a, b } = this; a.resize(top, w); for (const k of ['top', 'w', 'ox']) b[k] = a[k]; }
  events() {
    for (const [v, s] of [[this.a, this.fight.me], [this.b, this.fight.foe]]) { for (const e of s.ev) { v.event(NUMS[e.type] ? { ...e, v: big(e.v) } : e); if (e.type === 'skill') v.popup(e.x, GY + e.y - 150, e.name, '#ffe07a', 13); } s.ev.length = 0; }
  }
  draw(dt) {
    const { a, b } = this, k = a.c; a.t += dt; b.t += dt; a.shake = Math.max(0, Math.max(a.shake, b.shake) - dt * 14); b.shake = 0;
    const both = f => { f(a); k.save(); k.translate(W, 0); k.scale(-1, 1); f(b); k.restore(); };
    k.imageSmoothingEnabled = false; k.setTransform(1, 0, 0, 1, 0, a.top); a.scene.back(k, dt, STAGE, 0);
    if (a.shake > 0 && !matchMedia('(prefers-reduced-motion: reduce)').matches) k.translate((Math.random() * a.shake - a.shake / 2) | 0, (Math.random() * a.shake - a.shake / 2) | 0);
    k.translate(a.ox, 0); both(v => v.ultBack(k, dt)); both(v => { for (const u of v.g.units.slice().sort((p, q) => p.y - q.y)) v.hero(u); }); both(v => { v.shots(); v.effects(dt); });
    k.translate(-a.ox, 0); a.scene.front(k, 0); k.translate(a.ox, 0); a.lens(k, dt, b); a.popups(dt); k.setTransform(1, 0, 0, 1, 0, a.top);
  }
}

window.ArenaUI = function (ui) {
  const { $, ico, show, open, sheet, toast, portrait, rim, elem, stars, esc, SND, dlg } = ui, me = () => ui.game(), coin = '<i class="coin ac"></i>';
  const int = v => Number.isFinite(v) ? Math.floor(v) : 0, peerOf = p => Object.assign(ui.cleanPeer(p), { arena: { sub: `ชนะ ${int(p.win)} แพ้ ${int(p.lose)}`, right: badge(int(p.pts)) + fmt(int(p.pts)) } }); // แถวอันดับจากเซิร์ฟเวอร์ (หน้าอันดับใน ui.js ใช้ด้วย)
  const badge = pts => { const t = Core.arenaTier(pts); return `<span class="atier ${t.id}">${ico('arena')}${t.name}</span>`; };
  let foes = [], log = [], rank = null, at = 0, loading = false, busy = false, pick = -1, team = null, live = null, who = null;
  const canPlay = () => me().arenaOpen() && !busy, teamNo = () => (me().s.teams[team] || []).length ? team : me().s.teamNo;
  // เติมคู่ซ้อมให้ครบ A.foes คน ไล่จากง่ายไปยาก
  // list = [[seed, คะแนน], ...] จากเซิร์ฟเวอร์ (สู้ได้เฉพาะตัวที่เซิร์ฟเวอร์เสนอ)  ไม่มีเซิร์ฟเวอร์ = สุ่มเอง
  function fill(real, list) {
    const p = me().arenaBox().pts, l = (Array.isArray(list) ? list.filter(q => Array.isArray(q) && q.length === 2 && q.every(v => Number.isInteger(v) && v >= 0)) : A.bots.map(d => [Math.floor(Math.random() * 1e9), Math.max(A.floor, p + d)])).slice(0, A.foes - real.length); foes = [...real, ...l.map(([seed, pts]) => bot(pts, seed))].sort((a, b) => a.pts - b.pts); foes.forEach(f => { f.pow = power(f); });
  }
  async function load(fresh) {
    if (!me().arenaOpen() || loading) return; const g = me(); if (who !== g) { who = g; foes = []; log = []; rank = null; at = 0; }
    if (!fresh && Date.now() - at < 6e4) return; loading = true; let r = null; try { await settle(g); r = await Member.arena('', { lite: true }); } finally { loading = false; } if (me() !== g) return load(true); at = Date.now();
    if (r && r.error) toast(r.error); const a = g.arenaBox();
    if (r && !r.error) { // คะแนนและสิทธิ์ยึดตามเซิร์ฟเวอร์
      g.arenaSync(r); rank = r.rank ? int(r.rank) : null;
      log = (Array.isArray(r.log) ? r.log : []).slice(0, 10).map(l => ({ name: Core.cleanName(l.name) || ui.NONAME, def: l.def === true, win: l.win === true, delta: int(l.delta) }));
      fill((Array.isArray(r.foes) ? r.foes : []).map(cleanSnap).filter(Boolean).slice(0, A.foes), Array.isArray(r.bots) ? r.bots : []); ui.store();
    } else { rank = null; log = a.log.map(([name, win, delta]) => ({ name: name || ui.NONAME, win, delta })); fill([]); }
    if (ui.tab() === 'arena') ui.redraw();
  }
  const faces = (s, own) => `<span class="afaces">${s.team.map(id => `<span class="af"><span class="tile">${portrait(id, ui.formOf(s.heroes[id].star))}${rim(id, 1)}${elem(id)}</span>${stars(s.heroes[id].star)}${own ? `<small>${H[id].name}</small>` : ''}</span>`).join('')}</span>`;
  const left0 = () => { const t = Core.weekWait(Core.clock()), d = Math.floor(t / 86400), h = Math.floor(t % 86400 / 3600); return d ? `${d} วัน ${h} ชั่วโมง` : h ? `${h} ชั่วโมง` : 'ไม่ถึง 1 ชั่วโมง'; }; // เวลาที่เหลือของสัปดาห์
  const gems = n => `<span><i class="gem"></i>${fmt(n)}</span>`, coins = n => `<span>${coin}${fmt(n)}</span>`, won1 = () => { const a = me().arenaBox(); return a.won === a.day; };
  // รางวัลอารีน่า: จบสัปดาห์ ถึงขั้นครั้งแรก และชนะครั้งแรกของวัน
  let pTab = 'week';
  function prizeShow(t = pTab) {
    pTab = t; const g = me(), a = g.arenaBox(), now = Core.arenaTier(a.pts), ready = g.firstReady(), desc = A.tiers.map((q, i) => [q, i]).reverse();
    const row = (q, on, r) => `<div class="apz ${on ? 'on' : ''}"><div>${badge(q.from)}<small>${q.from ? fmt(q.from) + ' ขึ้นไป' : 'เริ่มต้น'}</small></div>${r}</div>`;
    show('แนะนำรางวัล', `<div class="seg wide" role="group" aria-label="ประเภทรางวัล">${[['week', 'จบสัปดาห์'], ['first', 'ถึงขั้นครั้งแรก'], ['day', 'รายวัน']].map(([k, n]) => `<button data-aprize="${k}" class="${k === 'first' && ready.length ? 'dot' : ''}" aria-pressed="${k === t}">${n}</button>`).join('')}</div>
      ${t === 'week' ? desc.map(([q]) => row(q, q === now, `<span class="qp">${gems(q.gems)}${coins(q.coin)}</span>`)).join('') + `<p class="note">นับขั้นตอนจบสัปดาห์ เหลืออีก ${left0()} ต้องสู้อย่างน้อย 1 ครั้ง</p>`
      : t === 'first' ? desc.filter(([q]) => q.first).map(([q, i]) => row(q, ready.includes(q), `<span class="qp">${i < a.first ? 'รับแล้ว' : gems(q.first)}</span>`)).join('') + '<p class="note">รับได้ขั้นละครั้ง</p>'
      : `<div class="apz ${won1() ? '' : 'on'}"><div><b>ชนะครั้งแรกของวัน</b><small>${won1() ? 'วันนี้รับแล้ว' : 'ได้ทันทีเมื่อชนะ'}</small></div><span class="qp">${ui.prizeRow(g.prize(A.win1))}</span></div><div class="apz"><div><b>ชนะทุกครั้ง</b></div><span class="qp">${gems(A.win.gems)}${coins(A.win.coin)}</span></div><div class="apz"><div><b>แพ้</b></div><span class="qp">${gems(A.lose.gems)}${coins(A.lose.coin)}</span></div>`}
      <div class="go">${t === 'first' && ready.length ? `<button class="btn gold" data-act="firstGet">รับ <i class="gem"></i> ${ready.reduce((s, q) => s + q.first, 0)}</button>` : ui.OK('ปิด')}</div>`);
  }
  const gain = f => `+${Core.arenaDelta(me().s.arena.pts, f.pts, true)}`;
  // เวลาที่จะได้สิทธิ์คืน และวาดหน้าใหม่เมื่อได้คืนแล้ว (ui.js เรียกเรื่อยๆ)
  const waitText = () => { const t = me().arenaWait(); return t ? `+1 ใน ${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}` : 'เต็มแล้ว'; };
  let leftWas = -1;
  function tick() { const e = $('aWait'); if (!e) return; const n = me().arenaLeft(), t = waitText(); if (n !== leftWas && !dlg.open) return ui.redraw(); if (e.textContent !== t) e.textContent = t; }
  function panel() {
    const g = me(); if (!g.arenaOpen()) return sheet('อารีน่า', `<div class="dglock">${ico('lock')}<p>ผ่านด่าน ${Core.stageName(A.need)} เพื่อเปิดอารีน่า<br>สู้กับทีมที่ผู้เล่นคนอื่นตั้งรับไว้</p></div>`, ui.mapSeg());
    const a = g.arenaBox(), left = g.arenaLeft(), next = A.tiers.find(t => t.from > a.pts); leftWas = left;
    return sheet('อารีน่า', `<div class="ahead"><div>${badge(a.pts)}<b class="apts">${fmt(a.pts)} <small>คะแนน</small></b></div><p>${rank ? `อันดับ <b>${rank}</b> · ` : ''}ชนะ ${a.win} แพ้ ${a.lose} สัปดาห์นี้<br>${next ? `อีก ${next.from - a.pts} คะแนนถึง${next.name}` : 'อยู่ขั้นสูงสุดแล้ว'}</p></div>
      <button class="asea ${g.firstReady().length ? 'dot' : ''}" data-act="arenaPrize"><span><b>รางวัลจบสัปดาห์</b><span class="qp">${gems(Core.arenaTier(a.pts).gems)}${coins(Core.arenaTier(a.pts).coin)}</span><small>เหลือ ${left0()}</small></span><span><b>ชนะครั้งแรกวันนี้</b><span class="qp">${ui.prizeRow(g.prize(A.win1))}</span><small>${won1() ? 'รับแล้ว' : 'ยังไม่ได้รับ'}</small></span></button>
      <div class="abtns"><button class="plain mini" data-act="arenaDef">${ico('def')}ทีมตั้งรับ</button><button class="plain mini" data-act="arenaRank">${ico('arena')}อันดับ</button><button class="plain mini" data-act="arenaShop">${coin}ร้าน</button><button class="plain mini" data-act="arenaHelp">${ico('info')}กติกา</button></div>
      <h3 class="ghead">เลือกคู่ต่อสู้<button class="plain mini" data-act="arenaNew" ${loading || !foes.length ? 'disabled' : ''}>${ico('auto')}เปลี่ยนคู่</button></h3>
      ${foes.length ? foes.map((f, i) => `<div class="afoe apick"><div class="row"><b>${esc(f.name || ui.NONAME)}${f.bot ? '<small class="abot">คู่ซ้อม</small>' : ''}</b><span>${badge(f.pts)}${fmt(f.pts)}</span></div>${faces(f)}<div class="row"><span class="pw">${ico('battle')}พลัง <b>${fmt(f.pow)}</b></span><button class="btn red" data-foe="${i}" ${left ? '' : 'disabled'}>สู้<small>ชนะ ${gain(f)} คะแนน</small></button></div></div>`).join('') : '<p class="note">กำลังหาคู่...</p>'}
      ${left ? '' : `<p class="note"><b>สิทธิ์หมดแล้ว ได้คืนชั่วโมงละ 1 ครั้ง</b></p>`}
      ${log.length ? `<h3 class="ghead">ประวัติล่าสุด</h3>${log.map(l => `<div class="alog ${l.win ? 'w' : ''}"><b>${l.def ? (l.win ? 'กันได้' : 'กันไม่ได้') : l.win ? 'ชนะ' : 'แพ้'}</b><span>${l.def ? 'ถูกบุกโดย ' : ''}${esc(l.name)}</span><em>${l.delta >= 0 ? '+' : ''}${l.delta}</em></div>`).join('')}` : ''}`,
    ui.mapSeg() + `<div class="row"><span class="keys">${ico('battle')}<b>${left}/${A.cap}</b> <small id="aWait">${waitText()}</small></span><span class="keys">${coin}<b>${fmt(a.coin)}</b></span></div>`);
  }
  // ก่อนสู้: เลือกทีมและเทียบพลัง (อารีน่าทุกคนเลเวลเท่ากัน พลังจึงไม่เท่าหน้าอื่น)
  function prep(i) {
    const f = pal || foes[i], g = me(); if (!f) return; if (!pal) pick = i; const no = teamNo(), mine = snapOf(g.s, g.s.teams[no]), pow = power(mine);
    show('เตรียมสู้', `<div class="aprep"><div class="row"><b>ทีมของคุณ</b><span class="pw">${ico('battle')}<b class="${pow >= f.pow ? 'good' : 'low'}">${fmt(pow)}</b></span></div>
      <div class="seg wide tnos" role="group" aria-label="เลือกทีม">${g.s.teams.map((t, k) => `<button data-ateam="${k}" aria-pressed="${k === no}" ${t.length ? '' : 'disabled'}>ทีม ${k + 1}${t.length ? '' : '<small>ว่าง</small>'}</button>`).join('')}</div>${faces(mine, 1)}
      <div class="avs">VS</div><div class="row"><b>${esc(f.name || ui.NONAME)}</b><span class="pw">${ico('battle')}<b>${fmt(f.pow)}</b></span></div>${faces(f, 1)}
      <p class="note">ทุกคนเลเวลเท่ากันในอารีน่า วัดกันที่ดาว รูน ธาตุ และการจัดทีม อัลติออกเอง${pal ? ' <b>ประลองกับเพื่อนไม่เสียสิทธิ์อารีน่า ไม่มีคะแนนและรางวัล</b>' : ''}</p></div>
      ${pal ? '<div class="go two"><button class="btn quiet" data-act="friends">กลับ</button><button class="btn red" data-act="arenaGo">ประลอง</button></div>' : `<div class="go"><button class="btn red" data-act="arenaGo" ${g.arenaLeft() ? '' : 'disabled'}>เข้าสู้<small>เหลือ ${g.arenaLeft()} ครั้ง</small></button></div>`}`);
  }
  // ประลองกับทีมตั้งรับของเพื่อน (ผู้ใช้ให้เพิ่ม 2026-12-28): สู้ได้ไม่จำกัด ไม่แตะเซฟ คะแนน หรือสิทธิ์อารีน่า จึงคิดผลในเครื่องได้  ห้ามใส่รางวัลโดยไม่ย้ายไปคิดบนเซิร์ฟเวอร์
  let pal = null; // ทีมของเพื่อนที่กำลังประลอง  null = อารีน่าปกติ
  async function palDuel(code, name) {
    if (busy || live) return; busy = true; show('เตรียมสู้', '<p class="note" id="palMsg">กำลังโหลดทีมของเพื่อน...</p>'); let r; try { r = await Member.friend('duel', { code }); } finally { busy = false; }
    if (!dlg.open || !$('palMsg')) return; const f = r && !r.error && cleanSnap(r.foe); // ปิดหน้าต่างไประหว่างรอ
    if (!f) return show('เตรียมสู้', `<p class="note">${esc(r && r.error || (r ? 'เพื่อนคนนี้ยังไม่มีทีมตั้งรับ' : 'ติดต่อเซิร์ฟเวอร์ไม่ได้ ลองใหม่อีกครั้ง'))}</p><div class="go"><button class="btn gold" data-act="friends">กลับ</button></div>`);
    f.name = f.name || name; f.pow = power(f); pal = f; prep();
  }
  function palGo() { const g = me(), mine = snapOf(g.s, g.s.teams[teamNo()]), seed = Math.floor(Math.random() * 2e9); if (!live && mine.team.length) stage(mine, pal, seed, { pal: true, win: new Arena(mine, pal, seed).run() }); }
  // มีเซิร์ฟเวอร์: เซิร์ฟเวอร์คิดผลเอง (กันโกง) เครื่องนี้ได้ทีม seed และผลมาเล่นภาพ  ผลและคะแนนยึดตามเซิร์ฟเวอร์เสมอ แม้ภาพในเบราว์เซอร์นี้คิดทศนิยมต่างไป
  // ไม่มีเซิร์ฟเวอร์: คิดเองกับคู่ซ้อม  ทั้งสองแบบบันทึกผลก่อนแล้วค่อยเล่นภาพ ปิดเกมกลางคันผลไม่หาย
  let pend = null; // ส่งไปแล้วแต่ยังไม่รู้ผล (เน็ตหลุด) ถามใหม่ด้วยรหัสเดิมตอน load()
  const book = (g, name, pts, r) => { const o = g.arenaDone(name, r.win === true, pts, int(r.delta)); g.s.arena.pts = Math.max(A.floor, int(r.pts)); ui.store(); return o; };
  async function settle(g) {
    const p = pend; if (!p) return; if (p.g !== g) { pend = null; return; } const r = await Member.duel(p.body); if (!r || pend !== p) return; pend = null;
    if (!r.error && me() === g) { const o = book(g, p.name, p.pts, r); if (o) toast(`อารีน่า: ${o.win ? 'ชนะ' : 'แพ้'} ${p.name} ${o.delta >= 0 ? '+' : ''}${o.delta} คะแนน`); }
  }
  async function go() {
    if (pal) return palGo();
    const f = foes[pick], g = me(); if (!f || !canPlay() || !g.arenaLeft()) return; busy = true; const mine = snapOf(g.s, g.s.teams[teamNo()]), name = f.name || ui.NONAME, b = dlg.querySelector('[data-act=arenaGo]'), stop = t => { toast(t); dlg.close(); load(true); }; if (b) b.disabled = true;
    try {
      if (!f.id && !Member.judged) { // คู่ซ้อมในเครื่อง
        const seed = Math.floor(Math.random() * 2e9), out = g.arenaDone(name, new Arena(mine, f, seed).run(), f.pts); if (!out) return; ui.store(); foes = foes.filter(x => x !== f); return stage(mine, f, seed, out);
      }
      const t = Date.now(); await settle(g); if (pend) return stop('ติดต่อเซิร์ฟเวอร์ไม่ได้ ลองใหม่อีกครั้ง'); if (me() === g) await ui.sync(); if (me() !== g) return; if (Member.savedAt < t) return stop('ติดต่อเซิร์ฟเวอร์ไม่ได้ ลองใหม่อีกครั้ง'); // ทีมและรูนล่าสุดต้องถึงเซิร์ฟเวอร์ก่อน
      const body = { key: crypto.randomUUID(), foe: f.id || null, bot: f.id ? null : f.seed, team: mine.team };
      const r = await Member.duel(body) || await Member.duel(body); if (me() !== g) return;
      if (!r) { pend = { g, body, name, pts: f.pts }; return stop('ติดต่อเซิร์ฟเวอร์ไม่ได้ ถ้าสู้ไปแล้วผลจะตามมาเอง'); } if (r.error) return stop(r.error);
      const out = book(g, name, f.pts, r), A1 = cleanSnap(r.me), B1 = cleanSnap(r.foe); if (!out) return stop(`อารีน่า: ${r.win ? 'ชนะ' : 'แพ้'} ${name}`);
      foes = foes.filter(x => x !== f); if (!A1 || !B1) return stop(`อารีน่า: ${out.win ? 'ชนะ' : 'แพ้'} ${name}`); // ผลที่ตามมาทีหลังไม่มีภาพ
      stage(A1, B1, r.seed, out);
    } finally { busy = false; }
  }
  const side = (s, c) => `<div class="aside ${c}"><b>${esc(s.name || ui.NONAME)}</b><span class="ahp"><i></i></span><span class="aicons">${s.team.map(id => `<span class="ppic">${portrait(id, ui.formOf(s.heroes[id].star))}</span>`).join('')}</span>${meterHtml(s)}</div>`;
  // แผง DPS เล็กใต้รูปของแต่ละฝั่ง (ผู้ใช้ให้เพิ่ม 2026-12-28): แดง = Dmg น้ำเงิน = Tank เขียว = Heal  ตัวเลขจาก meterSum() ของฝั่งนั้น
  const METER = [['o', 'Dmg'], ['i', 'Tank'], ['h', 'Heal']];
  const meterHtml = s => `<div class="adps"><p>DPS <b></b></p>${s.team.map(id => `<div class="adr"><span class="ppic">${portrait(id, ui.formOf(s.heroes[id].star))}</span><div>${METER.map(([c, n]) => `<span class="${c}"><em>${n}</em><i><i></i></i><b></b></span>`).join('')}</div></div>`).join('')}</div>`;
  const meterEls = () => [...dlg.querySelectorAll('.adps')].map(e => ({ all: e.querySelector('p b'), rows: [...e.querySelectorAll('.adr')].map(r => ({ el: r, bars: [...r.querySelectorAll('.o,.i,.h')].map(x => ({ el: x, bar: x.querySelector('i>i'), num: x.querySelector('b') })) })) }));
  function meterDraw({ fight, meters }) {
    [fight.me, fight.foe].forEach((s, i) => {
      const o = s.meterSum(), q = meters[i], max = k => Math.max(1e-9, ...o.rows.map(r => r[k])), top = { out: max('out'), in: max('in'), heal: max('heal') }; q.all.textContent = fmt(big(o.dps)) + '/วิ';
      s.units.forEach((u, j) => { const r = o.rows.find(w => w.id === u.id); q.rows[j].el.classList.toggle('down', u.dead); [['out', r.dps], ['in', r.in], ['heal', r.heal]].forEach(([k, v], n) => { const e = q.rows[j].bars[n]; e.bar.style.transform = `scaleX(${r[k] / top[k]})`; const best = r[k] >= 1 && r[k] === top[k]; e.el.classList.toggle('best', best); if (!n) q.rows[j].el.classList.toggle('mvp', best); e.num.textContent = fmt(big(v)); }); });
    });
  }
  function stage(mine, f, seed, out) {
    open(`<div class="arena">${side(mine, 'l')}<span class="atime" id="aTime"></span>${side(f, 'r')}<div class="afield"><canvas width="480" height="330" role="img" aria-label="ทีมของคุณสู้กับทีม ${esc(f.name)}"></canvas></div><div class="abar"><button class="btn quiet" data-act="arenaFast">เร็ว x${me().pace()}</button><button class="btn gold" data-act="arenaSkip">ข้ามไปดูผล</button></div></div>`, true);
    const fight = new Arena(mine, f, seed), cv = dlg.querySelector('canvas'); live = { fight, cv, view: new ArenaView(cv, fight), f, out, end: 0, hp: [...dlg.querySelectorAll('.ahp i')], faces: [...dlg.querySelectorAll('.aicons')].map(e => [...e.children]), mt: 0, meters: meterEls() }; fit(); meterDraw(live);
  }
  function fit() { if (!live) return; const b = live.cv.parentNode, w = b.clientWidth, h = b.clientHeight; if (!w || !h) return; if (ui.land.matches) { const [top, W, z] = ui.wide(w, h); live.view.resize(top, W); live.cv.style.width = W * z + 'px'; return; }
    const cw = Math.min(w, h * 480 / 330); live.view.resize(Math.max(60, Math.min(900, Math.ceil(h / cw * 480) - 270))); live.cv.style.width = cw + 'px'; }
  addEventListener('resize', fit);
  // เรียกทุกเฟรมจาก step() ใน ui.js เมื่อเห็นจออยู่
  function frame(real) {
    if (!live) return; if (!live.cv.isConnected || !dlg.open) return result(); const { fight, view, hp } = live, dt = Math.min(real, .1) * me().pace();
    fight.tick(dt); for (const s of [fight.me, fight.foe]) for (const e of s.ev) if (SND[e.type]) SND[e.type](e, me().pace()); view.events(); view.draw(dt);
    [fight.me, fight.foe].forEach((s, i) => { hp[i].style.transform = `scaleX(${s.hpPart()})`; s.units.forEach((u, j) => live.faces[i][j].classList.toggle('down', u.dead)); });
    const t = String(Math.max(0, Math.ceil(A.limit - fight.t))); if ($('aTime').textContent !== t) $('aTime').textContent = t; $('aTime').classList.toggle('rage', fight.t > A.rage);
    if ((live.mt -= real) <= 0) { live.mt = .25; meterDraw(live); }
    if (fight.result && (live.end += real) > 1.1) result();
  }
  function result() {
    if (!live) return; const { out, f, cv, fight } = live, other = dlg.open && !cv.isConnected; live = null; const a = me().s.arena; if (!out.pal) { load(true); ui.redraw(); } if (other) return toast(`${out.pal ? 'ประลอง' : 'อารีน่า'}: ${out.win ? 'ชนะ' : 'แพ้'} ${f.name}`); // มีหน้าต่างอื่นขึ้นแทน ห้ามทับ
    fight.run(); // กดข้าม = คิดส่วนที่เหลือให้จบก่อน สรุป DPS จะได้ครบทั้งไฟต์
    if (out.win) SND.win(); else SND.lose(); show(out.win ? 'ชนะ!' : 'แพ้', `<div class="ares ${out.win ? 'w' : ''}">${ico('arena')}${out.pal ? `<b>ประลองกับ ${esc(f.name || ui.NONAME)}</b>` : `<b>${out.delta >= 0 ? '+' : ''}${out.delta} คะแนน</b><p>${badge(a.pts)} ${fmt(a.pts)} คะแนน</p><p><i class="gem"></i> เพชร +${out.gems}</p><p>${coin} เหรียญอารีน่า +${out.coin} (มี ${fmt(a.coin)})</p>`}${out.first ? `<p>ชนะครั้งแรกของวัน <span class="qp">${ui.prizeRow(out.first)}</span></p>` : ''}${out.win ? '' : '<p class="note">ลองสลับธาตุให้ได้เปรียบ เปลี่ยนคนยืนหน้า หรือใส่รูนให้ครบชุด</p>'}</div><div class="asum"><p>สรุปการต่อสู้ ${Math.round(fight.t)} วินาที<small>MVP = Dmg มากสุดในทีม แถบสว่าง = มากสุดในทีมด้านนั้น</small></p>${[fight.me.snap, fight.foe.snap].map((s, i) => `<div class="${i ? 'r' : ''}"><b>${esc(s.name || ui.NONAME)}</b>${meterHtml(s)}</div>`).join('')}</div>${out.pal ? '<div class="go two"><button class="btn quiet" data-act="friends">กลับ</button><button class="btn red" data-act="arenaPal">ประลองอีก</button></div>' : `<div class="go">${ui.OK('ตกลง')}</div>`}`); meterDraw({ fight, meters: meterEls() });
  }
  // อันดับโหลดเมื่อเปิดดูเท่านั้น (ผู้ใช้ให้ลดข้อมูลหน้าอารีน่า 2027-01-02) ใช้ของที่จำไว้ 60 วินาทีร่วมกับหน้าอันดับผู้เล่น แต่ไม่เก่ากว่าหน้าอารีน่า (เพิ่งสู้จบต้องเห็นคะแนนใหม่)
  async function rankShow() {
    const page = html => show('อันดับสัปดาห์นี้', `${html}<button class="btn blue" data-act="arenaPrize">ดูรางวัลจบสัปดาห์</button>${ui.OK('ปิด')}`);
    if (!Member.judged) return page('<p class="note">เข้าบัญชีก่อน จึงจะเห็นอันดับผู้เล่น ตอนนี้สู้กับคู่ซ้อมได้</p>');
    page('<p class="note" id="aRankMsg">กำลังโหลด...</p>'); const l = await ui.ranks(at); if (!dlg.open || !$('aRankMsg')) return; // ปิดหรือเปิดหน้าอื่นไประหว่างรอ
    const draw = () => { ui.peerList(draw); page(!l ? '<p class="note">ดึงรายชื่อไม่ได้ ลองใหม่อีกครั้ง</p>' : l.length ? '<p class="note">แตะชื่อเพื่อดูทีมตั้งรับ</p>' + l.slice(0, 50).map((p, i) => `<button class="prow ${p.me ? 'me1' : ''}" data-peer="${ui.peerAt(p)}"><em>${i + 1}</em>${ui.facePic(p)}<div><b>${esc(p.name)}${p.me ? ' (คุณ)' : ''}</b><small>${p.arena.sub}</small></div><span class="pst">${p.arena.right}</span>${ico('next')}</button>`).join('') : '<p class="note">สัปดาห์นี้ยังไม่มีใครสู้ มาเป็นคนแรกกัน</p>'); }; draw();
  }
  function shop(msg = '') {
    const g = me(), a = g.arenaBox(), pic = { rune: `<img class="mat rany" src="assets/rune_any.png" alt="">`, soul: '<img src="assets/mat_soul.png" alt="">', keys: ico('key'), stone: ico('stone'), gold: '<i class="coin"></i>' };
    show('ร้านอารีน่า', `${msg ? `<p class="rmsg got" role="status">${msg}</p>` : ''}<div class="row"><span>ซื้อได้จำกัดต่อสัปดาห์<small class="ahow">เหรียญได้จากการสู้และรางวัลจบสัปดาห์</small></span><span class="keys">${coin}<b>${fmt(a.coin)}</b></span></div>${Object.entries(A.shop).map(([k, q]) => `<div class="qrow ashop"><span class="aimg">${pic[k]}</span><div>${q.name}<small>เหลือ ${q.max - (a.buy[k] || 0)}/${q.max} ครั้ง</small></div><button class="btn gold" data-abuy="${k}" ${g.arenaCan(k) ? '' : 'disabled'}>${(a.buy[k] || 0) < q.max ? `${coin} ${q.cost}` : 'หมดแล้ว'}</button></div>`).join('')}`);
  }
  // รูนที่แลกได้โชว์ออปชันในหน้าต่างแยก (runeGot ใน ui.js) ของอื่นบอกในกล่องบนสุดของร้าน
  function buy(k) {
    const o = me().arenaBuy(k); if (!o) return; if (o.full) return shop('<span class="bad">คลังรูนเต็ม แยกรูนก่อน ยังไม่เสียเหรียญ</span>');
    ui.store(); SND.gift(); ui.redraw(); if (o.rune) return ui.runeGot(o.rune, 'arenaShop', 'กลับร้าน'); shop(`<span class="ok">แลกแล้ว ได้${o.gold ? `ทอง ${fmt(o.gold)}` : A.shop[k].name}</span>`);
  }
  function defend() {
    const g = me(), cur = g.arenaTeam().join(); const same = g.s.teams.findIndex(t => t.join() === cur);
    show('ทีมตั้งรับ', `<p class="note">ทีมนี้สู้แทนคุณตอนคนอื่นมาบุก กันได้ +5 คะแนน กันไม่ได้ -5 คะแนน</p>${faces(snapOf(g.s, g.arenaTeam()), 1)}<h3 class="shead">เปลี่ยนเป็น</h3>${g.s.teams.map((t, i) => t.length ? `<div class="adef">${faces(snapOf(g.s, t))}<button class="btn ${i === same ? 'quiet' : 'gold'}" data-adef="${i}" ${i === same ? 'disabled' : ''}>${i === same ? 'ใช้อยู่' : 'ใช้ทีม ' + (i + 1)}</button></div>` : '').join('')}<p class="note">จัดทีม 1-3 ได้ที่ปุ่มจัดทีมในหน้าผจญภัย</p>`);
  }
  const help = () => show('กติกาอารีน่า', `<ul class="ahelp"><li>สู้กับทีมตั้งรับของผู้เล่นอื่น สะสมสิทธิ์ได้ ${A.cap} ครั้ง คืนชั่วโมงละ 1 ครั้ง แม้ปิดเกม</li><li>ทุกคนเลเวลเท่ากัน ไม่นับสมบัติ นับดาว รูน ธาตุ และโบนัสทีม</li><li>ชีวิตในอารีน่า x${A.hp} อัลติออกเองทั้งสองฝั่ง</li><li>หลัง ${A.rage} วินาที ดาเมจเพิ่มขึ้นเรื่อยๆ ครบ ${A.limit} วินาทีฝ่ายรับชนะ</li><li>ชนะได้ ${A.win.gems} เพชร ${A.win.coin} เหรียญ แพ้ได้ ${A.lose.gems} เพชร ${A.lose.coin} เหรียญ</li><li>ชนะคนคะแนนสูงกว่าได้คะแนนมากกว่า</li><li>เริ่มสัปดาห์ใหม่ทุกวันจันทร์ รับเพชรและเหรียญตามขั้น (ต้องสู้อย่างน้อย 1 ครั้ง) แล้วคะแนนขยับกลับเข้าหา ${A.pts} ครึ่งทาง</li><li>คู่ซ้อมคือทีมที่เกมจัดให้ เมื่อผู้เล่นจริงไม่พอ</li></ul>${ui.OK('เข้าใจแล้ว')}`);
  return {
    panel, load, frame, get on() { return !!live; },
    // รางวัลจบสัปดาห์: เรียกจาก refresh()
    weekly() { const g = me(); if (!g.arenaOpen()) return; g.arenaBox(); const w = g.arenaWon; if (!w || dlg.open) return; g.arenaWon = null; ui.store(); SND.gift(); at = 0; show('จบสัปดาห์อารีน่า', `<div class="ares w">${ico('arena')}<b>ขั้น${w.tier}</b><p><i class="gem"></i> เพชร +${fmt(w.gems)}</p><p>${coin} เหรียญอารีน่า +${fmt(w.coin)}</p></div>${ui.OK('รับรางวัล')}`); },
    peerOf, palDuel, act: { arenaGo: go, arenaPal: () => prep(), arenaRank: rankShow, arenaPrize: () => prizeShow(), arenaShop: () => shop(), arenaDef: defend, arenaHelp: help, arenaNew: () => { foes = []; load(true); ui.redraw(); }, arenaSkip: () => result(), arenaFast(b) { b.textContent = 'เร็ว x' + me().nextSpeed(); } },
    tick,
    click(d) { if (d.foe) { pal = null; prep(+d.foe); } else if (d.aprize) prizeShow(d.aprize); else if (d.ateam) { team = +d.ateam; prep(pick); } else if (d.abuy) buy(d.abuy); else if (d.adef) { if (me().setArenaTeam(me().s.teams[+d.adef])) { ui.store(); ui.sync(); SND.ok(); defend(); } } else return false; return true; },
  };
};
})();
