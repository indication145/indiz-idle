// ตัวต่อ ChillPay (QR พร้อมเพย์) เฉพาะ Sandbox: ใช้กับเซิร์ฟเวอร์ 1 TEST เท่านั้น ยังไม่มีที่อยู่ของระบบเงินจริงในไฟล์นี้โดยตั้งใจ
// คู่มือ: ChillPay Merchant Integration Manual v1.2.9 หัวข้อ 2.3 (สร้างรายการ) และ 4 (ถามสถานะ)
// ไม่เชื่อผลที่เบราว์เซอร์หรือ URL Background ส่งมา: ถามสถานะจาก ChillPay เองทุกครั้ง
import { createHash } from 'node:crypto';
const API = 'https://sandbox-appsrv2.chillpay.co/api/v2/', DAY = 864e5;
const md5 = s => createHash('md5').update(s, 'utf8').digest('hex');
// ลำดับตามตาราง 2.2 ห้ามสลับ เพราะ CheckSum ต่อค่าตามลำดับนี้ (ช่องที่ไม่ใช้คือค่าว่าง)
const FIELDS = ['MerchantCode', 'OrderNo', 'CustomerId', 'Amount', 'PhoneNumber', 'Description', 'ChannelCode', 'Currency', 'LangCode', 'RouteNo', 'IPAddress', 'ApiKey', 'TokenFlag', 'CreditToken', 'CreditMonth', 'ShopID', 'ProductImageUrl', 'CustEmail', 'CardType', 'CustName'];
export const orderNo = id => id.replace(/-/g, '').slice(0, 20); // ยาวได้ไม่เกิน 20 ตัว ห้ามมีขีด
// 'YYYYMMDDHHMMSS' เวลาไทย > มิลลิวินาที (อ่านไม่ได้ = อีก 1 วัน)
const when = s => { const m = /^(\d{4})(\d\d)(\d\d)(\d\d)(\d\d)(\d\d)$/.exec(s || ''), t = m ? Date.parse(`${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}+07:00`) : NaN; return Number.isFinite(t) ? t : Date.now() + DAY; };

// ช่องทางที่ผู้เล่นเลือกได้: qr = พร้อมเพย์, card = บัตร (แต่ละช่องทางต้องใส่ URL ในหน้า Payment Channel ของ ChillPay เอง)
const CHANNEL = { qr: 'bank_qrcode', card: 'creditcard' };
export function chillpay({ merchant, apiKey, md5Key, route = '1' }, http = fetch) {
  async function post(path, form) {
    const r = await http(API + path, { method: 'POST', signal: AbortSignal.timeout(15000), body: new URLSearchParams(form) });
    const j = await r.json().catch(() => null); if (!r.ok || !j) throw new Error(`ChillPay ${r.status}`); return j;
  }
  return {
    live: false, ways: Object.keys(CHANNEL), owns: s => s.startsWith('cp|'), // ช่อง session ในตาราง pay_orders = cp|เลขรายการ|เวลาหมดอายุ|หน้าจ่ายเงิน
    async create({ id, item, satang, ip, way }) {
      const f = { MerchantCode: merchant, OrderNo: orderNo(id), CustomerId: orderNo(id), Amount: String(satang), Description: 'Indiz Idle ' + item, ChannelCode: CHANNEL[way], Currency: '764', LangCode: 'TH', RouteNo: route,
        IPAddress: /^\d{1,3}(\.\d{1,3}){3}$/.test(ip || '') ? ip : '127.0.0.1', ApiKey: apiKey }; // ช่องนี้ยาวไม่พอสำหรับ IPv6
      const j = await post('Payment/', { ...f, CheckSum: md5(FIELDS.map(k => f[k] ?? '').join('') + md5Key) });
      if (j.Status !== 0 || j.Code !== 200) throw new Error(`ChillPay ${j.Code}: ${j.Message}`);
      const u = new URL(j.PaymentUrl); if (u.protocol !== 'https:' || !u.hostname.endsWith('.chillpay.co')) throw new Error('ChillPay: หน้าจ่ายเงินไม่ใช่ของ ChillPay');
      if (!/^[1-9]\d*$/.test(String(j.TransactionId))) throw new Error('ChillPay: ไม่มีเลขรายการ');
      return { session: ['cp', j.TransactionId, when(j.ExpiredDate), u.href].join('|'), url: u.href };
    },
    // paid = จ่ายแล้ว, dead = จบแบบไม่จ่าย, open = ยังรอ, odd = ข้อมูลไม่ตรงต้องตรวจเอง
    async look(o) {
      const [, tx, end, ...rest] = o.session.split('|'), url = rest.join('|');
      const j = await post('PaymentStatus/', { MerchantCode: merchant, TransactionId: tx, ApiKey: apiKey, CheckSum: md5(merchant + tx + apiKey + md5Key) });
      // ยังไม่มีผลจ่าย ChillPay ตอบรายการว่าง (เลข 0 สถานะ 9 ไม่มี ReturnCode) ไม่ตรงคู่มือ พบจริง 2026-12-27  ถ้าคีย์ผิดจะมี ReturnCode มาด้วย
      const none = !j.ReturnCode && j.TransactionId === 0 && j.PaymentStatus === 9 && j.OrderNo == null;
      if (!none && String(j.TransactionId) !== tx) throw new Error(`ChillPay ${j.ReturnCode}: ${j.ReturnMessage} (เลข ${j.TransactionId} สถานะ ${j.PaymentStatus})`); // เรียกไม่สำเร็จก็ยังส่ง PaymentStatus 9 กลับมา จึงต้องเช็กเลขรายการก่อน
      if (j.PaymentStatus === 0 || j.PaymentStatus === 23) return { state: j.OrderNo === orderNo(o.id) && j.Amount === o.satang && (j.Currency == null || j.Currency === '764') ? 'paid' : 'odd' }; // 23 = จ่ายแล้วและโอนให้ร้านแล้ว
      if ([1, 2, 3].includes(j.PaymentStatus)) return { state: 'dead' };
      if (j.PaymentStatus !== 9) return { state: 'odd' }; // 20-26 = ยกเลิกหรือคืนเงิน
      return Date.now() > +end + DAY ? { state: 'dead' } : Date.now() > +end ? { state: 'open' } : { state: 'open', url }; // หมดอายุแล้วเผื่อผลมาช้าอีก 1 วัน
    },
  };
}
