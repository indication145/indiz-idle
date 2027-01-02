// ติดต่อเซิร์ฟเวอร์ชำระเงิน: เว็บจริงใช้ Supabase (supabase/functions/pay ผูกของกับบัญชี)  เครื่องตัวเองใช้ server/server.js (ผูกกับรหัส player ในเซฟ)  ไฟล์นี้ไม่มีคีย์ลับและไม่ตัดสินเองว่าจ่ายแล้วหรือยัง
//
// Pay.mode   'live' = เซิร์ฟเวอร์เปิดขาย
//            'test' = เปิดเกมจากเครื่องตัวเองโดยไม่มีเซิร์ฟเวอร์ชำระเงิน กดซื้อแล้วได้ของเลย ไม่ตัดเงิน
//            'off'  = อยู่บนเว็บแต่ยังไม่เปิดขาย ปุ่มซื้อปิด
// Pay.slip   true = ร้านใช้ QR ของผู้ขายกับสลิป (supabase/slip.sql) แอดมินเปิดปิดเองในหน้าแอดมิน  ร้านสลิปปิดอยู่ = ถาม Edge Function pay แบบเดิม
(function () {
'use strict';
const meta = n => (document.querySelector(`meta[name="${n}"]`) || {}).content || '', BASE = meta('indiz-api'); // ที่อยู่เซิร์ฟเวอร์ (ว่าง = เว็บเดียวกับเกม)
const web = !!BASE || location.protocol.startsWith('http'), local = !web || ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
const SB = local ? '' : meta('indiz-supabase').replace(/\/+$/, '');
// บัญชีที่เข้าอยู่ (member.js เป็นคนเก็บ คีย์แยกตามเซิร์ฟเวอร์ที่เลือก)
function who() {
  const id = window.Member && Member.srv ? Member.srv.id : 1, k = window.Member && Member.slot ? Member.slot('indiz-idle-member') : 'indiz-idle-member';
  try { const m = JSON.parse(localStorage.getItem(k)); return { srv: id, token: m && m.token || '' }; } catch (e) { return { srv: id, token: '' }; }
}
const said = t => window.Lang ? Lang.err(t) : t; // ดู member.js
async function call(name, body) {
  if (SB) {
    const r = await fetch(`${SB}/functions/v1/pay/${name}`, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: meta('indiz-supabase-key') }, body: JSON.stringify({ ...body, ...who() }) });
    const j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(said(j.error) || 'ติดต่อร้านค้าไม่ได้'), j.error && { code: r.status }); return j;
  }
  const r = await fetch(BASE + '/api/shop/' + name, body && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json(); if (!r.ok) throw new Error(said(j.error)); return j;
}
// ร้านแบบแนบสลิป: เรียกฟังก์ชัน indiz_slip_* ในฐานข้อมูลตรงๆ
async function slip(name, body) {
  const r = await fetch(`${SB}/rest/v1/rpc/indiz_slip_${name}`, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: meta('indiz-supabase-key') }, body: JSON.stringify({ ...body, ...who() }) });
  const j = await r.json().catch(() => null); if (!r.ok) { const m = /^PT(4\d\d|503)$/.exec(j && j.code); throw Object.assign(new Error(m ? said(j.message) : 'ติดต่อร้านค้าไม่ได้'), m && { code: +m[1] }); } return j;
}
const baht = item => (Core.DATA.shop.find(p => p.id === item) || {}).baht;
// ร้านสลิปก่อน ถ้าไม่ได้ใช้ (หรือยังไม่ได้รัน slip.sql) ค่อยใช้แบบเดิม
async function refresh() {
  if (!web) return;
  const s = SB ? await slip('config').catch(() => null) : null; Pay.waiting = s ? s.waiting : 0; Pay.old = !!(s && s.old); Pay.slip = !!(s && s.use);
  if (Pay.slip) return void Object.assign(Pay, { mode: s.on ? 'live' : 'off', sandbox: s.test, owed: true, ways: ['slip'] });
  await call('config').then(c => { Pay.mode = c.enabled ? 'live' : 'off'; Pay.sandbox = c.test; Pay.owed = !!c.owed; Pay.ways = Array.isArray(c.ways) && c.ways.length ? c.ways : ['qr']; }, () => { /* ไม่มีเซิร์ฟเวอร์: ใช้ค่าตั้งต้น */ });
  if (Pay.waiting) Pay.owed = true; // ปิดร้านสลิปแล้ว ของที่อนุมัติไว้ยังมารับได้
}
const Pay = window.Pay = {
  mode: local ? 'test' : 'off', slip: false, waiting: 0, old: false, rows: [], sandbox: false, owed: false, ways: ['qr'], // sandbox = เซิร์ฟเวอร์ใช้คีย์ทดสอบของ Stripe, owed = ปิดร้านแล้วแต่ยังรับของที่จ่ายไว้ได้, ways = ช่องทางจ่ายที่เลือกได้ (qr พร้อมเพย์, card บัตร, slip แนบสลิป), waiting = สลิปที่ยังรอตรวจหรือรอรับของ, old = มีรายการของช่องทางเดิมค้างอยู่ตอนเปิดร้านสลิป, rows = สถานะสลิปล่าสุด
  account: !!SB, who: () => who().token, // account = ของที่ซื้อผูกกับบัญชี ต้องเข้าบัญชีก่อนซื้อ
  // ถามใหม่ทุกครั้งที่เข้าบัญชี เพราะช่วงทดสอบเปิดเฉพาะบางบัญชี
  refresh,
  ready: null,
  newPlayer: () => Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join(''),
  testReceipt: () => `test-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  checkout: (player, item, way) => call('checkout', SB ? { item, way, baht: baht(item) } : { player, item }), // -> { url, old } หน้าจ่ายเงิน (old = หน้าเดิมที่ค้างอยู่)
  slipOpen: item => slip('open', { item }),                                // -> { pp, qr, name, baht, test } เลขพร้อมเพย์ (สร้าง QR ใส่ยอดเองใน qr.js) หรือรูป QR ของผู้ขาย (JPEG base64)
  slipSend: (item, img) => slip('send', { item, baht: baht(item), img }).then(r => { if (r && r.error) throw Object.assign(new Error(said(r.error)), { code: 400 }); return r; }),       // ส่งรูปสลิป (JPEG base64) รอแอดมินตรวจ
  slips: () => SB && who().token ? slip('list').then(r => { Pay.waiting = r.pending + r.orders.length; Pay.rows = r.slips; return r; }) : Promise.resolve({ orders: [], pending: 0, slips: [] }), // สถานะสลิป 5 รายการล่าสุด
  // -> { orders: [{ id, item }], pending }  รวมทั้งสองแบบ
  async orders(player) {
    if (!SB) return call('orders', { player });
    const l = await Promise.allSettled([Pay.waiting || Pay.slip ? Pay.slips() : { orders: [], pending: 0 }, Pay.slip && !Pay.old ? { orders: [], pending: 0 } : call('orders', {})]), ok = l.filter(x => x.status === 'fulfilled').map(x => x.value); if (!ok.length) throw l[0].reason;
    return { orders: ok.flatMap(r => r.orders).filter((o, i, a) => a.findIndex(x => x.id === o.id) === i), pending: ok.reduce((n, r) => n + r.pending, 0) };
  },
  // แจ้งว่าเกมรับของและบันทึกแล้ว
  ack: (player, ids) => !SB ? call('ack', { player, ids }) : Promise.allSettled([slip('ack', { ids }), Pay.slip ? null : call('ack', { ids })]),
};
// รอ member.js โหลดก่อน จึงรู้ว่าเลือกเซิร์ฟเวอร์ไหน
Pay.ready = Promise.resolve().then(() => document.readyState === 'loading' ? new Promise(r => document.addEventListener('DOMContentLoaded', r, { once: true })) : 0).then(() => Pay.refresh());
})();
