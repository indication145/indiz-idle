// สมองของร้านค้าพร้อมเพย์ (Stripe Checkout หรือ ChillPay ใน chillpay.mjs)  ไม่ผูกกับ Deno จึงทดสอบด้วย Node ได้: node --test tests/pay.test.js
import { chillpay } from './chillpay.mjs';
// ราคาต้องตรงกับ DATA.shop ใน game/core.js (มีเทสต์เทียบ) แก้ราคาแล้วต้องลงฟังก์ชันใหม่ ไม่งั้นปุ่มซื้อจะขึ้นว่าราคาเปลี่ยน
export const ITEMS = {
  starter: { name: 'แพ็กเริ่มต้น', baht: 35, once: true },
  helios1: { name: 'แพ็กเริ่มต้น เฮลิออส', baht: 35, once: true },
  helios2: { name: 'แพ็กเฮลิออส ดาวแดง', baht: 199, once: true },
  premium: { name: 'พรีเมียมรายเดือน', baht: 149 },
  plus: { name: 'พรีเมียม+ รายเดือน', baht: 399 },
  gem1: { name: 'เพชรกำมือ', baht: 69 },
  gem2: { name: 'เพชรถุงใหญ่', baht: 179 },
  gem3: { name: 'เพชรหีบสมบัติ', baht: 349 },
};
// เซิร์ฟเวอร์ไหนใช้คีย์แบบไหน (ผู้ใช้กำหนด 2026-12-27): 1 TEST = sandbox ไม่ตัดเงินจริง, 2 CBT = เงินจริง  เพิ่มเซิร์ฟเวอร์ใน DATA.servers ต้องเพิ่มที่นี่ด้วย
export const MODE = { 1: 'test', 2: 'live' };
const bad = (code, msg) => Object.assign(new Error(msg), { code });

// ตัวต่อผู้ให้บริการทุกเจ้ามีหน้าตาเดียวกัน: live, ways (ช่องทางจ่าย qr = พร้อมเพย์ card = บัตร), owns(session), create({ id, item, satang, ip, way }) > { session, url }, look(รายการ) > { state: paid|dead|open|odd, url }
function stripePay({ key, site, http }) {
  const live = /_live_/.test(key);
  async function stripe(path, form, idem) {
    const r = await http('https://api.stripe.com' + path, { method: form ? 'POST' : 'GET', signal: AbortSignal.timeout(15000), body: form && new URLSearchParams(form),
      headers: { Authorization: 'Bearer ' + key, 'Stripe-Version': '2026-09-30.endive', ...(idem && { 'Idempotency-Key': idem }) } });
    const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(`Stripe ${r.status}: ${j.error?.message ?? 'ไม่ทราบสาเหตุ'}`); return j;
  }
  return {
    live, ways: ['qr'], owns: s => s.startsWith('cs_'),
    async create({ id, item, satang }) {
      const s = await stripe('/v1/checkout/sessions', { mode: 'payment', 'allowed_payment_method_types[0]': 'promptpay', locale: 'th', client_reference_id: id,
        'line_items[0][quantity]': '1', 'line_items[0][price_data][currency]': 'thb', 'line_items[0][price_data][unit_amount]': String(satang), 'line_items[0][price_data][product_data][name]': `Indiz Idle: ${ITEMS[item].name}`,
        success_url: site + '?paid=1', cancel_url: site + '?paid=0' }, id);
      return { session: s.id, url: s.url };
    },
    async look(o) {
      const s = await stripe('/v1/checkout/sessions/' + encodeURIComponent(o.session));
      if (s.payment_status === 'paid') return { state: s.client_reference_id === o.id && s.currency === 'thb' && s.amount_total === o.satang && s.livemode === live ? 'paid' : 'odd' };
      return s.status === 'expired' ? { state: 'dead' } : { state: 'open', url: s.status === 'open' ? s.url : '' };
    },
  };
}

