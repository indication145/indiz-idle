// AI บุกอารีน่าและตีบอสโลก รอบละอย่างมาก 1 ครั้งต่อระบบ (สิทธิ์ต่อวันนับที่เซิร์ฟเวอร์เท่ากับผู้เล่น) ทำตามลำดับเดียวกับ go() ใน arena_ui.js และ raid_ui.js
// libs = { Core, Arena: arena.js, Raid: raid.js }, call(ชื่อฟังก์ชัน, body) = เรียก indiz_* ด้วย token ของ AI ผิดพลาดต้อง throw  คืนเซฟใหม่
import { BASE, STYLES } from './play.mjs';
export async function versus({ Core, Arena, Raid }, { save, now, call, rnd = Math.random, log = () => {}, style }) {
  const S = { ...BASE, ...STYLES[style] };
  const { DATA, Game } = Core; Core.clock = () => now; const g = new Game(Core.cleanSave(save), rnd), s = g.s, mine = () => Arena.snapOf(s, s.teams[s.teamNo]), send = (fn, body) => call(fn, body).catch(() => call(fn, body));
  if (g.arenaOpen()) try { // แต่ละระบบแยกกัน อันหนึ่งล่มอีกอันยังเล่นได้
    const r = await call('arena', {}), a = g.arenaBox(); Object.assign(a, { pts: r.pts, n: r.n, win: r.win, lose: r.lose });
    for (let i = 0; i < S.arena && g.arenaLeft(); i++) {
      const real = r.foes.map(Arena.cleanSnap).filter(Boolean), f = real[Math.floor(rnd() * real.length)] || Arena.bot(a.pts, Math.floor(rnd() * 1e9));
      const q = await call('arena_fight', { foe: f.id || null, pts: f.pts }), win = new Arena.Arena(mine(), f, q.seed).run(), e = await send('arena_end', { match: q.match, win });
      g.arenaDone(f.name || 'ไม่มีชื่อ', win, f.pts, e.delta); s.arena.pts = e.pts;
    }
    for (const k of S.buy) for (let i = 0; i < 3 && g.arenaCan(k); i++) { const o = g.arenaBuy(k); if (!o || o.full) break; }
  } catch (e) { log(e); }
  if (g.raidOpen()) try {
    const take = r => { const a = g.raidBox(); if (r.week === a.week) Object.assign(a, { n: Math.min(DATA.raid.daily, r.n), dmg: Math.max(a.dmg, r.dmg), best: Math.max(a.best, r.best), part: Math.max(0, 1 - r.total / Math.max(1, r.max)) }); };
    const r = await call('raid', {}); take(r); if (r.prev) g.raidPrev(String(r.prev.week), Math.max(0, 1 - r.prev.total / Math.max(1, r.prev.max)));
    for (let i = 0; i < S.raid && g.raidLeft(); i++) { const q = await call('raid_fight', {}), dmg = new Raid.Raid(S.star === 'squad' && s.teams[2].length ? Arena.snapOf(s, s.teams[2]) : mine(), Core.raidEl(g.raidBox().week), q.seed).run(), e = await send('raid_end', { match: q.match, dmg }); g.raidDone(dmg); take(e); }
    g.raidClaim();
  } catch (e) { log(e); }
  return Core.cleanSave(JSON.parse(JSON.stringify(s)));
}
