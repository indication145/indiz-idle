// สมองของกาชาบนเซิร์ฟเวอร์: เครื่องผู้เล่นส่งได้แค่ "อยากสุ่มตู้ไหน กี่ครั้ง" เซิร์ฟเวอร์อ่านเพชรจากเซฟในบัญชี อ่านการันตีจากสมุดการสุ่ม แล้วสุ่มด้วย game/core.js ตัวเดียวกับเกม
// rpc(ชื่อ, ข้อมูล) = เรียกฐานข้อมูลด้วยสิทธิ์เซิร์ฟเวอร์ (supabase/gacha.sql), game() = Core จากเว็บเกม, rnd() = เลขสุ่ม 0-1
export const DB = ['indiz', 'indiz2'];
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i, bad = m => Object.assign(new Error(m), { code: 400 });
// เลขสุ่มจากระบบ เดาไม่ได้
export const dice = () => { const a = crypto.getRandomValues(new Uint32Array(2)); return (a[0] * 2 ** 21 + (a[1] >>> 11)) / 2 ** 53; };
// คำตอบ: { row } = แถวในสมุด เกมเอาไปใส่ผ่าน game.applyRoll   { behind: true } = เซฟในบัญชียังใส่ผลครั้งก่อนไม่ครบ
export async function roll({ rpc, game, rnd = dice }, b) {
  const { db, token, key, kind, n, banner } = b; if (!DB.includes(db) || typeof token !== 'string' || token.length > 200 || !UUID.test(key)) throw bad('ข้อมูลไม่ถูกต้อง');
  const Core = await game(), D = Core.DATA, named = typeof banner === 'string' && /^(all|up_[a-z0-9_]{1,40})$/.test(banner); // โหลดเกมได้ก่อน จึงแตะฐานข้อมูล
  if (!(kind === 'pull' ? named && (n === 1 || n === 10) : kind === 'mile' ? named : kind === 'box')) throw bad('ข้อมูลไม่ถูกต้อง');
  const q = await rpc(`${db}_roll_open`, { token, key }); if (q.done) return { row: q.done };
  // รายการตู้ของเซิร์ฟเวอร์นี้ (ตั้งในหน้าแอดมิน)  ตั้งแต่บรรทัดนี้จนสุ่มเสร็จห้ามมี await เพราะสองเซิร์ฟเวอร์ใช้ DATA ตัวเดียวกัน
  if (Array.isArray(q.banners)) Core.setBanners?.(q.banners); if (kind !== 'box' && !Object.hasOwn(D.banners, banner)) throw bad('ไม่พบตู้นี้ โหลดหน้าเกมใหม่');
  // บัญชีที่ยังไม่มีเซฟ (เพิ่งสมัครหรือเพิ่งเริ่มใหม่) ใช้เซฟเริ่มต้นที่เกมส่งมา ต้องยังไม่มีฮีโร่
  const s = Core.cleanSave(q.save || b.save); if (!s || !q.save && (Object.keys(s.heroes).length || q.st.pulls)) throw q.save || !q.st.pulls ? bad('เซฟไม่ถูกต้อง') : bad('บัญชีนี้มีผลอัญเชิญที่ยังไม่เข้าเซฟ โหลดหน้าเกมใหม่');
  if (s.roll !== q.seq) return { behind: true };
  const st = q.st, was = Object.keys(s.heroes); Object.assign(s, { pulls: st.pulls, pity: st.pity, ssr: st.ssr, mile: Core.cleanMile(st.mile), freeDay: st.free });
  for (const id of st.have) if (Object.hasOwn(D.heroes, id) && !s.heroes[id]) s.heroes[id] = { lv: 1, star: 1, dup: 0 }; // ลบฮีโร่ออกจากเซฟแล้วขอการันตีใหม่ไม่ได้
  const g = new Core.Game(s, rnd), day = Core.arenaDay(q.now).day; let out, arg = {};
  if (kind === 'pull') {
    g.setBanner(banner); if (g.bannerOn?.(banner, q.now) === false) throw bad('ตู้นี้ปิดแล้ว'); Core.clock = () => q.now; const how = g.canPull(n, day); if (!how) throw bad('ตั๋วหรือเพชรไม่พอ');
    const c = how === 'free' ? { ticket: 0, gems: 0 } : g.pullCost(n); out = { ids: g.pull(n, day).map(o => o.id), how, ...c, ...(how === 'free' && { day }) }; arg = { n, banner };
  } else if (kind === 'box') { const o = g.openBox('ssr'); if (!o) throw bad('ไม่มีกล่องนี้'); out = { ids: [o.id] }; }
  else { const o = g.claimMile(banner); if (!o) throw bad('ยังไม่มีรางวัลให้รับ'); out = { ids: Array(o.n).fill(o.id) }; arg = { banner }; }
  const z = g.s, row = await rpc(`${db}_roll_end`, { token, key, seq: q.seq, kind, arg, out_: out, st: { pulls: z.pulls, pity: z.pity, ssr: z.ssr, mile: z.mile, free: z.freeDay, have: [...new Set([...st.have, ...was, ...out.ids])] } });
  return { row };
}
// โหลด core.js จากเว็บ จำไว้ KEEP มิลลิวินาที แล้วค่อยถามว่าเว็บมีเวอร์ชันใหม่ไหม (แบบเดียวกับ arena/duel.mjs)
export function loader(web, get = fetch, now = Date.now, KEEP = 60e3) {
  let ver = null, at = 0, lib = null, wait = null; const text = async p => { const r = await get(web + p); if (!r.ok) throw new Error(p + ' ' + r.status); return r.text(); };
  async function load() {
    const v = (await text('version.txt?t=' + now())).trim(); if (!lib || v !== ver) { const src = await text(`core.js?v=${encodeURIComponent(v)}`), m = { exports: {} }; new Function('module', 'require', src)(m, () => ({})); lib = m.exports; ver = v; } at = now(); return lib;
  }
  return async () => { if (lib && now() - at < KEEP) return lib; wait = wait || load().finally(() => { wait = null; }); try { return await wait; } catch (e) { if (lib) return lib; throw e; } };
}
