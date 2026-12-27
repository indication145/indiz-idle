// ติดต่อเซิร์ฟเวอร์ชำระเงิน: เว็บจริงใช้ Supabase (supabase/functions/pay ผูกของกับบัญชี)  เครื่องตัวเองใช้ server/server.js (ผูกกับรหัส player ในเซฟ)  ไฟล์นี้ไม่มีคีย์ลับและไม่ตัดสินเองว่าจ่ายแล้วหรือยัง
//
// Pay.mode   'live' = เซิร์ฟเวอร์เปิดขาย
//            'test' = เปิดเกมจากเครื่องตัวเองโดยไม่มีเซิร์ฟเวอร์ชำระเงิน กดซื้อแล้วได้ของเลย ไม่ตัดเงิน
//            'off'  = อยู่บนเว็บแต่ยังไม่เปิดขาย ปุ่มซื้อปิด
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
async function call(name, body) {
  if (SB) {
    const r = await fetch(`${SB}/functions/v1/pay/${name}`, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: meta('indiz-supabase-key') }, body: JSON.stringify({ ...body, ...who() }) });
    const j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(j.error || 'ติดต่อร้านค้าไม่ได้'), j.error && { code: r.status }); return j;
  }
  const r = await fetch(BASE + '/api/shop/' + name, body && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json(); if (!r.ok) throw new Error(j.error); return j;
}
const Pay = window.Pay = {
  mode: local ? 'test' : 'off', sandbox: false, owed: false, ways: ['qr'], // sandbox = เซิร์ฟเวอร์ใช้คีย์ทดสอบของ Stripe, owed = ปิดร้านแล้วแต่ยังรับของที่จ่ายไว้ได้, ways = ช่องทางจ่ายที่เลือกได้ (qr พร้อมเพย์, card บัตร)
  account: !!SB, who: () => who().token, // account = ของที่ซื้อผูกกับบัญชี ต้องเข้าบัญชีก่อนซื้อ
  // ถามใหม่ทุกครั้งที่เข้าบัญชี เพราะช่วงทดสอบเปิดเฉพาะบางบัญชี
  refresh: () => !web ? Promise.resolve() : call('config').then(c => { Pay.mode = c.enabled ? 'live' : 'off'; Pay.sandbox = c.test; Pay.owed = !!c.owed; Pay.ways = Array.isArray(c.ways) && c.ways.length ? c.ways : ['qr']; }, () => { /* ไม่มีเซิร์ฟเวอร์: ใช้ค่าตั้งต้น */ }),
  ready: null,
  newPlayer: () => Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join(''),
  testReceipt: () => `test-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  checkout: (player, item, way) => call('checkout', SB ? { item, way, baht: (Core.DATA.shop.find(p => p.id === item) || {}).baht } : { player, item }), // -> { url, old } หน้าจ่ายเงิน (old = หน้าเดิมที่ค้างอยู่)
  orders: player => call('orders', SB ? {} : { player }),                  // -> { orders: [{ id, item }], pending }
  ack: (player, ids) => call('ack', SB ? { ids } : { player, ids }),            // แจ้งว่าเกมรับของและบันทึกแล้ว
};
// รอ member.js โหลดก่อน จึงรู้ว่าเลือกเซิร์ฟเวอร์ไหน
Pay.ready = Promise.resolve().then(() => document.readyState === 'loading' ? new Promise(r => document.addEventListener('DOMContentLoaded', r, { once: true })) : 0).then(() => Pay.refresh());
})();
