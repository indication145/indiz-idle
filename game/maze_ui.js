// หน้าจอเขาวงกตรายสัปดาห์: แผนที่ เลือกทีม ห้องต่างๆ พร และสรุปรอบ  กติกาและการสุ่มอยู่ใน core.js (DATA.maze, game.maze*)
// ui.js เรียก MazeUI(ตัวช่วย) ครั้งเดียว ใช้ panel() click(d) back(e)  ปุ่มในหน้านี้ใช้ data-mz="คำสั่ง:ค่า"
(function () {
'use strict';
const { DATA, fmt } = Core, M = DATA.maze, H = DATA.heroes, pc = v => Math.round(v * 1000) / 10 + '%';
// ชนิดห้อง: ชื่อ ไอคอน และคำบอกใต้ชื่อ
const ROOM = {
  fight:  { name: 'ห้องสู้', icon: 'battle', text: 'ชนะแล้วเลือกพรได้ 1 อย่าง' },
  elite:  { name: 'ตัวแกร่ง', icon: 'battle', text: 'ชนะแล้วเลือกพรหายากได้ 1 อย่าง' },
  boss:   { name: 'บอสประจำชั้น', icon: 'battle', text: 'ชนะแล้วผ่านชั้นนี้ ทีมได้พัก และเลือกพรหายากได้ 1 อย่าง' },
  spring: { name: 'น้ำพุศักดิ์สิทธิ์', icon: 'water', text: 'ฟื้นเลือดทั้งทีม หรือชุบคนที่ล้ม 1 คน' },
  chest:  { name: 'หีบสมบัติ', icon: 'bag', text: 'เลือกเหรียญ หรือพร 1 อย่าง' },
  shop:   { name: 'พ่อค้าเร่', icon: 'ticket', text: 'ใช้เหรียญซื้อพรและยา' },
  quiz:   { name: 'ห้องปริศนา', icon: '', text: 'เสี่ยงดวง เข้าไปแล้วถึงรู้' },
};
const QUIZ = {
  altar:  { name: 'แท่นบูชาเลือด', text: `ทุกคนเสียเลือด ${pc(M.quiz.blood)} (ไม่ถึงล้ม) แลกพรหายาก 1 อย่าง`, yes: 'ถวายเลือด' },
  dice:   { name: 'ลูกเต๋าเทพี', text: `วางเหรียญ ${M.quiz.bet} ชนะได้ ${M.quiz.win} โอกาสครึ่งต่อครึ่ง`, yes: 'ทอยเลย' },
  statue: { name: 'รูปปั้นเงียบงัน', text: `อธิษฐานให้ทีมฟื้นเลือด ${pc(M.quiz.pray)} หรือหยิบเหรียญ ${M.coin.statue} ที่คนอื่นถวายไว้`, yes: 'อธิษฐาน', no: 'หยิบเหรียญ' },
  curse:  { name: 'ไหต้องสาป', text: `ได้เหรียญ ${M.coin.curse} แต่คนที่เลือดเหลือมากสุดเสียเลือดครึ่งหนึ่ง`, yes: 'เปิดไห' },
};
const LAST = 'บอสชั้นสุดท้าย ชนะแล้วพิชิตเขาวงกต', ALL = M.rows * M.tiers;
const lvDot = n => `<span class="mzl" aria-label="ระดับ ${n}">${[1, 2, 3].map(i => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</span>`;

window.MazeUI = function (ui) {
  const { $, ico, show, sheet, toast, portrait, rim, elem, stars, elk, dlg, store, redraw, openTab, mapSeg, stg, byPower, twice, prizes, prizeBox, gift } = ui, G = () => ui.game(), R = () => G().s.maze.run;
  let pick = [], lvl = 1, sel = [], msg = '';
  const coin = n => `<span class="mzc"><i></i>${n}</span>`, icoOf = q => q.t === 'boss' || q.t === 'elite' ? `<img src="assets/enemies/boss_faces/${DATA.biomes[q.b][q.t === 'boss' ? 'boss' : 'mid']}.png" alt="">` : ROOM[q.t].icon ? ico(ROOM[q.t].icon) : '<b>?</b>';
  const hpBar = v => `<u class="mzh${v <= 0 ? ' dead' : v < .35 ? ' low' : ''}"><s style="transform:scaleX(${v})"></s></u>`;
  const face = (id, a = '') => { const v = R().hp[id]; return `<${a ? 'button' : 'div'} class="mzf${v <= 0 ? ' out' : ''}" ${a}><span class="tile">${portrait(id)}${rim(id, 1)}${elem(id)}</span>${hpBar(v)}<small>${v <= 0 ? 'ล้ม' : Math.ceil(v * 100) + '%'}</small></${a ? 'button' : 'div'}>`; };
  const party = () => `<div class="mzp">${R().squad.map(id => face(id)).join('')}</div>`;
  const boonRow = (o, a) => { const b = M.boons[o.k]; return `<${a ? 'button' : 'div'} class="mzb" ${a || ''}><span class="mzi">${ico(b.icon)}</span><span><b>${b.name}</b><small>${b.god}</small><em>${b.text(pc(b.v[o.lv - 1]))}</em></span>${lvDot(o.lv)}${o.cost ? coin(o.cost) : o.was ? `<i class="mzu">เดิมระดับ ${o.was}</i>` : ''}</${a ? 'button' : 'div'}>`; };
  const head = `<div class="dgb mzban"><span class="ban"><span class="art" style="background-image:url(assets/dungeons/maze.webp)"></span><span class="tag">${M.tiers} ชั้น ${M.floors.length} ระดับ</span><span class="ttl"><b>${M.name}</b><small>ผังใหม่ทุกสัปดาห์</small></span></span></div>`;

  // ---------- หน้าเขาวงกต
  function start() {
    const g = G(), best = g.mazeBox().best, own = g.owned().length, left = g.mazeLeft(), due = g.mazeDue(); lvl = Math.min(lvl, M.floors.length);
    return `<div class="mzlv" role="group" aria-label="เลือกระดับ">${M.floors.map((f, i) => `<button class="mzlb h${i + 1}" data-mz="lv:${i + 1}" aria-pressed="${lvl === i + 1}"><b>${f.name}</b><small>เทียบด่าน <span class="nb">${stg(g.mazeLv(i + 1))}</span></small><em>${best[i + 1] ? `ไกลสุด ${best[i + 1]}/${ALL}` : 'ยังไม่เคยลง'}</em></button>`).join('')}</div>
      <p class="mzt">พาฮีโร่ไป ${M.min}-${M.squad} ตัว ลงสู้ทีละ ${DATA.slots.length} เลือดไม่ฟื้นข้ามห้อง ล้มบอสประจำชั้นแล้วขึ้นชั้นต่อไป มี ${M.tiers} ชั้น</p>
      ${own < M.min ? `<p class="mzt"><b>ต้องมีฮีโร่อย่างน้อย ${M.min} ตัว</b></p>` : `<button class="btn red" data-mz="squad" ${left ? '' : 'disabled'}>เข้าเขาวงกต<small>${left ? `สัปดาห์นี้เหลือ ${left}/${M.runs} รอบ` : `รอบใหม่คืนวันอาทิตย์ ${DATA.resetHour}:00 น.`}</small></button>`}
      <div class="row mzr"><button class="plain mini${due ? ' dot' : ''}" data-mz="prize">${ico('ticket')}รางวัล${due ? ` ${due}` : ''}</button><button class="plain mini" data-mz="help">${ico('info')}กติกา</button></div>`;
  }
  // ตำแหน่งห้อง: แถวจากล่างขึ้นบน (จอนอน ซ้ายไปขวา) ใช้ตัวแปร --r --c ให้ CSS วาง
  const at = (c, n) => n === 1 ? 1 : c;
  function map() {
    const g = G(), r = R(), m = g.mazeMap(), next = g.mazeNext(), row = r.path.length, N = M.rows;
    const lines = flip => m.slice(0, -1).map((l, i) => l.map((_, c) => m[i + 1].map((_, d) => { if (m[i + 1].length > 1 && Math.abs(c - d) > 1) return ''; const X = (k, n) => 18 + at(k, n) * 32, Y = k => 90 - k * 79 / (N - 1), p = [[X(c, l.length), Y(i)], [X(d, m[i + 1].length), Y(i + 1)]].map(([x, y]) => flip ? [8 + (90 - y) / 79 * 84, x] : [x, y]), cls = i + 1 < row && r.path[i] === c && r.path[i + 1] === d ? 'done' : i === row - 1 && r.path[i] === c && next.includes(d) ? 'can' : ''; return `<path class="${cls}" d="M${p[0].join()}L${p[1].join()}"/>`; }).join('')).join('')).join('');
    return `<div class="mzm f${r.fl || 0}${row < 3 ? ' low' : ''}"><svg class="v" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${lines(false)}</svg><svg class="f" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${lines(true)}</svg>${m.map((l, i) => l.map((q, c) => { const can = i === row && next.includes(c), been = r.path[i] === c, gone = i < row && !been; return `<button class="mzn mz-${q.t}${can ? ' can' : ''}${been ? ' been' : ''}${gone || i === row && !can ? ' gone' : ''}${been && i === row - 1 ? ' now' : ''}" style="--r:${i / (N - 1)};--c:${at(c, l.length)}" data-mz="see:${i}.${c}" aria-label="ห้องที่ ${i + 1} ${ROOM[q.t].name}${can ? ' เข้าได้' : been ? ' ผ่านแล้ว' : ''}"><span>${icoOf(q)}</span><small>${q.t === 'boss' ? 'บอส' : { fight: 'สู้', elite: 'ตัวแกร่ง', spring: 'น้ำพุ', chest: 'หีบ', shop: 'พ่อค้า', quiz: 'ปริศนา' }[q.t]}</small></button>`; }).join('')).join('')}</div>`;
  }
  const bar = () => { const r = R(), n = Object.keys(r.boons).length; return `<div class="mzbar"><b class="h${r.f} mzfl">${M.floors[r.f - 1].name}<small>ชั้น ${(r.fl || 0) + 1}/${M.tiers}</small></b>${coin(r.coin)}<button class="plain mini" data-mz="boons">${ico('skill')}พร ${n}</button><button class="plain mini" data-mz="help" aria-label="กติกา">${ico('info')}</button><button class="plain mini warn" data-mz="quit">เลิกรอบนี้</button></div>`; };
  const nowText = () => { const r = R(); return r.end ? '<button class="btn gold" data-mz="end">ดูสรุปรอบนี้</button>' : G().dg ? '<button class="btn red" data-tab="battle">กำลังสู้อยู่ กลับสนามรบ</button>' : r.open ? `<button class="btn gold" data-mz="room">${{ fight: 'สู้ห้องนี้ต่อ', boon: 'เลือกพรที่ค้างอยู่', rare: 'เลือกพรที่ค้างอยู่' }[r.open] || 'กลับเข้าห้อง'}</button>` : G().mazeDue() ? `<button class="plain mini dot mzdue" data-mz="prize">${ico('ticket')}รับรางวัล ${G().mazeDue()} ขั้น</button>` : '<p class="mzt">แตะห้องที่เรืองแสงเพื่อเดินต่อ</p>'; };
  function panel() {
    const g = G(); if (!g.mazeReady()) return sheet('เขาวงกต', `<div class="dglock">${ico('lock')}<p>ผ่านด่าน ${stg(M.need)} เพื่อเปิดเขาวงกต</p></div>`, head);
    return R() ? sheet('เขาวงกต', map(), `${bar()}${party()}<div class="mznow">${nowText()}</div>`) : sheet('เขาวงกต', start(), head);
  }

  // ---------- หน้าต่าง
  function mzHelp() {
    show('กติกาเขาวงกต', `<ul class="mzul"><li>มี ${M.tiers} ชั้น ชั้นละ ${M.rows} ห้อง เลือกทางเองทีละห้อง ห้องสุดท้ายของชั้นคือบอส ชั้นบนยากขึ้น</li><li>ล้มบอสแล้วทีมได้พักก่อนขึ้นชั้น คนที่ไหวฟื้นเลือด ${pc(M.rest.heal)} คนที่ล้มกลับมาด้วยเลือด ${pc(M.rest.rise)} พรและเหรียญติดตัวไปต่อ</li><li>เลือดและคูลดาวน์อัลติติดตัวไปทุกห้อง ห้องต่อไปสลับตัวลงได้</li><li>คำสาปเขาวงกต: รักษาตอนสู้ได้ผล ${pc(M.mend)}</li><li>คนที่ล้มลงสู้ไม่ได้จนกว่าจะชุบ ล้มหมดจบรอบ</li><li>สู้ไม่จบใน ${M.time.fight} วินาที (ตัวแกร่งกับบอส ${M.time.boss}) ทีมที่ลงถือว่าล้ม</li><li>เข้าได้สัปดาห์ละ ${M.runs} รอบ แพ้หรือเลิกกลางทางก็นับ รอบที่ค้างข้ามสัปดาห์นับเป็นรอบแรกของสัปดาห์ใหม่</li><li>พรใช้ได้เฉพาะรอบนี้ ได้ซ้ำระดับเพิ่ม สูงสุด 3</li><li>ความยากคิดจากด่านไกลสุดที่ผ่านตอนเริ่มรอบ</li><li>ออกไปทำอย่างอื่นหรือปิดเกมได้ กลับมาเล่นต่อที่เดิม</li></ul><div class="mzkey">${Object.entries(ROOM).map(([k, o]) => `<div class="mzk mz-${k}"><span>${o.icon ? ico(o.icon) : '<b>?</b>'}</span><p><b>${o.name}</b>${o.text}</p></div>`).join('')}</div><div class="go"><button class="btn gold" data-close>เข้าใจแล้ว</button></div>`);
  }
  function mzSquad(keep) {
    const g = G(), l = byPower(g.owned()); if (!keep) pick = l.slice(0, M.squad); const n = pick.length, y = keep && dlg.querySelector('.paper') ? dlg.querySelector('.paper').scrollTop : 0;
    show(`เลือกทีม ระดับ${M.floors[lvl - 1].name}`, `<p class="mzt">เลือกไว้ <b>${n}/${M.squad}</b> ตัว อย่างน้อย ${M.min} ควรมีตัวรับและตัวรักษาสำรอง</p><div class="picks mzs">${l.map(id => `<button data-mz="pick:${id}" aria-pressed="${pick.includes(id)}"><span class="tile">${portrait(id)}${rim(id, 1)}${elem(id)}</span>${stars(g.s.heroes[id].star)}<small>Lv.${g.s.heroes[id].lv}</small></button>`).join('')}</div><div class="go"><button class="btn red" data-mz="start" ${n < M.min ? 'disabled' : ''}>เข้าเขาวงกต</button></div>`);
    dlg.querySelector('.paper').scrollTop = y;
  }
  const info = (i, c) => G().mazeRoom({ ...R(), row: i, col: c });
  // แตะห้องบนแผนที่: บอกว่ามีอะไร เดินเข้าได้ถ้าติดกับห้องที่อยู่
  function mzSee(i, c) {
    const g = G(), r = R(), q = g.mazeMap()[i][c], o = ROOM[q.t], top = q.t === 'boss' && (r.fl || 0) >= M.tiers - 1, fight = q.t in M.foe, can = i === r.path.length && g.mazeNext().includes(c); if (can && fight) { sel = g.mazeTeam(); return mzTeam(i, c); }
    show(o.name, `<div class="mzsee">${`<span class="mzi big mz-${q.t}">${icoOf(q)}</span>`}<p>${top ? LAST : o.text}</p>${fight ? foes(info(i, c)) : ''}</div>${can ? `<div class="go"><button class="btn gold" data-mz="walk:${c}">เดินเข้าห้อง</button></div>` : `<p class="mzt note">${r.path[i] === c ? 'ผ่านห้องนี้แล้ว' : i < r.path.length ? 'เลยห้องนี้มาแล้ว' : 'ยังเดินไปไม่ถึง'}</p>`}`);
  }
  const foes = o => { const el = [...new Set((o.calm ? o.mons : [o.boss]).map(m => DATA.monEl[m]))]; return `<p class="mzfo">${o.calm ? 'มอนสเตอร์ 2 คลื่น' : `<b>${o.bossName}</b>`} ธาตุ${el.map(elk).join('')} ความยากด่าน ${stg(o.lv)}</p>`; };
  // เตรียมสู้: เลือกคนที่ลง  i c = ห้องที่จะเดินเข้า (ไม่ใส่ = ห้องที่ค้างอยู่)
  function mzTeam(i, c) {
    const g = G(), r = R(), old = i === undefined, h = g.mazeHere(), o = old ? g.mazeRoom(h) : info(i, c), q = ROOM[o.t], pw = sel.length ? g.power(sel) : 0;
    show(q.name, `<div class="mzsee">${o.calm ? '' : `<span class="mzi big mz-${o.t}"><img src="assets/enemies/boss_faces/${o.boss}.png" alt=""></span>`}${foes(o)}<p>${o.last ? LAST : q.text}</p></div><div class="mzbar"><span class="pw">${ico('battle')}พลังทีม <b>${fmt(pw)}</b></span><span>ลงสนาม <b>${sel.length}/${DATA.slots.length}</b></span></div><div class="mzp">${r.squad.map(id => face(id, `data-mz="sel:${id}" aria-pressed="${sel.includes(id)}" aria-label="${H[id].name}" ${r.hp[id] > 0 ? '' : 'disabled'}`)).join('')}</div><div class="go"><button class="btn red" data-mz="${old ? 'fight' : `fight:${c}`}" ${sel.length ? '' : 'disabled'}>เข้าสู้</button></div>`); mzAt = old ? null : [i, c];
  }
  let mzAt = null;
  const done = text => text ? `<p class="rmsg">${text}</p>` : '', fallen = () => R().squad.filter(id => R().hp[id] <= 0);
  const riseRow = (on = true) => fallen().length ? `<div class="mzp rise">${fallen().map(id => face(id, `data-mz="do:rise.${id}" aria-label="ชุบ${H[id].name}" ${on ? '' : 'disabled'}`)).join('')}</div>` : '<p class="mzt note">ยังไม่มีใครล้ม</p>';
  // ห้องที่กำลังอยู่
  function mzRoom() {
    const g = G(), r = R(); if (!r || g.dg) return; if (r.end) return mzEnd(); const t = r.open, m = done(msg); msg = ''; if (!t) { if (dlg.open) dlg.close(); return; } if (t === 'fight') { sel = g.mazeTeam(); return mzTeam(); }
    if (t === 'boon' || t === 'rare') { const l = g.mazeOffer(), up = r.path.length >= M.rows; return show(up ? `ผ่านชั้น ${(r.fl || 0) + 1} แล้ว!` : t === 'rare' ? 'พรหายากจากเทพ' : 'เลือกพรจากเทพ', `${m}${up ? '<p class="mzt">เลือกพรหายาก 1 อย่าง แล้วทีมพักก่อนขึ้นชั้นต่อไป</p>' : ''}<div class="mzbs">${l.map((o, i) => boonRow(o, `data-mz="boon:${i}"`)).join('')}</div><button class="plain mini mzskip" data-mz="boon:-1">ไม่รับพร เอา ${coin(M.coin.pass)}</button>${party()}`); }
    if (t === 'spring') return show(ROOM.spring.name, `${m}<button class="mzb" data-mz="do:heal"><span class="mzi">${ico('water')}</span><span><b>ดื่มน้ำพุ</b><em>คนที่ยังไหวฟื้นเลือด ${pc(M.spring.heal)}</em></span></button><h3 class="mzh3">หรือชุบ 1 คน กลับมาด้วยเลือด ${pc(M.spring.rise)}</h3>${riseRow()}<h3 class="mzh3">ทีมตอนนี้</h3>${party()}`);
    if (t === 'chest') return show(ROOM.chest.name, `${m}<div class="mzbs"><button class="mzb" data-mz="do:coin"><span class="mzi">${ico('bag')}</span><span><b>เหรียญ</b><em>เก็บไว้ใช้กับพ่อค้า</em></span>${coin(M.coin.chest)}</button><button class="mzb" data-mz="do:boon"><span class="mzi">${ico('skill')}</span><span><b>พรจากเทพ</b><em>เลือก 1 จาก 3 อย่าง</em></span></button></div>${party()}`);
    if (t === 'shop') { const S = M.shop, l = g.mazeShop(); return show(ROOM.shop.name, `${m}<div class="mzbar"><span>เหรียญที่มี</span>${coin(r.coin)}</div><div class="mzbs">${l.map((o, i) => r.buy.includes(i) ? '<div class="mzb sold"><em>ขายแล้ว</em></div>' : o ? boonRow({ ...o, cost: S.boon }, `data-mz="do:b${i}" ${r.coin < S.boon ? 'disabled' : ''}`) : '<div class="mzb sold"><em>พรนี้ถึงระดับสูงสุดแล้ว</em></div>').join('')}<button class="mzb" data-mz="do:potion" ${r.buy.includes(3) || r.coin < S.potion ? 'disabled' : ''}><span class="mzi">${ico('water')}</span><span><b>ยาฟื้นเลือด</b><em>${r.buy.includes(3) ? 'ซื้อไปแล้ว' : `คนที่ยังไหวฟื้น ${pc(S.heal)}`}</em></span>${coin(S.potion)}</button></div>${fallen().length && !r.buy.includes(4) ? `<h3 class="mzh3">ชุบ 1 คน เลือด ${pc(S.back)} ${coin(S.rise)}</h3>${riseRow(r.coin >= S.rise)}` : ''}<h3 class="mzh3">ทีมตอนนี้</h3>${party()}<div class="go"><button class="btn gold" data-mz="do:leave">เดินต่อ</button></div>`); }
    const k = g.mazeQuiz(), q = QUIZ[k]; show(q.name, `${m}<div class="mzsee"><span class="mzi big mz-quiz"><b>?</b></span><p>${q.text}</p></div><div class="mzbar"><span>เหรียญที่มี</span>${coin(r.coin)}</div>${party()}<div class="go two"><button class="btn red" data-mz="do:yes" ${k === 'dice' && r.coin < M.quiz.bet ? 'disabled' : ''}>${q.yes}</button><button class="btn blue" data-mz="do:${q.no ? 'no' : 'leave'}">${q.no || 'เดินผ่านไป'}</button></div>`);
  }
  // ตารางรางวัลของสัปดาห์  got = ของที่เพิ่งกดรับ
  function mzPrize(got) {
    const g = G(), l = g.mazeSteps(), due = g.mazeDue();
    show('รางวัลเขาวงกต', `${got ? prizeBox(got) : ''}<p class="mzt">ล้มบอสประจำชั้น รับขั้นละครั้งต่อสัปดาห์ ผ่านระดับสูงกว่าได้ของระดับล่างด้วย</p>${M.floors.map((f, i) => `<h3 class="shead">ระดับ${f.name}</h3>${l.filter(q => q.f === i + 1).map(q => `<div class="rstep ${q.got ? 'got' : q.ok ? 'ok' : ''}"><b>บอสชั้น ${q.fl}</b><ul>${prizes(q.p).map(([a, n]) => `<li>${a}${n.toLocaleString('en')}</li>`).join('')}</ul><em>${q.got ? 'รับแล้ว' : q.ok ? 'ถึงแล้ว' : ''}</em></div>`).join('')}`).join('')}
      <p class="note">เริ่มใหม่ทุกคืนวันอาทิตย์ ${DATA.resetHour}:00 น. รางวัลที่ยังไม่กดรับจะได้ให้เอง</p><div class="go"><button class="btn gold" data-mz="claim" ${due ? '' : 'disabled'}>${due ? `รับทั้งหมด ${due} ขั้น` : 'ยังไม่มีรางวัลให้รับ'}</button></div>`);
  }
  function mzBoons() {
    const r = R(), l = Object.keys(r.boons); show('พรที่มีในรอบนี้', `${l.length ? `<div class="mzbs">${l.map(k => boonRow({ k, lv: r.boons[k] })).join('')}</div>` : '<p class="mzt">ยังไม่มีพร ชนะห้องสู้แล้วเลือกได้ 1 อย่าง</p>'}<div class="go"><button class="btn gold" data-close>ตกลง</button></div>`);
  }
  function mzEnd() {
    const r = R(), due = G().mazeDue(), win = r.end === 'win', n = win ? G().mazeFar() : Math.max(0, G().mazeFar() - 1), l = Object.keys(r.boons);
    show(win ? 'พิชิตเขาวงกต!' : 'จบรอบนี้', `<div class="mzsee"><span class="mzi big mz-boss"><img src="assets/enemies/boss_faces/${DATA.biomes[G().mazeMap()[M.rows - 1][0].b].boss}.png" alt=""></span><p>${win ? 'ล้มบอสชั้นสุดท้ายได้แล้ว' : 'ทีมล้มหมดแล้ว'}</p><p>ระดับ${M.floors[r.f - 1].name} ผ่าน <b>${n}/${ALL}</b> ห้อง เหลือ <b>${G().mazeUp().length}/${r.squad.length}</b> คน</p></div>${l.length ? `<h3 class="mzh3">พรที่ใช้</h3><div class="mzbs">${l.map(k => boonRow({ k, lv: r.boons[k] })).join('')}</div>` : ''}<p class="mzt note">สัปดาห์นี้เหลืออีก ${G().mazeLeft()}/${M.runs} รอบ</p><div class="go${due ? ' two' : ''}">${due ? `<button class="btn red" data-mz="prize">รับรางวัล ${due} ขั้น</button>` : ''}<button class="btn gold" data-mz="over">จบรอบ</button></div>`);
  }

  // ---------- คำสั่ง
  const again = () => { store(); redraw(); mzRoom(); };
  const DO = {
    lv(v) { lvl = +v; redraw(); }, help() { mzHelp(); }, squad() { mzSquad(); }, boons() { mzBoons(); }, room() { mzRoom(); }, end() { mzEnd(); }, prize() { mzPrize(); },
    claim() { const o = G().mazeClaim(); if (!o) return; store(); gift(); mzPrize(o); redraw(); },
    pick(id) { const i = pick.indexOf(id); if (i >= 0) pick.splice(i, 1); else if (pick.length >= M.squad) return toast(`พาไปได้ไม่เกิน ${M.squad} ตัว แตะตัวที่เลือกไว้เพื่อเอาออก`); else pick.push(id); mzSquad(true); },
    start() { if (!G().mazeStart(lvl, pick)) return; dlg.close(); store(); redraw(); },
    see(v) { if (!G().dg && !R().end) mzSee(...v.split('.').map(Number)); },
    sel(id) { const i = sel.indexOf(id); if (i >= 0) sel.splice(i, 1); else if (sel.length >= DATA.slots.length) return toast(`ลงได้ ${DATA.slots.length} ตัว แตะตัวที่เลือกไว้เพื่อเอาออก`); else sel.push(id); sel = G().lineUp(sel); mzTeam(...(mzAt || [])); },
    walk(c) { if (G().mazeGo(+c)) again(); },
    fight(c) { const g = G(); if (!sel.length || g.dg || c !== undefined && !g.mazeGo(+c)) return; store(); if (!g.mazeFight(sel)) return again(); dlg.close(); openTab('battle'); },
    boon(i) { const o = G().mazePick(+i); if (!o) return; toast(o.up ? `ขึ้นชั้น ${o.up} แล้ว ทีมได้พักฟื้นเลือด` : o.k ? `ได้พร${M.boons[o.k].name} ระดับ ${o.lv}` : `ได้เหรียญ ${o.coin}`); dlg.close(); again(); },
    do(v) { const [k, id] = v.split('.'), o = G().mazeDo(k, id); if (!o) return; if (R().open) msg = o.text; else if (k !== 'leave') toast(o.text); again(); },
    quit(_, b) { if (G().dg) return toast('ออกจากห้องที่สู้อยู่ก่อน'); if (!twice(b, 'แตะอีกครั้งเพื่อเลิก')) return; G().mazeQuit(); store(); redraw(); },
    over() { G().mazeQuit(); dlg.close(); store(); redraw(); },
  };
  return {
    // รางวัลค้างจากสัปดาห์ก่อน: เรียกจาก refresh()
    weekly() { const g = G(); if (!g.mazeOpen()) return; g.mazeBox(); const w = g.mazeLate; if (!w || dlg.open) return; g.mazeLate = null; store(); gift(); show('จบสัปดาห์เขาวงกต', `<p class="mzt">รางวัลที่ยังไม่ได้รับ</p>${prizeBox(w)}<div class="go"><button class="btn gold" data-close>รับรางวัล</button></div>`); },
    panel, mzPrize, mzSquad, mzRoom, mzEnd, mzSee,
    click(d, b) { if (!d.mz) return false; const i = d.mz.indexOf(':'), k = i < 0 ? d.mz : d.mz.slice(0, i); DO[k](i < 0 ? undefined : d.mz.slice(i + 1), b); return true; },
    // ออกจากห้องสู้แล้ว (ชนะ แพ้ หรือกดออก): กลับหน้าแผนที่และเปิดขั้นต่อไป
    back(e, quiet) { store(); const r = R(); if (quiet || !r || ui.tab() !== 'battle') { if (ui.tab() === 'maze') redraw(); return; } if (dlg.open) dlg.close(); openTab('maze'); if (e.win || r.end) mzRoom(); else toast('ห้องนี้ยังไม่ผ่าน เลือดเหลือเท่าตอนออก'); },
  };
};
})();
