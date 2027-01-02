// Edge Function ที่ให้ผู้เล่น AI เล่นทีละตัว ตั้งเวลาเรียกจาก supabase/ai.sql  ต้องมีรหัส x-ai-key (อยู่ในฐานข้อมูล) จึงเรียกได้
// ใช้ core.js arena.js raid.js จากเว็บเกม จึงได้กติกาเดียวกับผู้เล่นเสมอ แก้เกมแล้วไม่ต้องลงใหม่  db = เซิร์ฟเวอร์ (ไม่ใส่ = 1)  แก้ไฟล์ในโฟลเดอร์นี้ต้องลงฟังก์ชันใหม่
import { play } from './play.mjs';
import { versus } from './versus.mjs';
const WEB = 'https://indication145.github.io/indiz-idle/', URL_ = Deno.env.get('SUPABASE_URL'), KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
const out = (code: number, body: unknown) => new Response(JSON.stringify(body), { status: code, headers: { 'Content-Type': 'application/json' } });
async function rpc(fn: string, body: unknown) {
  const r = await fetch(`${URL_}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: KEY, Authorization: 'Bearer ' + KEY }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => null); if (!r.ok) throw Object.assign(new Error(fn + ': ' + (j?.message ?? r.status)), { status: r.status }); return j;
}
// โหลดไฟล์เกมแบบเดียวกับ require ของ Node
async function game() {
  const names = ['core.js', 'arena.js', 'raid.js'], src = await Promise.all(names.map(async n => { const r = await fetch(WEB + n); if (!r.ok) throw new Error(n + ' ' + r.status); return r.text(); }));
  const got: Record<string, any> = {}; names.forEach((n, i) => { const m = { exports: {} as any }; new Function('module', 'require', src[i])(m, (p: string) => got[p.replace('./', '')]); got[n] = m.exports; });
  return { Core: got['core.js'], Arena: got['arena.js'], Raid: got['raid.js'] };
}
Deno.serve(async (q: Request) => {
  const key = q.headers.get('x-ai-key') ?? ''; if (q.method !== 'POST' || key.length < 32) return out(401, { error: 'no key' });
  try {
    const { who, db } = await q.json(), P = db === 'indiz2' ? 'indiz2_' : 'indiz_', b = await rpc(P + 'ai_take', { key, who: String(who ?? '') }); if (!b) return out(200, { skip: true });
    const libs = await game(); if (Array.isArray(b.banners)) libs.Core.setBanners?.(b.banners); let save = play(libs.Core, { save: b.save, mail: b.mail, name: b.name, min: b.min, now: b.now, style: b.style });
    await rpc(P + 'ai_put', { key, who: b.email, save }); // เก็บผลที่เล่นไว้ก่อน อารีน่าหรือบอสล่มก็ไม่หาย
    const fail: string[] = []; save = await versus(libs, { save, now: b.now, style: b.style, call: (fn: string, body: object) => rpc(P + fn, { token: b.token, ...body }), log: (e: Error) => { console.error(e); fail.push(e.message); } });
    await rpc(P + 'ai_put', { key, who: b.email, save }); return out(200, { ok: true, best: save.best, arena: [save.arena.n, save.arena.pts], raid: [save.raid.n, save.raid.dmg], fail });
  } catch (e) { console.error(e); return out((e as { status?: number }).status ?? 500, { error: 'failed' }); }
});
