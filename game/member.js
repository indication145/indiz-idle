// สมาชิก: เว็บจริงเข้าด้วย Google ผ่าน Supabase Auth แล้วแลกเป็น token ของเกม (indiz_login ใน supabase/setup.sql)  เซิร์ฟเวอร์ Node (server/server.js) ยังใช้อีเมลอย่างเดียว  บัญชีใช้ได้ทีละเครื่อง เครื่องล่าสุดที่เข้าคือเครื่องที่ใช้ได้
// ถ้าไม่มีเซิร์ฟเวอร์ Member.open = false แล้วเกมเล่นแบบเดิม (เซฟในเบราว์เซอร์)
(function () {
'use strict';
const meta = n => (document.querySelector(`meta[name="${n}"]`) || {}).content || '', BASE = meta('indiz-api');
// Supabase ใช้เฉพาะบนเว็บจริง เปิดจากไฟล์หรือ localhost จะไม่ไปยุ่งกับข้อมูลผู้เล่น
const local = !location.protocol.startsWith('http') || ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname), SB = local ? '' : meta('indiz-supabase').replace(/\/+$/, ''), SB_KEY = meta('indiz-supabase-key');
// เซิร์ฟเวอร์ที่เลือก: จำใน SKEY เปลี่ยนแล้วโหลดหน้าใหม่  ข้อมูลในเครื่องแยกด้วยเลขท้ายคีย์ (เซิร์ฟเวอร์ 1 ใช้คีย์เดิม เซฟเก่าจึงอยู่ครบ)
const SKEY = 'indiz-idle-server', GKEY = 'indiz-idle-google', SERVERS = Core.DATA.servers, stored = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
// เซิร์ฟเวอร์ทดสอบ (dev) ซ่อนจากผู้เล่น: ทีมงานเปิดลิงก์เกมต่อท้าย ?dev=1 ครั้งเดียวแล้วเครื่องนั้นเห็นตลอด ?dev=0 = ซ่อนกลับ  เห็นแล้วก็ยังเข้าบัญชีไม่ได้ถ้าไม่อยู่ในรายชื่อ (supabase/dev.sql)
const DKEY = 'indiz-idle-dev'; { const u = new URL(location.href), d = u.searchParams.get('dev'); if (d !== null) { try { d === '1' ? localStorage.setItem(DKEY, '1') : localStorage.removeItem(DKEY); } catch (e) { /* จำไม่ได้ */ } u.searchParams.delete('dev'); try { history.replaceState(null, '', u); } catch (e) { /* เปิดจากไฟล์ */ } } }
const SHOWN = !SB ? SERVERS : stored(DKEY) === '1' ? SERVERS : SERVERS.filter(s => !s.dev), FIRST = SB && SHOWN.find(s => !s.dev) || SERVERS[0];
const known = v => SHOWN.find(s => s.id === +v), part = (k, id) => id === 1 ? k : `${k}-${id}`;
// กลับมาจาก Google ต้องเข้าเซิร์ฟเวอร์ที่กดเข้า แม้อีกแท็บเปลี่ยนไปแล้ว
const asked = () => { const q = new URL(location.href).searchParams; if (!q.has('code') && !q.has('error')) return null; try { return known(JSON.parse(stored(GKEY)).s); } catch (e) { return null; } };
const from = asked(), srv = (() => { const a = from, v = a || known(stored(SKEY)); if (a) try { localStorage.setItem(SKEY, a.id); } catch (e) { /* ใช้ได้เฉพาะรอบนี้ */ } return v || FIRST; })(), KEY = part('indiz-idle-member', srv.id);
const web = !!SB || !!BASE || location.protocol.startsWith('http');
const said = t => window.Lang ? Lang.err(t) : t; // ข้อความจากเซิร์ฟเวอร์เป็นไทย แปลให้ตรงภาษาที่เลือก
async function supabase(name, body, keepalive, jwt) {
  const r = await fetch(`${SB}/rest/v1/rpc/${srv.db}_${name}`, { method: 'POST', keepalive, signal: name === 'config' ? AbortSignal.timeout(8000) : undefined, headers: { 'Content-Type': 'application/json', apikey: SB_KEY, ...(jwt && { Authorization: 'Bearer ' + jwt }) }, body: JSON.stringify(body || {}) });
  const j = await r.json().catch(() => ({})); if (r.ok) { if (j && j.error) j.error = said(j.error); return j; }
  // PT4xx = ข้อความจากฟังก์ชันของเรา อย่างอื่น (เช่นคีย์ผิด) ไม่ใส่ code เพื่อไม่ให้ผู้เล่นหลุดจากบัญชี
  const ours = /^PT4\d\d$/.test(j.code); throw Object.assign(new Error(ours ? said(j.message) : 'ติดต่อเซิร์ฟเวอร์ไม่ได้'), ours ? { code: +j.code.slice(2) } : {});
}
// เวลาของเซิร์ฟเวอร์: มากับทุกคำตอบที่มี now แล้วเดินต่อด้วย performance.now() ปรับนาฬิกาเครื่องจึงไม่มีผล
const strict = !!SB || !!BASE; let t0 = 0, p0 = 0, loose = !strict;
function setTime(v) { if (!(v > 1.7e12 && v < 1e14)) return; const first = !t0; t0 = v; p0 = performance.now(); if (first && Member.onClock) Member.onClock(); }
// รายการตู้กาชาของเซิร์ฟเวอร์นี้: จำไว้ในเครื่องด้วย เปิดเกมครั้งหน้าจะได้ไม่เห็นตู้เก่าก่อนต่อเซิร์ฟเวอร์ได้
const BKEY = part('indiz-idle-banners', srv.id); let bans = '', bansAt = 0;
function setBans(l, keep) { const s = JSON.stringify(l); if (keep) bansAt = performance.now(); if (s === bans) return; bans = s; Core.setBanners(l, !!window.Lang && Lang.id === 'en'); if (!keep) return; try { localStorage.setItem(BKEY, s); } catch (e) { /* จำไม่ได้ */ } if (Member.onBanners) Member.onBanners(); }
if (SB) { try { const l = JSON.parse(stored(BKEY)); if (Array.isArray(l)) setBans(l, false); } catch (e) { /* รอของใหม่ */ } }
// รอบเปิดของดันเจี้ยนพิเศษ (หน้าแอดมิน แท็บดันพิเศษ) จำไว้ในเครื่องแบบเดียวกัน
const SOKEY = part('indiz-idle-souls', srv.id); let souls = '';
function setSouls(l, keep) { const s = JSON.stringify(l); if (s === souls) return; souls = s; Core.setSouls(l); if (!keep) return; try { localStorage.setItem(SOKEY, s); } catch (e) { /* จำไม่ได้ */ } if (Member.onSouls) Member.onSouls(); }
if (SB) { try { const l = JSON.parse(stored(SOKEY)); if (Array.isArray(l)) setSouls(l, false); } catch (e) { /* รอของใหม่ */ } }
async function call(...a) { const j = await send(...a); if (j) { setTime(j.now); if (SB && Array.isArray(j.banners)) setBans(j.banners, true); if (SB && Array.isArray(j.souls)) setSouls(j.souls, true); if (Number.isInteger(j.roll)) Member.rolls = j.roll; if (Number.isInteger(j.era) && j.era !== Member.era) { Member.era = j.era; if (Member.onEra) Member.onEra(); } } return j; }
async function send(name, body, keepalive, jwt) {
  if (SB) return supabase(name, body, keepalive, jwt);
  if (srv.id !== 1) throw new Error('เซิร์ฟเวอร์ Node มีเซิร์ฟเวอร์เดียว'); // ห้ามปนกับข้อมูลของเซิร์ฟเวอร์ 1
  const r = await fetch(BASE + '/api/member/' + name, body && { method: 'POST', keepalive, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(said(j.error) || 'ติดต่อเซิร์ฟเวอร์ไม่ได้'), { code: r.status }); return j;
}
let me = null; try { me = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* ใช้แบบไม่มีบัญชี */ }
// กุญแจของเครื่องนี้ { email, dev }: ได้ตอนเข้าด้วย Google ใช้กลับมาเล่นต่อได้โดยไม่ต้องเข้า Google ใหม่ (indiz_resume)  ออกจากบัญชีแล้วลบทิ้ง
const VKEY = part('indiz-idle-device', srv.id); let dev = null; try { dev = JSON.parse(localStorage.getItem(VKEY)); } catch (e) { /* ยังไม่เคยเข้าที่เครื่องนี้ */ }
const keepDev = v => { dev = v; try { v ? localStorage.setItem(VKEY, JSON.stringify(v)) : localStorage.removeItem(VKEY); } catch (e) { /* ใช้ได้เฉพาะรอบนี้ */ } };
const forget = (k, others = false) => SB && k ? call('forget', { dev: k, others }) : Promise.resolve(null);
const keep = v => { me = v; try { v ? localStorage.setItem(KEY, JSON.stringify(v)) : localStorage.removeItem(KEY); } catch (e) { /* เข้าได้เฉพาะรอบนี้ */ } tune(); };
// ห้องสัญญาณของบัญชี (signal.js): ชื่อห้องเป็นแฮชของอีเมล ห้ามส่งอีเมลตรงๆ
let hear = null; const room = async email => `kick-${srv.db}-` + [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(email.toLowerCase())))].map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 40);
async function tune() { if (!SB || !hear || !window.Signal) return; const who = me && me.token ? me.email : ''; let r = ''; try { if (who) r = await room(who); } catch (e) { return; } if (hear && who === (me && me.token ? me.email : '')) Signal.listen(SB, SB_KEY, r, hear); }
const tell = email => { if (SB && window.Signal) room(email).then(r => Signal.ping(SB, SB_KEY, r)).catch(() => {}); };
// ---------- เข้าด้วย Google (PKCE): ไปหน้า Google แล้วกลับมาพร้อม ?code= ใช้ได้เฉพาะเบราว์เซอร์ที่กดเข้าเอง (มีรหัสลับ GKEY)
const b64 = u => btoa(String.fromCharCode(...u)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const auth = (path, body, jwt) => fetch(SB + '/auth/v1/' + path, { method: 'POST', signal: AbortSignal.timeout(15000), headers: { 'Content-Type': 'application/json', apikey: SB_KEY, ...(jwt && { Authorization: 'Bearer ' + jwt }) }, body: JSON.stringify(body) });
async function goGoogle() {
  const v = b64(crypto.getRandomValues(new Uint8Array(48))), c = b64(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(v))));
  localStorage.setItem(GKEY, JSON.stringify({ v, at: Date.now(), s: srv.id })); const to = location.origin + location.pathname.replace(/index\.html$/, '');
  location.assign(`${SB}/auth/v1/authorize?provider=google&prompt=select_account&code_challenge=${c}&code_challenge_method=s256&redirect_to=${encodeURIComponent(to)}`);
}
// กลับมาจาก Google: คืน { email, token, isNew, save } หรือ { error }  ไม่ได้มาจาก Google = null
async function fromGoogle() {
  if (!SB) return null; const u = new URL(location.href), q = u.searchParams, h = new URLSearchParams(u.hash.slice(1)), code = q.get('code'), err = q.get('error') || h.get('error'); if (!code && !err) return null;
  for (const k of ['code', 'state', 'error', 'error_code', 'error_description']) q.delete(k); u.hash = ''; history.replaceState(null, '', u);
  let g = null; try { g = JSON.parse(localStorage.getItem(GKEY)); localStorage.removeItem(GKEY); } catch (e) { /* ไม่มีรหัสลับ */ }
  if (!g || !g.v) return null; if (!code) return { error: 'ยังไม่ได้เข้าบัญชี ลองใหม่อีกครั้ง' };
  try {
    const r = await auth('token?grant_type=pkce', { auth_code: code, code_verifier: g.v }), j = await r.json(); if (!r.ok || !j.access_token) throw new Error('auth');
    const l = await call('login', {}, false, j.access_token); auth('logout?scope=local', {}, j.access_token).catch(() => {}); return l; // เกมใช้ token ของตัวเอง ไม่เก็บสิทธิ์ของ Google ไว้
  } catch (e) { return { error: e.code ? e.message : 'เข้าบัญชีไม่สำเร็จ ลองใหม่อีกครั้ง' }; }
}
// ไม่ส่งรหัสรับของจากร้านค้าขึ้นไป เพราะใครรู้อีเมลก็โหลดเซฟได้
const pack = s => Object.assign({}, s, { shop: Object.assign({}, s.shop, { player: '' }) });
const Member = window.Member = {
  strict, floor: 0, onClock: null, // strict = เว็บจริงที่มีเซิร์ฟเวอร์, floor = เวลาที่ใช้ระหว่างยังไม่รู้เวลาเซิร์ฟเวอร์ (เวลาในเซฟ) ของรายวันจึงยังไม่ขึ้นวันใหม่
  // servers = รายชื่อให้เลือก (เว็บที่ใช้เซิร์ฟเวอร์ Node มีเซิร์ฟเวอร์เดียว), picked = เคยเลือกแล้ว, slot(คีย์, เซิร์ฟเวอร์) = ชื่อคีย์ในเครื่องของเซิร์ฟเวอร์นั้น
  srv, servers: SB || local ? SHOWN : SERVERS.slice(0, 1), picked: !!known(stored(SKEY)), slot: (k, id = srv.id) => part(k, id),
  setServer(id) { if (!known(id)) return false; try { localStorage.setItem(SKEY, id); } catch (e) { return false; } return true; },
  get timed() { return !!t0 || loose; },
  clock() { return t0 ? t0 + performance.now() - p0 : loose ? Date.now() : Member.floor || Date.now(); },
  async time() { try { await call('config'); } catch (e) { /* ลองใหม่รอบหน้า */ } },
  rolls: SB ? null : 0, onRolls: null, adopt: null, // rolls = สวิตช์กาชาบนเซิร์ฟเวอร์ 0 1 2 (supabase/gacha.sql) null = ยังไม่รู้ ห้ามสุ่มหรือแจกในเครื่อง, adopt = เซฟที่เล่นแบบไม่เข้าบัญชีแล้วเพิ่งผูกกับบัญชี (ui.js joined), onRolls(เซฟ, แถว) = ใส่ผลสุ่มที่ขาดลงเซฟ คืน true ถ้าใส่ได้
  onSouls: null, onBanners: null, freshBanners(max = 120e3) { if (SB && (!bansAt || performance.now() - bansAt > max)) { bansAt = performance.now(); Member.time(); } }, // ตู้เปลี่ยน (ตั้งจากหน้าแอดมิน), ถามรายการตู้และรอบดันพิเศษใหม่ถ้าของเดิมเก่าเกิน max
  era: null, onEra: null, // era = เลขรอบของเซฟบนเซิร์ฟเวอร์ (null = ยังไม่รู้) เพิ่มขึ้นเมื่อล้างเซฟทั้งเซิร์ฟเวอร์
  stamp(s) { if (s.era < 0 && Member.era !== null) s.era = Member.era; return s; }, // เกมใหม่: ใส่เลขรอบปัจจุบัน
  open: false, hold: false, savedAt: 0, saveNo: 0, onMail: null, onShout: null, banned: '', // hold = กำลังเลือกเซฟ ห้ามบันทึกทับ
  get email() { return me && me.token ? me.email : ''; },
  google: !!SB, coming: !!SB && !!from, goGoogle, back: null, // back = ผลที่เพิ่งกลับมาจาก Google รอให้หน้าเกมหยิบไปใช้  coming = กำลังแลกสิทธิ์หลังกลับมาจาก Google
  ready: !web ? Promise.resolve() : fromGoogle().then(r => { Member.back = r; return call('config'); }).then(c => { Member.open = !!c.open; if (!t0) loose = true; }, () => { /* ไม่มีเซิร์ฟเวอร์ */ }),
  join: email => call('join', { email }), // -> { email, token, isNew, save }  เฉพาะเซิร์ฟเวอร์ Node
  listen(f) { hear = f; tune(); }, deaf() { hear = null; if (window.Signal) Signal.listen(SB, SB_KEY, '', null); }, // f = มีเครื่องอื่นเพิ่งเข้าบัญชีนี้ ให้ถามเซิร์ฟเวอร์ว่ายังเป็นเครื่องล่าสุดไหม
  use(r) { keep({ email: r.email, token: r.token }); tell(r.email); if (r.dev) { const o = dev && dev.dev; keepDev({ email: r.email, dev: r.dev }); if (o) forget(o).catch(() => {}); } }, // เข้า Google ซ้ำที่เครื่องเดิม: กุญแจเก่าทิ้ง
  get device() { return SB && dev && dev.dev ? dev.email : ''; }, // อีเมลของบัญชีที่เครื่องนี้กลับมาเล่นต่อได้ ('' = ต้องเข้า Google)
  async resume() { try { return await call('resume', { dev: dev.dev }); } catch (e) { if (e.code === 401) keepDev(null); throw e; } }, // ผลเหมือนเข้าด้วย Google
  async forgetMe() { const k = dev && dev.dev; keepDev(null); await forget(k).catch(() => {}); },
  forgetNew: r => forget(r.dev).catch(() => {}), // เข้า Google แล้วแต่ไม่เลือกเซฟ = ไม่จำเครื่อง
  async forgetOthers() { try { const r = await forget(dev && dev.dev, true); return r && r.ok ? r.n : null; } catch (e) { return null; } }, // เลือกเซฟแล้วจึงถือว่าเข้าบัญชี ไม่งั้นเซฟเครื่องนี้จะทับเซฟในบัญชี
  // คืน false = บัญชีถูกใช้ที่เครื่องอื่นแล้ว หรือถูกระงับ (เหตุผลอยู่ใน Member.banned)
  async save(s, leaving, left = 3) {
    if (!me || !me.token || Member.hold || !Object.keys(s.heroes).length) return true; // เซฟที่ยังไม่มีฮีโร่ เซิร์ฟเวอร์ไม่รับ รอส่งหลังอัญเชิญครั้งแรก
    const no = ++Member.saveNo, token = me.token, body = { token, save: pack(Member.stamp(s)) };
    // เบราว์เซอร์จำกัดคำขอตอนปิดหน้าไว้ที่ 64KB
    try { const r = await call('save', body, !!leaving && JSON.stringify(body).length < 6e4); if (no === Member.saveNo) Member.savedAt = Date.now(); /* เซฟเก่าที่ค้างส่งเพิ่งไปถึง ไม่นับว่าเซฟล่าสุดขึ้นบัญชีแล้ว */ if (!leaving && !Member.hold && me && me.token === token && Array.isArray(r.mail) && Member.onMail) Member.onMail(r.mail); if (!leaving && Array.isArray(r.shout) && Member.onShout) Member.onShout(r.shout); }
    catch (e) { if ((e.code === 401 || e.code === 403) && me && me.token === token) { keep(null); Member.banned = e.code === 403 ? e.message : ''; return false; } if (e.code === 410) { try { await call('config'); } catch (x) { return true; } if (body.save.era < 0 && !leaving && left) return Member.save(s, false, left - 1); } /* เซฟรอบก่อน: config บอกเลขรอบใหม่แล้ว onEra จัดการต่อ */ if (e.code === 409 && !leaving && left && await Member.catchUp(s)) return Member.save(s, false, left - 1); }
    return true;
  },
  // เซฟตามหลังสมุดการสุ่ม (เช่นเน็ตหลุดหลังสุ่ม): ดึงแถวที่ขาดมาใส่
  async catchUp(s) { if (!me || !me.token || !SB || !Member.onRolls) return false; try { const r = await call('rolls', { token: me.token, after: s.roll }); return Array.isArray(r.list) && Member.onRolls(s, r.list); } catch (e) { return false; } },
  // ผู้เล่นบนแผนที่ของบท page (null = อันดับรวม) ไม่ได้เข้าบัญชีหรือดึงไม่ได้ = null
  async map(page) { if (!me || !me.token) return null; try { const r = await call('map', { token: me.token, page }); return Array.isArray(r.list) ? r.list : null; } catch (e) { return null; } },
  // บอกเซิร์ฟเวอร์ว่าได้ SSR หลายตัวในครั้งเดียว ต้องส่งเซฟหลังสุ่มก่อน (Supabase เท่านั้น ส่งไม่ได้ก็ไม่เป็นไร)
  async shout(heroes) { if (me && me.token && SB) await call('shout', { token: me.token, heroes }).catch(() => {}); },
  // อันดับหอคอยและอารีน่า ('tower' | 'arena') มีเฉพาะ Supabase
  async rank(kind) { if (!me || !me.token || !SB) return null; try { const r = await call('rank', { token: me.token, kind }); return Array.isArray(r.list) ? r.list : null; } catch (e) { return null; } },
  // อารีน่า (supabase/arena.sql): ดึงไม่ได้หรือเซิร์ฟเวอร์ไม่มีระบบนี้ = null  ข้อความจากเซิร์ฟเวอร์ (เช่น สิทธิ์หมด) = { error }
  async arena(name, body, sys = 'arena') { if (!me || !me.token) return null; try { return await call(sys + (name ? '_' + name : ''), { token: me.token, ...body }); } catch (e) { return e.code && e.code !== 401 && e.code !== 403 && SB ? { error: e.message } : null; } },
  // สู้อารีน่า: เซิร์ฟเวอร์อ่านทีมจากเซฟบนบัญชีแล้วคิดผลเอง (supabase/functions/arena/) จึงต้องส่งเซฟก่อน  body.key เดิมส่งซ้ำได้ ไม่เสียสิทธิ์ซ้ำ  null = ต่อไม่ได้ { error } = เซิร์ฟเวอร์ไม่ให้สู้
  get judged() { return !!(me && me.token && SB); }, // true = ผลอารีน่าและดาเมจบอสโลกต้องมาจากเซิร์ฟเวอร์เท่านั้น
  duel: body => Member.edge('arena', body),
  // กาชา (supabase/functions/gacha/): body = { key, kind, n, banner } -> { row } หรือ { behind }  กติกาคำตอบเหมือน duel  เริ่มเกมใหม่ = เลขแถวล่าสุดของสมุด หรือ null ถ้าต่อไม่ได้
  roll: body => Member.edge('gacha', body.save ? { ...body, save: pack(Member.stamp(body.save)) } : body),
  async fresh() { try { const r = await call('roll_new', { token: me.token }); return Number.isInteger(r.n) ? r.n : null; } catch (e) { return null; } },
  async edge(fn, body) {
    if (!me || !me.token || !SB) return null;
    try {
      const r = await fetch(SB + '/functions/v1/' + fn, { method: 'POST', signal: AbortSignal.timeout(20000), headers: { 'Content-Type': 'application/json', apikey: SB_KEY }, body: JSON.stringify({ ...body, db: srv.db, token: me.token }) }), j = await r.json();
      return r.ok ? j : r.status < 500 && j.error ? { error: said(j.error) } : null;
    } catch (e) { return null; }
  },
  // ตีบอสโลก: ฟังก์ชันเดียวกับอารีน่า กติกาเหมือน duel  body = { key, team }
  strike: body => Member.duel({ ...body, sys: 'raid' }),
  // บอสโลก (supabase/raid.sql): สถานะบอส กติกาคำตอบเหมือน arena
  async raid(name, body) { return Member.arena(name, body, 'raid'); },
  // เพื่อน (supabase/friend.sql): '' = รายชื่อ, 'ask' { code }, 'set' { code, ok }, 'duel' { code } = ทีมตั้งรับของเพื่อน  กติกาคำตอบเหมือน arena
  async friend(name, body) { return Member.arena(name, body, 'friend'); },
  // ไอเทมโค้ด (supabase/code.sql): { ok } = ของเข้ากล่องจดหมายแล้ว ซิงก์เพื่อดึงมา  กติกาคำตอบเหมือน arena
  async code(code) { return Member.arena('', { code }, 'code'); },
  async leave(token) { const t = token || me && me.token; keep(null); Member.hold = false; if (t) await call('leave', { token: t }).catch(() => {}); },
};
})();
