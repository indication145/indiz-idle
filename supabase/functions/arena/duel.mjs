// สมองของอารีน่า (duel) และบอสโลก (strike) บนเซิร์ฟเวอร์: อ่านทีมจากฐานข้อมูล คิดผลด้วย game/arena.js game/raid.js แล้วบันทึกเอง  เครื่องผู้เล่นส่งได้แค่ว่าอยากสู้กับใครด้วยทีมไหน
// rpc(ชื่อ, ข้อมูล) = เรียกฟังก์ชันในฐานข้อมูลด้วยสิทธิ์เซิร์ฟเวอร์, game() = { Core, Arena, Raid } จากเว็บเกม
export const DB = ['indiz', 'indiz2'];
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i, bad = m => Object.assign(new Error(m), { code: 400 });
const okTeam = t => Array.isArray(t) && t.length > 0 && t.length <= 4 && t.every(k => typeof k === 'string' && k.length <= 20), okBase = b => DB.includes(b.db) && typeof b.token === 'string' && b.token.length <= 200 && UUID.test(b.key) && okTeam(b.team);
export async function duel({ rpc, game }, b) {
  const { db, token, key, foe = null, bot = null, team } = b, int = v => Number.isInteger(v) && v >= 0 && v < 2 ** 31;
  if (!okBase(b) || !(foe === null ? int(bot) : UUID.test(foe) && bot === null)) throw bad('ข้อมูลไม่ถูกต้อง');
  // ต้องโหลดเกมได้ก่อน จึงหักสิทธิ์
  const { Arena } = await game(), q = await rpc(`${db}_arena_open`, { token, key, foe, bot, team });
  if (q.done) return { done: true, win: q.done.win, pts: q.done.pts, delta: q.done.delta }; // ส่งซ้ำหลังสู้จบแล้ว: ไม่มีภาพให้เล่น
  const me = Arena.cleanSnap(q.me), them = q.foe ? Arena.cleanSnap(q.foe) : Number.isInteger(q.bot) ? Arena.bot(q.foe_pts, q.bot) : null; if (!me) throw bad('ทีมนี้ยังไม่มีฮีโร่');
  const win = them ? new Arena.Arena(me, them, q.seed).run() : true; // คู่ไม่มีทีมที่ใช้ได้แล้ว (เช่นเพิ่งลบบัญชี) = ชนะ ไม่เสียสิทธิ์เปล่า
  const e = await rpc(`${db}_arena_end`, { token, match: q.match, win });
  return { win: e.win, seed: q.seed, me, foe: them, pts: e.pts, delta: e.delta, n: q.n };
}
// บอสโลก: เครื่องผู้เล่นส่งได้แค่ทีมที่เลือก  ธาตุประจำสัปดาห์คิดจากสัปดาห์ของเซิร์ฟเวอร์  คำตอบ = สถานะบอสล่าสุด + dmg ของครั้งนี้ + ข้อมูลไว้เล่นภาพ
export async function strike({ rpc, game }, b) {
  const { db, token, key, team } = b; if (!okBase(b)) throw bad('ข้อมูลไม่ถูกต้อง');
  const { Core, Arena, Raid } = await game(), q = await rpc(`${db}_raid_open`, { token, key, team }); if (q.done) { const { hit, match, ...state } = q.done; return { ...state, done: true, hit }; }
  const me = Arena.cleanSnap(q.me); if (!me) throw bad('ทีมนี้ยังไม่มีฮีโร่');
  const dmg = new Raid.Raid(me, Core.raidEl(q.week), q.seed).run(), { match, ...state } = await rpc(`${db}_raid_end`, { token, match: q.match, dmg });
  return { ...state, seed: q.seed, me };
}
// โหลดไฟล์เกมจากเว็บแบบเดียวกับ require ของ Node  จำไว้ KEEP มิลลิวินาที แล้วค่อยถามว่าเว็บมีเวอร์ชันใหม่ไหม
export function loader(web, get = fetch, now = Date.now, KEEP = 60e3) {
  let ver = null, at = 0, libs = null, wait = null; const names = ['core.js', 'arena.js', 'raid.js'];
  const text = async p => { const r = await get(web + p); if (!r.ok) throw new Error(p + ' ' + r.status); return r.text(); };
  async function load() {
    const v = (await text('version.txt?t=' + now())).trim();
    if (!libs || v !== ver) {
      const src = await Promise.all(names.map(n => text(`${n}?v=${encodeURIComponent(v)}`))), got = {};
      names.forEach((n, i) => { const m = { exports: {} }; new Function('module', 'require', src[i])(m, p => got[p.replace('./', '')]); got[n] = m.exports; });
      libs = { Core: got['core.js'], Arena: got['arena.js'], Raid: got['raid.js'] }; ver = v;
    }
    at = now(); return libs;
  }
  return async () => { if (libs && now() - at < KEEP) return libs; wait = wait || load().finally(() => { wait = null; }); try { return await wait; } catch (e) { if (libs) return libs; throw e; } };
}
