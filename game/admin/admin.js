// หลังบ้านแอดมิน: ล็อกอินด้วย Supabase Auth แล้วเรียกฟังก์ชัน indiz_admin_* (supabase/admin.sql) สิทธิ์ตรวจที่ฐานข้อมูลเท่านั้น
// หน้านี้เปิดสาธารณะ ห้ามใส่ Secret key  ทุกค่าจากเซฟผู้เล่นต้องผ่าน esc() ก่อนวาด
(function () {
'use strict';
const { DATA, OPS, MAILS, mailFix, applyOps, cleanSave, stageName, starInfo, fmt } = Core, $ = id => document.getElementById(id), KEY = 'indiz-admin';
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), num = v => typeof v === 'number' && Number.isFinite(v) ? v : 0, big = v => fmt(num(v));
const when = t => t ? new Date(t).toLocaleString('th-TH', { dateStyle: 'short', timeStyle: 'short' }) : '-', name = r => esc(r || 'นักเดินทาง');
const ago = t => { if (!t) return '-'; const m = Math.max(0, (Date.now() - new Date(t)) / 6e4), s = m < 1 ? 'เมื่อกี้' : m < 60 ? `${Math.floor(m)} นาทีก่อน` : m < 1440 ? `${Math.floor(m / 60)} ชม.ก่อน` : m < 43200 ? `${Math.floor(m / 1440)} วันก่อน` : when(t); return `<span title="${when(t)}">${s}</span>`; };
// เล่นจริงกี่วัน (นับจากวันที่มีการบันทึกเซฟ) เทียบกับกี่วันตั้งแต่สมัคร  วันตามเวลาไทย
const dayNo = t => Math.floor((new Date(t).getTime() + 7 * 36e5) / 864e5), since = t => t ? Math.max(1, dayNo(Date.now()) - dayNo(t) + 1) : 0;
const level = kills => Core.Game.prototype.playerExp.call(null, Math.max(0, num(kills))).lv;
// เซิร์ฟเวอร์ที่กำลังดู: ผู้เล่น จดหมาย และบันทึกแยกกัน รายชื่อแอดมินใช้ร่วมกัน
const SKEY = 'indiz-admin-server'; let srv = DATA.servers[0]; try { srv = DATA.servers.find(s => s.id === +sessionStorage.getItem(SKEY)) || srv; } catch (e) { /* เริ่มที่เซิร์ฟเวอร์ 1 */ }
let toastT; const toast = m => { const t = $('toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 3000); };

// ---------- เชื่อมต่อ: ที่อยู่กับ Publishable key อ่านจาก meta ของหน้าเกม จะได้แก้ที่เดียว
let url = '', pub = '', me = null; try { me = JSON.parse(sessionStorage.getItem(KEY)); } catch (e) { /* ล็อกอินใหม่ */ }
const keep = v => { me = v; try { v ? sessionStorage.setItem(KEY, JSON.stringify(v)) : sessionStorage.removeItem(KEY); } catch (e) { /* ใช้ได้เฉพาะหน้านี้ */ } };
async function conf() {
  const d = new DOMParser().parseFromString(await (await fetch('../index.html')).text(), 'text/html'), m = n => (d.querySelector(`meta[name="${n}"]`) || {}).content || '';
  url = m('indiz-supabase').replace(/\/+$/, ''); pub = m('indiz-supabase-key');
}
async function post(path, body, token) {
  let r; try { r = await fetch(url + path, { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json', apikey: pub }, token && { Authorization: 'Bearer ' + token }), body: JSON.stringify(body || {}) }); }
  catch (e) { throw new Error('ต่อเซิร์ฟเวอร์ไม่ได้'); }
  const j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(j.message || j.msg || 'เซิร์ฟเวอร์ตอบ ' + r.status), { status: r.status, code: j.code }); return j;
}
const session = j => keep({ at: j.access_token, rt: j.refresh_token });
let renewing = null; const renew = () => renewing = renewing || post('/auth/v1/token?grant_type=refresh_token', { refresh_token: me.rt }).then(session).finally(() => { renewing = null; });
async function api(fn, body, db = srv.db) {
  if (!me) throw new Error('ยังไม่ได้ล็อกอิน');
  const go = () => post(`/rest/v1/rpc/${db}_admin_${fn}`, body, me.at);
  try { return await go(); } catch (e) {
    if (e.status !== 401) throw e;
    try { await renew(); } catch (x) { if (x.status) { keep(null); login('หมดเวลาแล้ว ล็อกอินอีกครั้ง'); } throw x; } return go();
  }
}

// ---------- ล็อกอิน
function login(msg = '') {
  $('top').hidden = true; if ($('ask').open) $('ask').close();
  $('main').innerHTML = `<form class="card login" id="login"><h1>Indiz แอดมิน</h1><p class="dim">สำหรับทีมงานเท่านั้น</p><label>อีเมล<input id="em" type="email" autocomplete="username" required></label><label>รหัสผ่าน<input id="pw" type="password" autocomplete="current-password" required></label><p class="bad" role="alert">${esc(msg)}</p><button class="main">เข้าสู่ระบบ</button></form>`;
}
async function enter() {
  try { const i = await api('me'); $('who').textContent = i.email; $('srv').innerHTML = DATA.servers.map(s => `<option value="${s.id}"${s === srv ? ' selected' : ''}>${esc(s.name)}</option>`).join(''); $('top').hidden = false; tab('players'); slipCount(); bansLoad().catch(() => {}).then(guardLoad).catch(() => {}); }
  catch (e) { if (me) { keep(null); try { sessionStorage.removeItem(SKEY); } catch (x) { /* ไม่ได้จำไว้ */ } const s = srv; srv = DATA.servers[0]; login(`${s.name}: ${e.message}`); } }
}

// ---------- หน้าหลัก
let cur = '', st = { q: '', sort: 'seen', page: 0, google: null }, logPage = 0, seq = 0;
const TAB = {
  // เลือกเสียง (sounds.js, supabase/sound.sql): เลือกแล้วจดไว้ในฐานข้อมูล ยังไม่เปลี่ยนเสียงในเกมจนกว่าจะรัน make_ui.py แล้วขึ้นเว็บ
  async sound() {
    const r = await slipApi('sounds', {}), all = SoundList.PARTS.flatMap(p => p.rows); sndPick = r.picks || {}; if (!r.key) throw new Error('ยังไม่ได้ใส่กุญแจเสียงในฐานข้อมูล');
    await Promise.all(SoundList.PARTS.map(async p => { if (SoundList.files(p).every(f => sndBuf[f])) return; const f = await fetch(`snd_${p.id}.bin`, { cache: 'no-cache' }); if (!f.ok) throw new Error('โหลดเสียงไม่ได้'); try { Object.assign(sndBuf, await SoundList.unpack(await f.arrayBuffer(), r.key)); } catch (e) { throw new Error('เปิดชุดเสียงไม่ได้ กุญแจไม่ตรงกับไฟล์'); } }));
    const none = all.filter(x => sndSel(x) === null).length, wait = all.filter(x => sndSel(x) && sndSel(x) !== x.now).length;
    return `<h1>เลือกเสียง</h1><p class="dim lead">กด ▶ เพื่อฟัง แล้วกดชื่อแบบเพื่อเลือก ระบบบันทึกให้ทันที เสียงในเกมจะเปลี่ยนหลังอัปเดตเว็บรอบถัดไป ใช้ร่วมกันทุกเซิร์ฟเวอร์</p>
      <div class="stats"><div><b>${all.length}</b>เสียงทั้งหมด</div><div><b>${none}</b>ยังไม่ได้เลือก</div><div><b>${wait}</b>รอใส่ในเกม</div></div>
      ${SoundList.PARTS.map(p => `<div class="card"><h2>${esc(p.name)}</h2><div>${p.rows.map(x => { const s = sndSel(x), k = sndPick[x.id] || {}; return `<div class="snd"><div><h3>${esc(x.name)} ${s === x.now ? '' : `<span class="tag warn">${s ? 'รอใส่ในเกม' : s === null ? 'ยังไม่ได้เลือก' : 'รอสร้างใหม่'}</span>`}</h3><p class="dim">${esc(x.when)}</p>${s === '' && k.note ? `<p class="dim">อยากได้: ${esc(k.note)}</p>` : ''}</div>
        <div class="opts">${x.opts.map(([f, t]) => `<div class="opt${f === s ? ' sel' : ''}"><button class="play" data-play="${f}" data-row="${x.id}" aria-label="ฟัง ${esc(x.name)} ${esc(t)}">▶</button><button class="pick" data-snd="${x.id}" data-f="${f}" aria-pressed="${f === s}">${esc(t)}${f === x.now ? '<small>อยู่ในเกมตอนนี้</small>' : ''}</button></div>`).join('')}<div class="opt${s === '' ? ' sel' : ''}"><span></span><button class="pick" data-sndno="${x.id}" aria-pressed="${s === ''}">ไม่ชอบเลย สร้างใหม่</button></div></div></div>`; }).join('')}</div></div>`).join('')}`;
  },
  async meta() { metaRows = (await api('meta', { ai: metaAi })).list; return metaHtml(); },
  async players() {
    const [i, l] = await Promise.all([api('me'), api('list', st)]), pages = Math.max(1, Math.ceil(l.total / 50));
    return `<h1>ผู้เล่น ${esc(srv.name)}</h1><div class="stats"><div><b>${i.members}</b>สมาชิก</div><div><b>${i.today}</b>เล่นใน 24 ชม.</div><div><b>${i.pending}</b>ของรอรับ</div><div><b>${i.banned}</b>ถูกระงับ</div></div>
      <div class="card"><form class="row" id="find"><input id="q" type="search" placeholder="ค้นหาอีเมลหรือชื่อ" aria-label="ค้นหาอีเมลหรือชื่อ" value="${esc(st.q)}"><select id="sort" aria-label="เรียงตาม">${Object.entries({ seen: 'เล่นล่าสุด', best: 'ด่านไกลสุด', gems: 'เพชรมากสุด', days: 'เล่นมาหลายวันสุด', pulls: 'อัญเชิญมากสุด', created: 'สมัครล่าสุด' }).map(([k, t]) => `<option value="${k}" ${k === st.sort ? 'selected' : ''}>${t}</option>`).join('')}</select><button>ค้นหา</button></form>
      <div class="row"><div class="seg" role="group" aria-label="กรองตามการผูก Google">${[['', 'ทุกคน', num(i.members)], ['1', 'ผูก Google แล้ว', num(i.google)], ['0', 'ยังไม่ผูก', num(i.members) - num(i.google) - num(i.ai)]].map(([k, t, n]) => `<button data-google="${k}" aria-pressed="${k === (st.google === null ? '' : st.google ? '1' : '0')}">${t} <i>${n}</i></button>`).join('')}</div>${st.q ? `<span class="dim">ค้นหา "${esc(st.q)}" พบ ${num(l.total)} คน</span>` : ''}</div>
      <div class="scroll"><table class="list"><thead><tr><th>ผู้เล่น</th><th class="n">เล่นมา</th><th class="n">เลเวล</th><th class="n">ด่าน</th><th class="n">หอคอย</th><th class="n">เพชร</th><th class="n">ทอง</th><th class="n">ฮีโร่</th><th class="n">อัญเชิญ</th><th>เล่นล่าสุด</th><th>บัญชี</th></tr></thead><tbody>${l.list.map(r => `<tr><td><button class="link" data-open="${esc(r.email)}">${name(r.name)}<br><span class="dim">${esc(r.email)}</span></button></td><td class="n" data-l="เล่นมา" title="สมัคร ${when(r.created)}">${num(r.days)} วัน<br><span class="dim">จาก ${since(r.created)} วัน</span></td><td class="n" data-l="เลเวล">${level(r.kills)}</td><td class="n" data-l="ด่าน">${r.best ? stageName(r.best) : '-'}</td><td class="n" data-l="หอคอย">${num(r.tower) ? 'ชั้น ' + num(r.tower) : '-'}</td><td class="n" data-l="เพชร">${big(r.gems)}</td><td class="n" data-l="ทอง">${big(r.gold)}</td><td class="n" data-l="ฮีโร่">${num(r.heroes)}</td><td class="n" data-l="อัญเชิญ">${big(r.pulls)}</td><td class="seen">${ago(r.seen)}</td><td class="fl">${flags(r)}</td></tr>`).join('') || '<tr><td colspan="11">ไม่พบผู้เล่น</td></tr>'}</tbody></table></div>
      ${pager(st.page, pages, 'page')}</div>`;
  },
  async gift() { ops = []; target = null; return `<h1>ส่งจดหมายให้ทุกคนใน ${esc(srv.name)}</h1><p class="dim lead">เข้ากล่องจดหมายของทุกบัญชีที่มีอยู่ตอนนี้และไม่ถูกระงับ ผู้เล่นกดรับเอง คนที่กำลังเล่นเห็นภายใน 1 นาที คนอื่นเห็นตอนเข้าเกมครั้งหน้า คนที่สมัครหลังจากนี้ไม่ได้</p>${builder(false)}`; },
  // ไอเทมโค้ด (supabase/code.sql): สร้างแล้วส่งให้ใครก็ได้ ผู้เล่นกรอกในเกม ของเข้ากล่องจดหมาย
  async code() {
    ops = []; target = null; const l = (await api('codes', { page: codePage })).list;
    return `<h1>ไอเทมโค้ด ${esc(srv.name)}</h1><p class="dim lead">สร้างโค้ดแล้วส่งให้เพื่อน เพื่อนกรอกในเกมที่ ตั้งค่า หรือกล่องจดหมาย แล้วกดรับของ บัญชีหนึ่งใช้ได้ชุดละ 1 ครั้ง ใช้ได้เฉพาะเซิร์ฟเวอร์ ${esc(srv.name)}</p>${builder(false, true)}
      <div class="card"><h2>โค้ดที่สร้างไว้</h2><div class="scroll"><table><tbody>${l.map(c => { const end = c.until && Date.parse(c.until) < Date.now(), n = num(c.n), all = n * num(c.top), full = all > 0 && num(c.used) >= all; return `<tr><td><b class="codetxt">${n > 1 ? `ชุด ${n} โค้ด` : esc(c.code)}</b></td><td class="wrap">${c.title ? `<b>${esc(c.title)}</b><br>` : ''}${opText(c.ops)}<br><span class="dim">สร้าง ${when(c.at)} · ${c.until ? 'ใช้ได้ถึง ' + when(c.until) : 'ไม่หมดเวลา'}</span></td><td>ใช้แล้ว ${num(c.used)}${all ? ' / ' + all : ' (ไม่จำกัด)'}</td><td>${c.off ? '<span class="tag bad">ปิดอยู่</span>' : end ? '<span class="tag bad">หมดเวลา</span>' : full ? '<span class="tag">ใช้ครบแล้ว</span>' : '<span class="tag ok">ใช้ได้</span>'}</td><td><button data-codesee="${esc(c.grp)}">ดูและคัดลอก</button> <button data-codeoff="${esc(c.grp)}" data-on="${c.off ? 1 : ''}">${c.off ? 'เปิดใช้' : 'ปิดโค้ด'}</button></td></tr>`; }).join('') || '<tr><td class="dim">ยังไม่มี</td></tr>'}</tbody></table></div>${pager(codePage, codePage + (l.length === 50 ? 2 : 1), 'codepage')}</div>`;
  },
  // ตู้เรทอัพ (supabase/admin.sql ตาราง banners): เกมกับตัวสุ่มบนเซิร์ฟเวอร์อ่านรายการเดียวกัน ไม่ต้องขึ้นเว็บ
  async banner() {
    target = null; const r = await bansLoad(), on = bans.filter(b => banSt(b) === 'on').length;
    return `<h1>ตู้กาชา ${esc(srv.name)}</h1><p class="dim lead">ตั้งตู้เรทอัพของเซิร์ฟเวอร์ ${esc(srv.name)} ผู้เล่นเห็นเมื่อเปิดหน้าอัญเชิญ (ช้าสุดราว 2 นาที) ตู้รวมเปิดตลอด ไม่ต้องตั้ง</p>
      <div class="row"><button class="main" data-bannew>สร้างตู้ใหม่</button><span class="dim">เปิดอยู่ ${on} ตู้ (พร้อมกันได้ไม่เกิน 4)</span></div>
      ${Object.keys(READY).filter(i => !bans.some(b => b.up === i)).map(i => `<div class="card"><h2>เตรียมไว้แล้ว รอตั้งวันเปิด</h2><div class="bans"><div class="ban"><div class="banf">${[i, ...READY[i].ssr].map(x => `<span class="${x === i ? 'up' : ''}">${hface(x)}<small>${hname(x)}</small></span>`).join('')}</div><div><h3>${esc(READY[i].name)} <span class="dim">${esc(READY[i].en)}</span></h3><p>เรทอัพ <b>${hname(i)}</b></p><p class="dim">${DATA.soon[i] ? 'ฮีโร่ใหม่ ผู้เล่นยังไม่เห็น ได้จากตู้นี้ที่เดียวเมื่อเปิด' : 'ออกจากตู้รวมอยู่แล้ว ตู้นี้เพิ่มโอกาสให้ตัวเด่น'}</p></div><div class="row"><button class="main" data-banready="${i}">ตั้งวันเปิด</button></div></div></div></div>`).join('')}
      ${[['on', 'เปิดอยู่'], ['wait', 'รอเปิด'], ['off', 'ปิดแล้ว']].map(([k, t]) => { const l = bans.filter(b => banSt(b) === k); return l.length || k === 'on' ? `<div class="card"><h2>${t} ${l.length} ตู้</h2>${l.length ? `<div class="bans">${l.map(banRow).join('')}</div>` : '<p class="dim">มีแต่ตู้รวม</p>'}</div>` : ''; }).join('')}`;
  },
  // ดันพิเศษ (supabase/admin.sql ตาราง souls): บอส รางวัล บุกยึดอยู่ใน DATA.souls.list ที่นี่ตั้งแค่วันเปิดปิด ดันใหม่ในโค้ดขึ้นให้เอง ไม่ต้องแก้หน้านี้
  async soul() {
    target = null; await soulsLoad(); const busy = new Set(souls.filter(r => banSt(r) !== 'off').map(r => r.soul)), free = Object.keys(SOULS).filter(k => !busy.has(k));
    return `<h1>ดันพิเศษ ${esc(srv.name)}</h1><p class="dim lead">ตั้งวันเปิดปิดดันเจี้ยนที่แจกฮีโร่ SSR แยกแต่ละเซิร์ฟเวอร์ เปิดได้ทีละดัน ผู้เล่นเห็นล่วงหน้า 1 วัน (คนที่เปิดเกมค้างไว้เห็นช้าสุดราว 15 นาที)</p>
      ${[['on', 'เปิดอยู่'], ['wait', 'รอเปิด']].map(([k, t]) => { const l = souls.filter(r => banSt(r) === k); return l.length || k === 'on' ? `<div class="card"><h2>${t}</h2>${l.length ? `<div class="bans">${l.map(soulRow).join('')}</div>` : '<p class="dim">ตอนนี้ไม่มีดันที่เปิด</p>'}</div>` : ''; }).join('')}
      ${free.length ? `<div class="card"><h2>พร้อมเปิด</h2><div class="bans">${free.map(k => { const last = souls.find(r => r.soul === k); return soulCell(k, `<p class="dim">${last ? `เปิดล่าสุด ${thDay(last.start)} ถึง ${thDay(last.stop)}` : 'ยังไม่เคยเปิด'}</p>`, `<button class="main" data-soulnew="${k}">${last ? 'เปิดรอบใหม่' : 'ตั้งวันเปิด'}</button>`); }).join('')}</div></div>` : ''}
      ${(l => l.length ? `<div class="card"><h2>ปิดแล้ว ${l.length} รอบ</h2><div class="bans">${l.map(soulRow).join('')}</div></div>` : '')(souls.filter(r => banSt(r) === 'off'))}`;
  },
  async slip() {
    const r = await slipApi('slips', { srv: srv.id, state: slipSt, page: slipPage }), b = r.box || {}, wait = slipSt === 'pending'; slipBadge(r.pending); slipRows = r.list; if (wait) setTimeout(slipScan);
    return `<h1>ตรวจสลิป ${esc(srv.name)}</h1><div class="stats"><div><b>${num(r.pending)}</b>รอตรวจ</div><div><b>฿${esc(Number(r.sum).toLocaleString('en-US'))}</b>ยอดที่อนุมัติ${b.test ? ' (TEST ไม่นับ)' : ''}</div><div><b>${b.open ? 'เปิด' : 'ปิด'}</b>ร้านค้า</div></div>
      <div class="card"><div class="row"><div class="seg" role="group" aria-label="กรองสลิป">${[['pending', 'รอตรวจ'], ['done', 'ตรวจแล้ว']].map(([k, t]) => `<button data-slipst="${k}" aria-pressed="${k === slipSt}">${t}</button>`).join('')}</div><button class="ghost" data-retry>รีเฟรช</button><button data-slipbox>ตั้งค่า QR และเปิดปิดร้าน</button></div>
      <p class="dim">${b.test ? 'เซิร์ฟเวอร์ TEST: ซื้อได้เฉพาะบัญชีผู้ทดสอบ และไม่นับเป็นเงินจริง' : 'ตรวจยอดเข้าในแอปธนาคารก่อนอนุมัติทุกครั้ง รูปสลิปปลอมได้'}</p>
      <div class="sliplist">${r.list.map(o => `<div class="sliprow"><div><b>${esc(o.name || o.item)}</b> <b class="amt">฿${esc(Number(o.baht).toLocaleString('en-US'))}</b> ${wait ? '' : `<span class="tag ${o.state === 'dead' ? 'bad' : 'ok'}">${o.state === 'dead' ? 'ไม่อนุมัติ' : o.state === 'done' ? 'ได้ของแล้ว' : 'อนุมัติแล้ว รอผู้เล่นเข้าเกม'}</span>`}${num(o.same) ? ' <span class="tag bad">รูปซ้ำกับรายการอื่น</span>' : ''}${slipTags(o)}<br><button class="link" data-open="${esc(o.email)}">${esc(o.email)}</button><br><span class="dim">ส่ง ${when(o.at)}${o.done ? ` · ตรวจ ${when(o.done)} โดย ${esc(o.by)}` : ''}${o.why ? `<br>เหตุผล: ${esc(o.why)}` : ''}</span></div><button class="${wait ? 'main' : ''}" data-slip="${esc(o.id)}">${wait ? 'ตรวจสลิป' : 'ดูสลิป'}</button></div>`).join('') || `<p class="dim">${wait ? 'ไม่มีสลิปรอตรวจ' : 'ยังไม่มี'}</p>`}</div>
      ${pager(slipPage, slipPage + (r.list.length === 50 ? 2 : 1), 'slippage')}</div>`;
  },
  // ตรวจเซฟผิดปกติ (guard.js, supabase/guard.sql): แจ้งอย่างเดียว ไม่แบนหรือแก้เซฟเอง
  async guard() {
    const all = await guardLoad(), l = all.filter(x => x.isNew), old = all.filter(x => !x.isNew), hard = l.filter(x => x.level === 2).length;
    return `<h1>ตรวจเซฟ ${esc(srv.name)}</h1><p class="dim lead">เทียบของในเซฟกับมากสุดที่เกมให้ได้ตามเวลาที่เล่นจริง หักของที่ทีมงานส่งและที่ซื้อแล้ว ระบบแค่แจ้ง ไม่ระงับหรือแก้เซฟให้ ตรวจคนที่เล่นใน 30 วันล่าสุด</p>
      <div class="stats"><div><b>${guardAll}</b>ตรวจแล้ว</div><div><b>${hard}</b>เป็นไปไม่ได้</div><div><b>${l.length - hard}</b>น่าสงสัย</div><div><b>${old.length}</b>ดูแล้ว ปกติ</div></div>
      <div class="card"><div class="row"><h2>ต้องดู</h2><button class="ghost" data-retry>ตรวจใหม่</button></div>${l.map(guardRow).join('') || '<p class="dim">ไม่พบเซฟผิดปกติ</p>'}</div>
      ${old.length ? `<details class="card"><summary>ดูแล้วว่าปกติ (${old.length})</summary>${old.map(guardRow).join('')}</details>` : ''}`;
  },
  // ทีมงานที่เข้าเซิร์ฟเวอร์ทดสอบได้ (supabase/dev.sql) รายชื่อเดียว ไม่ขึ้นกับเซิร์ฟเวอร์ที่เลือกดู
  async devs() {
    target = null; const l = (await slipApi('devs', {})).list;
    return `<h1>ทีมงานเซิร์ฟเวอร์ทดสอบ</h1><p class="dim lead">เฉพาะอีเมลในรายชื่อนี้เข้าเล่นเซิร์ฟเวอร์ทดสอบได้ ผู้เล่นทั่วไปไม่เห็นเซิร์ฟเวอร์นี้</p>
      <div class="card"><h2>เข้าเกม</h2><p class="dim">เปิดลิงก์นี้ครั้งเดียวต่อเครื่อง แล้วแตะเริ่มเกม เลือกเซิร์ฟเวอร์ทดสอบ</p><div class="row"><a class="golink" href="../?dev=1" target="_blank" rel="noopener">เปิดเกมเซิร์ฟเวอร์ทดสอบ</a><button data-devcopy>คัดลอกลิงก์ให้ทีมงาน</button></div></div>
      <div class="card"><h2>เพิ่มทีมงาน</h2><form class="row" id="devAdd"><input id="devE" type="email" required maxlength="200" autocomplete="off" placeholder="อีเมล Google ที่ใช้เข้าเกม" aria-label="อีเมลทีมงาน"><button class="main">เพิ่ม</button></form><p class="bad" id="devMsg" role="alert"></p></div>
      <div class="card"><h2>รายชื่อ ${l.length} คน</h2><div class="devs">${l.map(d => `<div><div><b>${esc(d.email)}</b>${d.boss ? ' <span class="tag ok">แอดมิน</span>' : ''}<br><span class="dim">${d.seen ? `${name(d.name)} · เล่นล่าสุด ${ago(d.seen)}` : 'ยังไม่เคยเข้าเล่น'} · เพิ่มเมื่อ ${when(d.at)}</span></div>${d.boss ? '' : `<button class="danger" data-devdel="${esc(d.email)}">ถอน</button>`}</div>`).join('')}</div></div>`;
  },
  async log() { const l = (await api('log', { page: logPage })).list; return `<h1>บันทึกการทำงานของแอดมิน ${esc(srv.name)}</h1><div class="card">${audit(l, true)}${pager(logPage, logPage + (l.length === 50 ? 2 : 1), 'log')}</div>`; },
};
// ---------- ตู้กาชา: วันเวลาในฟอร์มเป็นเวลาไทยเสมอ ไม่ขึ้นกับเครื่องแอดมิน
let bans = [], bansNow = 0, banId = null; const SSRS = [...Object.keys(DATA.heroes), ...Object.keys(DATA.soon)].filter(i => DATA.heroes[i].rare === 'SSR' && !Core.soulOnly(i));
// ตู้ที่ทำเสร็จแล้วรอแอดมินตั้งวันเปิด: กดแล้วฟอร์มกรอกชื่อกับฮีโร่ให้  เคยสร้างตู้ของฮีโร่ตัวนั้นแล้ว = ไม่แสดง
const READY = { theia: { name: 'มารดาแห่งแสง', en: 'Mother of Light', ssr: ['suriyan', 'selene', 'tharawadi', 'lycaon'] } };
async function bansLoad() { const r = await api('banners'); bans = r.list; bansNow = r.now - performance.now(); Core.setBanners(bans); return r; }
const banT = () => bansNow + performance.now(), banSt = b => banT() < b.start ? 'wait' : b.stop && banT() >= b.stop ? 'off' : 'on';
const thIn = ms => ms ? new Date(ms + 7 * 36e5).toISOString().slice(0, 16) : '', thOut = v => v ? new Date(v + ':00+07:00').toISOString() : null, thDay = ms => new Date(ms).toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Bangkok' });
const hname = i => esc(Object.hasOwn(DATA.heroes, i) ? DATA.heroes[i].name : i), hface = i => Object.hasOwn(DATA.heroes, i) ? `<img src="../assets/heroes/faces/${i}.webp" alt="">` : '';
const banRow = b => { const s = banSt(b), left = b.stop ? Math.max(0, (s === 'wait' ? b.start : b.stop) - banT()) / 864e5 : 0; return `<div class="ban"><div class="banf">${b.ssr.map(i => `<span class="${i === b.up ? 'up' : ''}">${hface(i)}<small>${hname(i)}</small></span>`).join('')}</div>
  <div><h3>${esc(b.name)}${b.en ? ` <span class="dim">${esc(b.en)}</span>` : ''}</h3><p>เรทอัพ <b>${hname(b.up)}</b></p><p class="dim">เปิด ${thDay(b.start)}<br>ปิด ${b.stop ? thDay(b.stop) : 'ยังไม่กำหนด'}${s === 'on' && b.stop ? ` (เหลือ ${left >= 1 ? Math.floor(left) + ' วัน' : 'ไม่ถึง 1 วัน'})` : ''}</p></div>
  <div class="row"><button data-banedit="${esc(b.id)}">${s === 'off' ? 'เปิดต่อ' : 'แก้ไข'}</button>${s === 'off' ? '' : `<button class="danger" data-banoff="${esc(b.id)}">${s === 'on' ? 'ปิดตู้' : 'ลบ'}</button>`}</div></div>`; };
// ฟอร์มสร้างหรือแก้  ตู้ที่เคยเปิดแล้วแก้ได้แค่ชื่อกับวันปิด เพราะผู้เล่นสุ่มและนับภารกิจตู้ไปแล้ว
function banForm(id, ready) {
  const b = bans.find(x => x.id === id), q = b || (ready ? { ...READY[ready], up: ready } : null), lock = !!b && banSt(b) !== 'wait', h = Math.ceil(banT() / 36e5) * 36e5; banId = b ? b.id : null;
  ask(b ? `แก้ไขตู้ ${esc(b.name)}` : 'สร้างตู้เรทอัพใหม่', `<label>ชื่อตู้<input id="bName" maxlength="24" required autocomplete="off" value="${esc(q ? q.name : '')}" placeholder="เช่น ราชินีแห่งดวงจันทร์"></label><label>ชื่อภาษาอังกฤษ (ไม่ใส่ก็ได้)<input id="bEn" maxlength="24" autocomplete="off" value="${esc(q ? q.en : '')}"></label>
    <div class="two"><label>วันที่เปิด (เวลาไทย)<input id="bStart" type="datetime-local" required value="${thIn(b ? b.start : h)}" ${lock ? 'disabled' : ''}></label><label>วันที่ปิด (ว่าง = ไม่มีกำหนด)<input id="bStop" type="datetime-local" value="${thIn(b ? banSt(b) === 'off' ? 0 : b.stop : h + 14 * 864e5)}"></label></div>
    ${lock ? `<p class="dim">ตู้นี้เคยเปิดแล้ว เปลี่ยนฮีโร่ไม่ได้ อยากเปลี่ยนให้ปิดแล้วสร้างตู้ใหม่</p>` : ''}
    <label>ฮีโร่เรทอัพ (โอกาสออก 2 เท่า)<select id="bUp" ${lock ? 'disabled' : ''}>${SSRS.map(i => `<option value="${i}" ${q && q.up === i ? 'selected' : ''}>${hname(i)}</option>`).join('')}</select></label>
    <fieldset id="bMore" ${lock ? 'disabled' : ''}><legend>SSR อื่นในตู้ <b id="bN"></b></legend><div class="bpick">${SSRS.map(i => `<label><input type="checkbox" value="${i}" ${q && i !== q.up && q.ssr.includes(i) ? 'checked' : ''}>${hface(i)}<span>${hname(i)}</span></label>`).join('')}</div></fieldset><p class="dim" id="bRate"></p>`, b ? 'บันทึก' : 'สร้างตู้', false, banSave); banDraw();
}
const banPick = () => [...document.querySelectorAll('#bMore input:checked')].map(x => x.value);
// เลือกได้ครบ 4 แล้วช่องที่เหลือกดไม่ได้ ตัวเรทอัพไม่ต้องเลือกซ้ำ
function banDraw() {
  const up = $('bUp').value, all = [...document.querySelectorAll('#bMore input')]; for (const x of all) if (x.value === up) x.checked = false; const n = banPick().length, R = DATA.pull.rates.SSR; for (const x of all) { x.closest('label').hidden = x.value === up; x.disabled = !x.checked && n >= 4; }
  $('askE').textContent = ''; $('bN').textContent = `${n} / 4`; $('bRate').textContent = `SSR รวม ${R}% เท่าเดิม: ${DATA.heroes[up].name} ${+(R * 2 / 6).toFixed(2)}% องค์อื่นองค์ละ ${+(R / 6).toFixed(2)}%`;
}
async function banSave() {
  const l = banPick(), a = $('bStart').value, z = $('bStop').value; if (l.length !== 4) throw new Error(`เลือก SSR อื่นให้ครบ 4 องค์ (ตอนนี้ ${l.length})`); const b = bans.find(x => x.id === banId), start = b && $('bStart').disabled ? new Date(b.start).toISOString() : thOut(a);
  if (z && Date.parse(thOut(z)) <= Math.max(Date.parse(start), banT())) throw new Error('วันปิดต้องอยู่หลังวันเปิดและยังมาไม่ถึง');
  await api('banner_set', { id: banId, name: $('bName').value.trim(), en: $('bEn').value.trim(), up: $('bUp').value, ssr: l, start, stop: thOut(z) }); return done('บันทึกแล้ว');
}
// ---------- ดันพิเศษ: ใช้เวลาไทยและสถานะแบบเดียวกับตู้
let souls = [], soulId = null, soulK = ''; const SOULS = DATA.souls.list;
async function soulsLoad() { const r = await api('souls'); souls = r.list; bansNow = r.now - performance.now(); Core.setSouls(souls.map(x => ({ id: x.soul, start: x.start, stop: x.stop }))); return r; }
const soulName = k => esc(Object.hasOwn(SOULS, k) ? SOULS[k].name : k), soulLen = ms => { const h = Math.round(ms / 36e5), d = Math.floor(h / 24); return [d ? d + ' วัน' : '', h % 24 || !d ? h % 24 + ' ชม.' : ''].filter(Boolean).join(' '); };
const soulCell = (k, text, btn) => { const d = Object.hasOwn(SOULS, k) ? SOULS[k] : null; return `<div class="ban">${d ? `<img class="soulpic" src="../assets/dungeons/soul_${d.hero}.webp" alt="">` : '<span></span>'}<div><h3>${soulName(k)}</h3>${d ? `<p>ได้ฮีโร่ <b>${hname(d.hero)}</b> ${DATA.soon[d.hero] ? '<span class="tag">ฮีโร่ใหม่</span>' : ''}</p>` : '<p class="bad">เกมรุ่นนี้ไม่มีดันนี้</p>'}${text}</div><div class="row">${btn}</div></div>`; };
const soulRow = r => { const s = banSt(r), left = (s === 'wait' ? r.start : r.stop) - banT(); return soulCell(r.soul, `<p class="dim">เปิด ${thDay(r.start)}<br>ปิด ${thDay(r.stop)}${s === 'off' ? '' : `<br>${s === 'on' ? 'เหลือ' : 'เปิดในอีก'} ${soulLen(left)}`}</p>`, `<button data-souledit="${num(r.id)}">${s === 'off' ? 'เปิดต่อ' : 'แก้ไข'}</button>${s === 'off' ? '' : `<button class="danger" data-souloff="${num(r.id)}">${s === 'on' ? 'ปิดดัน' : 'ลบ'}</button>`}`); };
// เริ่มที่ 23:00 ถัดไป (เวลาวันใหม่ของเกม) หรือหลังดันที่เปิดอยู่ปิด  ปิดหลังจากนั้นตามจำนวนวันปกติ
function soulForm(id, k) {
  const r = souls.find(x => x.id === id), lock = !!r && banSt(r) !== 'wait', off = !!r && banSt(r) === 'off', day = 864e5, h = (23 - 7) * 36e5, eve = Math.ceil((banT() - h) / day) * day + h, next = Math.max(eve, ...souls.filter(x => x !== r).map(x => x.stop)); soulId = r ? r.id : null; soulK = r ? r.soul : k;
  ask(`${r ? off ? 'เปิดต่อ' : 'แก้ไข' : 'ตั้งวันเปิด'} ${soulName(soulK)}`, `<div class="two"><label>วันที่เปิด (เวลาไทย)<input id="sStart" type="datetime-local" required value="${thIn(r ? r.start : next)}" ${lock ? 'disabled' : ''}></label><label>วันที่ปิด (เวลาไทย)<input id="sStop" type="datetime-local" required value="${thIn(r && !off ? r.stop : (r ? eve : next) + DATA.souls.days * day)}"></label></div><p id="sLen"></p>
    <p class="dim">${off ? 'เล่นต่อจากรอบเดิม คนที่เคยชนะแล้วไม่ได้ฮีโร่ฟรีจากการชนะครั้งแรกอีก ถ้าอยากให้ทุกคนได้ใหม่ ให้กด "เปิดรอบใหม่"' : lock ? 'เปิดไปแล้ว แก้ได้แค่วันปิด' : 'อยากเปิดทันที ใส่เวลาที่ผ่านมาแล้ว รอบใหม่ทุกคนชนะครั้งแรกได้ฮีโร่แน่นอน'}</p>`, 'บันทึก', false, soulSave); soulDraw();
}
function soulDraw() { const a = Date.parse(thOut($('sStart').value)), z = Date.parse(thOut($('sStop').value)), from = Math.max(a, banT()); $('askE').textContent = ''; $('sLen').textContent = z > from ? `${a > banT() ? 'เปิดนาน' : $('sStart').disabled ? 'เปิดต่อจากตอนนี้อีก' : 'เปิดทันที นาน'} ${soulLen(z - from)}` : ''; }
async function soulSave() {
  const r = souls.find(x => x.id === soulId), start = r && $('sStart').disabled ? new Date(r.start).toISOString() : thOut($('sStart').value), stop = thOut($('sStop').value);
  if (!start || !stop) throw new Error('ใส่วันเปิดและวันปิด'); if (Date.parse(stop) <= Math.max(Date.parse(start), banT())) throw new Error('วันปิดต้องอยู่หลังวันเปิดและยังมาไม่ถึง');
  await api('soul_set', { id: soulId, soul: soulK, start, stop }); return done('บันทึกแล้ว');
}
let guardRows = [], guardAll = 0;
async function guardLoad() {
  await soulsLoad(); // เพดานจำนวน SSR ขึ้นกับจำนวนวันที่ดันพิเศษเปิด
  const r = await api('guard', { srv: srv.id, every: DATA.runes.subEvery }, 'indiz'), n = $('guardN'); guardAll = r.list.length; guardRows = Guard.scan(r.list, Date.parse(r.now));
  const k = guardRows.filter(x => x.isNew).length; n.hidden = !k; n.textContent = k; return guardRows;
}
const guardWhy = f => { const n = v => esc(big(v)), t = Guard.TEXT[f.key] || f.key; return `<li class="${f.hard ? 'hard' : ''}">${esc(t)}${f.key === 'stage' ? ` (ต้องกำจัดอย่างน้อย ${n(f.v)} ตัว แต่มี ${n(f.max)})` : f.key === 'sub' ? ` (${esc(f.v.toFixed(1))} เท่าของค่าเต็ม)` : f.max > 0 ? ` ${n(f.v)} มากสุดที่เป็นไปได้ ${n(f.max)}` : ''}${f.at ? ` <span class="dim">ช่วงก่อน ${when(f.at)}</span>` : ''}</li>`; };
const guardRow = x => { const r = x.row; return `<div class="guard"><div><button class="link" data-open="${esc(r.email)}">${name(r.name)}</button> <span class="tag ${x.level === 2 ? 'bad' : 'warn'}">${x.level === 2 ? 'เป็นไปไม่ได้' : 'น่าสงสัย'}</span>${r.ai ? ' <span class="tag">AI</span>' : ''}${r.banned ? ' <span class="tag bad">ระงับแล้ว</span>' : ''}${r.hidden ? ' <span class="tag">ซ่อนจากอันดับ</span>' : ''}<p class="dim">${esc(r.email)} · ด่าน ${esc(stageName(num(r.best) || 1))} · เล่น ${num(r.days)} วัน · ล่าสุด ${ago(r.seen)}</p></div>
  <ul>${x.flags.map(guardWhy).join('')}</ul>${r.ok ? `<p class="dim">ตรวจโดย ${esc(r.ok.by)} ${when(r.ok.at)}${r.ok.note ? ` · ${esc(r.ok.note)}` : ''}</p>` : ''}
  <div class="row"><button data-open="${esc(r.email)}">ดูผู้เล่น / ระงับ</button>${x.isNew ? `<button class="ghost" data-guardok="${esc(r.email)}">ตรวจแล้ว ปกติ</button>` : `<button class="ghost" data-guardno="${esc(r.email)}">เอากลับมาตรวจใหม่</button>`}</div></div>`; };
const guardSet = async (email, keys, note) => { await api('guard_ok', { srv: srv.id, email, keys, note }, 'indiz'); return done('บันทึกแล้ว'); };
// ตรวจสลิป (supabase/slip.sql): ฟังก์ชันชุดเดียวใช้ทุกเซิร์ฟเวอร์ ส่งเลขเซิร์ฟเวอร์ไปด้วย
let slipSt = 'pending', slipPage = 0, slipRows = [], qrNew = '';
// เสียงตัวอย่าง: sndSel = แบบที่เลือกไว้ ('' = ให้สร้างใหม่, null = ยังไม่ได้เลือก) แบบที่ถูกเอาออกจากรายการแล้วถือว่ายังไม่ได้เลือก
let sndPick = {}, sndCtx = null, sndNow = []; const sndBuf = {}, sndRow = id => SoundList.PARTS.flatMap(p => p.rows).find(r => r.id === id);
const sndSel = r => { const k = sndPick[r.id]; const now = r.now || null; return !k ? now : !k.pick || r.opts.some(o => o[0] === k.pick) ? k.pick : now; };
// [เริ่มวินาทีที่, ความเร็ว, เริ่มจากวินาทีไหนของไฟล์, เล่นนานเท่าไร, ความดัง, ไฟล์อื่น] ท่าที่โดนหลายครั้ง: ครั้งก่อนๆ ดังสั้นและเบา ครั้งสุดท้ายดังเต็ม
const sndParts = (r, f) => {
  if (r.twice) { const [rate, loud, gap] = r.twice[f]; return r.base.flatMap((k, i) => [[i * .9, 1, 0, 99, 1, k], [i * .9 + .4, 1, 0, 99, 1, k], [i * .9 + .4 + gap, rate, 0, 99, loud, k]]); }
  if (!r.cut) return [...(r.under || []).map(([f, at, loud = 1]) => [at, 1, 0, 99, loud, f]), ...(r.seq || [[0, 1]]).map(([at, rate]) => [at, rate, 0, 99, 1])]; const [k, gap] = r.hits;
  return [[0, 1, 0, r.cut, 1], ...Array.from({ length: k }, (_, i) => [r.cut + i * gap, 1, r.cut, i < k - 1 ? Math.max(.2, gap) : 99, i < k - 1 ? .6 : 1])];
};
let sndSeq = 0; const sndStop = () => { sndSeq++; for (const n of sndNow) { n.onended = null; n.stop(); } sndNow = []; for (const x of document.querySelectorAll('.play.on')) { x.classList.remove('on'); x.textContent = '▶'; } };
const sndOpen = () => { sndCtx = sndCtx || new (window.AudioContext || window.webkitAudioContext)(); sndCtx.resume(); };
// ดนตรี: เล่นวนจนกดซ้ำ กดเสียงอื่น หรือออกจากแท็บ
async function sndLoop(f, b, vol) {
  const on = b.classList.contains('on'), o = sndBuf[f]; sndStop(); if (on || !o) return; sndOpen(); const my = sndSeq; b.classList.add('on'); b.textContent = '■';
  try { o.buf = o.buf || await sndCtx.decodeAudioData(o.mp3.slice(0)); } catch (e) { if (my === sndSeq) sndStop(); throw new Error('เปิดเพลงนี้ไม่ได้'); } if (my !== sndSeq) return;
  const n = sndCtx.createBufferSource(), g = sndCtx.createGain(); n.buffer = o.buf; n.loop = true; n.loopStart = o.loop[0]; n.loopEnd = o.loop[0] + o.loop[1]; g.gain.value = vol; n.connect(g).connect(sndCtx.destination); n.start(0, o.loop[0]); sndNow = [n];
}
function sndPlay(f, b, l, vol = 1) {
  if (!l.every(x => sndBuf[x[5] || f])) return; sndOpen(); sndStop();
  const made = {}, buf = k => { if (!made[k]) { const s = sndBuf[k]; made[k] = sndCtx.createBuffer(1, s.data.length, s.rate); made[k].copyToChannel(s.data, 0); } return made[k]; }, t = sndCtx.currentTime; b.classList.add('on');
  sndNow = l.map(([at, rate, off, dur, loud, other]) => { const n = sndCtx.createBufferSource(); n.buffer = buf(other || f); n.playbackRate.value = rate; const g = sndCtx.createGain(); g.gain.value = vol * loud; n.connect(g).connect(sndCtx.destination); n.start(t + at, off, dur); return n; }); sndNow[l.length - 1].onended = () => b.classList.remove('on');
}
const sndSave = async (slot, pick, note = '') => { await slipApi('sound_pick', { slot, pick, note }); const y = scrollY; await tab('sound'); scrollTo(0, y); };
const slipApi = (fn, body) => api(fn, body, 'indiz'), jpg = s => /^[\w+/=]+$/.test(s || '') ? 'data:image/jpeg;base64,' + s : '';
const slipBadge = n => { const e = $('slipN'); e.hidden = !num(n); e.textContent = num(n); };
const slipCount = () => { if (me && !document.hidden) slipApi('slips', { srv: srv.id, state: 'pending', page: 0 }).then(r => slipBadge(r.pending), () => {}); }; setInterval(slipCount, 6e4);
// อ่าน QR ในสลิปที่รอตรวจให้เองทีละใบ (slip.js) แล้ววาดรายการใหม่ ถ้าไม่ได้เปิดหน้าต่างอยู่
const slipTags = o => SlipQR.look(o).filter(([k]) => k !== 'ok').map(([k, t]) => ` <span class="tag ${k === 'bad' ? 'bad' : ''}">${esc(t)}</span>`).join('');
const slipNote = o => `<ul class="sliplook">${SlipQR.look(o).map(([k, t]) => `<li class="${k}">${esc(t)}</li>`).join('')}</ul>`;
let slipBusy = false;
async function slipRead(o, src) { if (o.ref || !src) return; try { Object.assign(o, await slipApi('slip_ref', { id: o.id, ref: await SlipQR.scan(src) })); } catch (e) { console.warn('อ่าน QR ในสลิปไม่ได้', e.message); } }
async function slipScan() {
  if (slipBusy) return; slipBusy = true; const rows = slipRows; let n = 0;
  try { for (const o of rows) { if (o.ref != null || slipRows !== rows) continue; await slipRead(o, jpg((await slipApi('slip_img', { id: o.id })).img)); if (o.ref != null) n++; } } catch (e) { console.warn(e.message); } finally { slipBusy = false; }
  if (n && slipRows === rows && !$('ask').open && document.querySelector('[data-slipst="pending"][aria-pressed="true"]')) tab('slip');
}
async function slipSee(id) {
  const o = slipRows.find(x => x.id === id), r = await slipApi('slip_img', { id }), src = jpg(r.img), again = o.state === 'dead', open = o.state === 'pending' || again; if (open) await slipRead(o, src);
  const body = `<p><b>${esc(o.name || o.item)}</b> · ยอดที่ต้องได้ <b class="amt">฿${esc(Number(o.baht).toLocaleString('en-US'))}</b></p><p class="dim">${esc(o.email)} · ส่ง ${when(o.at)}</p>${num(o.same) ? '<p class="bad"><b>รูปนี้ถูกใช้กับรายการอื่นแล้ว</b></p>' : ''}${slipNote(o)}${src ? `<a href="${src}" download="slip-${esc(id.slice(0, 8))}.jpg"><img class="slipimg" src="${src}" alt="สลิปที่ผู้เล่นส่ง"></a>` : '<p class="dim">รูปถูกลบแล้ว (เก็บ 90 วันหลังตรวจ)</p>'}`;
  if (!open) return ask('สลิป', body, 'ปิด', false, async () => $('ask').close());
  ask(again ? 'อนุมัติรายการที่เคยไม่ผ่าน?' : 'ตรวจสลิป', `${body}<label class="tick"><input type="checkbox" id="slipOk"><span>เห็นยอดนี้เข้าบัญชีในแอปธนาคารแล้ว และยังไม่เคยใช้กับรายการอื่น</span></label>${again ? '' : `<label>ถ้าไม่อนุมัติ ใส่เหตุผล (ผู้เล่นเห็น)<input id="slipWhy" maxlength="200" placeholder="เช่น ยังไม่พบยอดเงิน"></label><button type="button" class="danger" data-slipno="${esc(id)}">ไม่อนุมัติ</button>`}`, 'อนุมัติ ให้ของเลย', false, async () => {
    if (!$('slipOk').checked) throw new Error('ตรวจยอดในแอปธนาคารแล้วติ๊กช่องก่อน'); if (o.ref == null) await slipRead(o, src); await slipApi('slip_do', { id, ok: true, why: null }); return done('อนุมัติแล้ว ของเข้าเกมภายใน 1 นาที หรือตอนเข้าเกมครั้งหน้า'); });
}
async function slipBox() {
  const b = await slipApi('slip_box', { srv: srv.id, open: null, name: null, qr: null, pp: null }), src = jpg(b.qr); qrNew = '';
  ask(`ร้านค้า ${esc(srv.name)}`, `<label>เลขพร้อมเพย์ เกมใส่ยอดตามแพ็กให้เอง<input id="qrPp" inputmode="numeric" autocomplete="off" maxlength="20" value="${esc(b.pp)}" placeholder="เบอร์มือถือ หรือเลขประจำตัว 13 หลัก"></label><img class="slipimg qr" id="ppPic" alt="ตัวอย่าง QR ยอด 69 บาท" hidden><p class="dim" id="ppMsg"></p><label>ชื่อบัญชีที่ผู้เล่นจะเห็นตอนโอน<input id="qrName" maxlength="80" value="${esc(b.name)}" required></label>
    <details ${b.pp || !src ? '' : 'open'}><summary>ใช้รูป QR แทนเลข (ผู้เล่นต้องใส่ยอดเอง)</summary><img class="slipimg qr" id="qrPic" src="${src}" alt="QR ที่ใช้อยู่" ${src ? '' : 'hidden'}><label>รูป QR<input type="file" id="qrFile" accept="image/*"></label><p class="dim">ใช้เมื่อเว้นช่องเลขพร้อมเพย์ไว้</p></details>
    <label class="tick"><input type="checkbox" id="qrOpen" ${b.open ? 'checked' : ''}><span>เปิดร้าน${b.test ? ' (เฉพาะบัญชีผู้ทดสอบ)' : ' รับเงินจริงจากผู้เล่นทุกคน'}</span></label>`, 'บันทึก', false, async () => {
    const pp = $('qrPp').value.trim(); if (pp && !PromptPay.clean(pp)) throw new Error('เลขพร้อมเพย์ไม่ถูกต้อง'); if (!pp && !src && !qrNew) throw new Error('ใส่เลขพร้อมเพย์ก่อน'); await slipApi('slip_box', { srv: srv.id, open: $('qrOpen').checked, name: $('qrName').value.trim(), qr: qrNew || null, pp }); return done('บันทึกแล้ว'); }); ppLook();
}
// ตัวอย่าง QR ให้แอดมินลองสแกนดูชื่อบัญชีก่อนเปิดร้าน
function ppLook() { const v = $('qrPp').value.trim(), id = PromptPay.clean(v); $('ppPic').hidden = !id; if (id) $('ppPic').src = PromptPay.image(id, 69, $('qrName').value.trim()); $('ppMsg').textContent = id ? 'ลองสแกนด้วยแอปธนาคาร ต้องขึ้นชื่อของคุณและยอด 69 บาท (ไม่ต้องโอน)' : v ? 'เลขยังไม่ครบหรือไม่ถูกต้อง' : ''; }
document.addEventListener('input', e => { if (e.target.id === 'qrPp' || e.target.id === 'qrName') { $('askE').textContent = ''; ppLook(); } });
async function qrRead(f) {
  const rd = new FileReader(), im = new Image(); // หน้านี้ CSP ไม่ให้ใช้ blob: จึงอ่านเป็น data:
  im.src = await new Promise((ok, no) => { rd.onload = () => ok(rd.result); rd.onerror = no; rd.readAsDataURL(f); }); await im.decode();
  const k = Math.min(1, 1200 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', .9);
}
// เมต้าฮีโร่: คิดใน meta.js  หน้านี้แค่แสดงผลและคำแนะนำ ไม่แก้ค่าในเกม
let metaRows = [], metaAi = false, sim = null, simStar = 10, simOn = false;
const CLS = { nerf: 'bad', buff: 'ok', strong: 'warn', weak: 'warn', ok: '' };
function metaHtml() {
  const u = Meta.usage(metaRows), l = Meta.judge(u, sim), H = DATA.heroes, cell = (b, id) => { const h = u.board[b].hero[id]; return h.own ? `${Meta.pct(h.rate)} <span class="dim">${h.use}/${h.own}</span>` : '-'; };
  return `<h1>เมต้าฮีโร่ ${esc(srv.name)}</h1><p class="dim lead">ดูว่าตัวไหนถูกใช้มากหรือแรงเกินในแต่ละอันดับ เป็นคำแนะนำเท่านั้น ระบบไม่แก้ค่าในเกมเอง</p>
    <div class="stats"><div><b>${u.players}</b>ผู้เล่นที่นำมาคิด</div>${Object.entries(Meta.BOARD).map(([b, t]) => `<div><b>${u.board[b].n}</b>ทีมใน${t}</div>`).join('')}</div>
    <div class="card"><h2>สรุป</h2><ul class="brief">${Meta.brief(u, sim, l).map(t => `<li>${esc(t)}</li>`).join('')}</ul>
      <div class="row"><select id="simStar" aria-label="ดาวที่จำลอง" ${simOn ? 'disabled' : ''}>${[[1, 'เหลือง 4'], [4, 'ม่วง 1'], [10, 'แดง 1'], [15, 'แดง 6']].map(([v, t]) => `<option value="${v}"${v === simStar ? ' selected' : ''}>จำลองที่ดาว${t}</option>`).join('')}</select><button class="main" id="simGo" ${simOn ? 'disabled' : ''}>${sim ? 'จำลองใหม่' : 'จำลองสู้'}</button><button id="metaCopy">คัดลอกรายงาน</button><button data-metaai aria-pressed="${metaAi}">${metaAi ? 'ไม่รวมผู้เล่น AI' : 'รวมผู้เล่น AI'}</button></div>
      <p class="dim">การจำลองให้ทีมสุ่มดาวเท่ากันสู้กัน จึงใช้ได้แม้ผู้เล่นยังน้อย ผู้เล่น AI เลือกทีมด้วยสูตรตายตัว จึงไม่รวมไว้ตั้งแต่แรก</p></div>
    <div class="card"><h2>รายตัว</h2><div class="scroll"><table class="meta"><thead><tr><th>ฮีโร่</th><th>คำแนะนำ</th>${Object.values(Meta.BOARD).map(t => `<th class="n">${t}</th>`).join('')}<th class="n">จำลองอารีน่า</th><th class="n">จำลองบอสโลก</th><th>เหตุผล</th></tr></thead><tbody>${l.map((x, i) => `${i && H[l[i - 1].id].rare === H[x.id].rare ? '' : `<tr class="rk"><td colspan="9"><b class="${H[x.id].rare}">${H[x.id].rare}</b> <span class="dim">${l.filter(y => H[y.id].rare === H[x.id].rare).length} ตัว</span></td></tr>`}<tr><td><span class="who"><img class="${H[x.id].kind}" src="../assets/heroes/faces/${x.id}.webp" alt="" width="44" height="44"><span><b>${esc(H[x.id].name)}</b><span class="dim">${esc(DATA.classes[H[x.id].cls].name || DATA.classes[H[x.id].cls])}</span></span></span></td><td><span class="tag ${CLS[x.k]}">${Meta.VERDICT[x.k]}</span></td>${Object.keys(Meta.BOARD).map(b => `<td class="n">${cell(b, x.id)}</td>`).join('')}<td class="n">${sim ? Meta.pct(sim.arena[x.id]) : '-'}</td><td class="n">${sim ? Meta.sign(sim.raid[x.id]) : '-'}</td><td class="wrap dim">${x.why.map(esc).join('<br>') || '-'}</td></tr>`).join('')}</tbody></table></div>
      <p class="dim">ช่องอันดับ = คนที่มีตัวนั้นเลือกใช้กี่ % (ใช้/มี) ไม่นับคนที่ยังไม่พ้นด่าน ${stageName(Meta.RULE.best)} ต้องมีข้อมูลตัวละ ${Meta.RULE.need} คนขึ้นไปจึงนำมาแนะนำ จำลองอารีน่า 50% = สมดุล จำลองบอสโลกเทียบกับฮีโร่ระดับเดียวกัน</p></div>${soulCards()}`;
}
function simRun() {
  simOn = true; simStar = +$('simStar').value; const L = Meta.lab(simStar), go = () => { const end = Date.now() + 40; let ok = false; while (!ok && Date.now() < end) ok = L.step(2); const b = $('simGo'); if (b) { b.disabled = true; b.textContent = `กำลังจำลอง ${Meta.pct(L.part)}`; } if (!ok) return setTimeout(go); simOn = false; sim = L.result(); if (cur === 'meta' && b) $('main').innerHTML = metaHtml(); }; $('simStar').disabled = true; go();
}
const isAi = r => String(r.email).endsWith('@ai.indiz'); // ผู้เล่น AI จาก supabase/ai.sql
const flags = r => (isAi(r) ? '<span class="tag">AI</span> ' : r.google ? '<span class="tag ok">ผูก Google แล้ว</span> ' : '<span class="tag warn">ยังไม่ผูก</span> ') + (r.banned ? '<span class="tag bad">ระงับ</span> ' : '') + (r.hidden ? '<span class="tag">ซ่อน</span> ' : '') + (r.pending ? `<span class="tag">รอรับ ${num(r.pending)}</span>` : '');
const pager = (p, n, k) => n > 1 ? `<div class="row pager"><button data-${k}="${p - 1}" ${p ? '' : 'disabled'}>ก่อนหน้า</button><span>หน้า ${p + 1}</span><button data-${k}="${p + 1}" ${p + 1 < n ? '' : 'disabled'}>ถัดไป</button></div>` : '';
async function draw(f) {
  const n = ++seq; $('main').setAttribute('aria-busy', 'true');
  try { const h = await f(); if (n === seq && me) { $('main').innerHTML = h; showOps(); } } catch (e) { if (n === seq && me) $('main').innerHTML = `<div class="card"><p class="bad">${esc(e.message)}</p><button data-retry>ลองใหม่</button></div>`; }
  $('main').removeAttribute('aria-busy');
}
let again = () => {}; const run = f => { again = () => draw(f); return again(); };
// ข้อมูลบอสดันเจี้ยนพิเศษ: ผู้ใช้ให้ซ่อนจากผู้เล่น ดูได้เฉพาะที่นี่ อ่านจากระบบจริงทั้งหมด
function soulCards() {
  const S = DATA.souls, G = S.gear, E = DATA.elements, R = DATA.runes;
  return Object.values(S.list).map(d => { const h = DATA.heroes[d.hero], g = Core.soulGear(d), t = starInfo(d.star), lose = Object.keys(E).find(k => E[k].beats === h.kind), x = v => 'x' + v.toFixed(2), sets = G.sets[h.cls];
    const rows = [['บอส', `${h.name} ${t.name} ${t.n} ใช้สกิลได้ครบ`], ['รูนของบอส', `${G.star} ดาว +${G.lv} ครบ ${R.slots.length} เม็ด ชุด${[...new Set(sets)].map(k => R.sets[k].name).join(' ')}`], ['ความยากพื้นฐาน', `เท่ากับด่าน ${stageName(S.lv)}`], ['ธาตุบอส', `${E[h.kind].name}${lose ? ` (แพ้ธาตุ${E[lose].name})` : ''}`], ['ดาวกับรูนทำให้แรงขึ้น', `โจมตี ${x(g.atk)} ความอึด ${x(g.hp)} โอกาสคริ ${Math.round(g.crit * 100)}%`], ['เวลาสู้บอส', d.duel.time < Infinity ? `${d.duel.time} วินาที` : 'ไม่จำกัด']];
    return `<div class="card"><h2>บอสดันเจี้ยนพิเศษ ${esc(d.name)} (${esc(S.name)})</h2><p class="dim">ผู้เล่นไม่เห็นข้อมูลนี้ในหน้าเตรียมสู้</p><div class="scroll"><table><tbody>${rows.map(([k, v]) => `<tr><td>${k}</td><td>${esc(v)}</td></tr>`).join('')}</tbody></table></div></div>`; }).join('');
}
function tab(t) { if (sndNow[0]?.loop) sndStop(); cur = t; for (const b of document.querySelectorAll('[data-tab]')) b.dataset.tab === t ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'); scrollTo(0, 0); return run(TAB[t]); }

// ---------- รายการแก้ค่า: ใช้ทั้งแจกทุกคนและแก้รายคน  target = ผู้เล่นที่เปิดอยู่ (null = ทุกคน)
let ops = [], target = null;
const opText = o => Object.entries({ set: (o || {}).set || {}, add: (o || {}).add || {} }).flatMap(([h, l]) => Object.entries(l).map(([k, v]) => `${esc(OPS[k] ? OPS[k][0] : k)} ${h === 'set' ? '= ' : v > 0 ? '+' : ''}${esc(num(v).toLocaleString('en-US'))}`)).join(', ');
const pack = () => { const o = {}; for (const [k, h, v] of ops) (o[h] = o[h] || {})[k] = v; return o; };
const opGroup = k => { const [a, id] = k.split('.'); return a === 'hero' ? 'ฮีโร่ ' + DATA.heroes[id].name : a === 'relic' ? 'สมบัติ' : a === 'rune' ? 'รูน 6 ดาว +15 ' + DATA.runes.sets[id].name : a === 'rune4' ? 'รูนแถว 4 ' + DATA.runes.row4.kinds[id.split('_')[0]].name : a === 'mat' || a === 'card' ? 'หินและภูตธาตุ' : 'ทั่วไป'; };
const opList = () => { const g = {}; for (const k in OPS) (g[opGroup(k)] = g[opGroup(k)] || []).push(k); return Object.entries(g).map(([t, l]) => `<optgroup label="${esc(t)}">${l.map(k => `<option value="${k}">${esc(OPS[k][0])}</option>`).join('')}</optgroup>`).join(''); };
// ปุ่มลัด [ข้อความ, ช่อง, จำนวน] กดแล้วเข้ารายการทันที ไม่ต้องเลือกช่องเอง
const QUICK = [['พรีเมียม+ 30 วัน', 'plus', 30], ['พรีเมียม+ 7 วัน', 'plus', 7], ['พรีเมียม 30 วัน', 'premium', 30], ['ตั๋วสุ่ม 10 ใบ', 'ticket', 10], ['กล่องสุ่ม SSR 1 กล่อง', 'box.ssr', 1], ['กล่องเลือก SSR 1 กล่อง', 'box.pick', 1], ...Object.keys(DATA.ur).flatMap(k => [[`UR ${DATA.ur[k].name} (ทดสอบ)`, `hero.${k}.lv`, 1], [`UR ${DATA.ur[k].name} แดง 6 (ทดสอบ)`, `hero.${k}.star`, DATA.maxStar - 1]])]; // ฮีโร่ UR ได้จากตรงนี้ที่เดียว
// รูนสำเร็จรูป: เกมให้ไม่เกิน 10 เม็ดต่อรายการ (madeAdd ใน core.js) เกินแล้วผู้เล่นได้ไม่ครบ
const runeBad = (k, h, v) => /^rune4?\./.test(k) && !(h === 'add' && Number.isInteger(v) && v >= 1 && v <= 10) ? 'รูนสำเร็จรูปส่งได้ครั้งละ 1 ถึง 10 เม็ด แบบเพิ่มเท่านั้น' : '';
const putOp = (k, h, v) => { ops = ops.filter(o => o[0] !== k).concat([[k, h, v]]); };
// อ่านช่องที่กรอกค้างไว้ คืนข้อความเตือนถ้ายังกรอกไม่ครบ ('' = เข้ารายการแล้วหรือไม่มีอะไรค้าง)
function takeForm() {
  const raw = $('opV').value.trim(), k = $('opK').value, h = $('opH').value, v = Number(raw);
  if (!raw) return $('opK').selectedIndex > 0 ? `เลือก "${OPS[k][0]}" ไว้แต่ยังไม่ได้ใส่จำนวน` : '';
  if (!Number.isFinite(v) || (h === 'add' && !v)) return 'จำนวนไม่ถูกต้อง';
  const no = runeBad(k, h, v); if (no) return no;
  putOp(k, h, v); $('opV').value = ''; $('opK').selectedIndex = 0; $('opH').selectedIndex = 0; showOps(); return '';
}
// หน้าต่างโค้ดหลังสร้างหรือกดดู: โค้ดเดียวคัดลอกเป็นข้อความพร้อมวิธีใช้ หลายโค้ดคัดลอกบรรทัดละโค้ด
let codePage = 0, codeMsg = '';
const forCode = () => cur === 'code' && !target;
function codeDlg(title, codes, more = '') {
  const l = codes.map(String), link = new URL('../', location.href).href; codeMsg = l.length > 1 ? l.join('\n') : `ไอเทมโค้ด Indiz Idle: ${l[0]}\nเข้าเกม ${link}\nเลือกเซิร์ฟเวอร์ ${srv.name} เข้าบัญชี แล้วกดตั้งค่า > กรอกไอเทมโค้ด`;
  const d = $('ask'); d.innerHTML = `<h1>${title}</h1>${l.length > 1 ? `<textarea class="codetxt" rows="6" readonly aria-label="โค้ดทั้งหมด">${esc(l.join('\n'))}</textarea>` : `<p class="codetxt">${esc(l[0])}</p>`}${more}<div class="row"><button type="button" data-no>ปิด</button><button type="button" class="main" data-codecopy>${l.length > 1 ? 'คัดลอกทุกโค้ด' : 'คัดลอกพร้อมวิธีใช้'}</button></div>`; if (!d.open) d.showModal();
}
async function codeSee(grp) {
  const r = await api('code_see', { grp }), left = r.codes.filter(c => !num(c.top) || num(c.used) < num(c.top)); const many = r.codes.length > 1;
  codeDlg(many ? `โค้ดที่ยังไม่ถูกใช้ ${left.length} / ${r.codes.length}` : 'ไอเทมโค้ด', (many && left.length ? left : r.codes).map(c => c.code), `<h2>คนที่ใช้แล้ว ${r.uses.length}${r.uses.length === 200 ? ' คนล่าสุด' : ''}</h2><div class="scroll"><table><tbody>${r.uses.map(u => `<tr><td>${name(u.name)}<br><span class="dim">${esc(u.email)}</span></td><td>${many ? esc(u.code) + '<br>' : ''}<span class="dim">${when(u.at)}</span></td></tr>`).join('') || '<tr><td class="dim">ยังไม่มีใครใช้</td></tr>'}</tbody></table></div>`);
}
async function codeNew() {
  const miss = takeForm(); if (miss) throw new Error(miss); const o = pack(); if (!ops.length) throw new Error('ใส่ของที่จะแจกก่อน'); if (mailFix(o)) throw new Error('โค้ดใช้ได้เฉพาะการเพิ่มของ');
  const whole = (id, lo, hi, t) => { const v = Number($(id).value); if ($(id).value.trim() === '' || !Number.isInteger(v) || v < lo || v > hi) throw new Error(`${t}ต้องอยู่ระหว่าง ${lo.toLocaleString('en-US')} ถึง ${hi.toLocaleString('en-US')}`); return v; };
  const each = $('cMode').value === 'each', code = each ? '' : $('cName').value.replace(/[\s-]/g, '').toUpperCase(), n = each ? whole('cN', 2, 200, 'จำนวนโค้ด') : 1, top = each ? 1 : whole('cTop', 0, 100000, 'จำนวนคน'), days = whole('days', 0, 365, 'จำนวนวัน');
  if (code && !/^[A-Z0-9]{4,20}$/.test(code)) throw new Error('โค้ดต้องเป็นตัวอักษรอังกฤษหรือตัวเลข 4 ถึง 20 ตัว');
  const key = crypto.randomUUID(), title = $('title').value.trim(), note = $('note').value.trim();
  ask(`สร้างโค้ดใน ${esc(srv.name)}?`, `<p><b>${each ? `${n} โค้ด โค้ดละ 1 คน` : `${code ? esc(code) : 'สุ่มโค้ดให้'} · ${top ? `ใช้ได้ ${top.toLocaleString('en-US')} คน` : '<span class="bad">ไม่จำกัดคน</span>'}`}</b> · ${days ? `ใช้ได้ ${days} วัน` : 'ไม่หมดเวลา'}</p><p>แต่ละคนได้ ${opText(o)}</p>`, 'สร้างโค้ด', false, async () => {
    const r = await api('code_new', { ops: o, title, note, key, code, n, top, days }); codePage = 0; await tab('code'); codeDlg('สร้างแล้ว ส่งให้เพื่อนได้เลย', r.codes); });
}
const codeForm = `<div class="mailf"><label>รูปแบบ<select id="cMode"><option value="one">โค้ดเดียว ใช้ได้หลายคน</option><option value="each">หลายโค้ด โค้ดละ 1 คน</option></select></label><label data-m="one">ตั้งโค้ดเอง (ว่าง = สุ่มให้)<input id="cName" maxlength="24" autocomplete="off" spellcheck="false" placeholder="เช่น FRIEND2027"></label><label data-m="one">ใช้ได้กี่คน (0 = ไม่จำกัด)<input id="cTop" type="number" min="0" max="100000" step="1" value="10"></label><label data-m="each" hidden>กี่โค้ด<input id="cN" type="number" min="2" max="200" step="1" value="10"></label><label>ใช้ได้กี่วัน (0 = ไม่หมดเวลา)<input id="days" type="number" min="0" max="365" step="1" value="30"></label></div><input type="hidden" id="kind" value="gift">`;
const builder = (one, code) => `<div class="compose"><div class="card"><h2>1. ของที่ส่ง</h2><div class="row quick">${QUICK.map(([t], i) => `<button type="button" data-quick="${i}">+ ${t}</button>`).join('')}</div><form class="build" id="addOp"><select id="opK" aria-label="ช่อง">${opList()}</select>
  <select id="opH" aria-label="วิธี"><option value="add">เพิ่ม / ลด</option>${one ? '<option value="set">ตั้งเป็น</option>' : ''}</select><input id="opV" type="number" step="1" placeholder="จำนวน" aria-label="จำนวน" required><button>ใส่รายการ</button></form>
  <div id="ops"></div>
  <h2>${code ? '2. โค้ดและข้อความ' : '2. ข้อความ'}</h2>${code ? codeForm : `<div class="mailf"><label>ประเภท<select id="kind">${Object.entries(MAILS).map(([k, t]) => `<option value="${k}">${t}</option>`).join('')}</select></label><label>รับได้กี่วัน (0 = ตลอด)<input id="days" type="number" min="0" max="365" step="1" value="30"></label></div>`}
  <label>หัวข้อ<input id="title" maxlength="60" placeholder="${code ? 'ไม่ใส่ = ของจากไอเทมโค้ด' : 'ไม่ใส่ = ใช้ชื่อประเภท'}"></label><label>ข้อความถึงผู้เล่น<textarea id="note" maxlength="500" rows="4"></textarea></label></div>
  <div class="card side"><h2>3. ${code ? 'ตรวจแล้วสร้าง' : 'ตรวจแล้วส่ง'}</h2><p id="how" class="dim"></p><div id="peek"></div><p id="opMsg" class="bad" role="alert"></p><button class="main" id="send" disabled>${code ? 'ตรวจแล้วสร้างโค้ด' : 'ตรวจแล้วส่ง'}</button></div></div>`;
// ตัวอย่างจดหมายแบบที่ผู้เล่นเห็น
function peek(fix) {
  const k = $('kind').value, d = Math.round(Number($('days').value)), t = $('title').value.trim(), n = $('note').value.trim(), o = opText(pack());
  $('peek').innerHTML = fix ? `<div class="letter fix"><b>แก้ค่าในบัญชี</b><p>${o}</p></div>` : `<div class="letter"><small>${MAILS[k]}</small><b>${esc(t || (forCode() ? 'ของจากไอเทมโค้ด' : MAILS[k] + 'จากทีมงาน'))}</b>${n ? `<p class="pre">${esc(n)}</p>` : ''}${o ? `<p class="got">${o}</p>` : ''}<small>${forCode() ? 'กรอกโค้ดแล้วกดรับในกล่องจดหมายได้ 30 วัน' : d > 0 ? `รับได้ภายใน ${d} วัน` : 'ไม่หมดเวลา'}</small></div>`;
}
function showOps() {
  const e = $('ops'); if (!e) return; const fix = mailFix(pack()); $('send').disabled = !ops.length && (forCode() || !$('note').value.trim()) && !$('opV').value.trim() || !!(target && !target.save);
  $('how').textContent = forCode() ? 'จดหมายแบบที่เพื่อนเห็นหลังกรอกโค้ด' : fix ? 'มีการตั้งค่าหรือลดค่า: มีผลทันที ไม่เข้ากล่องจดหมาย ผู้เล่นไม่ต้องกดรับ' : 'เข้ากล่องจดหมาย ผู้เล่นกดรับเอง ส่งข้อความอย่างเดียวได้'; peek(fix); if (!ops.length) return e.innerHTML = `<p class="dim">${target && !target.save ? 'ผู้เล่นนี้ยังไม่มีเซฟในบัญชี' : 'ยังไม่มีรายการ'}</p>`;
  const r = target && target.save && applyOps(target.save, pack()), at = k => r && r.list.find(x => x[0] === k);
  e.innerHTML = `<div class="scroll"><table><tbody>${ops.map(([k, h, v], i) => `<tr><td>${esc(OPS[k][0])}</td><td>${h === 'set' ? '=' : v > 0 ? '+' : ''}${esc(v.toLocaleString('en-US'))}</td><td>${!target ? '' : at(k) ? `${big(at(k)[1])} → <b>${big(at(k)[2])}</b>` : '<span class="bad">ไม่มีผล (เต็มหรือค่าเดิม)</span>'}</td><td><button data-del="${i}" aria-label="ลบรายการ">ลบ</button></td></tr>`).join('')}</tbody></table></div>`;
}

// ---------- ผู้เล่นรายคน  pane = แท็บย่อยที่เปิดอยู่ (จำไว้ตอนวาดใหม่หลังส่งของหรือกู้เซฟ)
let pane = 'info';
const PANE = { info: 'ภาพรวม', send: 'ส่งของ / แก้ค่า', mail: 'ที่ส่งไป', rolls: 'อัญเชิญ', backup: 'เซฟสำรอง', audit: 'ประวัติ' };
const box = (id, h) => `<section id="p-${id}" ${id === pane ? '' : 'hidden'}>${h}</section>`;
function showPane(p) { pane = p; for (const k in PANE) $('p-' + k).hidden = k !== p; for (const b of document.querySelectorAll('[data-pane]')) b.setAttribute('aria-pressed', b.dataset.pane === p); }
const player = email => async () => {
  const [r, rl] = await Promise.all([api('get', { email }), api('rolls', { email }).then(x => x.list, () => null)]), s = r.save && cleanSave(r.save); target = { email, save: s, banned: r.banned, hidden: r.hidden }; ops = [];
  const kv = s ? [['เล่นจริง', num(r.days) + ' วัน'], ['ตั้งแต่สมัคร', since(r.created) + ' วัน'], ['เช็คอินแล้ว', big(s.checkin.n) + ' ครั้ง'], ['ด่านสูงสุด', stageName(s.best)], ['หอคอย', s.tower ? 'ชั้น ' + s.tower : '-'], ['คะแนนอารีน่า', big(s.arena.pts)], ['กำจัดมอนสเตอร์', big(s.kills)], ['เพชร', big(s.gems)], ['ตั๋วสุ่ม', big(s.ticket)], ['ทอง', big(s.gold)], ['เลเวลผู้เล่น', new Core.Game(s).playerExp().lv], ['อัญเชิญ', big(s.pulls)], ['หินเสริมรูน', big(s.runes.stone)], ['รูน', s.runes.list.length], ['พรีเมียมถึง', s.shop.until > Date.now() ? when(s.shop.until) : '-']] : [], hs = s ? Object.entries(s.heroes).sort((a, b) => b[1].star - a[1].star || b[1].lv - a[1].lv) : [], cnt = { mail: r.mail.length, backup: r.backups.length, audit: r.audit.length };
  return `<div class="row"><button class="ghost" data-tab="${cur}">← กลับ</button><button class="ghost" data-retry>รีเฟรช</button></div>
    <div class="card head">${hs.length ? `<img src="../assets/heroes/covers/${hs[0][0]}.webp" alt="">` : ''}<div><h1>${name(s && s.name)} ${flags(r)}</h1><p class="mailad">${esc(r.email)}</p><p class="dim">สมัคร ${when(r.created)} · เล่นล่าสุด ${ago(r.seen)}</p>${r.banned ? `<p class="bad">เหตุผลที่ระงับ: ${esc(r.banned)}</p>` : ''}</div>
      <div class="row acts"><button data-hide>${r.hidden ? 'แสดงบนอันดับ' : 'ซ่อนจากอันดับ'}</button><button data-ban class="${r.banned ? '' : 'danger'}">${r.banned ? 'ปลดระงับ' : 'ระงับบัญชี'}</button></div></div>
    <div class="tabs">${Object.entries(PANE).map(([k, t]) => `<button data-pane="${k}" aria-pressed="${k === pane}">${t}${cnt[k] ? ` <i>${cnt[k]}</i>` : ''}</button>`).join('')}</div>
    ${box('info', `<div class="card">${s ? `<div class="stats">${kv.map(([k, v]) => `<div><b>${esc(v)}</b>${esc(k)}</div>`).join('')}</div><div class="mats">${Object.entries(DATA.mats).map(([k, t]) => `<span><img src="../assets/items/materials/${k}.png" alt="">${esc(t)} <b>${big(s.mats[k])}</b></span>`).join('')}</div><h2>ฮีโร่ ${hs.length} ตัว</h2><div class="heroes">${hs.map(([id, h]) => { const i = starInfo(h.star); return `<div><img src="../assets/heroes/covers/${id}.webp" alt="" loading="lazy"><b>${esc(DATA.heroes[id].name)}</b>Lv.${h.lv}<br>${esc(i.name)} ${i.n}★${h.dup ? ` · ซ้ำ ${h.dup}` : ''}</div>`; }).join('')}</div>` : '<p>ยังไม่มีเซฟ หรือเซฟอ่านไม่ได้</p>'}</div>`)}
    ${box('send', `<p class="dim lead">ของที่เพิ่มเข้ากล่องจดหมายให้ผู้เล่นกดรับ การตั้งค่าหรือลดค่ามีผลเอง ถ้ากำลังเล่นอยู่เห็นภายใน 1 นาที ไม่งั้นตอนเข้าเกมครั้งหน้า ค่าเดิมถูกเก็บเป็นเซฟสำรองก่อน ค่าหลังลูกศรคิดจากเซฟล่าสุดในบัญชี</p>${builder(true)}`)}
    ${box('mail', `<div class="card"><h2>ของและการแก้ค่าที่ส่งไป</h2><div class="scroll"><table><tbody>${r.mail.map(m => `<tr><td>${when(m.at)}</td><td class="wrap">${mailHead(m)}${opText(m.ops)}${m.note ? `<br><span class="dim">${esc(m.note)}</span>` : ''}</td><td>${m.done ? '<span class="tag ok">รับแล้ว</span>' : m.until && Date.parse(m.until) < Date.now() ? '<span class="tag bad">หมดเวลา</span>' : `<button data-cancel="${num(m.id)}">ยกเลิก</button>`}</td></tr>`).join('') || '<tr><td class="dim">ยังไม่มี</td></tr>'}</tbody></table></div></div>`)}
    ${box('rolls', `<div class="card"><h2>ประวัติการอัญเชิญบนเซิร์ฟเวอร์</h2><p class="dim">200 ครั้งล่าสุด แก้ไม่ได้ ใช้ตรวจเมื่อผู้เล่นแจ้งปัญหา การันตี = นับต่อมากี่ครั้งหลังกดครั้งนั้น</p>${rollLog(rl)}</div>`)}
    ${box('backup', `<div class="card"><h2>เซฟสำรอง</h2><p class="dim">เซฟปัจจุบันจะถูกเก็บไว้ก่อนกู้ทุกครั้ง</p><div class="scroll"><table><tbody>${r.backups.map(b => `<tr><td>${when(b.at)}${b.day ? ' <span class="tag ok">รายวัน</span>' : ''}</td><td>ด่าน ${num(b.best) ? stageName(num(b.best)) : '-'}</td><td>เพชร ${big(b.gems)}</td><td><button data-restore="${num(b.id)}">กู้</button></td></tr>`).join('') || '<tr><td class="dim">ยังไม่มี</td></tr>'}</tbody></table></div></div>`)}
    ${box('audit', `<div class="card"><h2>ประวัติจากแอดมิน</h2>${audit(r.audit)}</div>`)}`;
};
// 1 แถวในสมุดการสุ่ม (supabase/gacha.sql): กดอะไร จ่ายเท่าไหร่ ได้ใคร
const ROLL = { pull: 'สุ่ม', box: 'กล่อง SSR', mile: 'ภารกิจตู้', new: 'เริ่มเกมใหม่' };
const rollLog = l => !l ? '<p class="dim">เซิร์ฟเวอร์นี้ยังไม่มีสมุดการสุ่ม</p>' : `<div class="scroll"><table><tbody>${l.map(w => { const a = w.arg || {}, o = w.out || {}, n = {}; for (const id of o.ids || []) n[id] = (n[id] || 0) + 1; const b = Object.hasOwn(DATA.banners, a.banner) ? DATA.banners[a.banner].name : a.banner || '', pay = [num(o.ticket) && `ตั๋ว ${num(o.ticket)}`, num(o.gems) && `เพชร ${big(o.gems)}`].filter(Boolean).join(' + ') || (o.how === 'free' ? 'ฟรีรายวัน' : '');
  return `<tr><td>${when(w.at)}</td><td>${ROLL[w.kind] || esc(w.kind)}${num(a.n) ? ' ' + num(a.n) : ''}<br><span class="dim">${esc(b)}</span></td><td>${pay || '-'}</td><td class="wrap">${Object.entries(n).map(([id, c]) => { const h = Object.hasOwn(DATA.heroes, id) ? DATA.heroes[id] : { name: id, rare: '' }, t = `${esc(h.name)} ${esc(h.rare)}${c > 1 ? ' x' + c : ''}`; return h.rare === 'SSR' ? `<b>${t}</b>` : t; }).join(', ') || '-'}</td><td class="dim">SSR ${num((w.st || {}).ssr)} · ใหม่ ${num((w.st || {}).pity)}</td></tr>`; }).join('') || '<tr><td class="dim">ยังไม่มี</td></tr>'}</tbody></table></div>`;
const mailHead = m => m.kind === 'fix' ? '<span class="tag">แก้ค่า</span> ' : MAILS[m.kind] ? `<span class="tag">${MAILS[m.kind]}</span> ${m.title ? `<b>${esc(m.title)}</b><br>` : ''}` : '';
const ACT = { soul_new: 'ตั้งวันเปิดดันพิเศษ', soul_set: 'แก้วันดันพิเศษ', soul_off: 'ปิดดันพิเศษ', soul_del: 'ลบวันเปิดดันพิเศษ', banner_new: 'สร้างตู้กาชา', banner_set: 'แก้ตู้กาชา', banner_off: 'ปิดตู้กาชา', banner_del: 'ลบตู้กาชา', dev_add: 'เพิ่มทีมงาน', dev_del: 'ถอนทีมงาน', send: 'แก้/ส่งของ', send_all: 'ส่งทุกคน', cancel: 'ยกเลิกรายการ', flag: 'เปลี่ยนสถานะ', restore: 'กู้เซฟ', slip_ok: 'อนุมัติสลิป', slip_no: 'ไม่อนุมัติสลิป', slip_box: 'ตั้งค่าร้าน', code_new: 'สร้างไอเทมโค้ด', code_off: 'ปิดโค้ด', code_on: 'เปิดโค้ด', guard: 'ตรวจเซฟผิดปกติ' };
const audit = (l, all) => `<div class="scroll"><table><tbody>${l.map(a => { const d = a.data || {}; return `<tr><td>${when(a.at)}</td><td>${esc(ACT[a.act] || a.act)}</td>${all ? `<td>${a.email ? `<button class="link" data-open="${esc(a.email)}">${esc(a.email)}</button>` : a.act === 'slip_box' || /^(code|dev|banner|soul)_/.test(a.act) ? '-' : 'ทุกคน'}</td>` : ''}<td class="wrap">${/^dev_/.test(a.act) ? esc(d.who) : /^soul_/.test(a.act) ? `<b>${soulName(d.soul)}</b>${d.stop ? `<br><span class="dim">${when(d.start)} ถึง ${when(d.stop)}</span>` : ''}` : d.banner ? `<b>${esc(d.title)}</b>${Array.isArray(d.ssr) ? `<br>${d.ssr.map(hname).join(' ')}<br><span class="dim">${when(d.start)} ถึง ${d.stop ? when(d.stop) : 'ไม่มีกำหนด'}</span>` : ''}` : ''}${d.code ? `<b>${esc(d.code)}</b>${num(d.n) > 1 ? ` และอีก ${num(d.n) - 1} โค้ด` : ''} ` : ''}${d.item ? `${esc((DATA.shop.find(p => p.id === d.item) || {}).name || d.item)} ฿${num(d.baht)}${d.why ? ' · ' + esc(d.why) : ''}` : a.act === 'slip_box' ? `${d.open ? 'เปิดร้าน' : 'ปิดร้าน'} · ${esc(d.name)}${d.pp ? ` · พร้อมเพย์${esc(d.pp)}` : ''}${d.qr ? ' · เปลี่ยนรูป QR' : ''}` : d.ops ? mailHead(d) + opText(d.ops) + (d.note ? `<br><span class="dim">${esc(d.note)}</span>` : '') : a.act === 'flag' ? (d.banned ? 'ระงับ: ' + esc(d.banned) : 'ไม่ระงับ') + (d.hidden ? ' · ซ่อน' : '') : d.backup ? 'ชุดที่ ' + num(d.backup) : ''}</td><td class="dim">${esc(a.who)}</td></tr>`; }).join('') || '<tr><td class="dim">ยังไม่มี</td></tr>'}</tbody></table></div>`;

// ---------- ยืนยันก่อนทำทุกครั้ง  key สร้างครั้งเดียวต่อหน้าต่าง กดซ้ำจึงไม่แจกซ้ำ
let act = null;
function ask(title, body, yes, danger, f) { act = f; const d = $('ask'); d.innerHTML = `<form id="askF"><h1>${title}</h1>${body}<p class="bad" id="askE" role="alert"></p><div class="row"><button type="button" data-no>ไม่ทำ</button><button class="${danger ? 'danger' : 'main'}" id="yes">${yes}</button></div></form>`; if (!d.open) d.showModal(); }
const done = m => { $('ask').close(); toast(m); return target ? run(player(target.email)) : tab(cur); };
async function send() {
  const miss = takeForm(); if (miss) throw new Error(miss); // กรอกไว้แต่ลืมกด "ใส่รายการ" ก็ต้องไม่หาย
  const o = pack(), note = $('note').value.trim(), title = $('title').value.trim(), kind = $('kind').value, days = Math.round(Number($('days').value)), fix = mailFix(o); if (!(days >= 0 && days <= 365)) throw new Error('จำนวนวันต้องอยู่ระหว่าง 0 ถึง 365');
  const key = crypto.randomUUID(), t = target, n = t ? 0 : num((await api('me')).members);
  ask(t ? 'ส่งให้ผู้เล่นนี้?' : `ส่งทุกคนใน ${esc(srv.name)} (ประมาณ ${n} บัญชี)?`, `<p>${fix ? '<span class="tag">แก้ค่า</span> มีผลทันที' : `<span class="tag">${MAILS[kind]}</span> <b>${esc(title || MAILS[kind] + 'จากทีมงาน')}</b> · ${days ? `รับได้ ${days} วัน` : 'ไม่หมดเวลา'}`}</p><p>${opText(o) || '<b class="bad">ไม่มีของแนบ ผู้เล่นจะได้แค่ข้อความ</b>'}</p>${note ? `<p class="dim pre">${esc(note)}</p>` : ''}<p class="dim">${t ? esc(t.email) : 'ผู้เล่นรับไปแล้วจะเรียกคืนพร้อมกันไม่ได้'}</p>`, 'ส่งเลย', !t, async () => { const r = await api('send', { email: t && t.email, ops: o, note, key, title, kind, days }); if (t) pane = 'mail'; return done(r.again ? 'รายการนี้ส่งไปแล้ว' : `ส่งแล้ว ${r.count} บัญชี`); });
}

document.addEventListener('submit', async e => {
  e.preventDefault(); const id = e.target.id;
  if (id === 'login') { const b = e.target.querySelector('button'); b.disabled = true; try { session(await post('/auth/v1/token?grant_type=password', { email: $('em').value.trim(), password: $('pw').value })); await enter(); } catch (x) { login(x.status === 400 ? 'อีเมลหรือรหัสผ่านไม่ถูกต้อง' : x.message); } }
  else if (id === 'find') { st = { ...st, q: $('q').value.trim(), sort: $('sort').value, page: 0 }; tab('players'); }
  else if (id === 'devAdd') { const b = e.target.querySelector('button'), m = $('devE').value.trim(); b.disabled = true; $('devMsg').textContent = ''; try { await slipApi('dev', { email: m, on_: true }); toast('เพิ่มแล้ว'); await tab('devs'); } catch (x) { if ($('devMsg')) { $('devMsg').textContent = x.message; b.disabled = false; } } }
  else if (id === 'addOp') $('opMsg').textContent = takeForm();
  else if (id === 'askF') { const b = $('yes'); b.disabled = true; $('askE').textContent = ''; try { await act(); } catch (x) { if ($('askE')) { $('askE').textContent = x.message; b.disabled = false; } } }
});
document.addEventListener('input', e => { if (['note', 'title', 'kind', 'days', 'opV'].includes(e.target.id)) showOps(); });
document.addEventListener('change', async e => {
  if (['sStart', 'sStop'].includes(e.target.id)) return soulDraw();
  if (e.target.id === 'bUp' || e.target.closest('#bMore')) return banDraw();
  if (e.target.id === 'qrFile') { const f = e.target.files[0]; if (!f) return; qrNew = ''; $('askE').textContent = ''; try { const d = await qrRead(f); if (!$('qrPic')) return; qrNew = d.split(',')[1]; $('qrPic').src = d; $('qrPic').hidden = false; } catch (x) { $('askE').textContent = 'เปิดรูปนี้ไม่ได้'; } return; }
  if (e.target.id === 'cMode') { for (const x of document.querySelectorAll('[data-m]')) x.hidden = x.dataset.m !== e.target.value; return; }
  if (e.target.id === 'srv') { try { sessionStorage.setItem(SKEY, e.target.value); } catch (x) { /* เปลี่ยนไม่ได้ */ } return location.reload(); } if (e.target.id === 'sort') $('find').requestSubmit(); });
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset, t = target;
  if (d.tab) { target = null; tab(d.tab); }
  else if (b.id === 'simGo') simRun();
  else if ('metaai' in d) { metaAi = !metaAi; tab('meta'); }
  else if (b.id === 'metaCopy') { const u = Meta.usage(metaRows); navigator.clipboard.writeText(Meta.report(u, sim, Meta.judge(u, sim), srv.name + (sim ? ` (จำลองเลขดาว ${sim.star})` : ''))).then(() => toast('คัดลอกแล้ว'), () => toast('คัดลอกไม่ได้')); }
  else if (b.id === 'out') { const a = me && me.at; keep(null); login(); if (a) post('/auth/v1/logout', {}, a).catch(() => {}); }
  else if (d.pane) showPane(d.pane);
  else if (d.open) { pane = 'info'; scrollTo(0, 0); run(player(d.open)); }
  else if ('google' in d) { st = { ...st, google: d.google === '' ? null : d.google === '1', page: 0 }; tab('players'); }
  else if (d.page) { st.page = +d.page; tab('players'); }
  else if (d.log) { logPage = +d.log; tab('log'); }
  else if (d.play) { const r = sndRow(d.row) || {}; if (r.loop) sndLoop(d.play, b, r.vol).catch(x => toast(x.message)); else sndPlay(d.play, b, sndParts(r, d.play), (r.opts?.find(o => o[0] === d.play) || [])[2] || r.vol); }
  else if (d.snd) { if (b.getAttribute('aria-pressed') === 'true') return; b.disabled = true; sndSave(d.snd, d.f).then(() => { toast('บันทึกแล้ว'); const x = document.querySelector(`[data-snd="${d.snd}"][data-f="${d.f}"]`); if (x) x.focus({ preventScroll: true }); }, x => { b.disabled = false; toast(x.message); }); }
  else if (d.sndno) ask(`สร้าง "${esc(sndRow(d.sndno).name)}" ใหม่?`, '<label>อยากได้เสียงแบบไหน (ไม่ใส่ก็ได้)<input id="sndNote" maxlength="300" placeholder="เช่น ทุ้มกว่านี้ สั้นกว่านี้"></label>', 'บันทึก', false, async () => { await sndSave(d.sndno, '', $('sndNote').value); $('ask').close(); toast('บันทึกแล้ว'); });
  else if ('devcopy' in d) navigator.clipboard.writeText(new URL('../?dev=1', location.href).href).then(() => toast('คัดลอกแล้ว'), () => toast('คัดลอกไม่ได้'));
  else if (d.devdel) ask('ถอนทีมงานคนนี้?', `<p><b>${esc(d.devdel)}</b></p><p>หลุดจากเซิร์ฟเวอร์ทดสอบทันที เซฟยังอยู่ เพิ่มกลับได้ ไม่กระทบเซิร์ฟเวอร์ CBT</p>`, 'ถอนออก', true, async () => { await slipApi('dev', { email: d.devdel, on_: false }); return done('ถอนแล้ว'); });
  else if ('bannew' in d) { target = null; banForm(null); }
  else if (d.banedit) { target = null; banForm(d.banedit); }
  else if (d.banready) banForm(null, d.banready);
  else if (d.banoff) { const x = bans.find(x => x.id === d.banoff), on = banSt(x) === 'on'; ask(on ? `ปิดตู้ ${esc(x.name)} ตอนนี้?` : `ลบตู้ ${esc(x.name)}?`, on ? '<p>ผู้เล่นอัญเชิญตู้นี้ไม่ได้ทันที คนที่สุ่มครบขั้นแล้วยังกดรับรางวัลภารกิจที่ค้างได้ จำนวนการันตีไม่หาย</p>' : '<p>ตู้นี้ยังไม่เปิด ลบได้โดยไม่กระทบผู้เล่น</p>', on ? 'ปิดตู้' : 'ลบตู้', true, async () => { await api('banner_off', { id: x.id }); return done(on ? 'ปิดแล้ว' : 'ลบแล้ว'); }); }
  else if (d.soulnew) { target = null; soulForm(null, d.soulnew); }
  else if (d.souledit) { target = null; soulForm(+d.souledit); }
  else if (d.souloff) { const x = souls.find(x => x.id === +d.souloff), on = banSt(x) === 'on'; target = null; ask(on ? `ปิด ${soulName(x.soul)} ตอนนี้?` : `ลบวันเปิด ${soulName(x.soul)}?`, on ? '<p>ผู้เล่นเข้าดันนี้ไม่ได้อีก (คนที่เปิดเกมค้างไว้ยังเข้าได้ราว 15 นาที) ฮีโร่ที่ได้ไปแล้วไม่หาย เปิดต่อทีหลังได้</p>' : '<p>ยังไม่เปิด ลบได้โดยไม่กระทบผู้เล่น</p>', on ? 'ปิดดัน' : 'ลบ', true, async () => { await api('soul_off', { id: x.id }); return done(on ? 'ปิดแล้ว' : 'ลบแล้ว'); }); }
  else if (d.slipst) { slipSt = d.slipst; slipPage = 0; tab('slip'); }
  else if (d.slippage) { slipPage = +d.slippage; tab('slip'); }
  else if (d.slip) { b.disabled = true; slipSee(d.slip).catch(x => toast(x.message)).finally(() => { b.disabled = false; }); }
  else if ('slipbox' in d) { b.disabled = true; slipBox().catch(x => toast(x.message)).finally(() => { b.disabled = false; }); }
  else if (d.guardok) { const x = guardRows.find(x => x.row.email === d.guardok); target = null; ask('เซฟนี้ปกติ?', `<p>ย้ายออกจากรายการที่ต้องดู ถ้าตัวเลขเพิ่มผิดปกติกว่านี้หรือเจอข้อใหม่ ระบบจะเตือนอีก</p><label>เหตุผล (เห็นเฉพาะแอดมิน)<input id="guardNote" maxlength="300" placeholder="เช่น บัญชีทดสอบของทีมงาน"></label>`, 'ปกติ', false, () => guardSet(d.guardok, Guard.keysOf(x), $('guardNote').value)); }
  else if (d.guardno) { target = null; b.disabled = true; guardSet(d.guardno, null, '').catch(x => { toast(x.message); b.disabled = false; }); }
  else if (d.slipno) { const w = $('slipWhy').value.trim(); if (!w) { $('askE').textContent = 'ใส่เหตุผลให้ผู้เล่นรู้ก่อน'; return $('slipWhy').focus(); } b.disabled = true; slipApi('slip_do', { id: d.slipno, ok: false, why: w }).then(() => done('แจ้งผู้เล่นแล้ว'), x => { b.disabled = false; $('askE').textContent = x.message; }); }
  else if ('retry' in d) again();
  else if (d.quick) { const [, k, v] = QUICK[+d.quick]; putOp(k, 'add', v); $('opMsg').textContent = ''; showOps(); }
  else if (d.del) { ops.splice(+d.del, 1); showOps(); }
  else if (b.id === 'send') { $('opMsg').textContent = ''; b.disabled = true; (forCode() ? codeNew() : send()).catch(x => { if ($('opMsg')) $('opMsg').textContent = x.message; }).finally(() => { b.disabled = false; }); }
  else if (d.cancel) ask('ยกเลิกรายการนี้?', '<p>ผู้เล่นยังไม่ได้รับของนี้</p>', 'ยกเลิกรายการ', true, async () => { await api('cancel', { id: +d.cancel }); return done('ยกเลิกแล้ว'); });
  else if (d.restore) ask('กู้เซฟชุดนี้?', '<p>เซฟปัจจุบันจะถูกเก็บเป็นเซฟสำรอง ผู้เล่นจะหลุดจากบัญชี ต้องเข้าบัญชีใหม่</p><p>จดหมายที่รับและแพ็กที่ซื้อหลังเซฟชุดนี้จะกลับมาให้รับใหม่เอง ไม่ต้องส่งชดเชย</p>', 'กู้เซฟ', true, async () => { await api('restore', { email: t.email, id: +d.restore }); return done('กู้แล้ว'); });
  else if ('hide' in d) ask(t.hidden ? 'แสดงบนอันดับ?' : 'ซ่อนจากอันดับและแผนที่?', '<p>ผู้เล่นยังเล่นได้ตามปกติ</p>', 'ยืนยัน', false, async () => { await api('flag', { email: t.email, banned: t.banned, hidden: !t.hidden }); return done('บันทึกแล้ว'); });
  else if ('ban' in d) t.banned ? ask('ปลดระงับ?', '<p>ผู้เล่นเข้าบัญชีได้อีกครั้ง</p>', 'ปลดระงับ', false, async () => { await api('flag', { email: t.email, banned: null, hidden: t.hidden }); return done('ปลดแล้ว'); })
    : ask('ระงับบัญชีนี้?', '<p>เข้าบัญชีและบันทึกเซฟไม่ได้ และหายจากอันดับ แต่เกมในเครื่องผู้เล่นยังเปิดเล่นแบบไม่มีบัญชีได้</p><label>เหตุผล (ผู้เล่นเห็น)<input id="why" maxlength="200" required></label>', 'ระงับ', true, async () => { const w = $('why').value.trim(); if (!w) throw new Error('ใส่เหตุผลก่อน'); await api('flag', { email: t.email, banned: w, hidden: t.hidden }); return done('ระงับแล้ว'); });
  else if (d.codepage) { codePage = +d.codepage; tab('code'); }
  else if (d.codesee) { b.disabled = true; codeSee(d.codesee).catch(x => toast(x.message)).finally(() => { b.disabled = false; }); }
  else if (d.codeoff) ask(d.on ? 'เปิดใช้โค้ดนี้อีกครั้ง?' : 'ปิดโค้ดนี้?', `<p>${d.on ? 'คนที่ยังไม่เคยใช้กรอกได้อีกครั้ง' : 'ไม่มีใครกรอกได้อีก คนที่ใช้ไปแล้วยังได้ของ'}</p>`, d.on ? 'เปิดใช้' : 'ปิดโค้ด', !d.on, async () => { await api('code_off', { grp: d.codeoff, off: !d.on }); return done('บันทึกแล้ว'); });
  else if ('codecopy' in d) navigator.clipboard.writeText(codeMsg).then(() => { b.textContent = 'คัดลอกแล้ว'; }, () => { b.textContent = 'คัดลอกไม่ได้ แตะโค้ดค้างไว้แทน'; });
  else if ('no' in d) $('ask').close();
});
conf().then(() => { if (!url || !pub) return login('ไม่พบที่อยู่ Supabase ใน game/index.html'); me ? enter() : login(); }, () => login('โหลดการตั้งค่าไม่ได้ (หน้านี้ต้องเปิดผ่านเว็บ ไม่ใช่เปิดจากไฟล์)'));
})();
