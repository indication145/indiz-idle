// เมต้าฮีโร่: สรุปว่าฮีโร่ตัวไหนถูกใช้มาก/น้อย และแรง/อ่อน จากอันดับในเกม แล้วแนะนำบัฟหรือเนิร์ฟ ไม่ยุ่งกับหน้าจอและไม่แก้ค่าในเกม
// ผู้เล่น = แถวจาก indiz_admin_meta (supabase/admin.sql)  ห้องทดลอง = จำลองสู้ทีมสุ่มดาวเท่ากัน จึงไม่ขึ้นกับจำนวนผู้เล่น
(function (root) {
'use strict';
const node = typeof module !== 'undefined' && module.exports, Core = node ? require('../core.js') : root.Core, { Arena } = node ? require('../arena.js') : root.ArenaCore, { Raid } = node ? require('../raid.js') : root.RaidCore;
const { DATA, Game } = Core, H = DATA.heroes, IDS = [...Object.keys(H), ...Object.keys(DATA.soon)], RANK = Object.keys(DATA.pull.rates), has = id => IDS.includes(id); // ฮีโร่ UR ช่วงทดสอบไม่นับ
const BOARD = { stage: 'ด่าน', tower: 'หอคอย', arena: 'อารีน่า', raid: 'บอสโลก' };
// need = ต้องมีคนที่มีตัวนั้นกี่คนจึงเชื่อข้อมูลผู้เล่น, hot/cold = ใช้มากกว่าที่ควรกี่เท่า, win = ห่างจากชนะ 50% เท่าไร, dmg = ดาเมจบอสโลกห่างจากระดับเดียวกันเท่าไร
const RULE = { need: 10, best: 20, own: 5, hot: 2, cold: .35, win: .06, dmg: .12 };
const n0 = v => typeof v === 'number' && Number.isFinite(v) ? v : 0, group = id => H[id].rare === 'N' ? 'R' : H[id].rare; // N กับ R มีน้อยตัว จึงเทียบรวมกัน
const mean = l => l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0;

// การใช้งานในแต่ละอันดับ -> { players, board: { stage: { n, top, hero: { id: { own, use, rate, lift, top } } } } }
function usage(rows) {
  const l = (Array.isArray(rows) ? rows : []).map(r => ({ own: Object.keys(r.own || {}).filter(has), best: n0(r.best), score: { stage: n0(r.best), tower: n0(r.tower), arena: n0(r.win) + n0(r.lose) > 0 ? n0(r.pts) : 0, raid: n0(r.raid) }, team: r.teams || {} })).filter(r => r.best > RULE.best && r.own.length >= RULE.own);
  const out = { players: l.length, board: {} };
  for (const b in BOARD) {
    const p = l.map(r => ({ ...r, t: [...new Set((Array.isArray(r.team[b]) ? r.team[b] : []).filter(id => has(id) && r.own.includes(id)))].slice(0, 4), v: r.score[b] })).filter(r => r.v > 0 && r.t.length).sort((x, y) => y.v - x.v), top = p.slice(0, Math.ceil(p.length / 3)), hero = {};
    for (const id of IDS) {
      const own = p.filter(r => r.own.includes(id)), use = own.filter(r => r.t.includes(id)), fair = mean(own.map(r => r.t.length / r.own.length)); // fair = โอกาสถูกเลือกถ้าสุ่มจากตัวที่มี
      hero[id] = { own: own.length, use: use.length, rate: own.length ? use.length / own.length : 0, lift: fair ? use.length / own.length / fair : 0, top: top.length ? top.filter(r => r.t.includes(id)).length / top.length : 0 };
    }
    out.board[b] = { n: p.length, top: top.length, hero };
  }
  return out;
}

// จำลองสู้ทีมสุ่ม ทีละก้อน (ให้หน้าเว็บไม่ค้าง)  star = ดาวของทุกตัว  คืน { arena: { id: อัตราชนะ }, raid: { id: ดาเมจทีมเทียบค่าเฉลี่ยของระดับเดียวกัน } }
function lab(star = 10, fights = 1500) {
  let x = 7, done = 0; const rnd = () => (x = x * 16807 % 2147483647) / 2147483647, g = new Game(null), W = {}, N = {}, D = {}, C = {}, EL = Object.keys(DATA.elements).filter(e => e !== 'moon');
  const pick = () => { const l = []; while (l.length < 4) { const id = IDS[Math.floor(rnd() * IDS.length)]; if (!l.includes(id)) l.push(id); } return g.lineUp(l); }, snap = t => ({ name: 'x', pts: 1000, team: t, heroes: Object.fromEntries(t.map(id => [id, { star }])), runes: [] });
  return {
    get part() { return done / fights; },
    step(n = 20) {
      for (; n > 0 && done < fights; n--, done++) {
        const a = pick(), b = pick(), r = new Arena(snap(a), snap(b), done * 31 + 5).run(); for (const [t, v] of [[a, r ? 1 : 0], [b, r ? 0 : 1]]) for (const id of t) { N[id] = (N[id] || 0) + 1; W[id] = (W[id] || 0) + v; }
        const t = pick(), d = new Raid(snap(t), EL[done % EL.length], done * 17 + 3).run(); for (const id of t) { C[id] = (C[id] || 0) + 1; D[id] = (D[id] || 0) + d; }
      }
      return done >= fights;
    },
    result() {
      const avg = {}, arena = {}, raid = {}; for (const id of IDS) { arena[id] = N[id] ? W[id] / N[id] : .5; avg[id] = C[id] ? D[id] / C[id] : 0; }
      for (const id of IDS) { const m = mean(IDS.filter(k => group(k) === group(id)).map(k => avg[k])); raid[id] = m ? avg[id] / m - 1 : 0; } return { star, fights, arena, raid };
    },
  };
}

// คำแนะนำรายตัว: เนิร์ฟ/บัฟเมื่อผู้เล่นกับผลจำลองชี้ทางเดียวกัน ถ้ามีหลักฐานทางเดียว = เฝ้าดู
const pct = v => Math.round(v * 100) + '%', sign = v => (v > 0 ? '+' : '') + Math.round(v * 100) + '%';
function judge(use, sim) {
  return IDS.map(id => {
    const up = [], down = [], hot = [], cold = [], seen = Object.entries(use.board).filter(([, b]) => b.hero[id].own >= RULE.need);
    for (const [b, B] of seen) { const h = B.hero[id], t = `${BOARD[b]}: คนที่มี ${h.own} คน ใช้ ${pct(h.rate)}`; if (h.lift >= RULE.hot) hot.push(t); else if (h.lift <= RULE.cold) cold.push(t); }
    if (sim) {
      const w = sim.arena[id], d = sim.raid[id]; if (w >= .5 + RULE.win) up.push(`จำลองอารีน่าชนะ ${pct(w)}`); else if (w <= .5 - RULE.win) down.push(`จำลองอารีน่าชนะ ${pct(w)}`);
      if (d >= RULE.dmg) up.push(`จำลองบอสโลก ดาเมจทีม ${sign(d)} เทียบระดับเดียวกัน`); else if (d <= -RULE.dmg) down.push(`จำลองบอสโลก ดาเมจทีม ${sign(d)} เทียบระดับเดียวกัน`);
    }
    const high = up.length && !down.length, low = down.length && !up.length, most = hot.length > cold.length, least = cold.length > hot.length && !hot.length;
    const k = high && most ? 'nerf' : low && least ? 'buff' : high || most ? 'strong' : low || least ? 'weak' : 'ok';
    return { id, k, why: [...hot, ...cold, ...up, ...down], enough: seen.length > 0, score: (sim ? (sim.arena[id] - .5) * 5 + sim.raid[id] : 0) + hot.length * .5 - cold.length * .5 };
  }).sort((a, b) => RANK.indexOf(H[a.id].rare) - RANK.indexOf(H[b.id].rare) || b.score - a.score); // SSR ก่อน แล้วในระดับเดียวกันเรียงจากแรงไปอ่อน
}
const VERDICT = { nerf: 'ควรเนิร์ฟ', buff: 'ควรบัฟ', strong: 'เฝ้าดู: แรง', weak: 'เฝ้าดู: อ่อน', ok: 'ปกติ' };
// สรุปเป็นข้อความ (ใช้ทั้งบนหน้าจอและปุ่มคัดลอก ไม่มีชื่อหรืออีเมลผู้เล่น)
function brief(use, sim, list) {
  const nm = k => list.filter(x => x.k === k).map(x => H[x.id].name).join(', '), out = [];
  out.push(use.players < RULE.need ? `ข้อมูลผู้เล่นยังน้อย (${use.players} คน) ยังไม่ควรตัดสินจากการใช้งาน ใช้ผลจำลองดูแนวโน้มก่อน` : `ใช้ข้อมูลจากผู้เล่น ${use.players} คน`);
  for (const k of ['nerf', 'buff', 'strong', 'weak']) if (nm(k)) out.push(`${VERDICT[k]}: ${nm(k)}`);
  if (!sim) out.push('ยังไม่ได้จำลอง กดจำลองสู้ก่อนจึงจะได้คำแนะนำบัฟหรือเนิร์ฟ'); else if (!nm('nerf') && !nm('buff')) out.push('ยังไม่มีตัวที่หลักฐานพอให้บัฟหรือเนิร์ฟ');
  return out;
}
function report(use, sim, list, title) {
  const r = [`เมต้าฮีโร่ ${title}`, ...brief(use, sim, list), '', 'ฮีโร่ | ระดับ | คำแนะนำ | ' + Object.values(BOARD).map(b => `${b} (ใช้/มี)`).join(' | ') + ' | จำลองอารีน่า | จำลองบอสโลก'];
  for (const x of list) r.push([H[x.id].name, H[x.id].rare, VERDICT[x.k], ...Object.keys(BOARD).map(b => { const h = use.board[b].hero[x.id]; return `${h.use}/${h.own}`; }), sim ? pct(sim.arena[x.id]) : '-', sim ? sign(sim.raid[x.id]) : '-'].join(' | '));
  return r.join('\n');
}
const api = { BOARD, RULE, VERDICT, usage, lab, judge, brief, report, pct, sign };
if (node) module.exports = api; else root.Meta = api;
})(typeof window !== 'undefined' ? window : globalThis);
