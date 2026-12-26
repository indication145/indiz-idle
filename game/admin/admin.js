// หลังบ้านแอดมิน: ล็อกอินด้วย Supabase Auth แล้วเรียกฟังก์ชัน indiz_admin_* (supabase/admin.sql) สิทธิ์ตรวจที่ฐานข้อมูลเท่านั้น
// หน้านี้เปิดสาธารณะ ห้ามใส่ Secret key  ทุกค่าจากเซฟผู้เล่นต้องผ่าน esc() ก่อนวาด
(function () {
'use strict';
const { DATA, OPS, MAILS, mailFix, applyOps, cleanSave, stageName, starInfo, fmt } = Core, $ = id => document.getElementById(id), KEY = 'indiz-admin';
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), num = v => typeof v === 'number' && Number.isFinite(v) ? v : 0, big = v => fmt(num(v));
const when = t => t ? new Date(t).toLocaleString('th-TH', { dateStyle: 'short', timeStyle: 'short' }) : '-', name = r => esc(r || 'นักเดินทาง');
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
async function api(fn, body) {
  if (!me) throw new Error('ยังไม่ได้ล็อกอิน');
  const go = () => post('/rest/v1/rpc/indiz_admin_' + fn, body, me.at);
  try { return await go(); } catch (e) {
    if (e.status !== 401) throw e;
    try { await renew(); } catch (x) { if (x.status) { keep(null); login('หมดเวลาแล้ว ล็อกอินอีกครั้ง'); } throw x; } return go();
  }
}

// ---------- ล็อกอิน
function login(msg = '') {
  $('top').hidden = true; if ($('ask').open) $('ask').close();
  $('main').innerHTML = `<form class="card login" id="login"><h1>Indiz แอดมิน</h1><label>อีเมล<input id="em" type="email" autocomplete="username" required></label><label>รหัสผ่าน<input id="pw" type="password" autocomplete="current-password" required></label><p class="bad" role="alert">${esc(msg)}</p><button class="main">เข้าสู่ระบบ</button></form>`;
}
async function enter() {
  try { const i = await api('me'); $('who').textContent = i.email; $('top').hidden = false; tab('players'); }
  catch (e) { if (me) { keep(null); login(e.message); } }
}

// ---------- หน้าหลัก
let cur = '', st = { q: '', sort: 'seen', page: 0 }, logPage = 0, seq = 0;
const TAB = {
  async players() {
    const [i, l] = await Promise.all([api('me'), api('list', st)]), pages = Math.max(1, Math.ceil(l.total / 50));
    return `<div class="stats"><div><b>${i.members}</b>สมาชิก</div><div><b>${i.today}</b>เล่นใน 24 ชม.</div><div><b>${i.pending}</b>ของรอรับ</div><div><b>${i.banned}</b>ถูกระงับ</div></div>
      <div class="card"><form class="row" id="find"><input id="q" type="search" placeholder="ค้นหาอีเมลหรือชื่อ" aria-label="ค้นหาอีเมลหรือชื่อ" value="${esc(st.q)}"><select id="sort" aria-label="เรียงตาม">${Object.entries({ seen: 'เล่นล่าสุด', best: 'ด่านไกลสุด', gems: 'เพชรมากสุด', created: 'สมัครล่าสุด' }).map(([k, t]) => `<option value="${k}" ${k === st.sort ? 'selected' : ''}>${t}</option>`).join('')}</select><button>ค้นหา</button></form>
      <div class="scroll"><table><thead><tr><th>ผู้เล่น</th><th>ด่าน</th><th>เพชร</th><th>ทอง</th><th>ฮีโร่</th><th>เล่นล่าสุด</th><th></th></tr></thead><tbody>${l.list.map(r => `<tr><td><button class="link" data-open="${esc(r.email)}">${name(r.name)}<br><span class="dim">${esc(r.email)}</span></button></td><td>${r.best ? stageName(r.best) : '-'}</td><td>${big(r.gems)}</td><td>${big(r.gold)}</td><td>${num(r.heroes)}</td><td>${when(r.seen)}</td><td>${flags(r)}</td></tr>`).join('') || '<tr><td colspan="7">ไม่พบผู้เล่น</td></tr>'}</tbody></table></div>
      ${pager(st.page, pages, 'page')}</div>`;
  },
  async gift() { ops = []; target = null; return `<div class="card"><h1>ส่งจดหมายให้ทุกคน</h1><p class="dim">เข้ากล่องจดหมายของทุกบัญชีที่มีอยู่ตอนนี้และไม่ถูกระงับ ผู้เล่นกดรับเอง คนที่กำลังเล่นเห็นภายใน 1 นาที คนอื่นเห็นตอนเข้าเกมครั้งหน้า คนที่สมัครหลังจากนี้ไม่ได้</p>${builder(false)}</div>`; },
  async log() { const l = (await api('log', { page: logPage })).list; return `<div class="card"><h1>บันทึกการทำงานของแอดมิน</h1>${audit(l, true)}${pager(logPage, logPage + (l.length === 50 ? 2 : 1), 'log')}</div>`; },
};
const flags = r => (r.banned ? '<span class="tag bad">ระงับ</span> ' : '') + (r.hidden ? '<span class="tag">ซ่อน</span> ' : '') + (r.pending ? `<span class="tag ok">รอรับ ${num(r.pending)}</span>` : '');
const pager = (p, n, k) => n > 1 ? `<div class="row"><button data-${k}="${p - 1}" ${p ? '' : 'disabled'}>ก่อนหน้า</button><span>หน้า ${p + 1}</span><button data-${k}="${p + 1}" ${p + 1 < n ? '' : 'disabled'}>ถัดไป</button></div>` : '';
async function draw(f) {
  const n = ++seq; $('main').setAttribute('aria-busy', 'true');
  try { const h = await f(); if (n === seq && me) { $('main').innerHTML = h; showOps(); } } catch (e) { if (n === seq && me) $('main').innerHTML = `<div class="card"><p class="bad">${esc(e.message)}</p><button data-retry>ลองใหม่</button></div>`; }
  $('main').removeAttribute('aria-busy');
}
let again = () => {}; const run = f => { again = () => draw(f); return again(); };
function tab(t) { cur = t; for (const b of document.querySelectorAll('[data-tab]')) b.toggleAttribute('aria-current', b.dataset.tab === t); return run(TAB[t]); }

// ---------- รายการแก้ค่า: ใช้ทั้งแจกทุกคนและแก้รายคน  target = ผู้เล่นที่เปิดอยู่ (null = ทุกคน)
let ops = [], target = null;
const opText = o => Object.entries({ set: (o || {}).set || {}, add: (o || {}).add || {} }).flatMap(([h, l]) => Object.entries(l).map(([k, v]) => `${esc(OPS[k] ? OPS[k][0] : k)} ${h === 'set' ? '= ' : v > 0 ? '+' : ''}${esc(num(v).toLocaleString('en-US'))}`)).join(', ');
const pack = () => { const o = {}; for (const [k, h, v] of ops) (o[h] = o[h] || {})[k] = v; return o; };
const builder = one => `<form class="build" id="addOp"><select id="opK" aria-label="ช่อง">${Object.entries(OPS).map(([k, o]) => `<option value="${k}">${esc(o[0])}</option>`).join('')}</select>
  <select id="opH" aria-label="วิธี"><option value="add">เพิ่ม / ลด</option>${one ? '<option value="set">ตั้งเป็น</option>' : ''}</select><input id="opV" type="number" step="1" placeholder="จำนวน" aria-label="จำนวน" required><button>ใส่รายการ</button></form>
  <div id="ops"></div><p id="how" class="dim"></p>
  <div class="mailf"><label>ประเภท<select id="kind">${Object.entries(MAILS).map(([k, t]) => `<option value="${k}">${t}</option>`).join('')}</select></label><label>รับได้ภายใน (วัน, 0 = ไม่หมดเวลา)<input id="days" type="number" min="0" max="365" step="1" value="30"></label></div>
  <label>หัวข้อ (ไม่ใส่ = ใช้ชื่อประเภท)<input id="title" maxlength="60"></label><label>ข้อความถึงผู้เล่น<textarea id="note" maxlength="500" rows="4"></textarea></label><p id="opMsg" class="bad" role="alert"></p><button class="main" id="send" disabled>ตรวจแล้วส่ง</button>`;
function showOps() {
  const e = $('ops'); if (!e) return; const fix = mailFix(pack()); $('send').disabled = !ops.length && !$('note').value.trim() || !!(target && !target.save);
  $('how').textContent = fix ? 'มีการตั้งค่าหรือลดค่า: มีผลทันที ไม่เข้ากล่องจดหมาย ผู้เล่นไม่ต้องกดรับ' : 'เข้ากล่องจดหมาย ผู้เล่นกดรับเอง ส่งข้อความอย่างเดียวได้'; if (!ops.length) return e.innerHTML = `<p class="dim">${target && !target.save ? 'ผู้เล่นนี้ยังไม่มีเซฟในบัญชี' : 'ยังไม่มีรายการ'}</p>`;
  const r = target && target.save && applyOps(target.save, pack()), at = k => r && r.list.find(x => x[0] === k);
  e.innerHTML = `<div class="scroll"><table><tbody>${ops.map(([k, h, v], i) => `<tr><td>${esc(OPS[k][0])}</td><td>${h === 'set' ? '=' : v > 0 ? '+' : ''}${esc(v.toLocaleString('en-US'))}</td><td>${!target ? '' : at(k) ? `${big(at(k)[1])} → <b>${big(at(k)[2])}</b>` : '<span class="bad">ไม่มีผล (เต็มหรือค่าเดิม)</span>'}</td><td><button data-del="${i}" aria-label="ลบรายการ">ลบ</button></td></tr>`).join('')}</tbody></table></div>`;
}

// ---------- ผู้เล่นรายคน
const player = email => async () => {
  const r = await api('get', { email }), s = r.save && cleanSave(r.save); target = { email, save: s, banned: r.banned, hidden: r.hidden }; ops = [];
  const kv = s ? [['ด่านสูงสุด', stageName(s.best)], ['เพชร', big(s.gems)], ['ตั๋วสุ่ม', big(s.ticket)], ['ทอง', big(s.gold)], ['เลเวลผู้เล่น', new Core.Game(s).playerExp().lv], ['อัญเชิญ', big(s.pulls)], ['หินเสริมรูน', big(s.runes.stone)], ['รูน', s.runes.list.length], ['พรีเมียมถึง', s.shop.until > Date.now() ? when(s.shop.until) : '-'], ...Object.entries(DATA.mats).map(([k, t]) => [t, big(s.mats[k])])] : [];
  return `<div class="row"><button data-tab="players">← กลับ</button><button data-retry>รีเฟรช</button></div>
    <div class="card"><h1>${name(s && s.name)} ${flags(r)}</h1><p class="dim">${esc(r.email)} · สมัคร ${when(r.created)} · เล่นล่าสุด ${when(r.seen)}</p>${r.banned ? `<p class="bad">เหตุผลที่ระงับ: ${esc(r.banned)}</p>` : ''}
      ${s ? `<div class="stats">${kv.map(([k, v]) => `<div><b>${esc(v)}</b>${esc(k)}</div>`).join('')}</div><div class="heroes">${Object.entries(s.heroes).map(([id, h]) => { const i = starInfo(h.star); return `<div><img src="../assets/cover_${id}.webp" alt="">${esc(DATA.heroes[id].name)}<br>Lv.${h.lv} · ${esc(i.name)} ${i.n}★${h.dup ? `<br>ซ้ำ ${h.dup}` : ''}</div>`; }).join('')}</div>` : '<p>ยังไม่มีเซฟ หรือเซฟอ่านไม่ได้</p>'}</div>
    <div class="card"><h2>ส่งของหรือแก้ค่า</h2><p class="dim">ของที่เพิ่มเข้ากล่องจดหมายให้ผู้เล่นกดรับ การตั้งค่าหรือลดค่ามีผลเอง ถ้ากำลังเล่นอยู่เห็นภายใน 1 นาที ไม่งั้นตอนเข้าเกมครั้งหน้า ค่าเดิมถูกเก็บเป็นเซฟสำรองก่อน ค่าหลังลูกศรคิดจากเซฟล่าสุดในบัญชี</p>${builder(true)}</div>
    <div class="two"><div class="card"><h2>ของและการแก้ค่าที่ส่งไป</h2><div class="scroll"><table><tbody>${r.mail.map(m => `<tr><td>${when(m.at)}</td><td class="wrap">${mailHead(m)}${opText(m.ops)}${m.note ? `<br><span class="dim">${esc(m.note)}</span>` : ''}</td><td>${m.done ? '<span class="tag ok">รับแล้ว</span>' : m.until && Date.parse(m.until) < Date.now() ? '<span class="tag bad">หมดเวลา</span>' : `<button data-cancel="${num(m.id)}">ยกเลิก</button>`}</td></tr>`).join('') || '<tr><td class="dim">ยังไม่มี</td></tr>'}</tbody></table></div></div>
    <div class="card"><h2>เซฟสำรอง</h2><div class="scroll"><table><tbody>${r.backups.map(b => `<tr><td>${when(b.at)}${b.day ? ' <span class="tag ok">รายวัน</span>' : ''}</td><td>ด่าน ${num(b.best) ? stageName(num(b.best)) : '-'}</td><td>เพชร ${big(b.gems)}</td><td><button data-restore="${num(b.id)}">กู้</button></td></tr>`).join('') || '<tr><td class="dim">ยังไม่มี</td></tr>'}</tbody></table></div></div></div>
    <div class="card"><h2>สถานะบัญชี</h2><div class="row"><button data-hide>${r.hidden ? 'แสดงบนอันดับ' : 'ซ่อนจากอันดับและแผนที่'}</button><button data-ban class="${r.banned ? '' : 'danger'}">${r.banned ? 'ปลดระงับ' : 'ระงับบัญชี'}</button></div></div>
    <div class="card"><h2>ประวัติจากแอดมิน</h2>${audit(r.audit)}</div>`;
};
const mailHead = m => m.kind === 'fix' ? '<span class="tag">แก้ค่า</span> ' : MAILS[m.kind] ? `<span class="tag">${MAILS[m.kind]}</span> ${m.title ? `<b>${esc(m.title)}</b><br>` : ''}` : '';
const ACT = { send: 'แก้/ส่งของ', send_all: 'ส่งทุกคน', cancel: 'ยกเลิกรายการ', flag: 'เปลี่ยนสถานะ', restore: 'กู้เซฟ' };
const audit = (l, all) => `<div class="scroll"><table><tbody>${l.map(a => { const d = a.data || {}; return `<tr><td>${when(a.at)}</td><td>${esc(ACT[a.act] || a.act)}</td>${all ? `<td>${a.email ? `<button class="link" data-open="${esc(a.email)}">${esc(a.email)}</button>` : 'ทุกคน'}</td>` : ''}<td class="wrap">${d.ops ? mailHead(d) + opText(d.ops) + (d.note ? `<br><span class="dim">${esc(d.note)}</span>` : '') : a.act === 'flag' ? (d.banned ? 'ระงับ: ' + esc(d.banned) : 'ไม่ระงับ') + (d.hidden ? ' · ซ่อน' : '') : d.backup ? 'ชุดที่ ' + num(d.backup) : ''}</td><td class="dim">${esc(a.who)}</td></tr>`; }).join('') || '<tr><td class="dim">ยังไม่มี</td></tr>'}</tbody></table></div>`;

// ---------- ยืนยันก่อนทำทุกครั้ง  key สร้างครั้งเดียวต่อหน้าต่าง กดซ้ำจึงไม่แจกซ้ำ
let act = null;
function ask(title, body, yes, danger, f) { act = f; const d = $('ask'); d.innerHTML = `<form id="askF"><h1>${title}</h1>${body}<p class="bad" id="askE" role="alert"></p><div class="row"><button type="button" data-no>ไม่ทำ</button><button class="${danger ? 'danger' : 'main'}" id="yes">${yes}</button></div></form>`; if (!d.open) d.showModal(); }
const done = m => { $('ask').close(); toast(m); return target ? run(player(target.email)) : tab(cur); };
async function send() {
  const o = pack(), note = $('note').value.trim(), title = $('title').value.trim(), kind = $('kind').value, days = Math.round(Number($('days').value)), fix = mailFix(o); if (!(days >= 0 && days <= 365)) throw new Error('จำนวนวันต้องอยู่ระหว่าง 0 ถึง 365');
  const key = crypto.randomUUID(), t = target, n = t ? 0 : num((await api('me')).members);
  ask(t ? 'ส่งให้ผู้เล่นนี้?' : `ส่งทุกคน (ประมาณ ${n} บัญชี)?`, `<p>${fix ? '<span class="tag">แก้ค่า</span> มีผลทันที' : `<span class="tag">${MAILS[kind]}</span> <b>${esc(title || MAILS[kind] + 'จากทีมงาน')}</b> · ${days ? `รับได้ ${days} วัน` : 'ไม่หมดเวลา'}`}</p><p>${opText(o) || 'ข้อความอย่างเดียว ไม่มีของ'}</p>${note ? `<p class="dim pre">${esc(note)}</p>` : ''}<p class="dim">${t ? esc(t.email) : 'ผู้เล่นรับไปแล้วจะเรียกคืนพร้อมกันไม่ได้'}</p>`, 'ส่งเลย', !t, async () => { const r = await api('send', { email: t && t.email, ops: o, note, key, title, kind, days }); return done(r.again ? 'รายการนี้ส่งไปแล้ว' : `ส่งแล้ว ${r.count} บัญชี`); });
}

document.addEventListener('submit', async e => {
  e.preventDefault(); const id = e.target.id;
  if (id === 'login') { const b = e.target.querySelector('button'); b.disabled = true; try { session(await post('/auth/v1/token?grant_type=password', { email: $('em').value.trim(), password: $('pw').value })); await enter(); } catch (x) { login(x.status === 400 ? 'อีเมลหรือรหัสผ่านไม่ถูกต้อง' : x.message); } }
  else if (id === 'find') { st = { q: $('q').value.trim(), sort: $('sort').value, page: 0 }; tab('players'); }
  else if (id === 'addOp') { const k = $('opK').value, h = $('opH').value, v = Number($('opV').value); if (!Number.isFinite(v) || (h === 'add' && !v)) return; ops = ops.filter(o => o[0] !== k).concat([[k, h, v]]); $('opV').value = ''; showOps(); }
  else if (id === 'askF') { const b = $('yes'); b.disabled = true; $('askE').textContent = ''; try { await act(); } catch (x) { if ($('askE')) { $('askE').textContent = x.message; b.disabled = false; } } }
});
document.addEventListener('input', e => { if (e.target.id === 'note') showOps(); });
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset, t = target;
  if (d.tab) { target = null; tab(d.tab); }
  else if (b.id === 'out') { const a = me && me.at; keep(null); login(); if (a) post('/auth/v1/logout', {}, a).catch(() => {}); }
  else if (d.open) run(player(d.open));
  else if (d.page) { st.page = +d.page; tab('players'); }
  else if (d.log) { logPage = +d.log; tab('log'); }
  else if ('retry' in d) again();
  else if (d.del) { ops.splice(+d.del, 1); showOps(); }
  else if (b.id === 'send') { $('opMsg').textContent = ''; b.disabled = true; send().catch(x => { if ($('opMsg')) $('opMsg').textContent = x.message; }).finally(() => { b.disabled = false; }); }
  else if (d.cancel) ask('ยกเลิกรายการนี้?', '<p>ผู้เล่นยังไม่ได้รับของนี้</p>', 'ยกเลิกรายการ', true, async () => { await api('cancel', { id: +d.cancel }); return done('ยกเลิกแล้ว'); });
  else if (d.restore) ask('กู้เซฟชุดนี้?', '<p>เซฟปัจจุบันจะถูกเก็บเป็นเซฟสำรอง ผู้เล่นจะหลุดจากบัญชี ต้องเข้าบัญชีใหม่แล้วเลือก "เซฟในบัญชี"</p>', 'กู้เซฟ', true, async () => { await api('restore', { email: t.email, id: +d.restore }); return done('กู้แล้ว'); });
  else if ('hide' in d) ask(t.hidden ? 'แสดงบนอันดับ?' : 'ซ่อนจากอันดับและแผนที่?', '<p>ผู้เล่นยังเล่นได้ตามปกติ</p>', 'ยืนยัน', false, async () => { await api('flag', { email: t.email, banned: t.banned, hidden: !t.hidden }); return done('บันทึกแล้ว'); });
  else if ('ban' in d) t.banned ? ask('ปลดระงับ?', '<p>ผู้เล่นเข้าบัญชีได้อีกครั้ง</p>', 'ปลดระงับ', false, async () => { await api('flag', { email: t.email, banned: null, hidden: t.hidden }); return done('ปลดแล้ว'); })
    : ask('ระงับบัญชีนี้?', '<p>เข้าบัญชีและบันทึกเซฟไม่ได้ และหายจากอันดับ แต่เกมในเครื่องผู้เล่นยังเปิดเล่นแบบไม่มีบัญชีได้</p><label>เหตุผล (ผู้เล่นเห็น)<input id="why" maxlength="200" required></label>', 'ระงับ', true, async () => { const w = $('why').value.trim(); if (!w) throw new Error('ใส่เหตุผลก่อน'); await api('flag', { email: t.email, banned: w, hidden: t.hidden }); return done('ระงับแล้ว'); });
  else if ('no' in d) $('ask').close();
});
conf().then(() => { if (!url || !pub) return login('ไม่พบที่อยู่ Supabase ใน game/index.html'); me ? enter() : login(); }, () => login('โหลดการตั้งค่าไม่ได้ (หน้านี้ต้องเปิดผ่านเว็บ ไม่ใช่เปิดจากไฟล์)'));
})();
