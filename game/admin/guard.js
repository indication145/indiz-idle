// ตรวจเซฟผิดปกติ: เทียบของในเซฟกับ "มากสุดที่กติกาเกมให้ได้" ในเวลาที่ผ่านไปจริง  อ่านอย่างเดียว ไม่แบน ไม่แก้เซฟ แอดมินตัดสินเอง
// แถวจาก indiz_admin_guard (supabase/guard.sql)  เพดานคิดจาก DATA จึงขยับตามเมื่อแก้รางวัล  แหล่งแจกใหม่ที่ไม่ผ่าน DATA ช่องเดิมต้องเพิ่มที่นี่ ไม่งั้นคนปกติจะโดนเตือน
(function (root) {
'use strict';
const node = typeof module !== 'undefined' && module.exports, Core = node ? require('../core.js') : root.Core, { DATA, Game, costTo, grow, towerFloor, starInfo } = Core, H = DATA.heroes;
// slack = เผื่อจากเพดาน, kill = มอนสเตอร์ต่อวินาทีมากสุด (เร็ว x3 ตีทีเดียวตาย), luck = โชคดีเกินค่าเฉลี่ยกี่ส่วนเบี่ยงเบน, more = หนักกว่าตอนตรวจกี่เท่าจึงเตือนอีก
// far = [ด่านตั้งต้น, ด่านต่อวัน] ไกลสุดที่เชื่อได้ (คนเก่งสุดจริง 2026-12-30: ด่าน 655 ใน 5 วัน) ใช้จำกัดเพชรจากด่านด้วย ไม่งั้นปลอมเลขด่านแล้วเพดานเพชรสูงตาม
const RULE = { slack: 1.1, far: [600, 100], kill: 4, luck: 5, more: 1.25 };
// ของขวัญเพชรช่วงแรกของ CBT (เคยแจก 88,888 แล้วลดเป็น 30,000 และ 6,000)
const OLD_GIFT = { before: Date.parse('2026-12-28T00:00:00Z'), gems: 88888 };
const n0 = v => typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : 0, obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {}, arr = v => Array.isArray(v) ? v : [], ms = t => Date.parse(t) || 0;
const sum = (l, f) => l.reduce((a, x) => a + n0(f(x)), 0), vals = o => Object.values(obj(o)), PULL = DATA.pull.cost10 / 10; // 1 ครั้ง = อย่างน้อย 200 เพชร
const worth = p => n0(p.gems) + n0(p.ticket) * PULL, high = r => r === 'SSR' || r === 'UR';
const needOwn = (id, star) => { let n = 0; for (let s = 1; s < star; s++) { const i = starInfo(s + 1), q = DATA.starUp[i.id]; n += q ? (obj(q.own)[H[id].rare] || [])[i.n - 1] || 0 : 1; } return n; };

// ตัวคูณทองจากสมบัติ (เลเวลสมบัติมีแต่ขึ้น ค่าปัจจุบันจึงเป็นมากสุดของทั้งช่วง) ไม่เกินค่าเต็ม
const mul = s => { const R = DATA.relics, r = obj(s.relics); return (1 + R.purse.per * Math.min(R.purse.max, n0(r.purse))) * R.hourglass.mul ** Math.min(R.hourglass.max, n0(r.hourglass)); };
// ของทั้งหมดที่เคยได้ อ่านจากเซฟ: ของที่ใช้ไปแล้วนับกลับจากจำนวนครั้งที่สุ่มและบันทึก used ของดาว
function total(s) {
  s = obj(s); const h = Object.entries(obj(s.heroes)).filter(([id, x]) => Object.hasOwn(H, id) && !H[id].elf && x && typeof x === 'object'), o = { gems: worth(s) + n0(s.pulls) * PULL, pulls: n0(s.pulls), kills: n0(s.kills), best: Math.max(1, n0(s.best)), tower: Math.min(DATA.tower.max, n0(s.tower)), runes: Math.max(0, n0(s.next) - 1), ssr: 0, guess: 0, body: 0, soul: n0(obj(s.mats).soul), blur: 0, ur: [], book: 0, star: 0, gold: n0(s.gold), mul: mul(s) };
  for (const [id, x] of h) {
    const star = Math.min(DATA.maxStar, n0(x.star) || 1), u = obj(x.used), log = u.at === star, own = log ? n0(u.own) : Math.min(star, 3) - 1, c = 1 + n0(x.dup) + own;
    if (high(H[id].rare)) { o.ssr += H[id].rare === 'SSR' ? c : 0; o.guess += Math.max(0, needOwn(id, star) - own); } if (H[id].rare === 'UR') o.ur.push(id);
    o.body += c + (log ? n0(u.el) : 0); o.soul += log ? n0(u.soul) : 0; if (!log && star > 3) { o.guess += needOwn(id, star); o.blur++; } // อัพดาวก่อนมีบันทึก used: รีเซ็ตแล้วของจะโผล่มา ห้ามนับว่าเพิ่มผิดปกติ
    o.book += DATA.book[H[id].rare] || 0; o.star += sum(DATA.starGift.filter(g => star >= g.star), g => g.gems); o.gold += costTo(Math.min(1e5, n0(x.lv) || 1));
  }
  o.body += sum(vals(s.cards), v => v); o.boxes = sum(vals(s.boxes), v => v); return o;
}
// ของจากทีมงานและที่ซื้อในช่วงนั้น  free = ช่องที่แอดมินตั้งค่าตรงๆ ตรวจต่อไม่ได้
function given(row, from, to) {
  const g = { gems: 0, runes: 0, ssr: 0, body: 0, soul: 0, keys: 0, keyMat: 0, best: 0, kills: 0, gold: 0, ur: new Set(), free: new Set() }, inn = t => ms(t) > from && ms(t) <= to;
  const put = (k, v) => {
    const [a, id, f] = k.split('.'); if (k === 'gems') g.gems += v; else if (k === 'ticket') g.gems += v * PULL; else if (k === 'best' || k === 'kills' || k === 'gold') g[k] += v; else if (k === 'key.rune') g.keys += v; else if (k === 'key.mat') g.keyMat += v; else if (k === 'mat.soul') g.soul += v; else if (a === 'rune' || a === 'rune4') g.runes += v; else if (a === 'card') g.body += v;
    else if (a === 'box') { g.ssr += v; g.body += v; } else if (a === 'hero' && Object.hasOwn(H, id)) { if (H[id].rare === 'UR') g.ur.add(id); if (f === 'dup') { g.body += v; if (H[id].rare === 'SSR') g.ssr += v; } else if (f === 'star') for (const x of ['ssr', 'body', 'soul']) g.free.add(x); else g.free.add('gold'); }
  };
  for (const m of arr(row.mail)) if (inn(m.at)) { for (const [k, v] of Object.entries(obj(obj(m.ops).add))) put(k, n0(v)); for (const [k, v] of Object.entries(obj(obj(m.ops).set))) { put(k, n0(v)); const [a, , f] = k.split('.'); if (a === 'hero') { g.free.add('gold'); if (f !== 'lv') for (const x of ['ssr', 'body', 'soul']) g.free.add(x); } else g.free.add(k === 'ticket' ? 'gems' : k === 'mat.soul' ? 'soul' : a === 'card' ? 'body' : k); } }
  for (const b of arr(row.buy)) if (inn(b.at)) { const p = DATA.shop.find(p => p.id === b.item); if (!p) continue; g.gems += worth(p); if (p.hero) { g.ssr += p.hero[1]; g.body += p.hero[1]; } g.body += sum(vals(p.card), v => v); g.soul += n0(obj(p.mat).soul); if (p.goldMin) g.free.add('gold'); }
  return g;
}
const DAY = [...DATA.checkin], run = (d, f) => { const n = Math.min(d, 1e4), full = Math.floor(n / DAY.length), v = DAY.map(x => n0(f(x))); let top = 0; for (let i = 0; i < DAY.length; i++) { let a = 0; for (let j = 0; j < n % DAY.length; j++) a += v[(i + j) % DAY.length]; top = Math.max(top, a); } return full * v.reduce((a, b) => a + b, 0) + top; }; // เช็คชื่อ d วันที่ได้มากสุด
const fest = f => sum(vals(DATA.fest.shop), p => n0(f(p.get)) * p.max), lv = k => Game.prototype.playerExp.call(null, k).lv, D = DATA.dungeon, A = DATA.arena, KEYS = D.keyCap + DATA.plus.keys;
const towerSum = (a, b, f) => { let n = 0; for (let i = a + 1; i <= b; i++) n += n0(f(towerFloor(i).prize)); return n; };
const farMax = (from, d, g) => from + RULE.far[0] + RULE.far[1] * d + g.best;
// มากสุดที่ได้ใน d วัน  a = ก่อนหน้า (null = ตั้งแต่สมัคร) b = ตอนนี้  ของที่กดรับย้อนหลังได้ (สมุด ดาว) นับเต็มทุกช่วง
function limit(a, b, d, g, first) {
  const w = Math.floor(d / 7) + 2, m = Math.floor(d / 30) + 2, p = a || { best: 1, tower: 0, kills: 0 }, st = Math.min(Math.max(0, b.best - p.best), farMax(p.best, d, g) - p.best), best = p.best + st, kill = Math.max(0, b.kills - p.kills), raid = [...DATA.raid.mine, ...DATA.raid.team], maze = DATA.maze.prize.flat(), M = DATA.missions;
  const o = {};
  o.gems = d * (sum(vals(DATA.quests), worth) + PULL + DATA.premium.daily + DATA.plus.ticket * PULL) + w * (sum(vals(M.week), worth) + sum(raid, worth) + sum(maze, worth) + Math.max(...A.tiers.map(t => t.gems))) + m * sum(vals(M.month), worth) + (A.cap + d * 864e5 / 1000 / A.every) * A.win.gems + sum(A.tiers, t => t.first) + run(d, worth)
    + st * DATA.gemStage + (Math.floor(st / DATA.bossEvery) + 1) * (DATA.gemBoss - DATA.gemStage) + (DATA.clearGift.first + Math.floor(best / DATA.perBiome / DATA.clearGift.every)) * DATA.clearGift.ticket * PULL + towerSum(p.tower, b.tower, worth) + b.book + b.star + (lv(b.kills) - lv(p.kills)) * DATA.gemLevel + sum(DATA.guide, worth) + worth(DATA.fest.gift) + fest(worth) + g.gems + first;
  o.runes = ((d * KEYS + D.keyCap + fest(x => obj(x.key).rune) + w * A.shop.keys.max * A.shop.keys.n + g.keys) * D.runeN * 2 + w * A.shop.rune.max + run(d, x => x.rune && (x.runeN || 1)) + towerSum(p.tower, b.tower, x => x.rune && (x.runeN || 1)) + g.runes) * 1.5; // x2 = โชคดีทุกรอบ, x1.5 = แปลงรูนได้เม็ดใหม่
  const pulls = a ? Math.max(0, b.pulls - a.pulls) : b.pulls, r = DATA.pull.rates.SSR / 100 + 1 / 20 * .7; // รวมการันตี SSR เดิมทุก 20 ครั้ง (ก่อน 2026-12-31 ตอนนี้ 30) ใช้ค่าเดิม ไม่งั้นคนที่สุ่มไว้ก่อนโดนเตือน
  const mile = sum(DATA.mile, m => m[1]), more = pulls * Math.max(...DATA.mile.map((m, i) => sum(DATA.mile.slice(0, i + 1), x => x[1]) / m[0])) + (a ? mile * Object.values(DATA.banners).filter(x => x.up).length : 0); // ภารกิจของตู้เรทอัพ คิดจากจำนวนสุ่ม ตู้ที่ปิดไปแล้วจึงยังนับ  รายวัน = ของที่ค้างรับด้วย
  // สุ่มบนเซิร์ฟเวอร์แล้ว (supabase/gacha.sql): ใช้จำนวน SSR ที่ออกจริงในสมุด ส่วนที่สุ่มในเครื่องก่อนหน้านั้นยังใช้ค่าเฉลี่ยบวกโชค  รายวันยังใช้แบบเดิมเพราะสมุดรวมทั้งช่วง
  const bk = !a && b.rolls, free = bk ? Math.max(0, pulls - n0(bk.n)) : pulls, luck = r * free + RULE.luck * Math.sqrt(r * free) + (bk ? sum(Object.entries(obj(bk.ids)).filter(([id]) => Object.hasOwn(H, id) && H[id].rare === 'SSR'), x => x[1]) : 0);
  o.ssr = more + luck + 3 + run(d, x => x.hero === 'SSR' ? 1 : 0) + fest(x => x.hero === 'SSR' ? 1 : 0) + DATA.swaps.length + Math.min(d, DATA.souls.days + 1) * DATA.souls.daily + (a ? a.guess + a.boxes : 0) + g.ssr;
  o.body = more + pulls + (d * KEYS + D.keyCap + g.keyMat) * Math.max(...D.floors.map((_, i) => D.heroN(i + 1))) * 2 + run(d, x => (x.card || 0) + (x.hero ? 1 : 0)) + fest(x => (x.card || 0) + (x.hero ? 1 : 0)) + DATA.swaps.length + Math.min(d, DATA.souls.days + 1) * DATA.souls.daily + 20 + (a ? a.guess * 2 + a.boxes + a.blur * 60 : 0) + g.body;
  o.soul = (d * KEYS + D.keyCap + g.keyMat) * D.soul(D.floors.length) * 2 + w * (A.shop.soul.max * A.shop.soul.n + sum(raid, x => x.soul) + sum(maze, x => obj(x.mat).soul)) + run(d, x => obj(x.mat).soul) + fest(x => obj(x.mat).soul) + towerSum(p.tower, b.tower, x => obj(x.mat).soul) + b.ssr * DATA.melt.SSR + pulls * r * DATA.melt.SSR + (a ? a.blur * 6000 : 0) + g.soul;
  o.kills = d * 86400 * RULE.kill + g.kills; o.best = farMax(p.best, d, g) - (a ? p.best : 0);
  o.gold = DATA.gold * grow(DATA.goldGrow, best - 1) * b.mul * (1 + DATA.premium.gold) * (kill * 2.5 + d * (864e2 * .5 * DATA.plus.offline + 3 * 2 * D.goldKills(D.floors.length)) + 5e4) + g.gold; // 2.5 = ทองบอสเฉลี่ยต่อตัว
  return o;
}
// ผ่านด่าน a ถึง b ต้องฆ่าอย่างน้อยกี่ตัว (คลื่นแรกมี 2 ตัวได้ ด่านบอสคลื่นท้าย 1 ตัว)
const killNeed = (a, b) => { const n = Math.max(0, b - a), boss = Math.floor((b - 1) / DATA.bossEvery) - Math.floor((a - 1) / DATA.bossEvery); return Math.max(0, 8 * (n - boss) + 6 * boss - 4); };
const TEXT = { best: 'ด่านไปไกลเร็วเกินไป', gems: 'เพชรและตั๋วรวมที่ใช้สุ่ม (คิดเป็นเพชร)', runes: 'จำนวนรูนที่ได้มา', ssr: 'จำนวนตัว SSR รวมตัวซ้ำ', body: 'จำนวนฮีโร่และภูตธาตุรวม', soul: 'หินอเวครวมที่ใช้ไปแล้ว', kills: 'จำนวนมอนสเตอร์ที่กำจัด', gold: 'ทองรวมค่าเลเวลฮีโร่', stage: 'ด่านไกลเกินจำนวนมอนสเตอร์ที่กำจัด', sub: 'ค่าออปชันรูนเกินที่ทอยได้', roll: 'ออปชันรูนทอยเกินจำนวนครั้ง', plus: 'ดาวหรือเลขบวกของรูนเกินเพดาน', ur: 'มีฮีโร่ UR ที่ทีมงานไม่ได้ส่งให้', back: 'ตัวเลขสะสมถอยหลัง (อาจย้อนเซฟเพื่อสุ่มใหม่)', broken: 'เซฟรูปแบบผิด อ่านไม่ได้' };

// ตรวจ 1 คน -> { flags: [{ key, hard, v, max, r, at }], isNew, level }  hard = กติกาเกมทำไม่ได้แน่นอน  r = เกินกี่เท่า
function check(row, now = Date.now()) {
  const f = {}, add = (key, hard, v, max, at) => { const r = max > 0 ? v / max : 1 + v; if (!f[key] || r > f[key].r) f[key] = { key, hard, v, max, r, at: at || '' }; };
  if (row.broken || !row.s) add('broken', true, 1, 0);
  else {
    const made = ms(row.created), end = Math.min(now, ms(row.seen) || now), cur = total(row.rolls ? { ...row.s, pulls: Math.max(n0(row.s.pulls), n0(row.rolls.n)) } : row.s), days = t => Math.max(0, t) / 864e5 + 2, s = row.s, rn = obj(s.runes);
    cur.rolls = row.rolls || null; // จำนวนสุ่มและผลจริงจากสมุดการสุ่ม
    const all = given(row, 0, Infinity), far = limit(null, cur, days(end - made), all, 660 + (DATA.cbt ? DATA.cbt.gems : 0) + worth(DATA.shop.find(p => p.id === 'premium')) + (made < OLD_GIFT.before ? OLD_GIFT.gems : 0));
    const over = (b, max, free, at, base) => { for (const k in max) { const v = b[k] - (base ? base[k] : 0); if (free.has(k) || k === 'gold' && !(n0(s.eco) >= 2)) continue; if (v > max[k] * RULE.slack) add(k, v > max[k] * 2, v, max[k], at); } };
    over(cur, far, all.free);
    if (!all.free.has('best') && !all.free.has('kills')) { const need = killNeed(1, Math.max(1, cur.best - all.best)); if (cur.kills < need) add('stage', true, need, cur.kills); }
    for (const id of cur.ur) if (!all.ur.has(id)) add('ur', true, 1, 0);
    for (const k in obj(rn.top)) { const q = DATA.runes.stats[k]; if (q && n0(rn.top[k]) > q.per * 1.001) add('sub', true, rn.top[k] / q.per, 1); }
    if (n0(rn.over) > 0) add('roll', true, rn.over, 0); if (n0(rn.star) > DATA.runes.maxStar || n0(rn.lv) > DATA.runes.rate.length) add('plus', true, 1, 0);
    // รายวัน: เทียบเซฟสำรองที่อยู่ติดกัน  เริ่มเกมใหม่หรือแอดมินกู้เซฟ = ข้ามช่วงนั้น
    const line = [...arr(row.old).map(b => ({ t: ms(b.at), c: total(b.s), eco: n0(obj(b.s).eco) })), { t: end, c: cur, eco: n0(s.eco) }];
    for (let i = 1; i < line.length; i++) {
      const a = line[i - 1], b = line[i], at = new Date(b.t).toISOString(), from = i > 1 ? line[i - 2].t : 0; if (arr(row.back).some(t => ms(t) > from && ms(t) <= b.t) || a.eco !== b.eco) continue;
      if (b.c.best < a.c.best && b.c.pulls < a.c.pulls && b.c.kills < a.c.kills && b.c.best <= 60) continue; // เริ่มเกมใหม่
      const g = given(row, a.t - 864e5, b.t + 6e4), d = days(b.t - a.t);
      if (!g.free.has('kills') && !g.free.has('best') && (b.c.pulls < a.c.pulls || b.c.runes < a.c.runes || b.c.kills < a.c.kills)) { add('back', false, 1, 0, at); continue; }
      over(b.c, limit(a.c, b.c, d, g, 0), new Set([...g.free, 'gold']), at, a.c);
      if (!g.free.has('best') && !g.free.has('kills')) { const need = killNeed(a.c.best, Math.max(a.c.best, b.c.best - g.best)), k = b.c.kills - a.c.kills; if (k < need) add('stage', true, need, k, at); }
    }
  }
  const flags = Object.values(f).sort((x, y) => y.hard - x.hard || y.r - x.r), ok = obj(obj(row.ok).keys); for (const x of flags) x.isNew = !Object.hasOwn(ok, x.key) || x.r > n0(ok[x.key]) * RULE.more;
  return { flags, isNew: flags.some(x => x.isNew), level: flags.some(x => x.hard) ? 2 : flags.length ? 1 : 0 };
}
// ทั้งเซิร์ฟเวอร์ คนที่ต้องดูก่อนอยู่บน
const scan = (rows, now) => arr(rows).map(row => { try { return { row, ...check(row, now) }; } catch (e) { return { row, ...check({ broken: true, ok: row.ok }) }; } }).filter(x => x.flags.length).sort((a, b) => b.isNew - a.isNew || b.level - a.level || b.flags[0].r - a.flags[0].r);
const keysOf = x => Object.fromEntries(x.flags.map(f => [f.key, Math.min(1e9, Math.round(f.r * 100) / 100)]));
const api = { RULE, TEXT, total, limit, given, killNeed, check, scan, keysOf };
if (node) module.exports = api; else root.Guard = api;
})(typeof window !== 'undefined' ? window : globalThis);
