// Edge Function ที่ให้ผู้เล่น AI เล่นทีละตัว ตั้งเวลาเรียกจาก supabase/ai.sql  ต้องมีรหัส x-ai-key (อยู่ในฐานข้อมูล) จึงเรียกได้
// ใช้ core.js จากเว็บเกม จึงได้กติกาเดียวกับผู้เล่นเสมอ แก้เกมแล้วไม่ต้องลงใหม่  แก้ play.mjs หรือไฟล์นี้ต้องลงฟังก์ชันใหม่
import { play } from './play.mjs';
const CORE = 'https://indication145.github.io/indiz-idle/core.js', URL_ = Deno.env.get('SUPABASE_URL'), KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
const out = (code: number, body: unknown) => new Response(JSON.stringify(body), { status: code, headers: { 'Content-Type': 'application/json' } });
async function rpc(fn: string, body: unknown) {
  const r = await fetch(`${URL_}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: KEY, Authorization: 'Bearer ' + KEY }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => null); if (!r.ok) throw Object.assign(new Error(j?.message ?? 'rpc ' + r.status), { status: r.status }); return j;
}
Deno.serve(async (q: Request) => {
  const key = q.headers.get('x-ai-key') ?? ''; if (q.method !== 'POST' || key.length < 32) return out(401, { error: 'no key' });
  try {
    const { who } = await q.json(), b = await rpc('indiz_ai_take', { key, who: String(who ?? '') }); if (!b) return out(200, { skip: true });
    const src = await fetch(CORE); if (!src.ok) throw new Error('core.js ' + src.status);
    const m: { exports: Record<string, unknown> } = { exports: {} }; new Function('module', await src.text())(m);
    const save = play(m.exports, { save: b.save, mail: b.mail, name: b.name, min: b.min, now: b.now });
    await rpc('indiz_ai_put', { key, who: b.email, save }); return out(200, { ok: true, best: save.best });
  } catch (e) { console.error(e); return out((e as { status?: number }).status ?? 500, { error: 'failed' }); }
});
