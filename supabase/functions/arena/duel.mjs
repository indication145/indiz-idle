// สมองของอารีน่าบนเซิร์ฟเวอร์: อ่านทีมทั้งสองฝั่งจากฐานข้อมูล คิดผลด้วย game/arena.js แล้วบันทึกคะแนน  เครื่องผู้เล่นส่งได้แค่ว่าอยากสู้กับใครด้วยทีมไหน
// rpc(ชื่อ, ข้อมูล) = เรียกฟังก์ชันในฐานข้อมูลด้วยสิทธิ์เซิร์ฟเวอร์, game() = { Core, Arena } จากเว็บเกม
export const DB = ['indiz', 'indiz2'];
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i, bad = m => Object.assign(new Error(m), { code: 400 });
export async function duel({ rpc, game }, b) {
  const { db, token, key, foe = null, bot = null, team } = b, int = v => Number.isInteger(v) && v >= 0 && v < 2 ** 31;
  if (!DB.includes(db) || typeof token !== 'string' || token.length > 200 || !UUID.test(key) || !(foe === null ? int(bot) : UUID.test(foe) && bot === null) || !Array.isArray(team) || !team.length || team.length > 4 || team.some(k => typeof k !== 'string' || k.length > 20)) throw bad('ข้อมูลไม่ถูกต้อง');
  // ต้องโหลดเกมได้ก่อน จึงหักสิทธิ์
  const { Arena } = await game(), q = await rpc(`${db}_arena_open`, { token, key, foe, bot, team });
  if (q.done) return { done: true, win: q.done.win, pts: q.done.pts, delta: q.done.delta }; // ส่งซ้ำหลังสู้จบแล้ว: ไม่มีภาพให้เล่น
  const me = Arena.cleanSnap(q.me), them = q.foe ? Arena.cleanSnap(q.foe) : Number.isInteger(q.bot) ? Arena.bot(q.foe_pts, q.bot) : null; if (!me) throw bad('ทีมนี้ยังไม่มีฮีโร่');
  const win = them ? new Arena.Arena(me, them, q.seed).run() : true; // คู่ไม่มีทีมที่ใช้ได้แล้ว (เช่นเพิ่งลบบัญชี) = ชนะ ไม่เสียสิทธิ์เปล่า
  const e = await rpc(`${db}_arena_end`, { token, match: q.match, win });
  return { win: e.win, seed: q.seed, me, foe: them, pts: e.pts, delta: e.delta, n: q.n };
}
// โหลดไฟล์เกมจากเว็บแบบเดียวกับ require ของ Node  จำไว้ KEEP มิลลิวินาที แล้วค่อยถามว่าเว็บมีเวอร์ชันใหม่ไหม
export function loader(web, get = fetch, now = Date.now, KEEP = 60e3) {
  let ver = null, at = 0, libs = null, wait = null; const names = ['core.js', 'arena.js'];
  const text = async p => { const r = await get(web + p); if (!r.ok) throw new Error(p + ' ' + r.status); return r.text(); };
  async function load() {
    const v = (await text('version.txt?t=' + now())).trim();
    if (!libs || v !== ver) {
      const src = await Promise.all(names.map(n => text(`${n}?v=${encodeURIComponent(v)}`))), got = {};
      names.forEach((n, i) => { const m = { exports: {} }; new Function('module', 'require', src[i])(m, p => got[p.replace('./', '')]); got[n] = m.exports; });
      libs = { Core: got['core.js'], Arena: got['arena.js'] }; ver = v;
    }
    at = now(); return libs;
  }
  return async () => { if (libs && now() - at < KEEP) return libs; wait = wait || load().finally(() => { wait = null; }); try { return await wait; } catch (e) { if (libs) return libs; throw e; } };
}
