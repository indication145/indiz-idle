// ปุ่ม เมนู การบันทึก และลูปหลักของเกม
{
const { DATA, Game, fmt } = Core, $ = id => document.getElementById(id), KEY = Member.slot('indiz-idle-save'); // เซฟแยกตามเซิร์ฟเวอร์ที่เลือก
const H = DATA.heroes, R = DATA.relics;
Core.clock = Member.clock; Core.server = Member.srv.id; const now = Member.clock; // เวลาเซิร์ฟเวอร์ ของที่ได้ตามเวลาห้ามใช้ Date.now()
const today = () => Core.arenaDay(now()).day; // วันของภารกิจ เช็คอิน และสุ่มฟรี ขึ้นวันใหม่ตอน DATA.resetHour
const calDay = () => { const d = new Date(now() + 252e5); return `${d.getUTCFullYear()}-${d.getUTCMonth() + 1}-${d.getUTCDate()}`; }; // เที่ยงคืนเวลาไทย ไม่ตามโซนเวลาเครื่อง
const pct = v => Math.round(v * 100) + '%';

// ---------- บันทึก
let saveOk = true;
const TABKEY = 'indiz-idle-tab'; try { localStorage.setItem(TABKEY, Date.now() + '-' + Math.random()); } catch (e) { /* บันทึกไม่ได้อยู่แล้ว */ } // บอกแท็บเก่าให้หยุด ก่อนอ่านเซฟ
const read = (k = KEY) => { try { const j = JSON.parse(localStorage.getItem(k)); return j && j.v === 1 && j.heroes ? j : null; } catch (e) { return null; } };
let halted = false; // เกมถูกเปิดในแท็บใหม่กว่า แท็บนี้หยุดเดินและห้ามบันทึกทับ
const store = () => { if (halted) return; Member.stamp(game.s); if (!owed) game.s.last = now(); try { localStorage.setItem(KEY, JSON.stringify(game.s)); } catch (e) { saveOk = false; } };
let old = read(); let owed = old && old.last || 0, t1 = 0; // owed = เวลาที่ออกจากเกมครั้งก่อน ยังไม่ได้คิดทองออฟไลน์ (0 = คิดแล้ว), t1 = ตอนกดเริ่ม
Member.floor = owed;
let game = new Game(old);
const view = new View($('cv'), game);
const ELVES = Object.keys(DATA.elves).map(k => 'elf_' + k); // ภูตธาตุ: ไม่อยู่ใน Object.keys(H)
const URS = [...Object.keys(DATA.ur), ...Object.keys(DATA.soon)]; // ฮีโร่ UR ช่วงทดสอบ และฮีโร่ที่ยังไม่เข้าตู้รวม: แสดงเฉพาะคนที่มี
const ELEM = Object.fromEntries([...Object.keys(H), ...URS, ...ELVES].map(id => [id, H[id]]).map(([id, d]) => [id, d.kind === 'leaf' ? 'wood' : d.kind])); // สีพื้นการ์ดและไอคอนธาตุ

// ---------- เสียงสั้นๆ
const lastPlay = {}; // เสียงอัลติอยู่ใน sound.js ใช้เครื่องเสียงร่วมกัน
const SNDON = { ui: true, gacha: true, battle: true, fx: false, hit: true, ult: true, voice: true, music: true }, anySnd = Object.values(SNDON).includes(true); // เสียงแยกเป็นส่วน เปิดทีละส่วนหลังผู้ใช้ approve ตามแผนใน ROADMAP.md หัวข้อ 19  ui = ปุ่มและเมนู (เปิดแล้ว 2026-12-30) gacha = อัญเชิญ  battle = ผลการต่อสู้  fx = เสียงบี๊บเดิมของฉากอัพดาวและบอสโลก  music = เพลงพื้นหลัง
for (const k of ['pointerup', 'keydown']) addEventListener(k, () => { if (anySnd && game.s.sound) Sound.ctx(); }); // มือถือปลดล็อกเสียงได้เฉพาะตอนแตะจอ
const beep = (f, d, type = 'square', v = .035, to) => {
  if (!SNDON.fx || !game.s.sound) return; const n = performance.now(); if (n - (lastPlay[f] || 0) < 70) return; lastPlay[f] = n;
  try { const ac = Sound.ctx(), o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(Sound.out(ac)); o.start(t); o.stop(t + d); } catch (e) { /* ไม่มีเสียงก็เล่นต่อได้ */ }
};
const anim = () => [1, 1.5, 2][game.pace() - 1]; // ความเร็วภาพและเสียงที่ความเร็ว x1 x2 x3
// ความดัง 5-100 จำในเครื่อง ไม่อยู่ในเซฟ  ส่วนเปิดหรือปิดคือ s.sound เหมือนเดิม ลากไปซ้ายสุด = ปิด
const VOLKEY = 'indiz-idle-vol'; let vol = 50; try { const v = +localStorage.getItem(VOLKEY); if (v >= 5 && v <= 100) vol = v; } catch (e) { /* ค่าเริ่มต้น 50% */ } Sound.volume(vol / 100);
const volNow = () => game.s.sound ? vol : 0, volText = v => v ? v + '%' : 'ปิด';
const volRow = () => `<div class="row fxl volr"><span id="volL">เสียง</span><button class="volb" data-act="sound" aria-label="เปิดปิดเสียง" aria-pressed="${game.s.sound}">${ico('vol')}</button><input type="range" id="vol" min="0" max="100" step="5" value="${volNow()}" style="--v:${volNow()}%" aria-labelledby="volL" aria-valuetext="${volText(volNow())}"><output for="vol" id="volN">${volText(volNow())}</output></div>`;
// เพลงพื้นหลัง (ผู้ใช้เลือก 2026-12-31): แถบความดังแยกจากเสียงอื่น จำในเครื่อง  FIELD = เพลงลุยด่านของแต่ละบท (คลื่นบอสใช้เพลงบอส) บทใหม่ต้องเพิ่ม
const FIELD = { day: 'day', coast: 'coast', desert: 'desert', snow: 'snow', night: 'night', forge: 'forge', olympus: 'olympus' };
const MUSKEY = 'indiz-idle-mus'; let mus = 50; try { const v = localStorage.getItem(MUSKEY); if (v !== null && +v >= 0 && +v <= 100) mus = +v; } catch (e) { /* ค่าเริ่มต้น 50% */ } Sound.songVol(mus / 100);
const musRow = () => `<div class="row fxl volr"><span id="musL">เพลง</span><button class="volb" data-act="music" aria-label="เปิดปิดเพลง" aria-pressed="${mus > 0}">${ico('vol')}</button><input type="range" id="mus" min="0" max="100" step="5" value="${mus}" style="--v:${mus}%" aria-labelledby="musL" aria-valuetext="${volText(mus)}"><output for="mus" id="musN">${volText(mus)}</output></div>`;
function musSet(v) { mus = v; Sound.songVol(v / 100); bgm(); const e = $('mus'); if (!e) return; e.value = v; e.style.setProperty('--v', v + '%'); e.setAttribute('aria-valuetext', volText(v)); set('musN', volText(v)); dlg.querySelector('[data-act="music"]').setAttribute('aria-pressed', v > 0); }
// ปุ่มเพลงบนหน้าเข้าเกม (ผู้ใช้ให้เพิ่ม 2026-12-31): ปิดเฉพาะเพลงหน้าเข้าเกม ไม่แตะเพลงในเกมและแถบในตั้งค่า จำในเครื่อง  ปิดเสียงหรือเพลงทั้งเกมไว้แล้วปุ่มซ่อน
const LOGKEY = 'indiz-idle-login-mus'; let logOff = false; try { logOff = localStorage.getItem(LOGKEY) === '0'; } catch (e) { /* ค่าเริ่มต้นเปิด */ }
const coverMus = () => { const e = $('cmus'); e.hidden = !SNDON.music || !game.s.sound || !mus; e.setAttribute('aria-pressed', !logOff); e.title = logOff ? 'เปิดเพลง' : 'ปิดเพลง'; };
function coverTap() { logOff = !logOff; try { localStorage.setItem(LOGKEY, logOff ? '0' : '1'); } catch (e) { /* จำได้เฉพาะรอบนี้ */ } coverMus(); bgm(); }
const musKeep = () => { try { localStorage.setItem(MUSKEY, mus); } catch (e) { /* จำได้เฉพาะรอบนี้ */ } };
function bgmPick() {
  if (!SNDON.music || !game.s.sound || !mus || document.hidden || halted) return ''; if (!started) return logOff ? '' : 'login';
  if (raidUI.on) return 'special'; if (arenaUI.on) return 'boss'; if (game.dg) return game.dg.id === 'tower' ? 'tower' : game.dg.id === 'maze' ? game.place().calm ? 'special' : 'boss' : SOUL[game.dg.id] ? 'special' : 'boss';
  if (tab !== 'battle') return 'menu'; return game.isBossStage() && game.wave >= DATA.wavesPerStage - 1 ? 'boss' : FIELD[game.biome().id] || '';
}
const bgm = () => { try { Sound.song(bgmPick()); } catch (e) { /* เพลงพลาดต้องไม่ทำให้เกมหยุด */ } };
function volSet(v) { // ระหว่างลาก: เปลี่ยนความดังทันที ยังไม่บันทึก
  if (v) { vol = v; Sound.volume(v / 100); } game.s.sound = v > 0; if (!v) Sound.stop(); bgm(); const e = $('vol'); if (!e) return;
  e.value = v; e.style.setProperty('--v', v + '%'); e.setAttribute('aria-valuetext', volText(v)); set('volN', volText(v)); dlg.querySelector('[data-act="sound"]').setAttribute('aria-pressed', v > 0);
}
function volKeep() { try { localStorage.setItem(VOLKEY, vol); } catch (e) { /* จำได้เฉพาะรอบนี้ */ } store(); }
const uiSnd = k => { if (SNDON.ui && game.s.sound && !document.hidden) Sound.ui(k); };
const longSnd = (part, k, rate) => { if (SNDON[part] && game.s.sound && !document.hidden) Sound.clip(k, rate); }, gaSnd = (k, rate) => longSnd('gacha', k, rate);
// จังหวะต้องตรงกับ seq ใน game/admin/sounds.js ที่ผู้ใช้ฟังแล้วเลือก: คริสตัลเปลี่ยนสีครั้งหนึ่งเสียงสูงขึ้นหนึ่งขั้น  best = ระดับสูงสุดที่ได้
const GA = { charge: i => gaSnd('charge', [1, 1.12, 1.26, 1.42][i]), open: best => gaSnd({ SR: 'sr', SSR: 'ssr' }[best] || 'card'), card: k => gaSnd(k === 'SSR' ? 'ssr' : 'card') };
// skill foeult = เสียงอัลติ ดังเฉพาะเอฟเฟกต์ระดับสูง (View.level 2) เพราะระดับอื่นไม่มีภาพท่า  ok = สำเร็จ  gift = ได้ของ  no = ไม่สำเร็จ ใช้กับสิ่งที่ผู้เล่นกดเอง  win lose = ผลการต่อสู้  first boss fail = เหตุการณ์จากเกม ดังเฉพาะตอนเห็นสนามรบ (first ดังเฉพาะด่านบอส)  rise burst (ฉากอัพดาว) ยังไม่มีเสียงใหม่ เงียบไว้
const SND = { win: () => longSnd('battle', 'win'), lose: () => longSnd('battle', 'lose'), foe: () => longSnd('battle', 'boss'), ok: () => uiSnd('win'), gift: () => uiSnd('reward'), no: () => uiSnd('fail'), dmg: (e, rate) => { if (SNDON.hit && game.s.sound && e.by && !document.hidden && (rate || tab === 'battle')) Sound.hit(View.WEAPON[e.by] || 'slash', e.again, e.by); }, skill: (e, rate, foe) => { if (View.level !== 2 || !game.s.sound || document.hidden || !rate && tab !== 'battle') return; if (SNDON.ult) Sound.ult(e, View.hitAt(e), { rate: rate || anim() }); if (SNDON.voice && !foe) Sound.voice(e); }, foeult: e => { if (SNDON.ult && View.level === 2 && game.s.sound && !document.hidden && tab === 'battle') Sound.ult(e, View.hitAt(e), { rate: anim(), vol: .7 }); }, first: e => { if (tab === 'battle' && game.isBossStage(e.st)) SND.win(); }, rise: i => { beep(330 + i * 130, .45, 'triangle', .06, 520 + i * 220); setTimeout(() => beep(700 + i * 260, .25, 'sine', .04), 90); }, burst: k => { beep(140, .6, 'sawtooth', .05, 40); if (k === 'SSR') [523, 659, 784, 1047, 1319].forEach((f, i) => setTimeout(() => beep(f, i === 4 ? .7 : .22, 'triangle', .07), 120 + i * 95)); else setTimeout(() => beep(880, .2), 110); }, fail: () => { if (tab === 'battle') SND.lose(); }, boss: () => { if (tab === 'battle') SND.foe(); } };

// ---------- ภาพฮีโร่และไอคอน
const ico = n => `<svg class="ico" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const CLS = { attack: 'cls_attack', defense: 'cls_defense', hybrid: 'cls_hybrid', support: 'cls_support' }; // ไอคอนสาย
const cls = id => `<span class="cls">${ico(CLS[H[id].cls])}สาย${DATA.classes[H[id].cls].name}</span>`;
const elem = id => `<span class="el ${ELEM[id]}">${ico(ELEM[id])}</span>`;
const elk = k => `<span class="el ${k === 'leaf' ? 'wood' : k}">${ico(k === 'leaf' ? 'wood' : k)}</span>`, EL = DATA.elements; // ไอคอนจากรหัสธาตุ
const foes = b => `<span class="foes">${[...new Set([...b.mons, ...(b.heroes || [b.boss])].map(m => DATA.monEl[m] || H[m].kind))].map(elk).join('')}</span>`; // ธาตุของมอนสเตอร์ในโซน
const loses = k => Object.keys(EL).find(e => EL[e].beats === k);
const elText = k => EL[k].beats ? `ชนะ${EL[EL[k].beats].name} แพ้${EL[loses(k)].name}` : 'เป็นกลาง';
const BOND = { atk: 'โจมตี +', hp: 'ชีวิต +', crit: 'โอกาสคริ +', guard: 'เจ็บน้อยลง ', cd: 'ลดคูลดาวน์ ' };
const bondAdd = o => Object.keys(o).map(k => BOND[k] + pct(o[k])).join(' ');
const bondName = b => b.type === 'cls' ? `สาย${DATA.classes[b.key].name} ${b.n} คน` : b.type === 'same' ? `ธาตุ${EL[b.key].name} ${b.n} คน` : b.type === 'allCls' ? 'ครบ 4 สาย' : 'ครบ 4 ธาตุ';
const elAll = () => `<span class="els">${Object.keys(EL).map(elk).join('')}</span>`; // ไอคอนธาตุครบทุกธาตุ (โบนัสที่ไม่เจาะจงธาตุ)
const bondIco = b => b.type === 'cls' ? ico(CLS[b.key]) : b.type === 'same' ? elk(b.key) : b.type === 'allCls' ? ico('hero') : elAll();
const bondList = ids => game.bonds(ids).map(b => `<span class="bond">${bondIco(b)}<b>${bondName(b)}</b> ${bondAdd(b.add)}</span>`).join('') || '<span class="bond none">ยังไม่มีโบนัสทีม ลองใส่สายหรือธาตุเดียวกัน 2 คน</span>';
const rar = id => `<span class="rar ${H[id].rare}">${H[id].rare}</span>`; // ป้ายความหายาก
const rim = (id, sq) => `<i class="fr ${H[id].rare}${sq ? ' sq' : ''}"></i>`; // กรอบตามความหายาก (ui/frames/) sq = ช่องจัตุรัส
const RARE = Object.keys(DATA.pull.rates); // เรียงจากหายากสุด
const p4 = v => Math.floor(v * 1e4 + 1e-6) / 1e4 + '%'; // อัตราสุ่ม ตัดที่ 4 ตำแหน่ง ไม่ปัดขึ้น (ไม่แสดงสูงกว่าอัตราจริง)
// ร่างปกติใช้ภาพพื้นใส heroes/covers/<id>.webp ร่างม่วง/แดงใช้ heroes/art/<id>_<form>.webp (ถ้าไม่มีไฟล์ใช้ร่างปกติ)
const pic = (id, form = game.form(id)) => `<img ${form ? `class="full" src="assets/heroes/art/${id}_${form}.webp" onerror="this.onerror=null;this.className='';this.src='assets/heroes/covers/${id}.webp'"` : `src="assets/heroes/covers/${id}.webp"`} alt="${H[id].name}">`;
// ภาพในการ์ดเล็ก: ฮีโร่ที่ภาพใหญ่เห็นเต็มตัวใช้ภาพครึ่งตัวใน heroes/cards/ แทน หน้าจะได้ใหญ่เท่าเพื่อน (สร้างจาก sprites/forms/make_card.py)
const standPic = (id, form = game.form(id)) => `<i class="hbg" style="background-image:url(assets/heroes/backdrops/${id}.webp)"></i>` + pic(id, form); // ภาพใหญ่ใน .stand บนฉากประจำตัวฮีโร่ (make_hbg.py)
const BUST = ['circe', 'orion', 'eos', 'proteus', 'atalanta', 'glaucus', 'asteria', 'artemis', 'achilles', 'prometheus', 'medea', 'dionysus', 'atlas', 'hades', 'theia', 'heracles', 'tharawadi_red', 'phana_red'], face = id => `assets/heroes/${BUST.includes(id) ? 'cards' : 'covers'}/${id}.webp`;
const card3 = (id, form = game.form(id)) => BUST.includes(id) || BUST.includes(id + '_' + form) ? `<img ${form ? 'class="full" ' : ''}src="assets/heroes/cards/${id}${form ? '_' + form : ''}.webp" alt="${H[id].name}">` : pic(id, form);
const sprite = (cv, id, form) => { const i = heroImg(id, form), k = cv.getContext('2d'); cv.width = cv.height = 144; k.imageSmoothingEnabled = false; if (i.width) k.drawImage(i, 24, 18, 144, 144, 0, 0, 144, 144); };
const sprites = root => root.querySelectorAll('canvas[data-face]').forEach(c => sprite(c, c.dataset.face, c.dataset.form));
// มี 5 ช่องเสมอ: สีใหม่ค่อยๆ ทับสีเดิมทีละดวง
const starName = n => { const i = Core.starInfo(n); return i.name + ' ' + i.n; };
// ภาพดาวจาก sprites/ui/make_stars.py วางซ้ำตามจำนวน (--n) ขนาดตาม font-size
const stars = (n, fresh) => { const i = Core.starInfo(n), T = DATA.starTiers, rest = DATA.starsPerTier - i.n, row = (c, k) => k ? `<i class="${c}" style="--n:${k}"></i>` : '';
  return `<span class="stars" role="img" aria-label="${starName(n)}">${row(i.id, i.n - (fresh ? 1 : 0))}${fresh ? row(i.id + ' fresh', 1) : ''}${row(i.tier ? T[i.tier - 1].id : 'dim', rest)}</span>`; };

// ---------- รูน
const RU = DATA.runes, DG = DATA.dungeons, FL = DATA.dungeon.floors, SO = DATA.souls, SOUL = SO.list, dgOf = id => SOUL[id] || DG[id], dgLv = (id, f) => SOUL[id] ? SO.name : FL[f - 1].name;
const p1 = v => (v * 100).toFixed(v < .1 ? 1 : 0).replace('.0', '') + '%';
const statUp = (k, v) => `${RU.stats[k].name} +${p1(v)}`;
const setText = id => { const s = RU.sets[id]; return `ครบ ${s.n} เม็ด: ${statUp(s.stat, s.v)}`; };
// จุดความคืบหน้าของชุด เช่น ●●○○  ครบ 2 รอบแสดง x2
const pips = (n, need) => { const k = n >= need ? need : n; return `<span class="pips" aria-hidden="true">${'<i class="on"></i>'.repeat(k)}${'<i></i>'.repeat(need - k)}</span>`; };
const setChip = q => { const s = RU.sets[q.id]; return `<div class="rset ${q.on ? 'on' : ''}">${ico('s-' + q.id)}<b>${s.name}</b>${pips(q.n, s.n)}<span>${q.on ? statUp(s.stat, s.v * q.on) : `อีก ${s.n - q.n} เม็ด: ${statUp(s.stat, s.v)}`}</span></div>`; };
// ชุดที่เพิ่งครบหลังเปลี่ยนรูน (before = runeSets ก่อนเปลี่ยน)
const newSets = (id, before) => game.runeSets(id).filter(q => q.on > ((before.find(b => b.id === q.id) || {}).on || 0)).map(q => `ครบชุด${RU.sets[q.id].name}! ${statUp(RU.sets[q.id].stat, RU.sets[q.id].v * q.on)}`).join(' ');
const runeName = r => `${RU.colors[r.c].name}${Lang.id === 'en' ? ' ' : ''}${RU.sets[r.set].name}`;
// ออปชันแถว 4 (r.x = [ชนิด, เลเวล]): ชื่อ ค่า และแถบม่วง ใช้ทุกหน้าที่บอกออปชันรูน  ดาวของเม็ดที่มีแถว 4 เป็นสีม่วง (ผู้ใช้กำหนด 2026-12-31)
const X4 = RU.row4.kinds, x4Name = x => `${X4[x[0]].name} Lv.${x[1]}`, x4Num = (k, v) => (k === 'tough' ? '' : '+') + p1(v), x4Val = x => x4Num(x[0], X4[x[0]].v[x[1] - 1]);
const x4Line = r => r.x ? `<p class="x4l"><span><b>${x4Name(r.x)}</b> ${X4[r.x[0]].text}</span><b>${x4Val(r.x)}</b></p>` : '';
// รูน 6 ดาว +15 เท่านั้น: ไฟลุกทั้งกรอบ (.mx ใน style.css ผู้ใช้กำหนด 2026-12-31)
const maxed = r => r.star >= RU.maxStar && r.lv >= RU.rate.length ? ' mx' : '';
// ดาวบนเม็ดรูน: วาดด้วย CSS ย่อเองตามความกว้างเม็ด ห้ามใช้ตัวอักษร ★ เพราะแต่ละเครื่องกว้างไม่เท่ากันจนล้นกรอบ
const rstar = n => '<s></s>'.repeat(n);
const tile = (r, attr = `data-rune="${r.id}"`) => `<button class="rune ${r.c} s${r.star}${r.x ? ' x4' : ''}${maxed(r)}" ${attr} data-tip="${r.id}" aria-label="${runeName(r)} ${r.star} ดาว${r.x ? 'ม่วง แถว 4 ' + x4Name(r.x) : ''} +${r.lv}${r.by ? ' ใส่อยู่กับ' + H[r.by].name : ''}${r.lock ? ' ล็อกไว้' : ''}"><img class="gemr" src="assets/items/runes/${r.set}_${r.c}.png" alt=""><i>${rstar(r.star)}</i>${r.lv ? `<b>+${r.lv}</b>` : ''}${r.by ? `<img class="face" src="${face(r.by)}" alt="">` : ''}${r.lock ? ico('lock') : ''}</button>`;
// เอาเมาส์ชี้รูน = กล่องบอกออปชันของเม็ดนั้น (ผู้ใช้ให้เพิ่ม 2026-12-28) เฉพาะเมาส์ จอสัมผัสแตะดูรายละเอียดตามเดิม  ใช้ popover เพราะต้องลอยเหนือหน้าต่าง dialog
const tipHtml = r => { const w = r.by ? game.worn(r.by).filter(q => q && q.set === r.set).length : 0, S = RU.sets[r.set];
  return `<b>${runeName(r)}${r.lv ? ' +' + r.lv : ''}</b><i>${'★'.repeat(r.star)}</i><p class="m"><span>${RU.stats[RU.colors[r.c].stat].name}</span><span>+${p2(game.runeMain(r))}</span></p>${r.sub.map(q => `<p><span>${RU.stats[q[0]].name}${subUp(r, q) ? ` <em>${subStep(r, q)}</em>` : ''}</span><span>+${p2(q[1])}</span></p>`).join('') || '<small>ยังไม่มีออปชันรอง</small>'}${x4Line(r)}<small>ชุด${S.name} ${setText(r.set)}${w ? ` (ใส่แล้ว ${w})` : ''}</small>${r.by ? `<small>ใส่อยู่กับ${H[r.by].name}</small>` : ''}`; };
// ไอคอน SSR ในหน้าตู้ (data-sk): ชี้หรือแตะ = กล่องสกิล ไม่เปิดหน้าสกิล (ผู้ใช้กำหนด 2026-12-31) หน้าสกิลเต็มเปิดจากสมุดฮีโร่
const tipHero = id => { const d = H[id], on = !!game.s.heroes[id] && game.awake(id); return `<b>${rar(id)} ${d.name}</b><small>${d.role} · สาย${DATA.classes[d.cls].name} · ธาตุ${EL[d.kind].name}</small><div class="tsk">${Object.keys(KINDS).map(k => { const s = d.skills[k]; return `<section><img src="${skImg(id, k)}" alt=""><div><small>${KINDS[k]}${k === 'ult' ? ` · ทุก ${d.cd} วินาที` : ''}</small><strong>${on ? s.awake.name : s.name}</strong><span>${s.text}</span><span class="taw">อเวค: ${s.awake.text}</span></div></section>`; }).join('')}</div>`; };
// คลังรูนบนจอสัมผัส: แตะเม็ด = แผงออปชันเกาะขอบล่างในหน้าเดิม แตะเม็ดเดิมซ้ำหรือกดตีบวก = หน้ารายละเอียด (ผู้ใช้ให้เพิ่ม 2027-01-01) เมาส์ชี้ดูได้อยู่แล้ว กดจึงเปิดรายละเอียดเลย
let bagSel = null, byTouch = false; addEventListener('pointerdown', e => { byTouch = e.pointerType !== 'mouse'; }, true);
const bagCard = () => { const r = bagSel !== null && !bagM && !bagL && game.rune(bagSel); return `<div id="bagCard" role="status">${r ? `<div class="bcard s${r.star}${r.x ? ' x4' : ''}"><div class="bct">${tipHtml(r)}</div><div class="bcb"><button class="plain mini" data-act="bagShut">ปิด</button><button class="plain mini" data-bglk="${r.id}">${ico('lock')}${r.lock ? 'ปลดล็อก' : 'ล็อกไว้'}</button><button class="plain mini" data-rune="${r.id}">รายละเอียด / ตีบวก</button></div></div>` : ''}</div>`; };
function bagPick(id) {
  bagSel = id; $('bagCard').outerHTML = bagCard(); document.querySelectorAll('#panel .bag [data-rune]').forEach(b => +b.dataset.rune === id ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'));
  const b = document.querySelector('#panel .bag [aria-current]'); if (b) { const sc = b.closest('.scroll'), d = b.getBoundingClientRect().bottom + 8 - $('bagCard').getBoundingClientRect().top; if (d > 0) sc.scrollTop += d; }
}
let tipEl = null, tipOff = null; // tipOff = เม็ดที่เพิ่งกด ไม่ขึ้นกล่องซ้ำจนกว่าเมาส์จะออกไปก่อน
const tipHide = () => { if (tipEl) { tipEl = null; $('tip').hidePopover(); } };
function tipShow(el) {
  const sk = el.dataset.sk, r = sk ? {} : game.rune(+el.dataset.tip), t = $('tip'); tipHide(); if (!r || !t.showPopover) return;
  t.className = sk ? 'hero' : 's' + r.star + (r.x ? ' x4' : ''); t.innerHTML = sk ? tipHero(sk) : tipHtml(r); t.setAttribute('aria-hidden', !sk); t.showPopover(); tipEl = el;
  const a = el.getBoundingClientRect(), w = t.offsetWidth, h = t.offsetHeight, top = a.top - h - 8, low = a.bottom + 8, under = innerHeight - h - 6; // หน้าเทียบรูนวางใต้เม็ด ไม่ให้บังแผงเทียบด้านบน
  t.style.left = Math.max(6, Math.min(innerWidth - w - 6, a.left + a.width / 2 - w / 2)) + 'px';
  t.style.top = Math.max(6, el.dataset.cmp && low <= under ? low : top >= 6 ? top : Math.min(under, low)) + 'px';
}
addEventListener('pointerover', e => { if (e.pointerType !== 'mouse') return; const el = e.target.closest ? e.target.closest('[data-tip],[data-sk]') : null; if (el !== tipOff) tipOff = null; if (el !== tipEl && !tipOff) el ? tipShow(el) : tipHide(); });
document.documentElement.addEventListener('pointerleave', tipHide); addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && tipEl && tipEl.dataset.sk && tipEl.contains(e.target)) return; tipOff = tipEl; tipHide(); }, true); addEventListener('scroll', tipHide, true);
const sortRunes = l => l.slice().sort((a, b) => b.star - a.star || !!b.x - !!a.x || b.lv - a.lv || a.set.localeCompare(b.set) || a.id - b.id);

let toastT; const toast = (m, y, rich) => { const t = $('toast'); if (rich) t.innerHTML = m; else t.textContent = m; // rich = มีไอคอน (ค่า = แสดงกี่มิลลิวินาที) ใช้กับข้อความของเกมเท่านั้น ห้ามใส่ชื่อผู้เล่น
   t.style.top = y ? y + 'px' : ''; // y = วางต่ำกว่าปกติ ไม่ให้บังปุ่มที่เพิ่งกด
  t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), rich || 1900); };
// รางวัลผ่านด่านใต้สนามรบ: บทที่แจกตั๋วบอกล่วงหน้าว่าได้ที่ด่านไหน
const goalRow = (st, left) => { const ch = Math.ceil(st / DATA.perBiome), n = game.clearTicket(ch), gem = `<i class="gem"></i> <b>${left ? DATA.gemStage : DATA.gemBoss}</b>`; return !n ? `ผ่านด่านรับ ${gem}` : st % DATA.perBiome ? `รับ ${gem} · ${stg(ch * DATA.perBiome)} ${ico('ticket')} <b>${n}</b>` : `รับ ${gem} + ${ico('ticket')} <b>${n}</b>`; };
const KINDS = { normal: 'โจมตีปกติ', passive: 'พาสซีฟ', ult: 'อัลติ' }, SKN = { normal: 'ปกติ', passive: 'พาสซีฟ', ult: 'อัลติ' };

// ---------- การ์ดทีมใต้สนามรบ: แตะรูปตัวละคร (.hi) เปิดหน้าข้อมูล แตะวงกลมไอคอนท่า (.hu) ใช้อัลติ (ไม่เขียนชื่อท่า เพราะแถบภาพอัลติบอกแล้ว)
let drawn = '';
function drawSkills() {
  drawn = game.s.team.join();
  $('skills').classList.toggle('five', game.s.team.length > DATA.slots.length);
  $('skills').innerHTML = Array.from({ length: Math.max(DATA.slots.length, game.s.team.length) }, (_, i) => game.s.team[i]).map(id => id
    ? `<div class="hc ${ELEM[id]} ${H[id].elf ? 'elf' : game.form(id)} ${game.isAlly(id) ? 'pal' : ''}" data-unit="${id}">${card3(id)}<i class="cool"></i>${rim(id)}${elem(id)}${game.isAlly(id) ? `<b class="lv">${game.ally.lv}</b><i class="paln">${esc(game.ally.name || NONAME)}</i>` : `<b class="lv" id="tl-${id}"></b>`}<button class="hi" ${game.isAlly(id) ? 'data-pal' : 'data-info'}="${id}" aria-label="ดูข้อมูล ${H[id].name}"></button><span class="foot">${H[id].elf ? `<span class="ultic"><img src="${skImg(id, 'normal')}" alt=""></span>` : `<button class="ultic hu" data-skill="${id}" aria-label="ใช้อัลติ ${game.sk(id, 'ult').name} ของ ${H[id].name}"><img src="${skImg(id, 'ult')}" alt=""></button>`}<b class="hname">${H[id].name}</b>${stars(game.who(id).star)}<span class="hpb"><i></i></span></span></div>`
    : game.bench().length ? `<button class="hc empty" data-act="team">${ico('team')}จัดทีม</button>`
    : `<button class="hc empty" data-go="gacha">${ico('summon')}หาฮีโร่<br>เพิ่ม</button>`).join('');
}
function coolers() {
  document.querySelectorAll('[data-unit]').forEach(b => {
    const u = game.units.find(u => u.id === b.dataset.unit); if (!u) return;
    b.querySelector('.cool').style.transform = `scaleY(${Math.min(1, u.sk / (game.stat(u.id).cd || 1))})`;
    b.querySelector('.hpb i').style.transform = `scaleX(${Math.max(0, u.hp / u.max)})`;
    b.classList.toggle('down', u.dead); if (H[u.id].elf) return; b.classList.toggle('ready', u.sk <= 0 && !u.dead); b.querySelector('.hu').disabled = u.dead;
  });
}

// ---------- หน้าเมนู
let tab = 'battle', qty = 1, hid = 'suriyan', sub = 'stat', page = 0; // page = บทที่เปิดดูในหน้าแผนที่
const need = id => Math.min(qty, game.lvRoom(id) || 1); // ไม่เกินเพดานเลเวล
let heroNo = null; // ทีมที่กำลังดูในหน้าฮีโร่ (null = ทีมที่ลงด่านอยู่)
const seeNo = () => heroNo ?? game.s.teamNo, inTeams = id => game.s.teams.map((t, i) => t.includes(id) ? i : -1).filter(i => i >= 0);
let line = ''; // สายที่กรองอยู่ในหน้าฮีโร่ ('' = ทั้งหมด)
let openSeen = {};
// หน้าสมบัติ (ผู้ใช้ให้ออกแบบใหม่ 2027-01-01): ตู้โชว์ 8 ช่อง แตะเลือกแล้วอัปในแผงใหญ่ ไม่มีปุ่ม x1 x10 สูงสุด กดปุ่มอัปค้าง = อัปรัว
let relSel = '';
const relPick = () => R[relSel] ? relSel : relSel = Object.keys(R).find(id => game.relicOpen(id) && game.relicLeft(id)) || Object.keys(R)[0];
const relVal = (r, l) => { const m = r.mul && Math.pow(r.mul, l); return !m ? '+' + pct(l * r.per) : 'x' + (m < 100 ? m.toFixed(2) : fmt(m)); };
const relSum = () => { const up = m => m < 10 ? '+' + pct(m - 1) : 'x' + fmt(m), c = game.relicMul('crown'); return [['โจมตี', up((1 + game.relic('sword')) * game.relicMul('fang') * c)], ['ชีวิต', up((1 + game.relic('lotus')) * game.relicMul('phoenix') * c)], ['คูลดาวน์', (game.relic('bell') ? '-' : '') + pct(game.relic('bell'))], ['ทอง', up((1 + game.relic('purse')) * game.relicMul('hourglass'))]]; };
const RELSUM = [['atk', ['sword', 'fang', 'crown']], ['hp', ['lotus', 'phoenix', 'crown']], ['time', ['bell']], ['gold', ['purse', 'hourglass']]]; // กรอบสเตตัสรวม: ไอคอน และสมบัติที่มีผล (ช่องสว่างเมื่อเลือกชิ้นนั้น)
const relCab = () => `<div class="rlc" role="group" aria-label="เลือกสมบัติ">${Object.entries(R).map(([id, r]) => { const open = game.relicOpen(id); return `<button class="rls${open ? '' : ' lock'}" data-rl="${id}" id="rs-${id}" aria-pressed="${id === relPick()}" aria-label="${r.name}"><img src="assets/items/relics/${id}.png" alt="">${open ? '' : ico('lock')}<b id="rn-${id}">${open ? '' : 'Lv.' + r.need}</b></button>`; }).join('')}</div><div class="rlt" id="rlt"></div>`;
// เอฟเฟกต์ในแผงล่าง: สีและชนิดละอองของแต่ละชิ้น  rise = ลอยขึ้น, fall = ร่วง, twk = วิบวับอยู่กับที่ (รูปละออง .rlp.<ชนิด> ใน style.css)
const RELFX = { sword: ['#6ff2ee', 'spark', 'twk'], lotus: ['#ff9fce', 'petal', 'fall'], bell: ['#5fe3c8', 'spark', 'rise'], purse: ['#ffd257', 'coinp', 'rise'], fang: ['#ff7a3c', 'ember', 'rise'], phoenix: ['#ffae3d', 'ember', 'rise'], hourglass: ['#7fa4ff', 'spark', 'twk'], crown: ['#cf8dff', 'spark', 'twk'] };
const relArt = (id, open) => { const [, kind, go] = RELFX[id], img = `assets/items/relics/${id}_big.webp`, bits = [...Array(14)].map((_, i) => `<i style="--x:${(i * 37 + 9) % 100}%;--y:${(i * 53 + 21) % 88}%;--s:${.6 + i * 7 % 10 / 12};--d:${-(i * 1.7 % 5).toFixed(1)}s;--t:${(3 + i * 3 % 7 / 3).toFixed(1)}s"></i>`).join('');
  return `<div class="rla" id="rla">${open ? '<i class="rlr"></i>' : ''}<span class="rlm"><img src="${img}" alt="">${open ? `<i class="rlx" style="-webkit-mask-image:url(${img});mask-image:url(${img})"></i>` : ''}</span>${open ? `<span class="rlp ${kind} ${go}">${bits}</span>` : ico('lock')}</div>`; };
const relBox = () => { const id = relPick(), r = R[id], open = game.relicOpen(id);
  return `<div class="rld${open ? '' : ' lock'}" style="--c:${RELFX[id][0]};--bg:url(assets/items/relics/${id}_bg.webp)">${relArt(id, open)}<div class="rli"><h3>${r.name}</h3><p>${r.text}${r.mul ? ' <i>คูณทบทุกเลเวล</i>' : ''}</p>${open ? '<p class="rlv" id="rv"></p>' : `<p class="rln">ปลดล็อกเมื่อมีฮีโร่ถึงเลเวล ${r.need}</p>`}</div><div class="rlb" style="--n:${open ? r.max : 10}"><span><i id="rb"></i></span><b id="rbt"></b></div>${open ? `<div class="rlg"><button class="btn gold" data-relic="${id}" id="rup"></button><small id="rhint"></small></div>` : ''}</div>`; };
const relicBtn = id => { if (!game.relicUp(id, 1)) return false; uiSnd('level'); store(); refresh(); if (View.level && !matchMedia('(prefers-reduced-motion:reduce)').matches) $('rla')?.animate([{ filter: 'brightness(2.2)', scale: 1.1 }, { filter: 'none', scale: 1 }], 260); return true; };
const homeX = `<button class="orb x" data-tab="battle" aria-label="ปิด กลับหน้าผจญภัย">${ico('close')}</button>`; // ปุ่มปิดของทุกหน้าเมนู
const sheet = (title, body, bar = '') => `<div class="sheet"><div class="plaque"><h2>${title}</h2></div>${homeX}<div class="paper">${bar && `<div class="side">${bar}</div>`}<div class="scroll">${body}</div></div></div>`;
const qtySeg = () => `<div class="seg qseg"><span role="group" aria-label="จำนวนเลเวลต่อครั้ง">${[1, 10].map(q => `<button data-qty="${q}" aria-pressed="${q === qty}">x${q}</button>`).join('')}</span><button data-act="bondInfo" aria-label="ธาตุ โบนัสทีม และเลเวลสูงสุด">${ico('info')}</button></div>`;
// ท่าทั้ง 3 ในแท็บข้อมูล
const skRows = id => H[id].elf ? `<div class="skrow"><img src="${skImg(id, 'normal')}" alt=""><div><small>${KINDS.normal}</small><b>${H[id].skills.normal.name}</b><p>${H[id].skills.normal.text}</p></div></div>` : Object.keys(KINDS).map(k => { const s = H[id].skills[k], on = game.awake(id); return `<div class="skrow"><img src="${skImg(id, k)}" alt=""><div><small>${KINDS[k]}</small><b>${on ? s.awake.name : s.name}</b><p>${s.text}</p><p class="aw ${on ? 'on' : ''}">${skAw(id, k)}</p>${skUps(id, k)}</div></div>`; }).join('');
const elfNote = id => `<p class="skt"><b>ภูตธาตุ</b> มีแค่โจมตีปกติ อัพดาวและย่อยไม่ได้ ได้จากการรีเซ็ตดาวฮีโร่ มีไว้ใส่ช่องอัพดาวม่วงและแดงของฮีโร่${H[id].element} ตอนนี้มี <b>${fmt(game.s.cards[H[id].kind] || 0)} ตัว</b> ใช้หมดแล้วตัวที่ลงสนามไม่หาย</p>`;
// สเตตัสรวม: เลขขาว = ค่าก่อนใส่รูน เลขเขียว = ส่วนที่ได้จากรูน (ผู้ใช้กำหนด 2026-12-28 ห้ามโชว์ยอดรวมเป็นสีขาว) เลขทองของโจมตีกับชีวิต = รวมแล้ว ค่ามาจาก game.sheet() ที่เดียว
function statRows(id) {
  const d = H[id], t = game.withAlly(null, () => game.sheet(id)), sec = v => v.toFixed(2).replace(/0$/, '') + ' วิ';
  const big = (k, n) => `<div class="big">${ico(k)}<span>${n}</span><b>${fmt(t[k].v)}</b><small>${t[k].r ? `<i>${fmt(t[k].v - t[k].r)}</i> <em>รูน +${fmt(t[k].r)}</em>` : 'ยังไม่มีโบนัสจากรูน'}</small></div>`;
  const cell = (n, v, r, z, note) => `<div class="${z ? 'z' : ''}"><span>${n}</span><p>${v ? `<b>${v}</b>` : ''}${r ? `<em>${r}</em>` : ''}${note ? `<small>${note}</small>` : ''}</p></div>`, per = (k, n, note) => { const b = t[k].v - t[k].r, up = t[k].r > 1e-9; return cell(n, b > 1e-9 ? p2(b) : up ? '' : '0%', up && '+' + p2(t[k].r), !t[k].v, note); }; // ไม่มีค่าพื้นฐาน = โชว์เฉพาะเลขเขียว ไม่ขึ้น 0% นำหน้า (ผู้ใช้กำหนด 2026-12-29)
  return `<p class="kin"><span>${ico(CLS[d.cls])}สาย${DATA.classes[d.cls].name} <small>${d.role}</small></span><span>${ico(ELEM[id])}${EL[d.kind].name} <small>${elText(d.kind)}</small></span></p>${big('atk', 'โจมตี')}${big('hp', 'ชีวิต')}
    ${cell('ตีทุก', sec(t.every.v - t.every.r), t.every.r && '-' + sec(-t.every.r).replace(' วิ', ''))}${d.elf ? cell('ใช้อัพดาว', fmt(game.s.cards[d.kind] || 0) + ' ตัว') : cell('คูลดาวน์', sec(t.cd.v - t.cd.r), t.cd.r && '-' + sec(-t.cd.r).replace(' วิ', ''))}${per('def', 'ป้องกัน', t.def.v > 0 && `เจ็บน้อยลง ${Math.round((1 - 1 / (1 + t.def.v)) * 100)}%`)}${per('crit', 'โอกาสคริ')}${per('cdmg', 'ความแรงคริ')}${per('multi', 'โอกาสตีซ้ำ')}${per('counter', 'สวนกลับ')}${per('regen', 'ตีแล้วฟื้นเลือด', t.regen.r > 0 && (d.skills.ult?.do || []).some(k => k.startsWith('hit')) && 'อัลติฟื้น 1 ครั้ง')}${per('boss', 'แรงใส่บอส')}${per('care', 'รักษา/โล่')}
    <p class="key"><b>สีขาว</b> = ค่าพื้นฐาน <em>สีเขียว</em> = เพิ่มจากรูน</p>`;
}
// รูน 6 ช่องของฮีโร่ 1 ตัว ใช้ทั้งแท็บรูนและคลังรูน (of = เปิดจากหน้าที่ไม่ใช่หน้าของตัวนั้น)
const runeRow = (id, of = '') => { const w = game.worn(id); return `<div class="rslots">${RU.slots.map((c, i) => { const at = `data-slot="${i}"${of}`; return w[i] ? tile(w[i], at) : `<button class="rune ${c} none" ${at} aria-label="ช่อง${RU.colors[c].name} ว่าง"><span class="gemr">+</span></button>`; }).join('')}</div>`; };
// คลังรูนแท็บฮีโร่ (ผู้ใช้ให้เพิ่ม 2026-12-29): ตัวที่ใส่รูนอยู่ทีละแถว แตะรูปไปแท็บรูนของตัวนั้น แตะช่องดูหรือเปลี่ยนเม็ดได้เลย
// ทีมลงด่านอยู่ในรายการเสมอ จะได้ลากรูนไปใส่ได้ ส่วนตัวที่เพิ่งลากออกจนหมด (kept) ค้างไว้ให้ลากกลับ
const kept = new Set(), hasRune = id => game.worn(id).some(Boolean);
const runeHeroes = () => { const o = heroSort(''), T = game.s.teams[game.s.teamNo], l = [...new Set([...o.team, ...o.own, ...o.elf])]; return [...l.filter(id => T.includes(id)), ...l.filter(id => !T.includes(id) && (hasRune(id) || kept.has(id)))]; };
const wearRow = id => { const h = game.s.heroes[id], on = game.runeSets(id).filter(q => q.on); return `<div class="wear" data-hero="${id}"><div class="wl"><button class="tile" data-info="${id}" data-at="rune" aria-label="ไปหน้ารูนของ${H[id].name}">${portrait(id)}${rim(id, 1)}${elem(id)}${rar(id)}</button><button class="plain" data-rall="${id}" aria-label="ย้ายรูนทั้งชุดของ${H[id].name}ไปให้ตัวอื่น" ${hasRune(id) ? '' : 'disabled'}>ย้ายชุด</button></div><div><p><b>${H[id].name}</b> <small>เลเวล ${fmt(h.lv)}</small>${on.map(q => `<span>${ico('s-' + q.id)}${RU.sets[q.id].name}${q.on > 1 ? ' x' + q.on : ''}</span>`).join('')}</p>${runeRow(id, ` data-of="${id}"`)}</div></div>`; };
// ผลรวมรูนเป็นตาราง 2 ช่อง ตำแหน่งคงที่ทุกตัว (ผู้ใช้แจ้งว่าแบบบรรทัดยาวอ่านยาก 2026-12-30) ดาว = ออปชันที่แนะนำของตัวนี้
const RSUM = [['โจมตี', ['atk', 'crit', 'cdmg', 'multi', 'aspd', 'boss']], ['อึดและช่วยทีม', ['hp', 'def', 'regen', 'counter', 'care', 'cdr']]], RSHORT = { regen: 'ตีแล้วฟื้นเลือด', counter: 'สวนกลับ', care: 'รักษา/โล่', aspd: 'ความเร็วตี' }, rs = k => RSHORT[k] || RU.stats[k].name.replace('พลัง', '');
// แถว 4 ที่ใส่อยู่ รวมชนิดเดียวกัน บอกถ้าไม่มีผลกับตัวนี้ (ตีใกล้/ตีไกลไม่ตรง)
const x4Off = (k, id) => k === 'blade' && !H[id].melee || k === 'arch' && H[id].melee;
const x4Total = id => { const s = {}; for (const r of game.worn(id)) if (r && r.x) s[r.x[0]] = (s[r.x[0]] || 0) + X4[r.x[0]].v[r.x[1] - 1]; const l = Object.keys(s); return l.length ? `<div class="x4t"><h3>แถว 4</h3>${l.map(k => `<p class="${x4Off(k, id) ? 'z' : ''}"><span><b>${X4[k].name}</b> ${X4[k].text}${x4Off(k, id) ? ' (ไม่มีผลกับตัวนี้)' : ''}</span><b>${x4Num(k, s[k])}</b></p>`).join('')}</div>` : ''; };
const runeTotal = (t, rec) => `<div class="rtab">${RSUM.map(([n, l]) => `<div><h3>${n}</h3>${l.map(k => `<p class="${t[k] > 0 ? '' : 'z'}"><span>${rs(k)}${rec.has(k) ? '<i>★</i>' : ''}</span><b>${t[k] > 0 ? '+' + p2(t[k]) : '-'}</b></p>`).join('')}</div>`).join('')}</div>`;
// รูนแนะนำของฮีโร่ (ผู้ใช้ให้เพิ่ม 2026-12-30) อ่านจาก game.runeAdvice ที่เดียว สีเขียว = มีในรูนที่ใส่อยู่แล้ว
const adviceBox = (id, a) => { const w = game.worn(id).filter(Boolean), on = game.runeSets(id); return `<div class="radv"><h3>รูนแนะนำของ${H[id].name}</h3><button class="orb help" data-act="setInfo" aria-label="ดูโบนัสชุดรูน">${ico('info')}</button><div><span>ชุด</span><p>${a.sets.map(([k, n]) => `<b class="${(on.find(q => q.id === k)?.on || 0) >= n ? 'ok' : ''}">${ico('s-' + k)}${RU.sets[k].name} ${RU.sets[k].n * n} เม็ด</b>`).join('')}</p></div>${a.or.length ? `<div><span>ใช้แทนได้</span><p>${a.or.map(k => `<b class="${on.find(q => q.id === k)?.on ? 'ok' : ''}">${ico('s-' + k)}${RU.sets[k].name} ${RU.sets[k].n} เม็ด</b>`).join('')}</p></div>` : ''}${Object.keys(RU.colors).map(c => `<div><span class="${c}">${RU.colors[c].name.replace('รูน', '')}</span><p>${a.subs[c].map(k => `<b class="${w.some(r => r.c === c && subV(r, k)) ? 'ok' : ''}">${rs(k)}</b>`).join('')}</p></div>`).join('')}<small>สีเขียว = มีในรูนที่ใส่อยู่แล้ว ปุ่มด้านล่างเลือกจากรูนที่ว่างเท่านั้น</small><button class="btn gold" data-autorune="${id}">ใส่ตามแนะนำ</button></div>`; };
const SUB = {
  stat(id) { const d = H[id], h = game.s.heroes[id];
    return `<div class="hst" id="d-st">${statRows(id)}</div>${skRows(id)}<p class="skt"><b>สาย${DATA.classes[d.cls].name}</b> ${DATA.classes[d.cls].text}${d.elf ? '</p>' + elfNote(id) : `<br><b>${starName(h.star)}</b> พลัง x${(1 + (h.star - 1) * DATA.starMul).toFixed(1)}<br>${h.star < DATA.maxStar ? `อัพเป็น${starName(h.star + 1)}ได้ที่แท็บอัพดาว` : 'ดาวเต็มแล้ว'}</p>`}`; },
  rune(id) { const a = game.runeAdvice(id);
    return `${runeRow(id)}
      <div class="sets">${game.runeSets(id).sort((a, b) => b.on - a.on || b.n - a.n).map(setChip).join('') || '<p class="skt">ใส่รูนชุดเดียวกันครบ 2 หรือ 4 เม็ด รับโบนัสชุดเพิ่ม</p>'}</div>
      <div class="two"><button class="btn red" data-offall="${id}" ${game.worn(id).some(Boolean) ? '' : 'disabled'}>ถอดทั้งหมด</button><button class="btn quiet" data-tab="runes">คลังรูน</button></div>
      ${hasRune(id) ? runeTotal(game.runeStat(id), new Set(Object.values(a.subs).flat())) + x4Total(id) : '<p class="skt">แตะช่องเพื่อใส่รูน แดง=โจมตี น้ำเงิน=ป้องกัน เขียว=ชีวิต</p>'}
      ${adviceBox(id, a)}`; },
  form(id) { if (H[id].elf) return elfNote(id); return `${starBox(id)}<div id="lvg" class="lvg"></div><div class="forms">${DATA.starTiers.map((t, i) => { const on = Core.starInfo(game.s.heroes[id].star).tier >= i; return `<button class="${t.id} ${on ? '' : 'off'}" data-peek="${i ? t.id : ''}" aria-pressed="${(peek ?? game.form(id)) === (i ? t.id : '')}" aria-label="ดูร่าง${t.name}"><canvas data-face="${id}" data-form="${i ? t.id : ''}"></canvas><span>${t.name}<small>${on ? 'ได้แล้ว' : 'ยังไม่ถึง'}</small></span></button>`; }).join('')}</div>`; },
};
// แตะร่างในหน้าอัพดาว = ดูภาพใหญ่ของร่างนั้นก่อน (peek: null = ร่างจริงตอนนี้) ออกจากหน้าแล้วกลับเป็นร่างจริง
let peek = null;
const peekTag = id => { const t = DATA.starTiers.find((t, i) => (i ? t.id : '') === peek); return t && peek !== game.form(id) ? `<b class="peek ${t.id}">ตัวอย่างร่าง${t.name}</b>` : ''; };
const living = () => Live.on(document.querySelector('.hpage .stand'), faceAt(hid, peek ?? game.form(hid))); // ภาพใหญ่ขยับเบาๆ (live.js) เรียกหลังวาดหน้าฮีโร่ทุกครั้ง
function setPeek(f) {
  peek = f === game.form(hid) ? null : f; const st = document.querySelector('.hpage .stand'); if (!st) return;
  st.querySelectorAll('.peek,.hbg').forEach(e => e.remove()); st.querySelector(':scope>img').outerHTML = standPic(hid, peek ?? game.form(hid)) + peekTag(hid); living();
  document.querySelectorAll('[data-peek]').forEach(b => b.setAttribute('aria-pressed', b.dataset.peek === (peek ?? game.form(hid))));
}
// กล่องอัพดาวในหน้าฮีโร่: พลังก่อนและหลัง กับของที่ต้องใช้ กดปุ่มแล้วไปหน้าต่าง feedShow
const matIco = k => `<img class="mat" src="assets/items/materials/${k}.png" alt="">`;
const matFrom = k => k === 'soul' ? Object.values(DG).find(d => d.mat === k).name : `การย่อยตัวซ้ำ N R SR ${EL[k] ? 'ธาตุ' + EL[k].name : ''}`; // หินธาตุไม่ดรอปจากดันแล้ว
const heroDg = id => !!DG[id] && !!game.dropHeroes(id, 1), dropName = id => heroDg(id) ? `ตัวละครธาตุ${EL[DG[id].mat].name}` : DATA.mats[DG[id].mat]; // ดันที่ตกตัวละคร N R SR
const helpBtn = act => `<button class="orb help" data-act="${act}" aria-label="วิธีอัพดาว">${ico('info')}</button>`;
const resetBtn = id => game.resetGain(id) || game.lvBack(id) ? '<button class="btn quiet" data-act="reset1">รีเซ็ต</button>' : '';
function starBox(id) {
  const h = game.s.heroes[id], c = game.starCost(id); if (!c) return `<div class="starup">${helpBtn('starHelp')}<p class="skt"><b>ดาวเต็มแล้ว</b> ${stars(h.star)}</p>${resetBtn(id)}</div>`;
  const a = game.stat(id), up = game.starGain(id), t = Core.starInfo(h.star + 1), tier = t.n === 1;
  return `<div class="starup">${helpBtn('starHelp')}<div class="next">${stars(h.star)}<b>→</b>${stars(h.star + 1)}</div><div class="gain"><span>${ico('atk')}${fmt(a.atk)} → <b>${fmt(a.atk * up)}</b></span><span>${ico('hp')}${fmt(a.hp)} → <b>${fmt(a.hp * up)}</b></span></div>
    ${tier ? `<p class="skt"><b>${t.id === 'red' ? 'ได้ร่างแดง และสกิลทั้ง 3 อเวค' : 'ได้ร่างม่วง ชุดใหม่'} เลเวลสูงสุด ${DATA.lvCap.base[Core.starInfo(h.star + 1).tier]}</b></p>` : ''}${upAt(id, h.star + 1)}
    <p class="needs">${c.mat ? `<span class="${c.have < c.n ? 'low' : ''}">${matIco(c.mat)}${fmt(c.have)}/${fmt(c.n)}</span><b>+</b>` : ''}<span class="${game.feedHave(id) < c.slot ? 'low' : ''}">${ico('hero')}${c.mat ? 'ตัวละคร' : 'ตัวซ้ำ'} ${game.feedHave(id)}/${c.slot}</span>${c.mat && c.own ? `<span class="${h.dup < c.own ? 'low' : ''}">(ตัวซ้ำ ${h.dup || 0}/${c.own})</span>` : ''}</p>
    <div class="${resetBtn(id) ? 'two' : ''}">${resetBtn(id)}<button class="btn gold" data-star="open">อัพดาว</button></div></div>`;
}
const DTYPE = { dungeon: 'rune', mats: 'mat', golds: 'gold' }, DNAME = { tower: 'หอคอย', maze: 'เขาวงกต', rune: 'ดันเจี้ยนรูน', mat: 'ดันเจี้ยนวัตถุดิบ', gold: 'ดันเจี้ยนทอง', soul: 'ดันเจี้ยนพิเศษ' }, keyIco = t => ico('key_' + t), keyCost = t => t === 'gold' ? 'ใช้ 1 ครั้ง' : keyIco(t) + '1';
// แถบสลับดันเจี้ยน หอคอย บอสโลก อารีน่า: หน้าแผนที่ด่านไม่มีแถบนี้ (ผู้ใช้ให้เอาออก 2027-01-01) เข้าจากปุ่มข้างซ้ายของสนามรบ ยกเว้นจอเตี้ยที่ไม่มีปุ่มนั้น (ribFit)
const mapSeg = () => `<div class="mtab${game.mazeOpen() ? ' five' : ''}" role="group" aria-label="ดันเจี้ยน หอคอย บอสโลก อารีน่า">${[['dgall', 'ดันเจี้ยน', 'key'], ['tower', 'หอคอย', 'tower'], ['raid', 'บอสโลก', 'raid'], ['arena', 'อารีน่า', 'arena'], ...(game.mazeOpen() ? [['maze', 'เขาวงกต', 'maze']] : [])].map(([t, n, i]) => `<button data-tab="${t}" aria-pressed="${tab === t || t === 'dgall' && !!DTYPE[tab]}" id="seg-${t}">${ico(i)}<b>${n}</b><i></i></button>`).join('')}</div>`;
// ดันเจี้ยน 3 แบบรวมในแท็บเดียว: ปุ่มกรอง ทั้งหมด (dgall) รูน (dungeon) วัตถุดิบ (mats) ทอง (golds) มีจำนวนรอบที่เหลือบนปุ่ม
const dgFil = () => `<div class="dgfil" role="group" aria-label="เลือกประเภทดันเจี้ยน">${[['dgall', 'ทั้งหมด'], ['dungeon', 'รูน'], ['mats', 'วัตถุดิบ'], ['golds', 'ทอง']].map(([t, n]) => `<button data-tab="${t}" aria-pressed="${tab === t}"${DTYPE[t] ? ` id="seg-${t}"` : ''}><b>${n}</b>${DTYPE[t] ? `<small>${keyIco(DTYPE[t])}<span id="fk-${DTYPE[t]}"></span></small>` : `<small>${Object.keys(DG).length} แห่ง</small>`}</button>`).join('')}</div>`;
const dgList = type => `<div class="dgs">${Object.keys(DG).filter(id => game.dgType(id) === type).map(dgZone).join('')}</div>`;
// ---------- ดันเจี้ยนพิเศษ (DATA.souls): แบนเนอร์ในแท็บทั้งหมด > หน้าเตรียมสู้ soulInfo > ข้อมูลบุกยึด raidShow  ตัวเลขทั้งหมดอ่านจากระบบ
const soulEnd = id => { const a = game.soulAt(id); return a.open ? a.left > 1 ? `เหลือ ${a.left} วัน` : 'วันสุดท้าย' : a.wait ? a.at - now() < 864e5 ? `เปิดในอีก ${Math.ceil((a.at - now()) / 36e5)} ชม.` : `เปิดในอีก ${a.wait} วัน` : 'ปิดแล้ว'; };
Member.onSouls = () => { if (['dgall', 'heroes'].includes(tab)) whenFree(() => { if (['dgall', 'heroes'].includes(tab)) redraw(); }); };
const soulNew = id => Object.hasOwn(DATA.soon, id) && Object.keys(SOUL).some(k => SOUL[k].hero === id && game.soulAt(k).open); // ฮีโร่ใหม่ที่ดันกำลังเปิด: ขึ้นในหน้าฮีโร่แม้ยังไม่มี
const soulBan = id => { const d = SOUL[id], a = game.soulAt(id), n = game.soulLeft(id); return `<span class="ban soul ${d.el}"><span class="art" style="background-image:url(assets/dungeons/soul_${d.hero}.webp)"></span><span class="tag">${soulEnd(id)}</span><span class="ttl"><b>${d.name}</b><small>${elk(d.el)}${DNAME.soul}</small><span class="drops"><span><i class="rar SSR">SSR</i>${H[d.hero].name}</span></span></span></span>
    <span class="dgbar"><b>${SO.name}</b><span><i style="transform:scaleX(${n / SO.daily})"></i><em>${a.open ? `วันนี้เหลือ ${n}/${SO.daily} รอบ` : 'ยังไม่เปิด'}</em></span></span>`; };
const soulZone = () => { const l = game.soulList(); return l.length ? `<h3 class="ghead">${DNAME.soul}</h3><div class="dgs">${l.map(id => `<button class="dgb" data-floor="${id}:1">${soulBan(id)}</button>`).join('')}</div>` : ''; };
const RSTAT = { atk: 'พลังโจมตี', hp: 'ชีวิต', ult: 'ดาเมจอัลติ', care: 'โล่และการฟื้นเลือด' };
const raidText = r => `${RSTAT[r.stat]}ของ${r.el ? `พวกธาตุ${EL[r.el].name}` : 'ทั้งทีม'} ${r.v > 0 ? '+' : '-'}${Math.round(Math.abs(r.v) * 100)}%`;
const raidOf = (id, t) => SOUL[id] && SOUL[id].raid.find(r => r.id === t), raidCls = r => r ? r.v > 0 ? 'up' : 'dn' : '';
const raidTag = r => r ? `<i class="adv ${r.v > 0 ? 'blue' : 'no'}">${r.v > 0 ? 'บุกยึด' : 'อ่อนลง'}</i>` : '';
function raidShow(id) {
  const row = r => `<div class="rdr ${raidCls(r)}"><span class="tile">${portrait(r.id)}${rim(r.id, 1)}${elem(r.id)}</span><span><b>${H[r.id].name} ${rar(r.id)}</b>${raidText(r)}</span>${game.s.heroes[r.id] ? '' : '<small>ยังไม่มี</small>'}</div>`, l = SOUL[id].raid;
  show('ข้อมูลบุกยึด', `<p class="note" style="margin-top:0">พาฮีโร่เหล่านี้ลงทีม ผลจะเกิดขึ้นเฉพาะใน${SOUL[id].name} ถึงฮีโร่คนนั้นล้มก็ยังได้ผลอยู่</p>
    <h3 class="shead">แรงขึ้น</h3><div class="rds">${l.filter(r => r.v > 0).map(row).join('')}</div><h3 class="shead">อ่อนลง</h3><div class="rds">${l.filter(r => r.v < 0).map(row).join('')}</div>
    <div class="go"><button class="btn gold" data-floor="${id}:1">กลับไปเตรียมสู้</button></div>`);
}
// ฮีโร่ตัวที่ 5 ที่ยืมเพื่อนมา: pals[id ดัน] = ตัวที่เลือกไว้ (อยู่ในเครื่องรอบนี้ ไม่อยู่ในเซฟ) ใช้ไม่ได้แล้ว = ว่าง
const pals = {}, palOf = id => pals[id] && !game.allyWhy(id, pals[id], game.s.teams[dgTeam(id)]) ? pals[id] : null;
const palSlot = (id, p) => `<button class="palslot" data-help="${id}" aria-label="${p ? `ฮีโร่ที่ยืม ${H[p.id].name} แตะเพื่อเปลี่ยน` : 'ยืมฮีโร่เพื่อน'}">${p ? `<div class="tile">${portrait(p.id, formOf(p.star))}${rim(p.id, 1)}${elem(p.id)}${raidTag(raidOf(id, p.id)) || '<i class="adv pal">ยืมมา</i>'}</div>${stars(p.star)}${H[p.id].name}<small>เลเวล ${p.lv}</small>` : '<div class="tile">+</div>ยืมเพื่อน<small>ตัวที่ 5</small>'}</button>`;
async function helpShow(id) {
  if (!Member.email) return signup('เข้าบัญชีก่อน จึงจะยืมฮีโร่ของเพื่อนได้');
  show('ยืมฮีโร่เพื่อน', '<p class="note" id="frMsg">กำลังโหลด...</p>'); const f = await getFriends(); if (!dlg.open || !$('frMsg')) return;
  const team = game.s.teams[dgTeam(id)], cur = palOf(id), used = game.soulBox(id).help;
  if (!f || f.error) return show('ยืมฮีโร่เพื่อน', `<p class="note">${esc(f && f.error || 'ดึงรายชื่อเพื่อนไม่ได้ ลองใหม่อีกครั้ง')}</p><button class="btn gold" data-floor="${id}:1">กลับ</button>`);
  const l = f.friends.slice().sort((a, b) => used.includes(a.code) - used.includes(b.code));
  show('ยืมฮีโร่เพื่อน', `<p class="note">เลือกได้ 1 ตัวจากทีมลงด่านของเพื่อน เลเวลและดาวเท่าเจ้าของ แต่ไม่มีรูน ชนะแล้วยืมคนเดิมซ้ำได้หลัง ${DATA.resetHour}:00 น. แพ้ไม่นับ</p>
    ${l.map(p => { const no = used.includes(p.code); return `<div class="palrow ${no ? 'off' : ''}"><div class="prow"><span class="ppic">${portrait(p.icon, p.form)}</span><div><b>${esc(p.name)}</b><small>เลเวล ${p.lv}</small></div>${no ? '<span class="pst">วันนี้ยืมแล้ว</span>' : ''}</div>
      <div class="picks">${p.team.filter(u => !H[u.id].elf).map(u => { const own = team.includes(u.id), on = cur && cur.who === p.code && cur.id === u.id; return `<button data-palpick="${id}:${p.code}:${u.id}" aria-pressed="${!!on}" ${no || own ? 'disabled' : ''}><div class="tile">${portrait(u.id, formOf(u.star))}${rim(u.id, 1)}${elem(u.id)}${raidTag(raidOf(id, u.id))}</div>${H[u.id].name}<small>${own ? 'อยู่ในทีมแล้ว' : 'เลเวล ' + u.lv}</small>${stars(u.star)}</button>`; }).join('')}</div></div>`; }).join('') || '<p class="note"><b>ยังไม่มีเพื่อน</b> เพิ่มเพื่อนก่อน แล้วกลับมายืมได้ทันทีที่เพื่อนกดรับ</p>'}
    <div class="go two"><button class="btn blue" data-act="friends">เพื่อน</button>${cur ? `<button class="btn quiet" data-palpick="${id}">ไม่ยืมแล้ว</button>` : `<button class="btn quiet" data-floor="${id}:1">กลับ</button>`}</div>`);
}
function palPick(v) { const [id, code, hero] = v.split(':'), p = code && friends && friends.friends.find(p => p.code === code), u = p && p.team.find(u => u.id === hero); pals[id] = u ? Core.cleanAlly({ who: code, name: p.name, ...u }) : null; soulInfo(id); }
function soulInfo(id) {
  const d = SOUL[id], a = game.soulAt(id), left = game.soulLeft(id), sure = game.soulSure(id), box = game.soulBox(id), team = game.s.teams[dgTeam(id)], pal = palOf(id), on = d.raid.filter(r => team.includes(r.id) || pal && pal.id === r.id), h = H[d.hero], ok = game.canEnter(id, 1);
  open(`<div class="dgb head">${soulBan(id)}</div><button class="orb x" data-close aria-label="ปิด">${ico('close')}</button><div class="paper prep"><div class="row"><h2>ระดับ<span class="h4">${SO.name}</span></h2><button class="plain mini" data-raidinfo="${id}">${ico('info')}ข้อมูลบุกยึด</button></div>
    ${squad(id, 1, d.el)}
    <div class="rdon">${on.length ? on.map(r => `<p class="${raidCls(r)}"><b>${H[r.id].name}</b>${raidText(r)}</p>`).join('') : '<p>ทีมนี้ยังไม่มีฮีโร่บุกยึด พาไปด้วยจะผ่านง่ายขึ้นมาก</p>'}</div>
    <table><tbody><tr><td>โอกาสได้${h.name}</td><td>${sure === 1 ? '100%' : pct(SO.rate)}</td></tr><tr><td>ได้แน่นอนภายใน</td><td>ชนะอีก ${sure} ครั้ง</td></tr><tr><td>ครั้งที่ไม่ได้ฮีโร่</td><td>${matIco(d.el)}${DATA.mats[d.el]} ${SO.stone}</td></tr></tbody></table>
    <p class="note">${box.win ? '' : `ชนะครั้งแรกได้${h.name}แน่นอน หลังจากนั้นโอกาส ${pct(SO.rate)} ต่อครั้ง และได้แน่นอนทุก ${SO.pity} ครั้งที่ชนะ `}แพ้ไม่เสียรอบ กวาดล้างไม่ได้ ชนะได้วันละ ${SO.daily} ครั้ง เริ่มใหม่ทุกวันเวลา ${DATA.resetHour}:00 น. ${h.name}ไม่ออกจากตู้อัญเชิญ</p>
    ${ok ? '' : `<p class="note"><b>${game.dg ? 'กำลังสู้ในดันเจี้ยนอยู่' : a.open ? `วันนี้ครบแล้ว กลับมาใหม่หลัง ${DATA.resetHour}:00 น.` : soulEnd(id)}</b></p>`}
    <div class="go"><button class="btn red" data-enter="${id}:1" ${ok ? '' : 'disabled'}>เข้าสู้<small>เหลือ ${left} รอบ</small></button></div></div>`);
}
function soulWon(o) {
  const d = SOUL[o.id], left = game.soulLeft(o.id), more = game.soulSure(o.id); at = null;
  show(o.hero ? `ได้รับ ${H[o.hero.id].name}!` : 'ชนะแล้ว!', `${o.hero ? `<div class="soulwon"><span class="hc ${ELEM[o.hero.id]}">${card3(o.hero.id, '')}${rim(o.hero.id)}${elem(o.hero.id)}<span class="foot"><b>${H[o.hero.id].name}</b></span></span><b>${o.hero.isNew ? 'ฮีโร่ใหม่!' : `ตัวซ้ำ +1 (มี ${game.s.heroes[o.hero.id].dup} ตัว)`}</b></div>` : `<div class="matwon"><img src="assets/items/materials/${o.mat}.png" alt=""><b>${DATA.mats[o.mat]} +${o.n}</b></div>`}
    <p class="note">${more === 1 ? `ชนะครั้งหน้าได้${H[d.hero].name}แน่นอน` : `ได้${H[d.hero].name}แน่นอนภายใน ${more} ครั้งที่ชนะ`} วันนี้เหลือ ${left} รอบ</p>
    ${game.canEnter(o.id, 1) ? `<button class="btn red" data-enter="${o.id}:1">สู้อีกครั้ง<small>เหลือ ${left} รอบ</small></button>` : ''}<button class="btn gold" data-close>ตกลง</button>`);
}
const dgLock = name => `<div class="dglock">${ico('lock')}<p>ผ่านด่าน ${stg(DATA.dungeon.need)} เพื่อเปิด${name}<br>${game.s.best > 1 ? `ตอนนี้ผ่านถึงด่าน ${stg(game.s.best - 1)}` : ''}</p></div>`;
const dgAll = () => game.dungeonOpen() ? sheet('ดันเจี้ยน', soulZone() + Object.values(DTYPE).map(t => `<h3 class="ghead">${DNAME[t]}</h3>${dgList(t)}`).join('') + `<p class="note">กุญแจรูนกับกุญแจวัตถุดิบแยกกัน ใช้เมื่อชนะเท่านั้น ทุกแบบกลับมาเต็มทุกวันเวลา ${DATA.resetHour}:00 น.</p>`, mapSeg() + dgFil()) : sheet('ดันเจี้ยน', dgLock('ดันเจี้ยน'), mapSeg());
// หน้าดันเจี้ยนแต่ละแบบ: type = 'rune' | 'mat' | 'gold'
// แบนเนอร์ดันเจี้ยน: ภาพบอส dungeons/<บอส>.webp ป้ายม่วงมุมบน แถบล่างบอกระดับที่ผ่าน ใช้ทั้งหน้ารายชื่อและหัวหน้าต่าง
const dgBoss = id => DG[id].boss || id, dgDone = id => game.s.runes.floor[id] || 0;
const dgBan = (id, tag = '') => { const d = DG[id], n = dgDone(id), el = DATA.monEl[dgBoss(id)], all = n >= FL.length;
  return `<span class="ban ${el}"><span class="art" style="background-image:url(assets/dungeons/${dgBoss(id)}.webp)"></span><span class="tag">${tag || d.bossName}</span><span class="ttl"><b>${d.name}</b><small>${elk(el)}${DNAME[game.dgType(id)]}</small><span class="drops">${d.gold ? '<span><i class="coin"></i>ทองก้อนใหญ่</span>' : heroDg(id) ? `<span>${ico('hero')}${dropName(id)}</span>` : d.mat ? `<span>${matIco(d.mat)}${DATA.mats[d.mat]}</span>` : d.sets.map(s => `<span>${ico('s-' + s)}${RU.sets[s].name.replace('ชุด', '')}</span>`).join('')}</span></span></span>
    <span class="dgbar"><b>ผ่าน ${n}/${FL.length} ระดับ</b><span><i style="transform:scaleX(${n / FL.length})"></i><em>${all ? 'ผ่านครบทุกระดับแล้ว' : 'ต่อไป: ' + FL[n].name}</em></span></span>`; };
const dgZone = id => `<button class="dgb" data-dg="${id}">${dgBan(id, game.dg && game.dg.id === id ? 'กำลังสู้อยู่' : '')}</button>`;
const dgDrop = (id, f) => { const d = DG[id], s = Object.keys(FL[f - 1].stars); return d.gold ? `<i class="coin"></i>${fmt(game.goldDrop(f))}` : heroDg(id) ? `${ico('hero')}${game.matDrop(id, f)} ตัว` : d.mat ? `${matIco(d.mat)}x${game.matDrop(id, f)}` : `${ico('rune')}${s.join('-')} ดาว`; };
const dgPanel = (type, top, note, side) => sheet(DNAME[type], game.dungeonOpen() ? top + dgList(type) + `<p class="note">${note} ${type === 'gold' ? `ชนะได้วันละ ${game.keyMax('gold')} ครั้ง แพ้ไม่เสียสิทธิ์ ระดับที่ผ่านแล้วกดเก็บทองได้ทันที กลับมาเต็มทุกวันเวลา ${DATA.resetHour}:00 น.` : `ใช้กุญแจ 1 ดอกเมื่อชนะเท่านั้น ระดับที่ผ่านแล้วกดเก็บของได้ทันที กุญแจรูนกับกุญแจวัตถุดิบแยกกัน กลับมาเต็ม ${DATA.dungeon.keyCap} ดอกทุกวันเวลา ${DATA.resetHour}:00 น.`}</p>`
  : dgLock(DNAME[type]),
  mapSeg() + (game.dungeonOpen() ? dgFil() : '') + `<div class="row"><span class="keys">${keyIco(type)}<b id="keyN"></b> <small id="keyT"></small></span>${side}</div>`);
let bagC = 'hero'; // คลังรูน: hero = ทีมลงด่านเสมอ (ผู้ใช้กำหนด 2026-12-29) แล้วตามด้วยตัวอื่นที่ใส่รูนอยู่, '' = ทุกเม็ด, หรือสีรูน
// หน้าอัญเชิญ: เลือกตู้ที่แถบซ้าย (DATA.banners) ตู้เรทอัพ = ฉากหลังเต็มหน้ากับภาพองค์เดียว  ตู้รวม = ช่องเฉียง godWall แตะช่องดูสกิล
// ช่องเฉียงของตู้รวม จัดเองจากรายชื่อที่ออกในตู้จริง เพิ่ม ลด หรือสลับฮีโร่แล้วไม่ต้องทำภาพใหม่  แถวละไม่เกิน 3 ช่อง แถวบนน้อยกว่าหรือเท่ากับแถวล่าง
const godRows = l => { const n = Math.ceil(l.length / 3), out = []; let i = 0; for (let k = 0; k < n; k++) { const c = Math.floor((l.length - i) / (n - k)); out.push(l.slice(i, i += c)); } return out; };
const godWall = l => `<div class="gwall" role="group" aria-label="ฮีโร่ SSR ในตู้ แตะดูสกิล">${godRows(l).map(r => `<div>${r.map(id => `<button class="${ELEM[id]}" style="background-image:url(assets/heroes/backdrops/${id}.webp)" data-sk="${id}" aria-label="ดูสกิล ${H[id].name}${game.s.heroes[id] ? ' มีแล้ว' : ''}">${portrait(id, '')}<b>${H[id].name}</b>${game.s.heroes[id] ? '<em>มีแล้ว</em>' : ''}</button>`).join('')}</div>`).join('')}</div>`;
const gachaBg = b => `assets/gacha/${b.up}.webp`; let bgReady = 0; // โหลดฉากของตู้อื่นรอไว้ครั้งเดียว
const SSRS = Object.keys(H).filter(id => H[id].rare === 'SSR' && !Core.soulOnly(id)); // ไม่รวมฮีโร่ประจำดันเจี้ยนพิเศษ ซึ่งไม่ออกจากตู้
const ssrIn = k => { const b = DATA.banners[k]; return b.ssr || SSRS; }; // SSR ที่ออกในตู้นี้ (ตู้เรทอัพเรียงตามที่ตั้งไว้ ตัวเรทอัพมาก่อน)
// หน้าฮีโร่: การ์ดเล็กแถวละ 4 แยกหมวด ทีมลงสนาม > สำรอง (หายากก่อน > ดาว > เลเวล) > ยังไม่มี
const heroCard = id => { const d = H[id], h = game.s.heroes[id]; return h
  ? `<div><button class="hc ${ELEM[id]} ${game.form(id)}" data-info="${id}" aria-label="ดูข้อมูล ${d.name}">${card3(id)}${rim(id)}<span class="foot"><b>${d.name}</b><span class="cls">${ico(CLS[d.cls])}${stars(h.star)}</span></span>${elem(id)}${rar(id)}${inTeams(id).length ? `<span class="tmk">${inTeams(id).map(i => `<i class="${i === game.s.teamNo ? 'on' : ''}" aria-label="${i === game.s.teamNo ? 'ลงด่านอยู่ ' : ''}ทีม ${i + 1}">${i + 1}</i>`).join('')}</span>` : ''}${d.elf ? `<b class="cnt">x${fmt(game.s.cards[d.kind] || 0)}</b>` : ''}<b class="lv" id="lv-${id}"></b><span class="upstar" id="us-${id}" role="img" aria-label="อัพดาวได้" hidden>★</span></button><button class="btn gold" data-up="${id}" id="up-${id}"></button></div>`
  : `<button class="hc locked" data-go="${Core.soulOnly(id) ? 'dgall' : 'gacha'}" aria-label="${d.name} ยังไม่มี ${Core.soulOnly(id) ? 'ได้จากดันเจี้ยนพิเศษ' : 'ไปอัญเชิญ'}">${card3(id, '')}${rim(id)}<span class="foot"><b>${d.name}</b><span class="cls">${ico(CLS[d.cls])}${DATA.classes[d.cls].name}</span></span>${elem(id)}${rar(id)}</button>`; };
// ลำดับในหน้าฮีโร่ ลูกศรซ้ายขวาในหน้าตัวละครใช้ลำดับเดียวกัน (stepIds)
const heroSort = by => {
  const ids = [...Object.keys(H), ...URS.filter(id => game.s.heroes[id] || soulNew(id))].filter(id => !by || H[id].cls === by), r = id => RARE.indexOf(H[id].rare);
  const elf = ELVES.filter(id => game.s.heroes[id] && (!by || H[id].cls === by)), team = game.s.teams[seeNo()].filter(id => ids.includes(id) || elf.includes(id)), own = ids.filter(id => game.s.heroes[id] && !team.includes(id)).sort((a, b) => r(a) - r(b) || game.s.heroes[b].star - game.s.heroes[a].star || game.s.heroes[b].lv - game.s.heroes[a].lv), no = ids.filter(id => !game.s.heroes[id]).sort((a, b) => r(a) - r(b));
  return { ids, team, own, no, elf: elf.filter(id => !team.includes(id)) }; };
// ตามสายที่กรองอยู่ ถ้าในสายมีตัวเดียวหรือเปิดตัวนอกสาย ใช้ทุกตัว
const stepIds = id => { const l = by => { const o = heroSort(by); return [...o.team, ...o.own, ...o.elf]; }, a = l(line); return a.length > 1 && a.includes(id) ? a : l(''); };
const gemSum = l => l.reduce((a, id) => a + DATA.book[H[id].rare], 0);
const heroGrid = () => {
  const { ids, team, own, no, elf } = heroSort(line);
  const part = (name, l, more = '') => l.length ? `<h3 class="ghead">${name} <b>${l.length}</b>${more}</h3><div class="grid">${l.map(heroCard).join('')}</div>` : '';
  const n = seeNo(), now = game.s.teamNo, size = game.s.teams[n].length, on = n === now;
  const tabs = `<div class="seg wide tnos hteams" role="group" aria-label="ดูทีม">${game.s.teams.map((_, i) => `<button data-hteam="${i}" aria-pressed="${i === n}">ทีม ${i + 1}${i === now ? '<small class="now">ลงด่านอยู่</small>' : ''}</button>`).join('')}</div>`;
  const head = `<h3 class="ghead">สมาชิกทีม ${n + 1} <b>${size}/${DATA.slots.length}</b><span class="minis">${on || !size ? '' : `<button class="plain mini" data-huse="${n}">${ico('battle')}ใช้ลงด่าน</button>`}<button class="plain mini" data-act="team">${ico('team')}จัดทีม</button></span></h3>`;
  // แท็บทีม ปุ่มจัดทีม และการ์ดของทีม อยู่ในกรอบเดียวกัน (ผู้ใช้กำหนด 2026-12-30)
  return `<section class="tbox${on ? ' on' : ''}">${tabs}${head}${team.length ? `<div class="grid">${team.map(heroCard).join('')}</div>` : `<p class="note hnone">${size ? 'ทีมนี้ไม่มีฮีโร่สายนี้' : 'ทีมนี้ยังว่าง กดจัดทีมเพื่อเลือกฮีโร่'}</p>`}</section>` + part(on ? 'สำรอง' : 'ตัวอื่น', own, line ? `<small>มีแล้ว ${ids.length - no.length}/${ids.length} ตัว</small>` : '') + part('ภูตธาตุ', elf, '<small>ใช้อัพดาวฮีโร่ธาตุเดียวกัน</small>') + part('ยังไม่มี', no, '<small>แตะเพื่อไปอัญเชิญ</small>'); };
const PANEL = {
  tower: () => sheet('หอคอย', game.dungeonOpen() ? towerPage() : dgLock('หอคอย'), mapSeg()),
  arena: () => arenaUI.panel(),
  raid: () => raidUI.panel(),
  maze: () => mazeUI.panel(),
  dgall: dgAll,
  dungeon: () => dgPanel('rune', '', 'ชนะบอสได้รูนและหินเสริมรูน', `<button class="orb help" data-act="runeDg" aria-label="ดูรางวัลดันเจี้ยนรูน">${ico('info')}</button><button class="plain mini" data-tab="runes">${ico('runebag')}คลังรูน</button>`),
  mats: () => dgPanel('mat', `<div class="matbar">${Object.keys(DATA.mats).map(k => `<span>${matIco(k)}<b>${fmt(game.mat(k))}</b><small>${DATA.mats[k]}</small></span>`).join('')}</div>`, `ดันธาตุได้ตัวละคร N R SR ของธาตุนั้น ใส่ช่องอัพดาว หรือย่อยเป็นหินธาตุสำหรับดาวม่วง ${DG.m_soul.name}ได้หินอเวคสำหรับดาวแดง<br>`, `<button class="orb help" data-act="matDgInfo" aria-label="ดูรางวัลดันเจี้ยนวัตถุดิบ">${ico('info')}</button><button class="plain mini" data-act="melt">${ico('melt')}ย่อยเป็นหินธาตุ</button>`),
  golds: () => dgPanel('gold', '', 'ชนะบอสได้ทองก้อนใหญ่ ยิ่งผ่านด่านไกลและลงระดับยากยิ่งได้มาก', `<button class="orb help" data-act="goldDg" aria-label="ดูรางวัลดันเจี้ยนทอง">${ico('info')}</button><button class="plain mini" data-tab="heroes">${ico('hero')}ไปอัปเลเวล</button>`),
  runes: () => { const all = game.s.runes.list, wear = runeHeroes(), c = bagC === 'hero' && !wear.length ? '' : bagC, l = c === 'hero' ? wear : sortRunes(all.filter(r => !c || r.c === c)), n = k => k ? all.filter(r => r.c === k).length : all.length;
    return sheet('คลังรูน', c === 'hero' ? `<div class="wears"><p class="note">ลากรูน = ย้ายหรือสลับช่อง ลากรูปฮีโร่ = ทั้งชุด<br>จอสัมผัสแตะค้างก่อนลาก</p>${l.map(wearRow).join('')}</div>` : l.length ? bagHtml(c) : `<div class="dglock">${ico('rune')}<p>ยังไม่มีรูน${c ? 'สีนี้' : ''}<br>หาได้จากดันเจี้ยนรูน</p><button class="btn gold" data-tab="dungeon">ไปดันเจี้ยน</button></div>`,
      `<div class="seg wide" role="group" aria-label="เลือกดูรูน">${[['hero', 'ฮีโร่', wear.length], ['', 'ทั้งหมด', n('')], ['red', 'แดง', n('red')], ['blue', 'น้ำเงิน', n('blue')], ['green', 'เขียว', n('green')]].map(([k, t, q]) => `<button data-bag="${k}" aria-pressed="${k === c}" ${k === 'hero' && !q ? 'disabled' : ''}>${t} <small>${q}</small></button>`).join('')}</div><div class="row"><span class="keys">${ico('stone')}<b>${fmt(game.s.runes.stone)}</b> <small>คลัง ${game.bagN()}/${RU.bag}</small></span><span class="minis"><button class="plain mini" data-act="setInfo" aria-label="ดูโบนัสชุดรูน">${ico('info')}ชุด</button><button class="plain mini" data-act="runeBulk">แยก/แปลง</button><button class="plain mini" data-tab="dungeon">ดันเจี้ยน</button></span></div>`); },
  heroes: () => sheet('ฮีโร่', heroGrid(), `<div class="seg wide lines" role="group" aria-label="กรองตามสาย">${[['', 'ทั้งหมด'], ...Object.entries(DATA.classes).map(([k, c]) => [k, c.name])].map(([k, n]) => `<button data-line="${k}" aria-pressed="${k === line}">${k ? ico(CLS[k]) : ''}${n}</button>`).join('')}</div><div class="row hbar"><span class="minis"><button class="plain mini" data-act="melt">${ico('melt')}ย่อย</button></span>${qtySeg()}</div>`),
  hero: () => `<div class="hpage ${ELEM[hid]}"><div class="stand">${standPic(hid, peek ?? game.form(hid))}${peekTag(hid)}<div class="head"><div class="plaque">${elem(hid)}<h2>${H[hid].name}</h2></div><span>${rar(hid)}${stars(game.s.heroes[hid].star)}<b id="lv-${hid}"></b></span></div>${Object.keys(game.s.heroes).length > 1 ? `<button class="arrow" data-step="-1" aria-label="ฮีโร่ก่อนหน้า">${ico('prev')}</button><button class="arrow" data-step="1" aria-label="ฮีโร่ถัดไป">${ico('next')}</button>` : ''}</div><div class="sheetd"><div class="sub">${SUB[sub](hid)}</div><button class="btn gold" data-up="${hid}" id="up-${hid}"></button></div></div>`,
  relics: () => sheet('สมบัติ', relBox(), relCab()),
  shop: () => { slipLook(); const w = game.s.shop, P = DATA.premium, prem = game.premium(), off = Pay.mode === 'off';
    const buy = buyBtn, one = id => DATA.shop.find(p => p.id === id), month = one('premium'), plus = one('plus'), gems = DATA.shop.filter(p => /^gem/.test(p.id)), isPlus = game.plus();
    return sheet('ร้านค้า', `${off ? '<p class="shopnote">ร้านค้ายังไม่เปิดขาย</p>' : Pay.mode === 'test' ? '<p class="shopnote">โหมดทดสอบ: กดซื้อได้ แต่ไม่ตัดเงินจริง</p>' : `<p class="shopnote">${Pay.sandbox ? 'โหมดทดสอบระบบจ่ายเงิน: ไม่ตัดเงินจริง' : Pay.slip ? 'สแกน QR โอนเงินแล้วแนบสลิป ของเข้าเมื่อทีมงานตรวจแล้ว' : Pay.ways.includes('card') ? 'จ่ายด้วยพร้อมเพย์หรือบัตร' : 'จ่ายด้วยพร้อมเพย์ สแกน QR ได้ทุกแอปธนาคาร'}</p>${paidWipe()}`}<div id="slips">${slipRows()}</div>
      <div class="pack prem"><h3>${ico('form')}${month.name}</h3><ul><li>รับทันที <i class="gem"></i> <b>${fmt(month.gems)}</b></li><li>รับทุกวัน <i class="gem"></i> <b>${P.daily}</b> (กดรับวันละครั้ง)</li><li>กรอบรูปโปรไฟล์ <b>VIP</b></li><li>ทองจากมอนสเตอร์ <b>+${pct(P.gold)}</b></li><li>เก็บทองออฟไลน์ได้ <b>${P.offlineCap / 3600} ชั่วโมง</b> (ปกติ ${DATA.offlineCap / 3600})</li></ul>
        ${prem ? `<p class="left">เหลือ ${Math.ceil((w.until - now()) / 864e5)} วัน</p><button class="btn blue" data-act="daily" ${game.canDaily(calDay()) ? '' : 'disabled'}>${game.canDaily(calDay()) ? giftText(game.dailyGift(calDay())) : 'รับของวันนี้แล้ว'}</button>` : ''}${buy(month)}<small>${month.days} วันต่อการซื้อ 1 ครั้ง ไม่ต่ออายุหรือตัดเงินเอง${prem ? ' ซื้อเพิ่ม = ต่อวัน' : ''}</small></div>
      <div class="pack prem pplus"><h3>${ico('plus')}${plus.name}</h3><ul><li><b>กวาดล้างดันเจี้ยน</b> เก็บของจากระดับที่ผ่านแล้วทันที ไม่ต้องลงสู้</li><li>ความเร็ว <b>x${DATA.speed.plus}</b> ทุกสนาม (ปกติสูงสุด x${DATA.speed.free}) มีผลเฉพาะตอนเปิดเกม</li><li>ทองออฟไลน์ <b>x${DATA.plus.offline}</b> ตอนปิดเกม</li><li>รับทันที <i class="gem"></i> <b>${fmt(plus.gems)}</b></li><li>รับทุกวัน ${ico('ticket')} ตั๋วสุ่ม <b>${DATA.plus.ticket} ใบ</b> (กดรับวันละครั้ง)</li><li>กุญแจดันรูน <b>+${DATA.plus.keys}</b> และวัตถุดิบ <b>+${DATA.plus.keys}</b> ต่อวัน</li><li>ดันเจี้ยนทอง <b>+${DATA.plus.gold}</b> ครั้งต่อวัน</li><li>กรอบรูปโปรไฟล์ <b>VIP+</b></li><li>ได้สิทธิ์พรีเมียมรายเดือน<b>ครบทุกข้อ</b></li></ul>
        ${isPlus ? `<p class="left">เหลือ ${Math.ceil((w.plus - now()) / 864e5)} วัน</p>` : ''}${buy(plus)}<small>${plus.days} วันต่อการซื้อ 1 ครั้ง ไม่ต่ออายุหรือตัดเงินเอง${prem && !isPlus ? ' วันพรีเมียมเดิมไม่หาย ใช้ต่อหลังหมดพรีเมียม+' : ''}</small></div>
      <div class="gems">${gems.map((p, i) => `<div class="pack"><i class="gem" style="width:${34 + i * 9}px;height:${34 + i * 9}px"></i><b>${fmt(p.gems)}</b><span>${p.name}</span>${buy(p)}</div>`).join('')}</div>${TERMS}`); },
  // แผนที่ทั้งบท: หมุดวาดด้วย nodesHtml แตะหมุดดูข้อมูลด่าน
  map: () => { const s = game.s, top = chapOf(s.best); page = Math.max(0, Math.min(page, top)); const from = page * CH + 1, b = game.biome(from), done = Math.max(0, Math.min(CH, s.best - from));
    return sheet('แผนที่', `<div class="cland" style="background-image:url(assets/world/maps/${b.id}.webp)">${foes(b)}<div class="chud"><div class="cttl"><b>บทที่ ${page + 1} ${b.name}</b><small>ผ่านแล้ว ${done}/${CH} ด่าน</small></div><div class="carr"><button class="arrow" data-page="${page - 1}" aria-label="บทก่อนหน้า" ${page ? '' : 'disabled'}>${ico('prev')}</button><button class="arrow" data-page="${page + 1}" aria-label="บทถัดไป" ${page < top ? '' : 'disabled'}>${ico('next')}</button></div></div>${nodesHtml(page)}${peersHtml(page)}${page === chapOf(s.stage) ? `<div class="mk ${teamMark(ROAD[b.id], (s.stage - 1) % CH)[0]}${s.stage % 5 ? '' : ' mb'}" style="${nodeAt(ROAD[b.id][(s.stage - 1) % CH])}" aria-hidden="true"><span class="mkPic">${portrait(s.team[0] || iconId())}</span><b>${stg(s.stage)}</b></div>` : ''}</div>`, ribFit ? '' : mapSeg()); },
  gacha: () => { game.bannerFix(); const o = game.odds(), B = DATA.banners, cur = B[game.s.banner], up = cur.up, l = ssrIn(game.s.banner), other = l.find(id => id !== up), open = game.bannerOn(game.s.banner); if (!bgReady++) setTimeout(() => { for (const id of game.bannerList()) if (B[id].up) new Image().src = gachaBg(B[id]); }, 600);
    return `<div class="summon"${up ? ` style="background-image:url(${gachaBg(cur)})"` : ''}><div class="sky"></div><div class="head"><div class="plaque${cur.name.length > 15 ? ' lg' : ''}"><h2>${cur.name}</h2></div></div>${cur.stop ? `<p class="gleft" id="gleft">${banLeft(cur)}</p>` : ''}${homeX}<button class="orb rate" data-act="rates" aria-label="ดูอัตราสุ่ม">${ico('info')}</button>
    <div class="gtabs${game.bannerList().length > 4 ? ' many' : ''}" role="group" aria-label="เลือกตู้">${game.bannerList().map(id => `<button data-banner="${id}" aria-pressed="${id === game.s.banner}" aria-label="ตู้${B[id].name}${B[id].up ? ` ${H[B[id].up].name} เรท ${B[id].mul} เท่า` : ' รวมทุกองค์'}">${B[id].up ? portrait(B[id].up, '') : ico('summon')}<em>${B[id].up ? 'เรท x' + B[id].mul : 'ตู้รวม'}</em></button>`).join('')}</div>
    <div class="stagebox">${up ? `<div class="gods solo" role="img" aria-label="ฮีโร่เรทอัพ ${H[up].name}"><img src="assets/heroes/covers/${up}.webp" alt=""></div>` : godWall(SSRS)}<div class="godp"><p><span class="rar SSR">SSR</span> ${up ? `${H[up].name} <b>${p4(o[up])}</b> องค์อื่น ${p4(o[other])}` : `${SSRS.length} องค์ องค์ละ <b>${p4(o[other])}</b> แตะดูสกิล`}</p>${!up ? '' : `<div role="group" aria-label="ดูสกิลฮีโร่ SSR">${l.map(id => `<button data-sk="${id}" class="${id === up ? 'up' : ''}" aria-label="ดูสกิล ${H[id].name}${game.s.heroes[id] ? ' มีแล้ว' : ''}">${portrait(id, '')}${id === up ? `<i>x${cur.mul}</i>` : ''}${game.s.heroes[id] ? '<em>มีแล้ว</em>' : ''}</button>`).join('')}</div>`}</div></div>
    <div class="altar"><button class="odds" data-act="rates" aria-label="ดูอัตราออกทั้งหมด">${RARE.map(k => `<span class="rar ${k}">${k}</span>${DATA.pull.rates[k]}%`).join(' ')}</button><p id="ssrT"></p><p id="pityT"></p><div class="pity" id="pity"><i id="pityB"></i></div>${up ? mileRow(game.s.banner) : ''}<p id="tkT" class="tk" hidden></p><div class="pulls"${open ? '' : ' hidden'}><button class="btn blue" data-pull="1" id="p1"></button><button class="btn red" data-pull="10" id="p10"></button></div></div></div>`; },
};
// เวลาที่เหลือของตู้ (วันปิดตั้งจากหน้าแอดมิน)  ปิดแล้วแต่ยังเห็นตู้ = มีรางวัลภารกิจรอรับ
const banLeft = b => { const m = Math.ceil((b.stop - now()) / 6e4); return m <= 0 ? 'ตู้นี้ปิดแล้ว รับรางวัลที่ค้างได้' : m >= 2880 ? `เหลือ ${Math.floor(m / 1440)} วัน` : m >= 60 ? `เหลือ ${Math.floor(m / 60)} ชม.` : `เหลือ ${m} นาที`; };
Member.onBanners = () => { bgReady = 0; game.bannerFix(); if (tab === 'gacha') whenFree(() => { if (tab === 'gacha') redraw(); }); };
// ภารกิจของตู้เรทอัพ (DATA.mile): แตะขั้นที่ครบเพื่อรับ แตะขั้นอื่นบอกว่าเหลืออีกกี่ครั้ง
const mileRow = b => {
  const q = game.mileOf(b), id = DATA.banners[b].up, name = H[id].name, M = DATA.mile, next = M.find(m => m[0] > q.n), sum = M.slice(q.got, q.got + q.ready).reduce((a, m) => a + m[1], 0);
  const say = q.ready ? `<span class="hot">แตะรับ${name} <b>${sum}</b> ตัว</span>` : next ? `<span>อีก <b>${next[0] - q.n}</b> ครั้ง รับ${name}</span>` : '<span>รับครบแล้ว</span>';
  return `<div class="mile" role="group" aria-label="ภารกิจตู้นี้"><p><span>สุ่มตู้นี้ <b>${fmt(q.n)}</b> ครั้ง</span>${say}</p><div class="mtrk">${M.map(([n, v], i) => { const from = i ? M[i - 1][0] : 0, w = Math.max(0, Math.min(1, (q.n - from) / (n - from))), got = i < q.got, ok = !got && n <= q.n;
    return `<i><u style="width:${w * 100}%"></u></i><button data-mile="${i}" class="${got ? 'got' : ok ? 'ok' : ''}" aria-label="ครบ ${n} ครั้ง ${name} ${v} ตัว ${got ? 'รับแล้ว' : ok ? 'กดรับ' : 'ยังไม่ครบ'}"><span class="mf">${portrait(id, '')}</span><em>+${v}</em><b>${ok ? 'รับ' : n}</b></button>`; }).join('')}</div></div>`;
};
async function mileTap(i) {
  const b = game.s.banner, id = DATA.banners[b].up, q = game.mileOf(b), [n, v] = DATA.mile[i]; if (i < q.got) return toast('รับขั้นนี้แล้ว'); if (q.n < n) return toast(`สุ่มตู้นี้อีก ${n - q.n} ครั้ง ได้${H[id].name} ${v} ตัว`);
  const o = await roll(g => g.claimMile(b), { kind: 'mile', banner: b }); if (!o) return; after(); sync(); drawSkills(); refresh(); SND.gift();
  show('รับรางวัลภารกิจ', `<div class="swapd"><span class="hc ${ELEM[id]}">${card3(id, '')}${rim(id)}${elem(id)}<span class="foot"><b>${H[id].name}</b></span></span><div><p>${rar(id)} <b>${H[id].name}</b> ${o.n} ตัว</p><p>${o.isNew ? `ได้เป็นฮีโร่ใหม่${o.n > 1 ? ` และตัวซ้ำ ${o.n - 1} ตัว` : ''}` : `มีอยู่แล้ว ได้เป็นตัวซ้ำ ${o.n} ตัว ไว้อัพดาว`}</p></div></div>${OK('ตกลง')}`);
}
function openTab(t) {
  if (game.noHero() && t !== 'gacha' && t !== 'shop') { if (tab === 'gacha' && !dlg.open) toast('อัญเชิญฮีโร่คนแรกก่อน'); t = 'gacha'; } // ยังไม่มีฮีโร่: อยู่ที่ตู้กาชาจนกว่าจะอัญเชิญ
  tab = t; peek = null; if (t !== 'runes') { bagM = bagL = false; bagT.clear(); bagSel = null; } const nav = { hero: 'heroes', dgall: 'battle', dungeon: 'battle', mats: 'battle', golds: 'battle', runes: 'battle', arena: 'battle', tower: 'battle', raid: 'battle', maze: 'battle' }[t] || t; if (t === 'arena') arenaUI.load(); if (t === 'raid') raidUI.load(); if (t === 'gacha' || DTYPE[t] || t === 'dgall') Member.freshBanners();
  document.querySelectorAll('#nav button').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === nav));
  $('nav').hidden = t === 'hero'; $('subnav').hidden = t !== 'hero'; $('battle').hidden = t !== 'battle'; $('panel').hidden = t === 'battle';
  $('panel').setAttribute('aria-labelledby', 't-' + nav); $('panel').innerHTML = ''; if (t === 'map') toPage(chapOf(game.s.stage)); else redraw(); if (t === 'battle') fit();
}
const redraw = () => {
  const p = $('panel'), y = (p.querySelector('.scroll') || p).scrollTop;
  if (PANEL[tab]) { p.innerHTML = game.withAlly(null, () => PANEL[tab]()); sprites(p); (p.querySelector('.scroll') || p).scrollTop = y; if (tab === 'hero') living(); }
  document.querySelectorAll('#subnav [data-sub]').forEach(b => b.setAttribute('aria-selected', b.dataset.sub === sub)); refresh();
};
const showSub = () => { const e = document.querySelector('.sub'); e.innerHTML = game.withAlly(null, () => SUB[sub](hid)); sprites(e); document.querySelectorAll('#subnav [data-sub]').forEach(b => b.setAttribute('aria-selected', b.dataset.sub === sub)); refresh(); };

// ---------- แผนที่ด่านบนหน้าผจญภัย: บทละ 10 ด่าน ภาพและจุดบนทางเดินวนตามโซน (พิกเซลในภาพ 896x1152 ด่าน 1 ถึง 10 จากล่างขึ้นบน)
const ROAD = {
  day: [[590, 1075], [640, 975], [440, 900], [290, 835], [430, 745], [520, 680], [350, 570], [560, 465], [660, 390], [410, 285]],
  coast: [[440, 1085], [555, 985], [470, 895], [345, 800], [350, 700], [490, 625], [500, 505], [375, 435], [510, 335], [395, 225]],
  night: [[540, 1085], [380, 990], [390, 885], [510, 845], [600, 735], [380, 660], [510, 560], [340, 505], [195, 475], [440, 345]],
  desert: [[600, 1085], [440, 1010], [315, 935], [240, 825], [370, 765], [500, 690], [580, 590], [560, 480], [470, 385], [430, 270]],
  snow: [[510, 1085], [340, 985], [460, 890], [530, 790], [500, 690], [410, 600], [525, 540], [600, 425], [420, 380], [440, 235]],
  forge: [[540, 1085], [480, 985], [420, 885], [480, 790], [540, 700], [430, 610], [500, 520], [540, 415], [475, 315], [460, 225]],
  olympus: [[650, 1085], [470, 985], [320, 920], [250, 830], [370, 740], [520, 660], [620, 570], [560, 460], [390, 395], [450, 225]] };
const CH = DATA.perBiome, chapOf = n => Math.floor((n - 1) / CH), stg = Core.stageName;
const nodeAt = ([x, y]) => `left:${(x / 8.96).toFixed(2)}%;top:${(y / 11.52).toFixed(2)}%`;
// รูปทีมบนหมุดที่ยืน: ปกติอยู่เหนือหมุด ถ้าบังหมุดอื่นให้ไปยืนข้างขวา (mr) หรือซ้าย (ml) แล้วย่อลง  คืน [คลาส, กรอบ] หน่วยเดียวกับ ROAD คิดที่จอกว้าง 320 (1 พิกเซลจอ = PX)
const PX = 896 / 306, MKS = ['', 'mr', 'ml'];
function teamMark(road, me) {
  if (!road[me]) return null; const [x, y] = road[me], g = me % 5 === 4 ? 45 : 34, px = (a, b, c, d) => [x + a * PX, y + b * PX, x + c * PX, y + d * PX], hit = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
  const pin = road.map(([x, y], i) => i % 5 === 4 ? [x - 21 * PX, y - 35 * PX, x + 21 * PX, y + 7 * PX] : [x - 10 * PX, y - 21 * PX, x + 10 * PX, y + 6 * PX]), l = [px(-27, -53, 27, 7), px(g - 21, -31, g + 21, 21), px(-g - 21, -31, 21 - g, 21)];
  const bad = l.map((b, k) => pin.reduce((a, p, i) => a + (i === me ? 0 : hit(b, p) / ((p[2] - p[0]) * (p[3] - p[1]))), 0) + (b[0] < 0 || b[2] > 896 ? 9 : 0)), k = bad[0] < .05 ? 0 : bad.indexOf(Math.min(...bad)); return [MKS[k], l[k]];
}
// ป้ายเลขด่านของหมุด: ปกติอยู่ใต้หมุด ถ้าทับหมุดอื่นหรือรูปทีมให้ย้ายไปข้างขวา (sr) หรือซ้าย (sl)  หน่วยเดียวกับ ROAD คิดที่จอกว้าง 320
function nodeTags(road, me) { // me = ลำดับหมุดที่ทีมยืน  คืน [คลาส, กรอบป้าย]
  const hit = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1])), mk = teamMark(road, me), used = mk ? [mk[1]] : [];
  const pin = road.map(([x, y], i) => i % 5 === 4 ? [x - 70, y - 125, x + 70, y + 28] : [x - 32, y - 78, x + 32, y + 10]);
  return road.map(([x, y], i) => { if (i === me) return ['', pin[i]]; const under = ['', [x - 61, y + 19, x + 61, y + 67]];
    const l = i % 5 === 4 ? [under] : [under, ['sr', [x + 36, y - 50, x + 159, y - 2]], ['sl', [x - 159, y - 50, x - 36, y - 2]]];
    const bad = b => used.concat(pin.filter((_, k) => k !== i)).reduce((a, o) => a + hit(b, o), 0) + (b[0] < 0 || b[2] > 896 ? 1e5 : 0);
    const r = l.map(q => [q, bad(q[1])]).sort((a, b) => a[1] - b[1])[0][0]; used.push(r[1]); return r; });
}
// หมุด 10 ด่านของบท c
function nodesHtml(c) {
  const s = game.s, from = c * CH + 1, b = game.biome(from);
  const tags = nodeTags(ROAD[b.id], s.stage - from);
  return ROAD[b.id].map((p, i) => { const n = from + i, boss = game.isBossStage(n);
    return `<button data-node="${n}" class="nd ${boss ? 'boss' : ''} ${tags[i][0]} ${n < s.best ? 'done' : n > s.best ? 'lock' : 'top'}" style="${nodeAt(p)}" aria-label="ด่าน ${stg(n)}${boss ? ' บอส' : ''}${n > s.best ? ' ยังไม่ปลดล็อก' : ''}"><i>${boss ? `<img src="assets/enemies/boss_faces/${game.biome(n).boss}.png" alt="">` : ''}</i>${n !== s.stage ? `<u>${stg(n)}</u>` : ''}</button>`; }).join('');
}
// เปิดบทในหน้าแผนที่ แล้วเลื่อนให้เห็นทีม (หรือด่านล่าสุดของบท)
function toPage(c) {
  page = c; redraw(); loadPeers(page); const sc = $('panel').querySelector('.scroll'), g = sc.querySelector('.mk') || sc.querySelector('.nd.top') || sc.querySelector('.nd');
  sc.scrollTop = g.offsetTop - sc.clientHeight / 2;
}
// ---------- ผู้เล่นคนอื่นบนแผนที่ (เฉพาะสมาชิก) เก็บไว้ 60 วินาทีต่อบท  ข้อมูลมาจากเซฟของคนอื่น ต้องล้างก่อนวาดเสมอ
const peers = {}, PEER_MS = 60e3;
// รูนของคนอื่นจากเซิร์ฟเวอร์ [[ช่อง, ชุด, ดาว, เลขบวก], ...] > 6 ช่อง (ว่าง = null)  เซิร์ฟเวอร์ที่ยังไม่ส่งมา = null ทั้งก้อน  ไม่มีออปชัน (ผู้ใช้กำหนด 2026-12-31)
const cleanLook = l => { if (!Array.isArray(l)) return null; const int = (v, a, b) => Math.min(b, Math.max(a, Math.floor(+v) || 0)); return RU.slots.map((c, at) => { const r = l.find(q => Array.isArray(q) && q[0] === at && Object.hasOwn(RU.sets, q[1])); return r ? { set: r[1], c, star: int(r[2], 1, RU.maxStar), lv: int(r[3], 0, RU.rate.length) } : null; }); };
const cleanPeer = o => { o = o || {}; const int = (v, d) => Number.isFinite(+v) ? Math.max(d, Math.floor(+v)) : d, icon = Object.hasOwn(H, o.icon) ? o.icon : GUIDE, t = Core.starInfo(Math.min(DATA.maxStar, int(o.star, 1)));
  const team = (Array.isArray(o.team) ? o.team : []).filter((u, i, l) => u && Object.hasOwn(H, u.id) && l.findIndex(q => q && q.id === u.id) === i).slice(0, DATA.slots.length).map(u => ({ id: u.id, star: Math.min(DATA.maxStar, int(u.star, 1)), lv: Math.min(1e5, int(u.lv, 1)), runes: cleanLook(u.runes) }));
  return { team, name: Core.cleanName(o.name) || NONAME, icon, form: t.tier ? t.id : '', frame: ['vip', 'plus'].includes(o.frame) || Object.hasOwn(DATA.frames, String(o.frame)) ? o.frame : '', lv: game.playerExp(int(o.kills, 0)).lv, best: int(o.best, 1), n: int(o.n, 1), me: o.me === true }; };
// อันดับที่ไม่ใช่ด่าน (indiz_rank ใน supabase/arena.sql)  row = ล้างข้อมูลแถวจากเซิร์ฟเวอร์
const RANK = { tower: { row: o => Object.assign(cleanPeer(o), { tower: Math.min(DATA.tower.max, Math.max(0, Math.floor(+(o || {}).f) || 0)) }) }, arena: { row: o => arenaUI.peerOf(o || {}) },
  raid: { row: o => Object.assign(cleanPeer(o), { dmg: Math.max(0, Math.floor(+(o || {}).dmg) || 0) }) } };
async function getPeers(c) { // c = บท, null = อันดับด่านทั้งหมด, 'tower' 'arena' = อันดับอื่น
  const k = Member.email + ':' + c, p = peers[k]; if (p && Date.now() - p.at < PEER_MS) return p.list;
  const kind = RANK[c], l = await (kind ? Member.rank(c) : Member.map(c)); if (!l) return p ? p.list : null; peers[k] = { at: Date.now(), list: l.slice(0, 100).map(kind ? kind.row : cleanPeer) }; return peers[k].list;
}
const peersAt = n => ((peers[Member.email + ':' + chapOf(n)] || {}).list || []).filter(p => p.best === n && !p.me);
async function loadPeers(c) { const was = (peers[Member.email + ':' + c] || {}).at, l = await getPeers(c); if (l && tab === 'map' && page === c && (peers[Member.email + ':' + c] || {}).at !== was) redraw(); }
// ป้ายผู้เล่นห่างหมุดกี่พิกเซล: ฝั่งที่รูปทีมเรายืนอยู่ต้องเลยรูปออกไป
const peerGap = (mk, mine, dir, boss) => { const pin = boss ? 26 : 20; if (!mine || !mk) return pin; return !mk[0] ? 32 : mk[0] === (dir > 0 ? 'mr' : 'ml') ? pin + 44 : pin; };
// ที่วางป้ายผู้เล่นข้างหมุด: ลองซ้าย ขวา ขยับขึ้นลง และแบบเหลือแต่รูป เลือกที่บังน้อยสุด (หมุดบอสห้ามบังก่อนเพื่อน)  คิดที่จอกว้าง 320 หน่วยเดียวกับ ROAD
// wide(i) = ป้ายของหมุด i กว้างกี่พิกเซล (0 = ไม่มีป้าย)  คืน [{ dir: 1 ขวา -1 ซ้าย, dy: ขยับกี่พิกเซล, tiny: เหลือแต่รูป, box }]
function peerSpots(road, wide, me) { // me = ลำดับหมุดที่ทีมเรายืน
  const hit = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1])) / PX / PX, px = (x, y, a, b, c, d) => [x + a * PX, y + b * PX, x + c * PX, y + d * PX], mk = teamMark(road, me);
  const solid = road.map(([x, y], i) => i % 5 === 4 ? [px(x, y, -24, -40, 24, 8), 60] : [px(x, y, -10, -21, 10, 6), 4]).concat(mk ? [[mk[1], 4]] : [], nodeTags(road, me).map(t => [t[1], 1.5]));
  return road.map(([x, y], i) => { const w = wide(i); if (!w) return null; let best = null;
    for (const tiny of [0, 1]) for (const dy of [0, -12, 12, -22, 22]) for (const dir of [1, -1]) {
      const gap = peerGap(mk, i === me, dir, i % 5 === 4), room = (dir > 0 ? 896 - x : x) / PX - gap - 4, full = tiny ? 36 : Math.min(w, room); if (room < (tiny ? 36 : 60)) continue;
      const box = dir > 0 ? px(x, y, gap, dy - 23, gap + full, dy + 15) : px(x, y, -gap - full, dy - 23, -gap, dy + 15), bad = solid.reduce((a, [o, k]) => a + hit(box, o) * k, 0) + Math.abs(dy) * 4 + tiny * 420 + (w - full) * (tiny ? 0 : 6);
      if (!best || bad < best.bad) best = { dir, dy, tiny, box, bad }; }
    if (best) solid.push([best.box, 3]); return best; });
}
// ป้ายผู้เล่นข้างหมุด: คนที่เล่นล่าสุด 1 คนต่อด่าน ที่เหลือเป็น +จำนวน
function peersHtml(c) {
  const from = c * CH + 1, road = ROAD[game.biome(from).id], me = game.s.stage - from, mk = teamMark(road, me), rest = (p, n) => p.n - 1 - (n === game.s.best && Member.email ? 1 : 0);
  const spots = peerSpots(road, i => { const p = peersAt(from + i)[0]; return p ? Math.min(130, 46 + [...p.name].length * 7.5 + (rest(p, from + i) > 0 ? 24 : 0)) : 0; }, me);
  return road.map(([x, y], i) => { const n = from + i, q = spots[i]; if (!q) return ''; const p = peersAt(n)[0], right = q.dir > 0, more = rest(p, n), gap = peerGap(mk, n === game.s.stage, q.dir, game.isBossStage(n)), side = ((right ? 896 - x : x) / 8.96).toFixed(2);
    return `<button class="peer ${right ? '' : 'l'} ${q.tiny ? 'tiny' : ''}" data-node="${n}" style="top:calc(${(y / 11.52).toFixed(2)}% + ${q.dy}px);${right ? 'left' : 'right'}:calc(${(100 - side).toFixed(2)}% + ${gap}px);max-width:min(130px,calc(${side}% - ${gap + 4}px))" aria-label="${esc(p.name)} เลเวล ${p.lv} ถึงด่าน ${stg(n)}${more > 0 ? ` และอีก ${more} คน` : ''}"><span class="pface"><span class="ppic">${portrait(p.icon, p.form)}</span><small>Lv.${p.lv}</small></span>${q.tiny ? '' : `<b>${esc(p.name)}</b>${more > 0 ? `<em>+${more}</em>` : ''}`}</button>`; }).join('');
}
// แถวผู้เล่น: แตะเพื่อดูทีม  rows = แถวที่วาดในหน้าต่างล่าสุด, rowsBack = วาดหน้าต่างเดิมเมื่อกดกลับ
let rows = [], rowsBack = null;
const peerList = draw => { rows = []; rowsBack = draw; }, peerAt = p => rows.push(p) - 1; // เริ่มวาดรายชื่อใหม่ / เลขแถวสำหรับ data-peer
const peerSub = p => p.arena ? p.arena.sub : 'เลเวล ' + p.lv, peerPst = p => p.arena ? p.arena.right : p.tower ? 'ชั้น ' + p.tower : 'ด่าน ' + stg(p.best);
const peerRow = (p, i, sub = peerSub(p), right = peerPst(p)) => `<button class="prow ${p.me ? 'me1' : ''}" data-peer="${peerAt(p)}">${i ? `<em>${i}</em>` : ''}${facePic(p)}<div><b>${esc(p.name)}${p.me ? ' (คุณ)' : ''}</b><small>${sub}</small></div><span class="pst">${right}</span>${ico('next')}</button>`;
// รายชื่ออันดับ ใช้ทุกหน้าอันดับ (ผู้ใช้ให้เหมือนกันหมด 2027-01-02): เห็นพอดี 10 คน ที่เหลือเลื่อนในกรอบ ความสูงแถวคิดจากกรอบใน style.css  row(p) = [บรรทัดเล็กใต้ชื่อ, ตัวเลขขวา]
const rankList = (l, by, row = () => []) => { l = l.slice(0, 50); return `<p class="note">${by} 50 คนแรก แตะชื่อเพื่อดูทีม</p><div class="rkl" style="--n:${Math.min(10, l.length)}">${l.map((p, i) => peerRow(p, i + 1, ...row(p))).join('')}</div>`; };
// ส่องรูนของฮีโร่ในทีมคนอื่น: เห็นชุด สี ดาว เลขบวก และโบนัสชุด ไม่บอกออปชัน (ผู้ใช้กำหนด 2026-12-31)
const lookHtml = u => { const l = u.runes, w = l && l.filter(Boolean), head = `<h4>รูนของ${H[u.id].name}</h4>`; if (!l) return `${head}<p class="note">ยังไม่มีข้อมูลรูน</p>`; if (!w.length) return `${head}<p class="note">ไม่ได้ใส่รูน</p>`;
  return `${head}<div class="rslots">${l.map((r, i) => r ? `<span class="rune ${r.c} s${r.star}${maxed(r)}" role="img" aria-label="${runeName(r)} ${r.star} ดาว +${r.lv}"><img class="gemr" src="assets/items/runes/${r.set}_${r.c}.png" alt=""><i>${rstar(r.star)}</i>${r.lv ? `<b>+${r.lv}</b>` : ''}</span>` : `<span class="rune ${RU.slots[i]} none" role="img" aria-label="ช่อง${RU.colors[RU.slots[i]].name} ว่าง"></span>`).join('')}</div>${game.runeSets('', w).sort((a, b) => b.on - a.on || b.n - a.n).map(setChip).join('')}`; };
let lookTeam = [];
function lookAt(i) { const u = lookTeam[i], box = $('look'); if (!u || !box) return; box.innerHTML = lookHtml(u); for (const b of dlg.querySelectorAll('[data-look]')) b.setAttribute('aria-pressed', +b.dataset.look === i); box.scrollIntoView({ block: 'nearest' }); }
// ทีมลงด่านของผู้เล่น (ทีมที่เลือกไว้ใช้ลุยด่าน ไม่ใช่ทีมดันเจี้ยน)  p.arena = { sub, right } มาจากอันดับอารีน่า: เป็นทีมตั้งรับ ไม่มีเลเวล
function peerShow(p) {
  const a = p.arena; lookTeam = p.team;
  const sc = dlg.querySelector('.paper'), y = sc.scrollTop, back = rowsBack;
  show('ทีมของผู้เล่น', `<div class="prow">${facePic(p)}<div><b>${esc(p.name)}${p.me ? ' (คุณ)' : ''}</b><small>${peerSub(p)}</small></div><span class="pst">${peerPst(p)}</span></div><h3 class="shead">${a ? 'ทีมตั้งรับ' : p.tower ? 'ทีมที่ผ่านชั้นล่าสุด' : 'ทีมลงด่าน'}</h3>
    ${p.team.length ? `<div class="pteam"><div><span class="afaces">${p.team.map((u, i) => `<span class="af"><button class="tile" data-look="${i}" aria-pressed="false" aria-label="ดูรูนของ${H[u.id].name}">${portrait(u.id, formOf(u.star))}${rim(u.id, 1)}${elem(u.id)}</button>${stars(u.star)}<small>${H[u.id].name}</small>${a ? '' : `<small>Lv.${u.lv}</small>`}</span>`).join('')}</span></div><div id="look" aria-live="polite"></div></div>` : '<p class="note">ยังไม่มีข้อมูลทีมของผู้เล่นคนนี้</p>'}<div class="go"><button class="btn gold" data-peer="back">กลับ</button></div>`);
  dlg.querySelector('.paper').scrollTop = 0; rowsBack = () => { back(); dlg.querySelector('.paper').scrollTop = y; };
}
// ---------- เพื่อน (Supabase เท่านั้น): รหัสเพื่อนใช้แทนอีเมล  รายชื่อเก็บไว้ 60 วินาที ดึงเองทุก 10 นาทีเพื่อขึ้นจุดแดงเมื่อมีคำขอ
let friends = null, friendAt = -1e9, friendWho = '', friendTry = -1e9;
const cleanFriends = o => { const l = k => (Array.isArray(o[k]) ? o[k] : []).filter(p => p && Core.palCode(p.code)).slice(0, 60).map(p => ({ ...cleanPeer(p), code: p.code })); return { code: Core.palCode(o.code) ? o.code : '', friends: l('friends'), asks: l('asks'), sent: l('sent'), more: l('more') }; };
function keepFriends(o) { friends = cleanFriends(o); friendAt = performance.now(); friendWho = Member.email; return friends; }
async function getFriends(age = PEER_MS) {
  if (friends && friendWho === Member.email && performance.now() - friendAt < age) return friends;
  const o = await Member.friend(''); return !o || o.error ? o : keepFriends(o);
}
async function friendPoll() { if (!Member.google || !Member.email || performance.now() - friendTry < 6e5) return; friendTry = performance.now(); await getFriends(); refresh(); }
const friendRow = (p, btn) => `<div class="prow frow"><button class="frp" data-peer="${peerAt(p)}" aria-label="ดูทีมของ ${esc(p.name)}"><span class="ppic">${portrait(p.icon, p.form)}</span><span><b>${esc(p.name)}</b><small>เลเวล ${p.lv} · ด่าน ${stg(p.best)}</small></span></button>${btn}</div>`;
async function friendShow(msg = '') {
  if (!Member.email) return signup('เข้าบัญชีก่อน จึงจะเพิ่มเพื่อนได้');
  if (!msg) show('เพื่อน', '<p class="note" id="frMsg">กำลังโหลด...</p>'); const f = await getFriends(msg ? Infinity : 0); if (!msg && (!dlg.open || !$('frMsg'))) return;
  if (!f || f.error) return show('เพื่อน', `<p class="note">${esc(f && f.error || 'เซิร์ฟเวอร์นี้ยังไม่มีระบบเพื่อน หรือดึงรายชื่อไม่ได้ ลองใหม่อีกครั้ง')}</p>${OK('ปิด')}`);
  const draw = (m = '') => { const y = dlg.querySelector('.friends') ? dlg.querySelector('.paper').scrollTop : 0; peerList(draw); const b = (p, ok, t, c = 'gold') => `<button class="btn ${c} fb" data-fr="${ok}:${p.code}">${t}</button>`, sec = (t, l, f) => l.length ? `<h3 class="shead">${t}</h3>${l.map(f).join('')}` : '';
    show('เพื่อน', `<div class="friends"><div class="mycode"><span>รหัสเพื่อนของคุณ<b>${friends.code}</b></span><button class="plain mini" data-act="copyCode">คัดลอก</button></div>
      <form id="friendForm" novalidate><label for="fcode" class="note">ใส่รหัสของเพื่อน</label><div><input id="fcode" maxlength="12" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="รหัส 8 ตัว"><button class="btn gold">ขอเป็นเพื่อน</button></div></form><p class="rmsg" role="status" id="frNote">${esc(m)}</p>
      ${sec(`คำขอเป็นเพื่อน ${friends.asks.length}`, friends.asks, p => friendRow(p, b(p, 'yes', 'รับ') + b(p, 'no', 'ไม่รับ', 'quiet')))}
      <h3 class="shead">เพื่อน ${friends.friends.length}/30</h3>${friends.friends.map(p => friendRow(p, b(p, 'duel', 'ประลอง', 'red') + b(p, 'del', 'ลบ', 'quiet'))).join('') || '<p class="note">ยังไม่มีเพื่อน เป็นเพื่อนกันแล้วยืมฮีโร่ของกันลงดันเจี้ยนพิเศษเป็นตัวที่ 5 และประลองกับทีมตั้งรับของกันได้ เจ้าของไม่เสียอะไร</p>'}
      ${sec('รอเพื่อนกดรับ', friends.sent, p => friendRow(p, b(p, 'no', 'ยกเลิก', 'quiet')))}
      ${sec('ผู้เล่นที่เล่นอยู่ช่วงนี้', friends.more, p => friendRow(p, b(p, 'ask', 'ขอเป็นเพื่อน')))}</div>`); dlg.querySelector('.paper').scrollTop = y; };
  draw(msg);
}
let friendBusy = false, friendDel = '';
async function friendDo(how, code) {
  if (how === 'duel') { const p = friends && friends.friends.find(p => p.code === code); if (p) arenaUI.palDuel(code, p.name); return; }
  if (friendBusy) return; const note = t => { if ($('frNote')) $('frNote').textContent = t; };
  if (how === 'del' && friendDel !== code) { friendDel = code; const b = dlg.querySelector(`[data-fr="del:${code}"]`); if (b) b.textContent = 'ยืนยันลบ'; return; } friendDel = '';
  friendBusy = true; const o = await (how === 'ask' ? Member.friend('ask', { code }) : Member.friend('set', { code, ok: how === 'yes' })); friendBusy = false;
  if (!o || o.error) return note(o && o.error || 'ติดต่อเซิร์ฟเวอร์ไม่ได้ ลองใหม่อีกครั้ง'); const was = friends ? friends.friends.length : 0; keepFriends(o); refresh();
  if (dlg.open && dlg.querySelector('.friends')) friendShow(how === 'ask' ? friends.friends.length > was ? 'เป็นเพื่อนกันแล้ว' : 'ส่งคำขอแล้ว รอเพื่อนกดรับ' : how === 'yes' ? 'เป็นเพื่อนกันแล้ว' : 'เรียบร้อยแล้ว');
}
// อันดับผู้เล่น 3 แท็บ (ผู้ใช้ให้เพิ่ม 2026-12-28)  แท็บหอคอยกับอารีน่ามีเฉพาะ Supabase
const RTAB = { stage: ['ด่าน', 'เรียงตามด่านไกลสุด', 'ยังไม่มีใครในอันดับนี้'], tower: ['หอคอย', 'เรียงตามชั้นที่ผ่าน', 'ยังไม่มีใครผ่านหอคอย มาเป็นคนแรกกัน'], arena: ['อารีน่า', 'คะแนนของสัปดาห์นี้', 'สัปดาห์นี้ยังไม่มีใครสู้ มาเป็นคนแรกกัน'] };
let rankTab = 'stage';
async function rankShow(k = 'stage') {
  if (!Member.email) return signup('เข้าบัญชีก่อน จึงจะเห็นผู้เล่นคนอื่น');
  if (!RTAB[k]) k = 'stage'; rankTab = k; const [, by, none] = RTAB[k], page = html => { show('อันดับผู้เล่น', `<div class="ranks">${Member.google ? `<div class="seg wide" role="group" aria-label="ประเภทอันดับ">${Object.keys(RTAB).map(t => `<button data-rtab="${t}" aria-pressed="${t === k}">${RTAB[t][0]}</button>`).join('')}</div>` : ''}${html}</div>`); };
  page('<p class="note" id="rankMsg">กำลังโหลด...</p>'); const l = await getPeers(k === 'stage' ? null : k); if (!dlg.open || !$('rankMsg') || rankTab !== k) return;
  const draw = () => { peerList(draw); page(l ? l.length ? rankList(l, by) : `<p class="note">${none}</p>` : `<p class="note">ดึงรายชื่อไม่ได้ ลองใหม่อีกครั้ง</p>${OK('ปิด')}`); }; draw();
}
// อันดับประจำสัปดาห์จากหน้าอารีน่าและบอสโลก: โหลดเมื่อเปิดดูเท่านั้น (ผู้ใช้ให้ลดข้อมูลที่โหลด 2027-01-02)
// since = เวลาที่หน้านั้นโหลดล่าสุด ของที่จำไว้ต้องไม่เก่ากว่านี้ เพิ่งสู้จบต้องเห็นคะแนนใหม่  o.row(p) = [บรรทัดเล็กใต้ชื่อ, ตัวเลขขวา]
async function weekRank(kind, since, title, o) {
  const page = html => show(title, `<div class="ranks">${html}${o.foot || ''}</div>`); if (!Member.judged) return page(`<p class="note">${o.guest}</p>`);
  page('<p class="note" id="wRankMsg">กำลังโหลด...</p>'); const msg = $('wRankMsg'), k = Member.email + ':' + kind; if (peers[k] && peers[k].at < since) delete peers[k];
  const l = await getPeers(kind); if (!dlg.open || $('wRankMsg') !== msg) return; // ปิดหรือเปิดหน้าอื่นไประหว่างรอ
  const draw = () => { peerList(draw); page(!l ? '<p class="note">ดึงรายชื่อไม่ได้ ลองใหม่อีกครั้ง</p>' : !l.length ? `<p class="note">${o.none}</p>` : rankList(l, o.by, o.row)); }; draw();
}
// ---------- สถิติการต่อสู้: ปุ่ม DPS ใต้สนามรบ  ตัวเลขทั้งหมดมาจาก game.meterSum()  วาดโครงครั้งเดียวแล้วอัปเดตเฉพาะตัวเลข รูปจะได้ไม่กะพริบ
let dpsOld = false, dpsIds = '', dpsK = 'o'; // dpsK = แท็บที่ดูอยู่: o ทำ i รับ h ฟื้น
const DPST = [['o', 'Dmg', 'ดาเมจที่ทำ'], ['i', 'Tank', 'ดาเมจที่รับ'], ['h', 'Heal', 'เลือดที่ฟื้น']];
const dpsRec = () => dpsOld && game.meterOld || game.meter, dpsTab = k => { dpsK = k; dpsDraw(); dpsFit(); };
function dpsShow(old = false) {
  dpsOld = old && !!game.meterOld; const m = dpsRec(), ids = Object.keys(m.who); dpsIds = ids.join();
  show('สถิติการต่อสู้', `<div class="dps"><div class="dpsh"><p><b id="dpsAt"></b> <span id="dpsEnd"></span></p><div class="seg" role="group" aria-label="เลือกรอบ"><button data-act="dpsNow" aria-pressed="${!dpsOld}">รอบนี้</button><button data-act="dpsPrev" aria-pressed="${dpsOld}" ${game.meterOld ? '' : 'disabled'}>รอบก่อน</button></div></div>
    <div class="dpss" role="group" aria-label="เลือกสถิติ">${DPST.map(([k, n, t]) => `<button class="${k}" data-act="dps_${k}"><small>${n}</small><b id="dpsS${k}"></b><small>${t}</small></button>`).join('')}</div>
    <div class="dpsr">${ids.map(id => `<div><span class="tile">${portrait(id)}${rim(id, 1)}</span><b>${H[id].name}</b><span id="dt-${id}"></span><i class="db"><i id="db-${id}"></i><i class="v" id="dv-${id}"></i></i></div>`).join('')}</div>
    <p class="dpsg" id="dpsGate"></p></div>`); dpsDraw(); dpsFit();
}
// พลังทีมรายตัว เปิดจากเลขพลังบนแถบบน (ผู้ใช้ให้เพิ่ม 2026-12-30)
function powShow() {
  const l = game.powerOf().map(r => ({ ...r, all: r.hit + r.live })).sort((a, b) => b.all - a.all), sum = l.reduce((a, r) => a + r.all, 0), top = l.length ? l[0].all : 1;
  const row = r => { const own = game.s.heroes[r.id], t = own ? 'button' : 'div'; return `<${t} class="pwi" ${own ? `data-info="${r.id}"` : ''}><span class="tile">${portrait(r.id)}${rim(r.id, 1)}</span><span class="pwd"><span class="pwn"><b>${H[r.id].name}</b><strong>${ico('battle')}${fmt(r.all)}</strong></span><i class="pwb"><i style="width:${r.hit / top * 100}%"></i><i class="v" style="width:${r.live / top * 100}%"></i></i><span class="pwt"><span>โจมตี ${fmt(r.hit)}</span><span class="v">ชีวิต ${fmt(r.live)}</span><small>${Math.round(r.all / sum * 100)}% ของทีม</small></span></span></${t}>`; };
  show('พลังทีม', l.length ? `<div class="pwr"><div class="pwl"><p class="pws">${ico('battle')}<b>${fmt(sum)}</b></p><div class="bonds">${bondList(l.map(r => r.id))}</div></div><div class="pwx">${l.map(row).join('')}</div><div class="pwh"><p><b>โจมตี</b> = ดาเมจโจมตีปกติต่อวินาที รวมคริ ตีซ้ำ และความเร็ว คูณ 8</p><p><b>ชีวิต</b> = ชีวิตสูงสุด เพิ่มตามพลังป้องกันจากรูน</p><p>รวมเลเวล ดาว รูน สมบัติ และโบนัสทีมแล้ว แต่ไม่นับอัลติ พาสซีฟ การรักษา และธาตุ ทีมที่เด่นเรื่องนี้จึงเก่งกว่าตัวเลข</p></div></div>` : '<p class="note">ยังไม่มีฮีโร่ในทีม</p>');
}
function dpsDraw() {
  if (!dlg.open || !$('dpsGate')) return; const m = dpsRec(); if (Object.keys(m.who).join() !== dpsIds) return dpsShow(dpsOld);
  const o = game.meterSum(m), g = m.gate, t = Math.max(1, o.t), bar = (id, v) => { $(id).style.transform = `scaleX(${v})`; };
  const part = { o: 'part', i: 'hurt', h: 'cure' }[dpsK], raw = { o: 'out', i: 'in', h: 'heal' }[dpsK], top = Math.max(1e-9, ...o.rows.map(r => r[raw])), box = dlg.querySelector('.dps'); box.dataset.k = dpsK;
  for (const [k] of DPST) box.querySelector(`[data-act=dps_${k}]`).setAttribute('aria-pressed', k === dpsK);
  const pb = dlg.querySelector('[data-act=dpsPrev]'); pb.disabled = !game.meterOld;
  set('dpsAt', m.dg ? m.dg.id === 'tower' ? 'หอคอยชั้น ' + m.dg.f : m.dg.id === 'maze' ? `เขาวงกต ${DATA.maze.floors[m.dg.f - 1].name}` : `${dgOf(m.dg.id).name} ${dgLv(m.dg.id, m.dg.f)}` : 'ด่าน ' + stg(m.st));
  set('dpsEnd', `สู้ ${Math.floor(o.t)} วินาที${m.end ? m.end === 'win' ? ' · ชนะ' : ' · แพ้' : m === game.meter ? '' : ' · ออกก่อนจบ'}`); set('dpsSo', fmt(o.dps) + '/วิ'); set('dpsSi', fmt(o.hurt) + '/วิ'); set('dpsSh', fmt(o.hps) + '/วิ');
  for (const r of o.rows) { bar('db-' + r.id, r[raw] / top); bar('dv-' + r.id, dpsK === 'h' ? r.leech / top : 0); html('dt-' + r.id, `<span>${fmt(r[raw] / t)}/วิ</span> <b>${Math.round(r[part] * 100)}%</b>`); }
  if (dpsK === 'i') { const v = o.rows.reduce((a, r) => a + r.block, 0); return html('dpsGate', v >= 1 ? `<span>โล่กันไว้ทั้งทีม <b>${fmt(v / t)}</b>/วิ</span>` : 'รอบนี้ไม่มีโล่กันดาเมจ'); }
  if (dpsK === 'h') return html('dpsGate', 'สีอ่อน = ดูดเลือดคืนตัวเอง เลือดเต็มแล้วไม่นับ');
  const have = o.bossDps || o.dps, ok = have >= g.dps; // เคยสู้บอสในรอบนี้แล้วใช้ค่าตอนตีบอสจริง
  html('dpsGate', `<span>${m.dg ? m.dg.id === 'tower' ? 'ศัตรูชั้นนี้' : m.dg.id === 'maze' ? 'ศัตรูห้องนี้' : 'บอสดันเจี้ยนนี้' : 'บอส ' + stg(g.st)} ${g.time < Infinity ? `ต้องทำ <b>${fmt(g.dps)}</b>/วิ` : 'สู้ได้ไม่จำกัดเวลา'}</span>${o.bossDps ? `<span>ตีบอสได้ <b>${fmt(have)}</b>/วิ</span>` : ''}${o.t < 2 || g.time === Infinity ? '' : `<em class="${ok ? 'ok' : 'no'}">${ok ? 'พอ' : 'ยังไม่พอ'}</em>`}${o.tap ? `<span>แตะช่วยตี ${fmt(o.tap)}/วิ</span>` : ''}`);
}
// แตะหมุด: ดูศัตรูและรางวัลก่อนไป
function nodeInfo(n) {
  const s = game.s, b = game.biome(n), sc = Core.sceneOf(n), boss = game.isBossStage(n), lock = n > s.best, now = n === s.stage, el = DATA.monEl[b.boss]; peerList(() => nodeInfo(n));
  show('ด่าน ' + stg(n), `<div class="ndi"><div class="ndv" style="background-image:${['mid', 'hill', 'far', 'sky'].map(l => `url(assets/world/stages/${sc.id}_${l}.png)`).join()}"><b>${sc.name}</b></div>
    <table><tbody><tr><td>ศัตรู</td><td>${foes({ mons: b.mons, heroes: [] })}</td></tr>${boss ? `<tr><td>บอส</td><td>${b.bossName}</td></tr><tr><td>ธาตุบอส</td><td>${EL[el].name} (${loses(el) ? `แพ้ธาตุ${EL[loses(el)].name}` : 'ไม่แพ้ธาตุไหน'})&nbsp; <span class="foes">${elk(el)}</span></td></tr>` : ''}<tr><td>รางวัลผ่านครั้งแรก</td><td>${n < s.best ? 'รับแล้ว' : `<i class="gem"></i> ${boss ? DATA.gemBoss : DATA.gemStage}${n % DATA.perBiome === 0 && game.clearTicket(n / DATA.perBiome) ? ` + ${ico('ticket')} ตั๋วสุ่ม ${game.clearTicket(n / DATA.perBiome)} ใบ` : ''}`}</td></tr></tbody></table>
    ${peersAt(n).length ? `<div class="plist"><h3 class="shead">ผู้เล่นที่ถึงด่านนี้</h3>${peersAt(n).map(p => peerRow(p)).join('')}</div>` : ''}
    ${n < s.best && !now ? '<p class="note">ด่านที่ผ่านแล้ว ทีมจะวนสู้เก็บทองที่นี่จนกว่าจะกดลุยด่านต่อ</p>' : ''}${game.dg && !lock && !now ? `<p class="note warnt">กำลังสู้ใน${game.dg.id === 'tower' ? 'หอคอย' : 'ดันเจี้ยน'} ถ้าไปด่านนี้ รอบที่สู้อยู่จะจบโดยไม่ได้รางวัล${game.dg.id === 'tower' ? '' : ' แต่ไม่เสียกุญแจ'}</p>` : ''}
    <button class="btn ${lock || now ? 'quiet' : 'gold'}" data-stage="${n}" ${lock || now ? 'disabled' : ''}>${lock ? `ผ่านด่าน ${stg(n - 1)} ก่อน` : now ? 'กำลังสู้ด่านนี้' : 'ไปด่านนี้'}</button></div>`);
}

// มือถือแนวนอน (หน้าตาอยู่ใน land.css): ฉากเต็มความกว้างจอ ให้เห็นสูงราว 360 หน่วย (ผู้ใช้ให้ถอยกล้องจาก 250 เพราะฉากดูรก) ถ้าจอกว้างเกินก็เห็นฉากกว้างขึ้นแทน  คืน [ฟ้าที่ต่อเพิ่ม, ความกว้างฉาก, จำนวนพิกเซลจอต่อ 1 หน่วย]
const land = matchMedia('(max-height:540px) and (orientation:landscape)');
// iPhone หมุนจอแล้วหน้าเลื่อนค้าง: ดึงกลับบนสุด ยกเว้นตอนพิมพ์อยู่ (คีย์บอร์ดเลื่อนหน้าเอง) คู่กับ #app แบบ fixed ใน style.css
const unscroll = () => { if (!/^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName)) scrollTo(0, 0); };
for (const e of ['resize', 'orientationchange']) addEventListener(e, () => { for (const t of [0, 300, 1000]) setTimeout(unscroll, t); });
const wide = (w, h, tall = 360) => { const z = Math.max(w / 960, Math.min(w / 540, h / tall)); // tall = ความสูงฉากที่อยากเห็น มาก = กล้องไกล
  return [Math.max(0, Math.ceil(h / z) - 270), Math.ceil(w / z), z]; };
let ribFit = true; // จอเตี้ยมากไม่มีป้ายปุ่มข้างสนามรบ หน้าแผนที่จึงยังต้องมีแถบสลับไปดันเจี้ยน หอคอย บอสโลก อารีน่า
// ปรับ canvas ให้เต็มสนามรบ ส่วนที่สูงเกินฉากเดิมจะเป็นท้องฟ้า
function fit() {
  const f = $('field'), w = f.clientWidth, h = f.clientHeight; if (!w || !h) return; $('firstPack').classList.toggle('up', w >= 480); view.land = land.matches;
  if (land.matches) {
    const [top, W, z] = wide(w, h); ribFit = true; $('battle').className = game.dg ? 'norib' : ''; view.resize(top, W); view.hud = 270 - h / z + 66 / z - 10; // แถบบอสอยู่ใต้ป้ายชื่อด่าน
    $('cv').style.width = W * z + 'px'; $('cv').style.height = (270 + top) * z + 'px'; f.style.setProperty('--px', z + 'px'); return;
  }
  // ป้ายปุ่มสองข้าง (.rib) ซ่อนในดันเจี้ยนและจอเตี้ย
  ribFit = h - w * 212 / 480 >= 170; const rib = !game.dg && ribFit; $('battle').classList.toggle('norib', !rib);
  const cw = Math.min(w, h * 480 / 330), top = Math.max(60, Math.min(420, Math.ceil(h / cw * 480) - 270));
  view.hud = rib ? Math.max(0, (160 - h) / (cw / 480) + 262) : 0; // แถบบอสอยู่ใต้ปุ่มลุยด่านเสมอ
  view.resize(top); $('cv').style.width = cw + 'px'; $('cv').style.height = cw / 480 * (270 + top) + 'px'; f.style.setProperty('--px', cw / 480 + 'px');
  // ปุ่มออโต้กับความเร็ว: สูงพอ = ซ้อนกันใต้ป้ายขวา, ไม่พอ = วางข้างกันเหนือฉาก, จอเล็กที่จะทับป้าย (tight) = ซ่อนร้านค้า (กดที่เพชรด้านบนได้) แล้ววางแทนที่
  const B = $('battle'), sky = h - cw / 480 * 262; B.classList.remove('tight'); const ribH = rib ? document.querySelector('.rib.r').offsetHeight : 100, tight = rib && sky < ribH + 70; B.classList.toggle('tight', tight); const shut = rib && ribIsShut('r') && !tight; B.classList.toggle('stack', shut || !tight && sky >= ribH + 130);
  const lift = tight ? h - document.querySelector('.rib.r').offsetHeight - 118 : Math.min(cw / 480 * 262, h - 165); B.style.setProperty('--lift', lift + 'px');
  // หุบเมนูขวาแล้ว: ปุ่มออโต้กับความเร็วเลื่อนขึ้นไปต่อท้ายป้ายเมนู (ผู้ใช้กำหนด 2026-12-30)
  const gap = shut ? B.querySelector('.actions button').getBoundingClientRect().top - document.querySelector('.rib.r').getBoundingClientRect().bottom - 4 : 0; if (gap) B.style.setProperty('--lift', lift + gap + 'px');
}
new ResizeObserver(() => { const c = $('cv'), was = c.width + 'x' + c.height; fit(); if (started && tab === 'battle' && was !== c.width + 'x' + c.height) view.draw(0); }).observe($('field')); // ผ้าใบว่างเมื่อเปลี่ยนขนาด วาดซ้ำทันที ไม่งั้นฉากดับ 1 เฟรมกลางการต่อสู้
 land.addEventListener('change', () => { if (tab !== 'battle') redraw(); });

// แถบคลื่นใต้ชื่อด่าน: ผ่านแล้ว = ถูกทอง กำลังสู้ = ดาบไขว้ ยังไม่ถึง = ตัวเลข คลื่นบอส = หน้าบอส  เส้นเชื่อมเต็มขึ้นตามเลือดศัตรูที่ลดไป
function drawWaves() {
  const mz = !!game.dg && game.dg.id === 'maze', solo = !!game.dg && game.dg.id === 'tower' || mz && !game.place().calm, N = solo ? 1 : mz ? 2 : DATA.wavesPerStage, w = solo ? 0 : Math.min(game.wave - (mz ? 1 : 0), N - 1), b = game.isBossStage() ? game.biome() : null;
  html('waves', Array.from({ length: N }, (_, i) => { const boss = b && i === N - 1;
    return `${i ? `<s><u ${i - 1 === w ? 'id="wvBar"' : ''} class="${i <= w ? 'full' : ''}"></u></s>` : ''}<i class="${i < w ? 'done' : i === w ? 'now' : ''} ${boss ? 'boss' : ''}">${boss && !b.heroes ? `<img src="assets/enemies/boss_faces/${b.boss}.png" alt="">` : i < w ? '<b></b>' : i === w || boss ? ico('battle') : i + 1}</i>`; }).join(''));
  const e = $('waves'), t = solo ? 'สู้บอสทันที' : `คลื่นที่ ${w + 1} จาก ${N}${b ? ' มีบอส' : ''}`; if (e.getAttribute('aria-label') !== t) e.setAttribute('aria-label', t);
  const u = $('wvBar'), l = game.mons, max = l.reduce((a, m) => a + m.max, 0); if (u) u.style.transform = `scaleX(${max ? 1 - l.reduce((a, m) => a + Math.max(0, m.hp), 0) / max : 0})`;
}
const set = (id, v) => { const e = $(id); if (e && e.textContent !== v) e.textContent = v; };
const html = (id, v) => { const e = $(id); if (e && e._h !== v) { e._h = v; e.innerHTML = v; } };
// ---------- รูปโปรไฟล์: เก็บใน s.icon ใช้ภาพร่างปัจจุบันของฮีโร่ตัวนั้น
const FACE = { heracles: [.575, .1, 1.5], heracles_purple: [.54, .105, 1.5], heracles_red: [.6, .12, 1.5], theia: [.505, .158, 1.5], theia_purple: [.521, .21, 1.5], theia_red: [.53, .23, 1.5], hades: [.46, .16, 1.5], hades_purple: [.46, .17, 1.5], hades_red: [.54, .2, 1.5], atlas: [.53, .125, 1.5], atlas_purple: [.5, .12, 1.5], atlas_red: [.475, .145, 1.5], dionysus: [.525, .115, 1.5], dionysus_purple: [.54, .125, 1.5], dionysus_red: [.565, .12, 1.5], medea: [.49, .105, 1.5], medea_purple: [.468, .13, 1.5], medea_red: [.563, .155, 1.5], prometheus: [.52, .105, 1.5], prometheus_purple: [.54, .105, 1.5], prometheus_red: [.478, .155, 1.5], achilles: [.64, .145, 1.5], achilles_purple: [.567, .1, 1.5], achilles_red: [.505, .165, 1.5], artemis: [.523, .185, 1.5], artemis_purple: [.505, .16, 1.5], artemis_red: [.527, .195, 1.5], glaucus: [.49, .15, 1.4], glaucus_purple: [.49, .1, 1.45], glaucus_red: [.5, .27, 1.8], asteria: [.51, .12, 1.45], asteria_purple: [.49, .125, 1.45], asteria_red: [.51, .26, 1.7], elf_fire: [.5, .52, .6], elf_water: [.5, .5, .62], elf_leaf: [.5, .52, .6], elf_moon: [.5, .5, .62], eos: [.51, .13, 1.45], eos_purple: [.51, .21, 1.45], eos_red: [.51, .29, 1.7], proteus: [.455, .1, 1.45], proteus_purple: [.49, .1, 1.45], proteus_red: [.5, .25, 1.8], atalanta: [.59, .2, 1.4], atalanta_purple: [.59, .22, 1.4], atalanta_red: [.52, .32, 1.7], orion: [.51, .2, 1.3], orion_purple: [.46, .23, 1.35], orion_red: [.51, .32, 1.45], circe: [.51, .2, 1.3], circe_purple: [.5, .22, 1.3], circe_red: [.51, .31, 1.45], suriyan: [.46, .35], tharawadi: [.5, .28], tharawadi_red: [.51, .2, 1.8], chandra: [.46, .28], phana: [.48, .27], phana_red: [.495, .235, 1.5], suriyan_form: [.46, .27], chandra_form: [.53, .27], pan: [.49, .21], chloris: [.54, .26], pan_form: [.47, .2], chloris_form: [.5, .26], chloris_red: [.59, .26], thetis: [.53, .22], thetis_form: [.52, .23], nyx: [.52, .28], nyx_form: [.53, .29], hephaestus: [.52, .26], hephaestus_form: [.5, .26], selene: [.51, .22], selene_form: [.5, .27], triton: [.46, .21], hestia: [.52, .24], triton_form: [.46, .22], hestia_form: [.48, .22], lycaon: [.48, .23], lycaon_form: [.49, .21], hypnos: [.45, .19], hypnos_form: [.48, .19], hypnos_red: [.42, .19] };
const faceAt = (id, f) => f && (FACE[id + '_' + f] || FACE[id + '_form']) || FACE[id] || [.5, .28];
const portrait = (id, f = game.form(id)) => { const [x, y, z = 1] = faceAt(id, f); return `<span class="pf ${ELEM[id]}" style="--fx:${x};--fy:${y};--fz:${z}">${pic(id, f)}</span>`; };
// แถบภาพตัวละครพุ่งเข้ามาตอนใช้อัลติ
// คัตซีนอัลติ (ผู้ใช้ให้เพิ่ม 2027-01-02): ชื่อฮีโร่กับชื่อท่าบนฉากดำ (ฉากดำกับตัวที่เด่นวาดใน stage ของ ult.js) เป็นแถบเล็กมีหน้าตัวละคร ชิดซ้าย (ผู้ใช้กำหนด) ปล่อยพร้อมกันหลายคน = เรียงแถบลงมา  ปุ่มอยู่ในสนามรบ จำในเครื่องไม่อยู่ในเซฟ
const CUTKEY = 'indiz-idle-cutscene'; View.cut = true; try { View.cut = localStorage.getItem(CUTKEY) !== '0'; } catch (e) { /* ใช้แบบเปิด */ }
function cutScene(e) {
  const box = $('cutin'), d = document.createElement('div'), s = Math.max(.95, View.cutLife(e) / anim()); for (const o of [...box.children]) if (!o.matches('.cs') || o.dataset.id === e.id) o.remove();
  d.className = `cs cut ${ELEM[e.id]}${e.awake ? ' awake' : ''}`; d.dataset.id = e.id; d.style.cssText = `--s:${s}s`; d.innerHTML = `${portrait(e.id)}<span><small>${e.awake ? '<i>อเวค</i> ' : ''}${H[e.id].name}</small><b>${e.name}</b></span>`;
  box.append(d); setTimeout(() => { d.remove(); cutPlace(); }, s * 1000); cutPlace();
}
// ที่วางแถบ: เมนู ป้ายด่าน ปุ่มลุยด่านไม่หรี่ตอนคัตซีน (ผู้ใช้กำหนด 2027-01-02) แถบจึงต้องหลบเอง และห้ามทับปุ่มออโต้กับความเร็ว
// จอตั้ง: ต่อจากเมนูซ้ายถ้าเมนูยาวลงมาถึง  จอนอน: ใต้แถบภารกิจ ขวามือของปุ่ม DPS  จอเตี้ยมากที่ไม่มีที่ว่างจริงๆ ซ่อนเฉพาะป้ายที่โดนทับ (.under)
function cutPlace() {
  const box = $('cutin'), at = box.offsetParent.getBoundingClientRect(), R = e => e && e.getBoundingClientRect(), on = e => e && R(e).height > 0, rows = [...box.children].filter(e => e.matches('.cs')), set = (k, v) => box.style.setProperty(k, v + 'px');
  const tops = [document.querySelector('.stagebar'), $('push')]; for (const e of tops) e.classList.remove('under'); if (!rows.length) return; set('--cy', 0);
  if (land.matches) {
    const g = $('guide'), l = Math.max(...[$('dps'), document.querySelector('.rib.l')].filter(on).map(e => R(e).right)) + 6, r = Math.min(...[$('firstPack'), $('fest'), document.querySelector('.rib.r')].filter(on).map(e => R(e).left), at.right) - 6;
    set('--cl', l - at.left); set('--ct', (on(g) ? R(g).bottom : R(document.querySelector('.stagebar')).bottom) - at.top + 4); set('--cx', 0); return set('--cw', Math.max(150, Math.min(250, r - l)));
  }
  const x = Math.min(...[...document.querySelectorAll('.actions button')].map(b => R(b).left)) - at.left, rib = document.querySelector('.rib.l'), top = () => R(rows[0]).top, l = on(rib) && R(rib).bottom > top() ? R(rib).right - at.left + 3 : 0;
  set('--cx', l); set('--cw', Math.max(150, Math.min(270, x - 10 - l)));
  set('--cy', Math.max(0, Math.min(22, R($('push')).bottom + 2 - top()))); for (const e of tops) e.classList.toggle('under', on(e) && R(e).bottom > top() + 3);
}
function cutReady() {
  $('cut').setAttribute('aria-pressed', View.cut);
}
function cutSet() { // ไม่แตะระดับเอฟเฟกต์สกิล (ผู้ใช้ให้แยกกัน 2027-01-02)
  View.cut = !View.cut; toast(View.cut ? 'คัตซีน เปิด' : 'คัตซีน ปิด'); try { localStorage.setItem(CUTKEY, +View.cut); } catch (e) { /* จำได้เฉพาะรอบนี้ */ } $('cutin').innerHTML = ''; cutPlace(); view.cuts = []; cutReady();
}
let cutT; const cutin = e => {
  if (View.cut) return cutScene(e);
  if (View.level < 2) return view.popup(e.x, 78 + (e.y || 0), e.name, '#ffe07a', 13); // เอฟเฟกต์กลางและต่ำ: บอกแค่ชื่อท่าเหนือหัว
  clearTimeout(cutT); $('cutin').innerHTML = `<div class="cut ${ELEM[e.id]}${e.awake ? ' awake' : ''}">${portrait(e.id)}<span><small>${e.awake ? '<i>อเวค</i> ' : ''}${H[e.id].name}</small><b>${e.name}</b></span></div>`; cutT = setTimeout(() => { $('cutin').innerHTML = ''; }, 1150);
};
// ไอคอนและคำอธิบายสกิลตามร่าง: อเวคแล้วใช้ไอคอนแดงทองและชื่อท่าใหม่ ยังไม่อเวคโชว์ของใหม่ให้เห็นก่อน
const skImg = (id, k, on = !!game.s.heroes[id] && game.awake(id)) => `assets/skills/${id}_${k}${on ? '_red' : ''}.png`;
const skAw = (id, k, lock = true) => { const a = H[id].skills[k].awake; return game.s.heroes[id] && game.awake(id) ? `อเวค: ${a.text}` : `<img class="awi" src="${skImg(id, k, true)}" alt=""><b class="awn">${a.name}</b> อเวค: ${a.text}${lock ? ' (ปลดล็อกที่ดาวแดง 1)' : ''}`; };
// โบนัสสกิลตามดาวม่วงและแดง (Core.skillUps): ได้แล้วสว่าง ยังไม่ถึงจาง
const upTag = u => `<i class="ut ${u.tier}">${DATA.starTiers.find(t => t.id === u.tier).name.replace('ดาว', '')} ${u.n}</i>`;
const skUps = (id, k) => { const s = (game.s.heroes[id] || {}).star || 0; return `<span class="ups">${Core.skillUps(id).filter(u => u.kind === k).map(u => `<span class="${s >= u.star ? 'on' : ''}">${upTag(u)}${u.text}</span>`).join('')}</span>`; };
// ดาวดวงนี้ทำให้สกิลไหนแรงขึ้น (ว่าง = ไม่มี)
const upAt = (id, star) => Core.skillUps(id).filter(u => u.star === star).map(u => `<span class="upat"><img src="${skImg(id, u.kind)}" alt=""><span><b>${game.sk(id, u.kind).name}</b> ${u.text}</span></span>`).join('');
const iconId = () => game.s.heroes[game.s.icon] ? game.s.icon : Object.keys(game.s.heroes).find(id => !H[id].elf) || GUIDE;
const friendBtn = () => { const n = friends && friendWho === Member.email ? friends.asks.length : 0; return Member.google ? `<button class="btn blue frbtn" data-act="friends">เพื่อน${n ? `<small>มีคำขอ ${n} คน</small>` : ''}</button>` : ''; };
// กรอบรูปโปรไฟล์ของสิทธิ์พรีเมียม (vip) และพรีเมียม+ (plus) ภาพ vip_*.webp จาก sprites/ui/make_vip.py  เลือกแล้วจำใน s.frame
const FRAMES = [['', 'ไม่ใส่กรอบ'], ['vip', 'VIP'], ['plus', 'VIP+'], ...Object.entries(DATA.frames).map(([k, f]) => [k, f.name])], vfr = k => k ? `<i class="vfr v-${k}"></i>` : '';
const facePic = p => { const k = p.me ? game.frame() : p.frame; return `<span class="ppic ${k ? 'framed' : ''}">${portrait(p.icon, p.form)}${vfr(k)}</span>`; }; // รูปในแถวผู้เล่น ของเราใช้กรอบล่าสุดในเครื่อง
const frameRow = () => `<h3 class="shead">กรอบรูป</h3><div class="picks frames">${FRAMES.map(([k, n]) => { const ok = game.frameOk(k), on = ok && game.frame() === k; return `<button data-frame="${k}" aria-pressed="${on}"><span class="fpic ${ok ? '' : 'off'}">${portrait(iconId())}${vfr(k)}${ok ? '' : ico('lock')}</span>${n}<small>${on ? 'ใช้อยู่' : ok ? 'เลือก' : DATA.frames[k] ? DATA.frames[k].from : k === 'plus' ? 'ต้องมีพรีเมียม+' : 'ต้องมีพรีเมียม'}</small></button>`; }).join('')}</div><h3 class="shead">รูปโปรไฟล์</h3>`;
const pickIcon = () => show('โปรไฟล์', `<div class="namerow"><b>${esc(game.s.name || NONAME)}</b><button class="plain mini" data-act="rename">เปลี่ยนชื่อ</button></div>${friendBtn()}${frameRow()}<div class="picks">${[...Object.keys(H), ...URS.filter(id => game.s.heroes[id]), ...ELVES].map(id => { const own = !!game.s.heroes[id], on = own && id === iconId(); return `<button data-icon="${id}" aria-pressed="${on}" ${own ? '' : 'disabled'}><div class="tile">${portrait(id)}</div>${H[id].name}<small>${on ? 'ใช้อยู่' : own ? 'เลือก' : 'ยังไม่มี'}</small></button>`; }).join('')}</div><p class="note">เลือกได้จากฮีโร่ที่มี รูปจะเปลี่ยนตามร่างดาวของฮีโร่</p>`);
let bestSeen = 0, dgSeen = null;
function drawExp() {
  const e = game.playerExp(), b = $('exp'); set('plv', String(e.lv)); set('expName', game.s.name); set('expText', `เลเวล ${e.lv} · EXP ${fmt(e.now)}/${fmt(e.need)}`);
  $('expBar').style.transform = `scaleX(${e.now / e.need})`; b.setAttribute('aria-valuemax', e.need); b.setAttribute('aria-valuenow', e.now);
}
function refresh() {
  const s = game.s; if (drawn !== s.team.join()) drawSkills(); set('gold', fmt(s.gold)); set('gems', fmt(s.gems)); set('pow', fmt(game.power())); html('avatarPic', portrait(iconId()) + vfr(game.frame())); $('avatar').classList.toggle('framed', !!game.frame()); drawExp();
  const dg = game.dg; if (dgSeen !== !!dg) { dgSeen = !!dg; fit(); }
  set('stageName', dg ? dg.id === 'tower' ? 'ชั้น ' + dg.f : dg.id === 'maze' ? `ชั้น ${(dg.fl || 0) + 1} ห้อง ${dg.row + 1}` : game.place().name : 'ด่าน ' + stg(s.stage)); set('biome', dg ? dg.id === 'tower' || dg.id === 'maze' ? game.place().bossName : `${DNAME[game.dgType(dg.id)]} ${dgLv(dg.id, dg.f)}` : Core.sceneOf(s.stage).name);
  drawWaves();
  $('prev').disabled = !!dg || s.stage <= 1; $('next').disabled = !!dg || s.stage >= s.best;
  cutReady(); $('auto').setAttribute('aria-pressed', s.auto); set('autoText', s.auto ? 'ออโต้ เปิด' : 'ออโต้ ปิด'); $('speed').setAttribute('aria-pressed', game.pace() > 1); $('speed').classList.toggle('x3', game.pace() > 2); set('speedText', 'เร็ว x' + game.pace());
  // ข้อความบนปุ่มบอกสถานะตอนนี้ บรรทัดล่างบอกว่าแตะแล้วเกิดอะไร
  set('pushText', dg ? dg.id === 'tower' ? 'ออกจากหอคอย' : dg.id === 'maze' ? 'ออกจากห้อง' : 'ออกจากดัน' : s.push ? 'กำลังลุยด่าน' : 'วนด่านเดิม'); set('pushSub', dg ? '' : s.push ? 'แตะเพื่อหยุด' : 'แตะเพื่อลุยต่อ'); const pc = dg ? 'leave' : s.push ? 'on' : 'off'; if (!$('push').classList.contains(pc)) $('push').className = pc;
  set('rate', fmt(s.rate || game.killGold() / 3)); set('dpsN', fmt(game.meterSum(game.meter.t < 3 && game.meterOld || game.meter).dps)); dpsDraw();
  const left = (DATA.bossEvery - s.stage % DATA.bossEvery) % DATA.bossEvery;
  html('goal', dg && dg.id === 'maze' ? 'เลือดที่เหลือติดตัวไปห้องต่อไป' : dg && dg.id === 'tower' ? `ชนะแล้วรับ <span class="pr">${prizeRow(game.prize(game.place().prize))}</span>` : dg && SOUL[dg.id] ? `ชนะแล้วมีโอกาสได้${H[SOUL[dg.id].hero].name}` : dg ? `ชนะบอสรับ${DG[dg.id].gold ? 'ทอง' : DG[dg.id].mat ? dropName(dg.id) : 'รูน'}` : s.stage < s.best ? 'ผ่านด่านนี้แล้ว' : goalRow(s.stage, left));
  const ids = Object.keys(s.heroes);
  $('openShop').classList.toggle('dot', game.canDaily(calDay()));
  $('openQuest').classList.toggle('dot', game.canCheck(today()) || game.festReady() || Object.values(game.deeds(today())).some(Boolean)); const mn = game.mails().length; $('openMail').classList.toggle('dot', mn > 0); $('openMail').setAttribute('aria-label', mn ? `กล่องจดหมาย ${mn} ฉบับ` : 'กล่องจดหมาย');
  questTick(); runeTick(); if ($('lvg')) html('lvg', sgBox(hid));
  const soulOn = game.dungeonOpen() && game.soulList().some(id => game.soulLeft(id) > 0), full = t => game.dungeonOpen() && (t === 'gold' ? game.keys(t) > 0 : game.keys(t) >= game.keyMax(t));
  $('ribGold').classList.toggle('dot', full('gold')); $('ribRank').hidden = !(Member.open || Member.email); { const ask = !!friends && friendWho === Member.email && friends.asks.length > 0; $('ribPal').classList.toggle('dot', ask); if ($('ribPal').hidden === !!Member.google) { $('ribPal').hidden = !Member.google; fit(); } } $('ribRune').classList.toggle('dot', soulOn || full('rune')); $('ribMat').classList.toggle('dot', full('mat'));
  for (const [t, k] of Object.entries(DTYPE)) { const b = $('seg-' + t); if (b) b.classList.toggle('dot', full(k)); set('fk-' + k, `${game.keys(k)}/${game.keyMax(k)}`); }
  if ($('seg-dgall')) $('seg-dgall').classList.toggle('dot', soulOn || full('rune') || full('mat') || full('gold'));
  if (DTYPE[tab]) { const k = DTYPE[tab], wait = game.keyWait(k); set('keyN', `${game.keys(k)}/${game.keyMax(k)}`); set('keyT', wait ? `เต็มใน ${wait >= 3600 ? `${Math.floor(wait / 3600)}:${String(Math.floor(wait % 3600 / 60)).padStart(2, '0')} ชม.` : Math.ceil(wait / 60) + ' นาที'}` : 'เต็มแล้ว'); }
  arenaUI.weekly(); const ar = game.arenaOpen() && game.arenaLeft() >= DATA.arena.cap; if (tab === 'arena') arenaUI.tick(); $('ribArena').classList.toggle('dot', ar); raidUI.weekly(); const rd = game.raidOpen() && (game.raidLeft() > 0 || game.raidReady() > 0); $('ribRaid').classList.toggle('dot', rd); mazeUI.weekly(); const mzd = game.mazeReady() && (game.mazeDue() > 0 || !game.s.maze.run && game.mazeLeft() >= DATA.maze.runs); $('ribMaze').classList.toggle('dot', mzd); if ($('seg-maze')) $('seg-maze').classList.toggle('dot', mzd); if ($('ribMaze').hidden === game.mazeOpen()) { $('ribMaze').hidden = !game.mazeOpen(); fit(); } $('ribTog').classList.toggle('dot', soulOn || ar || rd || mzd || full('rune') || full('mat') || full('gold')); if ($('seg-arena')) $('seg-arena').classList.toggle('dot', ar); if ($('seg-raid')) $('seg-raid').classList.toggle('dot', rd);
  drawGuide();
  $('t-gacha').classList.toggle('dot', ['free', 'ticket'].includes(game.canPull(1, today())) || game.mileReady());
  $('firstPack').hidden = Pay.mode === 'off' || !DATA.shop.some(p => p.star && game.canBuy(p.id)); // ไอคอนแพ็กเฮลิออส: มีแพ็กที่ซื้อได้ตอนนี้เท่านั้นจึงขึ้น
  $('t-heroes').classList.toggle('dot', s.team.some(id => !game.isAlly(id) && (game.cost(id, Math.min(10, game.lvRoom(id) || 1)) <= s.gold || game.capCost(id)?.ok)) || ids.some(id => game.starReady(id))); $('ribBook').classList.toggle('dot', game.bookReady().length > 0); $('ribTogR').classList.toggle('dot', ['openQuest', 'openMail', 'ribPal', 'ribBook'].some(k => $(k).classList.contains('dot')));
  { const f = game.festBox(), hot = !!f && !game.noHero(); $('fest').hidden = !hot; if (hot) { set('festN', fmt(f.coin)); $('fest').classList.toggle('dot', game.festReady()); festTick(); } $('ribSack').classList.toggle('dot', Object.values(game.s.boxes).some(Boolean)); view.scene.party = game.festAt().open ? View.level : 0; }
  if (tab === 'hero') { $('subForm').classList.toggle('dot', game.starReady(hid));}
  for (const id of ids) {
    set('tl-' + id, String(s.heroes[id].lv)); set('lv-' + id, tab === 'hero' ? `เลเวล ${s.heroes[id].lv}${game.lvCap(id) < Infinity ? '/' + game.lvCap(id) : ''}` : s.heroes[id].lv);
    const us = $('us-' + id); if (us) us.hidden = !game.starReady(id);
    const n = need(id), c = game.cost(id, n), b = $('up-' + id); if (!b) continue;
    if (!game.lvRoom(id)) { const elf = H[id].elf; html('up-' + id, elf ? `เลเวลเต็ม<small>${tab === 'heroes' ? 'ใช้อัพดาว' : 'ภูตธาตุมีไว้ใส่ช่องอัพดาว'}</small>` : game.capFull(id) ? (tab === 'heroes' ? 'อัพดาว<small>เลเวลตัน</small>' : `อัพ${capNext(id)}<small>ปลดเลเวลสุดแล้ว</small>`) : tab === 'heroes' ? 'ปลด<small>เลเวลตัน</small>' : 'ปลดขีดจำกัด<small>ถึงเพดานเลเวลแล้ว</small>'); b.disabled = !!elf; continue; }
    html('up-' + id, `${tab === 'heroes' ? '+' + n : `เพิ่ม ${n} เลเวล`}<small><i class="coin"></i> ${fmt(c)}</small>`); b.disabled = c > s.gold;
  }
  if ($('capBox')) html('capBox', capBody($('capBox').dataset.id));
  $('t-relics').classList.toggle('dot', Object.keys(R).some(id => game.relicOpen(id) && game.relicLeft(id) && game.relicCost(id) <= s.gold));
  // สมบัติที่เพิ่งปลดล็อก (รอบแรกหลังเปิดเกมหรือเปลี่ยนเซฟแค่จำไว้ ไม่แจ้ง)
  const open = Object.keys(R).filter(id => game.relicOpen(id)), fresh = openSeen.g === game ? open.filter(id => !openSeen.l.includes(id)) : [];
  openSeen = { g: game, l: open };
  if (fresh.length) { toast(`ปลดล็อกสมบัติใหม่: ${fresh.map(id => R[id].name).join(', ')}`); if (tab === 'relics') redraw(); }
  if (tab === 'relics' && $('rlt')) {
    for (const id in R) { if (!game.relicOpen(id)) continue; const left = game.relicLeft(id); html('rn-' + id, left ? `Lv.${s.relics[id] || 0}` : 'เต็ม'); $('rs-' + id).classList.toggle('max', !left); $('rs-' + id).classList.toggle('can', !!left && game.relicCost(id) <= s.gold); }
    html('rlt', relSum().map(([k, v], i) => `<div class="${RELSUM[i][0]}${RELSUM[i][1].includes(relPick()) ? ' on' : ''}${/[1-9]/.test(v) ? '' : ' nil'}"><small>${RELSUM[i][0] === 'gold' ? '<i class="coin"></i>' : ico(RELSUM[i][0])}${k}</small><b>${v}</b></div>`).join(''));
    const id = relPick(), r = R[id], open = game.relicOpen(id), lv = open ? s.relics[id] || 0 : Math.min(game.topLv(), r.need), top = open ? r.max : r.need; $('rb').style.width = Math.min(100, lv / top * 100) + '%'; html('rbt', `${lv}/${top}`);
    if (open) { const left = game.relicLeft(id), c = left ? game.relicCost(id) : 0, b = $('rup'); html('rv', `${relVal(r, lv)}${left ? ` <i>→</i> <b>${relVal(r, lv + 1)}</b>` : ''}`);
      html('rup', left ? `อัปเลเวล<small><i class="coin"></i> ${fmt(c)}</small>` : 'เต็มแล้ว'); b.disabled = !left || c > s.gold; html('rhint', !left ? 'เลเวลสูงสุดแล้ว' : c > s.gold ? `ทองขาดอีก ${fmt(c - s.gold)}` : 'กดค้างเพื่ออัปรัว'); }
  }
  if (tab === 'hero') html('d-st', statRows(hid));
  if (tab === 'map' && bestSeen !== s.best * 1e6 + s.stage) { const first = !bestSeen; bestSeen = s.best * 1e6 + s.stage; if (!first) redraw(); }
  if (tab === 'gacha') {
    const free = game.canPull(1, today()) === 'free', first = game.noHero(), cb = DATA.banners[game.s.banner]; if ($('gleft') && cb.stop) set('gleft', banLeft(cb)); if (!game.bannerOn(game.s.banner) && !document.querySelector('.pulls').hidden) return redraw(); // ตู้ปิดระหว่างเปิดหน้านี้อยู่
    html('p1', first && free ? 'อัญเชิญครั้งแรก<small>ฟรี ได้ SSR แน่นอน</small>' : free ? 'อัญเชิญ 1 ครั้ง<small>ฟรีวันนี้</small>' : `อัญเชิญ 1 ครั้ง${pullPay(1)}`);
    html('p10', `อัญเชิญ 10 ครั้ง${pullPay(10)}`); html('tkT', `${ico('ticket')} ตั๋วสุ่ม <b>${fmt(game.s.ticket)}</b> ใบ`); $('tkT').hidden = !game.s.ticket;
    $('p1').disabled = !game.canPull(1, today()); $('p10').disabled = !game.canPull(10);
    const left = game.pityLeft(); html('pityT', first ? 'อัญเชิญฮีโร่คนแรกของคุณ' : left ? `ได้ฮีโร่ใหม่ <u>ทุกระดับ</u> แน่นอนใน <b>${left}</b> ครั้ง${freshNote()}` : `มีครบทุกตัว${DATA.banners[game.s.banner].up ? 'ในตู้นี้' : ''}แล้ว ตัวซ้ำใช้อัพดาว`); $('pity').hidden = !left || first;
    html('ssrT', `${first ? 'ครั้งแรก' : ''}ได้ <span class="rar SSR">SSR</span> แน่นอน${first ? '' : `ภายใน <b>${game.ssrLeft()}</b> ครั้ง`}`);
    $('pityB').style.width = (1 - (left - 1) / DATA.pull.pity) * 100 + '%';
  }
}
// ---------- จัดทีม: draft คือทีมที่กำลังเลือก มีผลเมื่อกดใช้ทีมนี้
// drafts = ทั้ง 3 ทีม, dno = แท็บที่เปิดอยู่, teamFrom = 'ดันเจี้ยน:ชั้น' ถ้าเปิดมาจากหน้าเตรียมลงดันเจี้ยน
let draft = [], drafts = [], dno = 0, teamFrom = '', dgPick = {};
const dgTeam = id => (game.s.teams[dgPick[id]] || []).length ? dgPick[id] : game.s.teamNo; // ทีมที่เลือกไว้ของแต่ละดันเจี้ยน
function teamOpen(no, from = '') { drafts = game.s.teams.map(t => t.slice()); dno = no; draft = drafts[no]; teamFrom = from; tline = ''; lvm = []; teamEdit(); }
// สลับเลเวลตอนลากทับ (ผู้ใช้ให้เพิ่ม 2027-01-02): lvm = [{ to ตัวที่เข้า, from ตัวที่ถูกแทน, t ทีม }] มีผลจริงตอนบันทึกทีม  ตัวเข้าโดนเอาออกหรือตัวเดิมกลับเข้าทีมแล้ว = ยกเลิกคู่นั้น
let lvm = [];
const lvFix = () => { lvm = lvm.filter(m => { const t = m.t === dno ? draft : drafts[m.t]; return t.includes(m.to) && !t.includes(m.from); }); };
function lvNote(l) {
  if (!l.length) return ''; const g = l[l.length - 1], at = game.s.teams.findIndex((_, i) => (i === dno ? draft : drafts[i]).includes(g.from));
  return `<div class="lvn" role="status"><p><b>${H[g.to].name} เลเวล ${g.left} → ${g.lv}</b><small>${H[g.from].name} เหลือเลเวล ${g.left}${at >= 0 ? ` (อยู่ทีม ${at + 1} ด้วย)` : ''}</small>${g.back ? `<small>ดาวนี้เลเวลได้ถึง ${g.lv} คืนทอง ${fmt(g.back)}</small>` : ''}${l.length > 1 ? `<small>รวมสลับเลเวล ${l.length} คู่</small>` : ''}</p><button class="plain mini" data-act="lvNo">ไม่สลับ</button></div>`;
}
let tline = ''; // สายที่กรองอยู่ในหน้าจัดทีม (แยกจากหน้าฮีโร่)
const byPower = l => { const p = Object.fromEntries(l.map(id => [id, game.power([id])])); return l.sort((a, b) => p[b] - p[a]); }; // พลังรายตัว ไม่รวมโบนัสทีม ลำดับจึงไม่ขยับระหว่างเลือก
const tstar = id => stars(game.s.heroes[id].star);
function teamTab(i) { drafts[dno] = draft; dno = i; draft = drafts[i]; teamDraw(); const b = dlg.querySelector(`[data-tno="${i}"]`); if (b) b.focus({ focusVisible: false, preventScroll: true }); }
function teamSave(no) {
  drafts[dno] = draft; lvFix(); if (!game.setTeams(drafts, no, lvm)) { toast(`ทีม ${no + 1} ต้องมีฮีโร่อย่างน้อย 1 ตัว`); return false; }
  lvm = []; heroNo = null; store(); drawSkills(); redraw(); SND.ok(); return true;
}
function teamEdit(msg = '') { lvFix(); game.lvTry(lvm, l => teamForm(msg, l)); }
function teamForm(msg, lvs) {
  const n = DATA.slots.length, l = draft, best = game.lineUp(l).join() === l.join(), now = game.s.teamNo, dirty = game.s.teams.some((t, i) => t.join() !== (i === dno ? l : drafts[i]).join()), from = teamFrom.split(':')[0], hint = msg || (game.dg ? 'กำลังสู้ดันเจี้ยนอยู่ ทีมใหม่จะลงสนามเมื่อจบ' : '');
  show('จัดทีม', `<div class="tedit"><div class="tl"><div class="thead"><div class="seg wide tnos" role="group" aria-label="ทีมสำเร็จรูป">${drafts.map((_, i) => `<button data-tno="${i}" aria-pressed="${i === dno}">ทีม ${i + 1}${i === now ? '<small>ลงด่าน</small>' : ''}</button>`).join('')}</div><div class="picks tslots">${DATA.slots.map((_, i) => { const id = l[i], at = i ? i === n - 1 ? 'หลังสุด' : 'ลำดับ ' + (i + 1) : 'หน้าสุด'; return id
    ? `<button data-pick="${id}" data-pos="${i}" aria-label="${H[id].name} ${at} กดเพื่อเอาออกจากทีม ปุ่มลูกศรซ้ายขวาเพื่อย้ายตำแหน่ง"><div class="tile">${portrait(id)}${rim(id, 1)}${elem(id)}${rar(id)}${raidTag(raidOf(from, id))}</div>${tstar(id)}${H[id].name}<small>${at}</small><small class="plv">เลเวล ${game.s.heroes[id].lv}</small></button>`
    : `<div class="none"><div class="tile">+</div>ว่าง<small>${at}</small></div>`; }).join('')}</div>
    <div class="row"><span>${l.length}/${n} <small>ลากรูปเพื่อสลับที่</small></span>${best ? '' : '<button class="plain mini" data-act="teamSort">เรียงให้</button>'}<span class="pw">${ico('battle')}พลัง <b>${fmt(game.power(l))}</b></span></div></div>
    <div class="bonds">${bondList(l)}</div>
    <div class="row foerow"><span>${from ? 'ศัตรูในดัน' : 'ศัตรูด่านนี้'} ${foes(from ? from === 'tower' ? Core.towerFloor(+teamFrom.split(':')[1]) : dgOf(from) : DATA.biomes[Math.floor((game.s.stage - 1) / DATA.perBiome) % DATA.biomes.length])}</span></div></div>
    <div class="tr"><div class="seg wide lines tlines" role="group" aria-label="กรองตามสาย">${[['', 'ทั้งหมด', 'hero'], ...Object.keys(DATA.classes).map(k => [k, DATA.classes[k].name, CLS[k]])].map(([k, t, i]) => `<button data-tline="${k}" aria-pressed="${tline === k}">${ico(i)}${t}</button>`).join('')}</div><p class="note tdh">${matchMedia('(hover:hover)').matches ? 'ลากฮีโร่ไปวางในช่องทีมได้เลย' : 'แตะค้างแล้วลากฮีโร่ไปวางในช่องทีมได้เลย'}</p><div class="picks" id="tlist">${byPower(game.owned().filter(id => !tline || H[id].cls === tline)).map(id => `<button data-pick="${id}" aria-pressed="${l.includes(id)}"><div class="tile">${portrait(id)}${rim(id, 1)}${elem(id)}${rar(id)}${raidTag(raidOf(from, id))}</div>${tstar(id)}${H[id].name}<small class="plv">${ico(CLS[H[id].cls])}เลเวล ${game.s.heroes[id].lv}</small><small class="ppw">${ico('battle')}${fmt(game.power([id]))}</small></button>`).join('') || '<p class="note nohero">ยังไม่มีฮีโร่สายนี้</p>'}</div>
    <p class="note">แตะฮีโร่เพื่อใส่หรือเอาออก ลากรูปในทีมเพื่อสลับตำแหน่ง วางทับคนเดิมคือเปลี่ยนตัวและสลับเลเวลกัน คนหน้าสุดโดนตีก่อน เปลี่ยนทีมหรือตำแหน่งแล้วจะเริ่มด่านนี้ใหม่</p></div></div>
    <div class="go ${from || dno === now ? '' : 'two'}">${lvNote(lvs)}${hint ? `<p class="note" role="status"><b>${hint}</b></p>` : ''}${from ? `<button class="btn gold" data-act="teamSave" ${l.length ? '' : 'disabled'}>เลือกทีม ${dno + 1}</button>`
      : dno === now ? `<button class="btn gold" data-act="teamUse" ${dirty && l.length ? '' : 'disabled'}>${dirty || !l.length ? 'บันทึกทีม' : 'ใช้ทีมนี้อยู่'}</button>`
      : `<button class="btn blue" data-act="teamSave" ${dirty ? '' : 'disabled'}>บันทึกไว้</button><button class="btn gold" data-act="teamUse" ${l.length ? '' : 'disabled'}>ใช้ลงด่าน</button>`}</div>`);
}
// ตารางธาตุแพ้ทางและโบนัสทีมทั้งหมด
// ปุ่ม i ในหน้าฮีโร่: หน้าต่างเดียว 2 แท็บ ธาตุและโบนัสทีม กับ เลเวลสูงสุด (ผู้ใช้ให้รวม 2026-12-30)
const infoTabs = on => `<div class="seg wide itabs" role="group" aria-label="เลือกข้อมูล">${[['bondInfo', 'ธาตุและโบนัส'], ['capHelp', 'เลเวลสูงสุด']].map(([k, t]) => `<button data-act="${k}" aria-pressed="${k === on}">${t}</button>`).join('')}</div>`;
function bondInfo() {
  const B = DATA.bonds, row = (i, name, v) => `<tr><td>${i}${name}</td><td>${v}</td></tr>`, two = d => d.v.map((v, i) => `${i + 2} คน: ${BOND[d.stat]}${pct(v)}`).join('<br>');
  show('ข้อมูลฮีโร่', `${infoTabs('bondInfo')}<div class="binf"><h3 class="shead">ธาตุแพ้ทาง</h3><table class="btab"><tbody>${Object.keys(EL).map(k => row(elk(k), EL[k].name, EL[k].beats ? `ชนะ ${elk(EL[k].beats)} แพ้ ${elk(loses(k))}` : 'เป็นกลาง')).join('')}</tbody></table>
    <p class="note">ตีธาตุที่ชนะแรง x${DATA.elemMul.adv} (เลข ▲) ตีธาตุที่แพ้เหลือ x${DATA.elemMul.weak} (เลข ▼) ตอนมอนสเตอร์ตีเราก็คิดแบบเดียวกัน ดูธาตุมอนสเตอร์ได้จากเม็ดสีข้างแถบเลือด</p>
    <h3 class="shead">โบนัสทีม</h3><table class="btab"><tbody>${Object.keys(B.cls).map(k => row(ico(CLS[k]), 'สาย' + DATA.classes[k].name, two(B.cls[k]))).join('')}${row(`<span class="els">${elk('fire').repeat(2)}</span>`, 'ธาตุเดียวกัน<small>ธาตุไหนก็ได้</small>', two(B.same))}${row(ico('hero'), 'ครบ 4 สาย', bondAdd(B.allCls))}${row(elAll(), 'ครบ 4 ธาตุ', bondAdd(B.allEl))}</tbody></table>
    <p class="note">มีผลกับทุกคนในทีม และได้หลายโบนัสพร้อมกันได้</p></div><div class="go"><button class="btn gold" data-close>ปิด</button></div>`);
}
// วาดหน้าจัดทีมใหม่โดยไม่ให้จอเลื่อน
function teamDraw(msg) {
  const box = () => [dlg, $('dlgBody'), dlg.querySelector('.paper'), ...dlg.querySelectorAll('.tl,.tr')], y = box().map(e => e.scrollTop);
  teamEdit(msg); box().forEach((e, i) => { e.scrollTop = y[i]; });
}
// ลากสลับตำแหน่ง: ขยับเกิน 8px ถึงนับเป็นลาก ไม่งั้นเป็นการแตะเอาออก
let drag = null, dragged = 0;
function teamSwap(a, b) { [draft[a], draft[b]] = [draft[b], draft[a]]; teamDraw(); const e = dlg.querySelector(`[data-pos="${b}"]`); if (e) e.focus({ focusVisible: false, preventScroll: true }); }
function dragEnd(drop) {
  if (!drag) return; const { el, on, from, to } = drag; drag = null; if (!on) return;
  dragged = performance.now(); el.classList.remove('drag'); el.style.transform = ''; dlg.querySelectorAll('.tslots .drop').forEach(e => e.classList.remove('drop'));
  if (drop && to !== from) { teamSwap(from, to); uiSnd('tap'); }
}
function teamPick(id) {
  const has = draft.includes(id), full = !has && draft.length >= DATA.slots.length;
  if (!full) draft = has ? draft.filter(k => k !== id) : game.joinTeam(draft, id);
  teamDraw(full ? 'ทีมเต็มแล้ว แตะฮีโร่ในทีมเพื่อเอาออกก่อน' : draft.length ? '' : 'ต้องมีฮีโร่อย่างน้อย 1 ตัว');
  if (full) toast('ทีมเต็มแล้ว');
  const b = dlg.querySelector(`[aria-pressed][data-pick="${id}"]`); if (b) b.focus({ focusVisible: false, preventScroll: true });
}

// ---------- หน้าต่าง  show = แผ่นเงินมีป้ายชื่อ, full = เต็มจอเกม
const dlg = $('dlg');
const open = (h, full) => { dlg.className = full ? 'full' : ''; dlg.style.translate = ''; $('dlgBody').innerHTML = h; if (!dlg.open) { dlg.showModal(); uiSnd('open'); } };
const show = (title, body) => open(`<div class="plaque"><h2>${title}</h2></div><button class="orb x" data-close aria-label="ปิด">${ico('close')}</button><div class="paper">${body}</div>`);
dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
dlg.addEventListener('click', e => { if (performance.now() - dragged < 80) { e.stopPropagation(); e.preventDefault(); } }, true); // ปล่อยหลังลากไม่นับเป็นแตะ
dlg.addEventListener('pointerdown', e => { const el = e.target.closest('[data-pos]'); if (el && e.isPrimary && !e.button) drag = { el, id: e.pointerId, x: e.clientX, y: e.clientY, from: +el.dataset.pos, to: +el.dataset.pos, on: false }; });
addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  if (!drag.on) { if (Math.hypot(dx, dy) < 8) return; drag.on = true; drag.mid = [...dlg.querySelectorAll('[data-pos]')].map(b => { const r = b.getBoundingClientRect(); return r.left + r.width / 2; }); drag.el.setPointerCapture(e.pointerId); drag.el.classList.add('drag'); }
  drag.el.style.transform = `translate(${dx}px,${Math.max(-20, Math.min(30, dy))}px) scale(1.06)`;
  const x = drag.mid[drag.from] + dx; drag.to = drag.mid.reduce((b, m, i) => Math.abs(m - x) < Math.abs(drag.mid[b] - x) ? i : b, drag.from);
  dlg.querySelectorAll('[data-pos]').forEach((b, i) => b.classList.toggle('drop', i === drag.to && i !== drag.from));
});
addEventListener('pointerup', e => { if (drag && e.pointerId === drag.id) dragEnd(true); }); addEventListener('pointercancel', e => { if (drag && e.pointerId === drag.id) dragEnd(false); });
// ลากฮีโร่จากรายชื่อขึ้นไปวางในช่องทีม (ผู้ใช้ให้เพิ่ม 2027-01-01) เมาส์ลากได้เลย จอสัมผัสแตะค้างก่อน ไม่งั้นเป็นการเลื่อนรายชื่อ
// วางทับคนเดิม = เปลี่ยนตัว  วางช่องว่าง = เพิ่ม  ตัวที่อยู่ในทีมแล้ว = ย้ายหรือสลับช่อง  วางที่อื่น = ไม่เปลี่ยนอะไร
let td = null;
function teamPut(id, i) {
  const a = draft.indexOf(id), old = draft[i]; if (old === id) return; uiSnd('tap');
  if (a >= 0) { if (old) { draft[a] = old; draft[i] = id; } else draft.push(draft.splice(a, 1)[0]); } else if (old) {
    draft[i] = id; const m = lvm.find(m => m.t === dno && m.to === old), src = m ? m.from : old; lvm = lvm.filter(k => k !== m); // แทนตัวที่เพิ่งสลับมา = รับเลเวลจากเจ้าของเดิม ตัวกลางได้ของตัวเองคืน
    if (src !== id && !game.dg && game.lvTry(lvm, () => game.lvGive(id, src))) lvm.push({ to: id, from: src, t: dno });
  } else draft.push(id);
  teamDraw(); const e = dlg.querySelector(`[data-pos="${draft.indexOf(id)}"]`); if (e) e.classList.add('land'); if (a < 0 && old) toast(`${H[id].name} ลงแทน ${H[old].name}`);
}
function tdMove() {
  td.gh.style.transform = `translate(${td.x - td.w / 2}px,${td.y - td.h * .65}px) scale(1.12)`; let to = -1;
  [...dlg.querySelector('.tslots').children].forEach((b, i) => { const r = b.getBoundingClientRect(); if (td.x >= r.left - 6 && td.x <= r.right + 6 && td.y >= r.top - 20 && td.y <= r.bottom + 24) to = i; });
  if (to !== td.to) { td.to = to; [...dlg.querySelector('.tslots').children].forEach((b, i) => b.classList.toggle('drop', i === to)); }
}
function tdStart() {
  clearTimeout(td.t); if (!td.el.isConnected) { td = null; return; } const t = td.el.querySelector('.tile'), r = t.getBoundingClientRect(), g = td.gh = t.cloneNode(true); td.on = true; td.w = r.width; td.h = r.height;
  g.classList.add('ghost'); g.style.cssText = `width:${r.width}px;height:${r.height}px`; dlg.append(g); td.el.classList.add('from'); dlg.querySelector('.tedit').classList.add('tdrag'); tdMove();
}
function tdDone(drop) {
  if (!td) return; const q = td; td = null; clearTimeout(q.t); if (!q.on) return; dragged = performance.now(); q.gh.remove(); q.el.classList.remove('from'); dlg.querySelectorAll('.tdrag,.tslots .drop').forEach(e => e.classList.remove('tdrag', 'drop'));
  if (drop && q.to >= 0 && dlg.open && q.el.isConnected) teamPut(q.id, q.to);
}
dlg.addEventListener('pointerdown', e => {
  const el = e.target.closest('#tlist [data-pick]'); if (!el || !e.isPrimary || e.button) return; tdDone(false);
  td = { el, id: el.dataset.pick, p: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, mouse: e.pointerType === 'mouse', on: false, to: -1 }; if (!td.mouse) td.t = setTimeout(tdStart, 260);
});
addEventListener('pointermove', e => {
  if (!td || e.pointerId !== td.p) return; td.x = e.clientX; td.y = e.clientY;
  if (!td.on) { if (Math.hypot(td.x - td.x0, td.y - td.y0) < 8) return; if (!td.mouse) { clearTimeout(td.t); td = null; return; } tdStart(); if (!td) return; } tdMove();
});
addEventListener('pointerup', e => { if (td && e.pointerId === td.p) tdDone(true); }); addEventListener('pointercancel', e => { if (td && e.pointerId === td.p) tdDone(false); }); addEventListener('blur', () => tdDone(false)); dlg.addEventListener('close', () => tdDone(false));
dlg.addEventListener('touchmove', e => { if (td && td.on && e.cancelable) e.preventDefault(); }, { passive: false }); // กำลังลากอยู่ ห้ามเลื่อนรายชื่อ
// ลากหน้าต่างสถิติการต่อสู้ (ผู้ใช้ให้เพิ่ม 2026-12-31): จับตรงไหนก็ได้ที่ไม่ใช่ปุ่ม ไม่หลุดขอบจอ จำที่วางไว้จนกว่าจะปิดเกม  จอเล็กที่เนื้อหาต้องเลื่อน ใช้นิ้วจับที่ป้ายชื่อ
let mv = null; const mvAt = [0, 0], inView = (v, a, b, size) => Math.max(4 - a, Math.min(size - 4 - b, v)), hasDps = () => dlg.open && !!dlg.querySelector('.dps');
function dpsPut(r) { if (!r) { dlg.style.translate = ''; r = dlg.getBoundingClientRect(); } dlg.style.translate = `${inView(mvAt[0], r.left, r.right, innerWidth)}px ${inView(mvAt[1], r.top, r.bottom, innerHeight)}px`; }
function dpsFit() { const p = dlg.querySelector('.paper'); p.style.touchAction = p.scrollHeight > p.clientHeight + 1 ? '' : 'none'; dpsPut(); }
dlg.addEventListener('pointerdown', e => {
  if (!e.isPrimary || e.button || !hasDps() || e.target === dlg || e.target.closest('button')) return; const p = dlg.querySelector('.paper'); if (e.target === p && e.offsetX > p.clientWidth) return; if (e.pointerType !== 'mouse' && p.contains(e.target) && !p.style.touchAction) return;
  const t = (dlg.style.translate || '0px 0px').split(' ').map(parseFloat), q = dlg.getBoundingClientRect(), x = t[0] || 0, y = t[1] || 0; mv = { id: e.pointerId, x: e.clientX - x, y: e.clientY - y, sx: e.clientX, sy: e.clientY, el: e.target, on: false, r: { left: q.left - x, right: q.right - x, top: q.top - y, bottom: q.bottom - y } };
});
addEventListener('pointermove', e => {
  if (!mv || e.pointerId !== mv.id) return; if (!hasDps()) { mv = null; return; } if (!mv.on) { if (Math.hypot(e.clientX - mv.sx, e.clientY - mv.sy) < 5) return; mv.on = true; if (mv.el.isConnected) mv.el.setPointerCapture(e.pointerId); }
  mvAt[0] = inView(e.clientX - mv.x, mv.r.left, mv.r.right, innerWidth); mvAt[1] = inView(e.clientY - mv.y, mv.r.top, mv.r.bottom, innerHeight); dpsPut(mv.r);
});
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (mv && e.pointerId === mv.id) { if (mv.on) dragged = performance.now(); mv = null; } });
addEventListener('resize', () => { if (hasDps()) dpsFit(); });
dlg.addEventListener('dragstart', e => { if (e.target.closest?.('.tedit')) e.preventDefault(); }); dlg.addEventListener('close', () => dragEnd(false));
dlg.addEventListener('keydown', e => { const el = e.target.closest('[data-pos]'), k = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!el || !k || drag) return; e.preventDefault(); const a = +el.dataset.pos, b = a + k; if (draft[b]) teamSwap(a, b); });
const OK = t => `<button class="btn gold" data-close>${t}</button>`;
let queue = [], closed = null; dlg.addEventListener('close', () => { queue = []; tapFx = null; Sound.hush(); const f = closed; closed = null; if (f) f(); }); // ปิดกลางคันแล้วเกมต้องเดินต่อ
// หน้าต่างรูน: at = ช่องของฮีโร่ hid ที่กำลังเลือกให้ (null = เปิดจากคลัง)
let at = null;
const after = () => { store(); redraw(); };
// ลากรูนย้ายหรือสลับช่อง ข้ามฮีโร่ได้ (ผู้ใช้ให้เพิ่ม 2026-12-29) เมาส์ลากได้เลย จอสัมผัสแตะค้างก่อน ไม่งั้นเป็นการเลื่อนหน้า
// วางบนแถวฮีโร่ตัวอื่นตรงไหนก็ได้ = ลงช่องสีเดียวกันที่ว่าง ถ้าไม่ว่างสลับกับช่องแรก  วางที่อื่น = ไม่เปลี่ยนอะไร
let rd = null, rdEnd = 0;
const slotOf = b => ({ id: b.dataset.of || hid, at: +b.dataset.slot });
function rdTo(x, y) {
  const e = document.elementFromPoint(x, y); if (rd.all) { const w = e && e.closest('.wear'); return w && !w.contains(rd.el) ? w : null; }
  const b = e && e.closest('.rslots [data-slot]'), ok = q => RU.slots[+q.dataset.slot] === rd.c; if (b && ok(b)) return b === rd.el ? null : b;
  const w = e && e.closest('.wear'); if (!w || w.contains(rd.el)) return null; const l = [...w.querySelectorAll('[data-slot]')].filter(ok); return l.find(q => q.classList.contains('none')) || l[0] || null;
}
function rdMove() {
  rd.gh.style.transform = `translate(${rd.x - rd.w / 2}px,${rd.y - rd.h * .65}px) scale(1.12)`; const to = rdTo(rd.x, rd.y);
  if (to !== rd.to) { if (rd.to) rd.to.classList.remove('drop'); rd.to = to; if (to) to.classList.add('drop'); }
}
function rdStart() {
  clearTimeout(rd.t); if (!rd.el.isConnected) { rd = null; return; } tipHide(); rd.on = true; const r = rd.el.getBoundingClientRect(), g = rd.gh = rd.el.cloneNode(true); rd.w = r.width; rd.h = r.height;
  g.className += ' ghost'; g.style.width = r.width + 'px'; g.removeAttribute('data-tip'); document.body.append(g); rd.el.classList.add('from'); $('panel').classList.add('rdrag'); rdMove();
  const sc = rd.el.closest('.scroll'), go = () => { if (!rd || !rd.on) return; if (sc) { const b = sc.getBoundingClientRect(), d = rd.y < b.top + 44 ? -7 : rd.y > b.bottom - 44 ? 7 : 0; if (d) { sc.scrollTop += d; rdMove(); } } requestAnimationFrame(go); }; requestAnimationFrame(go);
}
function rdDone(drop) {
  if (!rd) return; const q = rd; rd = null; clearTimeout(q.t); if (!q.on) return;
  q.gh.remove(); q.el.classList.remove('from'); $('panel').classList.remove('rdrag'); if (q.to) q.to.classList.remove('drop'); if (q.moved) rdEnd = performance.now(); if (!drop || !q.to) return;
  if (q.all) return runeGive(q.all, q.to.dataset.hero);
  const a = slotOf(q.el), b = slotOf(q.to), wa = game.runeSets(a.id), wb = game.runeSets(b.id), swap = !!game.worn(b.id)[b.at]; if (!game.runeMove(q.id, b.id, b.at)) return;
  kept.add(a.id); uiSnd('tap'); after();
  const set = [...new Set([[b.id, wb], [a.id, wa]].map(([id, w]) => { const t = newSets(id, w); return t && (a.id === b.id ? '' : H[id].name + ' ') + t; }))].filter(Boolean)[0]; toast(set || (a.id === b.id ? 'สลับช่องแล้ว' : swap ? `สลับรูนกับ${H[b.id].name}แล้ว` : `ย้ายไปใส่${H[b.id].name}แล้ว`));
}
// ย้ายรูนทั้งชุด (ผู้ใช้ให้เพิ่ม 2026-12-29): ปุ่มย้ายชุดเปิดให้เลือกตัว หรือลากรูปฮีโร่ไปวางแถวของอีกตัว ตัวปลายทางมีรูนอยู่แล้ว = สลับทั้งชุด
function runeGive(a, b) {
  const swap = hasRune(b), n = game.worn(a).filter(Boolean).length; if (!n || !game.runeSwap(a, b)) return; kept.add(a); uiSnd('tap'); after();
  toast(swap ? `สลับรูนทั้งชุด ${H[a].name} กับ ${H[b].name} แล้ว` : `ย้ายรูน ${n} เม็ดไปให้${H[b].name}แล้ว`);
}
function giveShow(a) {
  const o = heroSort(''), l = [...o.team, ...o.own, ...o.elf].filter(id => id !== a), num = id => game.worn(id).filter(Boolean).length;
  show('ย้ายรูนทั้งชุด', `<p class="note" style="margin:0 0 8px">เลือกตัวที่จะรับรูน ${num(a)} เม็ดจาก<b>${H[a].name}</b> ถ้าตัวนั้นมีรูนอยู่แล้วจะสลับกันทั้งชุด</p>${l.length ? `<div class="picks give">${l.map(id => `<button data-give="${a}:${id}"><div class="tile">${portrait(id)}${rim(id, 1)}${elem(id)}${rar(id)}</div>${H[id].name}<small>${num(id) ? `สลับ ${num(id)} เม็ด` : 'ยังว่าง'}</small></button>`).join('')}</div>` : '<p class="note">ยังไม่มีฮีโร่ตัวอื่น</p>'}`);
}
$('panel').addEventListener('pointerdown', e => {
  const el = e.target.closest('.rslots [data-slot][data-tip],.wear .tile[data-info]'); if (!el || !e.isPrimary || e.button) return; rdDone(false); const all = el.dataset.info, r = all ? hasRune(all) && {} : game.rune(+el.dataset.tip); if (!r) return;
  rd = { el, all, id: r.id, c: r.c, p: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, mouse: e.pointerType === 'mouse', on: false, to: null }; if (!rd.mouse) rd.t = setTimeout(rdStart, 260);
});
addEventListener('pointermove', e => {
  if (!rd || e.pointerId !== rd.p) return; rd.x = e.clientX; rd.y = e.clientY; const d = Math.hypot(rd.x - rd.x0, rd.y - rd.y0);
  if (!rd.on) { if (d < 8) return; if (!rd.mouse) { clearTimeout(rd.t); rd = null; return; } rdStart(); if (!rd) return; } if (d >= 8) rd.moved = true; rdMove();
});
addEventListener('pointerup', e => { if (rd && e.pointerId === rd.p) rdDone(true); }); addEventListener('pointercancel', e => { if (rd && e.pointerId === rd.p) rdDone(false); }); addEventListener('blur', () => rdDone(false));
$('panel').addEventListener('touchmove', e => { if (rd && rd.on) e.preventDefault(); }, { passive: false }); // กำลังลากอยู่ ห้ามเลื่อนหน้า
document.addEventListener('click', e => { if (performance.now() - rdEnd < 120) { e.stopPropagation(); e.preventDefault(); } }, true); // ปล่อยหลังลากไม่นับเป็นแตะ
function pickSlot(i) {
  at = i; const c = RU.slots[i], cur = game.worn(hid)[i]; if (cur) return runeInfo(cur.id);
  slotList(i, c);
}
// เลือกรูนให้ช่อง: แตะเม็ดในรายการ = เทียบกับเม็ดที่ใส่อยู่ในแผงด้านบน (ผู้ใช้ให้เพิ่ม 2026-12-28) แล้วกดใส่จากหน้านี้ได้เลย
let picked = null;
// กรองตามออปชันรอง (ผู้ใช้ให้เพิ่ม 2026-12-30): เลือกได้หลายอย่าง = ต้องมีครบทุกอย่าง เรียงค่ารวมมากไปน้อย จำไว้ระหว่างเลือกช่องถัดไป
let subF = [];
const subV = (r, k) => r.sub.reduce((a, q) => a + (q[0] === k ? q[1] : 0), 0);
const slotRunes = () => sortRunes(game.s.runes.list.filter(r => r.c === RU.slots[at] && !(r.by === hid && r.at === at))).sort((a, b) => !!a.by - !!b.by);
// ปุ่มกรองกับรายการ ใช้ทั้งหน้าเลือกรูนให้ช่องและคลังรูน (attr = ชื่อ data ของปุ่ม, up = เรียงค่าน้อยก่อน)
const optHas = (r, l) => l.every(k => subV(r, k));
// ปกติพับเหลือแถวเดียว: ปุ่มกรอง ออปชันที่เลือกไว้ (แตะ = เอาออก) จำนวนที่พบ  กดปุ่มกรองจึงกางให้เลือก (ผู้ใช้ให้ทำให้ไม่รก 2026-12-31)
let filO = false;
const optChips = (attr, all, subs, on, rec = []) => `<div class="ofb"><button class="plain mini" data-act="filOpen" aria-expanded="${filO}">${ico('fil')}กรองออปชัน<i class="car"></i></button>${filO ? '' : on.map(k => `<button class="plain mini" data-${attr}="${k}" aria-pressed="true" aria-label="เอา ${RU.stats[k].name} ออกจากตัวกรอง">${RU.stats[k].name}<i class="ofx"></i></button>`).join('')}<small role="status">${optList(all, on).length} เม็ด</small>${filO && on.length ? `<button class="plain mini" data-${attr}="">ล้าง</button>` : ''}</div>${filO ? `<div class="ofil" role="group" aria-label="กรองตามออปชัน">${subs.map(k => { const y = on.includes(k), n = all.filter(r => optHas(r, y ? on : [...on, k])).length; return `<button data-${attr}="${k}" aria-pressed="${y}" ${y || n ? '' : 'disabled'}><span>${rec.includes(k) ? '<i class="rec">★</i>' : ''}${RU.stats[k].name}</span><small>${n}</small></button>`; }).join('')}</div>` : ''}`;
const optList = (all, on, up) => { const sum = r => on.reduce((a, k) => a + subV(r, k) / RU.stats[k].per, 0); return on.length ? all.filter(r => optHas(r, on)).sort((a, b) => up ? sum(a) - sum(b) : sum(b) - sum(a)) : all; };
const optTile = (r, on, attr) => on.length ? `<div>${tile(r, attr)}${on.map(k => `<small>+${p2(subV(r, k))}</small>`).join('')}</div>` : tile(r, attr);
const optNone = '<p class="note">ไม่มีรูนที่มีออปชันนี้ ลองเอาตัวกรองออกบางอัน</p>', optFlip = (l, k) => !k ? [] : l.includes(k) ? l.filter(q => q !== k) : [...l, k];
function drawPick() {
  const all = slotRunes(), subs = RU.colors[RU.slots[at]].subs, on = subs.filter(k => subF.includes(k)), l = optList(all, on), rec = game.runeAdvice(hid).subs[RU.slots[at]];
  $('rpw').innerHTML = optChips('ofil', all, subs, on, rec) + (filO ? '<p class="mnote">★ = ออปชันแนะนำของ' + H[hid].name + '</p>' : '') + (l.length ? `<div class="bag rpick">${l.map(r => optTile(r, on, `data-cmp="${r.id}" aria-pressed="${r.id === picked}"`)).join('')}</div>` : optNone);
}
// คลังรูน: กรองตามออปชัน และโหมดติ๊กเลือกเพื่อแยกทิ้ง (ผู้ใช้ให้เพิ่ม 2026-12-30)
// โหมดติ๊กโชว์เฉพาะเม็ดที่แยกได้ เม็ดอ่อนสุดอยู่บน เปลี่ยนตัวกรองแล้วเม็ดที่ไม่เห็นหลุดจากที่ติ๊ก จะได้ไม่แยกเม็ดที่มองไม่เห็น
// โหมดล็อก (bagL ผู้ใช้ให้เพิ่ม 2026-12-30): แตะเม็ดไหนล็อกหรือปลดทันที รวมเม็ดที่ใส่อยู่ ล็อกแล้วแยกและแปลงไม่ได้
let bagF = [], bagM = false, bagL = false; const bagT = new Set(), lockTile = r => `data-lk="${r.id}" aria-pressed="${r.lock}"`;
function bagView(c) { if (c === 'hero') c = '';
  let all = sortRunes(game.s.runes.list.filter(r => !c || r.c === c)); if (bagM) all = all.filter(r => !r.by && !r.lock).reverse();
  const subs = c ? RU.colors[c].subs : Object.keys(RU.stats), on = subs.filter(k => bagF.includes(k)), l = optList(all, on, bagM); return { all, subs, on, l };
}
const bagRow = (r, on) => `<button class="mrow" data-btick="${r.id}" aria-pressed="${bagT.has(r.id)}">${tile(r, '').replace(/^<button/, '<span').replace(/button>$/, 'span>')}<span class="mtx">${r.sub.map(q => `<span class="${on.includes(q[0]) ? 'on' : ''}"><i>${RU.stats[q[0]].name}</i><b>+${p2(q[1])}</b></span>`).join('') || 'ไม่มีออปชันรอง'}${x4Line(r).replace(/^<p/, '<span').replace(/p>$/, 'span>')}</span></button>`;
function bagHtml(c) {
  const { all, subs, on, l } = bagView(c); for (const id of [...bagT]) if (!bagM || !l.some(r => r.id === id)) bagT.delete(id);
  return `<div class="mtogs"><button class="plain mtog" data-act="bagMode" aria-pressed="${bagM}">${bagM ? 'ออกจากโหมดแยก' : `${ico('stone')}ติ๊กแยกทิ้ง`}</button><button class="plain mtog" data-act="bagLock" aria-pressed="${bagL}">${bagL ? 'ออกจากโหมดล็อก' : `${ico('lock')}ติ๊กล็อกรูน`}</button></div>${optChips('bfil', all, subs, on)}
    ${bagM ? `<p class="note mnote">แตะเพื่อติ๊ก เม็ดอ่อนสุดอยู่บน ไม่แสดงเม็ดที่ใส่อยู่หรือล็อกไว้</p>` : bagL ? `<p class="note mnote">แตะรูนเพื่อล็อกหรือปลดล็อก เม็ดที่ล็อกจะแยกหรือแปลงไม่ได้ ล็อกแล้ว <b id="lkN">${all.filter(r => r.lock).length}</b> เม็ด</p>` : ''}${!l.length ? on.length ? optNone : '<p class="note">ไม่มีรูนที่แยกได้</p>' : bagM ? `<div class="mbag">${l.map(r => bagRow(r, on)).join('')}</div>` : `<div class="bag rpick ${bagL ? 'lk' : ''}">${l.map(r => optTile(r, on, bagL ? lockTile(r) : `data-rune="${r.id}"${r.id === bagSel ? ' aria-current="true"' : ''}`)).join('')}</div>${bagCard()}`}${bagM ? `<div class="mbar" id="mbar">${bagBar(l)}</div>` : ''}`;
}
// ปุ่มเลือกทั้งหมดข้ามเม็ดที่ตีบวกแล้ว ต้องติ๊กเอง กันแยกของดีพลาด
const bagBar = l => { const p = l.filter(r => bagT.has(r.id)), up = p.filter(r => r.lv).length, n = l.filter(r => !r.lv).length; return `${up ? `<p role="status">มีเม็ดที่ตีบวกแล้ว ${up} เม็ด</p>` : ''}<div class="two"><button class="btn quiet" data-act="bagAll" ${p.length || n ? '' : 'disabled'}>${p.length ? 'ล้างที่ติ๊ก' : `เลือกทั้งหมด<small>${n} เม็ดที่ยังไม่ตีบวก</small>`}</button><button class="btn red" data-act="bagMelt" ${p.length ? '' : 'disabled'}>แยก ${p.length} เม็ด<small>${ico('stone')}+${fmt(p.reduce((a, r) => a + game.runeStones(r), 0))}</small></button></div>`; };
function bagDraw() {
  const { l } = bagView(bagC); document.querySelectorAll('[data-btick]').forEach(b => b.setAttribute('aria-pressed', bagT.has(+b.dataset.btick))); $('mbar').innerHTML = bagBar(l);
}
function slotList(i, c, sel = null) {
  at = i; picked = sel; const l = slotRunes();
  show(`เลือก${RU.colors[c].name}`, l.length ? `<div class="rcp" id="rcp" role="status"></div><div class="rpw" id="rpw"></div><div class="go two" id="rgo"></div>` : `<p style="margin:0;text-align:center">ยังไม่มี${RU.colors[c].name}ว่าง</p><button class="btn gold" data-go="dungeon">ไปดันเจี้ยนรูน</button>`);
  if (l.length) { drawPick(); drawCmp(); }
}
function drawCmp() {
  const old = game.worn(hid)[at], r = game.rune(picked), t = r && game.runeTry(hid, picked, at), main = RU.colors[RU.slots[at]].stat;
  const val = (q, k) => q ? (k === main ? game.runeMain(q) : 0) + q.sub.reduce((a, [n, v]) => a + (n === k ? v : 0), 0) : 0, keys = [main, ...Object.keys(RU.stats).filter(k => k !== main && (val(old, k) || val(r, k)))];
  const cls = d => Math.abs(d) < 1e-9 ? '' : d > 0 ? 'up' : 'dn', head = (q, n) => `<th scope="col">${q ? tile(q, 'disabled') : '<span class="rune none"></span>'}<small>${n}</small></th>`, setN = q => q ? RU.sets[q.set].name : '-';
  const x4s = Object.keys(X4).filter(k => X4[k].stat !== 'cdmg' && !x4Off(k, hid)), x4d = t ? x4s.map(k => [k, t.next[X4[k].stat] - t.now[X4[k].stat]]).filter(q => cls(q[1])) : [], x4c = q => q?.x ? `<b class="x4n">${x4Name(q.x)}</b><small>${X4[q.x[0]].text} ${x4Val(q.x)}${x4Off(q.x[0], hid) ? ' ไม่มีผลกับตัวนี้' : ''}</small>` : '-';
  const diff = t ? Object.keys(RU.stats).map(k => [k, t.next[k] - t.now[k]]).filter(q => cls(q[1])) : [], was = game.runeSets(hid), lost = t ? was.filter(q => q.on > (t.sets.find(b => b.id === q.id)?.on || 0)) : [], got = t ? t.sets.filter(q => q.on > (was.find(b => b.id === q.id)?.on || 0)) : [];
  $('rcp').innerHTML = `<table><thead><tr><td></td>${head(old, old ? 'ใส่อยู่' : 'ช่องว่าง')}${head(r, r ? 'เม็ดใหม่' : 'ยังไม่เลือก')}</tr></thead><tbody>${keys.map(k => { const a = val(old, k), b = val(r, k); return `<tr><th scope="row">${RU.stats[k].name}</th><td>${a ? p2(a) : '-'}</td><td class="${r ? cls(b - a) : ''}">${b ? p2(b) : '-'}</td></tr>`; }).join('')}${old?.x || r?.x ? `<tr class="x4r"><th scope="row">แถว 4</th><td>${x4c(old)}</td><td>${x4c(r)}</td></tr>` : ''}<tr><th scope="row">ชุด</th><td>${setN(old)}</td><td>${setN(r)}</td></tr></tbody></table>
    <div class="rtot"><p class="rsum">${!r ? 'แตะเม็ดในรายการเพื่อเทียบ' : `<b>รวมทั้งตัว</b> ${diff.map(([k, d]) => `<span class="${cls(d)}">${RU.stats[k].name} ${d > 0 ? '+' : '-'}${p2(Math.abs(d))}</span>`).concat(x4d.map(([k, d]) => `<span class="${cls(d)}">${X4[k].text} ${d > 0 ? '+' : '-'}${p2(Math.abs(d))}</span>`)).join(' ') || 'เท่าเดิม'}`}</p>
    ${got.length || lost.length || r?.by ? `<p class="rsum">${got.map(q => `<span class="up">ครบชุด${RU.sets[q.id].name}</span> `).join('')}${lost.map(q => `<span class="dn">เสียโบนัสชุด${RU.sets[q.id].name}</span> `).join('')}${r?.by ? r.by === hid ? 'ย้ายมาจากอีกช่อง' : `ย้ายมาจาก${H[r.by].name}` : ''}</p>` : ''}</div>`;
  $('rgo').innerHTML = `<button class="btn quiet" data-rune="${picked}" ${r ? '' : 'disabled'}>รายละเอียด</button><button class="btn gold" data-put="${picked}" ${r ? '' : 'disabled'}>${old ? 'เปลี่ยนเม็ด' : 'ใส่เม็ดนี้'}</button>`;
  dlg.querySelectorAll('[data-cmp]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.cmp === picked));
}
// ค่าใช้จ่ายบนปุ่มตีบวกและสุ่มออปชัน: ใช้/มีอยู่  ทองไหลเข้าตลอด runeTick จึงเช็กซ้ำระหว่างเปิดหน้าต่าง พอเมื่อไรปุ่มกดได้ทันที (ผู้ใช้ให้แก้ 2026-12-29)
const runePay = c => `${ico('stone')}${c.stone}/${fmt(game.s.runes.stone)} <i class="coin"></i>${fmt(c.gold)}/${fmt(game.s.gold)}`;
const runeLack = c => { const g = c.gold - game.s.gold, t = c.stone - game.s.runes.stone; return [g > 0 && `ทองไม่พอ ขาดอีก ${fmt(g)}`, t > 0 && `หินไม่พอ ขาดอีก ${fmt(t)}`].filter(Boolean).join(' '); };
function runeTick() {
  const b = dlg.open && dlg.querySelector('[data-enh],[data-roll]'); if (!b) return;
  const up = b.dataset.enh, r = game.rune(parseInt(up || b.dataset.roll, 10)); if (!r) return;
  const c = up ? game.runeCost(r) : game.rerollCost(r, rollLock), no = up ? !!runeLack(c) : !game.canReroll(r, rollLock); if (b.disabled !== no) b.disabled = no;
  html('runePay', runePay(c)); set('runeLack', runeLack(c));
}
// ได้รูนจากการแลก: บอกให้ชัดว่าได้เม็ดไหน ออปชันอะไร (ผู้ใช้กำหนด 2026-12-30)  back = data-act ของหน้าที่จะกลับไป
function runeGot(r, back, name) {
  at = null; const main = RU.colors[r.c].stat;
  show('ได้รูนใหม่!', `<div class="rhead rgot">${tile(r)}<div><b>${runeName(r)}</b><span>${statUp(main, game.runeMain(r))}</span><small>ชุด${RU.sets[r.set].name} ${setText(r.set)}</small></div></div>
    <table class="rsubs"><tbody>${r.sub.map(q => `<tr><td>${RU.stats[q[0]].name}</td><td>+${p2(q[1])}<small>${subGood(r, q)}</small></td></tr>`).join('') || '<tr><td>ยังไม่มีออปชันรอง ตีบวกแล้วจะได้เพิ่ม</td></tr>'}</tbody></table>${x4Line(r)}
    <p class="note">เก็บเข้าคลังรูนแล้ว (${game.bagN()}/${RU.bag})</p><div class="go two"><button class="btn blue" data-rune="${r.id}">ตีบวก</button><button class="btn gold" data-act="${back}">${name}</button></div>`);
}
// ของที่ได้มีรูน (เช็คชื่อ): เม็ดเดียวล้วนใช้หน้าบน  หลายเม็ด มีของอื่นด้วย หรือคลังเต็ม โชว์ทุกเม็ดพร้อมออปชันในหน้าเดียว (ผู้ใช้กำหนด 2026-12-30)
function runesGot(o, back, name) {
  const l = o.runes, { rune, runes, runeN, stone, ...rest } = o, melt = l.some(r => r.melted), more = prizes(rest).length; if (l.length === 1 && !melt && !more) return runeGot(l[0], back, name);
  at = null; show(more ? 'ของที่ได้รับ' : `ได้รูนใหม่ ${l.length} เม็ด!`, `${more ? prizeBox(rest) + `<h3 class="shead">รูน ${l.length} เม็ด</h3>` : ''}<div class="rgl">${l.map(r => `<div class="rgi">${tile(r, r.melted ? 'disabled' : undefined)}<div><b>${runeName(r)}</b><p class="m"><span>${RU.stats[RU.colors[r.c].stat].name}</span><span>+${p2(game.runeMain(r))}</span></p>${r.sub.map(q => `<p><span>${RU.stats[q[0]].name}</span><span>+${p2(q[1])}</span></p>`).join('') || '<small>ยังไม่มีออปชันรอง</small>'}${x4Line(r)}${r.melted ? `<small class="ml">คลังเต็ม แยกเป็นหิน ${game.runeStones(r)}</small>` : ''}</div></div>`).join('')}</div>
    <p class="note">${melt ? 'คลังรูนเต็ม จึงแยกรูนเป็นหินเสริมรูนให้แทน' : `เก็บเข้าคลังรูนแล้ว (${game.bagN()}/${RU.bag}) แตะรูปรูนเพื่อดูหรือตีบวก`}</p><div class="go"><button class="btn gold" data-act="${back}">${name}</button></div>`);
}
function runeInfo(id, msg = '') {
  const r = game.rune(id); if (!r) return dlg.close();
  const main = RU.colors[r.c].stat, max = r.lv >= RU.rate.length, c = game.runeCost(r);
  const here = at !== null && r.by === hid && r.at === at;
  show(RU.sets[r.set].name, `<div class="rhead">${tile(r, 'disabled')}<div><b>${runeName(r)}${r.lv ? ' +' + r.lv : ''}</b><span>${statUp(main, game.runeMain(r))}${max ? '' : ` → ${p1(game.runeMain(r, r.lv + 1))}`}</span><small>${setText(r.set)}${at !== null ? ` (${here ? 'ใส่อยู่' : 'ใส่แล้วเป็น'} ${game.worn(hid).filter((w, i) => i !== at && w.set === r.set).length + 1}/${RU.sets[r.set].n})` : ''}</small></div></div>
    <table class="rsubs"><tbody>${r.sub.map(q => `<tr><td>${RU.stats[q[0]].name}${subUp(r, q) ? `<small><b>${subStep(r, q)}</b>${pips(subUp(r, q), subTop)}</small>` : ''}</td><td>+${p2(q[1])}<small>${subGood(r, q)}</small></td></tr>`).join('')}</tbody><tfoot><tr><td colspan="2">ตีบวกสำเร็จทุก +${RU.subEvery} สุ่ม 1 แถวให้ได้ค่าซ้ำเพิ่ม 1 ขั้น สูงสุด ${subTop} ขั้น<br>% = ค่าที่สุ่มได้เทียบกับค่าสูงสุดที่เป็นไปได้</td></tr></tfoot></table>${r.x ? `<div class="x4b">${x4Line(r)}<small>แถว 4 ติดถาวร สุ่มใหม่ไม่ได้${at !== null && x4Off(r.x[0], hid) ? ` และไม่มีผลกับ${H[hid].name}` : ''}</small></div>` : ''}
    <button class="plain mini" style="width:100%" data-rsub="${id}:0">${ico('rune')}สุ่มออปชันใหม่</button>
    <p class="rmsg" role="status">${msg}</p>
    ${max ? '<p class="note">ตีบวกเต็มแล้ว</p>' : `<button class="btn gold" data-enh="${id}" ${runeLack(c) ? 'disabled' : ''}>ตีบวก +${r.lv + 1} (${pct(RU.rate[r.lv])})<small id="runePay">${runePay(c)}</small></button><p class="note lack" id="runeLack">${runeLack(c)}</p><p class="note">ทุก +${RU.subEvery} เพิ่มออปชันรองสุ่ม 1 อย่าง ถ้าพลาดเสียหินกับทอง แต่เลเวลไม่ลด</p>`}
    ${here ? `<div class="two"><button class="btn blue" data-swap="${at}">เปลี่ยนเม็ด</button><button class="btn quiet" data-off="${id}">ถอด</button></div>` : at !== null ? `<div class="two"><button class="btn quiet" data-swap="${at}" data-sel="${id}">กลับไปเทียบ</button><button class="btn blue" data-put="${id}">ใส่เม็ดนี้</button></div>` : ''}
    <div class="two"><button class="plain" data-lock="${id}">${r.lock ? 'ปลดล็อก' : 'ล็อกไว้'}</button><button class="plain warn" data-melt="${id}" ${r.by || r.lock ? 'disabled' : ''}>${r.by ? 'ใส่อยู่ แยกไม่ได้' : r.lock ? 'ล็อกอยู่' : `แยกได้หิน ${game.runeStones(r)}`}</button></div>`);
}
// สุ่มออปชันรองใหม่: เลือกช่อง > สุ่ม > เทียบของเดิมกับของใหม่  ปิดหน้าต่าง = เก็บของเดิม
const p2 = v => v < .01 ? (v * 100).toFixed(2) + '%' : p1(v); // ค่าน้อยๆ เช่นฟื้นชีวิต ต้องเห็นความต่าง
const subQ = (r, q) => q[1] / game.subMax(q[0], r.star, game.subN(r, q)); // ค่าที่ได้เทียบกับค่าสูงสุดที่ออกได้
let rollLock = false; // ล็อกชนิดเดิม สุ่มแค่ค่า (ผู้ใช้กำหนด 2026-12-29)
// ขั้นของออปชันรอง = ได้ค่าซ้ำจากตีบวกมาแล้วกี่ครั้ง 1-5 ยังไม่เคยซ้ำไม่ต้องแสดง (ผู้ใช้กำหนด 2026-12-30)
const subTop = RU.rate.length / RU.subEvery, subUp = (r, q) => Math.min(subTop, game.subN(r, q) - 1), subStep = (r, q) => subUp(r, q) ? 'ซ้ำขั้น ' + subUp(r, q) : '', subGood = (r, q) => { const v = Math.round(subQ(r, q) * 100); return v >= 100 ? 'เต็มค่า' : v + '% ของค่าสูงสุด'; };
function rollShow(id, i = 0, msg = '') {
  const r = game.rune(id); if (!r) return dlg.close(); if (game.re && (game.re.id !== id || game.re.i !== i)) game.re = null;
  const e = game.re, c = game.rerollCost(r, rollLock), ok = game.canReroll(r, rollLock), pool = game.rerollPool(r, i, rollLock), n = game.subN(r, r.sub[i]), val = q => `<b>${RU.stats[q[0]].name}</b><span>+${p2(q[1])}</span><small>${subUp(r, q) ? subStep(r, q) + ' · ' : ''}${subGood(r, q)}</small>`;
  show('สุ่มออปชันใหม่', `<p class="rname">${runeName(r)}${r.lv ? ' +' + r.lv : ''} (${r.star} ดาว)</p>
    ${e ? `<div class="cmp"><div><em>ของเดิม</em>${val(r.sub[i])}</div><div class="cnew"><em>ของใหม่</em>${val(e.sub)}</div></div>
      <div class="two"><button class="btn quiet" data-rkeep="${id}:${i}">เก็บของเดิม</button><button class="btn blue" data-rtake="${id}:${i}">ใช้ของใหม่</button></div>`
    : `<div class="rolls" role="group" aria-label="เลือกออปชันที่จะสุ่ม">${r.sub.map((q, j) => `<button data-rsub="${id}:${j}" aria-pressed="${j === i}">${val(q)}</button>`).join('')}</div>
      <div class="seg wide" role="group" aria-label="วิธีสุ่ม"><button data-rlock="${id}:${i}:0" aria-pressed="${!rollLock}">สุ่มทั้งชนิดและค่า</button><button data-rlock="${id}:${i}:1" aria-pressed="${rollLock}">ล็อกชนิด สุ่มแค่ค่า</button></div>
      <p class="note">${rollLock ? `ได้ชนิดเดิมแน่นอน ใช้ทองและหิน ${RU.reroll.lock} เท่า: ` : `ออกได้ ${pool.length} แบบ โอกาสเท่ากัน ซ้ำกับช่องอื่นได้: `}${pool.map(k => `<b>${RU.stats[k].name}</b> ${p2(game.subMax(k, r.star, n) * .7)}-${p2(game.subMax(k, r.star, n))}`).join(', ')}</p>`}
    <p class="rmsg" role="status">${msg}</p>
    <button class="btn gold" data-roll="${id}:${i}" ${ok ? '' : 'disabled'}>${rollLock ? 'สุ่มค่าใหม่' : e ? 'สุ่มอีกครั้ง' : 'สุ่มช่องนี้'}<small id="runePay">${runePay(c)}</small></button>
    <p class="note lack" id="runeLack">${runeLack(c)}</p><p class="note">สุ่มแล้วเลือกได้ว่าจะเก็บของเดิมหรือใช้ของใหม่ จำนวนครั้งที่ออปชันเคยเพิ่มจากการตีบวกไม่หาย</p>
    <button class="plain" data-rune="${id}">กลับไปหน้ารูน</button>`);
}
// ตารางโบนัสชุดทั้งหมด ถ้าเปิดจากหน้าฮีโร่จะบอกจำนวนที่ใส่อยู่ด้วย
function setInfo() {
  const mine = tab === 'hero' ? game.runeSets(hid) : null;
  const row = ([id, s]) => { const q = mine && mine.find(q => q.id === id), n = q ? q.n : 0; return `<div class="srow ${q && q.on ? 'on' : ''}">${ico('s-' + id)}<div><b>${s.name}</b><span>${statUp(s.stat, s.v)}${q && q.on > 1 ? ` (ได้ x${q.on})` : ''}</span><small>${s.fit}</small></div>${mine ? `<em>${n}/${s.n}${pips(n, s.n)}</em>` : ''}</div>`; };
  const part = k => `<h3 class="shead">ใส่ครบ ${k} เม็ด</h3>${Object.entries(RU.sets).filter(e => e[1].n === k).map(row).join('')}`;
  show('โบนัสชุดรูน', `${mine ? `<p class="note" style="margin:0 0 4px">กำลังดูของ${H[hid].name}</p>` : ''}${part(4)}${part(2)}<p class="note">นับเฉพาะตราชุดเดียวกัน สีและดาวไม่ต้องเหมือนกัน มี 6 ช่อง จัดได้ 4+2 หรือ 2+2+2 ชุด 2 เม็ดใส่ซ้ำได้ โบนัสบวกเพิ่มทุก 2 เม็ด</p><button class="plain" data-act="x4Info">ดูออปชันแถว 4 (ดาวม่วง)</button>${OK('ปิด')}`);
}
// รางวัลของดันรูนทุกระดับ ปุ่ม i ในหน้าดันเจี้ยนรูน (ผู้ใช้ให้ย้ายมาจากหน้าเตรียมสู้ 2026-12-31) อ่านจาก DATA ทั้งหมด
function runeDg() {
  const D = DATA.dungeon, star = o => Object.entries(o).map(([n, p]) => `<span>${n} ดาว ${p}%</span>`).join('');
  show('รางวัลดันเจี้ยนรูน', `<div class="rdg"><div><h3 class="shead">รูนที่ได้ในแต่ละระดับ</h3>
    <table class="hprice"><thead><tr><th>ระดับ</th><th>เท่ากับด่าน</th><th>ดาวของรูน</th><th>หินเสริมรูน</th></tr></thead><tbody>${FL.map((F, i) => `<tr><th>${F.name}</th><td>${stg(F.rune)}</td><td>${star(F.stars)}</td><td>${D.runeStone(i + 1)}</td></tr>`).join('')}</tbody></table>
    <p class="note">ชนะได้รอบละ ${D.runeN} เม็ด มีโอกาส ${pct(D.bonus)} ได้รูน 2 เท่า ผ่านระดับไหนครั้งแรกได้ 2 เท่าแน่นอน</p>
    <p class="note"><b class="x4n">ดาวม่วง</b> รูน 6 ดาวมีโอกาส ${p1(RU.row4.odds)} ต่อเม็ดที่จะมีออปชันแถว 4</p><button class="plain" data-act="x4Info" data-back="runeDg">ดูออปชันแถว 4</button></div>
    <div><h3 class="shead">ชุดรูนของแต่ละดัน</h3>${Object.values(DG).filter(d => d.sets).map(d => `<h4>${d.name}</h4>${d.sets.map(k => `<p class="note setl">${ico('s-' + k)}<span><b>${RU.sets[k].name}</b> ${setText(k)}</span></p>`).join('')}`).join('')}</div></div>${OK('ปิด')}`);
}
// รางวัลของดันวัตถุดิบทุกระดับ ปุ่ม i ในหน้าดันเจี้ยนวัตถุดิบ  โอกาสอ่านจาก game.dropHeroes ตัวเดียวกับที่สุ่มจริง
function matDgInfo() {
  const lv = FL.map((F, i) => i + 1), grp = {}; // ดันที่ของและโอกาสเท่ากันทุกระดับใช้ตารางเดียวกัน
  for (const id of Object.keys(DG).filter(id => DG[id].mat)) { const all = lv.map(f => game.dropHeroes(id, f)), k = JSON.stringify([heroDg(id), lv.map(f => game.matDrop(id, f)), all.map(o => o && Object.entries(o).map(([r, q]) => [r, q.p]))]); (grp[k] = grp[k] || { all, l: [] }).l.push(id); }
  const part = ({ all, l }) => { const hero = heroDg(l[0]), rs = hero ? [...new Set(all.flatMap(o => Object.keys(o)))] : [];
    return `<div><h4>${l.map(id => `<span>${hero ? elk(DG[id].mat) : matIco(DG[id].mat)}${DG[id].name}</span>`).join('')}</h4><table class="hprice"><thead><tr><th>ระดับ</th>${FL.map(F => `<th>${F.name}</th>`).join('')}</tr></thead><tbody><tr><th>${hero ? 'ได้' : 'หิน'}</th>${lv.map(f => `<td>${game.matDrop(l[0], f)}${hero ? ' ตัว' : ''}</td>`).join('')}</tr>${rs.map(k => `<tr><th>${k}</th>${all.map(o => `<td>${o[k] ? o[k].p + '%' : '-'}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`; };
  const who = Object.keys(DG).filter(heroDg).map(id => `<p class="rdn">${elk(DG[id].mat)}<span>${Object.values(game.dropHeroes(id, FL.length)).map(q => `${rar(q.ids[0])} ${q.ids.map(i => H[i].name).join(' ')}`).join('<br>')}</span></p>`).join('');
  show('รางวัลดันเจี้ยนวัตถุดิบ', `<p class="note" style="margin-top:0">มีโอกาส ${pct(DATA.dungeon.bonus)} ได้ของ 2 เท่า ผ่านระดับไหนครั้งแรกได้ 2 เท่าแน่นอน</p><div class="rdg mdg"><div>${Object.values(grp).map(part).join('')}<p class="note">ความยากเท่ากับด่าน ${FL.map(F => `${F.name} ${stg(F.lv)}`).join(', ')}</p></div><div><h3 class="shead">ตัวละครที่ได้</h3>${who}</div></div>${OK('ปิด')}`);
}
// รางวัลของดันทองทุกระดับ ปุ่ม i ในหน้าดันเจี้ยนทอง
function goldDg() {
  show('รางวัลดันเจี้ยนทอง', `<table class="hprice"><thead><tr><th>ระดับ</th><th>เท่ากับด่าน</th><th>ทองที่ได้ตอนนี้</th></tr></thead><tbody>${FL.map((F, i) => `<tr><th>${F.name}</th><td>${stg(F.lv)}</td><td>${fmt(game.goldDrop(i + 1))}</td></tr>`).join('')}</tbody></table>
    <p class="note">ทองคิดจากด่านไกลสุดที่ผ่าน ยิ่งไปไกลยิ่งได้มาก</p><p class="note">มีโอกาส ${pct(DATA.dungeon.bonus)} ได้ทอง 2 เท่า ผ่านระดับไหนครั้งแรกได้ 2 เท่าแน่นอน</p><p class="note">ชนะได้วันละ ${game.keyMax('gold')} ครั้ง แพ้ไม่เสียสิทธิ์</p>${OK('ปิด')}`);
}
// ตารางออปชันแถว 4 ทุกชนิด อ่านจาก DATA.runes.row4  back = ชื่อ ACT ของหน้าที่จะกลับไป
function x4Info(back) {
  const R = RU.row4, col = k => X4[k].colors.map(c => RU.colors[c].name.replace('รูน', '')).join(' ');
  show('ออปชันแถว 4', `<p class="skt"><b class="x4n">ดาวม่วง</b> = รูนที่มีแถว 4 ได้จากรูน 6 ดาวในดันรูนระดับ${FL[FL.length - 1].name} โอกาส ${p1(R.odds)} ต่อเม็ด สุ่มใหม่ไม่ได้</p>
    ${Object.keys(X4).map(k => `<div class="x4k"><p><b>${X4[k].name}</b><small>${col(k)}</small></p><span>${X4[k].text}</span><p class="x4v">${X4[k].v.map((v, i) => `<span><small>Lv.${i + 1}</small>${x4Num(k, v)}</span>`).join('')}</p></div>`).join('')}
    <p class="note">โอกาสได้ ${R.lv.map((p, i) => `Lv.${i + 1} ${p}%`).join(' ')} ใส่หลายเม็ดบวกกันได้ และตีบวกแล้วค่าแถว 4 ไม่เพิ่ม</p>${back ? `<div class="go"><button class="btn gold" data-act="${back}">กลับ</button></div>` : OK('ปิด')}`);
}
let bagBack = ''; // ดันเจี้ยนที่จะกลับไปหลังแยกรูนตอนคลังเต็ม
const bagStop = (d, id) => !d.ok && game.dgType(id) === 'rune' && game.bagFull();
// กวาดล้างใช้ได้เฉพาะพรีเมียม+ (ผู้ใช้กำหนด 2027-01-02) คนที่ไม่มีแตะแล้วเห็นหน้านี้ ลงสู้เองได้ของเท่ากัน
function sweepAsk(id, f) {
  show('กวาดล้าง', `<p class="rmsg">${ico('plus')} <b>สิทธิ์ของพรีเมียม+</b></p><p>เก็บของจากระดับที่ผ่านแล้วได้ทันที ไม่ต้องลงสู้ ใช้กุญแจและได้ของเท่ากับลงสู้เอง</p><div class="go two">${Pay.mode === 'off' ? `<button class="btn quiet" data-floor="${id}:${f}">กลับ</button>` : '<button class="btn gold" data-tab="shop">ไปร้านค้า</button>'}<button class="btn red" data-enter="${id}:${f}">เข้าสู้</button></div>`);
}
// คลังรูนเต็ม ถามก่อนลงดันรูน ไม่ให้รูนถูกแยกโดยไม่รู้ตัว (ผู้ใช้แจ้ง 2026-12-29)
function bagAsk(id, f, go) {
  show('คลังรูนเต็ม', `<p class="rmsg">${ico('runebag')} <b>${game.bagN()}/${RU.bag}</b> เม็ด</p><p>รูนที่ได้รอบนี้จะไม่เข้าคลัง แต่ถูกแยกเป็นหินเสริมรูนทั้งหมด แยกหรือแปลงรูนที่ไม่ใช้ก่อน แล้วค่อยลงดันเจี้ยน</p><div class="go two"><button class="btn quiet" data-${go}="${id}:${f}" data-ok="1">ลงต่อ<small>รูนกลายเป็นหิน</small></button><button class="btn gold" data-bulk="${id}:${f}">แยกรูนก่อน</button></div>`);
}
function runeBulk(msg = '') {
  at = null;
  show('แยก/แปลงรูน', `<table class="bulk"><tbody>${[1, 2, 3, 4, 5, 6].map(n => { const l = game.spare(n); return `<tr><td>${n} ดาว<small>${l.length} เม็ด</small></td><td>${RU.fuse[n] ? `<button class="plain mini" data-fuse="${n}" ${l.length < RU.fuse[n] ? 'disabled' : ''}>แปลง ${RU.fuse[n]} → 1</button>` : ''} <button class="plain mini warn" data-meltall="${n}" ${l.length ? '' : 'disabled'}>แยก +${l.length * n * n}</button></td></tr>`; }).join('')}</tbody></table>
    <p class="rmsg" role="status">${msg}</p><p class="note">แปลงแล้วได้ดาวสูงขึ้น 1 สีและชุดสุ่ม แปลงได้สูงสุดเป็น 5 ดาว รูน 6 ดาวหาได้จากดันรูนระดับ${DATA.dungeon.floors[3].name} นับเฉพาะเม็ดที่ไม่ได้ใส่ ไม่ล็อก และยังไม่ตีบวก</p>${bagBack ? `<button class="btn red" data-floor="${bagBack}">กลับไปดันเจี้ยน<small>คลังรูน ${game.bagN()}/${RU.bag}</small></button>` : OK('ปิด')}`);
}
// หน้าต่างเลือกระดับของดันเจี้ยน (ง่าย ปกติ ยาก ฝันร้าย)
// ดันธาตุตกเป็นตัวละคร ไม่ใช่หิน บอกทางไปย่อย (ผู้ใช้ให้เพิ่ม 2026-12-29) จำนวนอ่านจาก DATA.melt
const meltTip = id => { if (!heroDg(id)) return ''; const m = DG[id].mat, n = DATA.helper.map(r => DATA.melt[r]); return `<div class="go melttip">${matIco(m)}<span><b>ตัวซ้ำย่อยเป็น${DATA.mats[m]}ได้</b><small>ตัวละ ${Math.min(...n)}-${Math.max(...n)} ก้อนตามระดับ</small></span><button class="plain mini" data-act="melt">ย่อยฮีโร่</button></div>`; };
function dgInfo(id) {
  const top = game.floorTop(id), done = dgDone(id), art = `background-image:url(assets/dungeons/${dgBoss(id)}.webp)`, type = game.dgType(id);
  open(`<div class="dgb head">${dgBan(id)}</div><button class="orb x" data-close aria-label="ปิด">${ico('close')}</button><div class="paper floors">${FL.map((F, i) => { const f = i + 1, lock = f > top;
    return `<button class="fl h${f} ${f > done && !lock ? 'here' : ''}" data-floor="${id}:${f}" ${lock ? 'disabled' : ''}><span class="art" style="${art}"></span><span class="tag">ความยากด่าน ${stg(game.floorLv(id, f))}</span><span class="get">${dgDrop(id, f)}</span><b class="lvl">${F.name}</b><span class="cost">${lock ? `${ico('lock')}ผ่านระดับ${FL[i - 1].name}ก่อน` : `${f <= done ? '<em>ผ่านแล้ว</em>' : '<em class="x2">ครั้งแรก x2</em>'}${keyCost(type)}`}</span></button>`; }).join('')}${meltTip(id)}</div>`);
  const p = document.querySelector('.floors'), e = p.querySelector('.here') || p.lastElementChild; p.scrollTop = e.offsetTop - p.clientHeight / 2 + e.offsetHeight / 2;
}
// กล่องเลือกทีมในหน้าเตรียมสู้ (ดันเจี้ยนและหอคอย)  el = ธาตุบอส
function squad(id, f, el) {
  const no3 = dgTeam(id), team = game.s.teams[no3], pal = palOf(id), good = t => el && EL[H[t].kind].beats === el, bad = t => el && EL[el].beats === H[t].kind;
  return `<div class="squad"><div class="row"><span class="pw">${ico('battle')}พลังทีม <b>${fmt(pal ? game.withAlly(pal, () => game.power([...team, pal.id])) : game.power(team))}</b></span><button class="plain mini" data-teamfrom="${id}:${f}">${ico('hero')}จัดทีม</button></div>
      <div class="seg wide tnos" role="group" aria-label="เลือกทีมลงดันเจี้ยน">${game.s.teams.map((t, i) => `<button data-dgteam="${id}:${f}:${i}" aria-pressed="${i === no3}" ${t.length ? '' : 'disabled'}>ทีม ${i + 1}${t.length ? '' : '<small>ว่าง</small>'}</button>`).join('')}</div>
      <div class="picks ${SOUL[id] ? 'five' : ''}">${team.map(t => `<div><div class="tile">${portrait(t)}${rim(t, 1)}${elem(t)}${raidOf(id, t) ? raidTag(raidOf(id, t)) : good(t) ? '<i class="adv">ได้เปรียบ</i>' : bad(t) ? '<i class="adv no">เสียเปรียบ</i>' : ''}</div>${stars(game.s.heroes[t].star)}${H[t].name}<small>เลเวล ${game.s.heroes[t].lv}</small></div>`).join('')}${SOUL[id] ? palSlot(id, pal) : ''}</div></div>`;
}
// ---------- หอคอย
const RUN = { el: k => `ต้องมีธาตุ${EL[k].name} 2 คน`, cls: k => `ต้องมีสาย${DATA.classes[k].name} 2 คน`, ssr: n => `SSR ไม่เกิน ${n} คน` };
const ruleText = r => r ? Object.entries(r).map(([k, v]) => RUN[k](v)).join(' ') : '';
const ruleIco = r => r.el ? elk(r.el) : r.cls ? ico(CLS[r.cls]) : '<span class="rar SSR">SSR</span>';
// ของรางวัลเป็นแถว  p = ผลจาก game.prize() หรือ game.gain()
// ฮีโร่ระดับใดก็ได้ (ยังไม่สุ่ม) และหินธาตุครบทุกธาตุ ใช้ภาพเดียว
const mats = m => { const E = Object.keys(EL), n = m && m[E[0]]; return n && E.every(k => m[k] === n) ? [[`<span class="m4">${E.map(matIco).join('')}</span>`, n, 'หินธาตุ ทุกธาตุ'], ...Object.keys(m).filter(k => !E.includes(k)).map(k => [matIco(k), m[k], DATA.mats[k]])] : Object.entries(m || {}).map(([k, v]) => [matIco(k), v, DATA.mats[k]]); };
const heroPz = h => typeof h === 'string' ? [`<span class="qh">${boxPic(h === 'SSR' ? 'ssr' : 'sr')}<em class="rar ${h}">${h}</em></span>`, 1, `ฮีโร่ ${h} สุ่มตัว`] : [portrait(h.id, '') + rar(h.id), h.pack ? h.pack + ' ตัว' : h.isNew ? 'ใหม่!' : 'ตัวซ้ำ +1', H[h.id].name];
const prizes = p => [p.hero && heroPz(p.hero), p.ticket && [ico('ticket'), p.ticket, 'ตั๋วสุ่ม'], p.gems && ['<i class="gem"></i>', p.gems, 'เพชร'], ...(typeof p.card === 'object' ? Object.entries(p.card).map(([k, n]) => [portrait('elf_' + k, ''), n, DATA.cards[k]]) : p.card ? [['<span class="pf any"><img src="assets/items/elf_any.webp" alt=""></span>', p.card, 'ภูตธาตุ สุ่มธาตุ']] : []), p.gold && ['<i class="coin"></i>', fmt(p.gold), 'ทอง'], p.stone && [ico('stone'), p.stone, 'หินเสริมรูน'], ...Object.entries(p.key || {}).map(([k, n]) => [ico('key_' + k), n, { rune: 'กุญแจดันรูน', mat: 'กุญแจวัตถุดิบ', gold: 'กุญแจดันทอง' }[k]]), ...Object.entries(p.box || {}).map(([k, n]) => [boxPic(k), n, DATA.boxes[k]]), ...mats(p.mat), p.rune && ['<img class="mat rany" src="assets/items/runes/any.png" alt="">', (p.rune.star || p.rune) + ' ดาว' + (p.runeN > 1 ? ` x${p.runeN}` : ''), 'รูนสุ่มชุด']].filter(Boolean);
const prizeRow = p => prizes(p).map(([i, n]) => `<span>${i}${n}</span>`).join('');
const prizeBox = p => `<div class="pzs">${prizes(p).map(([i, n, t]) => `<div><span class="pz">${i}</span><b>${n}</b><small>${t}</small></div>`).join('')}</div>`;
const foeFace = F => F.heroes ? `<span class="ff">${F.heroes.map(id => portrait(id, formOf(F.star))).join('')}</span>` : `<img src="assets/enemies/boss_faces/${F.boss}.png" alt="">`;
function towerPage() {
  const T = DATA.tower, done = game.s.tower, next = game.towerNext(), ten = Math.floor(((next || T.max) - 1) / 10) * 10, now = game.dg && game.dg.id === 'tower';
  const rows = Array.from({ length: 10 }, (_, i) => { const f = ten + 10 - i, F = Core.towerFloor(f), here = f === next, el = F.el;
    return `<button class="twr ${el} ${F.heroes ? 'duel' : ''} ${here ? 'here' : f <= done ? 'done' : ''}" data-floor="tower:${f}"><span class="tn">${f}</span>${foeFace(F)}<span class="tx"><b>${F.bossName}</b><small>${F.heroes ? '<i class="vs">ทีมฮีโร่</i>' : elk(el)}ด่าน ${stg(F.lv)}</small>${F.rule ? `<em>${ruleIco(F.rule)}${ruleText(F.rule)}</em>` : ''}</span><span class="tp">${f <= done ? '<i class="ok">ผ่านแล้ว</i>' : prizeRow(game.prize(F.prize))}</span></button>`; }).join('');
  return `<div class="dgb tban"><span class="ban"><span class="art" style="background-image:url(assets/dungeons/tower.webp)"></span><span class="ttl"><b>${T.name}</b><small>${next ? `กำลังขึ้นชั้น ${next}` : 'ถึงยอดหอคอยแล้ว'}</small></span></span><span class="dgbar"><b>ผ่าน ${done}/${T.max} ชั้น</b><span><i style="transform:scaleX(${done / T.max})"></i><em>${next ? `รางวัลใหญ่ชั้น ${ten + 10}` : 'ผ่านครบทุกชั้นแล้ว'}</em></span></span></div>
    ${next ? `<button class="btn red tgo" data-floor="tower:${next}" ${now ? 'disabled' : ''}>${now ? 'กำลังสู้อยู่' : `ขึ้นชั้น ${next}`}</button>` : ''}
    <div class="tws">${rows}</div>${ten ? `<p class="note">ชั้น 1 ถึง ${ten} ผ่านครบแล้ว</p>` : ''}<p class="note">ไม่ใช้กุญแจ แพ้แล้วลองใหม่ได้เรื่อยๆ รางวัลได้ชั้นละครั้ง บางชั้นกำหนดว่าต้องพาใครไป ชั้น ${T.hall} ขึ้นไปเจอแต่ทีมฮีโร่ดาวแดงใส่รูน</p>`;
}
// หน้าเตรียมสู้ของหอคอย ชั้นที่ยังไม่ถึงดูข้อมูลได้แต่ยังสู้ไม่ได้
function towerPick(f) { if (dgPick.tower === undefined && !game.towerOk(f, game.s.teams[dgTeam('tower')])) { const i = game.s.teams.findIndex(t => game.towerOk(f, t)); if (i >= 0) dgPick.tower = i; } } // เลือกทีมที่เข้ากติกาให้ก่อน
const ruleRow = (F, ok) => F.rule ? `<p class="trule ${ok ? 'ok' : ''}" role="status">${ruleIco(F.rule)}<span><b>กติกา: ${ruleText(F.rule)}</b>${ok ? 'ทีมนี้ผ่านกติกา' : 'ทีมนี้ยังไม่ผ่าน กดจัดทีมเพื่อเปลี่ยนคน'}</span></p>` : '';
// รูนของทีมศัตรูชั้น 101 ขึ้นไป: ระดับรูนและชื่อชุดที่ใส่
const foeRunes = F => { const l = Object.values(F.runes), n = l.flatMap(r => [...new Set(r.sets)]), S = [...new Set(n)]; return `<p class="frut">ใส่รูน ${l[0].star} ดาว +${l[0].lv} ครบทุกคน<br>${S.map(k => `<span>${ico('s-' + k)}${RU.sets[k].name}</span>`).join('')}</p>`; };
function towerInfo(f) {
  const F = Core.towerFloor(f), el = F.heroes ? null : F.el, next = game.towerNext(), here = f === next, done = f <= game.s.tower;
  towerPick(f);
  const ok = game.towerOk(f, game.s.teams[dgTeam('tower')]);
  open(`<div class="dgb head"><span class="ban"><span class="art" style="background-image:url(assets/dungeons/tower.webp)"></span><span class="tag">${F.bossName}</span><span class="ttl"><b>ชั้น ${f}</b><small>${el ? elk(el) : ''}${DATA.tower.name}</small></span></span></div><button class="orb x" data-close aria-label="ปิด">${ico('close')}</button><div class="paper prep"><div class="row"><h2>ชั้น ${f}</h2>${el ? `<img class="bface" src="assets/enemies/boss_faces/${F.boss}.png" alt="">` : ''}</div>
    ${F.heroes ? `<div class="squad enemy"><b>คู่ต่อสู้: ${F.bossName}</b><div class="picks p4">${F.heroes.map(id => `<span><span class="tile">${portrait(id, formOf(F.star))}${rim(id, 1)}${elem(id)}</span>${stars(F.star)}<b>${H[id].name}</b><small>${DATA.classes[H[id].cls].name}</small>${F.runes ? `<i class="fru">${[...new Set(F.runes[id].sets)].map(k => ico('s-' + k)).join('')}</i>` : ''}</span>`).join('')}</div>${F.runes ? foeRunes(F) : ''}</div>` : ''}
    ${squad('tower', f, el)}
    ${ruleRow(F, ok)}
    <table><tbody><tr><td>ความยาก</td><td>เท่ากับด่าน ${stg(F.lv)}</td></tr>${el ? `<tr><td>ธาตุบอส</td><td>${EL[el].name}${loses(el) ? ` (แพ้ธาตุ${EL[loses(el)].name})` : ''}</td></tr>` : ''}${prizes(game.prize(F.prize)).map(([i, n, t]) => `<tr><td>${i} ${t}</td><td>${n}</td></tr>`).join('')}</tbody></table>
    <p class="note">${done ? 'รับรางวัลชั้นนี้ไปแล้ว' : here ? 'แพ้ไม่เสียอะไร ลองใหม่ได้ทันที' : `ต้องผ่านชั้น ${f - 1} ก่อน`}</p>
    <div class="go"><button class="btn red" data-enter="tower:${f}" ${ok && game.canEnter('tower', f) ? '' : 'disabled'}>${game.dg ? 'กำลังสู้อยู่' : done ? 'ผ่านแล้ว' : 'เข้าสู้'}</button></div></div>`);
}
// ผ่านชั้นแล้ว: เลือกหรือแก้ทีมของชั้นถัดไปได้ในหน้านี้เลย (ผู้ใช้ให้เพิ่ม 2026-12-28)  wonNow = ผลที่โชว์อยู่ ใช้วาดใหม่ตอนสลับทีม
let wonNow = null;
function towerWon(o) {
  const next = game.towerNext(), l = o.prize.runes || []; at = null; wonNow = o; if (next) towerPick(next);
  const F = next && Core.towerFloor(next), ok = next && game.towerOk(next, game.s.teams[dgTeam('tower')]);
  show(`ผ่านชั้น ${o.f}!`, `<div class="twon">${prizeBox(o.prize)}${l.length ? `<div class="bag won">${l.map(r => `<div>${tile(r, r.melted ? 'disabled' : undefined)}<b>${RU.sets[r.set].name}</b>${r.melted ? '<small>คลังเต็ม แยกแล้ว</small>' : ''}</div>`).join('')}</div>` : ''}</div>
    ${next ? `<div class="tnext"><div class="row foerow"><span><b>ชั้น ${next}</b> ${foes(F)}</span><button class="plain mini" data-floor="tower:${next}">${ico('info')}รายละเอียด</button></div>${squad('tower', next, F.heroes ? null : F.el)}${ruleRow(F, ok)}</div>` : '<p class="note">ถึงยอดหอคอยแล้ว เก่งมาก!</p>'}
    <div class="go ${next ? 'two' : ''}">${next ? `<button class="btn quiet" data-close>ปิด</button><button class="btn red" data-enter="tower:${next}" ${ok ? '' : 'disabled'}>ขึ้นชั้น ${next}</button>` : OK('ตกลง')}</div>`);
}
// ---------- เช็คชื่อ 28 วัน: ขึ้นตอนเข้าเกมถ้าวันนี้ยังไม่รับ เปิดซ้ำได้จากหน้าภารกิจ  got = ของที่เพิ่งได้, at = ช่องที่แตะดู
function checkShow(got, at) {
  const C = DATA.checkin, can = game.canCheck(today()), n = game.checkAt(), done = !can && !n && game.s.checkin.n ? C.length : n; // ครบรอบวันนี้: โชว์ครบทุกช่องก่อนขึ้นรอบใหม่
  const cur = at ?? (can ? n : Math.max(0, done - 1)), top = prizes(got || game.prize(C[cur])), word = got ? 'วันนี้ได้รับ' : can && cur === n ? 'รางวัลวันนี้' : `รางวัลวันที่ ${cur + 1}`;
  const cell = (p, i) => { const old = i < done, now = can && i === n, l = prizes(game.prize(p)); return `<button data-ck="${i}" class="${old ? 'old' : now ? 'now' : ''} ${i % 7 === 6 ? 'big' : ''}" aria-pressed="${i === cur}" aria-label="วันที่ ${i + 1} ${l.map(([, v, t]) => `${t} ${v}`).join(' ')} ${old ? 'รับแล้ว' : now ? 'รับได้วันนี้' : ''}"><small>${i + 1}</small><span class="pz">${l[0][0]}</span><b>${l.length > 1 ? 'ชุดใหญ่' : p.runeN ? p.runeN + ' เม็ด' : l[0][1]}</b>${old ? `<i class="ckd"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 13l5 5L20 6"/></svg></i>` : ''}</button>`; };
  show(`รางวัลเช็คชื่อ ${C.length} วัน`, `<div class="cktop"><small>${word}</small><div class="ckp">${top.map(([ic]) => `<span class="pz">${ic}</span>`).join('')}</div><b>${top.map(([, v, t]) => `${t} ${v}`).join(' · ')}</b></div><div class="chk">${C.map(cell).join('')}</div>
    <p class="note">ขาดวันไหนไม่ต้องเริ่มใหม่ ครบ ${C.length} วันแล้ววนรอบใหม่</p>
    <div class="go">${can ? '<button class="btn gold" data-act="check">รับของวันนี้</button>' : OK(got ? 'ตกลง' : `มารับใหม่หลัง ${DATA.resetHour}:00 น.`)}</div>`);
}
// หน้าเตรียมสู้: ทีม ของที่ได้ และปุ่มเข้าสู้
function floorInfo(id, f) {
  if (id === 'tower') return towerInfo(f); if (SOUL[id]) return soulInfo(id);
  const d = DG[id], F = FL[f - 1], type = game.dgType(id), el = DATA.monEl[dgBoss(id)], done = f <= dgDone(id), no = !game.canEnter(id, f);
  const drop = d.gold ? `<tr><td><i class="coin"></i> ทอง</td><td>${fmt(game.goldDrop(f))}</td></tr>` : heroDg(id) ? `<tr><td>ได้${dropName(id)}</td><td>${game.matDrop(id, f)} ตัว</td></tr>` : d.mat ? `<tr><td>${matIco(d.mat)}${DATA.mats[d.mat]}</td><td>${game.matDrop(id, f)}</td></tr>`
    : `<tr><td>รูนที่ได้</td><td>${DATA.dungeon.runeN} เม็ด (${Object.keys(F.stars).join('-')} ดาว)</td></tr><tr><td>คลังรูน</td><td>${game.bagN()}/${RU.bag}${game.bagFull() ? ' (เต็ม)' : ''}</td></tr>`;
  open(`<div class="dgb head">${dgBan(id)}</div><button class="orb x" data-close aria-label="ปิด">${ico('close')}</button><div class="paper prep"><div class="row"><h2>ระดับ<span class="h${f}">${F.name}</span></h2></div>
    ${squad(id, f, el)}
    <table><tbody><tr><td>ความยาก</td><td>เท่ากับด่าน ${stg(game.floorLv(id, f))}</td></tr><tr><td>ธาตุบอส</td><td>${EL[el].name}${loses(el) ? ` (แพ้ธาตุ${EL[loses(el)].name})` : ''}</td></tr>${drop}</tbody></table>
    ${done ? '' : `<p class="note">ผ่านครั้งแรกได้${d.gold ? 'ทอง 2 เท่าแน่นอน' : heroDg(id) ? 'ตัวละคร 2 เท่าแน่นอน' : d.mat ? 'วัตถุดิบ 2 เท่าแน่นอน' : 'รูน 2 เท่าแน่นอน'}</p>`}${no ? `<p class="note"><b>${game.dg ? 'กำลังสู้ในดันเจี้ยนอยู่' : d.gold ? `วันนี้ครบแล้ว กลับมาเต็มเวลา ${DATA.resetHour}:00 น.` : `กุญแจหมด กลับมาเต็มเวลา ${DATA.resetHour}:00 น.`}</b></p>` : ''}
    <div class="${done ? 'two' : ''} go">${done ? `<button class="btn ${game.canSweep() ? 'blue' : 'quiet'}" data-sweep="${id}:${f}" ${game.canSweep() ? '' : 'aria-label="กวาดล้าง ต้องมีพรีเมียม+"'} ${no ? 'disabled' : ''}>กวาดล้าง<small>${game.canSweep() ? keyCost(type) : ico('plus')}</small></button>` : ''}<button class="btn red" data-enter="${id}:${f}" ${no ? 'disabled' : ''}>เข้าสู้<small>${keyCost(type)}</small></button></div></div>`);
}
function lootShow(o) {
  if (o.id === 'tower') return towerWon(o); if (o.soul) return soulWon(o);
  const f = o.f, next = o.first && f < FL.length ? f + 1 : f, type = game.dgType(o.id); at = null;
  show(o.first ? 'ผ่านครั้งแรก!' : o.gold ? 'ได้รับทอง' : o.heroes ? 'ได้รับตัวละคร' : o.mat ? 'ได้รับวัตถุดิบ' : 'ได้รับรูน', (o.gold ? `<div class="matwon"><i class="coin big"></i><b>ทอง +${fmt(o.gold)}</b>${o.lucky ? '<em>โชคดี ได้ 2 เท่า!</em>' : ''}<small>วันนี้เหลืออีก ${game.keys('gold')} ครั้ง</small></div>` : o.heroes ? `${o.lucky ? '<p class="rmsg">โชคดี ได้ 2 เท่า!</p>' : ''}<div class="bag won hwon">${o.heroes.map(q => `<div><span class="tile">${portrait(q.id, '')}${rim(q.id, 1)}${rar(q.id)}</span><b>${H[q.id].name}</b><small>${q.isNew ? '<em>ฮีโร่ใหม่!</em>' : `ตัวซ้ำ มี ${game.s.heroes[q.id].dup}`}</small></div>`).join('')}</div><button class="plain mini" data-act="melt">ย่อยเป็นหินธาตุ</button>` : o.mat ? `<div class="matwon"><img src="assets/items/materials/${o.mat}.png" alt=""><b>${DATA.mats[o.mat]} +${o.n}</b>${o.lucky ? '<em>โชคดี ได้ 2 เท่า!</em>' : ''}<small>มีทั้งหมด ${fmt(game.mat(o.mat))}</small></div>`
    : `${o.lucky ? '<p class="rmsg">โชคดี ได้รูน 2 เท่า!</p>' : ''}${o.runes.filter(r => r.x).map(r => `<div class="x4w"><h3>ได้รูนดาวม่วง มีแถว 4!</h3><div class="rgi">${tile(r)}<div><b>${runeName(r)}</b>${r.sub.map(q => `<p><span>${RU.stats[q[0]].name}</span><span>+${p2(q[1])}</span></p>`).join('')}${x4Line(r)}</div></div><small>ล็อกไว้ให้แล้ว กันเผลอแยก</small></div>`).join('')}<div class="bag won many">${o.runes.map(r => `<div>${tile(r, r.melted ? 'disabled' : undefined)}<b>${RU.sets[r.set].name}</b>${r.melted ? '<small>คลังเต็ม แยกแล้ว</small>' : ''}</div>`).join('')}</div><p class="rmsg">${ico('stone')} หินเสริมรูน +${o.stone}</p>`) + `
    ${o.heroes ? `<div class="go ${game.canEnter(o.id, next) ? 'two' : ''}">` : ''}${game.canEnter(o.id, next) ? next > f ? `<button class="btn red" data-enter="${o.id}:${next}">ไประดับ${FL[next - 1].name}</button>` : `<button class="btn ${game.canSweep() ? 'blue' : 'red'}" data-${game.canSweep() ? 'sweep' : 'enter'}="${o.id}:${f}">${game.canSweep() ? 'กวาดล้างอีก' : 'สู้อีกครั้ง'}<small>${type === 'gold' ? '' : keyIco(type) + '1 '}(เหลือ ${game.keys(type)})</small></button>` : ''}<button class="btn gold" data-close>ตกลง</button>${o.heroes ? '</div>' : ''}`);
}
// แตะครั้งแรกถามยืนยัน แตะซ้ำใน 4 วินาทีจึงทำจริง
let sure = { b: null, t: 0 };
const twice = (b, text) => { if (sure.b === b && Date.now() - sure.t < 4000) { sure.b = null; return true; } sure = { b, t: Date.now() }; b.textContent = text; return false; };
const formOf = star => { const i = Core.starInfo(star); return i.tier ? i.id : ''; };
let tapFx = null; // กำลังเล่นฉากอยู่: แตะ = เร่งฉากก่อน ยังไม่ไปการ์ดถัดไป
const still = matchMedia('(prefers-reduced-motion: reduce)');
function nextReveal() { const f = queue.shift(); f ? f() : dlg.close(); }
// ---------- อัพดาว
// หน้าต่างอัพดาวแบบ Knights Chronicle: การ์ดก่อน > หลัง, หิน + ช่องตัวละคร, รายชื่อตัวที่ใส่ได้
let feed = []; // ตัวที่ใส่ในช่องแล้ว
const card = (id, star) => `<span class="hc ${ELEM[id]} ${formOf(star)}">${card3(id, formOf(star))}${rim(id)}${elem(id)}<span class="foot">${stars(star)}<b>Lv. ${game.s.heroes[id].lv}</b></span></span>`;
// รูปและชื่อของที่ใส่ช่อง: ฮีโร่ หรือภูตธาตุ (id = card_<ธาตุ>)
const cardKind = id => id.startsWith('card_') ? id.slice(5) : '', feedName = id => cardKind(id) ? DATA.cards[cardKind(id)] : H[id].name;
const cardPic = k => portrait('elf_' + k, '') + rim('elf_' + k, 1);
const feedPic = id => cardKind(id) ? cardPic(cardKind(id)) : portrait(id, '') + rim(id, 1);
// หน้าต่างรีเซ็ตดาวและรีเซ็ตเลเวล  k = 'star' | 'lv' (ไม่มีดาวให้รีเซ็ตมีแค่เลเวล)
const resetTabs = (k, id) => `<div class="seg wide" role="group" aria-label="รีเซ็ตอะไร">${[['star', 'ดาว', game.resetGain(id)], ['lv', 'เลเวล', game.lvBack(id)]].map(([t, n, on]) => `<button data-act="reset_${t}" aria-pressed="${k === t}" ${on ? '' : 'disabled'}>${n}</button>`).join('')}</div>`;
const capNext = id => DATA.starTiers[Core.starInfo(game.s.heroes[id].star).tier + 1].name + ' 1'; // ดาวที่ต้องถึงก่อนอัปเลเวลต่อได้
// เลเวลตันแต่วัตถุดิบอัพดาวครบ: แถบพาไปแท็บอัพดาว บอกด้วยว่าอัพแล้วเพดานเลเวลขึ้นไหม (ผู้ใช้ให้เพิ่ม 2026-12-31)
const toStar = id => { if (dlg.open) dlg.close(); if (tab === 'hero' && hid === id) { sub = 'form'; showSub(); } else info(id, 'form'); };
const capStar = id => { if (!game.starReady(id)) return ''; const h = game.s.heroes[id], n = h.star + 1, i = Core.starInfo(n), base = n >= DATA.maxStar ? Infinity : DATA.lvCap.base[i.tier], up = base > game.lvCap(id);
  return `<div class="capst"><div><b>อัพดาวได้เลย วัตถุดิบครบ</b><small>${i.name} ${i.n} ${up ? base < Infinity ? `เลเวลสูงสุดขึ้นเป็น ${base.toLocaleString('en')} ไม่ต้องปลด` : 'ไม่มีเพดานเลเวล ไม่ต้องปลด' : 'เก่งขึ้น แต่เลเวลสูงสุดเท่าเดิม'}</small></div><button class="btn blue" data-act="capStar" data-id="${id}">ไปอัพดาว</button></div>`; };
// ปลดขีดจำกัดเลเวล (DATA.lvCap): เปิดจากปุ่มอัปเลเวลเมื่อถึงเพดาน  ทองเพิ่มระหว่างเปิดค้างไว้ก็อัปเดตเอง
const capBody = id => { const c = game.capCost(id), h = game.s.heroes[id]; if (!c) return ''; const t = Core.starInfo(h.star).tier, max = game.capMax(id), up = DATA.starTiers[t + 1], base = DATA.lvCap.base[t + 1];
  return `<p class="capn"><span>เลเวลสูงสุด</span>${c.from.toLocaleString('en')} ➜ <b>${c.to.toLocaleString('en')}</b></p>
    ${capStar(id)}<div class="rgain"><div><span class="tile"><i class="coin"></i></span><b>ทอง</b><span class="${game.s.gold < c.gold ? 'low' : ''}">${fmt(game.s.gold)}/${fmt(c.gold)}</span></div><div><span class="tile">${matIco(c.mat)}</span><b>${DATA.mats[c.mat]}</b><span class="${c.have < c.n ? 'low' : ''}">${fmt(c.have)}/${fmt(c.n)}</span></div></div>
    <p class="note">${max < Infinity ? `ตอนนี้ปลดได้ถึงเลเวล ${max.toLocaleString('en')} ` : ''}${up && base > c.from ? `อัพดาวถึง${up.name} 1 เลเวลสูงสุดขึ้นเป็น ${base} ให้ฟรี ` : ''}ดาวแดง ${DATA.starsPerTier} ไม่มีเพดาน</p>
    <div class="go two"><button class="btn quiet" data-close>ปิด</button><button class="btn gold" data-act="capGo" data-id="${id}" ${c.ok ? '' : 'disabled'}>${c.ok ? 'ปลดขีดจำกัด' : 'ของยังไม่พอ'}</button></div>`; };
const capShow = id => show('ปลดขีดจำกัด', `<div class="kc"><div class="kcv one">${card(id, game.s.heroes[id].star)}</div></div><div id="capBox" data-id="${id}">${capBody(id)}</div>`);
// ตารางเพดานเลเวล (ใช้ในหน้าคำอธิบายและประกาศ)
const capTable = () => { const C = DATA.lvCap, n = v => v < Infinity ? v.toLocaleString('en') : 'ไม่จำกัด'; return `<table class="nlv"><thead><tr><th>ดาว</th><th>เลเวลสูงสุด</th><th>ปลดได้ถึง</th></tr></thead><tbody>${['เหลือง', 'ม่วง', 'แดง'].map((t, i) => `<tr><td><b>${t}</b></td><td>${n(C.base[i])}</td><td><b>${n(C.max[i])}</b></td></tr>`).join('')}<tr><td><b>แดง ${DATA.starsPerTier}</b></td><td colspan="2">ไม่มีเพดาน</td></tr></tbody></table>`; };
const infoFocus = k => dlg.querySelector(`.itabs [data-act=${k}]`).focus({ focusVisible: false });
// คำอธิบายเงื่อนไขเพดานเลเวล แท็บที่ 2 ของปุ่ม i ในหน้าฮีโร่
function capHelp() {
  const C = DATA.lvCap, own = Object.keys(game.s.heroes), top = own.reduce((a, b) => game.s.heroes[b].lv > game.s.heroes[a].lv ? b : a), lv = game.topLv(), to = Math.floor(lv / C.step) * C.step, n = v => v.toLocaleString('en');
  show('ข้อมูลฮีโร่', `${infoTabs('capHelp')}<div class="news caph">${capTable()}
    <h3 class="shead">ถึงเลเวลสูงสุดแล้วทำอย่างไร</h3><ul><li><b>อัพดาวเป็นสีถัดไป</b> เลเวลสูงสุดขึ้นให้ฟรี</li><li><b>ปลดขีดจำกัด</b> เพิ่มครั้งละ ${C.step} เลเวล ใช้ทองกับหินธาตุของฮีโร่ ยิ่งเลเวลสูงยิ่งแพง</li></ul>
    <h3 class="shead">ปลดตามฮีโร่ที่เลเวลสูงสุด</h3><p>มีฮีโร่ตัวไหนเลเวลสูงกว่าช่อง "ปลดได้ถึง" ตัวอื่นปลดตามได้ถึงเลเวลนั้น ทุกสีดาว</p>
    <p class="capt"><span class="tile">${portrait(top)}</span><span>สูงสุดของคุณ <b>${H[top].name} เลเวล ${n(lv)}</b><br>${to > C.max[0] ? `ดาวเหลือง${to > C.max[1] ? 'และม่วง' : ''}ปลดได้ถึง <b>${n(to)}</b>` : `ถึงเลเวล ${n(C.max[0] + C.step)} เมื่อไร ตัวอื่นเริ่มปลดตามได้`}</span></p>
    <p class="note">${own.some(id => H[id].elf) ? 'ภูตธาตุปลดไม่ได้ มีไว้ใช้อัพดาว ' : ''}ฮีโร่ที่เลเวลเกินอยู่แล้วไม่ถูกลด</p></div><div class="go"><button class="btn gold" data-close>เข้าใจแล้ว</button></div>`);
}
function resetLvShow() {
  const id = hid, h = game.s.heroes[id], n = game.lvBack(id); if (!n) return dlg.close();
  show('รีเซ็ตเลเวล', `${resetTabs('lv', id)}<div class="kc"><div class="kcv rs">${card(id, h.star)}<b class="arr">➜</b><b class="lv1">เลเวล 1</b></div></div>
    <h3 class="shead">ได้คืน</h3><div class="rgain"><div><span class="tile"><i class="coin"></i></span><b>ทอง</b><span>${fmt(n)}</span></div></div>
    <p class="note">ได้ทองที่ใช้อัปเลเวลคืน${DATA.reset.gold === 1 ? 'ครบ' : ` ${Math.round(DATA.reset.gold * 100)}%`} ไม่เสียเพชร ดาว รูน และตัวซ้ำเหมือนเดิม เพดานเลเวลที่ปลดไว้ยังอยู่ เพชรเลเวลที่รับไปแล้วรับซ้ำไม่ได้</p>
    <p class="note warnt">เลเวล ${h.lv.toLocaleString('en')} กลับไปเป็น 1 พลังทีมจะลดลงจนกว่าจะอัปใหม่</p>
    <div class="go two"><button class="btn quiet" data-close>ยกเลิก</button><button class="btn red" data-act="resetLvGo">รีเซ็ต</button></div>`);
}
const feeText = () => `<i class="gem"></i> ${game.resetFee().toLocaleString('en')}${game.resetFee() < DATA.reset.gems ? ` (ราคาช่วง CBT ปกติ ${DATA.reset.gems.toLocaleString('en')})` : ''}`; // ค่ารีเซ็ตดาวแดง
function resetShow() {
  const id = hid, h = game.s.heroes[id], o = game.resetGain(id); if (!o) return resetLvShow(); const red = game.awake(id), poor = game.s.gems < o.gems;
  show('รีเซ็ตดาว', `${resetTabs('star', id)}<div class="kc"><div class="kcv rs">${card(id, h.star)}<b class="arr">➜</b>${card(id, o.star)}</div></div>
    <h3 class="shead">ได้คืน</h3><div class="rgain">${o.dup ? `<div><span class="tile">${feedPic(id)}</span><b>ตัวซ้ำ</b><span>x${o.dup}</span></div>` : ''}${o.n ? `<div><span class="tile">${cardPic(o.card)}</span><b>${DATA.cards[o.card]}</b><span>x${o.n}</span></div>` : ''}${Object.entries(o.mats).map(([k, v]) => `<div><span class="tile">${matIco(k)}</span><b>${DATA.mats[k]}</b><span>x${fmt(v)}</span></div>`).join('')}</div>
    <p class="note">${o.dup ? `ตัวซ้ำของ${H[id].name}ที่ใช้กับดาว${o.star > 1 ? 'แดง' : ''}ได้คืนครบ ${o.n ? 'ตัวอื่นคืนเป็นภูตธาตุ ' : ''}` : ''}${o.n ? `ภูตธาตุใส่ช่องอัพดาวม่วงและแดงของฮีโร่${H[id].element}ได้ทุกตัว และลงสนามได้ ` : ''}เลเวล รูน และตัวซ้ำที่มีอยู่เหมือนเดิม</p>
    <p class="note warnt">กลับไปเป็น${starName(o.star)} พลังลดลง${red ? ' และเสียร่างแดง ร่างม่วง และสกิลอเวค' : formOf(h.star) ? ' และเสียร่างม่วง' : ''}</p>
    ${o.gems ? `<p class="note ${poor ? 'warnt' : ''}">ฮีโร่ดาวแดงใช้ ${feeText()} ในการรีเซ็ต ตอนนี้มี ${game.s.gems.toLocaleString('en')}</p>` : ''}
    <div class="go two"><button class="btn quiet" data-close>ยกเลิก</button><button class="btn red" data-act="resetGo" ${poor ? 'disabled' : ''}>${poor ? 'เพชรไม่พอ' : o.gems ? `<span>รีเซ็ต <i class="gem"></i> ${o.gems.toLocaleString('en')}</span>` : 'รีเซ็ต'}</button></div>`);
}
// จำนวนตัวซ้ำ SSR ที่ใส่เกินจากที่ดาวนี้บังคับ (ดาวเหลืองใช้ตัวซ้ำอยู่แล้ว ไม่นับ) มากกว่า 0 ต้องกดยืนยันอีกครั้ง
const feedOver = id => { const c = game.starCost(id); return c && c.mat && !DATA.helper.includes(H[id].rare) ? Math.max(0, feed.filter(k => k === id).length - c.own) : 0; };
const matDg = m => Object.entries(DG).find(([, d]) => d.mat === m); // [id, ข้อมูล] ของดันเจี้ยนวัตถุดิบที่คู่กับหินชนิดนี้
function feedShow(auto) {
  const id = hid, h = game.s.heroes[id], c = game.starCost(id); if (!c) return dlg.close(); if (auto) feed = game.feedPlan(id, true);
  const l = game.feedList(id), a = game.stat(id), up = game.starGain(id), t = Core.starInfo(h.star + 1), left = x => x.have - feed.filter(k => k === x.id).length, any = l.some(x => x.have), over = feedOver(id), miss = c.mat && H[id].rare === 'SSR' && feed.length < c.slot && left(l[0]) > 0 && !l.some(x => x.id !== id && left(x));
  const mine = [], oth = []; feed.forEach((k, i) => (k === id ? mine : oth).push(i)); const force = c.mat ? c.own : 0, full = x => feed.length >= c.slot || x.id !== id && oth.length >= c.slot - force, slots = Array.from({ length: c.slot }, (_, i) => i < force ? mine.shift() : oth.length ? oth.shift() : undefined).map((v, i) => i >= force && v === undefined ? mine.shift() : v), save = h.dup - feed.filter(k => k === id).length < game.ownLater(id) && feed.filter(k => k === id).length > force; // ช่องแรกๆ บังคับตัวซ้ำของตัวเอง
  show('อัพดาว', `<div class="kc"><div class="kcv">${card(id, h.star)}<b class="arr">➜</b>${card(id, h.star + 1)}<div class="kcb"><b>พลังเพิ่ม</b><span>${ico('atk')}+${fmt(a.atk * (up - 1))}</span><span>${ico('hp')}+${fmt(a.hp * (up - 1))}</span>${t.n === 1 ? `<b>โบนัสอัพดาว</b><span>${t.id === 'red' ? 'ร่างแดง<br>สกิลอเวค' : 'ร่างม่วง<br>ชุดใหม่'}</span>` : ''}</div></div>
    <div class="kcn">${c.mat ? `<button class="kcm ${c.have < c.n ? 'low' : ''}" data-go="mats" data-mat="${c.mat}" aria-label="${DATA.mats[c.mat]} ${c.have}/${c.n} ไปดัน${matDg(c.mat)[1].name}">${matIco(c.mat)}<b>${fmt(c.have)}/${fmt(c.n)}</b></button><b class="kcp">+</b>` : ''}<div class="kcs"><b>${c.mat ? 'ตัวละครที่ใช้' : 'ตัวซ้ำที่ใช้'} ${feed.length}/${c.slot}</b><div>${slots.map((v, i) => v !== undefined ? `<button class="tile" data-fout="${v}" aria-label="เอา${feedName(feed[v])}ออก">${feedPic(feed[v])}</button>` : i < force ? `<span class="tile no own" aria-label="ช่องนี้ต้องใช้ตัวซ้ำของ${H[id].name}">${portrait(id, '')}<em>ตัวซ้ำ</em></span>` : `<span class="tile no">${i + 1}</span>`).join('')}</div></div></div></div>
    <h3 class="shead">เลือกฮีโร่ที่จะใช้</h3>${any ? `<div class="kcl">${l.filter(x => x.have).map(x => `<button data-fput="${x.id}" ${left(x) && !full(x) ? '' : 'disabled'} aria-label="ใส่${feedName(x.id)} เหลือ ${left(x)}"><span class="tile">${feedPic(x.id)}${x.card ? '' : rar(x.id)}<b class="cnt">x${left(x)}</b></span>${feedName(x.id)}</button>`).join('')}</div>` : '<p class="kce">ไม่มีฮีโร่ที่ใช้อัพดาวได้</p>'}
    ${force ? `<p class="note ${h.dup < force ? 'warnt' : ''}"><b>ดาวนี้ต้องใช้ตัวซ้ำของ${H[id].name} ${force} ตัว</b> (มี ${h.dup || 0})${c.slot > force ? ` ที่เหลืออีก ${c.slot - force} ช่องใช้ตัวธาตุเดียวกันได้` : ''}</p>` : ''}${over ? `<p class="note warnt"><b>กำลังใช้ตัวซ้ำ SSR ${over} ตัวที่ดาวนี้ไม่บังคับ</b> แตะรูปในช่องเพื่อเอาออก</p>` : miss && feed.length >= force ? `<p class="note warnt">ตัวธาตุและการ์ดไม่พอ ช่องที่ว่างจะใช้ตัวซ้ำ SSR ของ${H[id].name}แทนได้ แต่ต้องแตะใส่เอง</p>` : ''}${save && c.mat ? `<p class="note warnt">ดาวต่อๆ ไปต้องใช้ตัวซ้ำของ${H[id].name}อีก ${game.ownLater(id)} ตัว ควรใช้ตัวธาตุเดียวกันแทนถ้ามี</p>` : ''}
    <p class="note">${c.mat ? `ใช้ตัวซ้ำของ${H[id].name} ตัวซ้ำของ N R SR ${H[id].element} หรือ${DATA.cards[H[id].kind]}` : `ดาวเหลืองใช้ตัวซ้ำของ${H[id].name}เท่านั้น`} ฮีโร่ที่เล่นอยู่ไม่หาย${c.mat ? ` ${DATA.mats[c.mat]}ได้จาก${matFrom(c.mat)}` : ''}</p>
    <div class="go two"><button class="btn blue" data-act="feedAuto" ${any ? '' : 'disabled'}>เลือกให้</button><button class="btn gold" data-act="feedGo" ${feed.length === c.slot && game.matReady(id) ? '' : 'disabled'}>อัพดาว</button></div>`);
  $('dlgBody').insertAdjacentHTML('beforeend', helpBtn('starHelpIn'));
}
// คำอธิบายวิธีอัพดาวสำหรับผู้เล่นใหม่  back = เปิดจากหน้าต่างอัพดาว มีปุ่มกลับ  ตัวเลขทั้งหมดอ่านจาก DATA
function starHelp(back) {
  const h = game.s.heroes[hid], S = DATA.starStart, P = DATA.starsPerTier, el = H[hid].element, nx = game.starCost(hid) && Core.starInfo(h.star + 1), R = DATA.helper.join(' ');
  const help = Object.keys(H).filter(k => k !== hid && H[k].kind === H[hid].kind && DATA.helper.includes(H[k].rare)), U = DATA.starUp, own = k => U[k].own?.[H[hid].rare]; // ระดับนี้มีดาวที่บังคับตัวซ้ำของตัวเองหรือไม่
  const step = (n, t, x) => `<div class="hstep"><i>${n}</i><div><b>${t}</b><p>${x}</p></div></div>`;
  const price = (k, name, mat) => `<table class="hprice ${k}"><thead><tr><th>${name}</th>${U[k].slot.map((_, i) => `<th class="${nx && nx.id === k && nx.n === i + 1 ? 'on' : ''}">${i + 1}</th>`).join('')}</tr></thead><tbody>${[...(own(k) ? [['ตัวซ้ำ', own(k)], ['ตัวธาตุ', U[k].slot.map((v, i) => v - own(k)[i])]] : [['ตัวละคร', U[k].slot]]), [mat, U[k].n]].map(([t, l]) => `<tr><th>${t}</th>${l.map((v, i) => `<td class="${nx && nx.id === k && nx.n === i + 1 ? 'on' : ''}">${v.toLocaleString('en')}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  show('วิธีอัพดาว', `<p class="note" style="margin:0 0 8px">ดาวเพิ่มพลังโจมตีและชีวิต ฮีโร่ทุกตัวเริ่มที่ ${S} ดาว อัพสำเร็จเสมอ ไม่เสียเลเวล ไม่ใช้ทอง</p>
    ${step(1, `ดาวเหลือง ${S} ถึง ${P}`, 'ใช้ตัวซ้ำของฮีโร่ตัวนั้น 1 ตัวต่อดาว ตัวซ้ำได้จากการอัญเชิญเจอตัวเดิม')}
    ${step(2, `ดาวม่วง 1 ถึง ${P}`, 'ใช้หินธาตุกับตัวละคร ดวงแรกได้ชุดใหม่ (ร่างม่วง)')}
    ${step(3, `ดาวแดง 1 ถึง ${P}`, 'ใช้หินอเวคกับตัวละคร ดวงแรกได้ร่างแดง และสกิลทั้ง 3 แรงขึ้น')}
    <h3 class="shead">สกิลแรงขึ้นตามดาว</h3><p class="note" style="margin:0">${Core.skillUps(hid).map(u => `${upTag(u)} ${KINDS[u.kind]}: ${u.text}`).join('<br>')}</p>
    <h3 class="shead">ตัวละครที่ใช้ได้</h3><p class="note" style="margin:0">ตัวซ้ำของฮีโร่ตัวนั้น หรือตัวซ้ำของ ${R} ธาตุเดียวกัน (ม่วงและแดงเท่านั้น) ตัวละ 1 ช่อง ฮีโร่ที่เล่นอยู่ไม่หาย</p>${[['purple', 'ดาวม่วง'], ['red', 'ดาวแดง']].filter(([k]) => own(k)).map(([k, n]) => `<p class="note" style="margin:4px 0 0"><b>${n}บังคับตัวซ้ำของ${H[hid].name}: ${own(k).map((v, i) => v ? `ดวงที่ ${i + 1} ใช้ ${v} ตัว` : '').filter(Boolean).join(', ')}</b> ใช้ตัวอื่นหรือภูตธาตุแทนไม่ได้</p>`).join('')}
    <p class="note" style="margin:4px 0 8px">ตัวช่วยของ${H[hid].name} (${el}): <b>${help.map(k => H[k].name).join(' ') || 'ยังไม่มี'}</b></p>
    <h3 class="shead">รีเซ็ตดาว</h3><p class="note" style="margin:0 0 8px">${DATA.reset.full.includes(H[hid].rare) ? `ฮีโร่ ${H[hid].rare} รีเซ็ตกลับไปเหลือง ${S} ได้ตั้งแต่เหลือง ${S + 1} ขึ้นไป ตัวซ้ำของ${H[hid].name}ที่ใช้ไปได้คืนครบ ตัวอื่นคืนเป็นภูตธาตุ` : `ดาวเหลืองรีเซ็ตกลับไปเหลือง ${S} ได้ ตัวซ้ำของ${H[hid].name}ที่ใช้ไปได้คืนครบ ดาวม่วงและแดงรีเซ็ตกลับไปเหลือง ${P} ตัวซ้ำของตัวเองได้คืนเป็นตัวซ้ำ ตัวอื่นคืนเป็นภูตธาตุ`} เอาไปอัพดาวตัวอื่นธาตุเดียวกันต่อได้${DATA.reset.mat ? ' และได้หินคืน' : ''} ดาวเหลืองและม่วงรีเซ็ตฟรี ดาวแดงใช้ ${feeText()}</p>
    <h3 class="shead">หินหาได้จากไหน</h3><p class="note" style="margin:0 0 8px">${DATA.mats[H[hid].kind]}จากการย่อยตัวซ้ำ N R SR ธาตุเดียวกัน หาตัวได้ที่ดัน${Object.values(DG).find(d => d.mat === H[hid].kind).name} หินอเวคจาก${matFrom('soul')}หรือย่อยตัวซ้ำ SSR <button class="plain mini" data-act="melt">ย่อยฮีโร่</button></p>
    <h3 class="shead">ใช้เท่าไรต่อดาว</h3>${price('purple', 'ม่วง', 'หินธาตุ')}${price('red', 'แดง', 'หินอเวค')}${nx && nx.id !== 'gold' ? `<p class="note">ช่องสีทองคือดาวถัดไปของ${H[hid].name}</p>` : ''}
    <div class="go two"><button class="btn blue" data-go="mats" data-mat="${game.starCost(hid)?.mat || H[hid].kind}">ไปหาหิน</button>${back ? '<button class="btn gold" data-act="feedBack">กลับ</button>' : '<button class="btn gold" data-close>เข้าใจแล้ว</button>'}</div>`);
}
// สมุดฮีโร่: ทุกตัวในเกมแยกตามระดับ มีตัวไหนครั้งแรกกดรับเพชรได้ ตัวอื่นแตะดูสกิล
function bookShow() {
  const all = [...Object.keys(H), ...Object.keys(DATA.soon).filter(id => game.s.heroes[id])], has = all.filter(id => game.s.heroes[id]), rd = game.bookReady(), y = dlg.open && dlg.querySelector('.book') ? dlg.querySelector('.paper').scrollTop : 0;
  const cell = id => { const on = !!game.s.heroes[id], r = rd.includes(id), g = DATA.book[H[id].rare]; return `<button class="${r ? 'ready' : on ? '' : 'none'}" ${r ? `data-book="${id}"` : `data-skills="${id}"`} aria-label="${H[id].name} ${r ? `รับเพชร ${g}` : on ? 'รับเพชรแล้ว ดูสกิล' : `ยังไม่มี ได้ครั้งแรกรับเพชร ${g} ดูสกิล`}"><span class="tile"><span class="clip">${portrait(id, '')}</span>${rim(id, 1)}${elem(id)}${on ? '' : ico('lock')}</span><b>${H[id].name}</b><small>${on && !r ? 'รับแล้ว' : `${r ? 'รับ ' : ''}<i class="gem"></i>${g}`}</small></button>`; };
  show('สมุดฮีโร่', `<div class="book"><div class="bkbar"><i style="width:${has.length / all.length * 100}%"></i><b>สะสมแล้ว ${has.length}/${all.length}</b></div><p class="note">ได้ฮีโร่ตัวใหม่ครั้งแรก รับเพชรได้ตัวละ 1 ครั้ง แตะตัวอื่นเพื่อดูสกิล</p>
    ${RARE.map(k => { const l = all.filter(id => H[id].rare === k); return `<h3 class="ghead"><span class="rar ${k}">${k}</span><b>${l.filter(id => game.s.heroes[id]).length}/${l.length}</b><small>ตัวละ <i class="gem"></i>${DATA.book[k]}</small></h3><div class="bk">${l.map(cell).join('')}</div>`; }).join('')}</div>
    <div class="go"><button class="btn ${rd.length ? 'red' : 'gold'}" ${rd.length ? 'data-book="all"' : 'data-close'}>${rd.length ? `รับทั้งหมด <i class="gem"></i> ${gemSum(rd)}` : 'ปิด'}</button></div>`);
  dlg.querySelector('.paper').scrollTop = y;
}
// หน้าต่างย่อยตัวซ้ำ: N R SR เป็นหินธาตุ SSR UR เป็นหินอเวค  (ผู้ใช้ให้ออกแบบใหม่ 2026-12-30)
// แถบบน = หินที่มีและที่จะได้ แตะเพื่อกรอง, การ์ดแยกตามระดับ แตะ = +1 กดค้าง = เพิ่มรัว, แตะแล้วแก้เฉพาะตัวเลข (meltDraw) ไม่วาดใหม่ทั้งหน้า กดค้างจึงไม่หลุด
let melt = {}, mMat = '';
const mSeen = () => game.meltList().filter(x => !mMat || x.mat === mMat), mSpare = l => l.filter(x => x.spare), mFull = l => mSpare(l).length > 0 && mSpare(l).every(x => (melt[x.id] || 0) >= x.spare);
function meltShow(msg = '') {
  const all = game.meltList(); if (mMat && !all.some(x => x.mat === mMat)) mMat = ''; const l = mSeen();
  const cell = x => `<div class="mc" data-mc="${x.id}"><button class="mhit" data-melth="${x.id}:1"><span class="tile">${portrait(x.id, '')}${rim(x.id, 1)}${matIco(x.mat)}</span><b>${H[x.id].name}</b></button><span class="mnum"><button data-melth="${x.id}:-1" aria-label="ลด${H[x.id].name}">−</button><em></em></span></div>`;
  show('ย่อยฮีโร่', `<div class="mstrip" role="group" aria-label="กรองตามหินที่ได้"><button data-mmat="" aria-pressed="${!mMat}"><b>ทุก<br>แบบ</b></button>${Object.keys(DATA.mats).map(k => `<button data-mmat="${k}" aria-pressed="${k === mMat}" aria-label="${DATA.mats[k]}" ${all.some(x => x.mat === k) ? '' : 'disabled'}>${matIco(k)}<small>${fmt(game.mat(k))}</small><em data-mg="${k}"></em></button>`).join('')}</div>
    <p class="mtip ${msg ? 'ok' : ''}" role="status">${msg || 'แตะเพื่อเลือก กดค้างเพื่อเพิ่มรัว ฮีโร่ที่เล่นอยู่ไม่หาย'}</p>
    <div class="mlist">${[...RARE].reverse().map(r => { const g = l.filter(x => H[x.id].rare === r); return g.length ? `<h3 class="ghead"><span class="rar ${r}">${r}</span><small>ตัวละ ${DATA.melt[r]} ก้อน</small><button class="plain mini" data-mrare="${r}"></button></h3><div class="mgrid">${g.map(cell).join('')}</div>` : ''; }).join('') || '<p class="kce">ยังไม่มีตัวซ้ำให้ย่อย<br>ได้ตัวซ้ำจากการอัญเชิญและดันเจี้ยนธาตุ</p>'}</div>
    <div class="go"><p class="mwarn" hidden>สีแดง = ตัวซ้ำที่ยังต้องใช้อัพดาวของตัวเอง ย่อยแล้วเอาคืนไม่ได้</p><div class="two"><button class="btn blue" data-act="meltAll"></button><button class="btn gold" data-act="meltGo"></button></div></div>`);
  meltDraw();
}
function meltDraw() {
  const all = game.meltList(), l = mSeen(), n = Object.values(melt).reduce((a, x) => a + x, 0), gain = n && game.meltGain(melt) || {}, q = t => dlg.querySelector(t); let low = false; if (!q('.mlist')) return;
  for (const k in DATA.mats) { const e = q(`[data-mg="${k}"]`); e.textContent = gain[k] ? '+' + fmt(gain[k]) : ''; }
  for (const x of all) { const k = melt[x.id] || 0, over = k > x.spare, c = q(`[data-mc="${x.id}"]`); low = low || over; if (!c) continue; c.classList.toggle('on', !!k); c.classList.toggle('over', over); c.querySelector('em').textContent = k ? `${k}/${x.have}` : 'x' + x.have; c.querySelector('.mhit').setAttribute('aria-label', `${H[x.id].name} เลือก ${k} จาก ${x.have}`); c.querySelector('.mnum button').disabled = !k; }
  dlg.querySelectorAll('[data-mrare]').forEach(b => { const g = l.filter(x => H[x.id].rare === b.dataset.mrare), s = mSpare(g).reduce((a, x) => a + x.spare, 0); b.disabled = !s; b.textContent = !s ? 'เก็บไว้อัพดาว' : mFull(g) ? 'ยกเลิก' : `เลือก ${s} ตัว`; });
  q('.mwarn').hidden = !low; const a = q('[data-act=meltAll]'), go = q('[data-act=meltGo]'); a.textContent = n ? 'ล้างที่เลือก' : 'เลือกให้ทั้งหมด'; a.disabled = !n && !mSpare(l).length; go.textContent = n ? `ย่อย ${n} ตัว` : 'ย่อย'; go.disabled = !n;
}
function meltAdd(id, n) { const x = game.meltList().find(x => x.id === id); if (!x) return false; const was = melt[id] || 0, k = Math.max(0, Math.min(x.have, was + n)); if (k === was) return false; if (k) melt[id] = k; else delete melt[id]; uiSnd('tap'); meltDraw(); return true; }
// เลือกหรือยกเลิกส่วนที่เหลือใช้ของทั้งระดับ (ไม่แตะตัวที่ต้องเก็บไว้อัพดาว)
function meltRare(r) { const g = mSeen().filter(x => H[x.id].rare === r), off = mFull(g); for (const x of g) if (off) delete melt[x.id]; else if (x.spare) melt[x.id] = Math.max(melt[x.id] || 0, x.spare); meltDraw(); }
// วาดใหม่แล้วคงตำแหน่งเลื่อนและโฟกัสไว้
function feedDraw(sel) { const y = dlg.querySelector('.paper')?.scrollTop || 0; feedShow(); dlg.querySelector('.paper').scrollTop = y; const b = dlg.querySelector(sel); if (b && !b.disabled) b.focus({ preventScroll: true, focusVisible: false }); }
// ฉากดาวขึ้น ถ้าเปลี่ยนสีดาวจะขึ้นเงาดำก่อนแล้วเปิดร่างใหม่
function starShow(o) {
  const t = Core.starInfo(o.star), lure = o.tierUp && !still.matches, col = { gold: 'SSR', purple: 'SR', red: 'RED' }[t.id];
  open(`<button class="reveal upfx ${t.id} ${lure ? 'lure' : ''}" data-next><span class="stand"><span class="rays"></span>${lure ? `<img class="shade" src="assets/heroes/covers/${o.id}.webp" alt=""><b class="stamp">${t.name}</b>` : ''}${standPic(o.id, formOf(o.star))}<canvas id="spark"></canvas></span><span class="plate" style="display:block"><h2>${elem(o.id)}${H[o.id].name}</h2><span class="bigstar">${stars(o.star, true)}</span><p>${o.tierUp ? (t.id === 'red' ? 'ร่างดาวแดง! สกิลทั้ง 3 อเวคแล้ว' : 'ร่างดาวม่วง! ได้ชุดใหม่') : 'อัพเป็น' + starName(o.star)}</p>${o.tierUp && t.id === 'red' ? `<span class="newsk">${Object.keys(KINDS).map(k => `<span><img src="${skImg(o.id, k, true)}" alt="">${H[o.id].skills[k].awake.name}</span>`).join('')}</span>` : ''}${upAt(o.id, o.star)}<span class="gain"><span>${ico('atk')}${fmt(o.a.atk)} → <b>${fmt(o.b.atk)}</b></span><span>${ico('hp')}${fmt(o.a.hp)} → <b>${fmt(o.b.hp)}</b></span></span><span class="tap">แตะเพื่อไปต่อ</span></span></button>`, true);
  if (!lure || still.matches) SND.ok(); if (still.matches) return; Summon.sparks($('spark'), col); if (!lure) return SND.rise(1);
  const e = document.querySelector('.reveal'), go = () => { if (tapFx !== go) return; tapFx = null; e.classList.remove('lure'); SND.burst('SSR'); SND.ok(); }; tapFx = go; SND.rise(3); setTimeout(go, 1700);
}
// ขั้นที่ประกาศทั้งเซิร์ฟเวอร์: แดง 1 และแดง 6 (ต้องตรงกับ indiz.red_star ใน setup.sql)
const redMark = n => { if (!Number.isInteger(n)) return false; const t = Core.starInfo(n); return t.id === 'red' && (t.n === 1 || t.n === DATA.starsPerTier); };
function starUp(pick) { const o = game.starUp(hid, pick); if (!o) return; peek = null; after(); if (redMark(o.star)) sync(); drawSkills(); queue = []; starShow(o); }
// ---------- ภารกิจ: รายวัน รายสัปดาห์ รายเดือน และท้าทาย (ขั้นอารีน่าครั้งแรก เลเวลฮีโร่)
const QT = { day: 'รายวัน', week: 'รายสัปดาห์', month: 'รายเดือน', feat: 'ท้าทาย' }, QGO = { kill: 'battle', ult: 'battle', boss: 'battle', dungeon: 'dgall', arena: 'arena', pull: 'gacha' }; // QGO = ปุ่มไปทำพาไปหน้าไหน
const QWHEN = { day: 'เริ่มใหม่ทุกวัน', week: 'เริ่มใหม่คืนวันอาทิตย์', month: 'เริ่มใหม่คืนวันสุดท้ายของเดือน' };
let qTab = 'day', qSig = '';
const deedSig = () => qTab + game.festReady() + JSON.stringify(game.deeds(today())) + game.canCheck(today()), questN = k => Math.min(game.quest(today(), qTab)[k] || 0, game.questList(qTab)[k].n);
const questRow = (k, d) => { const got = game.quest(today(), qTab).got.includes(k), ok = game.canQuest(k, today(), qTab), n = questN(k), { text, n: need, ...p } = d;
  const btn = got ? '<button class="btn quiet" disabled>รับแล้ว</button>' : ok ? `<button class="btn gold" data-quest="${k}">รับ</button>` : k === 'check' ? `<button class="btn blue" data-act="checkin">ไปทำ</button>` : `<button class="btn blue" data-go="${QGO[k]}">ไปทำ</button>`;
  return `<div class="qrow mq ${got ? 'got' : ok ? 'ok' : ''}"><div><b>${text}</b><span class="qbar"><i id="qb-${k}" style="transform:scaleX(${n / need})"></i><em id="qn-${k}">${n.toLocaleString('en')}/${need.toLocaleString('en')}</em></span><span class="qp">${prizeRow(game.prize(p))}</span></div>${btn}</div>`; };
const clearAt = () => { const C = DATA.clearGift, to = i => stg(i * DATA.perBiome), l = Array.from({ length: C.first }, (_, i) => i + 1); for (let i = C.every, n = 0; n < 3; i += C.every) if (i > C.first) { l.push(i); n++; } return `${l.map(to).join(', ')} และทุก ${C.every} บทต่อไป`; }; // จุดที่แจกตั๋วท้ายบท
const sgName = g => { const t = Core.starInfo(g.star); return `${t.name.replace('ดาว', '')} ${t.n}`; }, sgSum = l => l.reduce((a, g) => a + g.gems, 0); // ชื่อขั้นรางวัลดาว เช่น ม่วง 1
function featRows() {
  const A = DATA.arena, a = game.arenaBox(), L = DATA.starGift, ready = game.firstReady(), wait = id => sgSum(game.starSteps(id)), full = id => (game.s.starGift[id] || 0) >= L.length, ids = game.owned().filter(id => !H[id].elf).sort((x, y) => wait(y) - wait(x) || full(x) - full(y) || game.s.heroes[y].star - game.s.heroes[x].star || game.s.heroes[y].lv - game.s.heroes[x].lv);
  const C = DATA.clearGift, can = game.clearList(), next = game.clearNext(), to = i => stg(i * DATA.perBiome);
  return `<h3 class="shead">ผ่านด่านท้ายบท</h3><p class="note">ผ่านด่าน ${clearAt()} รับด่านละ ${C.ticket} ใบ</p>
    ${can.length ? `<div class="qrow mq ok"><div><b>ผ่านด่าน ${can.length > 5 ? `${can.slice(0, 4).map(to).join(', ')} ถึง ${to(can[can.length - 1])}` : can.map(to).join(', ')}</b><span class="qp">${prizeRow({ ticket: can.length * C.ticket })}</span></div><button class="btn gold" data-act="clearGet">รับ</button></div>` : ''}
    <div class="qrow mq"><div><b>ผ่านด่าน ${to(next)}</b><span class="qp">${prizeRow({ ticket: C.ticket })}</span></div><button class="btn blue" data-go="battle">ไปสู้</button></div>
    <h3 class="shead">ดาวฮีโร่</h3><p class="note">ฮีโร่แต่ละตัวถึงดาวนี้ครั้งแรก รับเพชร ${L.map(g => `${sgName(g)} <i class="gem"></i> ${g.gems.toLocaleString('en')}`).join(' · ')}</p>
    ${ids.map(id => { const n = wait(id), h = game.s.heroes[id], took = game.s.starGift[id] || 0; return `<div class="qrow mq ${full(id) ? 'got' : n ? 'ok' : ''}"><span class="tile">${portrait(id)}</span><div><b>${H[id].name}</b><small class="qst">${stars(h.star)}</small><span class="lvs">${L.map((g, i) => `<i class="${i < took ? 'on' : h.star >= g.star ? 'rd' : ''}">${sgName(g)}</i>`).join('')}</span></div>${full(id) ? '<button class="btn quiet" disabled>ครบแล้ว</button>' : n ? `<button class="btn gold" data-sg="${id}"><span><i class="gem"></i> ${n.toLocaleString('en')}</span></button>` : `<button class="btn blue" data-info="${id}" data-at="form">ไปอัพ</button>`}</div>`; }).join('')}
    <h3 class="shead">ถึงขั้นอารีน่าครั้งแรก</h3>${game.arenaOpen() ? A.tiers.map((t, i) => t.first ? `<div class="qrow mq ${i < a.first ? 'got' : ready.includes(t) ? 'ok' : ''}"><div><b>${t.name}</b><small>${t.from.toLocaleString('en')} คะแนนขึ้นไป</small></div>${i < a.first ? '<button class="btn quiet" disabled>รับแล้ว</button>' : ready.includes(t) ? `<button class="btn gold" data-act="firstGet"><span><i class="gem"></i> ${t.first}</span></button>` : `<button class="btn blue" data-go="arena"><span>ไปสู้ <i class="gem"></i> ${t.first}</span></button>`}</div>` : '').join('') : `<p class="note">ผ่านด่าน ${stg(A.need)} เพื่อเปิดอารีน่า</p>`}`;
}
// จอตั้งเลื่อนทั้งหน้า (.paper) จอนอนเลื่อนเฉพาะรายการ (.qlist)
function questShow(t = qTab) {
  const box = () => ['.paper', '.qlist'].map(q => dlg.querySelector(q)), keep = t === qTab && dlg.open && dlg.querySelector('.quests') ? box().map(e => e.scrollTop) : [0, 0];  qTab = t; qSig = deedSig(); const n = game.deeds(today()), sum = Object.values(n).reduce((a, v) => a + v, 0), can = game.canCheck(today());
  show('ภารกิจ', `<div class="quests">${festBar()}<div class="qchk"><div><b>เช็คชื่อ ${DATA.checkin.length} วัน</b><small>${can ? `รับของวันที่ ${game.checkAt() + 1} ได้แล้ว` : 'วันนี้รับแล้ว'}</small></div><button class="btn ${can ? 'gold' : 'blue'}" data-act="checkin">${can ? 'ไปรับ' : 'ดู'}</button></div>
    <div class="seg wide" role="group" aria-label="ประเภทภารกิจ">${Object.keys(QT).map(k => `<button data-qtab="${k}" class="${n[k] ? 'dot' : ''}" aria-pressed="${k === t}">${QT[k]}</button>`).join('')}</div>
    <div class="qlist">${t === 'feat' ? featRows() : Object.entries(game.questList(t)).map(([k, d]) => questRow(k, d)).join('') + `<p class="note">${QWHEN[t]} เวลา ${DATA.resetHour}:00 น.${t === 'day' ? ` เลเวลผู้เล่นเพิ่ม 1 เลเวลได้ <i class="gem"></i> ${DATA.gemLevel} ด้วย` : ''}</p>`}</div></div>
    <div class="go">${sum ? `<button class="btn gold" data-act="deeds">รับทั้งหมด (${sum})</button>` : OK('ปิด')}</div>`);
  box().forEach((e, i) => { e.scrollTop = keep[i]; });
}
// ระหว่างเปิดหน้าภารกิจค้างไว้: ตัวเลขเดินตามการสู้ มีรางวัลใหม่จึงวาดทั้งหน้า
function questTick() {
  if (!dlg.open || !dlg.querySelector('.quests:not(.fest)')) return; if (deedSig() !== qSig) return questShow(); if (qTab === 'feat') return;
  for (const [k, d] of Object.entries(game.questList(qTab))) { const n = questN(k); set('qn-' + k, `${n.toLocaleString('en')}/${d.n.toLocaleString('en')}`); $('qb-' + k).style.transform = `scaleX(${n / d.n})`; }
}
const got = l => { const o = {}; for (const p of l) for (const k of ['gems', 'ticket', 'gold', 'stone']) if (p[k]) o[k] = (o[k] || 0) + p[k]; after(); SND.gift(); toast('ได้' + prizes(o).map(([, n, t]) => `${t} ${n}`).join(' · ')); }; // รวมของที่ได้แล้วบอกทีเดียว
// ---------- อีเวนต์จำกัดเวลา (DATA.fest) เปิดจากไอคอนพลุในสนามรบ และแถบบนสุดของหน้าภารกิจ
const FE = DATA.fest, FGO = { kill: 'battle', dungeon: 'dgall', arena: 'arena', raid: 'raid' }, fcoin = '<img class="fcoin" src="assets/items/fest_firework.webp" alt="">';
const festDay = n => new Date(Date.parse(FE.start[Core.server]) + n * 864e5).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', timeZone: 'UTC' }); // วันที่ n ของอีเวนต์ (0 = วันแรก)
const festMax = Object.values(FE.earn).reduce((a, e) => a + e.max, 0), festSum = () => Object.keys(FE.earn).reduce((a, k) => a + game.festGot(k), 0);
let fTab = 'earn', fSig = '';
const festSig = () => { const b = game.festBox(); return fTab + JSON.stringify([game.festReady(), b && b.day, game.festAt()]) + (fTab === 'shop' && b ? b.coin : ''); };
const festName = q => q.frame ? `กรอบรูป${DATA.frames[q.frame].name}` : (([, n, t]) => q.rune ? `รูน ${q.rune} ดาว สุ่มชุด` : q.hero ? t : `${t}${n > 1 ? ` ${n}` : ''}`)(prizes(q)[0]);
const festPic = q => q.frame ? `<span class="fpic">${vfr(q.frame)}</span>` : prizes(q)[0][0];
function festRows() {
  const at = game.festAt(), b = game.festBox();
  const gift = b.gift ? '' : `<div class="qrow mq ok"><div><b>ของขวัญปีใหม่</b><span class="qp">${prizeRow(FE.gift)}</span></div><button class="btn gold" data-act="festGift">รับ</button></div>`;
  if (!at.open) return gift + `<p class="note">หมดเวลาเก็บ${FE.coin}แล้ว ยังแลกของได้อีก ${at.shop} วัน</p>`;
  return gift + Object.entries(FE.earn).map(([k, e]) => { const n = game.festGot(k), full = n >= e.max; return `<div class="qrow mq ${full ? 'got' : k === 'login' ? 'ok' : ''}"><div><b>${e.text}</b>${k === 'login' ? '' : `<small>${e.per > 1 ? `ทุก ${e.per} ตัว ได้` : 'ครั้งละ'} ${e.give} ${FE.coin}</small>`}<span class="qbar"><i id="fb-${k}" style="transform:scaleX(${n / e.max})"></i><em id="fn-${k}">${n}/${e.max}</em></span></div>${full ? '<button class="btn quiet" disabled>ครบแล้ว</button>' : k === 'login' ? '<button class="btn gold" data-act="festLogin">รับ</button>' : `<button class="btn blue" data-go="${FGO[k]}">ไปทำ</button>`}</div>`; }).join('') + `<p class="note">เริ่มนับใหม่ทุกวัน เวลา ${DATA.resetHour}:00 น.</p>`;
}
const festGoods = () => { const b = game.festBox(); return Object.entries(FE.shop).map(([k, q]) => { const left = q.get.frame && game.s.frames.includes(q.get.frame) ? 0 : q.max - (b.buy[k] || 0); return `<div class="qrow mq ashop"><span class="aimg">${festPic(q.get)}</span><div>${festName(q.get)}<small>แลกได้อีก ${left}/${q.max}</small></div><button class="btn gold" data-fbuy="${k}" ${game.festCan(k) ? '' : 'disabled'}>${left ? `<span>${fcoin} ${q.cost}</span>` : 'หมดแล้ว'}</button></div>`; }).join(''); };
function festShow(t = fTab, msg = '') {
  if (!game.festBox()) return dlg.open && dlg.querySelector('.fest') ? dlg.close() : toast('อีเวนต์จบแล้ว'); const at = game.festAt(), box = () => ['.paper', '.qlist'].map(q => dlg.querySelector(q)), keep = t === fTab && dlg.open && dlg.querySelector('.fest') ? box().map(e => e.scrollTop) : [0, 0]; fTab = t; fSig = festSig();
  show(FE.name, `<div class="quests fest"><div class="qchk"><div><b class="fhave">${fcoin} <span id="festHave">${fmt(game.festBox().coin)}</span> ${FE.coin}</b><small>${at.open ? `เก็บได้อีก ${at.left} วัน วันนี้ <span id="festDay">${festSum()}</span>/${festMax}` : `ร้านปิดในอีก ${at.shop} วัน`}</small></div></div>
    <div class="seg wide" role="group" aria-label="หน้าอีเวนต์">${[['earn', `หา${FE.coin}`], ['shop', 'แลกของ']].map(([k, n]) => `<button data-ftab="${k}" class="${k === 'earn' && game.festReady() ? 'dot' : ''}" aria-pressed="${k === t}">${n}</button>`).join('')}</div>
    <div class="qlist">${t === 'shop' ? festGoods() + `<p class="note">ร้านปิดวันที่ ${festDay(FE.days + FE.after - 1)} เวลา ${DATA.resetHour}:00 น. ${FE.coin}ที่เหลือจะหายไป</p>` : festRows()}</div></div>
    <p class="rmsg" role="status">${msg}</p><div class="go">${OK('ปิด')}</div>`);
  box().forEach((e, i) => { e.scrollTop = keep[i]; });
}
// ระหว่างเปิดหน้านี้ค้างไว้ ตัวเลขเดินตามการสู้
function festTick() {
  if (!dlg.open || !dlg.querySelector('.fest')) return; if (festSig() !== fSig) return festShow(); set('festHave', fmt(game.festBox().coin)); if ($('festDay')) set('festDay', String(festSum()));
  if (fTab === 'earn' && game.festAt().open) for (const [k, e] of Object.entries(FE.earn)) { const n = game.festGot(k); set('fn-' + k, `${n}/${e.max}`); if ($('fb-' + k)) $('fb-' + k).style.transform = `scaleX(${n / e.max})`; }
}
function festBuy(k) {
  const o = game.festBuy(k); if (!o) return; if (o.full) return festShow('shop', 'คลังรูนเต็ม แยกรูนก่อนแล้วค่อยแลก');
  after(); SND.gift(); sync(); if (o.hero || o.card) { drawSkills(); redraw(); } festShow('shop', o.frame ? 'ได้กรอบรูปแล้ว ใส่ให้แล้ว เปลี่ยนได้ที่รูปโปรไฟล์' : 'ได้' + prizes(o).map(([, n, t]) => `${t} ${n}`).join(' · ')); dlg.querySelector(`[data-fbuy="${k}"]`).focus({ preventScroll: true, focusVisible: false });
}
const festBar = () => { const b = game.festBox(); return b ? `<div class="qchk festbar"><div><b>${fcoin} ${FE.name}</b><small>มี ${fmt(b.coin)} ${FE.coin}</small></div><button class="btn ${game.festReady() ? 'gold' : 'blue'}" data-act="fest">${game.festReady() ? 'ไปรับ' : 'ดู'}</button></div>` : ''; };
// แถบเพชรจากดาวในแท็บอัพดาวของหน้าข้อมูลฮีโร่
const sgBox = id => { const l = game.starSteps(id), next = DATA.starGift[game.s.starGift[id] || 0]; return l.length ? `<button class="btn gold" data-sg="${id}">รับเพชรถึงดาว${sgName(l[l.length - 1])} <i class="gem"></i> ${sgSum(l).toLocaleString('en')}</button>` : next ? `<p class="skt">ถึงดาว<b>${sgName(next)}</b> ครั้งแรก รับ <i class="gem"></i> <b>${next.gems.toLocaleString('en')}</b></p>` : ''; };
let sumNow = null; // ข้ามไปหน้าสรุป
// ราคาบนปุ่มอัญเชิญ: ใช้ตั๋วก่อน ที่ขาดจ่ายเพชร
const pullPay = n => { const c = game.pullCost(n); return `<small>${[c.ticket && `${ico('ticket')} ${c.gems ? c.ticket : `ตั๋ว ${c.ticket} ใบ`}`, c.gems && `<i class="gem"></i> ${c.gems}`].filter(Boolean).join(' + ')}</small>`; };
// การ์ดทีละตัว: SSR ขึ้นเงาดำกับแสงทองก่อน แล้วค่อยเปิดตัว
const heroCardShow = (o, skip = '') => { const k = H[o.id].rare, big = k === 'SSR' && !still.matches; cardHtml(o, k, big, skip); if (!big) GA.card(k); if (still.matches) return; if (k !== 'N') Summon.sparks($('spark'), k); if (!big) return;
    const e = document.querySelector('.reveal'), go = () => { if (tapFx !== go) return; tapFx = null; e.classList.remove('lure'); GA.card('SSR'); }; tapFx = go; setTimeout(go, 1700); };
const cardHtml = (o, k, big, skip) => open(`<button class="reveal ${ELEM[o.id]} ${k} ${big ? 'lure' : ''}" data-next>${o.isNew ? '<span class="new">ใหม่!</span>' : ''}<span class="stand"><span class="rays"></span>${big ? `<img class="shade" src="assets/heroes/covers/${o.id}.webp" alt=""><b class="stamp">SSR</b>` : ''}${standPic(o.id, formOf(o.star))}<canvas id="spark"></canvas></span><span class="plate who1" style="display:block"><h2>${H[o.id].name}${rar(o.id)}</h2><span class="elt">${elem(o.id)}${H[o.id].element}</span><span class="tap">แตะเพื่อไปต่อ</span></span></button>${skip}`, true);
async function doPull(n) {
  const day = today(), first = game.noHero(); if (!game.bannerOn(game.s.banner)) { game.bannerFix(); redraw(); return toast('ตู้นี้ปิดแล้ว'); } if (!game.canPull(n, day)) return toast('ตั๋วหรือเพชรไม่พอ'); const r = await roll(g => g.pull(n, day), { kind: 'pull', n, banner: game.s.banner }); if (!r) return; const up = Member.rolls ? sync() : Promise.resolve(); const hit = n === 10 ? ssrOnly(r.map(o => o.id)) : []; if (hit.length >= DATA.pull.shout) { addShout(game.s.name || NONAME, hit, true); up.then(() => Member.shout(hit)); } drawSkills(); redraw();
  const item = (o, i) => { const d = `style="animation-delay:${i * 60}ms"`;
    return `<div class="it hero ${ELEM[o.id]} ${H[o.id].rare}" ${d}><div class="tile"><span class="clip"><img src="${face(o.id)}" alt=""></span>${rim(o.id, 1)}${rar(o.id)}</div>${H[o.id].name}<br><b>${o.isNew ? 'ใหม่!' : 'ตัวซ้ำ +1'}</b></div>`; };
  const sum = () => open(`<div class="congrats"><h2>ยินดีด้วย!</h2><div class="res ${n === 1 ? 'one' : ''}">${r.map(item).join('')}</div><div class="btns">${game.canPull(n) ? `<button class="btn red" data-pull="${n}">อัญเชิญอีก ${n} ครั้ง${pullPay(n)}</button>` : ''}<button class="btn gold" data-close>ตกลง</button></div></div>`, true);
  const skip = n > 1 ? '<button class="skip" data-skip>ข้ามทั้งหมด</button>' : '';
  queue = r.map(o => () => heroCardShow(o, skip)); queue.push(sum); sumNow = () => { queue = []; tapFx = null; Sound.hush(); sum(); };
  if (still.matches) return nextReveal();
  for (const o of r) new Image().src = `assets/heroes/covers/${o.id}.webp`; // โหลดภาพรอระหว่างเล่นฉากเปิด
  open(`<button class="gate" data-next aria-label="กำลังอัญเชิญ แตะเพื่อเร่ง"><canvas id="gate"></canvas><span class="tap">แตะเพื่อเร่ง</span></button>${skip}`, true); GA.charge(0);
  tapFx = Summon.play($('gate'), r.map(o => H[o.id].rare), { step: GA.charge, burst: GA.open, done: () => { tapFx = null; nextReveal(); } });
}
// ---------- กระเป๋าไอเทม (ปุ่ม #ribSack) รวมของทุกอย่าง แตะแล้วบอกว่าใช้ทำอะไร หาจากไหน และพาไปใช้  ของอ่านจากช่องเซฟเดิม มีแค่กล่องที่เป็นช่องใหม่ (s.boxes)
let sackK = '', boxId = '';
const boxPic = k => `<img class="boxi" src="assets/items/box_${k}.webp" alt="">`;
// [ช่อง (ชื่อเดียวกับ OPS), จำนวน, คำอธิบาย, ข้อความปุ่ม, แอตทริบิวต์ของปุ่ม]
const sackAll = () => {
  const s = game.s, f = game.festBox(), key = (k, what, tabId) => ['key.' + k, game.keys(k), `ใช้${what} ครั้งละ 1 ดอก เต็มที่ ${game.keyMax(k)} ดอก เติมให้ทุกวัน 23:00 น.`, 'ไปใช้กุญแจ', `data-go="${tabId}"`];
  return [['กล่อง', Object.keys(DATA.boxes).filter(k => s.boxes[k]).map(k => ['box.' + k, s.boxes[k], k === 'pick' ? 'เลือกฮีโร่ SSR ได้ 1 องค์' : `ได้ฮีโร่ SSR 1 องค์ จาก ${game.boxIds().length} องค์ โอกาสเท่ากันองค์ละ ${p4(100 / game.boxIds().length)}`, k === 'pick' ? 'เลือกฮีโร่' : 'เปิดกล่อง', `data-act="${k === 'pick' ? 'boxPick' : 'boxOpen'}"`])],
    ['ตั๋วและกุญแจ', [['ticket', s.ticket, 'สุ่มฮีโร่ได้ 1 ครั้งต่อใบ ใช้ได้ทุกตู้ ได้จากภารกิจ เช็คชื่อ และผ่านบท', 'ไปอัญเชิญ', 'data-go="gacha"'],
      key('rune', 'เข้าดันเจี้ยนรูน', 'dungeon'), key('mat', 'เข้าดันเจี้ยนวัตถุดิบ', 'mats'), key('gold', 'เข้าดันเจี้ยนทอง', 'golds'),
      ...(f ? [['fest', f.coin, `แลกของในร้านอีเวนต์ ${FE.name} ก่อนร้านปิด`, 'ไปร้านอีเวนต์', 'data-act="sackFest"']] : []), ['arena.coin', game.arenaBox().coin, 'เหรียญอารีน่า แลกของในร้านอารีน่า ได้จากการสู้และรางวัลจบสัปดาห์', 'ไปร้านอารีน่า', 'data-act="arenaShop"']]],
    ['วัตถุดิบ', [...Object.keys(DATA.mats).map(k => ['mat.' + k, game.mat(k), k === 'soul' ? `ใช้อัพดาวแดงของฮีโร่ทุกธาตุ ได้จาก${matFrom(k)} หรือย่อยตัวซ้ำ SSR` : `ใช้อัพดาวม่วงของฮีโร่ธาตุ${EL[k].name} ได้จาก${matFrom(k)}`, k === 'soul' ? 'ไปหาหินอเวค' : 'ไปย่อยฮีโร่', k === 'soul' ? 'data-go="mats" data-mat="soul"' : 'data-act="melt"']),
      ['stone', s.runes.stone, 'ใช้สุ่มออปชันรองของรูนใหม่ ได้จากการแยกรูน', 'ไปคลังรูน', 'data-go="runes"'],
      ...Object.keys(DATA.cards).map(k => ['card.' + k, s.cards[k] || 0, `ใส่แทนตัวละครตอนอัพดาวฮีโร่ธาตุ${EL[k].name} ได้จากเช็คชื่อ อีเวนต์ และรีเซ็ตดาว`, 'ไปหน้าฮีโร่', 'data-go="heroes"'])]]].filter(g => g[1].length);
};
const sackName = k => k === 'fest' ? FE.coin + 'อีเวนต์' : k === 'arena.coin' ? 'เหรียญอารีน่า' : opName(k), sackIco = k => k === 'fest' ? fcoin : opIco(k);
function sackShow(k = sackK) {
  const y = dlg.open && dlg.querySelector('.sack') ? dlg.querySelector('.paper').scrollTop : 0;
  const g = sackAll(), l = g.flatMap(x => x[1]), it = l.find(x => x[0] === k) || l.find(x => x[1]) || l[0]; sackK = it[0];
  show('กระเป๋า', `<div class="sack"><div class="sgrid">${g.map(([t, a]) => `<h3>${t}</h3><div class="sg">${a.map(([id, n]) => `<button data-sack="${id}" aria-pressed="${id === sackK}" class="${n ? '' : 'nil'}" aria-label="${sackName(id)} ${fmt(n)}"><span class="tile">${sackIco(id)}</span><b>${fmt(n)}</b></button>`).join('')}</div>`).join('')}</div>
    <div class="sinfo"><span class="tile">${sackIco(sackK)}</span><div><b>${sackName(sackK)}</b><small>มีอยู่ ${it[1].toLocaleString('en')}</small><p>${it[2]}</p></div><button class="btn gold" ${it[4]}>${it[3]}</button></div></div>`);
  // แตะแล้วอยู่ที่เดิม แถวที่เลือกต้องไม่จมใต้แผงคำอธิบาย
  const p = dlg.querySelector('.paper'), i = dlg.querySelector('.sinfo'), b = dlg.querySelector('.sack [aria-pressed=true]'); p.scrollTop = y;
  const r = b.getBoundingClientRect(), q = i.getBoundingClientRect(), low = q.left < r.right ? q.top : p.getBoundingClientRect().bottom; if (r.bottom > low - 8) p.scrollTop += r.bottom - low + 8;
}
// เลือกฮีโร่จากกล่องเลือก SSR: แตะเลือกก่อน แล้วกดยืนยันอีกปุ่ม
function boxPick(id = '') {
  boxId = id; const h = id && H[id], mine = id && game.s.heroes[id];
  show('เลือกฮีโร่ SSR', `<p class="note">เลือกได้ 1 องค์ ใช้กล่องแล้วเปลี่ยนไม่ได้</p><div class="picks">${game.boxIds().map(i => `<button data-bpick="${i}" aria-pressed="${i === id}"><span class="tile">${portrait(i)}${rim(i, 1)}</span>${H[i].name}<small>${game.s.heroes[i] ? 'มีแล้ว' : 'ยังไม่มี'}</small></button>`).join('')}</div>
    ${h ? `<p class="note bxd">${elk(h.kind)}<span><b>${h.name}</b> ${h.role} · สาย${DATA.classes[h.cls].name}<br>${mine ? 'มีองค์นี้แล้ว จะได้เป็นตัวซ้ำไว้อัพดาว' : 'ได้เป็นฮีโร่ใหม่'}</span></p>` : ''}
    <div class="go two"><button class="btn quiet" data-act="sack">กลับ</button><button class="btn gold" data-act="boxTake" ${id ? '' : 'disabled'}>${id ? `รับ${h.name}` : 'แตะเลือกก่อน'}</button></div>`);
}
// ส่งเซฟขึ้นบัญชีก่อนเห็นผลเหมือนกาชา (roll) ย้อนมาเปิดใหม่ไม่ได้
async function boxOpen(k, id) {
  const o = await roll(g => g.openBox(k, id), k === 'ssr' && { kind: 'box' }); if (!o) return; after(); if (Member.rolls) sync(); drawSkills(); redraw(); boxId = '';
  queue = [() => heroCardShow({ ...o, star: 1 }), () => sackShow()]; tapFx = null; nextReveal();
}
// สกิลของฮีโร่ในตู้ ดูได้ก่อนสุ่ม แถวรูปด้านบน = ทุกตัวที่ออกได้
function skillShow(id) {
  const back = dlg.open && !!dlg.querySelector('.book,[data-act=book]'), d = H[id], on = !!game.s.heroes[id] && game.awake(id), l = [...new Set([...game.pullIds(), id])].sort((a, b) => RARE.indexOf(H[a].rare) - RARE.indexOf(H[b].rare));
  show('สกิลฮีโร่', `<div class="faces" role="group" aria-label="ฮีโร่ในตู้">${l.map(k => `<button data-skills="${k}" aria-pressed="${k === id}" aria-label="${H[k].name}">${portrait(k)}</button>`).join('')}</div>
    <h3 class="skh">${rar(id)} ${d.name} ${elk(d.kind)}</h3><p class="note">${d.role} · สาย${DATA.classes[d.cls].name} ${DATA.classes[d.cls].text}</p>
    ${Object.keys(KINDS).map(k => { const s = d.skills[k]; return `<div class="skrow"><img src="${skImg(id, k)}" alt=""><div><small>${KINDS[k]}${k === 'ult' ? ` · ใช้ได้ทุก ${d.cd} วินาที` : ''}</small><b>${on ? s.awake.name : s.name}</b><p>${s.text}</p><p class="aw">${skAw(id, k, false)}</p>${skUps(id, k)}</div></div>`; }).join('')}
    <p class="note">${on ? 'อเวคแล้ว ใช้ผลอเวคอยู่ตอนนี้' : 'ผลอเวคปลดล็อกเมื่ออัพถึงดาวแดง 1'}</p>${back ? '<button class="btn gold" data-act="book">กลับไปสมุดฮีโร่</button>' : OK('ปิด')}`);
  const e = document.querySelector('.faces [aria-pressed=true]'); e.parentNode.scrollLeft = e.offsetLeft - e.parentNode.clientWidth / 2 + e.offsetWidth / 2;
}
const upNote = () => { const b = DATA.banners[game.s.banner], o = game.odds(); return b.up ? `ตู้ <b>${b.name}</b> มี SSR ${ssrIn(game.s.banner).length} องค์เท่านั้น: ${ssrIn(game.s.banner).map(id => H[id].name).join(' ')} โดย <b>${H[b.up].name}</b> ออกมากกว่าองค์อื่นในตู้ ${b.mul} เท่า ส่วน SR R N ออกได้ครบทุกตัว SSR ที่ได้จากการันตีมีโอกาสเป็น${H[b.up].name} ${p4(o[b.up] / DATA.pull.rates.SSR * 100)} ไม่ได้แน่นอนทุกครั้ง` : ''; };
// ใครออกได้บ้างตอนการันตีตัวใหม่: เคยมีคนเข้าใจว่าต้องได้ SSR ของตู้ ครั้งถัดไปการันตีแล้วบอกโอกาสจริงของแต่ละตัว
const freshNote = () => { const w = game.freshOdds(), l = Object.keys(w), sure = game.pityLeft() === 1; return `<small>${l.length > 3 ? `ยังไม่มีในตู้นี้ ${l.length} ตัว ไม่ได้เจาะจงเฉพาะ SSR` : `${sure ? '' : 'ยังไม่มี '}${l.map(id => `<span>${rar(id)} ${H[id].name}${sure && l.length > 1 ? ` ${w[id].toFixed(1)}%` : ''}</span>`).join(sure ? ' หรือ ' : ' ')}`}</small>`; };
const rates = () => show('อัตราอัญเชิญ', `<p class="note">${upNote() || `ตู้ <b>${DATA.banners[game.s.banner].name}</b> ฮีโร่ทุกตัวในตารางออกได้ ตัวที่ระดับเดียวกันมีโอกาสออกเท่ากัน`}</p>${RARE.map(k => { const o = game.odds(), l = Object.keys(o).filter(id => H[id].rare === k); return `<h3 class="shead"><span class="rar ${k}">${k}</span> รวม ${p4(l.reduce((a, id) => a + o[id], 0))}</h3><table><tbody>${l.map(id => `<tr><td><button class="link" data-skills="${id}" aria-label="ดูสกิล ${H[id].name}">${H[id].name}<small>ดูสกิล</small></button></td><td>${p4(o[id])}</td></tr>`).join('')}</tbody></table>`; }).join('')}
    <p class="note"><b>${Object.values(SOUL).map(d => H[d.hero].name).join(' ')}</b> ไม่ออกจากตู้อัญเชิญทุกตู้ ได้จาก${DNAME.soul}เท่านั้น</p>
    <p class="note"><b>ครั้งแรกของเกมใหม่</b> ผู้เล่นที่ยังไม่มีฮีโร่เลย อัญเชิญครั้งแรกได้ SSR แน่นอน 1 ตัว ตามสัดส่วนของตู้ที่เลือก</p>
    <p class="note"><b>การันตี SSR</b> ไม่ได้ SSR ติดกัน ${DATA.pull.ssr - 1} ครั้ง ครั้งที่ ${DATA.pull.ssr} ได้ SSR แน่นอนตามสัดส่วนของตู้ที่สุ่ม ตอนนี้เหลืออีก ${game.ssrLeft()} ครั้ง นับรวมทุกตู้ เปลี่ยนตู้แล้วไม่หาย</p>
    <p class="note"><b>การันตีตัวใหม่</b> ครั้งที่การันตีจะออกเฉพาะตัวที่ยังไม่มี <b>ระดับไหนก็ได้ ไม่ใช่ SSR ของตู้แน่นอน</b> สุ่มตามสัดส่วนของระดับที่เหลือ อัตราในตารางคือครั้งที่ไม่ได้การันตี</p>
    <p class="note">ได้ฮีโร่ทุกครั้ง ใช้เพชรจากการผ่านด่านหรือร้านค้า ถ้ายังไม่ครบทุกตัว จะได้ตัวใหม่แน่นอนภายใน ${DATA.pull.pity} ครั้ง</p><p class="note">ฮีโร่ทุกระดับเริ่มที่ ${DATA.starStart} ดาว ตัวซ้ำใช้อัพดาวได้ถึงเหลือง ${DATA.starsPerTier} แล้วขึ้นดาวม่วง (ชุดใหม่) และดาวแดง (ร่างใหม่และสกิลอเวค) สีละ ${DATA.starsPerTier} ดาว ดาวม่วงและแดงใช้หินกับตัวละคร โดยใช้ตัวซ้ำของ N R SR ธาตุเดียวกันช่วยได้ ตัวซ้ำที่เหลือใช้ย่อยเป็นหินได้</p>${OK('ปิด')}`);
let steps = []; // ลำดับลูกศร จำไว้ตอนเปิดหน้าตัวละคร อัปเลเวลหรือดาวระหว่างดูแล้วลำดับไม่สลับ
function info(id, at = '') { if (tab !== 'hero') { sub = at || 'stat'; steps = stepIds(id); document.querySelector('#subnav button').dataset.tab = tab === 'battle' ? 'battle' : 'heroes'; } hid = id; openTab('hero'); }
// เว็บที่มีเซิร์ฟเวอร์ใช้บัญชีแทนรหัสเซฟ (รหัสเซฟใช้ย้อนกาชาได้) เปิดจากไฟล์ยังใช้รหัสได้
const noCode = () => Member.strict || Member.open;
// ระดับเอฟเฟกต์สกิล จำไว้ในเครื่อง (ไม่อยู่ในเซฟ เพราะแต่ละเครื่องแรงไม่เท่ากัน) มีผลทั้งสนามรบ อารีน่า และบอสโลก
const FXKEY = 'indiz-idle-fx', FXL = [['ต่ำ', 'ปิดฉากและเสียงอัลติ เหลือวงแสงกับชื่อท่า ลื่นและประหยัดแบตที่สุด'], ['กลาง', 'ปิดภาพท่า แถบภาพตัวละคร และเสียงอัลติ เหลือฉากมืด วงเวท และแสงระเบิด'], ['สูง', 'เต็มรูปแบบ ร่างอเวคอลังการที่สุด']];
try { const v = localStorage.getItem(FXKEY); if (/^[012]$/.test(v)) View.level = +v; } catch (e) { /* ใช้แบบสูง */ }
const fxLow = () => document.documentElement.classList.toggle('fxlow', View.level === 0); fxLow(); // เอฟเฟกต์ต่ำ: รูน +15 มีออร่านิ่งๆ ไม่ขยับ
const fxRow = () => `<div class="row fxl"><span>เอฟเฟกต์สกิล</span><div class="seg" role="group" aria-label="เอฟเฟกต์สกิล">${[2, 1, 0].map(n => `<button data-act="fx${n}" aria-pressed="${View.level === n}">${FXL[n][0]}</button>`).join('')}</div></div><p class="note fxn" id="fxNote">${FXL[View.level][1]}</p>`; // ใช้ทั้งในตั้งค่าและในประกาศ
function fxSet(n) {
  View.level = n; fxLow(); try { localStorage.setItem(FXKEY, n); } catch (e) { /* จำได้เฉพาะรอบนี้ */ } if (n < 2) { clearTimeout(cutT); $('cutin').innerHTML = ''; } if (tab === 'hero') living();
  dlg.querySelectorAll('[data-act^=fx]').forEach(b => b.setAttribute('aria-pressed', b.dataset.act === 'fx' + n)); set('fxNote', FXL[n][1]);
}
// กันหน้าจอดับ (stay.js) ปุ่มในตั้งค่า เบราว์เซอร์ที่ไม่รองรับไม่มีปุ่ม บอกวิธีตั้งที่เครื่องแทน
const stayLabel = () => Stay.on ? 'เปิดอยู่' : 'ปิดอยู่', stayNote = () => !Stay.can() ? 'เบราว์เซอร์นี้กันหน้าจอดับไม่ได้ ให้ตั้งเวลาล็อกหน้าจอในเครื่องเป็น "ไม่ล็อก"' : !Stay.on ? 'จอดับตามเวลาของเครื่อง ระหว่างจอดับได้ทองแบบออฟไลน์' : Stay.state === 'no' ? 'เครื่องยังไม่ยอมให้กันจอดับ ลองปิดโหมดประหยัดแบต' : 'เปิดเกมค้างไว้แล้วจอไม่ดับ ทีมสู้ต่อเนื่อง ควรเสียบชาร์จถ้าเปิดนาน';
const stayRow = () => `<div class="row fxl"><span id="stayL">กันหน้าจอดับ</span>${Stay.can() ? `<button class="plain mini" data-act="stay" id="stayBtn" aria-labelledby="stayL stayBtn" aria-pressed="${Stay.on}">${stayLabel()}</button>` : ''}</div><p class="note fxn" id="stayNote">${esc(stayNote())}</p>`;
Stay.tell = () => { if ($('stayNote')) set('stayNote', stayNote()); };
// ตัวเลขดาเมจในสนามรบ (num.js) มีตัวอย่างให้เห็นก่อนเลือก
const NUML = [['ปิด', 'ซ่อนเลขดาเมจและเลขฟื้นชีวิต ยังดูยอดรวมได้ที่ปุ่ม DPS'], ['ปกติ', 'ขาว = ปกติ ชมพู ▲ = ธาตุชนะ เทา ▼ = ธาตุแพ้ ส้มมีประกาย = คริ'], ['อลังการ', 'เลขคริเด้งเข้ามาพร้อมแสงแตก คริที่แรงที่สุดได้เลขยักษ์']];
const numRow = () => `<div class="row fxl"><span>ตัวเลขดาเมจ</span><div class="seg" role="group" aria-label="ตัวเลขดาเมจ">${[2, 1, 0].map(n => `<button data-act="num${n}" aria-pressed="${Num.mode === n}">${NUML[n][0]}</button>`).join('')}</div></div><canvas id="numPic" class="nump" width="300" height="64" aria-hidden="true"></canvas><p class="note fxn" id="numNote">${NUML[Num.mode][1]}</p>`;
function numDraw() {
  const cv = $('numPic'), R = Math.min(3, devicePixelRatio || 1); if (!cv) return; cv.width = 300 * R; cv.height = 64 * R; const k = cv.getContext('2d'); if (!Num.mode) return;
  const l = [['128K', 'hit'], ['▲245K', 'up'], ['▼64K', 'down'], ['1.25M', 'crit']].map(([t, c]) => Num.pic(t, Num.look(c, c === 'crit' && Num.mode === 2), R)), gap = (cv.width - l.reduce((a, i) => a + i.width, 0)) / 5, L = { k, R: 1 }; let x = gap; for (const i of l) { if (i === l[3]) Num.put(L, [0, 0], Num.burst(i.width, i.height, 0, R), x + i.width / 2, cv.height / 2); Num.put(L, [0, 0], i, x + i.width / 2, cv.height / 2); x += i.width + gap; }
}
function numSet(n) { Num.set(n); view.pop = view.pop.filter(p => !p.num); dlg.querySelectorAll('[data-act^=num]').forEach(b => b.setAttribute('aria-pressed', b.dataset.act === 'num' + n)); set('numNote', NUML[n][1]); numDraw(); }
// เพิ่มเกมลงหน้าจอโฮม: Android (Chrome) ให้ปุ่มติดตั้งได้เลยผ่าน beforeinstallprompt เบราว์เซอร์อื่นบอกวิธีทำเอง เปิดจากไอคอนอยู่แล้ว = ไม่แสดงปุ่ม
let homeAsk = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); homeAsk = e; }); addEventListener('appinstalled', () => { homeAsk = null; });
const asApp = () => matchMedia('(display-mode:standalone)').matches || navigator.standalone === true, isApple = /iPhone|iPad|iPod/.test(navigator.userAgent) || /Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1, isDroid = /Android/.test(navigator.userAgent);
const homeBtn = () => !asApp() && (homeAsk || isApple || isDroid) ? '<button class="plain" data-act="home">เพิ่มเกมลงหน้าจอโฮม</button>' : '';
function homeShow() {
  if (homeAsk) { const e = homeAsk; homeAsk = null; e.prompt(); return; } // ใช้ได้ครั้งเดียวต่ออัน เบราว์เซอร์ส่งอันใหม่มาเองถ้ายังติดตั้งได้
  show('เพิ่มลงหน้าจอโฮม', `<ol class="homeol">${(isApple ? ['เปิดเกมนี้ใน Safari', 'แตะปุ่มแชร์', 'เลือก "เพิ่มไปยังหน้าจอโฮม" แล้วแตะเพิ่ม'] : ['เปิดเกมนี้ใน Chrome', 'แตะปุ่มเมนู 3 จุด มุมขวาบน', 'เลือก "เพิ่มลงในหน้าจอหลัก" หรือ "ติดตั้งแอป"']).map(t => `<li>${t}</li>`).join('')}</ol><p class="note">ถ้าเปิดจากลิงก์ใน LINE หรือ Facebook ให้เลือกเปิดในเบราว์เซอร์ก่อน และเข้าบัญชีไว้ เซฟจะได้ตามไป</p>${OK('ปิด')}`);
}
// ภาษา (lang.js) จำในเครื่อง เปลี่ยนแล้วโหลดหน้าใหม่ และกลับเข้าหน้าเดิมเองแบบเดียวกับตอนอัปเดตเกม
const langRow = () => `<div class="row fxl"><span>ภาษา</span><div class="seg" role="group" aria-label="ภาษา">${[['th', 'ไทย'], ['en', 'English']].map(([k, n]) => `<button data-act="lang_${k}" lang="${k}" aria-pressed="${Lang.id === k}">${n}</button>`).join('')}</div></div>`;
let langing = false;
async function langSet(v) {
  if (v === Lang.id || langing) return; if (started && (game.dg || game.re || rolling || paying || joining || arenaUI.on || raidUI.on || !introDone)) return toast('จบการต่อสู้หรือรายการที่ทำอยู่ก่อน จึงเปลี่ยนภาษาได้');
  if (started) { store(); if (!saveOk) return toast('เบราว์เซอร์ไม่ให้บันทึก จึงเปลี่ยนภาษาไม่ได้'); }
  if (!Lang.set(v)) return toast('เบราว์เซอร์ไม่ให้บันทึก จึงเปลี่ยนภาษาไม่ได้'); langing = true; toast('กำลังเปลี่ยนภาษา...');
  if (started) { await Promise.race([sync(), new Promise(r => setTimeout(r, 4000))]); Update.keep(tab); }
  location.reload();
}
function settings(msg = '') {
  // จัดให้เล็กกะทัดรัด (ผู้ใช้กำหนด 2026-12-31): แถวละเรื่อง ปุ่มอยู่ขวา ปุ่มเมนูเรียง 2 คอลัมน์  จอนอนแบ่งสองช่อง  ปิดด้วยปุ่ม X
  show('ตั้งค่า', `<div class="sets"><div>${manySrv ? `<div class="row fxl"><b>${esc(Member.srv.name)}</b><button class="plain mini" data-act="server">เปลี่ยน</button></div>` : ''}${langRow()}${account()}${SNDON.music ? musRow() : ''}${anySnd ? volRow() : ''}
    ${stayRow()}</div><div>${fxRow()}${numRow()}
    ${noCode() ? '' : '<label for="code" class="note">รหัสเซฟ</label><textarea id="code" spellcheck="false"></textarea>'}
    <div class="setg">${noCode() ? '' : '<button class="plain" data-act="export">คัดลอกรหัสเซฟ</button><button class="plain" data-act="import">โหลดจากรหัส</button>'}${game.noHero() ? '' : '<button class="plain" data-act="mail">กล่องจดหมาย</button><button class="plain" data-act="news">ประกาศล่าสุด</button>'}${codeBtn()}${homeBtn()}</div>
    <p class="note fxn" id="setMsg" role="status">${msg}</p><p class="note fxn">${Member.email ? 'เซฟเก็บทั้งในบัญชีและ' : 'เกมบันทึก'}ในเบราว์เซอร์เครื่องนี้${saveOk ? 'ให้อัตโนมัติ' : `ไม่ได้ กรุณา${noCode() ? 'เข้าบัญชี' : 'คัดลอกรหัสเซฟเก็บไว้'}`} ถ้าย้ายเครื่องให้ใช้${Member.email ? 'อีเมลเดิม' : noCode() ? 'บัญชีอีเมล' : 'รหัสเซฟ'}</p>${canWipe() ? '<button class="plain warn wipeb" data-act="wipe">เริ่มเกมใหม่ทั้งหมด</button>' : ''}</div></div>`); numDraw();
}
// เริ่มเกมใหม่ทั้งหมด (ผู้ใช้กำหนด 2027-01-02): มีเฉพาะคนที่ยังไม่ผูกบัญชี ผูกแล้วไม่มีปุ่มนี้เลย  กดแล้วต้องพิมพ์ชื่อผู้เล่นให้ตรงก่อน กันเผลอกด
const canWipe = () => !Member.email && !linked(game.s), wipeWord = () => game.s.name || NONAME, same = v => v.normalize('NFC').trim().toLowerCase(), wipeOk = () => !!$('wname') && same($('wname').value) === same(wipeWord());
function wipeShow() {
  if (!canWipe() || rolling) return; const l = Object.keys(game.s.heroes), top = l.length ? Math.max(...l.map(id => game.s.heroes[id].lv)) : 0;
  show('เริ่มเกมใหม่ทั้งหมด', `<form id="wipeForm" novalidate><p style="margin:0"><b class="bad">ลบแล้วเอาคืนไม่ได้</b> สิ่งที่จะหายไปทั้งหมด</p><p class="wipel">${lineOf(game.s)}${top ? ` · เลเวลสูงสุด ${top}` : ''} · รูน ${game.s.runes.list.length} เม็ด</p>
    <label for="wname" class="note">พิมพ์ชื่อผู้เล่น <b>${esc(wipeWord())}</b> เพื่อยืนยัน</label><input id="wname" maxlength="16" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done">
    <div class="go two"><button type="button" class="btn quiet" data-close>ยกเลิก</button><button class="btn red" id="wgo" disabled>ลบทั้งหมด</button></div></form>`);
}
function wipeGo() { if (!canWipe() || rolling || !wipeOk()) return; anew(0); redraw(); tale(0); }
// ---------- ประกาศ: ขึ้นตอนเข้าเกมจนกว่าจะปิดหน้าต่าง 1 ครั้ง ดูซ้ำได้ในตั้งค่า
// ประกาศใหม่: แก้ข้อความที่นี่ แล้วเพิ่มเลข DATA.news ใน core.js  ตัวเลขอัตราและราคาอ่านจากระบบ ห้ามพิมพ์เอง
// จบ CBT ล้างเซฟ: บอกทั้งในประกาศ หน้าสมัคร และตอนรับของขวัญ เพราะผู้เล่นใหม่ไม่เห็นประกาศเก่า
const wipeNote = () => DATA.cbt && DATA.cbt.wipe ? `<p class="warnt"><b>ช่วง CBT เป็นช่วงทดสอบ</b> จบ CBT แล้วเซฟทุกคนจะถูกล้าง รวมถึงเพชรของขวัญ แจ้งวันล่วงหน้าอย่างน้อย ${DATA.cbt.wipe} วัน</p>` : '';
const festNews = () => `<h3 class="shead">อีเวนต์ ${FE.name}</h3>
    <div class="fnews"><span class="fpic">${vfr(FE.shop.frame.get.frame)}</span><p>${game.festAt().open ? 'เปิดแล้ว' : `เริ่ม <b>${festDay(-1)} ${DATA.resetHour}:00 น.</b>`} ถึง <b>${festDay(FE.days - 1)} ${DATA.resetHour}:00 น.</b><br>เล่นตามปกติก็ได้วันละไม่เกิน ${festMax} ${FE.coin} เอาไปแลกของในอีเวนต์</p></div>
    <ul><li>ของขวัญปีใหม่ เพชร ${FE.gift.gems.toLocaleString('en')} ตั๋วสุ่ม ${FE.gift.ticket} ใบ กดรับในหน้าอีเวนต์ได้ 1 ครั้ง</li><li>แลกได้: ${Object.values(FE.shop).map(q => `${festName(q.get)} (${q.cost} ${FE.coin})`).join(', ')}</li><li>เข้าจากไอคอนพลุในสนามรบ หรือปุ่มภารกิจ</li><li>ร้านแลกของปิด ${festDay(FE.days + FE.after - 1)} ${DATA.resetHour}:00 น. ${FE.coin}ที่เหลือจะหายไป</li></ul>
    <h3 class="shead">กุญแจดันเจี้ยนเก็บเกินเต็มได้</h3><ul><li>กุญแจดันรูนและวัตถุดิบจากจดหมาย ร้านค้า และอีเวนต์ รับเกินจำนวนเต็มได้ เช่น 12/12 รับ 5 ดอก เป็น 17/12</li><li>ส่วนที่เกินไม่หาย แต่กุญแจประจำวันจะเติมให้เมื่อเหลือน้อยกว่าเต็ม</li></ul>`;
// ประกาศหอคอยชั้น hall ขึ้นไป: คู่ต่อสู้ รูน และรางวัลรวมอ่านจากชั้นจริง
const towerNews = () => {
  const T = DATA.tower, fl = Array.from({ length: T.max - T.hall + 1 }, (_, i) => Core.towerFloor(T.hall + i)), sum = k => fl.reduce((a, F) => a + (F.prize[k] || 0), 0).toLocaleString('en'), soul = fl.reduce((a, F) => a + ((F.prize.mat || {}).soul || 0), 0), G = T.gear.lv, last = G[G.length - 1], big = Core.towerFloor(T.hall + 9), A = RU.sets.agility;
  return `<h3 class="shead">หอคอยเพิ่มเป็น ${T.max} ชั้น</h3><div class="squad enemy"><b>คู่ต่อสู้ชั้น ${big.f}</b><div class="picks p4">${big.heroes.map(id => `<span><span class="tile">${portrait(id, formOf(big.star))}${rim(id, 1)}${elem(id)}</span>${stars(big.star)}<b>${H[id].name}</b></span>`).join('')}</div></div>
    <ul><li>ชั้น ${T.hall} ถึง ${T.max} เจอแต่<b>ทีมฮีโร่ดาวแดง</b> ไม่มีบอสและมอนสเตอร์</li><li>ทุกคนใส่<b>รูนแนะนำ</b>ของตัวเอง เริ่มที่ ${G[0][1]} ดาว +${G[0][2]} ชั้นสูงสุด ${last[1]} ดาว +${last[2]}</li><li>ชั้นที่ลงท้ายด้วย 0 เจอ SSR ล้วน</li><li>ชั้นที่กำหนดธาตุ ให้พาธาตุนั้นไป ศัตรูจะแพ้ทาง ยกเว้นธาตุจันทร์ที่เป็นกลาง</li><li>ชั้น 1 ถึง ${T.hall - 1} เหมือนเดิม ใครผ่านครบแล้วขึ้นต่อได้เลย</li></ul>
    <p><b>รางวัลรวมของชั้นใหม่:</b> <i class="gem"></i> ${sum('gems')} ตั๋วสุ่ม ${sum('ticket')} ใบ ${DATA.mats.soul} ${soul.toLocaleString('en')} ก้อน รูน 6 ดาว ${sum('runeN')} เม็ด</p>
    <h3 class="shead">ชุดรูน${A.name}แรงขึ้น</h3><ul><li>ใส่ครบ ${A.n} เม็ด ได้${RU.stats[A.stat].name} +${pct(A.v)} (เดิม 5%) คนที่ใส่อยู่ได้ผลทันที</li><li>แท็บรูนของฮีโร่มี<b>รูนแนะนำ</b> บอกชุดและออปชันที่เหมาะ พร้อมชุดที่ใช้แทนได้</li></ul>`;
};
// ประกาศเลข 40: รูน 6 ดาวหายากขึ้น (ค่าใหม่อ่านจากระบบ)
const runeNews = () => {
  const F = FL[3], r = l => game.rerollCost({ star: 6 }, l).stone, up = n => game.runeCost({ star: 6, lv: n - 1 }).stone, row = l => l.map(([a, b, c]) => `<tr><td>${a}</td><td>${b}</td><td><b>${c}</b></td></tr>`).join(''), tb = (h, l) => `<table class="nlv"><thead><tr><th>${h}</th><th>เดิม</th><th>ใหม่</th></tr></thead><tbody>${row(l)}</tbody></table>`;
  return `<h3 class="shead">รูน 6 ดาวหายากขึ้น</h3><p>รูน 6 ดาวได้มาง่ายเกินไป จึงปรับให้เป็นของหายากจริงๆ</p>
    ${tb(`ดันรูนระดับ${F.name}`, [['รูน 6 ดาว', '35%', F.stars[6] + '%'], ['รูน 5 ดาว', '65%', F.stars[5] + '%']])}
    <p class="warnt"><b>เปลี่ยน:</b> แปลงรูน 5 ดาวเป็น 6 ดาวไม่ได้แล้ว ใครเก็บรูน 5 ดาวไว้รอแปลง ใช้ต่อหรือแยกเป็นหินได้</p>
    <ul><li>รูน 6 ดาวที่มีอยู่ <b>ไม่หายและไม่ลดค่า</b></li><li>รูน 1-4 ดาวยังแปลง ${RU.fuse[4]} เม็ดเป็นดาวสูงขึ้นได้เหมือนเดิม</li><li>เช็คชื่อ หอคอย และร้านอารีน่ายังให้รูน 6 ดาวเท่าเดิม</li></ul>
    <h3 class="shead">หินเสริมรูนใช้มากขึ้น</h3>
    ${tb('รูน 6 ดาว ต่อครั้ง', [['สุ่มออปชันใหม่', '30', r()], ['สุ่มแบบล็อกชนิด', '60', r(true)], ['ตีบวก +10 ถึง +12', '24', up(10)], ['ตีบวก +13 ถึง +15', '30', up(13)]])}
    <ul><li>ทองที่ใช้เท่าเดิมทุกอย่าง</li><li>ตีบวกถึง +9 ใช้หินเท่าเดิม</li></ul>`;
};
// ประกาศเลข 41: ออปชันแถว 4 ของรูน (ค่าทั้งหมดอ่านจากระบบ)
const x4News = () => {
  const R = RU.row4, demo = { id: 0, set: 'rage', c: 'red', star: 6, lv: 0, sub: R.kinds.blade.pair.map(k => [k, RU.stats[k].per * 6, 1]), x: ['blade', R.lv.length], by: '' };
  return `<h3 class="shead">รูนดาวม่วง ออปชันแถว 4</h3><div class="rgi">${tile(demo, 'disabled')}<div><b>ตัวอย่าง</b>${demo.sub.map(q => `<p><span>${RU.stats[q[0]].name}</span><span>+${p2(q[1])}</span></p>`).join('')}${x4Line(demo)}</div></div>
    <ul><li>รูน 6 ดาวที่ดรอปใน<b>ดันรูนระดับ${FL[FL.length - 1].name}</b> มีโอกาส <b>${p1(R.odds)}</b> ต่อเม็ดที่จะมีออปชันแถว 4 ติดมา</li><li>เม็ดที่มีแถว 4 <b>ดาวเป็นสีม่วง</b> และล็อกไว้ให้เอง</li><li>แถว 4 <b>สุ่มใหม่ไม่ได้</b> แต่แถว 1-3 ยังสุ่มใหม่และตีบวกได้ตามเดิม แถว 4 ไม่หาย</li><li>ใส่หลายเม็ดบวกกันได้ มีผลทั้งในด่าน ดันเจี้ยน อารีน่า และบอสโลก</li></ul>
    <table class="nlv"><thead><tr><th>ชนิด</th><th>ผล</th><th>Lv.1-${R.lv.length}</th></tr></thead><tbody>${Object.keys(X4).map(k => `<tr><td><b class="nb">${X4[k].name}</b></td><td>${X4[k].text}</td><td><span class="nb">${p1(X4[k].v[0])} - ${p1(X4[k].v[R.lv.length - 1])}</span></td></tr>`).join('')}</tbody></table>
    <p class="note">โอกาสได้ ${R.lv.map((p, i) => `Lv.${i + 1} ${p}%`).join(' ')} รูนที่มีอยู่แล้วไม่เปลี่ยน ดูตารางนี้ได้อีกที่ปุ่มชุดในคลังรูน</p>`;
};
// ประกาศเลข 44: ไอเทมโค้ดปีใหม่ (ผู้ใช้ให้เขียน 2027-01-01) ของจริงอยู่ที่ตาราง codes ของเซิร์ฟเวอร์นั้น แก้ที่หน้าแอดมินต้องแก้ตรงนี้ด้วย
const NYC = { code: 'NEWYEAR2027', srv: 2, end: Date.parse('2027-01-31T23:59:00+07:00'), prize: { gems: 2027, ticket: 10, key: { rune: 5, mat: 5 } } };
const codeNews = () => { const on = now() < NYC.end, here = Member.srv.id === NYC.srv;
  return `<h3 class="shead">สวัสดีปีใหม่ 2027 แจกไอเทมโค้ด</h3><p>ขอบคุณที่ร่วมผจญภัยด้วยกัน ขอให้ปีใหม่นี้สุ่มได้แต่ตัวที่อยากได้ กรอกโค้ดนี้รับของขวัญได้เลย</p><p class="nycode">${NYC.code}</p>${prizeBox(NYC.prize)}
  ${on && here && codeBtn() ? '<div class="nygo"><button class="btn gold" data-act="codeNY">ใช้โค้ดนี้เลย</button></div>' : ''}<ul><li>ใช้ได้ที่ <b>${DATA.servers.find(s => s.id === NYC.srv).name}</b> บัญชีละ 1 ครั้ง</li><li>${on ? 'ใช้ได้ถึง <b>31 ม.ค. 2027 เวลา 23:59 น.</b>' : 'โค้ดนี้หมดเวลาแล้ว'}</li><li>หรือกรอกเองที่ <b>ตั้งค่า</b> แล้วกด <b>กรอกไอเทมโค้ด</b></li><li>ของเข้ากล่องจดหมาย อย่าลืมกดรับภายใน 30 วัน</li></ul>`; };
// ประกาศเลข 45 เขาวงกต แก้เป็นเลข 48 เมื่อมีรางวัล 2027-01-02 (ตัวเลขอ่านจาก DATA.maze)
const mazeNews = () => { const Z = DATA.maze, l = Z.prize.flat(), all = { gems: 0, ticket: 0, mat: { soul: 0 } }; for (const p of l) { all.gems += p.gems || 0; all.ticket += p.ticket || 0; all.mat.soul += p.mat?.soul || 0; }
  return `<h3 class="shead">${Z.name} แจกรางวัลแล้ว</h3><div class="dgb mzban"><span class="ban"><span class="art" style="background-image:url(assets/dungeons/maze.webp)"></span><span class="ttl"><b>${Z.name}</b><small>ผังใหม่ทุกสัปดาห์</small></span></span></div>
    <p>เลือกทางเดินเอง รับพรจากเทพ แล้วพาทีมไปโค่นมิโนทอร์ที่ชั้น ${Z.tiers} รางวัลรวมสูงสุดต่อสัปดาห์</p>${prizeBox(all)}
    ${game.mazeReady() ? '<div class="nygo"><button class="btn gold" data-act="mazeNow">ไปเขาวงกต</button></div>' : ''}<ul><li>ล้มบอสประจำชั้นแล้วรับรางวัล ขั้นละครั้งต่อสัปดาห์ ผ่านระดับสูงกว่า<b>ได้ของระดับล่างด้วย</b></li><li>จากนี้เข้าได้<b>สัปดาห์ละ ${Z.runs} รอบ</b> เริ่มใหม่ทุกคืนวันอาทิตย์ ${DATA.resetHour}:00 น.</li><li>ชั้นที่ผ่านช่วงทดลองของสัปดาห์นี้นับให้ ไปกดรับได้เลย และได้รอบใหม่ครบ</li><li>เข้าได้เมื่อผ่าน<b>ด่าน ${stg(Z.need)}</b> กดปุ่ม <b>เขาวงกต</b> ในแถบซ้ายของสนามรบ</li><li>พาฮีโร่ไป ${Z.min}-${Z.squad} ตัว ลงสู้ห้องละ ${DATA.slots.length} ตัว <b>เลือดไม่ฟื้นข้ามห้อง</b> ต้องสลับตัวให้ดี</li><li>ชนะห้องสู้แล้วเลือกพร 1 อย่าง มีทั้งหมด ${Object.keys(Z.boons).length} แบบ ได้ซ้ำแล้วแรงขึ้น ใช้ได้เฉพาะรอบนั้น</li><li>มี ${Z.tiers} ชั้น ชั้นละ ${Z.rows} ห้อง ล้มบอสประจำชั้นแล้วทีมได้พักก่อนขึ้นต่อ</li><li>มี ${Z.floors.length} ระดับ ความยากคิดจากด่านไกลสุดของคุณ</li><li>ออกไปทำอย่างอื่นหรือปิดเกมได้ กลับมาเล่นต่อที่เดิม</li></ul>
    <p class="note">ลองแล้วบอกทีมงานได้เลยว่าระดับไหนง่ายหรือยากไป และชอบพรไหน</p>`; };
// ประกาศเลข 47: ดันรูนยากขึ้น (ผู้ใช้กำหนด 2027-01-02 lv = ความยากเดิม เท่ากับดันวัตถุดิบ)
const runeLvNews = () => `<h3 class="shead">ดันเจี้ยนรูนยากขึ้น</h3><p>ดันรูนเดิมผ่านง่ายเกินไป จึงปรับความยากใหม่ทั้ง ${FL.length} ระดับ</p><table class="nlv"><thead><tr><th>ระดับ</th><th>เดิมเท่าด่าน</th><th>ใหม่เท่าด่าน</th></tr></thead><tbody>${FL.map((F, i) => `<tr><td><b>${F.name}</b></td><td>${stg([10, 35, 120, 220][i])}</td><td><b>${stg(F.rune)}</b></td></tr>`).join('')}</tbody></table><ul><li>รางวัลและจำนวนกุญแจเท่าเดิม</li><li>ระดับที่เคยผ่านแล้วยังนับว่าผ่าน ไม่ต้องเริ่มใหม่</li><li>ถ้าสู้ไม่ไหว เลือกระดับที่ต่ำกว่าได้ แพ้แล้วไม่เสียกุญแจ</li></ul>`;
// ประกาศ 51: ช่อง "เดิม" ใส่เลขตายตัว
const raidLvNews = () => { const R = DATA.raid, big = v => fmt(v * R.shown); return `<h3 class="shead">บอสโลกยากขึ้น</h3><p>หลังวินาทีที่ ${R.rage} บอสพิโรธและตีแรงขึ้นเร็วกว่าเดิม จากวินาทีละ 9% เป็น <b>${Math.round(R.rageUp * 100)}%</b></p><p>เป้าดาเมจรวมของเราต่อสัปดาห์</p><table class="nlv"><thead><tr><th>รางวัล</th><th>เดิม</th><th>ใหม่</th></tr></thead><tbody>${[[3, 250000], [4, 800000]].map(([i, was]) => `<tr><td><b>ขั้น ${i + 1}</b></td><td>${big(was)}</td><td><b>${big(R.mine[i].at)}</b></td></tr>`).join('')}</tbody></table><ul><li>ของรางวัลทุกขั้นเท่าเดิม ขั้น 1-3 ใช้เป้าเดิม</li><li>รางวัลที่รับไปแล้วไม่ถูกเรียกคืน</li><li>เลือดบอสสัปดาห์ใหม่เท่ากับดาเมจที่ทุกคนทำรวมกันในสัปดาห์ก่อน มาช่วยกันตีให้ครบทุกวัน</li></ul>`; };
// ประกาศ 50: ช่อง "เดิม" คิดจากสูตรเก่า
const towerLvNews = () => `<h3 class="shead">หอคอยโอลิมปัสยากขึ้น</h3><p>ชั้นต้นๆ แทบเท่าเดิม ชั้นยิ่งสูงยิ่งยากขึ้น</p><table class="nlv"><thead><tr><th>ชั้น</th><th>เดิมเท่าด่าน</th><th>ใหม่เท่าด่าน</th></tr></thead><tbody>${[[20, 70], [50, 201], [100, 518], [150, 728], [200, 938]].map(([f, was]) => `<tr><td><b>${f}</b></td><td>${stg(was)}</td><td><b>${stg(DATA.tower.lv(f))}</b></td></tr>`).join('')}</tbody></table><ul><li>ชั้นที่ผ่านแล้วยังนับอยู่ ไม่ต้องเริ่มใหม่</li><li>รางวัลทุกชั้นเท่าเดิม</li><li>แพ้แล้วไม่เสียอะไร อัปทีมแล้วลองใหม่ได้เรื่อยๆ</li></ul>`;
// ประกาศ 49: ช่อง "เดิม" ใส่เลขตายตัว เพราะค่าใน DATA เปลี่ยนไปแล้ว
const dgLvNews = () => `<h3 class="shead">ดันวัตถุดิบ ดันทอง และดันเจี้ยนพิเศษยากขึ้น</h3><p>ดันเจี้ยนวัตถุดิบและดันเจี้ยนทอง</p><table class="nlv"><thead><tr><th>ระดับ</th><th>เดิมเท่าด่าน</th><th>ใหม่เท่าด่าน</th></tr></thead><tbody>${FL.map((F, i) => `<tr><td><b>${F.name}</b></td><td>${stg([10, 35, 120, 220][i])}</td><td><b>${stg(F.lv)}</b></td></tr>`).join('')}</tbody></table><p>ดันเจี้ยนพิเศษ <b>${SOUL.s_circe.name}</b> ศัตรูและบอสแข็งแกร่งขึ้น แนะนำให้ใช้ฮีโร่ที่ได้เปรียบในหน้าข้อมูลบุกยึด หรือยืมฮีโร่เพื่อนมาช่วย</p><ul><li>รางวัล จำนวนกุญแจ และโอกาสได้ฮีโร่เท่าเดิม</li><li>ระดับที่เคยผ่านแล้วยังนับว่าผ่าน ไม่ต้องเริ่มใหม่</li><li>แพ้แล้วไม่เสียกุญแจหรือสิทธิ์ของวัน</li></ul>`;
// ประกาศเลข 46: กวาดล้างเฉพาะพรีเมียม+ (ผู้ใช้กำหนด 2027-01-02)
const sweepNews = () => `<h3 class="shead">ปรับระบบกวาดล้างดันเจี้ยน</h3><p>ปุ่ม "เก็บทันที" เปลี่ยนชื่อเป็น <b>กวาดล้าง</b> และเป็นสิทธิ์ของ <b>พรีเมียม+</b></p><ul><li>มีพรีเมียม+: กดกวาดล้างระดับที่ผ่านแล้ว ได้ของทันทีเหมือนเดิม</li><li>ไม่มีพรีเมียม+: กด <b>เข้าสู้</b> ได้ตามปกติ ใช้กุญแจและได้ของเท่ากันทุกอย่าง</li><li>ชนะแล้วกด <b>สู้อีกครั้ง</b> เพื่อลงรอบต่อไปได้เลย</li><li>ใช้กับดันเจี้ยนรูน วัตถุดิบ และทอง</li></ul>`;
const openUps = () => Object.keys(DATA.banners).filter(k => DATA.banners[k].up && game.bannerOn(k)); // ตู้เรทอัพที่เปิดอยู่ตอนนี้
const mileNews = () => `<h3 class="shead">ภารกิจใหม่ของตู้เรทอัพ</h3><p>สุ่มในตู้เรทอัพให้ครบ รับฮีโร่ตัวเด่นของตู้นั้นแน่นอน</p><table class="nlv"><thead><tr><th>สุ่มตู้นั้นครบ</th><th>ได้ตัวเด่น</th></tr></thead><tbody>${DATA.mile.map(([n, v]) => `<tr><td>${n} ครั้ง</td><td><b>${v} ตัว</b></td></tr>`).join('')}</tbody></table>
  <ul>${openUps().map(k => DATA.banners[k]).map(b => `<li>ตู้ <b>${b.name}</b> แจก${H[b.up].name}</li>`).join('')}<li>นับแยกแต่ละตู้ รับได้ขั้นละครั้ง ใช้เพชร ตั๋ว หรือสุ่มฟรีก็นับ</li><li>ทุกคนเริ่มนับจาก 0 หลังอัปเดตนี้ ตู้รวมไม่มีภารกิจนี้</li></ul>`;
const pityNews = () => `<h3 class="shead">ปรับการันตี SSR</h3><ul><li>การันตี SSR เปลี่ยนจาก 20 ครั้ง เป็น <b>${DATA.pull.ssr} ครั้ง</b> ทุกตู้</li><li>จำนวนที่สุ่มสะสมไว้ยังนับต่อ ตอนนี้เหลืออีก <b>${game.ssrLeft()} ครั้ง</b> จะได้ SSR แน่นอน</li><li>อัตรา SSR ${p4(DATA.pull.rates.SSR)} ราคาอัญเชิญ และการันตีฮีโร่ใหม่ภายใน ${DATA.pull.pity} ครั้ง เหมือนเดิม</li></ul>`;
function newsShow() {
  const B = DATA.banners, ids = game.pullIds(), P = DATA.pull, own = DATA.starUp.purple.own.SSR, slot = DATA.starUp.purple.slot;
  const ban = ['all', ...openUps()].map(k => { const o = game.odds(null, k), up = B[k].up, other = ssrIn(k).find(id => id !== up); return `<li><b>${B[k].name}</b> ${up ? `เรทอัพ ${H[up].name} ${p4(o[up])} องค์อื่นองค์ละ ${p4(o[other])}` : `ตู้รวม SSR ${SSRS.length} องค์ องค์ละ ${p4(o[other])}`}</li>`; }).join('');
  const T = DATA.tower, duel = Core.towerFloor(95), C = DATA.checkin, last = C[C.length - 1], from = 3, zones = DATA.biomes.slice(from).map((b, i) => { const el = DATA.monEl[b.boss], win = Object.keys(EL).find(k => EL[k].beats === el); // บท 4 เป็นต้นไป
    return `<div class="nz"><img src="assets/enemies/boss_faces/${b.boss}.png" alt=""><div><b>บทที่ ${from + i + 1} ${b.name}</b><span>${b.bossName}</span><small>${elk(el)} ธาตุ${EL[el].name}${win ? ` แพ้ทางธาตุ${EL[win].name}` : ''}</small></div></div>`; }).join('');
  const team = [...new Set([...game.s.team, ...Object.keys(game.s.heroes)])].filter(id => !H[id].elf).slice(0, 4).map(id => { const u = H[id].skills.ult; return `<div class="nz"><img src="${skImg(id, 'ult', true)}" alt=""><div><small>${H[id].name}${game.awake(id) ? ' · อเวคแล้ว' : ''}</small><b>${u.awake.name}</b><span>เดิม ${u.name}</span></div></div>`; }).join('');
  const nid = DATA.swaps[0].get, N = H[nid], O = H[DATA.swaps[0].had], W = DATA.swaps[1], N2 = H[W.get], O2 = H[W.had];
  const heroNew = i => { const n = H[i]; const inB = ids.includes(i); return `<h3 class="shead">ฮีโร่ใหม่ ${n.name}</h3><div class="swapd"><span class="hc ${ELEM[i]}">${card3(i, '')}${rim(i)}${elem(i)}<span class="foot"><b>${n.name}</b></span></span><div><p>${rar(i)} ${n.role} ${n.element} สาย${DATA.classes[n.cls].name}</p><p>${['normal', 'passive', 'ult'].map(k => `<b>${n.skills[k].name}</b> ${n.skills[k].text}`).join('<br>')}</p></div></div>
    ${!inB ? `<p class="note">ตอนนี้${n.name}ได้จากดันเจี้ยนพิเศษเท่านั้น ไม่ออกจากตู้อัญเชิญแล้ว</p>` : `<ul>${openUps().filter(k => B[k].up === i).map(k => `<li>ตู้ <b>${B[k].name}</b> เรทอัพ ${n.name} ${p4(game.odds(null, k)[i])}</li>`).join('')}${n.rare === 'SSR' ? `<li>ตู้รวมออกได้ SSR ${SSRS.length} องค์ องค์ละ ${p4(game.odds(ids, 'all')[i])}</li>` : `<li>ออกจากทุกตู้ ${p4(game.odds(ids, 'all')[i])}</li>${Object.keys(DG).filter(k => heroDg(k) && EL[n.kind] && k === 'm_' + n.kind).map(k => `<li>ตกจากดันเจี้ยน <b>${DG[k].name}</b> ได้ด้วย</li>`).join('')}`}</ul>`}`; };
  const D = DATA.dungeon, lvls = FL.map((F, i) => `<tr><td><b>${F.name}</b></td><td>${stg(F.lv)}</td><td>${Object.keys(F.stars).join('-')}</td><td>${[5, 10, 14, 24][i]}</td><td>${D.soul(i + 1)}</td></tr>`).join('');
  const plus = [1, 5, 10, 13, 15], st4 = [3, 4, 5, 6], cost = (star, n) => fmt(game.runeCost({ star, lv: n - 1 }).gold), roll = star => game.rerollCost({ star });
  const intros = l => l.map(i => { const n = H[i]; return `<div class="swapd"><span class="hc ${ELEM[i]}">${card3(i, '')}${rim(i)}${elem(i)}<span class="foot"><b>${n.name}</b></span></span><div><p>${rar(i)} ${n.role} ${n.element} สาย${DATA.classes[n.cls].name}</p><p>${['passive', 'ult'].map(k => `<b>${n.skills[k].name}</b> ${n.skills[k].text}`).join('<br>')}</p></div></div>`; }).join('');
  const OR = H.orion, duo = ['glaucus', 'asteria'], trio = ['eos', 'proteus', 'atalanta'], oddR = game.odds(ids, 'all');
  const moved = (l, rate) => l.map(([i, was]) => `<div class="swapd"><span class="hc ${ELEM[i]}">${card3(i, '')}${rim(i)}${elem(i)}<span class="foot"><b>${H[i].name}</b></span></span><div><p><b>${H[i].name}</b> จาก ${was} เป็น ${rar(i)}</p><p>${rate ? `อัตราในตู้รวม ${p4(oddR[i])}<br>` : ''}ย่อยตัวซ้ำได้หินธาตุตัวละ ${DATA.melt[H[i].rare]} (เดิม ${DATA.melt[was]})</p></div></div>`).join(''), inR = r => ids.filter(i => H[i].rare === r);
  const tkF = Array.from({ length: T.max }, (_, i) => i + 1).filter(f => Core.towerFloor(f).prize.ticket);
  const sumG = l => Object.values(l).reduce((a, q) => a + (q.gems || 0), 0), bookG = ['N', 'R', 'SR', 'SSR'].map(r => DATA.book[r]).join(' ');
  const oldM = new Set(Object.values(DG).flatMap(d => d.mons)), newM = DATA.biomes.map(b => b.mons.filter(m => !oldM.has(m))); // มอนสเตอร์ใหม่ = ตัวที่ดันเจี้ยนไม่ได้ใช้
  const foeNew = DATA.biomes.map((b, i) => { const el = DATA.monEl[b.mid], win = Object.keys(EL).find(k => EL[k].beats === el); return `<div class="nz"><img src="assets/enemies/boss_faces/${b.mid}.png" alt=""><div><b>${b.midName}</b><span>ด่าน ${stg(i * CH + DATA.bossEvery)} ${b.name}</span><small>${elk(el)} ธาตุ${EL[el].name}${win ? ` แพ้ทางธาตุ${EL[win].name}` : ''}</small></div><span class="nms">${newM[i].map(m => `<i style="background-image:url(assets/enemies/monsters/${m}.png)" role="img" aria-label="${DATA.monsters[m]}"></i>`).join('')}</span></div>`; }).join('');
  const ST = DATA.stun, stunner = Object.keys(H).filter(i => H[i].skills.ult.stun).map(i => { const u = H[i].skills.ult; return `<div class="nz"><img src="${skImg(i, 'ult')}" alt=""><div><small>${H[i].name}</small><b>${u.name}</b><span>มึน${u.do.includes('stunFront') ? 'ตัวหน้าสุด' : 'ทุกตัว'} ${u.stun} วินาที อเวค ${u.awake.stun} วินาที</span></div></div>`; }).join('');
  show('ประกาศ', `<div class="news"><p class="note" style="margin:0">อัปเดต 2 ม.ค. 2027</p>
    ${heroNew('theia')}
    <p class="warnt"><b>อัตราที่เปลี่ยน:</b> SSR ในตู้รวมเพิ่มจาก 7 เป็น ${SSRS.length} องค์ อัตรา SSR รวม ${p4(P.rates.SSR)} เท่าเดิม แบ่งเท่ากัน องค์ละ ${p4(game.odds(ids, 'all').theia)} (เดิม ${p4(P.rates.SSR / 7)}) ตู้เรทอัพเหมือนเดิม</p>
    <details ${game.s.news < 51 ? 'open' : ''}><summary>ประกาศก่อนหน้า: บอสโลกยากขึ้น</summary>
    ${raidLvNews()}</details>
    <details ${game.s.news < 50 ? 'open' : ''}><summary>ประกาศก่อนหน้า: หอคอยยากขึ้น</summary>
    ${towerLvNews()}</details>
    <details ${game.s.news < 49 ? 'open' : ''}><summary>ประกาศก่อนหน้า: ดันวัตถุดิบ ทอง และดันเจี้ยนพิเศษยากขึ้น</summary>
    ${dgLvNews()}</details>
    <details ${game.s.news < 48 ? 'open' : ''}><summary>ประกาศก่อนหน้า: เขาวงกต</summary>
    ${mazeNews()}</details>
    <details ${game.s.news < 47 ? 'open' : ''}><summary>ประกาศก่อนหน้า: ดันเจี้ยนรูนยากขึ้น</summary>
    ${runeLvNews()}</details>
    <details ${game.s.news < 46 ? 'open' : ''}><summary>ประกาศก่อนหน้า: กวาดล้างดันเจี้ยน</summary>
    ${sweepNews()}</details>
    <details ${game.s.news < 44 ? 'open' : ''}><summary>ประกาศก่อนหน้า: แจกไอเทมโค้ดปีใหม่</summary>
    ${codeNews()}</details>
    <details ${game.s.news < 43 ? 'open' : ''}><summary>ประกาศก่อนหน้า: ภารกิจใหม่ของตู้เรทอัพ</summary>
    ${mileNews()}</details>
    <details ${game.s.news < 42 ? 'open' : ''}><summary>ประกาศก่อนหน้า: ปรับการันตี SSR</summary>
    ${pityNews()}</details>
    <details ${game.s.news < 41 ? 'open' : ''}><summary>ประกาศก่อนหน้า: รูนแถว 4</summary>
    ${x4News()}</details>
    <details ${game.s.news < 40 ? 'open' : ''}><summary>ประกาศก่อนหน้า: รูน 6 ดาวหายากขึ้น</summary>
    ${runeNews()}</details>
    <details ${game.s.news < 39 ? 'open' : ''}><summary>ประกาศก่อนหน้า: หอคอยชั้น 101-200 และชุดรูนว่องไว</summary>
    ${towerNews()}</details>
    <details ${game.s.news < 38 ? 'open' : ''}><summary>ประกาศก่อนหน้า: อีเวนต์ ${FE.name}</summary>
    ${festNews()}</details>
    <details ${game.s.news < 37 ? 'open' : ''}><summary>ประกาศก่อนหน้า: รูนอัปเกรด ออปชันใหม่ 5 แบบ</summary>
    <h3 class="shead">รูนอัปเกรด ออปชันใหม่ 5 แบบ</h3><p>${['atk', 'def', 'aspd', 'care', 'cdr'].map(k => `<b class="nb">${RU.stats[k].name}</b>`).join(' ')}</p>
    <table><tbody>${Object.values(RU.colors).map(c => `<tr><td><b class="nb">${c.name}</b></td><td>${c.subs.map(k => `<span class="nb">${RU.stats[k].name}</span>`).join(', ')}</td></tr>`).join('')}</tbody></table>
    <ul><li>ค่าออปชันรองมากขึ้น ${RU.stats.hp.per / RU.stats.hp.was} เท่า โอกาสคริ ${RU.stats.crit.per / RU.stats.crit.was} เท่า รูนที่มีอยู่เพิ่มให้แล้วทุกเม็ด</li><li>ออปชันในเม็ดเดียวกันซ้ำกันได้ ทั้งตอนดรอปและตอนสุ่มใหม่</li><li>ลดคูลดาวน์จากรูนรวมทั้งตัวได้ไม่เกิน ${pct(RU.stats.cdr.max)}</li></ul>
    <h3 class="shead">ล็อกชนิด สุ่มแค่ค่า</h3><p>แตะรูนแล้วกด <b>สุ่มออปชันใหม่</b> เลือก <b>ล็อกชนิด สุ่มแค่ค่า</b> ได้ชนิดเดิมแน่นอน ใช้ทองและหิน ${RU.reroll.lock} เท่า</p>
    <h3 class="shead">อื่นๆ</h3><ul><li>เปลี่ยนคำเรื่องเวลาใช้อัลติเป็น <b>ลดคูลดาวน์</b> ทั้งเกม ผลของสกิลเท่าเดิม</li><li>บอสดันเจี้ยนพิเศษใส่รูนแบบเดียวกับผู้เล่น จึงแรงขึ้นเล็กน้อย</li></ul></details>
    <details ${game.s.news < 36 ? 'open' : ''}><summary>ประกาศก่อนหน้า: ฮีโร่ใหม่ ${H.atlas.name}</summary>
    ${heroNew('atlas')}</details>
    <details ${game.s.news < 35 ? 'open' : ''}><summary>ประกาศก่อนหน้า: สกิลใหม่ มึน</summary>
    <h3 class="shead">สกิลใหม่ มึน</h3><p>ศัตรูที่มึนจะหยุดตีและหยุดนับเวลาอัลติ ฮีโร่ที่ทำได้ตอนนี้</p>${stunner}
    <ul><li>บอสมึน ${pct(ST.boss)} ของเวลา หายแล้วไม่ติดซ้ำ ${ST.gap} วินาที</li><li>บอสโลกไม่ติดมึน</li><li>ใช้ในอารีน่าได้ จึงลดพลังโจมตีและชีวิตของฮีโร่กลุ่มนี้เฉพาะในอารีน่า ที่อื่นพลังเท่าเดิม</li></ul>
    ${DATA.cbt?.reset ? `<h3 class="shead">รีเซ็ตดาวแดงช่วง CBT</h3><p>ใช้แค่ <i class="gem"></i> ${DATA.cbt.reset} จากปกติ ${DATA.reset.gems.toLocaleString('en')} ลองเปลี่ยนตัวที่อัพได้เต็มที่ จบ CBT แล้วกลับเป็นราคาปกติ</p>` : ''}
    <h3 class="shead">ปรับหน้าจอ</h3><ul><li>หลังสู้อารีน่ามีสรุปการต่อสู้ของทั้งสองทีม พร้อมป้าย MVP</li><li>ตู้อัญเชิญบอกชื่อฮีโร่ที่ยังไม่มี การันตีฮีโร่ใหม่ได้ระดับไหนก็ได้ ไม่ใช่ SSR ของตู้แน่นอน</li></ul></details>
    <details ${game.s.news < 34 ? 'open' : ''}><summary>ประกาศก่อนหน้า: ฮีโร่ใหม่ ${H.dionysus.name}</summary>
    ${heroNew('dionysus')}</details>
    <details ${game.s.news < 33 ? 'open' : ''}><summary>ประกาศก่อนหน้า: ฮีโร่ใหม่ ${H.medea.name}</summary>
    ${heroNew('medea')}</details>
    <details ${game.s.news < 32 ? 'open' : ''}><summary>ประกาศก่อนหน้า: ฮีโร่ใหม่ ${H.prometheus.name}</summary>
    ${heroNew('prometheus')}</details>
    <details ${game.s.news < 31 ? 'open' : ''}><summary>ประกาศก่อนหน้า: ปรับตู้เรทอัพ</summary>
    <h3 class="shead">ปรับตู้เรทอัพ</h3><p>ตู้เรทอัพมี SSR ตู้ละ 5 องค์ ตัวที่ไม่ได้อยู่ในตู้จะไม่ออก SSR รวมยัง ${P.rates.SSR}% เท่าเดิม แต่ละองค์จึงออกบ่อยขึ้น</p>
    ${openUps().map(k => { const o = game.odds(null, k); return `<h3 class="shead">ตู้ ${B[k].name}</h3><table class="nlv"><tbody>${ssrIn(k).map(i => `<tr><td><b>${H[i].name}</b></td><td>${p4(o[i])}</td></tr>`).join('')}</tbody></table>`; }).join('')}
    <p class="warnt"><b>ปิดแล้ว:</b> ตู้นายพรานดารา และตู้ราชินีเจ็ดสมุทร ${H.orion.name}กับ${H.tharawadi.name}ยังออกได้จากตู้รวมและตู้ข้างบน จำนวนการันตีที่นับไว้ไม่หาย</p></details>
    <details ${game.s.news < 30 ? 'open' : ''}><summary>ประกาศก่อนหน้า: ฮีโร่ใหม่ ${H.achilles.name}</summary>
    ${heroNew('achilles')}</details>
    <details ${game.s.news < 29 ? 'open' : ''}><summary>ประกาศก่อนหน้า: ฮีโร่ใหม่ ${H.artemis.name}</summary>
    ${heroNew('artemis')}</details>
    <details ${game.s.news < 28 ? 'open' : ''}><summary>ประกาศก่อนหน้า: ดันธาตุตกตัวละคร</summary>
    <h3 class="shead">ดันธาตุตกตัวละครแล้ว</h3><p>${Object.keys(DG).filter(heroDg).map(k => DG[k].name).join(' ')} ให้ตัวละคร N R SR <b>ของธาตุนั้น</b>แทนหินธาตุ โอกาสได้ 2 เท่ายัง ${pct(D.bonus)}</p>
    <table class="nlv"><thead><tr><th>ระดับ</th><th>ได้</th><th>N</th><th>R</th><th>SR</th></tr></thead><tbody>${FL.map((F, i) => { const r = D.heroRate(i + 1); return `<tr><td><b>${F.name}</b></td><td>${D.heroN(i + 1)} ตัว</td><td>${r.N}%</td><td>${r.R}%</td><td>${r.SR}%</td></tr>`; }).join('')}</tbody></table>
    <ul>${Object.keys(DG).filter(k => heroDg(k) && !game.dropHeroes(k, 1).N).map(k => `<li>ธาตุ${EL[DG[k].mat].name}ยังไม่มีฮีโร่ N โอกาสส่วนนั้นไปรวมที่ R</li>`).join('')}<li>ใส่ช่องอัพดาวได้ทันที ตัวที่ยังไม่มีได้เป็นฮีโร่ใหม่</li><li><b>หินธาตุได้จากการย่อยตัวซ้ำ</b> N ${DATA.melt.N} R ${DATA.melt.R} SR ${DATA.melt.SR} ก้อน หินที่มีอยู่ไม่หาย</li><li>${DG.m_soul.name}ยังให้หินอเวคเหมือนเดิม</li></ul>
    <h3 class="shead">ประลองกับเพื่อน</h3><p>กดปุ่ม<b>เพื่อน</b>ข้างสนามรบ แล้วกด<b>ประลอง</b> เพื่อสู้กับทีมตั้งรับของเพื่อน ไม่จำกัดครั้ง ไม่เสียสิทธิ์อารีน่า ไม่มีคะแนนและรางวัล</p>
    <h3 class="shead">รีเซ็ตดาวเหลืองได้แล้ว</h3><p>ฮีโร่ทุกระดับที่เหลือง ${DATA.starStart + 1} ถึง ${DATA.starsPerTier} รีเซ็ตกลับไปเหลือง ${DATA.starStart} ได้ฟรี ตัวซ้ำที่ใช้ไปได้คืนครบ</p></details>
    <details ${game.s.news < 27 ? 'open' : ''}><summary>ประกาศก่อนหน้า: ${OR.name}แรงขึ้น</summary>
    <h3 class="shead">${OR.name}แรงขึ้น</h3><div class="swapd"><span class="hc ${ELEM.orion}">${card3('orion', '')}${rim('orion')}${elem('orion')}<span class="foot"><b>${OR.name}</b></span></span><div><p>${rar('orion')} ${OR.role} ${OR.element}</p><p><b>${OR.skills.passive.name}</b> โอกาสคริติคอล ${Math.round(OR.skills.passive.crit * 100)}% (เดิม 25%)<br><b>${OR.skills.ult.name}</b> ระลอกละ ${OR.skills.ult.mul} เท่า (เดิม 1.3 เท่า)</p></div></div>
    <ul><li>มีผลก่อนถึงดาวแดง ร่างดาวแดงแรงเท่าเดิม</li><li>อารีน่าปรับสมดุลใหม่ โอกาสชนะของแต่ละองค์ใกล้เคียงเดิม</li></ul></details>
    <details ${game.s.news < 26 ? 'open' : ''}><summary>ประกาศก่อนหน้า: เลเวลสูงสุดและความยากด่าน</summary>
    <h3 class="shead">ฮีโร่มีเลเวลสูงสุดตามดาว</h3><p>ถึงแล้วกด<b>ปลดขีดจำกัด</b> ใช้ทองกับหินธาตุ เพิ่มครั้งละ ${DATA.lvCap.step} เลเวล หรืออัพดาวให้เลเวลสูงสุดขึ้นฟรี</p>
    ${capTable()}
    <p>ถ้ามีฮีโร่ตัวไหนเลเวลสูงกว่านี้ ตัวอื่นปลดตามได้ถึงเลเวลนั้น ฮีโร่ที่เลเวลเกินอยู่แล้วไม่ถูกลด</p>
    <h3 class="shead">สมบัติมีเลเวลสูงสุดทุกชิ้น</h3><div class="nrel">${Object.entries(R).map(([id, q]) => `<span><img src="assets/items/relics/${id}.png" alt=""><b>${q.max}</b><small>${q.name}</small></span>`).join('')}</div>
    <p>ชิ้นที่เลเวลเกินอยู่แล้วไม่ถูกลด แต่อัปต่อไม่ได้ ราคาอัป${R.fang.name}และ${R.phoenix.name}แพงขึ้น</p>
    <h3 class="shead">ด่านยากขึ้น</h3><p>มอนสเตอร์และบอสในด่านเลือดเยอะขึ้นและตีแรงขึ้น ยิ่งด่านสูงยิ่งต่างมาก ดันเจี้ยนและหอคอยยากเท่าเดิม ถ้าติดด่าน ลอง<b>ตีบวกรูน</b>ให้ทีม</p>
    <h3 class="shead">ทองที่แจกลดลง</h3>
    <table class="nlv"><thead><tr><th>ได้จาก</th><th>เดิม</th><th>ใหม่</th></tr></thead><tbody><tr><td><b>ดันเจี้ยนทอง</b></td><td>100%</td><td>40%</td></tr><tr><td><b>หอคอย ชั้นที่แจกทอง</b></td><td>100%</td><td>30%</td></tr><tr><td><b>แลกทองในร้านอารีน่า</b></td><td>2 ชั่วโมง<br>สัปดาห์ละ 7 ครั้ง</td><td>${DATA.arena.shop.gold.min} นาที<br>สัปดาห์ละ ${DATA.arena.shop.gold.max} ครั้ง</td></tr></tbody></table>
    <p>ทองที่มีอยู่ในกระเป๋าไม่หาย</p></details>
    <details ${game.s.news < 25 ? 'open' : ''}><summary>ประกาศก่อนหน้า: รางวัลอัพดาวและภารกิจ</summary>
    <h3 class="shead">${SOUL.s_circe.name}${game.soulAt('s_circe').open ? 'เปิดแล้ว' : ''}</h3><p>${game.soulAt('s_circe').open ? `${soulEnd('s_circe')} เข้าได้จากปุ่มดันรูนในหน้าผจญภัย แล้วเลือกทั้งหมด ` : ''}บอส${H.circe.name}<b>เก่งขึ้นกว่าเดิมมาก</b> ควรพาฮีโร่ตามข้อมูลบุกยึดไปให้ครบ แพ้ไม่เสียรอบ</p>
    <h3 class="shead">อัพดาวฮีโร่ รับเพชร</h3><p>ฮีโร่แต่ละตัวถึงดาวนี้ครั้งแรก รับที่ภารกิจ แท็บท้าทาย ตัวที่ถึงแล้วรับย้อนหลังได้</p>
    <table class="nlv"><tbody>${DATA.starGift.map(g => `<tr><td><b>ดาว${sgName(g)}</b></td><td><i class="gem"></i> ${g.gems.toLocaleString('en')}</td></tr>`).join('')}</tbody></table>
    <p>รางวัลนี้ใช้แทนรางวัลเลเวลฮีโร่ เพชรเลเวลที่ถึงแล้วแต่ยังไม่ได้กดรับ เข้ากระเป๋าให้แล้ว</p>
    <h3 class="shead">ภารกิจรายสัปดาห์และรายเดือน</h3><p>เป้าหมายสูงขึ้น เพชรเท่าเดิม ข้อที่กดรับไปแล้วไม่กระทบ</p>
    <table class="nlv"><thead><tr><th>ภารกิจ</th><th>สัปดาห์</th><th>เดือน</th></tr></thead><tbody>${Object.entries(DATA.missions.week).map(([k, d]) => `<tr><td><b>${d.text}</b></td><td>${d.n.toLocaleString('en')}</td><td>${DATA.missions.month[k].n.toLocaleString('en')}</td></tr>`).join('')}</tbody></table>
    <h3 class="shead">ใช้ง่ายขึ้น</h3><ul><li>หน้าฮีโร่บอกว่าทีมไหนลงด่านอยู่ และแต่ละตัวอยู่ทีมไหน สลับทีมได้จากหน้านี้</li><li>สมุดฮีโร่ย้ายไปอยู่แถบขวาของสนามรบ</li><li>จอแนวนอนเห็นสนามรบกว้างขึ้น</li></ul></details>
    <details ${game.s.news < 24 ? 'open' : ''}><summary>ประกาศก่อนหน้า: ${DNAME.soul} ${SOUL.s_circe.name}</summary>
    <h3 class="shead">${DNAME.soul} ${SOUL.s_circe.name}</h3><div class="dgb">${soulBan('s_circe')}</div>
    <p>ชนะ${H.circe.name}แล้วรับฮีโร่${H.circe.name} ${rar('circe')} ชนะครั้งแรกได้แน่นอน หลังจากนั้นโอกาส ${pct(SO.rate)} ต่อครั้ง และได้แน่นอนทุก ${SO.pity} ครั้งที่ชนะ</p>
    <ul><li>ระดับ${SO.name} ชนะได้วันละ ${SO.daily} ครั้ง เปิด ${SO.days} วัน แพ้ไม่เสียรอบ</li><li>พาฮีโร่ตาม<b>ข้อมูลบุกยึด</b>ไปด้วย ทีมจะแรงขึ้นมาก</li>${game.soulAt('s_circe').start ? '<li>เข้าได้จากปุ่มดันรูนในหน้าผจญภัย แล้วเลือกทั้งหมด</li>' : '<li>เซิร์ฟเวอร์นี้ยังไม่เปิด จะแจ้งวันเปิดอีกครั้ง</li>'}</ul>
    <p class="warnt"><b>อัตราที่เปลี่ยน:</b> ${H.circe.name}ไม่ออกจากตู้อัญเชิญทุกตู้แล้ว และตู้เรทอัพ${H.circe.name}ปิดแล้ว SSR รวมยัง ${DATA.pull.rates.SSR}% เท่าเดิม ตู้รวมจึงเหลือ ${SSRS.length} องค์ องค์ละ ${p4(oddR[SSRS[0]])} ${H.circe.name}ที่มีอยู่แล้วไม่หาย</p></details>
    <details ${game.s.news < 23 ? 'open' : ''}><summary>ประกาศก่อนหน้า: บอสและมอนสเตอร์ใหม่</summary>
    <h3 class="shead">บอสใหม่ ${DATA.biomes.length} ตัว มอนสเตอร์ใหม่ ${newM.flat().length} ตัว</h3><p>ด่านที่ ${DATA.bossEvery} ของทุกบทมีบอสกลางบทเฝ้าอยู่ ส่วนบอสเดิมรออยู่ท้ายบท</p>${foeNew}
    <ul><li>มอนสเตอร์แต่ละบทไม่ซ้ำกันแล้ว</li><li>บอสกลางบทใช้ธาตุเดียวกับบอสท้ายบท พลังและรางวัลของด่านเท่าเดิม</li><li>ด่านที่ผ่านแล้วกลับไปเจอตัวใหม่ได้ เปิดหน้าแผนที่ แตะด่าน แล้วกดไปด่านนี้</li></ul></details>
    <details ${game.s.news < 22 ? 'open' : ''}><summary>ประกาศก่อนหน้า: เช็คชื่อใหม่และรางวัล 5 เท่า</summary>
    <h3 class="shead">เช็คชื่อ ${C.length} วันของดีขึ้นทุกช่อง</h3><p>ครบรอบได้ <i class="gem"></i> ${sumG(C).toLocaleString('en')} ตั๋วสุ่ม ${C.reduce((a, p) => a + (p.ticket || 0), 0)} ใบ ฮีโร่ SR วันที่ ${C.flatMap((p, i) => p.hero === 'SR' ? i + 1 : []).join(' และ ')} ฮีโร่ SSR วันที่ ${C.flatMap((p, i) => p.hero === 'SSR' ? i + 1 : []).join(' และ ')} วันที่รับไปแล้วไม่ได้รับซ้ำ</p>
    <h3 class="shead">รางวัลเพิ่มเป็น 5 เท่า</h3><ul><li><b>ภารกิจ</b> รายวัน <i class="gem"></i> ${sumG(DATA.quests).toLocaleString('en')} รายสัปดาห์ <i class="gem"></i> ${sumG(DATA.missions.week).toLocaleString('en')} รายเดือน <i class="gem"></i> ${sumG(DATA.missions.month).toLocaleString('en')} เมื่อทำครบทุกข้อ</li><li><b>หอคอย</b> ทุกชั้นที่ยังไม่ผ่าน เช่น ชั้นลงท้าย 5 ได้ <i class="gem"></i> ${T.prize(5).gems} ลงท้าย 0 ได้ <i class="gem"></i> ${T.prize(10).gems}</li><li><b>อารีน่า</b> เพชรและเหรียญจบสัปดาห์ รางวัลถึงขั้นใหม่ เพชรและเหรียญทุกครั้งที่สู้ และของชนะครั้งแรกของวัน</li></ul>
    <h3 class="shead">รีเซ็ตเลเวลได้แล้ว</h3><p>ในหน้าฮีโร่ แท็บอัพดาว กดรีเซ็ต แล้วเลือกเลเวล ได้ทองที่ใช้อัปคืน${DATA.reset.gold === 1 ? 'ครบ' : ''} ส่วนการรีเซ็ตดาวของฮีโร่ดาวแดง ใช้ ${feeText()} ต่อครั้ง ดาวม่วงยังฟรี</p>
    <h3 class="shead">ภารกิจเริ่มต้นแจกมากขึ้น</h3><p>ผู้เล่นใหม่ทำครบ ${DATA.guide.length} ข้อ ได้ <i class="gem"></i> ${DATA.guide.reduce((a, g) => a + (g.gems || 0), 0).toLocaleString('en')} และตั๋วสุ่ม ${DATA.guide.reduce((a, g) => a + (g.ticket || 0), 0)} ใบ</p>
    <h3 class="shead">ผ่านท้ายบท รับตั๋วสุ่ม</h3><p>ผ่านด่าน ${clearAt()} ครั้งแรก รับ<b>ตั๋วสุ่มด่านละ ${DATA.clearGift.ticket} ใบ</b> ใช้ได้ทุกตู้ คนที่ผ่านแล้วรับย้อนหลังได้ กดปุ่มภารกิจ แล้วเลือกแท็บท้าทาย</p></details>
    <details ${game.s.news < 21 ? 'open' : ''}><summary>ประกาศก่อนหน้า: รางวัลใหม่และอัตรา SSR</summary>
    <h3 class="shead">รางวัลใหม่ 4 อย่าง</h3>
    <ul><li><b>เช็คชื่อ ${C.length} วัน</b> มีฮีโร่ SR วันที่ ${C.findIndex(p => p.hero === 'SR') + 1} ฮีโร่ SSR วันที่ ${C.findIndex(p => p.hero === 'SSR') + 1} ภูตธาตุ ตั๋ว และเพชร ทุกคนเริ่มวันที่ 1 ใหม่</li><li><b>ภารกิจรายสัปดาห์และรายเดือน</b> เพิ่มจากรายวัน กดรับทั้งหมดได้ในครั้งเดียว</li><li><b>อารีน่า</b> จบสัปดาห์ได้เพชรตามขั้น ${DATA.arena.tiers[0].gems}-${DATA.arena.tiers[DATA.arena.tiers.length - 1].gems} ถึงขั้นใหม่ครั้งแรกได้เพิ่ม และชนะครั้งแรกของวันมีของแถม</li><li><b>อัพดาวฮีโร่</b> แต่ละตัวถึงดาว${DATA.starGift.map(sgName).join(' ')} ครั้งแรก รับเพชร ${DATA.starGift.map(g => g.gems.toLocaleString('en')).join(' ')} ที่ถึงแล้วรับย้อนหลังได้</li></ul>
    <h3 class="shead">เพชรมากขึ้นทุกกิจกรรม</h3>
    <table class="nlv"><thead><tr><th>ได้จาก</th><th>เดิม</th><th>ใหม่</th></tr></thead><tbody>${[['ภารกิจรายวันครบทุกข้อ', 110, sumG(DATA.quests)], ['ภารกิจรายสัปดาห์', '-', sumG(DATA.missions.week)], ['ภารกิจรายเดือน', '-', sumG(DATA.missions.month)], ['ผ่านด่านใหม่', 20, DATA.gemStage], ['ผ่านด่านบอส', 135, DATA.gemBoss], ['เลเวลผู้เล่น +1', 22, DATA.gemLevel], ['หอคอยชั้นลงท้าย 5 และ 0', '15 และ 45', `${T.prize(5).gems} และ ${T.prize(10).gems}`], ['สมุดฮีโร่ N R SR SSR', '40 75 150 370', bookG], ['บอสโลกต่อสัปดาห์', '-', sumG([...DATA.raid.mine, ...DATA.raid.team])]].map(([n, a, c]) => `<tr><td><b>${n}</b></td><td>${a}</td><td>${c}</td></tr>`).join('')}</tbody></table>
    <h3 class="shead">SSR ดาวแดงแรงขึ้น</h3><p>เมื่อถึงดาวแดง พลังโจมตีและชีวิตของ SSR เพิ่มอีก ${Math.round((DATA.redMul.SSR - 1) * 100)}% และ SR เพิ่มอีก ${Math.round((DATA.redMul.SR - 1) * 100)}% ฮีโร่อื่นแรงเท่าเดิม คนที่มีดาวแดงอยู่แล้วได้ทันที ไม่มีผลในอารีน่า</p>
    <h3 class="shead">อัตรา SSR เปลี่ยน</h3>
    <p class="warnt"><b>SSR รวมลดจาก 10% เหลือ ${P.rates.SSR}% ทุกตู้</b> SR จาก 36% เป็น ${P.rates.SR}% R จาก 27% เป็น ${P.rates.R}% N จาก 27% เป็น ${P.rates.N}% การันตี SSR ภายใน ${P.ssr} ครั้งเท่าเดิม และจำนวนที่นับไว้ไม่หาย</p>
    <p>กดปุ่มภารกิจในสนามรบเพื่อรับ</p></details>
    <details ${game.s.news < 20 ? 'open' : ''}><summary>ประกาศก่อนหน้า: ระดับเอฟเฟกต์สกิลและแถบรักษา</summary>
    <h3 class="shead">เลือกระดับเอฟเฟกต์สกิลได้แล้ว</h3><p>เครื่องร้อน กระตุก หรือแสงเยอะเกินไป ลดได้เลย</p>
    <table class="nlv fxt"><tbody>${[2, 1, 0].map(n => `<tr><td><b>${FXL[n][0]}</b></td><td>${FXL[n][1]}</td></tr>`).join('')}</tbody></table>
    ${fxRow()}
    <ul><li>เปลี่ยนทีหลังได้ในตั้งค่า จำแยกแต่ละเครื่อง</li><li>มีผลทั้งสนามรบ หอคอย อารีน่า และบอสโลก ดาเมจและผลแพ้ชนะเท่าเดิม</li></ul>
    <h3 class="shead">สถิติการต่อสู้บอกการรักษา</h3><p>กดปุ่ม <b>DPS</b> ใต้สนามรบ จะเห็นแถบเขียวเพิ่มของฮีโร่แต่ละตัว</p>
    <ul><li>สีเขียวเข้ม = รักษาทีม สีเขียวอ่อน = ดูดเลือดคืนตัวเองตอนตี</li><li>นับเฉพาะเลือดที่เพิ่มขึ้นจริง และมีช่องรวมทั้งทีมต่อวินาที</li></ul></details>
    <details ${game.s.news < 19 ? 'open' : ''}><summary>ประกาศก่อนหน้า: อัญเชิญถูกลงทุกตู้</summary>
    <h3 class="shead">อัญเชิญถูกลงทุกตู้</h3>
    <table class="nlv"><thead><tr><th>อัญเชิญ</th><th>เดิม</th><th>ใหม่</th></tr></thead><tbody><tr><td><b>10 ครั้ง</b></td><td>2,700</td><td><b>${P.cost10.toLocaleString('en')}</b></td></tr><tr><td><b>1 ครั้ง</b></td><td>300</td><td><b>${P.cost1}</b></td></tr></tbody></table>
    <ul><li>อัตราและการันตีเท่าเดิม</li><li>เพชรและตั๋วที่มีอยู่ครบ ใช้ราคาใหม่ได้ทันที</li><li>เพชรในแพ็กร้านค้าและสิทธิ์พรีเมียมเท่าเดิม</li></ul>
    <p class="warnt"><b>เพชรแจกฟรีลดลงตามราคา:</b> จำนวนครั้งที่สุ่มฟรีได้จึงใกล้เดิม</p>
    <table class="nlv"><thead><tr><th>ได้จาก</th><th>เดิม</th><th>ใหม่</th></tr></thead><tbody>${[['ผ่านด่านใหม่', 27, 20], ['ผ่านด่านบอส', 180, 135], ['ภารกิจครบทุกข้อต่อวัน', 150, 110], ['เลเวลผู้เล่น +1', 30, 22], ['สมุดฮีโร่ N R SR SSR', '50 100 200 500', '40 75 150 370'], ['หอคอยชั้นลงท้าย 5 และ 0', '20 และ 60', '15 และ 45']].map(([n, a, b]) => `<tr><td><b>${n}</b></td><td>${a}</td><td>${b}</td></tr>`).join('')}</tbody></table>
    <p>ภารกิจเริ่มต้นก็ลดตามสัดส่วนเดียวกัน</p></details>
    <details ${game.s.news < 18 ? 'open' : ''}><summary>ประกาศก่อนหน้า: ปรับสมดุลทั้งเกมและเปิด${DATA.servers[1].name}</summary>
    <h3 class="shead">ปรับสมดุลทั้งเกม</h3><p>ด่าน<b>ยากขึ้น</b> และตัวเลขทอง ราคา กับดาเมจทั้งเกม<b>เล็กลงจนอ่านง่าย</b></p>
    <ul><li>ดาเมจต่อการตี 1 ครั้งสูงสุด ${fmt(DATA.dmgCap)}</li><li>ทองที่ได้ลดลง ค่าอัปเลเวลและค่าตีบวกรูนปรับตามแล้ว</li><li>ดันเจี้ยนระดับ${FL.slice(1).map(F => F.name).join(' ')} และหอคอยชั้นสูง ศัตรูอ่อนลงให้เข้ากับด่านที่ยากขึ้น</li><li>${DATA.relics.hourglass.name}ปลดล็อกที่เลเวล ${DATA.relics.hourglass.need} และ${DATA.relics.crown.name}ที่เลเวล ${DATA.relics.crown.need}</li><li>อารีน่าและบอสโลกเหมือนเดิม</li></ul>
    <h3 class="shead">เซฟเดิมของคุณ</h3><p class="warnt"><b>เปลี่ยน:</b> ถ้าผ่านบทที่ 2 แล้ว เลเวลฮีโร่ เลเวลสมบัติ และทองที่มีอยู่ ถูกปรับเป็นระดับที่เหมาะกับด่านของคุณ เลขบางอย่างจึงขึ้นหรือลงจากเดิม</p>
    <p><b>อยู่ครบ:</b> ด่าน ฮีโร่ ดาว ตัวซ้ำ รูน เพชร ตั๋ว และวัตถุดิบ</p>
    <h3 class="shead">ค่าตีบวกรูนใหม่</h3>
    <table class="nlv"><thead><tr><th>ตีบวก</th><th>5 ดาว</th><th>6 ดาว</th><th>6 ดาวเหมาะเมื่อถึง</th></tr></thead><tbody>${[[6, 17], [9, 25], [15, 45]].map(([n, ch]) => `<tr><td><b>+${n}</b></td><td>${cost(5, n)}</td><td>${cost(6, n)}</td><td>ราวบทที่ ${ch}</td></tr>`).join('')}</tbody></table>
    <ul><li>สุ่มออปชันใหม่ต่อครั้ง 5 ดาว ทอง ${fmt(roll(5).gold)} 6 ดาว ทอง ${fmt(roll(6).gold)}</li><li>หินเสริมรูนและโอกาสสำเร็จเท่าเดิม</li></ul>
    <h3 class="shead">เปิด${DATA.servers[1].name}</h3><ul><li>เริ่มใหม่พร้อมกันทุกคน แยกเซฟ เพชร อันดับ อารีน่า และบอสโลก</li></ul></details>
    <details ${game.s.news < 17 ? 'open' : ''}><summary>ประกาศก่อนหน้า: ฮีโร่ใหม่ ${duo.length} องค์ แพนและโพรทูสเป็น SR</summary>
    <h3 class="shead">ฮีโร่ใหม่ ${duo.length} องค์</h3>${intros(duo)}
    <ul><li>ออกได้ทุกตู้ ตู้รวม ${duo.map(i => `${H[i].name} ${p4(oddR[i])}`).join(' ')}</li><li>ตัวซ้ำใช้ช่วยอัพดาวฮีโร่ธาตุน้ำและธาตุจันทร์ได้</li><li>ได้ครั้งแรกรับเพชรที่สมุดฮีโร่</li></ul>
    <h3 class="shead">แพนและโพรทูสขึ้นเป็น SR</h3>${moved([['pan', 'R'], ['proteus', 'R']], true)}
    <p class="warnt"><b>อัตราที่เปลี่ยน:</b> อัตรารวมของแต่ละระดับเท่าเดิม แต่จำนวนองค์ในระดับเปลี่ยน อัตราต่อองค์ในตู้รวมจึงเป็น</p>
    <table class="nlv"><thead><tr><th>ระดับ</th><th>องค์ละ</th><th>ฮีโร่</th></tr></thead><tbody>${['SR', 'R'].map(r => `<tr><td><b>${r}</b></td><td>${p4(oddR[inR(r)[0]])}</td><td>${inR(r).map(i => H[i].name).join(' ')}</td></tr>`).join('')}</tbody></table>
    <ul><li>ดาว เลเวล ตัวซ้ำ รูน และสกิลเท่าเดิม SSR และ N ออกเท่าเดิม</li><li>ในอารีน่าและบอสโลกปรับพลังของแพนและโพรทูสเล็กน้อยตามระดับใหม่</li></ul></details>
    <details ${game.s.news < 16 ? 'open' : ''}><summary>ประกาศก่อนหน้า: ภูตธาตุและหน้าเข้าเกมใหม่</summary>
    <h3 class="shead">ใหม่ ภูตธาตุ ${ELVES.length} ตัว</h3><p>การ์ดธาตุที่ได้จากการรีเซ็ตดาว กลายเป็น<b>ภูตธาตุ</b> ตัวละครระดับ N ที่ลงสนามได้จริง</p>${ELVES.map(i => `<div class="nz"><span class="tile">${feedPic(i)}</span><div><b>${H[i].name}</b><span>${H[i].skills.normal.text}</span><small>${elk(H[i].kind)} ${H[i].element} สาย${DATA.classes[H[i].cls].name}</small></div></div>`).join('')}
    <ul><li>การ์ดธาตุที่มีอยู่เปลี่ยนเป็นภูตให้เอง จำนวนเท่าเดิม</li><li>ได้ภูตธาตุไหนครั้งแรก ภูตตัวนั้นเข้าร่วมถาวร ใช้อัพดาวจนหมดก็ไม่หาย</li><li>อัปเลเวล ใส่รูน และลงทีมได้ทุกโหมด นับโบนัสธาตุและสาย</li><li>ใส่ช่องอัพดาวม่วงและแดงของฮีโร่ธาตุเดียวกันได้เหมือนเดิม</li><li>มีแค่โจมตีปกติ อยู่ที่เหลือง ${DATA.starStart} ดาว อัพดาวและย่อยไม่ได้</li><li>ไม่ออกในตู้อัญเชิญ อัตราทุกตู้เท่าเดิม</li></ul>
    <h3 class="shead">หน้าเข้าเกมใหม่</h3><p>ภาพใหม่รวม SSR ครบ 6 องค์ พร้อมโลโก้ใหม่ และการ์ดตอนอัญเชิญดูง่ายขึ้น แสดงแค่ชื่อ ระดับ และธาตุ</p></details>
    <details ${game.s.news < 15 ? 'open' : ''}><summary>ประกาศก่อนหน้า: เปลี่ยนระดับฮีโร่ 2 องค์</summary>
    <h3 class="shead">เปลี่ยนระดับฮีโร่ 2 องค์</h3>${moved([['eos', 'R'], ['hephaestus', 'SR']])}
    <ul><li>ดาว เลเวล ตัวซ้ำ รูน และสกิลเท่าเดิม</li><li>ในอารีน่าและบอสโลกปรับพลังของสององค์นี้เล็กน้อยตามระดับใหม่</li></ul></details>
    <details ${game.s.news < 13 ? 'open' : ''}><summary>ประกาศก่อนหน้า: บอสโลก</summary>
    ${raidUI.news()}</details>
    <details ${game.s.news < 12 ? 'open' : ''}><summary>ประกาศก่อนหน้า: ฮีโร่ใหม่ ${trio.length} องค์</summary>
    <h3 class="shead">ฮีโร่ใหม่ ${trio.length} องค์</h3>${intros(trio)}
    <ul><li>ออกได้ทุกตู้ ตู้รวม ${trio.map(i => `${H[i].name} ${p4(oddR[i])}`).join(' ')}</li><li>ตัวซ้ำใช้ช่วยอัพดาวฮีโร่ธาตุเดียวกันได้ ธาตุไฟและน้ำมีตัวช่วยเพิ่มขึ้น</li></ul>
    <p class="warnt"><b>อัตราที่เปลี่ยน:</b> อัตรารวมของระดับ R เท่าเดิม แต่แบ่งกัน 5 องค์ ${H.pan.name}และ${H.chloris.name}จึงออกน้อยลงต่อองค์ ตัวช่วยอัพดาวธาตุไม้จะสะสมช้าลง ส่วน SSR ในตู้รวมยังองค์ละ ${p4(oddR[SSRS[0]])}</p>
    <h3 class="shead">อัลติสวยขึ้นทุกองค์</h3><ul><li><b>ร่างปกติและร่างม่วง</b> อาวุธ คลื่น เปลวไฟ และเวทเป็นภาพวาดใหม่</li><li><b>ร่างอเวค</b> มีสัตว์หรือของวิเศษคู่กายตัวใหญ่ปรากฏหลังฮีโร่ พร้อมอาวุธยักษ์ปิดท้าย</li><li>โอไรออนและเซอร์ซีมีท่ายืนใหม่ หันหน้ามาทางผู้เล่น</li><li>พลังและดาเมจเท่าเดิม เปลี่ยนเฉพาะภาพ</li></ul></details>
    <details ${game.s.news < 11 ? 'open' : ''}><summary>ประกาศก่อนหน้า: ตั๋วสุ่ม</summary>
    <h3 class="shead">ใหม่ ตั๋วสุ่ม</h3><div class="nz"><span class="tkpic">${ico('ticket')}</span><div><b>1 ใบ อัญเชิญได้ 1 ครั้ง</b><span>ใช้ได้ทุกตู้ แทนเพชร ${P.cost1}</span><small>อัตราและการันตีเหมือนใช้เพชร นับต่อกัน</small></div></div>
    <table class="nlv"><thead><tr><th>ได้จาก</th><th>จำนวน</th></tr></thead><tbody><tr><td><b>เช็คอินวันที่ 7</b></td><td>1 ใบ</td></tr><tr><td><b>หอคอยชั้น ${tkF.join(' ')}</b></td><td>ชั้นละ ${Core.towerFloor(tkF[0]).prize.ticket} ใบ</td></tr></tbody></table>
    <ul><li>มีตั๋วพอ ปุ่มอัญเชิญจะใช้ตั๋วก่อนเพชร ดูที่ปุ่มได้ก่อนกด</li><li>อัญเชิญ 10 ครั้งใช้ตั๋วที่มีก่อน ที่ขาดจ่ายเพชรครั้งละ ${P.cost10 / 10}</li><li>สุ่มฟรีรายวันยังมีเหมือนเดิม และใช้ก่อนตั๋ว</li></ul>
    <p class="warnt"><b>ของรางวัลเดิมที่เปลี่ยน:</b> ตั๋วมาแทนเพชรในเช็คอินวันที่ 7 และหอคอยชั้นข้างบน ส่วนเช็คอินวันที่ 3 เปลี่ยนจากเพชรเป็นทอง ชั้นหอคอยที่ผ่านไปแล้วไม่ได้ตั๋วย้อนหลัง</p></details>
    <details ${game.s.news < 10 ? 'open' : ''}><summary>ประกาศก่อนหน้า: ฮีโร่ใหม่ ${N2.name}</summary>
    ${heroNew(W.get)}
    <h3 class="shead">องค์เดิมเปลี่ยนชื่อเป็น ${O2.name}</h3><div class="swapd"><span class="hc ${ELEM[W.had]}">${card3(W.had, '')}${rim(W.had)}${elem(W.had)}<span class="foot"><b>${O2.name}</b></span></span><div><p>${W.was}ฮู้ดเขียวย้ายจาก SSR เป็น ${rar(W.had)} และปรับพลังลงตามระดับ ภาพและท่าเหมือนเดิม</p><p>ดาว เลเวล และตัวซ้ำที่มีอยู่ครบ ตัวซ้ำใช้ช่วยอัพดาวฮีโร่${O2.element}องค์อื่นได้แล้ว</p></div></div>
    <p class="warnt"><b>ชดเชย:</b> ใครมีองค์เดิมอยู่ก่อนอัปเดตนี้ ได้${N2.name}องค์ใหม่ฟรี 1 ตัว เริ่มที่ดาวเหลือง 4 เข้าเกมแล้วได้ทันที</p></details>
    <details ${game.s.news < 9 ? 'open' : ''}><summary>ประกาศก่อนหน้า: ค่าตีบวกรูนและสุ่มออปชันรูน</summary>
    <h3 class="shead">ค่าตีบวกรูนเท่ากันทุกคน</h3><p>เดิมทองที่ใช้ขึ้นกับด่านสูงสุดและโบนัสทองของแต่ละคน ตอนนี้ขึ้นกับดาวและเลขบวกของรูนเท่านั้น หินและโอกาสสำเร็จเท่าเดิม</p>
    <table class="nlv"><thead><tr><th>ทองต่อครั้ง</th>${st4.map(s => `<th>${s} ดาว</th>`).join('')}</tr></thead><tbody>${plus.map(n => `<tr><td><b>+${n}</b></td>${st4.map(s => `<td>${cost(s, n)}</td>`).join('')}</tr>`).join('')}</tbody></table>
    <p class="warnt"><b>รูนดาวสูงช่วงท้ายใช้ทองมาก</b> ราคาแพงขึ้นทุกขั้นบวก รูนที่ตีบวกไว้แล้วไม่เปลี่ยน</p>
    <h3 class="shead">ใหม่ สุ่มออปชันรูน</h3><p>แตะรูนแล้วกด <b>สุ่มออปชันใหม่</b> เลือกได้ทีละช่อง</p>
    <ul><li>ได้ออปชันเดิมค่าใหม่ หรือออปชันแบบอื่นของรูนสีนั้น</li><li>เทียบก่อนแล้วเลือกเก็บของเดิมหรือใช้ของใหม่ ทองกับหินที่ใช้สุ่มไม่คืน</li><li>จำนวนครั้งที่ออปชันเคยเพิ่มจากการตีบวกไม่หาย</li><li>ราคาต่อครั้ง ${st4.slice(2).map(s => `${s} ดาว ทอง ${fmt(roll(s).gold)} หิน ${roll(s).stone}`).join(', ')}</li></ul></details>
    ${DATA.cbt && DATA.cbt.wipe ? `<details ${game.s.news < 8 ? 'open' : ''}><summary>ประกาศก่อนหน้า: จบ CBT แล้วล้างเซฟทุกคน</summary>
    <h3 class="shead">จบ CBT แล้วล้างเซฟทุกคน</h3><p>ตอนเปิดจริงทุกคนจะเริ่มใหม่พร้อมกัน เพื่อให้แข่งกันได้เท่าเทียม</p>
    <ul><li><b>ที่จะถูกล้าง:</b> ฮีโร่ ดาว รูน สมบัติ เพชร ทอง ด่าน หอคอย และอันดับ รวมถึงเพชรของขวัญ CBT</li><li><b>ที่ยังใช้ได้:</b> บัญชี Google เดิม ไม่ต้องสมัครใหม่</li><li><b>ของที่ระลึก:</b> ผู้เล่นที่ร่วม CBT จะได้รับตอนเปิดจริง รายละเอียดจะแจ้งอีกครั้ง</li></ul>
    <p class="warnt"><b>ยังไม่กำหนดวันจบ CBT</b> จะแจ้งล่วงหน้าอย่างน้อย ${DATA.cbt.wipe} วัน ระหว่างนี้เล่นได้ตามปกติ</p></details>` : ''}
    <details ${game.s.news < 6 ? 'open' : ''}><summary>ประกาศก่อนหน้า: ฮีโร่ใหม่ ${N.name}</summary>
    ${heroNew(nid)}
    <h3 class="shead">${O.name}เปลี่ยนเป็น ${O.rare}</h3><p>${O.name}ย้ายจาก SSR เป็น ${O.rare} และปรับพลังลงตามระดับ ดาว เลเวล และตัวซ้ำที่มีอยู่ครบ ตัวซ้ำใช้ช่วยอัพดาวฮีโร่${O.element}องค์อื่นได้แล้ว</p><p class="warnt"><b>ชดเชย:</b> ใครมี${O.name}อยู่ก่อนอัปเดตนี้ ได้${N.name}ฟรี 1 ตัว เข้าเกมแล้วได้ทันที</p></details>
    <details ${game.s.news < 5 ? 'open' : ''}><summary>ประกาศก่อนหน้า: ดันเจี้ยน ${FL.length} ระดับและเริ่มวันใหม่ ${DATA.resetHour}:00</summary>
    <h3 class="shead">ดันเจี้ยนเหลือ ${FL.length} ระดับ</h3><p>ดันรูน วัตถุดิบ และทอง เปลี่ยนจาก 10 ชั้นเป็น ${FL.map(F => F.name).join(' ')}</p>
    <table class="nlv"><thead><tr><th>ระดับ</th><th>เท่าด่าน</th><th>ดาวรูน</th><th>หินธาตุ</th><th>หินอเวค</th></tr></thead><tbody>${lvls}</tbody></table>
    <p>ชั้นที่เคยผ่านแปลงให้แล้ว: ${D.was.map((n, i) => `ชั้น ${n} = ${FL[i].name}`).join(', ')}</p>
    <h3 class="shead">ลงน้อยรอบลง ได้ต่อรอบมากขึ้น</h3><ul><li>ดันรูนและดันวัตถุดิบลงได้วันละ ${D.keyCap} รอบ กุญแจแยกกัน เก็บได้สูงสุด ${D.keyCap} ดอก</li><li>ดันรูนได้รอบละ ${D.runeN} เม็ด จากเดิม 1 เม็ด หินเสริมรูนก็ได้มากขึ้น</li><li>หินธาตุและหินอเวคต่อรอบเพิ่มขึ้น ลงครบทุกวันได้รวมใกล้เคียงเดิม</li><li>กุญแจดันรูนในร้านอารีน่าเปลี่ยนเป็นครั้งละ 1 ดอก</li></ul>
    <h3 class="shead">เริ่มวันใหม่เวลา ${DATA.resetHour}:00 น.</h3><p>รอบดันเจี้ยนทุกแบบและอารีน่ากลับมาเต็มพร้อมกันทุกวัน ภารกิจ เช็คอิน และสุ่มฟรีก็เริ่มใหม่เวลานี้ รอบที่เหลือไม่สะสมข้ามวัน</p>
    <h3 class="shead">หุบเมนูซ้ายได้แล้ว</h3><p>กดลูกศรบนแถบเมนูซ้ายในหน้าผจญภัย จะเห็นสนามรบเต็มขึ้น</p></details>
    <details ${game.s.news < 4 ? 'open' : ''}><summary>ประกาศก่อนหน้า: หอคอยและเช็คอินรายวัน</summary>
    <h3 class="shead">หอคอยโอลิมปัส ${T.max} ชั้น</h3><p>ขึ้นทีละชั้น รับรางวัลชั้นละครั้ง ไม่ใช้กุญแจ แพ้แล้วลองใหม่ได้เรื่อยๆ บางชั้นมีกติกาว่าต้องพาใครไป</p>
    <div class="nz">${foeFace(duel)}<div><b>ชั้นที่ลงท้ายด้วย ${T.duel.on.join(' และ ')}</b><span>สู้กับทีมฮีโร่ 4 องค์ ตั้งแต่ N ถึง SSR</span><small>แต่ละองค์ใช้อัลติของตัวเอง ยิ่งสูงยิ่งเจอระดับหายาก</small></div></div>
    <p>${game.dungeonOpen() ? 'เข้าได้จากปุ่มหอคอยในหน้าผจญภัย' : `เปิดเมื่อผ่านด่าน ${stg(DATA.dungeon.need)}`}</p>
    <h3 class="shead">เช็คอินรายวัน</h3><p>เข้าเกมวันละครั้งรับของฟรี ${C.length} วันต่อรอบ ขาดวันไหนไม่ต้องเริ่มใหม่ ครบแล้ววนรอบใหม่ วันสุดท้ายได้${prizes(last).map(([, n, t]) => `${t} ${n}`).join(' และ')} เปิดดูได้ที่ปุ่มภารกิจ</p>
    <h3 class="shead">บอสดันเจี้ยนตัวใหญ่ขึ้น</h3><p>บอสในดันรูน วัตถุดิบ และทองตัวใหญ่ขึ้นทุกตัว พลังและเลือดเท่าเดิม</p></details>
    <details ${game.s.news < 3 ? 'open' : ''}><summary>ประกาศก่อนหน้า: สกิลอเวคโฉมใหม่และจอแนวนอน</summary>
    <h3 class="shead">สกิลอเวคโฉมใหม่</h3><p>ฮีโร่ดาวแดงทั้ง ${Object.keys(H).length} องค์ได้เอฟเฟกต์ใหม่ อัลติเปลี่ยนทั้งฟ้าและมีท่าปิดฉากของตัวเอง โจมตีปกติก็มีแสงเพิ่ม</p><p>สกิลทั้ง 3 เปลี่ยนชื่อและไอคอนเมื่ออเวค อัลติของฮีโร่คุณ:</p><div class="nzs">${team}</div>
    <p>พลังและผลของสกิลเท่าเดิม ฮีโร่ที่อเวคแล้วได้ของใหม่ทันที ที่เหลือปลดล็อกเมื่ออัพถึงดาวแดง 1 ดูชื่อและไอคอนใหม่ก่อนได้ที่แท็บข้อมูลของฮีโร่</p>
    <h3 class="shead">เล่นแนวนอนบนมือถือดีขึ้น</h3><p>จัดหน้าจอแนวนอนใหม่ทุกหน้า สนามรบเต็มจอ เมนูอยู่ด้านซ้าย ลองหมุนเครื่องดูได้เลย</p></details>
    <details ${game.s.news < 2 ? 'open' : ''}><summary>ประกาศก่อนหน้า: บทใหม่ ${from + 1}-${DATA.biomes.length} และบอสใหม่</summary>
    <h3 class="shead">บทใหม่ ${from + 1}-${DATA.biomes.length} และบอสใหม่</h3><p>ต่อจากด่าน ${stg(from * CH)} มีฉาก แผนที่ และบอสใหม่บทละ ${CH} ด่าน</p>${zones}
    ${game.s.best > from * CH ? `<p class="warnt"><b>ด่าน ${stg(from * CH + 1)} ขึ้นไปเปลี่ยนฉาก บอส และธาตุศัตรู</b> ด่านที่ผ่านแล้วและของทั้งหมดยังอยู่ครบ ลองเช็กธาตุทีมก่อนลุยต่อ</p>` : ''}
    <h3 class="shead">บอสเดิมโฉมใหม่</h3><p>บอสเดิมทั้งในด่านและดันเจี้ยนวาดใหม่ทุกตัว ตัวใหญ่ขึ้น มีท่าโจมตีใหม่ พลังและเลือดเท่าเดิม</p></details>
    <details ${game.s.news < 1 ? 'open' : ''}><summary>ประกาศก่อนหน้า: ตู้อัญเชิญและดาวม่วง SSR</summary>
    <h3 class="shead">ตู้อัญเชิญใหม่</h3><p>อัตราตอนนี้ SSR รวม ${P.rates.SSR}%</p><ul>${ban}</ul><p>การันตีเหมือนเดิม SSR ภายใน ${P.ssr} ครั้ง ฮีโร่ใหม่ภายใน ${P.pity} ครั้งจนกว่าจะครบทุกตัว จำนวนที่นับไว้ไม่หาย และนับร่วมกันทุกตู้ SSR จากการันตีสุ่มตามสัดส่วนของตู้</p>
    <h3 class="shead">อัพดาวม่วงของ SSR</h3><p>บางดาวต้องใช้ตัวซ้ำของฮีโร่ตัวนั้น ใช้ตัวอื่นหรือภูตธาตุแทนไม่ได้</p><ul>${own.map((n, i) => n ? `<li><b>ม่วง ${i + 1}</b> ตัวซ้ำ ${n} ตัว${slot[i] > n ? ` + ตัวธาตุเดียวกัน ${slot[i] - n} ตัว` : ''}</li>` : '').join('')}</ul><p>หินธาตุเท่าเดิม ฮีโร่ N R SR ไม่เปลี่ยน ดาวที่อัพไปแล้วไม่หาย</p>
    <p class="warnt"><b>เก็บตัวซ้ำ SSR ไว้อัพดาว</b> ย่อยแล้วเอาคืนไม่ได้ ถ้ารีเซ็ตดาว ตัวซ้ำ SSR ที่ใช้ไปได้คืนครบ</p></details></div>
    <div class="go two"><button class="btn blue" data-go="gacha">ไปหน้าอัญเชิญ</button><button class="btn gold" data-close>รับทราบ</button></div>`);
  closed = () => { game.s.news = DATA.news; store(); };
}
// ---------- สมาชิก (CBT: อีเมลอย่างเดียว)
const esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
function account() {
  if (!Member.open) return '';
  return Member.email ? `<div class="row fxl"><p class="note acc"><b>${esc(Member.email)}</b>${Member.savedAt ? 'บันทึกล่าสุด ' + new Date(Member.savedAt).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' }) + ' น.' : 'กำลังบันทึกขึ้นบัญชี'}</p><button class="plain mini" data-act="leave">ออกจากบัญชี</button></div>${Member.device ? '<div class="row fxl"><p class="note acc"><b>เครื่องที่จำไว้</b>สลับมาเล่นได้ไม่ต้องเข้า Google ใหม่</p><button class="plain mini" data-act="forgetOthers">ลืมเครื่องอื่น</button></div>' : ''}` : '<button class="btn gold" data-act="signup">สมัครสมาชิก / เข้าบัญชี</button>';
}
const giftText = o => 'รับของวันนี้: ' + [o.gems && `เพชร ${o.gems}`, o.ticket && `ตั๋ว ${o.ticket} ใบ`].filter(Boolean).join(' + ');
const giftPack = () => DATA.shop.find(p => p.id === DATA.cbt.pack);
const giftList = () => `<div class="bigsum"><i class="gem" style="width:28px;height:28px"></i> ${DATA.cbt.gems.toLocaleString('en-US')}</div><p style="margin:0;text-align:center"><b>+ ${giftPack().name} ${giftPack().days} วัน ฟรี</b> (รวมเพชร ${giftPack().gems} ในแพ็ก)</p>`;
// ซื้อด้วยเงินจริงช่วง CBT: ต้องบอกก่อนจ่ายว่าเซฟจะถูกล้าง แพ็กไหนคืนและแพ็กไหนไม่คืน (ผู้ใช้กำหนด 2027-01-01: แพ็กเฮลิออสไม่คืน ต้องตรงกับ wipe_keep ใน supabase/wipe.sql)
const TERMS = '<p class="note terms">ขายโดย Indiz Soft ผู้พัฒนาเกม ของใช้ได้เฉพาะในเกมนี้ <a href="terms.html" target="_blank" rel="noopener">เงื่อนไขการซื้อและคืนเงิน</a></p>';
const paidWipe = p => DATA.cbt && DATA.cbt.wipe && Pay.mode === 'live' && !Pay.sandbox ? `<p class="warnt"><b>ตอนนี้เป็นช่วง CBT</b> จบแล้วเซฟทุกคนจะถูกล้าง รวมถึงของที่ซื้อ ${p && p.star ? '<b>แพ็กนี้ไม่คืนหลังล้างเซฟ</b>' : 'แพ็กที่ซื้อจะคืนให้บัญชีเดิมหลังล้างเซฟ ยกเว้นแพ็กเฮลิออสที่ไม่คืน'} แจ้งวันล่วงหน้าอย่างน้อย ${DATA.cbt.wipe} วัน</p>` : '';
const giftShow = () => { SND.gift(); show('ของขวัญ CBT', `<p style="margin:0;text-align:center">ขอบคุณที่ร่วมทดสอบ ได้รับแล้ว</p>${giftList()}${wipeNote()}<p class="note">กดรับเพชรรายวันของพรีเมียมได้ที่ร้านค้า</p>${OK('รับทราบ')}`); };
const inApp = () => /\bLine\/|FBAN|FBAV|Instagram/.test(navigator.userAgent); // Google ไม่ให้ล็อกอินในเบราว์เซอร์ของแอปแชต
// ตัวกล่องเข้าบัญชี ใช้ทั้งหน้าต่างสมาชิกในเกมและขั้นเข้าสู่ระบบก่อนเข้าเกม  [ปุ่มหรือช่องกรอก, หมายเหตุ]
const authBox = (msg, email) => { const m = `<p class="rmsg" role="status">${msg ? `<b class="bad">${esc(msg)}</b>` : ''}</p>`, line = /\bLine\//.test(navigator.userAgent); return Member.device
  ? [`<p class="note" style="margin:0">บัญชี <b>${esc(Member.device)}</b></p>${m}<button class="btn gold" data-act="resume">เล่นต่อบนเครื่องนี้</button><button class="btn quiet" data-act="otherG">ใช้บัญชีอื่น</button>`, '<p class="note">เล่นต่อจากเซฟล่าสุดในบัญชี ถ้าเปิดเกมที่เครื่องอื่นอยู่ เครื่องนั้นจะหยุดเล่น</p>'] : Member.google
  ? [m + (inApp() ? `<p class="warnt" style="margin:0">Google ไม่ให้เข้าบัญชีจากในแอปนี้ ${line ? 'กดปุ่มด้านล่างเพื่อเปิดใน' : 'เปิดเมนูของแอปแล้วเลือกเปิดใน'}เบราว์เซอร์ เซฟที่เล่นในแอปนี้จะไม่ตามไป</p>${line ? '<a class="btn gold" href="?openExternalBrowser=1">เปิดในเบราว์เซอร์</a>' : ''}` : '<button class="btn gold" data-act="google">เข้าด้วย Google</button>'),
    '<p class="note">ผู้เล่นเดิมใช้ Google ที่เป็นอีเมลเดียวกับที่เคยสมัคร จะได้เซฟเดิม เราเก็บอีเมลเพื่อบันทึกเกมและติดต่อเรื่อง CBT เท่านั้น <a href="privacy.html" target="_blank" rel="noopener">นโยบายความเป็นส่วนตัว</a></p>']
  : [`<form id="joinForm" novalidate><label for="email" class="note">อีเมล</label><input id="email" type="email" inputmode="email" autocomplete="email" maxlength="254" placeholder="name@example.com" value="${esc(email)}">${m}<button class="btn gold" id="joinGo">สมัคร / เข้าเล่น</button></form>`,
    '<p class="note">ช่วง CBT ยังไม่มีรหัสผ่าน ใครรู้อีเมลนี้ก็เข้าบัญชีได้ อย่าบอกอีเมลที่ใช้เล่นกับคนอื่น เราเก็บอีเมลเพื่อบันทึกเกมและติดต่อเรื่อง CBT เท่านั้น ขอลบบัญชีได้กับทีมงาน</p>']; };
const giftBox = () => game.canGift() ? `<div class="giftbox"><b>สมัครแล้วรับทันที</b>${giftList()}</div>` : '';
const signup = (msg = '', email = '') => { const [a, n] = authBox(msg, email); if (Member.device) return show('เล่นต่อ', `${a}${n}<button class="btn quiet" data-close>ไว้ทีหลัง</button>`); show('สมาชิก CBT', `<p style="margin:0">${manySrv ? `<b>${esc(Member.srv.name)}</b> ` : ''}${Member.google ? 'เข้าด้วยบัญชี Google เซฟจะเก็บไว้ในบัญชี เล่นต่อจากเครื่องอื่นได้ คนอื่นเข้าแทนไม่ได้' : 'ใส่อีเมลเพื่อสมัครหรือเข้าบัญชีเดิม ไม่ต้องตั้งรหัสผ่าน เซฟจะเก็บไว้ในบัญชี เล่นต่อจากเครื่องอื่นได้'}</p>${giftBox()}${wipeNote()}${a}<button class="btn quiet" data-close>เล่นก่อน ไว้สมัครทีหลัง</button>${n}`); };
const authFail = (msg, email) => started ? signup(msg, email) : loginShow(msg, email);
// เอาเซฟจากบัญชีมาเล่น (ล้างค่าแปลกปลอมก่อนเสมอ) เก็บรหัสรับของร้านค้าของเครื่องนี้ไว้
function useCloud(s) { const me = game.s.shop.player; swap(s); game.s.shop.player = me; store(); return s; }
const lineOf = s => `ด่าน ${stg(s.best)} · ฮีโร่ ${Object.keys(s.heroes).filter(id => !H[id].elf).length} ตัว · <i class="gem"></i> ${fmt(s.gems)}`;
const ahead = (a, b) => ['pulls', 'kills', 'best', 'tower'].every(k => a[k] >= b[k]); // เซฟ a ไปไกลกว่าหรือเท่ากับ b ทุกด้าน: สุ่ม ฆ่ามอนสเตอร์ ด่าน หอคอย (tests/enter.test.js ตัดบรรทัดนี้ไปรัน)
const linked = s => s.acc || s.shop.receipts.includes('cbt-gift'); // เซฟนี้เคยอยู่ในบัญชีแล้ว (เซฟก่อนมีช่อง acc ดูจากของขวัญสมัคร ซึ่งรับได้ตอนเข้าบัญชีเท่านั้น)
let joining = false;
async function join() {
  const email = $('email').value.trim(); if (joining) return;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return authFail('รูปแบบอีเมลไม่ถูกต้อง', email);
  joining = true; $('joinGo').disabled = true; $('joinGo').textContent = 'กำลังเข้าบัญชี...'; Member.hold = true; let r;
  try { r = await Member.join(email); } catch (e) { Member.hold = false; if (dlg.open && $('joinForm')) authFail(e.code ? e.message : 'ติดต่อเซิร์ฟเวอร์ไม่ได้ ลองใหม่อีกครั้ง', email); return; } finally { joining = false; }
  if (!started) { Member.back = r; dlg.close(); return start(); } // เข้าจากขั้นเข้าสู่ระบบ: เข้าเกมก่อนแล้ว start() เรียก joined ให้
  joined(r);
}
// เข้าบัญชีได้แล้ว: เลือกเซฟ รับของขวัญ แล้วเล่นต่อ (ใช้ทั้งอีเมลและ Google)
function joined(r) {
  const cloud = r.save && Core.cleanSave(r.save), mine = game.s, fresh = mine.best === 1 && !mine.pulls;
  const done = (s, m) => { Member.adopt = !s && !linked(mine) ? game.s : null; Member.use(r); Member.hold = false; if (s) { const l = useCloud(s).last; if (closed) back = s; else if (l) away = l; } game.s.acc = true; const gift = game.claimGift(); store(); sync().then(() => Pay.refresh()).then(() => { if (tab === 'shop') redraw(); collect(); }); toast(m); const l = away, late = () => { if (l) welcome((now() - l) / 1000); }; away = 0;
    if (gift) { redraw(); if (!closed) closed = late; giftShow(); } else if (dlg.open) { dlg.close(); late(); } else { const f = closed; closed = null; if (f) f(); late(); } };
  // เซฟเครื่องนี้เคยอยู่ในบัญชีแล้ว: ยึดเซฟในบัญชีเสมอ ไม่ให้เลือก ไม่งั้นย้อนมาสุ่มกาชาใหม่ได้ (ผู้ใช้ให้ปิดช่องนี้ 2026-12-31)  บัญชีนี้ไม่มีเซฟ = เป็นเซฟของบัญชีอื่น ห้ามคัดลอกมา ให้เริ่มใหม่  เซฟที่ถูกแทนพักไว้ที่ -aside เผื่อผู้เล่นแจ้งปัญหา
  if (linked(mine) && (cloud || !r.save)) {
    if (!cloud || !ahead(cloud, mine)) try { localStorage.setItem(KEY + '-aside', JSON.stringify(mine)); } catch (e) { /* พักไม่ได้ก็ไม่เป็นไร */ }
    return done(cloud || Core.newSave(), cloud ? 'เข้าบัญชีแล้ว ใช้เซฟในบัญชี' : 'เข้าบัญชีแล้ว บัญชีนี้ยังไม่มีเซฟ เริ่มเกมใหม่');
  }
  if (!cloud) return done(null, r.isNew ? 'สมัครสำเร็จ ยินดีต้อนรับ' : 'เข้าบัญชีแล้ว');
  if (fresh) return done(cloud, 'เข้าบัญชีแล้ว เล่นต่อจากเซฟเดิม');
  // บัญชีที่เคยสุ่มบนเซิร์ฟเวอร์แล้ว เซิร์ฟเวอร์ไม่รับเซฟอื่นมาแทน: ใช้เซฟในบัญชี เซฟเครื่องนี้พักไว้ที่ -aside
  if (cloud.roll || Member.rolls > 1) { if (!ahead(cloud, mine)) try { localStorage.setItem(KEY + '-aside', JSON.stringify(mine)); } catch (e) { /* พักไม่ได้ก็ไม่เป็นไร */ } return done(cloud, 'เข้าบัญชีแล้ว ใช้เซฟในบัญชี'); }
  // เซฟในบัญชีไปไกลกว่าทุกด้าน: ใช้เซฟในบัญชีเลย  เครื่องนี้ไกลกว่าแม้ด้านเดียวต้องถาม เพราะเซฟที่ไม่ได้เลือกจะหาย
  if (ahead(cloud, mine)) return done(cloud, 'เข้าบัญชีแล้ว ใช้เซฟในบัญชี');
  // มีเซฟทั้งสองที่: ให้เลือก ปิดหน้าต่างโดยไม่เลือก = ไม่เข้าบัญชี ไม่มีเซฟไหนถูกทับ
  const next = closed; closed = () => { Member.leave(r.token); Member.forgetNew(r); toast('ยังไม่ได้เข้าบัญชี'); if (next) next(); };
  choose = k => { closed = next; choose = null; done(k === 'cloud' ? cloud : null, k === 'cloud' ? 'ใช้เซฟในบัญชีแล้ว' : 'ใช้เซฟเครื่องนี้แล้ว'); };
  show('เลือกเซฟที่จะเล่นต่อ', `<p style="margin:0">อีเมลนี้มีเซฟอยู่แล้ว เซฟที่ไม่ได้เลือกจะถูกแทนที่</p><button class="btn gold pick" data-keep="cloud">เซฟในบัญชี<small>${lineOf(cloud)}</small></button><button class="btn blue pick" data-keep="local">เซฟเครื่องนี้<small>${lineOf(mine)}</small></button>`);
}
let choose = null, away = 0;
// ส่งเซฟขึ้นบัญชี ถ้าเครื่องอื่นเข้าบัญชีนี้ไปแล้วจะหยุดส่งและแจ้ง
// มีสัญญาณว่าเครื่องอื่นเข้าบัญชีนี้ (signal.js) หรือเพิ่งกลับมาที่หน้าเกม: ส่งเซฟเพื่อถามว่ายังเป็นเครื่องล่าสุดไหม  ไม่ถี่กว่า 5 วินาที กันสัญญาณปลอมรัวๆ
let rcAt = -1e9, rcT = 0;
function recheck() { if (rcT || halted || !Member.email) return; const w = rcAt + 5000 - performance.now(), go = () => { rcT = 0; if (rolling) { rcT = setTimeout(go, 1000); return; } rcAt = performance.now(); sync(); }; if (w > 0) rcT = setTimeout(go, w); else go(); }
async function sync(leaving) {
  if (halted || rolling) return; // กำลังรอผลสุ่ม ห้ามส่งเซฟก่อนสุ่มไปทับ
  if (Member.email) game.s.acc = true;
  if (!await Member.save(game.s, leaving)) kicked();
}
// บัญชีถูกเปิดที่เครื่องอื่นหรือถูกระงับ
// กลับมาเล่นที่เครื่องที่เคยเข้าแล้ว: ได้เซฟล่าสุดจากบัญชีเหมือนเข้าด้วย Google ใหม่
async function resume(b) {
  if (joining) return; joining = true; b.disabled = true; b.textContent = 'กำลังเข้าบัญชี...'; store(); Member.hold = true; let r;
  try { r = await Member.resume(); } catch (e) { Member.hold = false; if (dlg.open && b.isConnected) authFail(e.code ? e.message : 'ติดต่อเซิร์ฟเวอร์ไม่ได้ ลองใหม่อีกครั้ง'); return; } finally { joining = false; }
  if (!started) { Member.back = r; dlg.close(); return start(); }
  joined(r);
}
const kickNote = () => show('ออกจากเกมแล้ว', `<p style="margin:0">บัญชีนี้ถูกเข้าเล่นจากเครื่องอื่น เครื่องนี้จึงออกจากเกม</p><p class="note">ถ้าจะเล่นที่เครื่องนี้ แตะเริ่มเกมแล้วเข้าสู่ระบบอีกครั้ง</p>${OK('ตกลง')}`);
function kicked() {
  if (Member.banned) return show('บัญชีถูกระงับ', `<p style="margin:0">${esc(Member.banned)}</p><p class="note">เครื่องนี้หยุดบันทึกขึ้นบัญชีแล้ว หากคิดว่าผิดพลาด ติดต่อทีมงาน</p>${OK('ปิด')}`);
  // โดนเข้าบัญชีจากเครื่องอื่น: เด้งออกไปหน้าเข้าเกม (ผู้ใช้กำหนด 2027-01-02) ห้ามเล่นต่อในเกมหรือมีปุ่มเล่นต่อตรงนี้  เซฟในเครื่องพักไว้ที่ -aside เพราะเข้าบัญชีใหม่ยึดเซฟในบัญชีเสมอ
  if (halted) return; if (!started) return kickNote(); halted = true;
  try { localStorage.setItem(KEY + '-aside', JSON.stringify(game.s)); } catch (e) { /* พักไม่ได้ก็ไม่เป็นไร */ } try { localStorage.removeItem(KEY); } catch (e) { /* ไม่มีเซฟในเครื่องอยู่แล้ว */ }
  try { sessionStorage.setItem(STEPKEY, 'kick'); } catch (e) { /* แตะเริ่มใหม่เอง */ } location.reload();
}
// ออกจากบัญชี: ส่งเซฟขึ้นบัญชีให้สำเร็จก่อน แล้วเอาเซฟออกจากเครื่อง (เหลือไว้จะสุ่มลองดูก่อนแล้วค่อยเลือกเซฟได้)  คืน '' = ออกแล้ว หรือข้อความที่ออกไม่ได้
async function signOut() {
  await Member.ready; if (rolling) return 'กำลังอัญเชิญอยู่ รอสักครู่'; const t = Member.savedAt; game.s.acc = true;
  const ok = await Promise.race([Member.save(game.s), late(15000)]);
  if (Member.email && (ok === null || Member.savedAt === t && Object.keys(game.s.heroes).length)) return 'ต่อเซิร์ฟเวอร์ไม่ได้ เซฟยังไม่ขึ้นบัญชี จึงยังออกไม่ได้ ลองใหม่อีกครั้ง';
  await Promise.race([Promise.all([Member.leave(), Member.forgetMe()]), late(4000)]); try { localStorage.removeItem(KEY); } catch (e) { /* ไม่มีเซฟในเครื่องอยู่แล้ว */ } return '';
}
const late = ms => new Promise(r => setTimeout(r, ms, null));
// สุ่มของมีค่า (กาชา กล่อง SSR): เข้าบัญชีอยู่ต้องส่งผลขึ้นเซิร์ฟเวอร์สำเร็จก่อนจึงเปิดให้เห็น ไม่งั้นตัดเน็ตดูผลแล้วย้อนได้
// ลองสุ่มบนสำเนา ส่งสำเนาขึ้นไป แล้วสุ่มซ้ำบนเกมจริงด้วยเลขชุดเดิม (เกมเดินต่อระหว่างรอ) ส่งไม่สำเร็จ = ยังไม่ได้สุ่ม ไม่เสียอะไร  คืนผลของ act หรือ null
let rolling = false;
// เข้าบัญชีอยู่แต่ยังไม่รู้ว่าเซิร์ฟเวอร์เป็นคนสุ่มไหม (เปิดเกมตอนต่อไม่ได้): ต้องถามให้ได้ก่อน ห้ามสุ่มหรือแจกในเครื่อง ไม่งั้นรับภารกิจตู้ซ้ำได้
async function knowRolls() {
  if (!Member.email || Member.rolls !== null) return true; rolling = true; try { await Member.time(); } finally { rolling = false; }
  if (Member.rolls === null) toast('ต่อเซิร์ฟเวอร์ไม่ได้ ลองใหม่อีกครั้ง'); return Member.rolls !== null;
}
async function roll(act, req) {
  if (rolling || Member.rolls === null && !await knowRolls()) return null; /* รู้อยู่แล้วห้าม await ตรงนี้ ไม่งั้นกดรัวแล้วสุ่มซ้อนกัน */ if (Member.email && Member.rolls) { if (req) return serverRoll(req); const o = act(game); if (o) store(); return o; } if (!Member.email) { const o = act(game); if (o) store(); return o; }
  const draws = [], me = game, g = new Game(JSON.parse(JSON.stringify(me.s)), () => { const v = Math.random(); draws.push(v); return v; }); draws.length = 0;
  const want = act(g); if (!want) return null; g.s.acc = true;
  rolling = true; $('app').inert = dlg.inert = true; const t = Member.savedAt, slow = setTimeout(() => toast('กำลังส่งผลขึ้นเซิร์ฟเวอร์...', 0, 15000), 500); let ok;
  try { ok = await Promise.race([Member.save(g.s), late(15000)]); } finally { rolling = false; $('app').inert = dlg.inert = false; clearTimeout(slow); $('toast').classList.remove('on'); }
  if (ok === false) { kicked(); return null; } if (Member.savedAt === t || me !== game) { toast('ต่อเซิร์ฟเวอร์ไม่ได้ ยังไม่ได้เปิดและไม่เสียอะไร ลองใหม่อีกครั้ง'); return null; }
  const rnd = me.rnd; let i = 0, o; me.rnd = () => i < draws.length ? draws[i++] : Math.random(); try { o = act(me); } finally { me.rnd = rnd; }
  me.s.acc = true; store(); if (JSON.stringify(o) !== JSON.stringify(want)) sync(); return o; // ผลต่างจากที่ส่งไป (ได้ฮีโร่ใหม่ระหว่างรอ): ส่งของจริงทับ
}
// เซิร์ฟเวอร์เป็นคนสุ่ม (supabase/gacha.sql): ส่งเซฟขึ้นไปก่อน แล้วส่งได้แค่ว่าอยากสุ่มอะไร ผลที่ได้ใส่ลงเซฟด้วย game.applyRoll
// ต่อไม่ได้ = กดใหม่ใช้ key เดิม ไม่เสียเพชรซ้ำ  สุ่มไปแล้วแต่คำตอบหาย ผลจะตามมาเองตอนส่งเซฟครั้งถัดไป (onRolls)
let rollPend = null, resetting = false; const rolled = new Map(); // rolled = ผลของแถวที่ใส่แล้ว ไว้แสดงเมื่อแถวเข้ามาทางการส่งเซฟก่อนคำตอบ
// เริ่มเซฟใหม่ของบัญชีเดิม at = เลขแถว new ในสมุด  สิทธิ์ที่ซื้อไว้ไม่หาย
function anew(at) { const shop = game.s.shop, acc = !!Member.email; swap(null); game.s.shop = shop; game.s.roll = at; game.s.acc = acc; if (DATA.cbt && !game.canGift()) game.s.gems += DATA.cbt.gems; store(); }
Member.onRolls = (s, list) => {
  if (s !== game.s || resetting) return false;
  // สมุดบอกว่าบัญชีนี้เริ่มเกมใหม่ไปแล้วแต่เครื่องนี้ยังถือเซฟเดิม (คำตอบตอนกดหาย): เริ่มใหม่จริง เซฟเดิมพักไว้ที่ -aside  ไม่งั้นได้ของเดิมครบแต่การันตีกับภารกิจตู้เริ่มนับใหม่
  if (s !== Member.adopt && (s.pulls || Object.keys(s.heroes).length) && list.some(w => w && w.kind === 'new' && w.n > s.roll)) {
    try { localStorage.setItem(KEY + '-aside', JSON.stringify(s)); } catch (e) { /* พักไม่ได้ก็ไม่เป็นไร */ }
    anew(0); for (const w of list) if (!game.applyRoll(w)) break; rollPend = null; store(); drawSkills(); toast('เริ่มเกมใหม่แล้ว'); if (game.noHero()) whenFree(() => tale(0)); return false; // เซฟเดิมห้ามส่งต่อ
  }
  let n = 0; for (const w of list) { const o = game.applyRoll(w); if (!o) break; rolled.set(w.n, o); n++; } if (!n) return false;
  s.acc = true; store(); if (!rolling) { rollPend = null; drawSkills(); if (!dlg.open) redraw(); toast('ผลอัญเชิญครั้งก่อนเข้าเซฟแล้ว'); } return true;
};
async function serverRoll(req) {
  const sig = JSON.stringify(req), me = game, retry = rollPend && rollPend.sig === sig; if (!rollPend || rollPend.sig !== sig) rollPend = { sig, key: crypto.randomUUID() }; const { key } = rollPend;
  rolling = true; $('app').inert = dlg.inert = true; const slow = setTimeout(() => toast('กำลังอัญเชิญ...', 0, 25000), 900); let r;
  const put = w => game.applyRoll(w) || rolled.get(w.n); let o;
  const go = async () => {
    const t = Member.savedAt, has = Object.keys(me.s.heroes).length > 0; if (has) { if (await Member.save(me.s) === false) return { out: true }; if (Member.savedAt === t) return null; }
    // เซฟที่ยังไม่มีฮีโร่ไม่เคยถูกส่งขึ้นบัญชี จึงต้องถามสมุดเองว่ามีผลค้างไหม ไม่งั้นติดหน้าตู้ตลอด  กดซ้ำในหน้าเดิม = ถามด้วย key เดิม ได้เห็นผลครั้งนั้น
    if (!has && !retry && await Member.catchUp(me.s) && Object.keys(me.s.heroes).length) return { behind: true };
    const ask = () => Member.roll({ ...req, key, ...(!has && { save: me.s }) }); let a = await ask(); if (a && a.behind && !has && await Member.catchUp(me.s)) a = await ask(); /* บัญชีที่เพิ่งล้างเซฟ: รับเลขแถวล่าสุดก่อนแล้วสุ่มต่อเลย ไม่ต้องให้กดซ้ำ */ if (a && a.row && me === game && !(o = put(a.row)) && await Member.catchUp(me.s)) o = put(a.row); return a && a.behind ? { behind: await Member.catchUp(me.s) } : a;
  };
  try { r = await Promise.race([go(), late(25000)]); } finally { rolling = false; $('app').inert = dlg.inert = false; clearTimeout(slow); $('toast').classList.remove('on'); }
  if (me !== game) return null; if (!r) { toast('ต่อเซิร์ฟเวอร์ไม่ได้ ลองใหม่อีกครั้ง ถ้าอัญเชิญไปแล้ว ผลจะเข้าให้เอง'); return null; } if (r.out) { kicked(); return null; }
  if (r.error) { rollPend = null; toast(r.error); Member.freshBanners(5e3); return null; } if (!r.row) { drawSkills(); redraw(); toast(r.behind ? 'ผลอัญเชิญครั้งก่อนเข้าเซฟแล้ว' : 'ลองใหม่อีกครั้ง'); if (r.behind) await sync(); return null; }
  rollPend = null; if (!o) { toast('เกมมีเวอร์ชันใหม่ โหลดหน้าใหม่แล้วผลอัญเชิญจะเข้าให้เอง'); return null; }
  me.s.acc = true; store(); return o;
}
// ---------- ประกาศทั้งเซิร์ฟเวอร์: ใครสุ่ม 10 ครั้งได้ SSR ตั้งแต่ DATA.pull.shout ตัว หรือทำฮีโร่ตัวแรกถึงแดง 1 แดง 6 (เซิร์ฟเวอร์เทียบเซฟเอง o.star = ดาวที่ถึง)  รายการมากับคำตอบตอนซิงก์ ขึ้นทีละอันเมื่อไม่มีหน้าต่างเปิดอยู่
const SHOUTKEY = Member.slot('indiz-idle-shout'), SHOUT_MS = 10000; let shouts = [], shoutAt = 0, shoutNo = 0; try { shoutNo = +localStorage.getItem(SHOUTKEY) || 0; } catch (e) { /* เห็นซ้ำได้ */ }
const ssrOnly = l => (Array.isArray(l) ? l : []).filter(id => typeof id === 'string' && Object.hasOwn(H, id) && H[id].rare === 'SSR').slice(0, 10);
const addShout = (name, l, me) => { if (l.length >= DATA.pull.shout) shouts[me ? 'unshift' : 'push']({ name, l, me }); };
const addRed = (name, o) => { const id = Array.isArray(o.heroes) && o.heroes[0], me = o.me === true; if (typeof id === 'string' && Object.hasOwn(H, id) && H[id].rare !== 'UR' && redMark(o.star)) shouts[me ? 'unshift' : 'push']({ name, l: [id], me, star: o.star }); };
Member.onShout = list => {
  for (const o of list) { const id = o && o.id; if (!Number.isSafeInteger(id) || id <= shoutNo) continue; shoutNo = id; if (o.star) addRed(Core.cleanName(o.name) || NONAME, o); else addShout(Core.cleanName(o.name) || NONAME, ssrOnly(o.heroes)); }
  shouts = [...shouts.filter(o => o.me), ...shouts.filter(o => !o.me).slice(-5)]; try { localStorage.setItem(SHOUTKEY, shoutNo); } catch (e) { /* เห็นซ้ำได้ */ }
};
function nextShout() {
  const e = $('shout'), t = performance.now(); if (dlg.open) { if (shoutAt) { e.classList.remove('on'); shoutAt = 0; } return; }
  if (shoutAt && t - shoutAt > SHOUT_MS) e.classList.remove('on'); if (!shouts.length || shoutAt && t - shoutAt < SHOUT_MS + 500) return;
  const { name, l, me, star } = shouts.shift(), n = {}; for (const id of l) n[id] = (n[id] || 0) + 1; const ids = Object.keys(n);
  e.classList.toggle('red', !!star);
  if (star) e.innerHTML = `<span class="sp">${portrait(l[0], 'red')}</span><div>${me ? 'ยินดีด้วย!' : 'ยินดีกับ'} <b>${esc(name)}</b> มีฮีโร่ตัวแรกถึง <b>ดาวแดง ${Core.starInfo(star).n}</b><small>${H[l[0]].name} <span class="rs">${stars(star)}</span></small></div>`;
  else e.innerHTML = `<span class="sp">${ids.slice(0, 3).map(id => portrait(id, '')).join('')}</span><div>${me ? 'ยินดีด้วย!' : 'ยินดีกับ'} <b>${esc(name)}</b> อัญเชิญ 10 ครั้งได้ <b>SSR ${l.length} ตัว</b><small>${ids.map(id => H[id].name + (n[id] > 1 ? ` x${n[id]}` : '')).join(' ')}</small></div>`;
  shoutAt = t; e.classList.add('on');
}
// ---------- กล่องจดหมาย: ของขวัญ สมนาคุณ ชดเชยจากทีมงาน (ส่งจาก game/admin/) ผู้เล่นกดรับเอง
const opName = k => { const h = k.split('.'); return h[0] === 'hero' ? `${H[h[1]].name} ${{ lv: 'เลเวล', star: 'ดาว', dup: 'ตัวซ้ำ' }[h[2]]}` : Core.OPS[k][0].replace(/ \(.*\)$/, ''); };
const opIco = k => { const [a, b] = k.split('.'); return a === 'gems' ? '<i class="gem"></i>' : a === 'ticket' ? ico('ticket') : a === 'gold' || k === 'arena.coin' ? '<i class="coin"></i>' : a === 'stone' ? ico('stone') : a === 'key' ? ico('key_' + b) : a === 'mat' ? matIco(b) : a === 'card' ? cardPic(b) : a === 'box' ? boxPic(b) : a === 'hero' ? portrait(b, '') : a === 'relic' ? `<img src="assets/items/relics/${b}.png" alt="">` : a === 'rune' ? `<img src="assets/items/runes/${b}_${k.split('_')[1]}.png" alt="">` : a === 'premium' ? ico('form') : a === 'plus' ? ico('plus') : ico('up'); };
const opTiles = l => `<div class="mitems">${l.map(([k, n]) => `<div><span class="tile">${opIco(k)}</span><b>+${fmt(n)}</b><small>${esc(opName(k))}</small></div>`).join('')}</div>`;
const mailDay = t => new Date(t).toLocaleDateString('th-TH', { day: 'numeric', month: 'short' });
const mailLeft = m => { const h = Math.ceil((m.until - now()) / 36e5); return h > 48 ? `เหลือ ${Math.floor(h / 24)} วัน` : `เหลือ ${h} ชั่วโมง`; };
function mailShow(msg = '') {
  const l = game.mails(), y = dlg.querySelector('.mails') ? dlg.querySelector('.paper').scrollTop : 0;
  show('กล่องจดหมาย', `${msg ? `<p class="rmsg" role="status">${msg}</p>` : ''}<div class="mails">${l.map(m => { const it = game.mailItems(m), loss = game.mailLoss(m); return `<section class="mail ${m.kind}"><p class="mh"><span class="mtype">${Core.MAILS[m.kind]}</span><small>${m.at ? mailDay(m.at) : ''}${m.until ? ` · ${mailLeft(m)}` : ''}</small></p><h3>${esc(m.title)}</h3>${m.note ? `<p class="mnote">${esc(m.note)}</p>` : ''}${it.length ? opTiles(it) : ''}
    ${game.mailOld(m) ? '<p class="note warnt">ของในฉบับนี้ต้องใช้เกมเวอร์ชันใหม่ โหลดหน้าเกมใหม่แล้วค่อยรับ</p></section>' : `${loss.length ? `<p class="note warnt">ถ้ารับตอนนี้ของจะล้น: ${loss.map(([k, n]) => `${esc(opName(k))} ได้แค่ +${fmt(n)}`).join(', ')} ใช้ของเดิมก่อนแล้วค่อยรับได้</p>` : ''}<button class="btn ${it.length ? 'gold' : 'blue'}" data-mail="${m.id}">${it.length ? 'รับของ' : 'อ่านแล้ว'}</button></section>`}`; }).join('') || `<p class="kce">${Member.email ? 'ยังไม่มีจดหมาย' : Member.open ? 'เข้าบัญชีก่อน จึงจะรับของขวัญจากทีมงานได้' : 'กล่องจดหมายใช้ได้เมื่อต่อเซิร์ฟเวอร์'}</p>`}</div>
    ${l.length ? '<p class="note">รับของก่อนหมดเวลา จดหมายที่หมดเวลาแล้วรับไม่ได้</p>' : ''}${codeBtn()}<div class="go">${l.length > 1 ? '<button class="btn gold" data-act="mailAll">รับทั้งหมด</button>' : !l.length && Member.open && !Member.email ? '<button class="btn gold" data-act="signup">สมัครสมาชิก / เข้าบัญชี</button>' : OK('ปิด')}</div>`);
  dlg.querySelector('.paper').scrollTop = y;
}
// ---------- ไอเทมโค้ด: กรอกโค้ดจากทีมงาน ของเข้ากล่องจดหมาย (supabase/code.sql ใช้กับ Supabase เท่านั้น)
const codeBtn = () => Member.google && !game.noHero() ? '<button class="plain" data-act="code">กรอกไอเทมโค้ด</button>' : '';
function codeShow() {
  if (!Member.email) return signup('เข้าบัญชีก่อน จึงจะใช้ไอเทมโค้ดได้');
  show('ไอเทมโค้ด', `<form id="codeForm" novalidate><label for="icode" class="note">กรอกโค้ดที่ได้รับ ของจะเข้ากล่องจดหมาย</label><input id="icode" maxlength="24" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="done"><p class="rmsg" role="status" id="codeNote"></p><div class="go"><button class="btn gold">ใช้โค้ด</button></div></form>`); $('icode').focus();
}
let codeBusy = false;
async function codeUse() {
  if (codeBusy) return; const c = $('icode').value.replace(/[\s-]/g, '').toUpperCase(), note = t => { if ($('codeNote')) $('codeNote').textContent = t; }; if (!/^[A-Z0-9]{4,20}$/.test(c)) return note('โค้ดเป็นตัวอักษรอังกฤษและตัวเลข 4 ถึง 20 ตัว');
  codeBusy = true; note('กำลังตรวจโค้ด...'); let o; try { o = await Member.code(c); if (o && o.ok) await sync(); } finally { codeBusy = false; }
  if (!o || o.error) return note(o && o.error || 'ติดต่อเซิร์ฟเวอร์ไม่ได้ ลองใหม่อีกครั้ง'); if (Member.email && (!dlg.open || $('codeForm'))) mailShow(game.mails().length ? 'ใช้โค้ดสำเร็จ กดรับของได้เลย' : 'ใช้โค้ดสำเร็จ ของจะเข้ากล่องจดหมายภายใน 1 นาที');
}
// รับแล้วบันทึกและส่งเซฟกลับทันที เซิร์ฟเวอร์จึงรู้ว่ารับแล้ว
const mailGot = l => { store(); drawSkills(); redraw(); refresh(); sync(); if (l.some(r => r.list.length)) SND.gift(); };
const mailSum = l => { const o = {}; for (const r of l) for (const [k, a, b] of r.list) o[k] = (o[k] || 0) + b - a; return Object.entries(o).map(([k, n]) => `${esc(opName(k))} +${fmt(n)}`).join(' · '); };
function mailTake(id) { const r = game.claimMail(id); if (!r) return mailShow('รับไม่ได้ จดหมายหมดเวลาหรือรับไปแล้ว'); mailGot([r]); mailShow(r.list.length ? 'ได้รับ ' + mailSum([r]) : ''); }
function mailAll() { const { list, left } = game.claimAll(); if (list.length) mailGot(list); const t = mailSum(list); mailShow([t && 'ได้รับ ' + t, left && `เว้นไว้ ${left} ฉบับ ดูเหตุผลในจดหมาย`].filter(Boolean).join('<br>')); }
// เรียกทุกครั้งที่ซิงก์: รายการแก้ค่าทำทันทีแล้วส่งกลับเพื่อยืนยัน ที่เหลือเข้ากล่อง
Member.onMail = mail => {
  const { fixed: l, fresh } = game.putMail(mail); refresh(); if (fresh) toast(`มีจดหมายใหม่ ${fresh} ฉบับ`); if (!l.length) return; store(); drawSkills(); sync(); if (dlg.open) return toast('ทีมงานปรับข้อมูลบัญชีของคุณ');
  redraw(); show('จากทีมงาน', l.map(m => `${m.note ? `<p style="margin:0">${esc(m.note)}</p>` : ''}<table><tbody>${m.list.map(([k, a, b]) => `<tr><td>${esc(Core.OPS[k][0])}</td><td>${/^(best|hero|relic)/.test(k) ? `${fmt(a)} → ${fmt(b)}` : (b > a ? '+' : '-') + fmt(Math.abs(b - a))}</td></tr>`).join('')}</tbody></table>`).join('') + OK('รับทราบ'));
};
// ซื้อของ: ยืนยันราคา -> เก็บเงินผ่าน pay.js -> ให้ของ
const WAY = { qr: ['qr', 'gold', 'จ่ายด้วยพร้อมเพย์'], card: ['card', 'blue', 'จ่ายด้วยบัตร'], slip: ['qr', 'gold', 'สแกนจ่ายและแนบสลิป'] }; // [ไอคอน, สีปุ่ม, ข้อความ] ช่องทางที่ขึ้นมาจาก Pay.ways ของเซิร์ฟเวอร์
const payBtns = p => Pay.mode === 'test' ? `<button class="btn gold" data-pay="${p.id}">ยืนยัน (ทดสอบ)</button>` : Pay.ways.filter(w => Object.hasOwn(WAY, w)).map(w => `<button class="btn ${WAY[w][1]}" data-pay="${p.id}" data-way="${w}">${ico(WAY[w][0])}${WAY[w][2]}</button>`).join('');
const confirmBuy = p => show('ยืนยันการซื้อ', `<p style="margin:0;text-align:center">${p.name}</p><div class="bigsum">฿${p.baht}</div>${p.star ? packBox(p) : ''}${p.days ? `<p class="note">ใช้ได้ ${p.days} วัน ไม่ต่ออายุหรือตัดเงินเอง</p>` : ''}${Pay.mode === 'test' ? '<p class="note">โหมดทดสอบ: ไม่ตัดเงินจริง</p>' : Pay.slip ? '<p class="note">สแกน QR โอนเงิน แล้วแนบรูปสลิปในหน้าถัดไป ทีมงานตรวจยอดเอง ของเข้าหลังตรวจแล้ว ไม่ได้เข้าทันที</p>' : '<p class="note">จะพาไปหน้าจ่ายเงิน จ่ายแล้วกลับมาที่เกมเอง ของเข้าทันทีที่ยอดเข้า</p>'}${paidWipe(p)}${TERMS}<div class="go ways">${payBtns(p)}<button class="btn quiet" data-close>ยกเลิก</button></div>`);
let paying = false;
const fail = m => show('ซื้อไม่สำเร็จ', `<p style="margin:0">${m}</p>${OK('ปิด')}`);
async function pay(id, way = 'qr') {
  if (paying || !game.canBuy(id)) return;
  if (Pay.mode === 'test') return thanks([game.deliver(id, Pay.testReceipt())]);
  const w = game.s.shop; w.player = w.player || Pay.newPlayer(); store();
  if (!saveOk) return fail('เบราว์เซอร์นี้ไม่ยอมให้เกมบันทึก ถ้าซื้อตอนนี้ของอาจหาย ลองปิดโหมดไม่ระบุตัวตนก่อน');
  paying = true; for (const b of document.querySelectorAll('[data-pay]')) { b.disabled = true; if (!b.dataset.way || b.dataset.way === way) b.textContent = 'กำลังเปิดหน้าจ่ายเงิน...'; }
  if (way === 'slip') { try { slipShow(DATA.shop.find(p => p.id === id), await Pay.slipOpen(id)); } catch (e) { fail(`${e.code === 401 || !Pay.who() ? 'เข้าบัญชีก่อนซื้อ ของจะได้ไม่หาย' : e.code ? esc(e.message) : 'เปิดหน้าจ่ายเงินไม่ได้ ลองใหม่อีกครั้ง'}<br>ยังไม่ต้องโอนเงิน`); } finally { paying = false; } return; }
  try {
    const r = await Pay.checkout(w.player, id, way); if (!r.old || Pay.ways.length < 2) return location.assign(r.url);
    paying = false; show('มีหน้าจ่ายเงินค้างอยู่', `<p style="margin:0">แพ็กนี้ซื้อได้ครั้งเดียว และเคยเปิดหน้าจ่ายเงินไว้แล้ว ใช้หน้าเดิมเพื่อไม่ให้จ่ายซ้ำ ช่องทางจ่ายจะเป็นแบบที่เลือกไว้ครั้งก่อน</p><a class="btn gold" href="${esc(r.url)}">ไปหน้าจ่ายเงินเดิม</a><button class="btn quiet" data-close>ยกเลิก</button>`);
  } catch (e) { paying = false; fail(`${e.code ? esc(e.message) : 'เปิดหน้าชำระเงินไม่ได้ ลองใหม่อีกครั้ง'}<br>ยังไม่มีการตัดเงิน`); }
}
// ---------- สแกน QR ของผู้ขายแล้วแนบสลิป (supabase/slip.sql) แอดมินอนุมัติแล้วของเข้าผ่าน collect() เหมือนการซื้อแบบอื่น
let slipImg = '', slipItem = '';
function slipShow(p, r) {
  slipImg = ''; slipItem = p.id; const pp = PromptPay.clean(r.pp), src = pp ? PromptPay.image(pp, r.baht, r.name) : 'data:image/jpeg;base64,' + (/^[\w+/=]+$/.test(r.qr) ? r.qr : '');
  show('สแกนจ่าย', `<div class="slip"><div class="slipqr"><img src="${src}" alt="QR สำหรับโอนเงิน"><small>ชื่อบัญชี</small><b>${esc(r.name)}</b><a class="btn blue" href="${src}" download="indiz-qr.${pp ? 'png' : 'jpg'}">บันทึกรูป QR</a></div>
    <div><p class="sliptop">${p.name}</p><div class="bigsum">฿${r.baht}</div>${r.test ? '<p class="shopnote">โหมดทดสอบ: ไม่ต้องโอนเงิน แนบรูปอะไรก็ได้</p>' : ''}
    <ol><li>บันทึกรูป QR แล้วเปิดในแอปธนาคาร หรือสแกนจากอีกเครื่อง</li><li>${pp ? `ยอด <b>${r.baht} บาท</b> ขึ้นให้เอง ตรวจชื่อบัญชีแล้วโอน ไม่ต้องแก้ยอด` : `ตรวจชื่อบัญชี แล้วโอน <b>${r.baht} บาท</b> ให้ตรงยอด`}</li><li>แนบรูปสลิปด้านล่างแล้วกดส่ง</li></ol>
    <label class="btn blue slippick"><input type="file" id="slipFile" accept="image/*"><span id="slipName">เลือกรูปสลิป</span></label><img id="slipPic" alt="สลิปที่เลือก" hidden><p id="slipMsg" class="note" role="alert">ปิดหน้านี้ไปโอนก่อนได้ แล้วกลับมากดซื้อแพ็กเดิมเพื่อแนบสลิป</p></div></div>
    <div class="go ways"><button class="btn gold" data-act="slipSend" id="slipGo" disabled>ส่งสลิป</button><button class="btn quiet" data-close>ปิด</button></div>`);
}
// ย่อรูปเป็น JPEG ก่อนส่ง: รูปจากมือถือใหญ่หลาย MB และตัดข้อมูลแฝงในรูป เช่น ตำแหน่งที่ถ่าย ออกไปด้วย
async function shrink(file, side = 1600, max = 600000) {
  const u = URL.createObjectURL(file), im = new Image();
  try {
    im.src = u; await im.decode(); if (!im.naturalWidth) throw new Error('ไม่ใช่รูป');
    for (let k = Math.min(1, side / Math.max(im.naturalWidth, im.naturalHeight)), q = .85, i = 0; i < 6; i++, k *= .8, q -= .06) {
      const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k));
      const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height); const d = c.toDataURL('image/jpeg', q); if (d.startsWith('data:image/jpeg') && d.length < max) return d;
    }
    throw new Error('รูปใหญ่เกินไป');
  } finally { URL.revokeObjectURL(u); }
}
dlg.addEventListener('input', e => { if (e.target.id === 'vol') volSet(+e.target.value); if (e.target.id === 'mus') musSet(+e.target.value); if (e.target.id === 'wname') $('wgo').disabled = !wipeOk(); });
dlg.addEventListener('change', async e => {
  if (e.target.id === 'mus') return musKeep();
  if (e.target.id === 'vol') { volKeep(); return uiSnd('tap'); } // ปล่อยนิ้วแล้วดังให้ลองฟัง 1 ครั้ง
  if (e.target.id !== 'slipFile') return; const f = e.target.files[0]; if (!f) return; slipImg = ''; $('slipGo').disabled = true; set('slipMsg', 'กำลังเตรียมรูป...');
  let d = ''; try { d = await shrink(f); } catch (x) { /* แจ้งด้านล่าง */ } if (!$('slipPic') || e.target.files[0] !== f || !e.target.isConnected) return;
  $('slipPic').hidden = !d; if (!d) return set('slipMsg', 'เปิดรูปนี้ไม่ได้ ลองแคปหน้าจอสลิปแล้วเลือกใหม่'); slipImg = d; $('slipPic').src = d; set('slipName', 'เปลี่ยนรูปสลิป'); set('slipMsg', 'ตรวจว่าเห็นยอดเงิน วันเวลา และเลขรายการชัด'); $('slipGo').disabled = false;
});
async function slipSend(b) {
  if (!slipImg || b.disabled) return; b.disabled = true; b.textContent = 'กำลังส่ง...';
  try { await Pay.slipSend(slipItem, slipImg.split(',')[1]); slipImg = ''; Pay.waiting++; slipLook(true); show('ส่งสลิปแล้ว', `<p style="margin:0">ทีมงานจะตรวจยอดเอง ตรวจแล้วของเข้าเกมให้เอง ปิดเกมไว้ก่อนได้ ดูสถานะได้ที่ร้านค้า</p><p class="note">เก็บสลิปไว้จนกว่าของจะเข้า</p>${OK('ตกลง')}`); }
  catch (e) { if (b.isConnected) { b.disabled = false; b.textContent = 'ส่งสลิปอีกครั้ง'; set('slipMsg', `${e.code === 401 ? 'บัญชีนี้ถูกเปิดที่เครื่องอื่น เข้าบัญชีใหม่แล้วแนบสลิปอีกครั้ง' : e.code ? e.message : 'ส่งไม่สำเร็จ ลองอีกครั้ง'} ถ้าโอนแล้วไม่ต้องโอนซ้ำ`); } }
}
const SLIP = { pending: ['รอตรวจ', 'wait'], paid: ['อนุมัติแล้ว', 'ok'], done: ['ได้ของแล้ว', 'ok'], dead: ['ไม่ผ่าน', 'no'] };
const slipRows = () => Pay.rows.length ? `<div class="slips"><b>สลิปที่ส่งล่าสุด</b>${Pay.rows.map(o => { const p = DATA.shop.find(p => p.id === o.item), [t, c] = SLIP[o.state] || SLIP.pending; return `<div><span>${p ? p.name : ''} ฿${+o.baht}<small>${new Date(o.at).toLocaleString('th-TH', { dateStyle: 'short', timeStyle: 'short' })}</small></span><i class="${c}">${t}</i>${o.state === 'dead' && o.why ? `<p>${esc(o.why)}</p>` : ''}</div>`; }).join('')}</div>` : '';
// ถามสถานะใหม่เมื่อเปิดร้านค้า ไม่ถี่กว่าทุก 10 วินาที
let slipAt = -1e4; function slipLook(now) { if (!Pay.account || !Pay.slip && !Pay.waiting || !now && performance.now() - slipAt < 1e4) return; slipAt = performance.now(); const had = Pay.rows; Pay.slips().then(r => { slipTell(had); if (r.orders.length) collect(); }, () => {}); }
// วาดสถานะใหม่ และบอกเมื่อมีสลิปที่เพิ่งไม่ผ่าน
function slipTell(had) { if ($('slips')) $('slips').innerHTML = slipRows(); const sp = dlg.open && dlg.querySelector('.steps'); if (sp) sp.outerHTML = stepPacks(); const o = Pay.rows.find(x => x.state === 'dead' && had.some(y => y.id === x.id && y.state === 'pending')); if (o) toast(`สลิปไม่ผ่าน: ${o.why || 'ดูที่ร้านค้า'}`); }
setInterval(() => { if (started && Pay.waiting && !document.hidden && !halted) { const had = Pay.rows; collect().then(() => slipTell(had)); } }, 6e4);
// แพ็กปั้นฮีโร่เป็นขั้น (DATA.shop ที่มี star): ขั้นที่ยังไม่ผ่านด่านไม่แสดง ของและดาวอ่านจาก DATA ทั้งหมด
const packBox = p => prizeBox({ hero: p.hero && { id: p.hero[0], pack: p.hero[1] }, ticket: p.ticket, gems: p.gems, mat: p.mat, card: p.card });
const slipWait = p => !!p.once && !game.s.shop[p.id] && Pay.rows.some(o => o.item === p.id && (o.state === 'pending' || o.state === 'paid')); // แพ็กครั้งเดียวที่ส่งสลิปแล้ว ห้ามชวนให้โอนซ้ำ
const buyBtn = p => `<button class="btn ${p.star ? 'red' : 'gold'}" data-buy="${p.id}" ${Pay.mode === 'off' || !game.canBuy(p.id) || slipWait(p) ? 'disabled' : ''}>${p.once && game.s.shop[p.id] ? 'ซื้อแล้ว' : slipWait(p) ? 'รอตรวจ' : '฿' + p.baht}</button>`;
// หน้าขายเฉพาะเฮลิออส เปิดจากไอคอน #firstPack ไม่ปนกับร้านค้า (ผู้ใช้กำหนด 2026-12-29)
const packShow = () => { show('เติมครั้งแรก', stepPacks()); slipLook(true); }; // ปิดด้วย X อย่างเดียว (ผู้ใช้กำหนด)
function stepPacks() {
  const l = DATA.shop.filter(p => p.star && !p.off), hero = l[0].hero[0], see = l.filter(p => game.packOpen(p) || game.s.shop[p.id]);
  return `<div class="pack start steps"><h3><img src="assets/items/pack_first.webp" alt=""><span>แพ็กปั้น${H[hero].name}<small>${rar(hero)} ${H[hero].element} จนถึงดาวแดง</small></span></h3>${see.map(p => { const pre = p.after && !game.s.shop[p.after] && l.find(q => q.id === p.after);
    return `<section class="${game.s.shop[p.id] ? 'old' : ''}"><div class="sthd">${portrait(hero, formOf(p.star))}<div><b>${p.name}</b>${stars(p.star)}</div></div>${packBox(p)}${buyBtn(p)}<small>${game.s.shop[p.id] ? 'อัพดาวได้ที่หน้าฮีโร่' : slipWait(p) ? 'ส่งสลิปแล้ว ทีมงานกำลังตรวจ ไม่ต้องโอนซ้ำ' : p.hero && game.noHero() ? 'อัญเชิญฮีโร่คนแรกก่อน จึงซื้อได้' : pre ? `ซื้อ${pre.name}ก่อน จึงซื้อขั้นนี้ได้` : 'ซื้อได้ครั้งเดียว'}</small></section>`; }).join('')}<small>ของพอให้${H[hero].name}ที่เพิ่งได้มาไปถึงดาวในรูปพอดี เมื่อซื้อตามลำดับและใช้กับ${H[hero].name}ทั้งหมด กดอัพดาวเองที่หน้าฮีโร่</small></div>`;
}
function thanks(l) {
  l = l.filter(Boolean); if (!l.length) return; store(); SND.gift(); redraw();
  drawSkills(); const pk = o => DATA.shop.find(p => p.id === o.id && p.star), packs = l.map(pk).filter(Boolean), sum = k => l.reduce((a, o) => a + (pk(o) ? 0 : o[k]), 0), days = sum('days');
  show('ขอบคุณที่สนับสนุน', `${packs.map(p => `<p class="note" style="text-align:center">${p.name}</p>${packBox(p)}`).join('')}${packs.length ? `<p class="note">ไปที่หน้าฮีโร่ เลือก${H.suriyan.name} แล้วกดอัพดาวได้เลย</p>` : ''}<div class="bigsum"${sum('gems') || sum('gold') ? '' : ' hidden'}><i class="gem" style="width:28px;height:28px"></i> +${fmt(sum('gems'))}${sum('gold') ? `<br><i class="coin" style="width:28px;height:28px"></i> +${fmt(sum('gold'))}` : ''}</div>${days ? `<p class="note">พรีเมียม${l.some(o => o.plus) ? `+ เริ่มใช้งานแล้ว กดปุ่มความเร็วในสนามรบเพื่อใช้ x${DATA.speed.plus}` : ` ${days} วันเริ่มใช้งานแล้ว`} อย่าลืมกดรับของรายวันที่ร้านค้า</p>` : ''}${OK('ตกลง')}`);
}
// รับของที่จ่ายแล้วจากเซิร์ฟเวอร์: ให้ของ -> บันทึก -> ค่อยแจ้งว่ารับแล้ว ถ้าหลุดกลางทาง รอบหน้าได้ของต่อโดยไม่ซ้ำ
let collecting = false;
async function collect(tries = 1) {
  const me = () => Pay.account ? Pay.who() : game.s.shop.player, player = me(); if (collecting || !player || game.noHero() /* เกมใหม่: อัญเชิญคนแรก (SSR แน่นอน) ก่อน ไม่งั้นแพ็กที่มีฮีโร่ทำให้สิทธิ์นี้หาย แล้วตัวตั้งเวลารับให้เอง */ || Pay.mode !== 'live' && !Pay.owed) return; collecting = true; // เว็บจริง: ของผูกกับบัญชี เปิดเครื่องไหนก็ได้รับ
  try {
    for (let i = 0; i < tries; i++) {
      if (i) await new Promise(r => setTimeout(r, 3000));
      let r; try { r = await Pay.orders(player); } catch (e) { continue; }
      if (me() !== player) break; // เปลี่ยนเซฟระหว่างรอ
      r.orders = r.orders.filter(o => DATA.shop.some(p => p.id === o.item)); // แพ็กที่เกมรุ่นนี้ไม่รู้จัก: ไม่แจ้งว่ารับแล้ว รอเกมรุ่นใหม่
      if (r.orders.length) {
        const got = r.orders.map(o => game.deliver(o.item, o.id)); store(); if (!saveOk) break;
        thanks(got); if (Pay.account) { const t = Member.savedAt; await sync(); if (Member.savedAt === t) return; } // เซฟยังไม่ขึ้นบัญชี = ยังไม่แจ้งว่ารับแล้ว รอบหน้าได้ใหม่โดยไม่ซ้ำ
        await Pay.ack(player, r.orders.map(o => o.id)).catch(() => {}); return;
      }
      if (!r.pending) return;
    }
    if (tries > 1) toast('ยังไม่ได้รับยอดเงิน ถ้าจ่ายแล้วของจะเข้าเองเมื่อเปิดเกมครั้งหน้า');
  } finally { collecting = false; }
}
addEventListener('pageshow', e => { if (e.persisted) { paying = false; if (dlg.open) dlg.close(); if (started) collect(3); } }); // กดย้อนกลับจากหน้าจ่ายเงิน
Pay.ready.then(() => { if (tab === 'shop') redraw(); });
const swap = s => { game = new Game(s); due = null; owed = 0; view.g = game; store(); drawSkills(); openTab(tab); };
// อารีน่า: หน้าจอทั้งหมดอยู่ใน arena_ui.js
const arenaUI = ArenaUI({ $, ico, show, open, sheet, toast, portrait, facePic, rim, elem, stars, esc, SND, dlg, OK, formOf, runeGot, cleanPeer, peerList, peerAt, weekRank, mapSeg, prizeRow, store, redraw, sync, land, wide, game: () => game, tab: () => tab, get NONAME() { return NONAME; } });
// บอสโลก: หน้าจอทั้งหมดอยู่ใน raid_ui.js
const raidUI = RaidUI({ $, ico, show, open, sheet, toast, portrait, facePic, rim, elem, stars, esc, SND, dlg, OK, formOf, cleanPeer, weekRank, mapSeg, store, redraw, refresh, sync, after, land, wide, prizes, prizeBox, elk, game: () => game, tab: () => tab });
// เขาวงกต: หน้าจอทั้งหมดอยู่ใน maze_ui.js
const mazeUI = MazeUI({ $, ico, show, sheet, toast, portrait, rim, elem, stars, elk, dlg, store, redraw, openTab, mapSeg, stg, byPower, twice, prizes, prizeBox, gift: () => SND.gift(), game: () => game, tab: () => tab });
let speedTip = false; // speedTip = บอกเรื่อง x3 ไปแล้ว (ครั้งเดียวต่อการเปิดเกม)
const ACT = {
  code() { codeShow(); },
  mazeNow() { dlg.close(); openTab('maze'); },
  codeNY() { codeShow(); if ($('icode')) $('icode').value = NYC.code; },
  home() { homeShow(); },
  friends() { friendShow(); },
  copyCode() { const t = friends && friends.code, ok = () => { $('frNote').textContent = 'คัดลอกแล้ว ส่งให้เพื่อนได้เลย'; }, no = () => { $('frNote').textContent = 'คัดลอกไม่ได้ จดรหัสแล้วส่งให้เพื่อนแทน'; }; if (navigator.clipboard) navigator.clipboard.writeText(t).then(ok, no); else no(); },
  team() { teamOpen(tab === 'heroes' ? seeNo() : game.s.teamNo); },
  lvNo() { lvm = []; teamDraw(); toast('ไม่สลับเลเวล เปลี่ยนเฉพาะตัว'); },
  teamSort() { draft = game.lineUp(draft); teamDraw(); }, bondInfo() { bondInfo(); infoFocus('bondInfo'); }, runeDg, matDgInfo, goldDg,
  teamUse() { if (teamSave(dno)) { dlg.close(); toast(`ใช้ทีม ${dno + 1} ลงด่านแล้ว`); } },
  teamSave() { if (!teamSave(game.s.teamNo)) return; if (teamFrom) { const [id, f] = teamFrom.split(':'); dgPick[id] = dno; floorInfo(id, +f); } else { teamDraw(); toast(`บันทึกทีม ${dno + 1} แล้ว`); } },
  server: () => srvShow(), mail: () => mailShow(), mailAll, news: () => newsShow(), signup: () => signup(), resume: b => resume(b), async otherG(b) { b.disabled = true; await Member.forgetMe(); if (dlg.open) authFail(); }, async forgetOthers(b) { b.disabled = true; const n = await Member.forgetOthers(); b.disabled = false; toast(n === null ? 'ต่อเซิร์ฟเวอร์ไม่ได้ ลองใหม่อีกครั้ง' : 'เครื่องอื่นต้องเข้าด้วย Google ใหม่แล้ว'); }, async google(b) { b.disabled = true; b.textContent = 'กำลังไป Google...'; store(); try { await Member.goGoogle(); } catch (e) { authFail('เปิดหน้า Google ไม่ได้ ลองใหม่อีกครั้ง'); } }, srvGo: () => setSrv(srvAt), srvBack: () => srvShow(), enterGo() { guest = !Member.email; dlg.close(); start(); },
  async otherAcc(b) { b.disabled = true; b.textContent = 'กำลังออกจากบัญชี...'; const m = await signOut(); if (started) return; if (!m) { old = null; owed = Member.floor = 0; game = new Game(null); view.g = game; } if (dlg.open) loginShow(m); if (m) toast(m, 0, 5000); },
  async leave(b) { b.disabled = true; b.textContent = 'กำลังออก...'; const m = await signOut(); if (m) { if (dlg.open) settings(m); return; } halted = true; try { sessionStorage.setItem(STEPKEY, '1'); } catch (e) { /* แตะเริ่มใหม่เอง */ } location.reload(); },
  checkin: () => checkShow(), check() { const o = game.claimCheck(today()); if (!o) return checkShow(); SND.gift(); after(); if (o.runes) runesGot(o, 'checkin', 'ตกลง'); else checkShow(o); },
  rates, quest: () => questShow(), deeds() { const l = game.claimDeeds(today()); if (l.length) { got(l); questShow(); } }, clearGet() { const n = game.claimClear(); if (n) { got([{ ticket: n }]); questShow(); } }, firstGet() { const n = game.claimFirst(); if (n) { got([{ gems: n }]); if (dlg.querySelector('.quests')) questShow(); else arenaUI.act.arenaPrize(); } }, book: bookShow, runeBulk: () => { bagBack = ''; runeBulk(); }, setInfo: () => setInfo(), x4Info: b => x4Info(b.dataset.back),
  filOpen() { filO = !filO; const d = dlg.open && $('rpw'); d ? drawPick() : redraw(); (d || document).querySelector('[data-act=filOpen]')?.focus({ focusVisible: false, preventScroll: true }); },
  bagLock() { bagL = !bagL; bagM = false; bagT.clear(); redraw(); },
  bagMode() { bagM = !bagM; bagL = false; bagT.clear(); redraw(); const e = document.querySelector('#panel .scroll'); if (e) e.scrollTop = 0; },
  bagShut() { bagPick(null); },
  bagAll() { if (bagT.size) bagT.clear(); else bagView(bagC).l.forEach(r => r.lv || bagT.add(r.id)); bagDraw(); },
  bagMelt(b) { const n = bagT.size; if (!n || !twice(b, `กดอีกครั้งเพื่อแยก ${n} เม็ด`)) return; const st = game.salvage([...bagT]); bagT.clear(); after(); toast(`แยกรูน ${n} เม็ด ได้หินเสริมรูน ${fmt(st)}`); },
  melt: () => { melt = {}; mMat = ''; meltShow(); }, meltAll: () => { melt = Object.keys(melt).length ? {} : Object.fromEntries(mSpare(mSeen()).map(x => [x.id, x.spare])); meltDraw(); },
  meltGo(b) { if (!game.meltGain(melt) || !twice(b, 'กดอีกครั้ง')) return; const o = game.meltHeroes(melt); melt = {}; SND.gift(); after(); drawSkills(); meltShow(`ได้ ${Object.entries(o).map(([k, v]) => `${DATA.mats[k]} ${fmt(v)}`).join(' · ')}`); },
  capStar(b) { toStar(b.dataset.id); }, capGo(b) { const id = b.dataset.id, c = game.capUp(id); if (!c) return; SND.ok(); after(); dlg.close(); refresh(); toast(`${H[id].name} อัปเลเวลได้ถึง ${c.to.toLocaleString('en')} แล้ว`); },
  reset1: () => resetShow(), reset_star: () => resetShow(), reset_lv: () => resetLvShow(),
  resetLvGo(b) { if (!twice(b, 'กดอีกครั้ง')) return; const n = game.resetLv(hid); if (!n) return; after(); drawSkills(); dlg.close(); openTab('hero'); toast(`รีเซ็ตเลเวลแล้ว ได้ทองคืน ${fmt(n)}`); },
  resetGo(b) { if (!twice(b, 'กดอีกครั้ง')) return; const o = game.resetStar(hid); if (!o) return; peek = null; after(); drawSkills(); dlg.close(); openTab('hero'); toast(`รีเซ็ตแล้ว ได้${[o.dup && `ตัวซ้ำ ${o.dup} ตัว`, o.n && `${DATA.cards[o.card]} ${o.n} ตัว`].filter(Boolean).join(' ')}`); },
  capHelp() { capHelp(); infoFocus('capHelp'); }, starHelp: () => starHelp(), starHelpIn: () => starHelp(true), feedBack: () => feedShow(),
  feedAuto: () => { feed = game.feedPlan(hid, true); feedDraw('[data-act=feedGo]'); }, feedGo: b => { const n = feedOver(hid); if (!n || twice(b, `ใช้ SSR ${n} ตัว?`)) starUp(feed); },
  slipSend, sack: () => sackShow(), sackFest: () => festShow('shop'), boxOpen: () => boxOpen('ssr'), boxPick: () => boxPick(), boxTake: () => boxOpen('pick', boxId),
  firstPack() { packShow(); }, fest: () => festShow(game.festReady() ? 'earn' : fTab),
  festGift() { const o = game.festGift(); if (o) { got([o]); sync(); festShow(); } }, festLogin() { const n = game.festLogin(); if (n) { after(); SND.gift(); festShow('earn', `ได้ ${n} ${FE.coin}`); } },
  rib() { ribShut('l', !ribIsShut('l')); },
  ribR() { ribShut('r', !ribIsShut('r')); },
  daily() { const n = game.claimDaily(calDay()); if (n) { store(); SND.gift(); toast(giftText(n).replace('รับของวันนี้:', 'ได้')); } redraw(); refresh(); },
  sound() { volSet(game.s.sound ? 0 : vol); volKeep(); },
  music() { musSet(mus ? 0 : 50); musKeep(); },
  export() { store(); const t = $('code'); t.value = btoa(unescape(encodeURIComponent(JSON.stringify(game.s)))); t.select(); const p = navigator.clipboard && navigator.clipboard.writeText(t.value); p ? p.then(() => set('setMsg', 'คัดลอกแล้ว'), () => set('setMsg', 'เลือกข้อความในช่องแล้วคัดลอกเองได้เลย')) : set('setMsg', 'เลือกข้อความในช่องแล้วคัดลอกเองได้เลย'); },
  import() { if (noCode()) return; try { const j = Core.cleanSave(JSON.parse(decodeURIComponent(escape(atob($('code').value.trim()))))); if (!j) throw 0; const me = game.s.shop.player; swap(j); game.s.shop.player = game.s.shop.player || me; store(); set('setMsg', 'โหลดเซฟแล้ว'); } catch (e) { set('setMsg', 'รหัสไม่ถูกต้อง ลองคัดลอกใหม่ทั้งหมด'); } },
  wipe: () => wipeShow(),
  stay(b) { Stay.set(!Stay.on); b.textContent = stayLabel(); b.setAttribute('aria-pressed', Stay.on); set('stayNote', stayNote()); },
  num0: () => numSet(0), num1: () => numSet(1), num2: () => numSet(2),
  lang_th: () => langSet('th'), lang_en: () => langSet('en'), fx0: () => fxSet(0), fx1: () => fxSet(1), fx2: () => fxSet(2),
  ...arenaUI.act, ...raidUI.act, rank: () => rankShow(), dps: () => dpsShow(), pow: () => powShow(), dpsNow: () => dpsShow(), dpsPrev: () => dpsShow(true), dps_o: () => dpsTab('o'), dps_i: () => dpsTab('i'), dps_h: () => dpsTab('h'), rename: () => naming(), guide: guideGo,
};

// ---------- กดปุ่มอัปเลเวล (หรือการ์ดในหน้าย่อยฮีโร่) ค้าง = รัวจนปล่อยนิ้ว เร็วขึ้นเรื่อยๆ (แตะสั้น = 1 ครั้งตามเดิม) ทองไม่พอปุ่มจะปิดและหยุดเอง
const levelBtn = id => { if (!game.lvRoom(id)) { if (holdT) return false; if (game.capCost(id)) capShow(id); else if (!H[id].elf) { if (tab === 'hero') { sub = 'form'; showSub(); } else info(id, 'form'); } return false; } const ok = game.levelUp(id, need(id)); if (ok) { uiSnd('level'); refresh(); } return ok; };
let holdT = 0, held = false; // held = เพิ่งอัปรัวมา คลิกที่ตามมาตอนปล่อยนิ้วไม่นับ
const holdEnd = () => { clearTimeout(holdT); holdT = 0; };
document.addEventListener('pointerdown', e => {
  holdEnd(); held = false; const b = e.target.closest('[data-up],[data-melth],[data-relic]'); if (!b || b.disabled || e.button || !e.isPrimary) return;
  let gap = 130; const run = () => { if (!b.isConnected || b.disabled) return holdEnd(); held = true; const m = b.dataset.melth?.split(':'); if (!(m ? meltAdd(m[0], +m[1]) : b.dataset.relic ? relicBtn(b.dataset.relic) : levelBtn(b.dataset.up))) return holdEnd(); gap = Math.max(50, gap * .93); holdT = setTimeout(run, gap); };
  holdT = setTimeout(run, 350);
});
for (const k of ['pointerup', 'pointercancel', 'blur']) addEventListener(k, holdEnd);
document.addEventListener('visibilitychange', holdEnd); 
// ไม่ให้ลาก คลิกขวา หรือกดค้างเพื่อเซฟรูปในเกม  ยกเว้นช่องพิมพ์ ลิงก์ และหน้าสแกนจ่าย (.slip) ที่ผู้เล่นต้องบันทึก QR
const canCopy = e => e.target.closest && e.target.closest('input,textarea,a[href],.slip');
for (const k of ['contextmenu', 'dragstart']) document.addEventListener(k, e => { if (!canCopy(e)) e.preventDefault(); });

// ปาดเลื่อนด้วยเมาส์ (ผู้ใช้ให้เอาแถบเลื่อนออกทั้งเกม 2027-01-02): จับตรงไหนในรายการก็ลากขึ้นลงได้เหมือนใช้นิ้ว ปล่อยแล้วไหลต่อเล็กน้อย  นิ้วใช้การเลื่อนของเบราว์เซอร์เอง
// จุดที่ลากทำอย่างอื่นอยู่แล้ว (จัดทีม ย้ายรูน สถิติการต่อสู้) และช่องพิมพ์ ไม่แตะ  ล้อเมาส์ใช้ได้ตามเดิม
let swipe = null, swipeEnd = -1e3, glide = 0;
const glideStop = () => { if (!glide) return; cancelAnimationFrame(glide.f); glide.el.style.scrollSnapType = ''; glide = 0; };
function swipeBox(el, up) { // กล่องใกล้สุดที่เลื่อนแนวนั้นได้จริง
  for (let q = el; q && q.nodeType === 1; q = q.parentElement) if ((up ? q.scrollHeight - q.clientHeight : q.scrollWidth - q.clientWidth) > 2 && /auto|scroll/.test(getComputedStyle(q)[up ? 'overflowY' : 'overflowX'])) return q; return null;
}
function swipeDone() {
  const s = swipe; swipe = null; if (!s || !s.box) return; document.documentElement.classList.remove('swiping'); swipeEnd = performance.now(); let v = swipeEnd - s.at < 60 ? s.v : 0, last = swipeEnd; const k = s.up ? 'scrollTop' : 'scrollLeft';
  glide = { el: s.box, f: 0 }; const go = t => { const d = Math.min(40, Math.max(0, t - last)); last = t; s.box[k] += v * d; v *= Math.exp(-d / 180); if (Math.abs(v) < .03 || !s.box.isConnected) return glideStop(); glide.f = requestAnimationFrame(go); }; glide.f = requestAnimationFrame(go);
}
document.addEventListener('pointerdown', e => { glideStop(); swipe = e.pointerType === 'mouse' && e.isPrimary && !e.button && !canCopy(e) && !(e.target.closest && e.target.closest('.mycode b')) ? { el: e.target, id: e.pointerId, x: e.clientX, y: e.clientY } : null; });
addEventListener('pointermove', e => {
  const s = swipe; if (!s || e.pointerId !== s.id) return; if (!(e.buttons & 1)) return swipeDone(); const dx = e.clientX - s.x, dy = e.clientY - s.y;
  if (!s.box) {
    if (Math.hypot(dx, dy) < 8) return; s.up = Math.abs(dy) >= Math.abs(dx); if (drag || td || rd || mv || !(s.box = swipeBox(s.el, s.up))) { swipe = null; return; }
    holdEnd(); s.from = s.up ? s.box.scrollTop : s.box.scrollLeft; s.p0 = s.up ? s.y : s.x; s.p = s.up ? e.clientY : e.clientX; s.at = performance.now(); s.v = 0; s.box.style.scrollSnapType = 'none'; s.box.setPointerCapture(e.pointerId); document.documentElement.classList.add('swiping'); getSelection().removeAllRanges(); return;
  }
  const p = s.up ? e.clientY : e.clientX, t = performance.now(); if (t > s.at) s.v = .6 * s.v + .4 * (s.p - p) / (t - s.at); s.at = t; s.p = p; s.box[s.up ? 'scrollTop' : 'scrollLeft'] = s.from + s.p0 - p;
});
for (const k of ['pointerup', 'pointercancel', 'blur']) addEventListener(k, swipeDone); addEventListener('wheel', glideStop, { passive: true });
addEventListener('click', e => { if (performance.now() - swipeEnd < 80) { e.stopPropagation(); e.preventDefault(); } }, true); // ปล่อยหลังปาดไม่นับเป็นแตะ

// ห้ามซูมหน้าเกมด้วยสองนิ้ว  iPhone ไม่ฟังค่าใน viewport จึงต้องกันที่นี่ด้วย เลื่อนด้วยนิ้วเดียวได้ตามเดิม
// ปัดนิ้วในหน้าฮีโร่ (ผู้ใช้ให้เพิ่ม 2027-01-01): ปัดที่รูป = ฮีโร่ตัวถัดไป/ก่อนหน้า ปัดที่กรอบล่าง = ข้อมูล > รูน > อัพดาว  กดปุ่มเดิมให้ ไม่มีทางลัดแยก
let sw = null;
$('panel').addEventListener('touchstart', e => {
  const t = e.touches[0], box = tab === 'hero' && e.touches.length === 1 && !dlg.open && e.target.closest('.stand,.sheetd'); sw = null; if (!box || e.target.closest('[data-up]') || t.clientX < 16 || t.clientX > innerWidth - 16) return; // ชิดขอบจอ = ท่าย้อนหน้าของเบราว์เซอร์
  for (let q = e.target; q && q !== box; q = q.parentElement) if (q.scrollWidth > q.clientWidth + 2 && /auto|scroll/.test(getComputedStyle(q).overflowX) && !q.matches('.sub')) return;
  sw = { x: t.clientX, y: t.clientY, at: e.timeStamp, pic: box.matches('.stand') };
}, { passive: true });
$('panel').addEventListener('touchcancel', () => { sw = null; });
$('panel').addEventListener('touchend', e => {
  const s = sw, t = e.changedTouches[0]; sw = null; if (!s || rd && rd.on || tab !== 'hero' || e.touches.length) return;
  const dx = t.clientX - s.x, dy = t.clientY - s.y, go = dx < 0 ? 1 : -1; if (Math.abs(dx) < 45 || Math.abs(dx) < 1.5 * Math.abs(dy) || e.timeStamp - s.at > 800) return;
  const subs = [...document.querySelectorAll('#subnav [data-sub]')].filter(b => !b.hidden && !b.disabled), b = s.pic ? document.querySelector(`.stand [data-step="${go}"]`) : subs[subs.findIndex(b => b.dataset.sub === sub) + go];
  if (!b) return; if (e.cancelable) e.preventDefault(); b.click(); const box = document.querySelector(s.pic ? '.hpage .stand' : '.hpage .sub'); if (box) { box.classList.remove('swr', 'swl'); void box.offsetWidth; box.classList.add(go > 0 ? 'swl' : 'swr'); }
}, { passive: false });
document.addEventListener('touchmove', e => { if (e.touches.length > 1 && e.cancelable) e.preventDefault(); }, { passive: false });
for (const k of ['gesturestart', 'gesturechange']) document.addEventListener(k, e => e.preventDefault(), { passive: false });

// ---------- รับการกด
// เสียงแตะปุ่ม: ฟังที่ window หลังปุ่มทำงานแล้ว ถ้าปุ่มนั้นมีเสียงอื่น Sound.ui เลือกเสียงที่สำคัญกว่าให้เสียงเดียว  mute = ปล่อยนิ้วหลังกดค้างหรือลาก
let mute = false; document.addEventListener('click', () => { mute = held; }, true);
addEventListener('click', e => { if (!mute && !e.defaultPrevented && e.target.closest && e.target.closest('button,summary,a[href]')) uiSnd('tap'); });
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset;
  if (d.tab) openTab(d.tab);
  else if (arenaUI.click(d) || raidUI.click(d) || mazeUI.click(d, b)) return;
  else if (d.go) { dlg.close(); openTab(d.go); if (d.mat && tab === 'mats' && game.dungeonOpen()) dgInfo(matDg(d.mat)[0]); } // หินไม่พอ: เปิดดันของธาตุนั้นเลย
  else if (d.sub) { sub = d.sub; if (peek !== null) setPeek(null); showSub(); document.querySelector('.sub').scrollTop = 0; }
  else if ('peek' in d) setPeek(d.peek);
  else if (d.step) { const l = steps.includes(hid) ? steps : stepIds(hid); info(l[(l.indexOf(hid) + +d.step + l.length) % l.length]); }
  else if (d.fr) { const [how, code] = d.fr.split(':'); friendDo(how, code); }
  else if (d.help) helpShow(d.help);
  else if (d.palpick) palPick(d.palpick);
  else if (d.pal) toast(`${H[d.pal].name} ของ ${game.ally ? game.ally.name || NONAME : 'เพื่อน'} ยืมมาเฉพาะรอบนี้`);
  else if (d.rtab) { rankShow(d.rtab); const b = dlg.querySelector(`[data-rtab="${d.rtab}"]`); if (b) b.focus({ focusVisible: false }); }
  else if (d.look) lookAt(+d.look);
  else if (d.peer) { if (d.peer === 'back') rowsBack(); else peerShow(rows[d.peer]); }
  else if (d.mile) mileTap(+d.mile);
  else if (d.banner) { if (d.banner !== game.s.banner) { game.setBanner(d.banner); store(); redraw(); refresh(); document.querySelector(`[data-banner=${d.banner}]`).focus({ preventScroll: true }); } }
  else if (d.node) nodeInfo(+d.node);
  else if (d.stage) { if (game.dg && !twice(b, 'กดอีกครั้งเพื่อออกจากดัน')) return; const n = +d.stage; if (dlg.open) dlg.close(); if (n < game.s.best) game.s.push = false; game.goStage(n); openTab('battle'); }
  else if (d.rall) giveShow(d.rall);
  else if (d.give) { const [a, t] = d.give.split(':'); dlg.close(); runeGive(a, t); }
  else if (d.slot) { if (d.of) hid = d.of; pickSlot(+d.slot); }
  else if (d.autorune) { const was = game.runeSets(d.autorune), n = game.autoEquip(d.autorune, true); if (n) { SND.ok(); after(); } toast(n ? newSets(d.autorune, was) || `ใส่รูนใหม่ ${n} เม็ด` : game.s.runes.list.some(r => !r.by || r.by === hid) ? 'ชุดนี้ดีที่สุดแล้ว' : 'ยังไม่มีรูนว่าง หาได้จากดันเจี้ยนรูน'); }
  else if (d.rune && byTouch && tab === 'runes' && +d.rune !== bagSel && b.closest('#panel .bag') && $('bagCard')) bagPick(+d.rune);
  else if (d.bglk) { const r = game.rune(+d.bglk); if (r) { r.lock = !r.lock; store(); redraw(); } }
  else if (d.rune) { if (!b.closest('dialog') || b.closest('.won')) at = null; runeInfo(+d.rune); }
  else if (d.swap) slotList(+d.swap, RU.slots[+d.swap], +d.sel || null);
  else if (d.cmp) { picked = +d.cmp; drawCmp(); }
  else if ('ofil' in d) { subF = optFlip(subF, d.ofil); drawPick(); const e = dlg.querySelector(`[data-ofil="${d.ofil}"]`); if (e) e.focus({ focusVisible: false, preventScroll: true }); }
  else if (d.put) { const was = game.runeSets(hid); if (game.equip(+d.put, hid, at)) { SND.ok(); after(); dlg.close(); const m = newSets(hid, was); if (m) toast(m); } }
  else if (d.offall) { if (!twice(b, 'กดอีกครั้ง')) return; const n = game.unequipAll(d.offall); if (n) { after(); toast(`ถอดรูน ${n} เม็ดกลับเข้าคลังแล้ว`); } }
  else if (d.off) { game.unequip(+d.off); after(); dlg.close(); }
  else if (d.enh) { const id = +d.enh, q = game.enhance(id); if (q) { q.ok ? SND.ok() : SND.no(); after(); runeInfo(id, q.ok ? `<b class="ok">สำเร็จ!</b>${q.up ? ` ${RU.stats[q.up].name}เพิ่มขึ้น` : ''}` : '<b class="bad">ไม่สำเร็จ</b> ลองใหม่ได้'); const n = dlg.querySelector('[data-enh]'); if (n && !n.disabled) n.focus({ focusVisible: false }); } }
  else if (d.rsub) { const [id, i] = d.rsub.split(':').map(Number); game.re = null; if (!b.closest('.rolls')) rollLock = false; // เปิดหน้าใหม่ = เริ่มแบบราคาปกติเสมอ
    rollShow(id, i); const n = dlg.querySelector(`[data-rsub="${d.rsub}"]`); if (n) n.focus({ focusVisible: false }); }
  else if (d.roll) { const [id, i] = d.roll.split(':').map(Number), r = game.rune(id), e = game.re; // ของใหม่เป็นแบบเดิมที่ค่าดีกว่า: ถามก่อนทิ้ง
    if (e && e.sub[0] === r.sub[i][0] && e.sub[1] > r.sub[i][1] && !twice(b, 'ของใหม่ดีกว่า กดอีกครั้งเพื่อทิ้ง')) return;
    if (game.reroll(id, i, rollLock)) { after(); rollShow(id, i); } }
  else if (d.rlock) { const [id, i, on] = d.rlock.split(':').map(Number); rollLock = !!on; rollShow(id, i); const n = dlg.querySelector(`[data-rlock="${d.rlock}"]`); if (n) n.focus({ focusVisible: false }); }
  else if (d.rtake) { const [id, i] = d.rtake.split(':').map(Number); if (game.rerollTake()) { SND.ok(); after(); rollShow(id, i, '<b class="ok">เปลี่ยนออปชันแล้ว</b>'); } }
  else if (d.rkeep) { const [id, i] = d.rkeep.split(':').map(Number); game.re = null; rollShow(id, i, 'เก็บของเดิมไว้'); }
  else if (d.lock) { const r = game.rune(+d.lock); r.lock = !r.lock; after(); runeInfo(r.id); }
  else if (d.melt) { const r = game.rune(+d.melt); if (r && (r.star < 4 && !r.lv || twice(b, 'กดอีกครั้งเพื่อแยก'))) { const n = game.salvage([r.id]); after(); dlg.close(); toast('ได้หินเสริมรูน ' + n); } }
  else if (d.meltall) { if (twice(b, 'กดอีกครั้ง')) { const n = game.salvage(game.spare(+d.meltall).map(r => r.id)); after(); runeBulk('ได้หินเสริมรูน ' + n); } }
  else if (d.fuse) { const r = game.fuse(+d.fuse); if (r) { SND.ok(); after(); runeBulk(`ได้${runeName(r)} ${r.star} ดาว`); } }
  else if (d.melth) { if (held && e.detail) held = false; else { const [id, n] = d.melth.split(':'); meltAdd(id, +n); } }
  else if (d.mrare) meltRare(d.mrare);
  else if (d.mmat != null) { mMat = d.mmat; meltShow(); dlg.querySelector(`[data-mmat="${mMat}"]`)?.focus({ focusVisible: false }); }
  else if (d.star) feedShow(true);
  else if (d.fput) { feed.push(d.fput); feedDraw(`[data-fput=${d.fput}]`); }
  else if (d.fout) { feed.splice(+d.fout, 1); feedDraw('[data-act=feedAuto]'); }
  else if (d.hteam) { heroNo = +d.hteam === game.s.teamNo ? null : +d.hteam; redraw(); const b = document.querySelector(`[data-hteam="${d.hteam}"]`); if (b) b.focus({ focusVisible: false, preventScroll: true }); }
  else if (d.huse) { if (game.setTeams(game.s.teams, +d.huse)) { heroNo = null; store(); drawSkills(); redraw(); SND.ok(); toast(game.dg ? `ทีม ${+d.huse + 1} จะลงด่านเมื่อจบดันเจี้ยน` : `ทีม ${+d.huse + 1} ลงด่านแล้ว`); } }
  else if ('line' in d) { line = d.line; redraw(); }
  else if ('bag' in d) { bagC = d.bag; bagSel = null; if (bagC === 'hero') bagM = bagL = false; redraw(); }
  else if ('bfil' in d) { bagF = optFlip(bagF, d.bfil); redraw(); const e = document.querySelector(`[data-bfil="${d.bfil}"]`); if (e) e.focus({ focusVisible: false, preventScroll: true }); }
  else if (d.lk) { const r = game.rune(+d.lk); if (r) { r.lock = !r.lock; store(); b.outerHTML = tile(r, lockTile(r)); document.querySelector(`[data-lk="${r.id}"]`).focus({ preventScroll: true }); set('lkN', bagView(bagC).all.filter(x => x.lock).length); } }
  else if (d.btick) { const id = +d.btick; if (!bagT.delete(id)) bagT.add(id); bagDraw(); }
  else if (d.raidinfo) raidShow(d.raidinfo);
  else if (d.dg) dgInfo(d.dg);
  else if (d.floor) { const [id, f] = d.floor.split(':'); floorInfo(id, +f); }
  else if (d.bulk) { bagBack = d.bulk; runeBulk(); }
  else if (d.enter) { const [id, f] = d.enter.split(':'); if (bagStop(d, id)) bagAsk(id, f, 'enter'); else if (game.enterDungeon(id, +f, dgTeam(id), SOUL[id] ? palOf(id) : null)) { dlg.close(); openTab('battle'); } }
  else if (d.sweep) { const [id, f] = d.sweep.split(':'); if (!game.canSweep()) return sweepAsk(id, f); const stop = bagStop(d, id), o = stop ? null : game.sweep(id, +f); if (stop) bagAsk(id, f, 'sweep'); else if (o) { SND.gift(); after(); lootShow(o); } }
  else if (d.page) toPage(+d.page);
  else if (d.qty) { qty = +d.qty; redraw(); }
  else if (d.up) { if (held && e.detail) held = false; else levelBtn(d.up); }
  else if (d.relic) { if (held && e.detail) held = false; else relicBtn(d.relic); }
  else if (d.rl) { relSel = d.rl; redraw(); $('rs-' + d.rl)?.focus({ preventScroll: true }); }
  else if (d.buy) confirmBuy(DATA.shop.find(p => p.id === d.buy));
  else if (d.pay) pay(d.pay, d.way);
  else if (d.info) { if (b.closest('.quests,.pwr')) dlg.close(); info(d.info, e.target.closest('.upstar') ? 'form' : d.at); }
  else if (d.sk) { if (b !== tipEl && b !== tipOff) tipShow(b); } // จอสัมผัสและคีย์บอร์ด: แตะซ้ำ = ปิด
  else if (d.skills) skillShow(d.skills);
  else if (d.book) { const n = game.claimBook(d.book === 'all' ? '' : d.book); if (n) { after(); SND.gift(); toast(`ได้เพชร ${n}`); bookShow(); } }
  else if (d.mail) mailTake(+d.mail);
  else if (d.quest) { const o = game.claimQuest(d.quest, today(), qTab); if (o) { got([o]); questShow(); } }
  else if (d.fbuy) festBuy(d.fbuy);
  else if (d.sack) { sackShow(d.sack); dlg.querySelector(`[data-sack="${d.sack}"]`)?.focus({ focusVisible: false }); }
  else if (d.bpick) { boxPick(d.bpick); dlg.querySelector(`[data-bpick=${d.bpick}]`)?.focus({ focusVisible: false }); }
  else if (d.ftab) { festShow(d.ftab); dlg.querySelector(`[data-ftab=${d.ftab}]`).focus({ focusVisible: false }); }
  else if (d.qtab) { questShow(d.qtab); dlg.querySelector(`[data-qtab=${d.qtab}]`).focus({ focusVisible: false }); }
  else if (d.sg) { const n = game.claimStar(d.sg); if (n) { got([{ gems: n }]); if (dlg.open) questShow(); } }
  else if (d.ck) { const y = dlg.querySelector('.paper').scrollTop; checkShow(null, +d.ck); dlg.querySelector('.paper').scrollTop = y; dlg.querySelector(`[data-ck="${d.ck}"]`).focus({ focusVisible: false }); }
  else if (d.pull) doPull(+d.pull);
  else if (d.skill) { if (!game.cast(d.skill)) toast(game.phase === 'fight' ? 'อัลติยังไม่พร้อม' : 'รอเจอศัตรูก่อน'); }
  else if (d.keep) choose && choose(d.keep);
  else if ('close' in d) dlg.close();
  else if ('next' in d) tapFx ? tapFx() : nextReveal();
  else if ('skip' in d) sumNow();
  else if (d.tale) tale(+d.tale);
  else if (d.act) ACT[d.act](b);
  else if (b.id === 'start') enter();
  else if (b.id === 'openSet') settings();
  else if (b.id === 'avatar') pickIcon();
  else if (d.pick) teamPick(d.pick);
  else if (d.tno) teamTab(+d.tno);
  else if ('tline' in d) { tline = d.tline; teamDraw(); const e = dlg.querySelector(`[data-tline="${tline}"]`); if (e) e.focus({ focusVisible: false, preventScroll: true }); }
  else if (d.teamfrom) teamOpen(dgTeam(d.teamfrom.split(':')[0]), d.teamfrom);
  else if (d.dgteam) { const [id, f, i] = d.dgteam.split(':'); dgPick[id] = +i; if (dlg.querySelector('.twon')) towerWon(wonNow); else floorInfo(id, +f); const b = dlg.querySelector(`[data-dgteam="${d.dgteam}"]`); if (b) b.focus({ focusVisible: false }); }
  else if (d.frame !== undefined) { if (!game.frameOk(d.frame) && DATA.frames[d.frame]) return game.festBox() ? festShow('shop') : toast(`กรอบนี้ได้จาก${DATA.frames[d.frame].from}`); if (!game.frameOk(d.frame)) { dlg.close(); toast(`กรอบนี้ได้จาก${d.frame === 'plus' ? 'พรีเมียม+' : 'พรีเมียม'}`); return openTab('shop'); } game.s.frame = d.frame; store(); refresh(); const y = dlg.querySelector('.paper').scrollTop; pickIcon(); dlg.querySelector('.paper').scrollTop = y; dlg.querySelector(`[data-frame="${d.frame}"]`).focus({ preventScroll: true, focusVisible: false }); }
  else if (d.icon) { game.s.icon = d.icon; store(); refresh(); dlg.close(); }
  else if (b.id === 'prev') { game.s.push = false; game.goStage(game.s.stage - 1); refresh(); }
  else if (b.id === 'next') { game.goStage(game.s.stage + 1); refresh(); }
  else if (b.id === 'auto') { game.s.auto = !game.s.auto; refresh(); }
  else if (b.id === 'cut') cutSet();
  else if (b.id === 'speed') { if (!speedTip && !game.plus() && game.pace() === DATA.speed.free && Pay.mode !== 'off') { speedTip = true; toast(`เร็ว x${DATA.speed.plus} ใช้ได้เมื่อมีพรีเมียม+ ดูที่ร้านค้า`); } game.nextSpeed(); refresh(); }
  else if (b.id === 'push') { if (game.dg) game.leaveDungeon(); else { game.setPush(!game.s.push); const r = b.getBoundingClientRect(); toast(game.s.push ? 'ชนะแล้วไปด่านถัดไปเอง' : 'วนสู้เก็บทองที่ด่านนี้', r.bottom + 70 < innerHeight ? r.bottom + 10 : r.top - 60); } refresh(); }
});
document.addEventListener('submit', e => { e.preventDefault(); if (e.target.id === 'joinForm') join(); if (e.target.id === 'nameForm') nameSave(); if (e.target.id === 'codeForm') codeUse(); if (e.target.id === 'wipeForm') wipeGo(); if (e.target.id === 'friendForm') { const c = $('fcode').value.trim().toLowerCase(); if (Core.palCode(c)) friendDo('ask', c); else $('frNote').textContent = 'รหัสเพื่อนมี 8 ตัว เป็นตัวอักษรอังกฤษและตัวเลข'; } });
$('cv').addEventListener('pointerdown', () => game.tap());
$('nav').addEventListener('keydown', e => { const l = ['heroes', 'relics', 'battle', 'map', 'gacha'], i = l.indexOf(tab), n = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : -9; if (n > -9) { openTab(l[(n + 5) % 5]); $('t-' + tab).focus(); } });

// ---------- ลูปหลัก
function welcome(sec, busy) {
  greet(sec, game.offline(sec), busy);
}
function greet(sec, o, busy) { // ทองเข้าไปแล้ว แค่บอกผู้เล่น
  if (sec < 60 || o.gold < 1) return; if (busy) { toast(`ทองระหว่างที่ไม่อยู่ +${fmt(o.gold)}`); return store(); } // busy = มีหน้าต่างอื่นเปิดอยู่ ห้ามแทนที่
  const m = Math.floor(o.sec / 60), h = Math.floor(m / 60);
  show('ยินดีต้อนรับกลับ', `ทีมของคุณสู้ต่ออีก ${h ? h + ' ชั่วโมง ' : ''}${m % 60} นาที${sec > o.cap ? ` (เก็บได้สูงสุด ${o.cap / 3600} ชั่วโมง)` : ''}<div class="bigsum"><i class="coin" style="width:28px;height:28px"></i> +${fmt(o.gold)}</div>${o.mul > 1 ? `<p class="note">พรีเมียม+ ทองออฟไลน์ x${o.mul} (รวมในยอดนี้แล้ว)</p>` : ''}${OK('รับทอง')}`); store();
}
let last = performance.now(), ui = 0, sv = 0, cl = 0; // cl = เวลาตั้งแต่ส่งเซฟขึ้นบัญชีครั้งล่าสุด
const CATCH = 300; // หายไปไม่เกินกี่วินาทีให้สู้ต่อจริงตามเวลา (ย่อจอ เครื่องหน่วง) นานกว่านี้ (ปิดเครื่อง มือถือพักแอป) คิดเป็นออฟไลน์
function frame(now) { requestAnimationFrame(frame); step(now, !document.hidden); }
// เดินเกมตามเวลาจริงที่ผ่านไป  seen = false คือจอถูกย่อหรือบังอยู่ เดินเกมอย่างเดียว ไม่วาด ไม่มีเสียง
function step(now, seen) {
  if (halted) return; let real = Math.max(0, now - last) / 1000; last = Math.max(last, now);
  if (real > CATCH) { welcome(real, dlg.open); real = 0; }
  const quiet = !seen || real > 1;
  if (!(dlg.open && queue.length)) for (let left = real; left > 0; left -= 1) { // แบ่งทีละ 1 วินาที เหตุการณ์จะได้ไม่ล้น
    let dt = Math.min(left, 1) * game.pace(); while (dt > 0) { const s = Math.min(dt, 1 / 30); game.tick(s); dt -= s; } events(quiet || arenaUI.on || raidUI.on); }
  if (seen) { arenaUI.frame(real); raidUI.frame(real); }
  if (seen && tab === 'battle') { view.draw(Math.min(real, .1) * anim()); coolers(); }
  if ((ui += real) > .2) { ui = 0; if (seen) { refresh(); nextShout(); } } if ((sv += real) > 5) { sv = 0; store(); } if ((cl += real) > 60) { cl = 0; sync(); friendPoll(); if (!Member.timed) Member.time(); Member.freshBanners(9e5); }
}
function events(quiet) {
  for (const e of game.ev) {
    if (!quiet) { if (tab === 'battle') { view.event(e); if (e.type === 'skill') cutin(e); } SND[e.type] && SND[e.type](e); }
    if (e.type === 'first') { const n = e.st % DATA.perBiome ? 0 : game.clearTicket(e.st / DATA.perBiome), pk = Pay.mode !== 'off' && DATA.shop.find(p => p.need === e.st && game.canBuy(p.id)); toast(`ผ่านด่าน ${stg(e.st)} ได้ <span><i class="gem"></i> ${e.gems}</span>${n ? ` และ <span>${ico('ticket')} ตั๋วสุ่ม ${n} ใบ</span><br><small>กดรับตั๋วที่ปุ่มภารกิจ แท็บท้าทาย</small>` : ''}${pk ? `<br><small>${pk.name}เปิดแล้ว แตะไอคอนเติมครั้งแรกในสนามรบ</small>` : ''}`, 0, n || pk ? 3400 : 1900); }
    if (e.type === 'plevel') { toast(`เลเวลผู้เล่นเพิ่มเป็น ${e.lv} ได้เพชร ${e.gems}`); }
    if (e.type === 'maze') mazeUI.back(e, quiet);
    if (e.type === 'loot') { if (!quiet) SND.win(); store(); if (e.soul) sync(); /* ส่งเซฟทันทีเหมือนอัญเชิญ กันย้อนมาสุ่มใหม่ */ if (tab === 'battle' && !dlg.open) lootShow(e); else if (e.id === 'tower') { toast(`ผ่านหอคอยชั้น ${e.f} แล้ว`); if (tab === 'tower') redraw(); } else if (e.soul) { toast(e.hero ? `ชนะแล้ว ได้รับ ${H[e.hero.id].name}!` : `ชนะแล้ว ได้${DATA.mats[e.mat]} ${e.n}`); if (tab === 'dgall') redraw(); } else { toast(`ชนะ${DG[e.id].name} ได้${e.gold ? 'ทอง ' + fmt(e.gold) : e.heroes ? `ตัวละคร ${e.heroes.length} ตัว` : e.mat ? `${DATA.mats[e.mat]} ${e.n}` : `รูน ${e.runes.length} เม็ด`}`); if (DTYPE[tab] || tab === 'dgall' || tab === 'runes') redraw(); } }
  }
  game.ev.length = 0;
}
// ตอนย่อจอเบราว์เซอร์หยุด requestAnimationFrame และหน่วงตัวจับเวลาของหน้า จึงใช้ Worker ปลุกทุกวินาที  มือถือที่พักทั้งแอปปลุกไม่ได้ จะไล่ตามให้ตอนกลับมา (CATCH)
function wakeUp() {
  const beat = () => { const now = performance.now(); if (now - last > 900) step(now, false); };
  try { const w = new Worker(URL.createObjectURL(new Blob(['setInterval(() => postMessage(0), 1000)'], { type: 'text/javascript' }))); w.onmessage = beat; w.onerror = () => setInterval(beat, 1000); } catch (e) { setInterval(beat, 1000); }
}
// เปิดหลายแท็บ: แท็บล่าสุดได้เล่น แท็บเก่าหยุด ไม่งั้นสองแท็บจะบันทึกทับกัน
addEventListener('storage', e => { if (e.key !== TABKEY || !e.newValue || !started || halted) return; halted = true; Member.deaf(); Stay.stop(); closed = () => location.reload(); show('เกมเปิดอยู่ในแท็บอื่น', '<p style="margin:0">แท็บนี้หยุดแล้ว เซฟอยู่กับแท็บที่เปิดล่าสุด</p><button class="btn gold" data-close>เล่นในแท็บนี้แทน</button>'); });
document.addEventListener('visibilitychange', () => { if (started && document.hidden) { store(); sync(true); } else if (started && Member.strict) { Member.time(); if (window.Signal) Signal.poke(); if (Member.email) recheck(); } }); addEventListener('pagehide', () => { if (started && !document.hidden) store(); }); // ปิดแท็บที่ซ่อนอยู่: คงเวลาเดิมไว้ ทองออฟไลน์จะได้ไม่หาย
// หน้าปก: เกมเริ่มเดินเมื่อกดเริ่มเท่านั้น เวลาที่ค้างหน้าปกนับเป็นทองออฟไลน์
let started = false;
const paidBack = new URLSearchParams(location.search).has('paid'); // กลับมาจากหน้าจ่ายเงิน (จ่ายแล้วหรือยกเลิก): เข้าเกมที่ร้านค้าเอง ไม่ต้องกดเริ่มใหม่
viewReady.then(() => { Boot.done(); $('startText').textContent = 'แตะเพื่อเริ่มเกม'; $('start').disabled = false; $('start').focus({ focusVisible: false }); if (paidBack && srvOk && old && !game.noHero()) start(); if (Update.back && srvOk && old && !game.noHero()) start(); });
// ---------- ก่อนเข้าเกม (ผู้ใช้กำหนด 2026-12-31): แตะเริ่ม > เลือกเซิร์ฟเวอร์ > กล่องเข้าสู่ระบบ > เข้าเกม  ห้ามมีปุ่มเล่นต่อที่ข้ามสองขั้นนี้บนหน้าเข้าเกม
// เปลี่ยนเซิร์ฟเวอร์แล้วโหลดหน้าใหม่ เพราะเซฟ บัญชี และผู้เล่นอื่นเป็นคนละชุด  STEPKEY = โหลดเสร็จแล้วไปขั้นเข้าสู่ระบบต่อเลย
const manySrv = Member.servers.length > 1, STEPKEY = 'indiz-idle-step', SRVBG = { 1: 'heroes/backdrops/selene', 2: 'heroes/backdrops/suriyan' }; let srvOk = !manySrv || Member.picked || !!old || !!Member.email, srvAt = 0, guest = false; // คนใหม่ต้องเลือกเองก่อน ผู้เล่นทั่วไปเห็นเซิร์ฟเวอร์เดียว (CBT) จึงข้ามขั้นเลือก  guest = เลือกเล่นแบบไม่เข้าบัญชีแล้ว ไม่ต้องถามซ้ำ
$('cmus').onclick = coverTap; coverMus(); $('clang').onclick = () => langSet(Lang.id === 'en' ? 'th' : 'en');
const enter = () => started ? 0 : manySrv ? srvShow() : loginShow();
viewReady.then(() => {
  if (started) return; let go = ''; try { go = sessionStorage.getItem(STEPKEY); sessionStorage.removeItem(STEPKEY); } catch (e) { /* แตะเริ่มเอง */ }
  if (Member.coming) { $('start').disabled = true; $('startText').textContent = 'กำลังเข้าบัญชี...'; } else if (go === 'kick') kickNote(); else if (go) loginShow(go === 'era' ? ERANOTE : '');
  Member.ready.then(() => { const r = Member.back; if (started) return; $('start').disabled = false; $('startText').textContent = 'แตะเพื่อเริ่มเกม'; if (!r) return; if (r.error) { Member.back = null; loginShow(r.error); } else { if (dlg.open) dlg.close(); start(); } }); // กลับมาจาก Google: เข้าเกมต่อเลย
});
// ตัวละครของเซฟ v ในเครื่องนี้ (null = ไม่มี)
function saveWho(v) {
  const ids = v ? Object.keys(v.heroes).filter(id => H[id]) : []; if (!ids.length) return ''; const id = ids.includes(v.icon) ? v.icon : ids.find(id => !H[id].elf) || ids[0];
  return `<span class="swho"><span class="ppic">${portrait(id, formOf(+v.heroes[id].star || 1))}</span><span><b>${esc(String(v.name || 'ผู้เล่น').slice(0, 16))}</b><small>ด่าน ${stg(Math.max(1, Math.floor(+v.best) || 1))}</small></span></span>`;
}
function srvShow() {
  srvAt = srvOk ? Member.srv.id : 0; const mine = s => saveWho(s.id !== Member.srv.id ? read(Member.slot('indiz-idle-save', s.id)) : started ? game.s : old);
  show('เลือกเซิร์ฟเวอร์', `<div class="srvs">${Member.servers.map(s => `<button class="srvc" data-srv="${s.id}" aria-pressed="${s.id === srvAt}" style="background-image:linear-gradient(90deg,#150c2ce6 30%,#150c2c59),url(assets/${SRVBG[s.id] || 'screens/login_bg_wide'}.webp)"><span class="sn">${esc(s.name)}</span>${mine(s) || '<small>ยังไม่มีเซฟในเครื่องนี้</small>'}<span class="tags">${s.isNew ? '<i>ใหม่</i>' : ''}${srvOk && s.id === Member.srv.id ? `<i class="now">${started ? 'กำลังเล่น' : 'เล่นล่าสุด'}</i>` : ''}</span></button>`).join('')}</div>
    <p class="note">แต่ละเซิร์ฟเวอร์แยกกัน ทั้งเซฟ เพชร อันดับ อารีน่า และบอสโลก ย้ายของข้ามไม่ได้ เล่นกับเพื่อนต้องเลือกเซิร์ฟเวอร์เดียวกัน</p><div class="go"><button class="btn gold" id="srvGo" data-act="srvGo" ${srvAt ? '' : 'disabled'}>${started ? 'ใช้เซิร์ฟเวอร์นี้' : 'ต่อไป'}</button></div>`);
  for (const b of dlg.querySelectorAll('[data-srv]')) b.onclick = () => { srvAt = +b.dataset.srv; for (const x of dlg.querySelectorAll('[data-srv]')) x.setAttribute('aria-pressed', x === b); $('srvGo').disabled = false; };
}
async function setSrv(id) {
  if (!Member.setServer(id)) return toast('เบราว์เซอร์ไม่ให้บันทึก จึงเปลี่ยนเซิร์ฟเวอร์ไม่ได้');
  if (id === Member.srv.id) { srvOk = true; if (started) dlg.close(); else loginShow(); return; }
  for (const b of dlg.querySelectorAll('[data-srv],#srvGo')) b.disabled = true; $('srvGo').textContent = 'กำลังเปลี่ยน...'; try { sessionStorage.setItem(STEPKEY, '1'); } catch (e) { /* แตะเริ่มใหม่เอง */ }
  if (started) { store(); await Promise.race([sync(), new Promise(r => setTimeout(r, 4000))]); } // ส่งเซฟเซิร์ฟเวอร์เดิมให้เสร็จก่อน รอไม่เกิน 4 วินาที
  location.reload();
}
// ขั้นเข้าสู่ระบบ: เข้าบัญชีไว้แล้ว = ยืนยันบัญชีแล้วเข้าเกม  ยังไม่เข้า = Google หรือเล่นแบบไม่เข้าบัญชี  ต่อเซิร์ฟเวอร์ไม่ได้ = เล่นเซฟในเครื่อง
let ready = false; Member.ready.then(() => { ready = true; });
// ล้างเซฟทั้งเซิร์ฟเวอร์แล้ว (เลขรอบของเซิร์ฟเวอร์สูงกว่าเซฟนี้): พักเซฟเก่าไว้ที่ -aside ออกจากบัญชี แล้วเริ่มเกมใหม่  เซิร์ฟเวอร์ก็ไม่รับเซฟเก่าอยู่แล้ว
const ERANOTE = 'เริ่มรอบใหม่แล้ว เซฟของรอบก่อนเล่นต่อไม่ได้ เข้าบัญชีเดิมเพื่อเริ่มเกมใหม่'; let eraMsg = '';
function eraCheck() {
  if (halted || Member.era === null) return; const s = Member.stamp(game.s); if (s.era >= Member.era) return; const had = Object.keys(s.heroes).length > 0;
  if (had) try { localStorage.setItem(KEY + '-aside', JSON.stringify(s)); } catch (e) { /* พักไม่ได้ก็ไม่เป็นไร */ }
  try { localStorage.removeItem(KEY); } catch (e) { /* ไม่มีเซฟในเครื่องอยู่แล้ว */ } Member.leave();
  if (started) { halted = true; try { sessionStorage.setItem(STEPKEY, 'era'); } catch (e) { /* แตะเริ่มใหม่เอง */ } location.reload(); return; }
  old = null; owed = Member.floor = 0; game = new Game(null); Member.stamp(game.s); view.g = game; if (had) eraMsg = ERANOTE; if (!Member.coming && dlg.open && dlg.querySelector('.logb')) loginShow();
}
Member.onEra = eraCheck; eraCheck();
function loginShow(msg = '', email = '') {
  msg = msg || eraMsg;
  const who = saveWho(old), acc = Member.email, wait = !acc && !ready, [a, n] = authBox(msg, email), go = t => `<button class="btn ${t ? 'quiet' : 'gold'}" data-act="enterGo">${t || 'เข้าเกม'}</button>`;
  show('เข้าสู่ระบบ', `<div class="logb"><div>${manySrv ? `<div class="row lsrv"><b>${esc(Member.srv.name)}</b><button class="plain mini" data-act="srvBack">เปลี่ยน</button></div>` : Member.google ? `<div class="row lsrv"><b>${esc(Member.srv.name)}</b></div>` : ''}
    ${who || acc ? `<div class="lacc">${who || '<b>ยังไม่มีเซฟในเครื่องนี้</b>'}<p>${acc ? `บัญชี <b>${esc(acc)}</b>` : 'เซฟในเครื่องนี้'}</p></div>` : ''}${!acc && Member.open && !Member.device ? giftBox() : ''}</div><div>
    ${wait ? '<p class="note" role="status">กำลังต่อเซิร์ฟเวอร์...</p>' : acc ? go() + '<button class="btn quiet" data-act="otherAcc">ใช้บัญชีอื่น</button>' : Member.open ? `${a}<p class="lor">หรือ</p>${go('เล่นแบบไม่เข้าบัญชี')}${wipeNote()}${n}` : go() + '<p class="note">ตอนนี้เล่นด้วยเซฟในเครื่องนี้</p>'}</div></div>`);
  if (wait) Member.ready.then(() => { if (!started && dlg.open && dlg.querySelector('.logb') && !Member.back) loginShow(msg, email); });
}
function start() {
  if (started) return; if (!srvOk) return srvShow(); if (manySrv) Member.setServer(Member.srv.id); started = true; $('cover').classList.add('off'); $('app').inert = false; bgm(); Stay.start(); Member.listen(recheck); uiSnd('open');
  t1 = performance.now();
  drawSkills(); openTab('battle'); last = performance.now(); requestAnimationFrame(frame); wakeUp();
  const back = new URLSearchParams(location.search).get('paid'); // กลับมาจากหน้าจ่ายเงิน
  if (back !== null) { history.replaceState(null, '', location.pathname); openTab('shop'); }
  else if (Update.back) { const t = Update.back.tab === 'hero' ? 'heroes' : Update.back.tab; if (t !== 'battle' && Object.hasOwn(PANEL, t)) openTab(t); if (Update.back.done) toast('อัปเดตเกมเป็นเวอร์ชันล่าสุดแล้ว'); }
  Pay.ready.then(() => collect(back === '1' ? 20 : 1));
  Member.ready.then(() => { payOff(); if (!Member.timed) toast('ต่อเซิร์ฟเวอร์ไม่ได้ ของรายวันและทองออฟไลน์จะเข้าเมื่อต่อได้'); whenFree(() => { const r = Member.back; Member.back = null; if (r) { closed = intro; return r.error ? signup(r.error) : joined(r); }
    if (Member.open && !Member.email && !guest) { closed = intro; signup(); } else if (Member.email && game.canGift()) sync().then(() => whenFree(() => { // สมาชิกที่สมัครก่อนเริ่มแจก
    if (Member.email && game.claimGift()) { store(); sync(); redraw(); closed = intro; giftShow(); } else intro(); }));
  else { sync(); friendPoll(); intro(); } }); });
}
// ให้ทองออฟไลน์ทันทีที่รู้เวลาเซิร์ฟเวอร์ ไม่รอหน้าต่างที่เปิดอยู่  ยังไม่รู้เวลา = ค้างไว้ในเซฟ (owed) ปิดเกมก่อนก็ไม่หาย
function payOff() { if (!owed || !Member.timed) return; const sec = Math.max(0, (now() - owed - (performance.now() - t1)) / 1000); owed = 0; due = { sec, o: game.offline(sec) }; store(); }
Member.onClock = () => { for (const b of [game.s.runes, game.s.matKeys]) if (b.keyT > now()) b.keyT = now(); if (!started) return; payOff(); if (introDone && due) { greet(due.sec, due.o, dlg.open); due = null; } }; // เพิ่งต่อเซิร์ฟเวอร์ได้ (keyT ล้ำหน้า = เคยปรับนาฬิกา)
let introDone = false;
setInterval(bgm, 400); bgm(); document.addEventListener('visibilitychange', bgm); // เพลงตามฉาก: เช็กเองทุกครึ่งวินาที ไม่ต้องสั่งทุกจุดที่เปลี่ยนฉาก
// ---------- เว็บมีเวอร์ชันใหม่: โหลดใหม่เองตอนผู้เล่นว่าง (update.js) บันทึกเซฟก่อนเสมอ แล้วกลับมาหน้าเดิม
let touched = performance.now(), updating = false; for (const k of ['pointerdown', 'pointermove', 'keydown', 'wheel']) addEventListener(k, () => { touched = performance.now(); }, { capture: true, passive: true });
const updBusy = () => halted || rolling || paying || joining || !!choose || Member.hold || !!holdT || !!rd || !!game.dg || !!game.re || arenaUI.on || raidUI.on || started && !introDone || dlg.open && !!dlg.querySelector('input,textarea,form');
const updFree = () => Update.ready({ busy: updBusy(), dialog: dlg.open, idle: performance.now() - touched, hidden: document.hidden });
Update.start(async () => {
  if (updating || !updFree()) return; updating = true;
  if (!started) { if (!Update.go()) updating = false; return; }
  if (!document.hidden) { toast('มีอัปเดตใหม่ กำลังโหลดเกมให้'); await new Promise(r => setTimeout(r, 1500)); }
  store(); await Promise.race([sync(), new Promise(r => setTimeout(r, 4000))]);
  if (!updFree()) { updating = false; return; } // ผู้เล่นกลับมาแตะระหว่างรอ ไว้จังหวะหน้า
  store(); if (!saveOk || !Update.go(tab)) updating = false; // เซฟลงเครื่องไม่ได้ ห้ามโหลดใหม่
});
// ผู้เล่นเปิดหน้าต่างอื่นอยู่: รอให้ปิดก่อนแล้วค่อยทำต่อ ห้ามข้าม ไม่งั้นประกาศและเช็คอินไม่ขึ้นทั้งรอบ
function whenFree(f) { if (dlg.open) dlg.addEventListener('close', () => whenFree(f), { once: true }); else f(); }
let back = null, due = null; // back = เซฟจากบัญชีที่ยังไม่ได้คิดทองออฟไลน์, due = ทองออฟไลน์ที่ให้ไปแล้วตอนกดเริ่ม แต่ยังไม่ได้บอกผู้เล่น
// ชดเชยคนที่มีเฮคาตีตอนยังเป็น SSR: ได้เซอร์ซี 1 ตัว ครั้งเดียว
function swapShow() {
  const w = game.swapDue(), a = w.had, id = game.claimSwap(), old = w.was || H[a].name; store(); sync(); redraw(); refresh(); SND.gift();
  show(`ได้รับ ${H[id].name}`, `<div class="swapd"><span class="hc ${ELEM[id]}">${card3(id)}${rim(id)}${elem(id)}<span class="foot"><b>${H[id].name}</b></span></span><div><p>${w.was ? `${w.was}องค์เดิม (ฮู้ดเขียว) เปลี่ยนชื่อเป็น <b>${H[a].name}</b> ระดับ ${rar(a)}` : `${old}เปลี่ยนระดับเป็น ${rar(a)}`} คุณมี${w.was ? 'องค์เดิม' : old}อยู่ก่อนแล้ว จึงได้ ${rar(id)} องค์ใหม่ไปฟรี</p><p>${H[a].name}ของคุณยังอยู่ ดาว เลเวล และตัวซ้ำครบเหมือนเดิม ตัวซ้ำใช้ช่วยอัพดาวฮีโร่${H[a].element}องค์อื่นได้แล้ว</p></div></div>${OK('รับทราบ')}`);
}
function intro() {
  const daily = () => { if (game.canCheck(today()) && !dlg.open) checkShow(); };
  const next = () => { if (game.s.name && game.swapDue()) { swapShow(); closed = next; } else if (!game.s.name) game.s.best > CH ? naming() : tale(0); else if (game.hasNews()) { newsShow(); const f = closed; closed = () => { f(); if (tab === 'battle') daily(); }; } else daily(); };
  if (back && back.last) welcome((now() - back.last) / 1000); else if (due) greet(due.sec, due.o); back = due = null; introDone = true;
  if (dlg.open) closed = next; else next();
}

// ---------- เริ่มเกมใหม่: ตัวแนะนำเล่าเรื่อง ตั้งชื่อ แล้วพาไปเปิดตู้กาชา
const GUIDE = 'chloris', NONAME = 'นักเดินทาง';
const nameForm = go => `<form id="nameForm" novalidate><label for="name" class="note">ชื่อผู้เล่น ไม่เกิน 16 ตัวอักษร ผู้เล่นคนอื่นเห็นชื่อนี้ เปลี่ยนทีหลังได้</label><input id="name" maxlength="16" autocomplete="off" spellcheck="false" placeholder="${NONAME}" value="${esc(game.s.name)}"><p class="rmsg" role="status" id="nameMsg"></p><button class="btn gold">${go}</button></form>`;
const naming = () => { noName(); show('ตั้งชื่อผู้เล่น', nameForm('ใช้ชื่อนี้')); $('name').focus(); };
const noName = () => { closed = () => { if (!game.s.name) { game.setName(NONAME); store(); refresh(); } }; }; // ปิดไปโดยไม่ตั้งชื่อ จะได้ไม่ถามซ้ำทุกครั้ง
function nameSave() {
  if (!game.setName($('name').value)) { set('nameMsg', 'ใส่ชื่ออย่างน้อย 1 ตัวอักษร'); $('name').focus(); return; }
  SND.ok(); store(); refresh(); if (dlg.querySelector('.tale')) tale(2); else { dlg.close(); toast('ใช้ชื่อ ' + game.s.name + ' แล้ว'); }
}
function tale(n) {
  noName(); const free = game.canPull(1, today()) === 'free', me = `<b>${esc(game.s.name)}</b>`;
  const [text, foot] = [
    () => ['จันทรคราสกลืนแสงของอินดิซไปแล้ว ปีศาจตื่นขึ้นทุกดินแดน เหล่าเทพผู้พิทักษ์ถูกผนึกไว้หลังประตูอัญเชิญ รอใครสักคนมาปลุก', '<button class="btn gold" data-tale="1">ให้ฉันช่วย</button>'],
    () => [`ฉันคือ${H[GUIDE].name} จะคอยแนะนำทางให้ แล้วคุณล่ะ ชื่ออะไร`, nameForm('ตกลง')],
    () => [`ยินดีที่ได้รู้จัก ${me} มีเทพ SSR รออยู่ ${SSRS.length} องค์หลังประตูแห่งโอลิมปัส อัญเชิญครั้งแรก${free ? 'ฟรีและ' : ''}ได้ SSR แน่นอน มาดูกันว่าองค์ไหนจะตอบรับ`, '<button class="btn red" data-go="gacha">ไปอัญเชิญฮีโร่คนแรก</button>'],
    () => [`เก่งมาก ${me} ภารกิจเริ่มต้นครบแล้ว จากนี้ทำภารกิจรายวันเก็บเพชร และสะสมทีมให้พร้อมก่อนถึงบอสถัดไป`, '<button class="btn gold" data-close>ลุยต่อ</button>'],
  ][n]();
  open(`<div class="tale"><img src="assets/heroes/covers/${GUIDE}.webp" alt=""><div class="say"><span class="who">${H[GUIDE].name}</span><p>${text}</p>${foot}</div></div>`, true);
  if (n === 1 && matchMedia('(pointer:fine)').matches) $('name').focus(); // มือถือไม่เด้งแป้นพิมพ์บังบทพูด
}
// แถบภารกิจเริ่มต้นเหนือเมนู: แตะเพื่อไปหน้านั้นหรือรับรางวัล และทำให้ปุ่มที่ต้องกดเด่นขึ้น
// แถบเมนูสองข้างในหน้าผจญภัย: ปุ่มที่ปลายแถบหุบหรือกาง (side = l r) จำแยกข้างในเครื่อง ไม่อยู่ในเซฟ
const RIBKEY = { l: 'indiz-idle-rib', r: 'indiz-idle-rib-r' }, ribIsShut = side => document.querySelector('.rib.' + side).classList.contains('shut');
function ribShut(side, on) {
  const e = document.querySelector('.rib.' + side), b = e.querySelector('.ribt'); e.classList.toggle('shut', on); b.setAttribute('aria-expanded', !on); b.setAttribute('aria-label', on ? 'กางเมนู' : 'หุบเมนู'); fit();
  try { localStorage.setItem(RIBKEY[side], on ? '1' : ''); } catch (e) { /* จำได้เฉพาะรอบนี้ */ }
}
for (const side in RIBKEY) try { if (localStorage.getItem(RIBKEY[side])) ribShut(side, true); } catch (e) { /* กางไว้ตามปกติ */ }
const HINT = { pull: '#p1', lv: '[data-up]:not(:disabled)', stage: '#push.off', relic: '[data-relic]:not(:disabled)', rune: '[data-dg]' };
function drawGuide() {
  const g = game.guideNow(), ok = g && g.now >= g.n, t = g && !ok && tab === g.tab && !game.dg ? document.querySelector('main ' + HINT[g.id]) : null;
  $('guide').hidden = !g || !game.s.name; $('guide').classList.toggle('ok', !!ok);
  document.querySelectorAll('.hint').forEach(e => e !== t && e.classList.remove('hint')); if (t) t.classList.add('hint');
  if (g) html('guide', `<span class="gface">${portrait(GUIDE)}</span><span class="gtext"><small>ภารกิจเริ่มต้น ${g.i + 1}/${DATA.guide.length}</small><b>${g.text} (${g.now}/${g.n})</b></span><span class="gget">${ok ? 'รับ ' : ''}${prizeRow({ gems: g.gems, ticket: g.ticket })}</span>`);
}
function guideGo() {
  const g = game.guideNow(); if (!g) return; const n = game.claimGuide();
  if (n) { got([n]); if (!game.guideNow()) tale(3); }
  else { openTab(g.tab); toast(g.hint); }
}
window.__game = () => game;
}
