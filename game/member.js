// สมาชิกช่วง CBT: ใช้แค่อีเมล ไม่มีรหัสผ่าน เซฟเก็บบนเซิร์ฟเวอร์ (server/server.js) ทีละเครื่อง เครื่องล่าสุดที่เข้าคือเครื่องที่ใช้ได้
// ถ้าไม่มีเซิร์ฟเวอร์ Member.open = false แล้วเกมเล่นแบบเดิม (เซฟในเบราว์เซอร์)
(function () {
'use strict';
const KEY = 'indiz-idle-member', BASE = (document.querySelector('meta[name="indiz-api"]') || {}).content || '';
const web = !!BASE || location.protocol.startsWith('http');
async function call(name, body, keepalive) {
  const r = await fetch(BASE + '/api/member/' + name, body && { method: 'POST', keepalive, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(j.error || 'ติดต่อเซิร์ฟเวอร์ไม่ได้'), { code: r.status }); return j;
}
let me = null; try { me = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* ใช้แบบไม่มีบัญชี */ }
const keep = v => { me = v; try { v ? localStorage.setItem(KEY, JSON.stringify(v)) : localStorage.removeItem(KEY); } catch (e) { /* เข้าได้เฉพาะรอบนี้ */ } };
// ไม่ส่งรหัสรับของจากร้านค้าขึ้นไป เพราะใครรู้อีเมลก็โหลดเซฟได้
const pack = s => Object.assign({}, s, { shop: Object.assign({}, s.shop, { player: '' }) });
const Member = window.Member = {
  open: false, hold: false, savedAt: 0, // hold = กำลังเลือกเซฟ ห้ามบันทึกทับ
  get email() { return me && me.token ? me.email : ''; },
  ready: !web ? Promise.resolve() : call('config').then(c => { Member.open = !!c.open; }, () => { /* ไม่มีเซิร์ฟเวอร์ */ }),
  async join(email) { const r = await call('join', { email }); keep({ email: r.email, token: r.token }); return r; }, // -> { email, isNew, save }
  // คืน false = บัญชีถูกใช้ที่เครื่องอื่นแล้ว
  async save(s, leaving) {
    if (!me || !me.token || Member.hold) return true; const token = me.token, body = { token, save: pack(s) };
    // เบราว์เซอร์จำกัดคำขอตอนปิดหน้าไว้ที่ 64KB
    try { await call('save', body, !!leaving && JSON.stringify(body).length < 6e4); Member.savedAt = Date.now(); }
    catch (e) { if (e.code === 401 && me && me.token === token) { keep(null); return false; } }
    return true;
  },
  async leave() { const t = me && me.token; keep(null); Member.hold = false; if (t) await call('leave', { token: t }).catch(() => {}); },
};
})();
