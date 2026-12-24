// ติดต่อเซิร์ฟเวอร์ชำระเงิน (server/server.js) ไฟล์นี้ไม่มีคีย์ลับและไม่ตัดสินเองว่าจ่ายแล้วหรือยัง
//
// Pay.mode   'live' = เซิร์ฟเวอร์เปิดขาย
//            'test' = เปิดเกมจากเครื่องตัวเองโดยไม่มีเซิร์ฟเวอร์ชำระเงิน กดซื้อแล้วได้ของเลย ไม่ตัดเงิน
//            'off'  = อยู่บนเว็บแต่ยังไม่เปิดขาย ปุ่มซื้อปิด
(function () {
'use strict';
const BASE = (document.querySelector('meta[name="indiz-api"]') || {}).content || ''; // ที่อยู่เซิร์ฟเวอร์ (ว่าง = เว็บเดียวกับเกม)
const web = !!BASE || location.protocol.startsWith('http'), local = !web || ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
async function call(name, body) {
  const r = await fetch(BASE + '/api/shop/' + name, body && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json(); if (!r.ok) throw new Error(j.error); return j;
}
const Pay = window.Pay = {
  mode: local ? 'test' : 'off', sandbox: false, // sandbox = เซิร์ฟเวอร์ใช้คีย์ทดสอบของ Stripe
  ready: !web ? Promise.resolve() : call('config').then(c => { Pay.mode = c.enabled ? 'live' : 'off'; Pay.sandbox = c.test; }, () => { /* ไม่มีเซิร์ฟเวอร์: ใช้ค่าตั้งต้น */ }),
  newPlayer: () => Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join(''),
  testReceipt: () => `test-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  checkout: (player, item) => call('checkout', { player, item }), // -> { url } หน้าสแกน QR
  orders: player => call('orders', { player }),                  // -> { orders: [{ id, item }], pending }
  ack: (player, ids) => call('ack', { player, ids }),            // แจ้งว่าเกมรับของและบันทึกแล้ว
};
})();
