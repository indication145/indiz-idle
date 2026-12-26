// สมาชิกช่วง CBT: ใช้แค่อีเมล ไม่มีรหัสผ่าน เซฟเก็บบน Supabase (supabase/setup.sql) หรือเซิร์ฟเวอร์ของเรา (server/server.js) ทีละเครื่อง เครื่องล่าสุดที่เข้าคือเครื่องที่ใช้ได้
// ถ้าไม่มีเซิร์ฟเวอร์ Member.open = false แล้วเกมเล่นแบบเดิม (เซฟในเบราว์เซอร์)
(function () {
'use strict';
const KEY = 'indiz-idle-member', meta = n => (document.querySelector(`meta[name="${n}"]`) || {}).content || '', BASE = meta('indiz-api');
// Supabase ใช้เฉพาะบนเว็บจริง เปิดจากไฟล์หรือ localhost จะไม่ไปยุ่งกับข้อมูลผู้เล่น
const local = !location.protocol.startsWith('http') || ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname), SB = local ? '' : meta('indiz-supabase').replace(/\/+$/, ''), SB_KEY = meta('indiz-supabase-key');
const web = !!SB || !!BASE || location.protocol.startsWith('http');
async function supabase(name, body, keepalive) {
  const r = await fetch(`${SB}/rest/v1/rpc/indiz_${name}`, { method: 'POST', keepalive, signal: name === 'config' ? AbortSignal.timeout(8000) : undefined, headers: { 'Content-Type': 'application/json', apikey: SB_KEY }, body: JSON.stringify(body || {}) });
  const j = await r.json().catch(() => ({})); if (r.ok) return j;
  // PT4xx = ข้อความจากฟังก์ชันของเรา อย่างอื่น (เช่นคีย์ผิด) ไม่ใส่ code เพื่อไม่ให้ผู้เล่นหลุดจากบัญชี
  const ours = /^PT4\d\d$/.test(j.code); throw Object.assign(new Error(ours ? j.message : 'ติดต่อเซิร์ฟเวอร์ไม่ได้'), ours ? { code: +j.code.slice(2) } : {});
}
// เวลาของเซิร์ฟเวอร์: มากับทุกคำตอบที่มี now แล้วเดินต่อด้วย performance.now() ปรับนาฬิกาเครื่องจึงไม่มีผล
const strict = !!SB || !!BASE; let t0 = 0, p0 = 0, loose = !strict;
function setTime(v) { if (!(v > 1.7e12 && v < 1e14)) return; const first = !t0; t0 = v; p0 = performance.now(); if (first && Member.onClock) Member.onClock(); }
async function call(...a) { const j = await send(...a); if (j) setTime(j.now); return j; }
async function send(name, body, keepalive) {
  if (SB) return supabase(name, body, keepalive);
  const r = await fetch(BASE + '/api/member/' + name, body && { method: 'POST', keepalive, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(j.error || 'ติดต่อเซิร์ฟเวอร์ไม่ได้'), { code: r.status }); return j;
}
let me = null; try { me = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* ใช้แบบไม่มีบัญชี */ }
const keep = v => { me = v; try { v ? localStorage.setItem(KEY, JSON.stringify(v)) : localStorage.removeItem(KEY); } catch (e) { /* เข้าได้เฉพาะรอบนี้ */ } };
// ไม่ส่งรหัสรับของจากร้านค้าขึ้นไป เพราะใครรู้อีเมลก็โหลดเซฟได้
const pack = s => Object.assign({}, s, { shop: Object.assign({}, s.shop, { player: '' }) });
const Member = window.Member = {
  strict, floor: 0, onClock: null, // strict = เว็บจริงที่มีเซิร์ฟเวอร์, floor = เวลาที่ใช้ระหว่างยังไม่รู้เวลาเซิร์ฟเวอร์ (เวลาในเซฟ) ของรายวันจึงยังไม่ขึ้นวันใหม่
  get timed() { return !!t0 || loose; },
  clock() { return t0 ? t0 + performance.now() - p0 : loose ? Date.now() : Member.floor || Date.now(); },
  async time() { try { await call('config'); } catch (e) { /* ลองใหม่รอบหน้า */ } },
  open: false, hold: false, savedAt: 0, onMail: null, banned: '', // hold = กำลังเลือกเซฟ ห้ามบันทึกทับ
  get email() { return me && me.token ? me.email : ''; },
  ready: !web ? Promise.resolve() : call('config').then(c => { Member.open = !!c.open; if (!t0) loose = true; }, () => { /* ไม่มีเซิร์ฟเวอร์ */ }),
  async join(email) { const r = await call('join', { email }); keep({ email: r.email, token: r.token }); return r; }, // -> { email, isNew, save }
  // คืน false = บัญชีถูกใช้ที่เครื่องอื่นแล้ว หรือถูกระงับ (เหตุผลอยู่ใน Member.banned)
  async save(s, leaving) {
    if (!me || !me.token || Member.hold || !Object.keys(s.heroes).length) return true; // เซฟที่ยังไม่มีฮีโร่ เซิร์ฟเวอร์ไม่รับ รอส่งหลังอัญเชิญครั้งแรก
    const token = me.token, body = { token, save: pack(s) };
    // เบราว์เซอร์จำกัดคำขอตอนปิดหน้าไว้ที่ 64KB
    try { const r = await call('save', body, !!leaving && JSON.stringify(body).length < 6e4); Member.savedAt = Date.now(); if (!leaving && !Member.hold && me && me.token === token && Array.isArray(r.mail) && Member.onMail) Member.onMail(r.mail); }
    catch (e) { if ((e.code === 401 || e.code === 403) && me && me.token === token) { keep(null); Member.banned = e.code === 403 ? e.message : ''; return false; } }
    return true;
  },
  // ผู้เล่นบนแผนที่ของบท page (null = อันดับรวม) ไม่ได้เข้าบัญชีหรือดึงไม่ได้ = null
  async map(page) { if (!me || !me.token) return null; try { const r = await call('map', { token: me.token, page }); return Array.isArray(r.list) ? r.list : null; } catch (e) { return null; } },
  // อารีน่า (supabase/arena.sql): ดึงไม่ได้หรือเซิร์ฟเวอร์ไม่มีระบบนี้ = null  ข้อความจากเซิร์ฟเวอร์ (เช่น สิทธิ์หมด) = { error }
  async arena(name, body) { if (!me || !me.token) return null; try { return await call('arena' + (name ? '_' + name : ''), { token: me.token, ...body }); } catch (e) { return e.code && e.code !== 401 && e.code !== 403 && SB ? { error: e.message } : null; } },
  async leave() { const t = me && me.token; keep(null); Member.hold = false; if (t) await call('leave', { token: t }).catch(() => {}); },
};
})();
