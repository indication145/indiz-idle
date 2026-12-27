// Edge Function ร้านค้าพร้อมเพย์: POST /functions/v1/pay/<config|checkout|orders|ack>  ตรวจสิทธิ์เองด้วย token ของเกม จึงลงแบบ verify_jwt = false
// ความลับ (Supabase > Edge Functions > Secrets): STRIPE_TEST_KEY = คีย์ sandbox (sk_test_) ของเซิร์ฟเวอร์ 1 TEST, STRIPE_SECRET_KEY = คีย์จริง (sk_live_ หรือ rk_live_) ของเซิร์ฟเวอร์ 2 CBT, SHOP_OPEN = 1 เปิดขายด้วยเงินจริง (ไม่ตั้ง = CBT ยังขายไม่ได้)
// ChillPay Sandbox (เซิร์ฟเวอร์ 1 TEST): CHILLPAY_TEST_MERCHANT, CHILLPAY_TEST_API_KEY, CHILLPAY_TEST_MD5_KEY, CHILLPAY_TEST_ROUTE (ไม่ใส่ = 1)  ใส่ครบ 3 ตัวแรกแล้ว TEST ใช้ ChillPay แทน Stripe เอง ลบออก = กลับไป Stripe
// ที่อยู่ที่ต้องแจ้ง ChillPay: URL Result = /functions/v1/pay/back (ChillPay ส่งแบบ POST ซึ่ง GitHub Pages ไม่รับ จึงพากลับเกมจากที่นี่), URL Background = /functions/v1/pay/hook (แค่รับทราบ ผลจริงถามจาก ChillPay เอง)
// แก้ไฟล์ในโฟลเดอร์นี้ต้องลงฟังก์ชันใหม่
import { shops } from './pay.mjs';
const SITE = 'https://indication145.github.io/indiz-idle/', ORIGIN = new URL(SITE).origin, URL_ = Deno.env.get('SUPABASE_URL'), KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
const CORS = { 'Access-Control-Allow-Origin': ORIGIN, 'Access-Control-Allow-Headers': 'content-type, apikey', 'Access-Control-Allow-Methods': 'POST', 'Access-Control-Max-Age': '86400', Vary: 'Origin' };
const out = (code: number, body: unknown) => new Response(JSON.stringify(body), { status: code, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...CORS } });
async function rpc(fn: string, body: unknown) {
  const r = await fetch(`${URL_}/rest/v1/rpc/indiz_pay_${fn}`, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: KEY, Authorization: 'Bearer ' + KEY }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => null); if (r.ok) return j;
  const ours = /^PT4\d\d$/.test(j?.code); throw Object.assign(new Error(ours ? j.message : `${fn}: ${j?.message ?? r.status}`), ours ? { code: +j.code.slice(2) } : {});
}
const env = (k: string) => (Deno.env.get(k) ?? '').trim();
const run = shops({ testKey: env('STRIPE_TEST_KEY'), liveKey: env('STRIPE_SECRET_KEY'), open: env('SHOP_OPEN') === '1', chill: { merchant: env('CHILLPAY_TEST_MERCHANT'), apiKey: env('CHILLPAY_TEST_API_KEY'), md5Key: env('CHILLPAY_TEST_MD5_KEY'), route: env('CHILLPAY_TEST_ROUTE') || '1' }, rpc, site: SITE });
Deno.serve(async (q: Request) => {
  if (q.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  const name = new URL(q.url).pathname.split('/').pop() ?? '';
  if (name === 'back') { const code = q.method === 'POST' ? new URLSearchParams((await q.text().catch(() => '')).slice(0, 2000)).get('respCode') : null; return new Response(null, { status: 303, headers: { Location: `${SITE}?paid=${/^[1-3]$/.test(code ?? '') ? 0 : 1}`, 'Cache-Control': 'no-store' } }); }
  if (name === 'hook') return new Response('OK');
  if (q.method !== 'POST') return out(405, { error: 'เรียกไม่ถูกวิธี' });
  try {
    const text = await q.text(); if (text.length > 10000) return out(413, { error: 'ข้อมูลใหญ่เกินไป' });
    let body; try { body = JSON.parse(text || '{}'); } catch { return out(400, { error: 'ข้อมูลไม่ถูกต้อง' }); }
    return out(200, await run(name, body && typeof body === 'object' ? body : {}, (q.headers.get('x-forwarded-for') ?? '').split(',')[0].trim()));
  } catch (e) { const { code, message } = e as { code?: number; message: string }; if (!code) console.error(message); return out(code ?? 500, { error: code ? message : 'เซิร์ฟเวอร์ขัดข้อง' }); }
});