// key = คีย์ Stripe, chill = คีย์ ChillPay Sandbox { merchant, apiKey, md5Key } (มี = ใช้ ChillPay เปิดรายการใหม่ ส่วนรายการ Stripe ที่ค้างยังเช็กได้), open = เปิดขายจริงแล้ว (ใช้กับคีย์จริงเท่านั้น)
// rpc(ชื่อ, ค่า) = ฟังก์ชัน indiz_pay_* ใน supabase/pay.sql, site = ที่อยู่เกม
export function shop({ key, chill, open, rpc, site, http = fetch, log = console.error }) {
  const by = [chill && chillpay(chill, http), key && stripePay({ key, site, http })].filter(Boolean), main = by[0], live = !!main?.live;
  // ถามผู้ให้บริการว่ารายการที่ค้างจ่ายแล้วหรือยัง  คืนหน้าจ่ายเงินที่ยังเปิดอยู่ { รหัสสินค้า: { url, satang } }
  async function check(who, force) {
    const left = {};
    await Promise.all((await rpc('due', { ...who, live, force })).map(async o => {
      try {
        const p = by.find(x => x.live === live && x.owns(o.session)); if (!p) return;
        const { state, url } = await p.look(o);
        if (state === 'paid' || state === 'dead') await rpc('mark', { id: o.id, ok: state === 'paid' });
        else if (state === 'odd') log('ยอดหรือเลขรายการไม่ตรง ต้องตรวจเอง', o.id);
        else if (url) left[o.item] = { url, satang: o.satang };
      } catch (e) { log('เช็กรายการไม่สำเร็จ', o.id, e.message); }
    }));
    return left;
  }
  // คีย์ทดสอบ: ซื้อได้เฉพาะบัญชีผู้ทดสอบ  คีย์จริง: ต้องเปิดสวิตช์ขายก่อน
  const enabled = async who => !!main && (live ? !!open : !!who.token && (await rpc('me', who)).tester);
  const API = {
    // owed = คีย์จริงแต่ปิดร้านอยู่ เกมยังมาถามรับของที่จ่ายไปแล้วได้
    async config(who) { const o = { enabled: false, test: !live, owed: live, ways: main?.ways ?? [] }; try { o.enabled = await enabled(who); } catch (e) { if (!e.code) log(e.message); } return o; },
    async checkout(who, body, ip) {
      const p = Object.hasOwn(ITEMS, body.item) ? ITEMS[body.item] : null; if (!p) throw bad(400, 'ไม่มีสินค้านี้');
      if (!await enabled(who)) throw bad(503, 'ร้านค้ายังไม่เปิดขาย');
      const way = body.way ?? 'qr'; if (!main.ways.includes(way)) throw bad(400, 'ช่องทางจ่ายนี้ยังไม่เปิด ลองช่องทางอื่น'); // เกมรุ่นเก่าไม่ส่งมา = พร้อมเพย์
      if (body.baht !== p.baht) throw bad(409, 'ราคาเพิ่งเปลี่ยน โหลดหน้าเกมใหม่แล้วลองอีกครั้ง');
      const left = (await check(who, true))[body.item]; if (p.once && left && left.satang === p.baht * 100) return { url: left.url, old: true }; // ซื้อได้ครั้งเดียว: ใช้หน้าจ่ายเดิม กันจ่ายซ้ำสองหน้า
      const id = await rpc('new', { ...who, item: body.item, satang: p.baht * 100, live, once: !!p.once });
      try {
        const s = await main.create({ id, item: body.item, satang: p.baht * 100, ip, way }); await rpc('session', { id, session: s.session }); return { url: s.url }; // จดเลขไม่สำเร็จ = ไม่พาไปจ่าย
      } catch (e) { log('สร้างรายการไม่สำเร็จ', e.message); await rpc('mark', { id, ok: false }).catch(() => {}); throw bad(502, 'ระบบชำระเงินขัดข้อง'); }
    },
    async orders(who) { if (!main) throw bad(503, 'ร้านค้ายังไม่เปิดขาย'); await check(who, false); return rpc('list', { ...who, live }); }, // ปิดร้านแล้วของที่จ่ายไปแล้วยังรับได้
    async ack(who, body) { const ids = (Array.isArray(body.ids) ? body.ids : []).filter(i => /^[0-9a-f-]{36}$/.test(i)).slice(0, 100); if (ids.length) await rpc('ack', { ...who, ids }); return { ok: true }; },
  };
  return async (name, body, ip) => {
    if (!Object.hasOwn(API, name)) throw bad(404, 'ไม่พบ');
    const who = { srv: Number.isInteger(body.srv) ? body.srv : 1, token: typeof body.token === 'string' ? body.token.slice(0, 200) : '' };
    if (name !== 'config' && !who.token) throw bad(401, 'เข้าบัญชีก่อนซื้อ ของจะได้ไม่หาย');
    return API[name](who, body, ip);
  };
}
// ร้านของทุกเซิร์ฟเวอร์: เลือกคีย์จากเลขเซิร์ฟเวอร์  คีย์ผิดแบบ (เช่นใส่คีย์จริงให้ TEST) = ถือว่าไม่มีคีย์ ร้านนั้นปิด
// chill = ใช้กับร้านโหมด test เท่านั้น คีย์ไม่ครบ = ไม่ใช้ ChillPay
export function shops({ testKey, liveKey, chill, ...o }) {
  const fit = { test: /_test_/.test(testKey || '') ? testKey : '', live: /_live_/.test(liveKey || '') ? liveKey : '' };
  const cp = chill?.merchant && chill.apiKey && chill.md5Key ? chill : null;
  const run = Object.fromEntries(Object.entries(MODE).map(([srv, m]) => [srv, shop({ ...o, key: fit[m], chill: m === 'test' ? cp : null })]));
  return async (name, body, ip) => { const srv = body.srv ?? 1; if (!Object.hasOwn(run, srv)) throw bad(400, 'ไม่มีเซิร์ฟเวอร์นี้'); return run[srv](name, { ...body, srv: +srv }, ip); };
}
