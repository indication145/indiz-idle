// สมองของร้านค้าพร้อมเพย์ (Stripe Checkout)  ไม่ผูกกับ Deno จึงทดสอบด้วย Node ได้: node --test tests/pay.test.js
// ราคาต้องตรงกับ DATA.shop ใน game/core.js (มีเทสต์เทียบ) แก้ราคาแล้วต้องลงฟังก์ชันใหม่ ไม่งั้นปุ่มซื้อจะขึ้นว่าราคาเปลี่ยน
export const ITEMS = {
  starter: { name: 'แพ็กเริ่มต้น', baht: 35, once: true },
  premium: { name: 'พรีเมียมรายเดือน', baht: 149 },
  plus: { name: 'พรีเมียม+ รายเดือน', baht: 399 },
  gem1: { name: 'เพชรกำมือ', baht: 69 },
  gem2: { name: 'เพชรถุงใหญ่', baht: 179 },
  gem3: { name: 'เพชรหีบสมบัติ', baht: 349 },
};
// เซิร์ฟเวอร์ไหนใช้คีย์แบบไหน (ผู้ใช้กำหนด 2026-12-27): 1 TEST = sandbox ไม่ตัดเงินจริง, 2 CBT = เงินจริง  เพิ่มเซิร์ฟเวอร์ใน DATA.servers ต้องเพิ่มที่นี่ด้วย
export const MODE = { 1: 'test', 2: 'live' };
const bad = (code, msg) => Object.assign(new Error(msg), { code });

