// สมองของผู้เล่น AI: เล่นต่อจากเซฟเดิม min นาทีด้วยระบบเกมจริง (Core จาก game/core.js) ทุกอย่างได้มาตามกติกาเดียวกับผู้เล่น ห้ามเสกของ
// save = เซฟล่าสุด (null = เริ่มใหม่), mail = จดหมายที่ยังไม่รับ, now = เวลาเซิร์ฟเวอร์ (มิลลิวินาที)  คืนเซฟใหม่ที่ผ่าน cleanSave แล้ว
// style = สไตล์การเล่น (ช่อง style ใน supabase/ai.sql) ต่างกันแค่ลำดับความสำคัญ ของและสิทธิ์ได้เท่าผู้เล่นทุกตัว  ไม่ใส่ = แบบกลางๆ
// todo = ทำอะไรก่อนตอนว่าง, dg = ดันที่ลง, push = ทุกกี่วินาทีจึงลุยด่านใหม่, retry = ทุกกี่วินาทีจึงลองดันที่แพ้อีก, team star = วิธีจัดทีมและเลือกตัวอัพดาว, rune = [ตีบวกถึง, ใช้ทองไม่เกินกี่ส่วนต่อครั้ง]
// fav = ฮีโร่ตัวโปรด เลือกลงทีมก่อนถ้าพลังไม่ห่างกันมาก ตัวแรกใช้เป็นรูปโปรไฟล์
// gold = ตัวคูณราคาตอนเลือกอัป (น้อย = อัปก่อน), hold = เก็บเพชรถึงเท่านี้ก่อนค่อยสุ่ม, banner = ตู้, spend = ทุกกี่วินาทีจึงใช้ทอง, arena raid = ตีรอบละกี่ครั้ง, buy = ของในร้านอารีน่าที่ซื้อก่อน
export const BASE = { todo: ['dungeon', 'tower', 'maze'], dg: ['mat', 'rune', 'gold'], push: 120, retry: 0, team: 'power', star: 'main', rune: [9, .05], gold: {}, fav: [], hold: 0, banner: '', spend: 5, arena: 1, raid: 1, buy: ['soul', 'rune', 'keys'] };
export const STYLES = {
  stage: { fav: ['suriyan', 'eos', 'pan'], todo: ['dungeon', 'maze'], push: 40, team: 'squad', star: 'squad', gold: { hero: .7 }, buy: ['gold', 'soul'] },                                  // ลุยด่านถี่ที่สุด ไม่ขึ้นหอคอย
  tower: { fav: ['orion', 'selene', 'hephaestus'], todo: ['tower', 'dungeon', 'maze'], push: 200, retry: 200, team: 'class', star: 'team' },                                                        // หอคอยก่อนเสมอ แพ้แล้วลองใหม่
  arena: { fav: ['lycaon', 'thetis', 'triton'], team: 'class', star: 'team', push: 150, rune: [12, .1], arena: 3, buy: ['soul', 'rune', 'keys', 'stone'] },              // ทีมครบ 4 สาย อัพดาวเท่ากันทั้งทีม
  raid: { fav: ['circe', 'nyx', 'chloris'], team: 'squad', star: 'squad', push: 150, raid: 3, rune: [12, .08] },                                                                      // ปั้นทีมบุก (ทีม 3) ไว้ตีบอสโลก
  rune: { fav: ['hephaestus', 'chandra', 'asteria'], team: 'class', star: 'team', dg: ['rune', 'gold', 'mat'], push: 180, rune: [15, .3], gold: { hero: 1.5, relic: 1.5 }, buy: ['rune', 'keys', 'stone'] }, // ทุ่มทองกับการตีบวก
  solo: { fav: ['nyx', 'eos'], team: 'main', gold: { main: .2 }, rune: [12, .1], push: 100 },                                                             // ปั้นตัวเดียว
  collect: { fav: ['proteus'], team: 'fresh', star: 'spread', push: 180, gold: { relic: .7 }, spend: 10 },                                            // อัพทุกตัว สลับตัวที่เลเวลน้อยลงสนาม
  save: { fav: ['orion', 'atalanta'], team: 'class', hold: 20000, banner: 'up_artemis', push: 120, gold: { relic: .5 } },                                                         // เก็บเพชรครบแล้วเทตู้เรทอัพทีเดียว เน้นสมบัติ
  water: { fav: ['tharawadi'], team: 'water', star: 'water', banner: 'up_achilles', push: 120 },                                                        // ทีมน้ำล้วน
  chill: { fav: ['hypnos', 'chloris', 'hestia'], todo: ['dungeon', 'maze'], dg: ['gold'], push: 400, rune: [3, .02], spend: 120, arena: 1, raid: 0, buy: ['gold'] },               // เปิดทิ้งไว้ นานๆ กดที
};
export function play(Core, { save, mail = [], name, min, now, rnd, style }) {
  const S = { ...BASE, ...STYLES[style] };
  const { DATA, Game } = Core, H = DATA.heroes, D = DATA.dungeon; Core.clock = () => now;
  const g = new Game(save && Core.cleanSave(save), rnd), s = () => g.s, day = Core.arenaDay(now).day;
  if (!s().name) g.setName(name);
  if (s().last && now - s().last > 6e4) g.offline((now - s().last) / 1000);
  g.claimGift(now); s().news = DATA.news;
  const pulls = () => { if (style) g.claimBook(); if (S.banner && !g.noHero()) g.setBanner(Object.keys(DATA.banners).find(b => DATA.banners[b].up === S.banner.slice(3) && g.bannerOn?.(b) !== false) || 'all'); /* ตู้ของฮีโร่ตัวนี้ปิดแล้ว = ตู้รวม */ if (S.hold && s().gems < S.hold && !s().ticket && g.owned().length >= 4) { if (g.canPull(1, day) === 'free') g.pull(1, day); return; } for (let i = 0; i < 400; i++) { const n = s().ticket < 10 && s().gems >= DATA.pull.cost10 && !g.noHero() ? 10 : 1; if (!g.canPull(n, day)) break; g.pull(n, day); } };
  const pow = id => g.power([id]) * (S.fav.includes(id) ? 1.6 : 1), strong = () => g.owned().sort((a, b) => pow(b) - pow(a));
  const main = () => g.owned().sort((a, b) => s().heroes[b].star - s().heroes[a].star || pow(b) - pow(a))[0];
  const pick = { // เลือก 4 คนลงสนามตามสไตล์ ไม่พอเติมด้วยตัวที่แรงสุด
    power: () => [], main: () => [main(), ...pick.class().filter(i => i && H[i].cls !== H[main()].cls)], water: () => strong().filter(i => H[i].kind === 'water'),
    class: () => Object.keys(DATA.classes).map(c => strong().find(i => H[i].cls === c)),
    fresh: () => [...pick.class().filter(Boolean).slice(0, 3), ...strong().sort((a, b) => s().heroes[a].lv - s().heroes[b].lv)],
    squad: () => [...strong().filter(i => H[i].cls === 'attack' || H[i].cls === 'hybrid').slice(0, 3), strong().find(i => H[i].cls === 'support')],
  };
  const four = k => [...new Set([...pick[k]().filter(Boolean), ...strong()])].slice(0, DATA.slots.length);
  const team = () => { const b = four(S.team); if (S.star === 'squad' && !g.dg) { const ts = s().teams.slice(); ts[2] = g.lineUp(four('squad')); g.setTeams(ts, s().teamNo); } if (!g.dg && b.some(i => !s().team.includes(i))) g.setTeam(g.lineUp(b)); };
  const grow = { main: () => [main(), ...s().team.filter(i => i !== main())], team: () => s().team, squad: () => four('squad'), spread: () => g.owned(), water: () => g.owned().filter(i => H[i].kind === 'water') };
  const next = () => { const l = grow[S.star](); return S.star === 'main' ? l : l.slice().sort((a, b) => s().heroes[a].star - s().heroes[b].star); }; // ดาวน้อยก่อน  main = ตัวหลักก่อน แล้วเพื่อนในทีม (ไม่งั้นติดเพดานเลเวล 300)
  const stars = () => { for (let i = 0; i < 20 && next().some(id => (g.meltFor?.(id), g.starUp(id))); i++); for (const id of g.owned()) for (let i = 0; i < 3 && g.starCost(id) && !g.starCost(id).mat && g.starUp(id); i++); };
  const spend = () => { // อัปตัวที่ถูกที่สุดก่อน ทั้งเลเวลทีมและสมบัติ
    for (let q = 0; q < 200; q++) {
      const m = main(), l = [...s().team.map(i => { const c = g.capCost?.(i), k = S.gold[i === m ? 'main' : 'hero'] ?? S.gold.hero ?? 1; return c ? [c.have < c.n ? Infinity : c.gold * k, () => g.capUp(i)] : [g.cost(i) * k, () => g.levelUp(i, 1)]; }), ...Object.keys(DATA.relics).filter(r => g.relicOpen(r) && g.relicLeft(r)).map(r => [g.relicCost(r) * (S.gold.relic ?? 1), () => g.relicUp(r)])].sort((a, b) => a[0] - b[0]);
      if (!l.some(x => x[1]())) break; // ตัวที่อยากอัปทองไม่พอ ลองตัวถัดไป
    }
  };
  let fitted = '', known = new Set(); // จัดรูนกิน CPU มากสุด (เกินโควตาแล้วรอบนั้นหาย รหัส 546) จึงคิดใหม่เฉพาะตอนมีรูนว่างเม็ดใหม่หรือทีมเปลี่ยน
  const runes = () => {
    // เม็ดดาวต่ำที่ตีบวกไว้คะแนนชนะเม็ดดาวสูงที่ยังไม่ตี จึงค้างอยู่ตลอด: มีเม็ดว่างสีเดียวกันดาวสูงกว่า 2 ดาวขึ้นไป เปลี่ยนแล้วแยกเม็ดเก่า
    const free = s().runes.list.filter(r => !r.by && !r.lock).sort((a, b) => b.star - a.star), low = s().runes.list.filter(r => r.by && !r.lock && s().team.includes(r.by)).sort((a, b) => a.star - b.star);
    for (const o of low) { const k = free.findIndex(r => r.c === o.c && r.star >= o.star + 2); if (k >= 0) { const [n] = free.splice(k, 1); if (g.equip(n.id, o.by, o.at)) g.salvage([o.id]); } }
    const loose = () => s().runes.list.filter(r => !r.by).map(r => r.id), who = s().team.join();
    if (who !== fitted || loose().some(id => !known.has(id))) { for (const id of s().team) g.autoEquip(id); fitted = who; known = new Set(loose()); }
    const b = s().runes; if (b.list.length > DATA.runes.bag * .8) g.salvage(b.list.filter(r => !r.by && !r.lock && r.star < 6).sort((a, c) => a.star - c.star).slice(0, 80).map(r => r.id));
    for (const r of b.list.filter(r => r.by && s().team.includes(r.by)).sort((a, c) => c.star - a.star)) for (let i = 0; i < 3 && r.lv < (r.star < 4 ? Math.min(6, S.rune[0]) : S.rune[0]) && g.runeCost(r).gold < s().gold * S.rune[1] && g.enhance(r.id); i++);
  };
  // ดันเจี้ยน: ระดับที่เคยผ่านกวาดล้าง (พรีเมียม+) หรือลงสู้ซ้ำ ระดับใหม่ต้องสู้จริง  แพ้แล้วไม่ลองซ้ำในรอบนี้
  const lost = new Set();
  const dungeon = () => {
    if (!g.dungeonOpen() || g.dg) return false;
    const h = next()[0] || main(), kind = H[h].kind, runeIds = Object.keys(DATA.dungeons).filter(id => g.dgType(id) === 'rune');
    const ids = { gold: 'g_gold', mat: 'm_' + (s().heroes[h].star >= 9 || g.mat(kind) + (g.dropHeroes ? g.meltList().reduce((a, x) => a + (x.mat === kind ? x.spare * x.val : 0), 0) : 0) >= 700 ? 'soul' : kind), rune: runeIds[Math.floor(g.rnd() * runeIds.length)] };
    for (const type of S.dg) {
      const id = ids[type]; if (!DATA.dungeons[id]) continue;
      for (let i = 0; i < 20 && g.keys(type) > 0; i++) {
        const can = D.floors.filter((x, q) => (g.floorLv ? g.floorLv(id, q + 1) : x.lv) <= s().best * 1.1).length, done = s().runes.floor[id] || 0, f = Math.min(g.floorTop(id), can); if (!Math.max(f, done)) break;
        if (f > done && !lost.has(id + f)) { lost.add(id + f); if (g.enterDungeon(id, f)) return true; } // แพ้แล้วกลับไปเก็บระดับที่เคยผ่าน กุญแจไม่ค้าง
        if (!done) break; if (g.canSweep && !g.canSweep()) { let q = Math.max(1, Math.min(done, can)); while (q && lost.has([id, q, g.keys(type)].join())) q--; if (!q) break; lost.add([id, q, g.keys(type)].join()); if (g.enterDungeon(id, q)) return true; break; } // กวาดล้างเฉพาะพรีเมียม+ นอกนั้นลงสู้เองเหมือนผู้เล่น แพ้ (กุญแจไม่ลด) แล้วลดระดับลง
        if (!g.sweep(id, done)) break;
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
  // เขาวงกต: สัปดาห์ละ 3 รอบเหมือนผู้เล่น ค้างกลางรอบแล้วเล่นต่อรอบหน้า  รอบแรกลองระดับยาก แพ้ลดลง ชนะขึ้น (เกมรุ่นเก่าไม่มีระบบนี้)
  const inMaze = () => g.dg?.id === 'maze', tier = () => { const m = g.mazeBox(), top = DATA.maze.tiers * DATA.maze.rows, won = [4, 3, 2, 1].find(f => m.best[f] >= top); return won ? Math.min(4, won + 1) : Math.max(1, 3 - m.n); };
  const maze = () => {
    if (!g.mazeReady?.() || g.dg) return false; g.mazeBox();
    for (let q = 0; q < 60; q++) {
      const r = s().maze.run; if (!r) { if (g.mazeDue()) g.mazeClaim(); if (!g.mazeLeft() || !g.mazeStart(tier(), [...new Set([...four(S.team), ...strong()])].slice(0, DATA.maze.squad))) return false; continue; }
      if (r.end) { g.mazeClaim(); g.mazeQuit(); continue; }
      const up = g.mazeUp(), avg = up.reduce((a, id) => a + r.hp[id], 0) / r.squad.length, dead = r.squad.find(id => !r.hp[id]);
      if (!r.open) { const W = { spring: avg < .7 ? 9 : 2, chest: 5, quiz: 4, shop: r.coin >= 25 ? 6 : 1, fight: 3, elite: avg > .7 ? 3.5 : 0, boss: 1 }, row = g.mazeMap()[r.path.length]; if (!g.mazeGo(g.mazeNext().sort((a, b) => W[row[b].t] - W[row[a].t])[0])) return false; }
      else if (r.open === 'fight') return g.mazeFight(g.mazeTeam());
      else if (r.open === 'boon' || r.open === 'rare') { const l = g.mazeOffer(); g.mazePick(l.length ? l.indexOf(l.slice().sort((a, b) => b.lv - a.lv)[0]) : -1); g.mazeClaim(); }
      else if (r.open === 'spring') dead && g.mazeDo('rise', dead) || g.mazeDo('heal');
      else if (r.open === 'chest') g.mazeDo('boon');
      else if (r.open === 'shop') { if (dead) g.mazeDo('rise', dead); if (avg < .7) g.mazeDo('potion'); while (g.mazeDo('b0') || g.mazeDo('b1') || g.mazeDo('b2')); g.mazeDo('leave'); }
      else g.mazeDo('yes') || g.mazeDo('leave');
    }
    return false;
  };
  pulls(); if (g.noHero()) throw new Error('ไม่มีฮีโร่'); team();
  g.putMail(mail); g.claimAll(now); if (g.openBox) { while (g.openBox('ssr')); const l = g.boxIds(); while (g.openBox('pick', l.find(i => !s().heroes[i]) || l.find(i => S.fav.includes(i)) || l[0])); } g.claimCheck(day); g.quest(day);
  pulls(); team(); stars(); runes(); if (g.owned().includes(S.fav[0])) s().icon = S.fav[0];
  // อีเวนต์: กติกาเดียวกับผู้เล่น แลกของที่ช่วยทีมก่อน กรอบรูปทีหลัง (เกมรุ่นเก่าไม่มีระบบนี้)
  const fest = () => { if (!g.festBox?.()) return; g.festGift(); g.festLogin(); for (const k of ['soul', 'ticket', 'keys', 'card', 'hero', 'frame']) while (g.festCan(k)) { const o = g.festBuy(k); if (!o || o.full) break; } };
  let pushed = -1e9; const end = Math.round(min * 60 / .05); s().auto = true; s().speed = g.topSpeed(); g.setPush(false); // ความเร็วสูงสุดตามสิทธิ์เหมือนผู้เล่น (x2 พรีเมียม+ x3) เวลาในลูปนับเป็นเวลาจริง
  for (let i = 0; i < end || g.dg && i < end + 3600; i++) { // หมดเวลาแล้วยังสู้ดันค้างอยู่ รอให้จบก่อน (ไม่เกิน 3 นาที)
    for (let k = g.pace(); k > 0; k--) g.tick(.05); for (const e of g.ev) if (e.type === 'fail' && e.dg && e.dg.id !== 'maze') lost.add('tower'); g.ev.length = 0;
    if (i % 100 || i >= end) continue;
    if (S.retry && i % (S.retry * 20) === 0) lost.clear();
    if (!g.dg && !s().push && !S.todo.some(k => ({ tower, dungeon, maze })[k]()) && i - pushed >= S.push * 20) { pushed = i; g.setPush(true); }
    if (i % 600 === 0) { pulls(); g.claimDeeds(day); g.claimGuide(); fest(); team(); stars(); if (!inMaze()) runes(); }
    if (i % (S.spend * 20) === 0 && !inMaze()) spend(); // ในเขาวงกตคนในสนามไม่ใช่ทีมหลัก ไม่ใช้ทองกับรูนตอนนั้น
  }
  if (g.dg) g.leaveDungeon();
  g.setPush(false); s().last = now; return Core.cleanSave(JSON.parse(JSON.stringify(s())));
}
