// Edge Function กาชา: POST /functions/v1/gacha  เซิร์ฟเวอร์เป็นคนสุ่ม  ตรวจสิทธิ์ด้วย token ของเกม จึงลงแบบ verify_jwt = false
// ใช้ core.js จากเว็บเกม แก้อัตราหรือเพิ่มตู้แล้วไม่ต้องลงใหม่  แก้ไฟล์ในโฟลเดอร์นี้ต้องลงฟังก์ชันใหม่
import { roll, loader } from './gacha.mjs';
const SITE = 'https://indication145.github.io/indiz-idle/', URL_ = Deno.env.get('SUPABASE_URL'), KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
const CORS = { 'Access-Control-Allow-Origin': new URL(SITE).origin, 'Access-Control-Allow-Headers': 'content-type, apikey', 'Access-Control-Allow-Methods': 'POST', 'Access-Control-Max-Age': '86400', Vary: 'Origin' };
const out = (code: number, body: unknown) => new Response(JSON.stringify(body), { status: code, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...CORS } });
async function rpc(fn: string, body: unknown) {
  const r = await fetch(`${URL_}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: KEY, Authorization: 'Bearer ' + KEY }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => null); if (r.ok) return j;
  const ours = /^PT4\d\d$/.test(j?.code); throw Object.assign(new Error(ours ? j.message : `${fn}: ${j?.message ?? r.status}`), ours ? { code: +j.code.slice(2) } : {});
}
const game = loader(SITE);
Deno.serve(async (q: Request) => {
  if (q.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  if (q.method !== 'POST') return out(405, { error: 'เรียกไม่ถูกวิธี' });
  try {
    const text = await q.text(); if (text.length > 20000) return out(413, { error: 'ข้อมูลใหญ่เกินไป' });
    let body; try { body = JSON.parse(text); } catch { return out(400, { error: 'ข้อมูลไม่ถูกต้อง' }); }
    body = body && typeof body === 'object' ? body : {}; return out(200, await roll({ rpc, game }, body));
  } catch (e) { const { code, message } = e as { code?: number; message: string }; if (!code) console.error(message); return out(code ?? 500, { error: code ? message : 'เซิร์ฟเวอร์ขัดข้อง' }); }
});