// key = คีย์ Stripe, open = เปิดขายจริงแล้ว (ใช้กับคีย์จริงเท่านั้น), rpc(ชื่อ, ค่า) = ฟังก์ชัน indiz_pay_* ใน supabase/pay.sql, site = ที่อยู่เกม
export function shop({ key, open, rpc, site, http = fetch, log = console.error }) {
  const live = /_live_/.test(key || '');
  async function stripe(path, form, idem) {
    const r = await http('https://api.stripe.com' + path, { method: form ? 'POST' : 'GET', signal: AbortSignal.timeout(15000), body: form && new URLSearchParams(form),
      headers: { Authorization: 'Bearer ' + key, 'Stripe-Version': '2026-09-30.endive', ...(idem && { 'Idempotency-Key': idem }) } });
    const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(`Stripe ${r.status}: ${j.error?.message ?? 'ไม่ทราบสาเหตุ'}`); return j;
  }
  // ถาม Stripe ว่ารายการที่ค้างจ่ายแล้วหรือยัง  คืนหน้าจ่ายเงินที่ยังเปิดอยู่ { รหัสสินค้า: { url, satang } }
  async function check(who, force) {
    const left = {};
    await Promise.all((await rpc('due', { ...who, live, force })).map(async o => {
      try {
        const s = await stripe('/v1/checkout/sessions/' + encodeURIComponent(o.session));
        if (s.payment_status === 'paid') {
          if (s.client_reference_id === o.id && s.currency === 'thb' && s.amount_total === o.satang && s.livemode === live) await rpc('mark', { id: o.id, ok: true });
          else log('ยอดหรือเลขรายการไม่ตรง ต้องตรวจเอง', o.id);
        } else if (s.status === 'expired') await rpc('mark', { id: o.id, ok: false });
        else if (s.status === 'open' && s.url) left[o.item] = { url: s.url, satang: o.satang };
      } catch (e) { log('เช็กรายการไม่สำเร็จ', o.id, e.message); }
    }));
    return left;
  }
  // คีย์ทดสอบ: ซื้อได้เฉพาะบัญชีผู้ทดสอบ  คีย์จริง: ต้องเปิดสวิตช์ขายก่อน
  const enabled = async who => !!key && (live ? !!open : !!who.token && (await rpc('me', who)).tester);
  const API = {
    // owed = คีย์จริงแต่ปิดร้านอยู่ เกมยังมาถามรับของที่จ่ายไปแล้วได้
    async config(who) { const o = { enabled: false, test: !live, owed: live }; try { o.enabled = await enabled(who); } catch (e) { if (!e.code) log(e.message); } return o; },
    async checkout(who, body) {
      const p = Object.hasOwn(ITEMS, body.item) ? ITEMS[body.item] : null; if (!p) throw bad(400, 'ไม่มีสินค้านี้');
      if (!await enabled(who)) throw bad(503, 'ร้านค้ายังไม่เปิดขาย');
      if (body.baht !== p.baht) throw bad(409, 'ราคาเพิ่งเปลี่ยน โหลดหน้าเกมใหม่แล้วลองอีกครั้ง');
      const left = (await check(who, true))[body.item]; if (p.once && left && left.satang === p.baht * 100) return { url: left.url }; // ซื้อได้ครั้งเดียว: ใช้หน้าจ่ายเดิม กันจ่ายซ้ำสองหน้า
      const id = await rpc('new', { ...who, item: body.item, satang: p.baht * 100, live, once: !!p.once });
      try {
        const s = await stripe('/v1/checkout/sessions', { mode: 'payment', 'allowed_payment_method_types[0]': 'promptpay', locale: 'th', client_reference_id: id,
          'line_items[0][quantity]': '1', 'line_items[0][price_data][currency]': 'thb', 'line_items[0][price_data][unit_amount]': String(p.baht * 100), 'line_items[0][price_data][product_data][name]': `Indiz Idle: ${p.name}`,
          success_url: site + '?paid=1', cancel_url: site + '?paid=0' }, id);
        await rpc('session', { id, session: s.id }); return { url: s.url }; // จดเลขไม่สำเร็จ = ไม่พาไปจ่าย
      } catch (e) { log('สร้างรายการไม่สำเร็จ', e.message); await rpc('mark', { id, ok: false }).catch(() => {}); throw bad(502, 'ระบบชำระเงินขัดข้อง'); }
    },
    async orders(who) { if (!key) throw bad(503, 'ร้านค้ายังไม่เปิดขาย'); await check(who, false); return rpc('list', { ...who, live }); }, // ปิดร้านแล้วของที่จ่ายไปแล้วยังรับได้
    async ack(who, body) { const ids = (Array.isArray(body.ids) ? body.ids : []).filter(i => /^[0-9a-f-]{36}$/.test(i)).slice(0, 100); if (ids.length) await rpc('ack', { ...who, ids }); return { ok: true }; },
  };
  return async (name, body) => {
    if (!Object.hasOwn(API, name)) throw bad(404, 'ไม่พบ');
    const who = { srv: Number.isInteger(body.srv) ? body.srv : 1, token: typeof body.token === 'string' ? body.token.slice(0, 200) : '' };
    if (name !== 'config' && !who.token) throw bad(401, 'เข้าบัญชีก่อนซื้อ ของจะได้ไม่หาย');
    return API[name](who, body);
  };
}
// ร้านของทุกเซิร์ฟเวอร์: เลือกคีย์จากเลขเซิร์ฟเวอร์  คีย์ผิดแบบ (เช่นใส่คีย์จริงให้ TEST) = ถือว่าไม่มีคีย์ ร้านนั้นปิด
export function shops({ testKey, liveKey, ...o }) {
  const fit = { test: /_test_/.test(testKey || '') ? testKey : '', live: /_live_/.test(liveKey || '') ? liveKey : '' };
  const run = Object.fromEntries(Object.entries(MODE).map(([srv, m]) => [srv, shop({ ...o, key: fit[m] })]));
  return async (name, body) => { const srv = body.srv ?? 1; if (!Object.hasOwn(run, srv)) throw bad(400, 'ไม่มีเซิร์ฟเวอร์นี้'); return run[srv](name, { ...body, srv: +srv }); };
}
