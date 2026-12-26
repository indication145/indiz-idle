// สมองของผู้เล่น AI: เล่นต่อจากเซฟเดิม min นาทีด้วยระบบเกมจริง (Core จาก game/core.js) ทุกอย่างได้มาตามกติกาเดียวกับผู้เล่น ห้ามเสกของ
// save = เซฟล่าสุด (null = เริ่มใหม่), mail = จดหมายที่ยังไม่รับ, now = เวลาเซิร์ฟเวอร์ (มิลลิวินาที)  คืนเซฟใหม่ที่ผ่าน cleanSave แล้ว
export function play(Core, { save, mail = [], name, min, now, rnd }) {
  const { DATA, Game } = Core, H = DATA.heroes, D = DATA.dungeon; Core.clock = () => now;
  const g = new Game(save && Core.cleanSave(save), rnd), s = () => g.s, day = Core.arenaDay(now).day;
  if (!s().name) g.setName(name);
  if (s().last && now - s().last > 6e4) g.offline((now - s().last) / 1000);
  g.claimGift(now); s().news = DATA.news;
  const pulls = () => { for (let i = 0; i < 400; i++) { const n = s().ticket < 10 && s().gems >= DATA.pull.cost10 && !g.noHero() ? 10 : 1; if (!g.canPull(n, day)) break; g.pull(n, day); } };
  const strong = () => g.owned().sort((a, b) => g.power([b]) - g.power([a]));
  const main = () => g.owned().sort((a, b) => s().heroes[b].star - s().heroes[a].star || g.power([b]) - g.power([a]))[0];
  const team = () => { const b = strong().slice(0, DATA.slots.length); if (!g.dg && b.some(i => !s().team.includes(i))) g.setTeam(g.lineUp(b)); };
  const stars = () => { for (let i = 0; i < 20 && g.starUp(main()); i++); for (const id of g.owned()) for (let i = 0; i < 3 && g.starCost(id) && !g.starCost(id).mat && g.starUp(id); i++); };
  const spend = () => { // อัปตัวที่ถูกที่สุดก่อน ทั้งเลเวลทีมและสมบัติ
    for (let q = 0; q < 200; q++) {
      const l = [...s().team.map(i => [g.cost(i), () => g.levelUp(i, 1)]), ...Object.keys(DATA.relics).filter(r => g.relicOpen(r) && g.relicLeft(r)).map(r => [g.relicCost(r), () => g.relicUp(r)])].sort((a, b) => a[0] - b[0]);
      if (!l.length || !l[0][1]()) break;
    }
  };
  const runes = () => {
    for (const id of s().team) g.autoEquip(id);
    const b = s().runes; if (b.list.length > DATA.runes.bag * .8) g.salvage(b.list.filter(r => !r.by && !r.lock && r.star < 6).sort((a, c) => a.star - c.star).slice(0, 80).map(r => r.id));
    for (const r of b.list.filter(r => r.by && s().team.includes(r.by)).sort((a, c) => c.star - a.star)) for (let i = 0; i < 3 && r.lv < 9 && g.runeCost(r).gold < s().gold * .05 && g.enhance(r.id); i++);
  };
  // ดันเจี้ยน: ระดับที่เคยผ่านเก็บของทันที ระดับใหม่ต้องสู้จริง  แพ้แล้วไม่ลองซ้ำในรอบนี้
  const lost = new Set();
  const dungeon = () => {
    if (!g.dungeonOpen() || g.dg) return false;
    const h = main(), kind = H[h].kind, runeIds = Object.keys(DATA.dungeons).filter(id => g.dgType(id) === 'rune');
    const ids = { gold: 'g_gold', mat: 'm_' + (s().heroes[h].star >= 9 || g.mat(kind) >= 700 ? 'soul' : kind), rune: runeIds[Math.floor(g.rnd() * runeIds.length)] };
    for (const type of ['mat', 'rune', 'gold']) {
      const id = ids[type]; if (!DATA.dungeons[id]) continue;
      for (let i = 0; i < 20 && g.keys(type) > 0; i++) {
        const done = s().runes.floor[id] || 0, f = Math.max(done, Math.min(g.floorTop(id), D.floors.filter(x => x.lv <= s().best * .8).length)); if (!f) break;
        if (f > done && !lost.has(id + f)) { if (g.enterDungeon(id, f)) { lost.add(id + f); return true; } break; }
        if (!done || !g.sweep(id, done)) break;
      }
    }
    return false;
  };
  const tower = () => {
    const f = g.dungeonOpen() && !g.dg && !lost.has('tower') ? g.towerNext() : 0; if (!f) return false;
    const l = strong(), r = Core.towerFloor(f).rule || {}, fit = id => r.el ? H[id].kind === r.el : r.cls ? H[id].cls === r.cls : r.ssr ? H[id].rare !== 'SSR' : false;
    const must = l.filter(fit).slice(0, r.ssr ? 3 : 2), t = g.lineUp([...must, ...l.filter(id => !must.includes(id))].slice(0, 4)); if (!g.towerOk(f, t)) return false;
    const ts = s().teams.slice(); ts[1] = t; g.setTeams(ts, s().teamNo); return g.enterDungeon('tower', f, 1);
  };
  pulls(); if (g.noHero()) throw new Error('ไม่มีฮีโร่'); team();
  g.putMail(mail); g.claimAll(now); g.claimCheck(day); g.quest(day);
  pulls(); team(); stars(); runes();
  const end = Math.round(min * 60 / .05); s().auto = true; g.setPush(false);
  for (let i = 0; i < end || g.dg && i < end + 3600; i++) { // หมดเวลาแล้วยังสู้ดันค้างอยู่ รอให้จบก่อน (ไม่เกิน 3 นาที)
    g.tick(.05); for (const e of g.ev) if (e.type === 'fail' && e.dg) lost.add('tower'); g.ev.length = 0;
    if (i % 100 || i >= end) continue;
    if (!g.dg && !s().push && !dungeon() && !tower() && i % 2400 === 0) g.setPush(true);
    if (i % 600 === 0) { pulls(); for (const q of Object.keys(DATA.quests)) g.claimQuest(q, day); g.claimGuide(); team(); stars(); runes(); }
    spend();
  }
  if (g.dg) g.leaveDungeon();
  g.setPush(false); s().last = now; return Core.cleanSave(JSON.parse(JSON.stringify(s())));
}
