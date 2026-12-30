// รายการเสียงในแท็บ "เสียง" ของหน้าแอดมิน  เพิ่มเสียงใหม่: ใส่แถวที่นี่ วางไฟล์ .wav แล้วรัน node sprites/sounds/make_admin.js (อ่านรายการจากไฟล์นี้)
// id = ชื่อในฐานข้อมูล, name = ประเภทเสียง, when = ดังตอนไหน, opts = แบบให้เลือก [ชื่อไฟล์, ป้าย], now = แบบที่อยู่ในเกมตอนนี้ ('' = ยังไม่มีในเกม)
// seq = จังหวะที่ดังในเกม [วินาที, ความเร็ว] ปุ่มฟังเล่นตามนี้  vol = ความดังในเกมเทียบกับเสียงปุ่ม ไม่ใส่ = 1
// under = เสียงที่เล่นรองข้างใต้ [ไฟล์ในส่วนเดียวกัน, วินาที] ให้ได้ยินแบบซ้อนกันเหมือนในเกม
(function (root) {
'use strict';
const four = f => [1, 2, 3, 4].map(n => [`${f}_${n}`, `แบบ ${n}`]);
const HITS = [[0, 1], [.32, .94], [.62, 1.07], [.95, 1]];
const PARTS = [
  { id: 'ui', name: 'ปุ่มและเมนู', rows: [
    { id: 'ui_tap', name: 'แตะปุ่ม', when: 'กดปุ่ม แท็บ หรือลิงก์ทุกอันที่ไม่มีเสียงของตัวเอง', opts: [...four('ui_tap'), ...[5, 6, 7, 8].map(n => [`ui_tap_${n}`, `แบบ ${n}`])], now: 'ui_tap_8' },
    { id: 'ui_open', name: 'เปิดหน้าต่าง', when: 'หน้าต่างเด้งขึ้นมา และตอนเข้าเกม', opts: four('ui_open'), now: 'ui_open_3' },
    { id: 'ui_level', name: 'อัปเลเวล', when: 'อัปเลเวลฮีโร่หรือสมบัติ รวมตอนกดค้างอัปรัว', opts: [...four('ui_level'), ['ui_reward_4', 'รับรางวัล 4']], now: 'ui_reward_4' },
    { id: 'ui_reward', name: 'รับรางวัล', when: 'รับของจากเช็คชื่อ ภารกิจ จดหมาย และสมุดฮีโร่', opts: four('ui_reward'), now: 'ui_reward_4' },
    { id: 'ui_win', name: 'สำเร็จ', when: 'ตีบวกรูนติด อัพดาว ใส่รูน จบรอบบอสโลก', opts: four('ui_win'), now: 'ui_win_2' },
    { id: 'ui_fail', name: 'ไม่สำเร็จ', when: 'ตีบวกรูนไม่ติด', opts: four('ui_fail'), now: 'ui_fail_3' },
  ] },
  { id: 'gacha', name: 'อัญเชิญ', rows: [
    { id: 'gacha_charge', name: 'คริสตัลรวมแสง', when: 'คริสตัลชาร์จพลัง ดังซ้ำและสูงขึ้นทุกครั้งที่คริสตัลเปลี่ยนสี (ปุ่มฟังเล่นแบบได้ SSR ให้ครบทุกสี)', opts: four('gacha_charge'), now: 'gacha_charge_3', seq: [[0, 1], [.9, 1.12], [1.52, 1.26], [2.14, 1.42]] },
    { id: 'gacha_card', name: 'เปิดการ์ด', when: 'คริสตัลแตกแล้วได้ N หรือ R และตอนการ์ดแต่ละใบโผล่ขึ้นมา', opts: four('gacha_card'), now: 'gacha_card_3' },
    { id: 'gacha_sr', name: 'ได้ SR', when: 'คริสตัลสีม่วงแตก ระดับสูงสุดที่ได้คือ SR', opts: four('gacha_sr'), now: 'gacha_sr_3' },
    { id: 'gacha_ssr', name: 'ได้ SSR', when: 'คริสตัลสีทองแตก และตอนเงาดำเผยตัว SSR', opts: four('gacha_ssr'), now: 'gacha_ssr_3' },
  ] },
  { id: 'battle', name: 'ผลการต่อสู้', rows: [
    { id: 'battle_boss', name: 'บอสมา', when: 'บอสโผล่ในคลื่นสุดท้ายของด่าน x-5 และ x-10 ดันเจี้ยน และหอคอย รวมตอนเริ่มตีบอสโลก', opts: four('battle_boss'), now: 'battle_boss_4' },
    { id: 'battle_win', name: 'ชนะ', when: 'ผ่านด่าน x-5 หรือ x-10 ครั้งแรก ชนะดันเจี้ยน หอคอย และอารีน่า (ด่านธรรมดาไม่ดัง เพราะผ่านถี่มาก)', opts: four('battle_win'), now: 'battle_win_1' },
    { id: 'battle_lose', name: 'แพ้', when: 'ทีมล้มหมดหรือหมดเวลา ในด่าน ดันเจี้ยน หอคอย และแพ้อารีน่า (แทนเสียงไม่สำเร็จ)', opts: four('battle_lose'), now: 'battle_lose_3' },
  ] },
  { id: 'hit', name: 'เสียงตี', rows: [
    { id: 'hit_blade', name: 'ของมีคม', when: 'โจมตีปกติโดนศัตรู ดาบ ดาบคู่ ขวาน เคียว กรงเล็บ เช่น เฮลิออส อาร์เทมิส ไลคาออน (ปุ่มฟังเล่นแบบตีรัว 4 ครั้ง เสียงสูงต่ำต่างกันเล็กน้อย และเบากว่าเสียงปุ่ม)', opts: four('hit_blade'), now: 'hit_blade_1', seq: HITS, vol: .6 },
    { id: 'hit_heavy', name: 'ของหนัก', when: 'โจมตีปกติโดนศัตรู ค้อน สมอ โล่ ลูกโลก เช่น เฮเฟสตัส แอตลาส แพน (ปุ่มฟังเล่นแบบตีรัว 4 ครั้ง เสียงสูงต่ำต่างกันเล็กน้อย และเบากว่าเสียงปุ่ม)', opts: four('hit_heavy'), now: 'hit_heavy_4', seq: HITS, vol: .6 },
    { id: 'hit_pierce', name: 'แทงและธนู', when: 'โจมตีปกติโดนศัตรู หอก ตรีศูล ธนู เช่น อคิลลีส แอมฟิไทรต์ โอไรออน (ปุ่มฟังเล่นแบบตีรัว 4 ครั้ง เสียงสูงต่ำต่างกันเล็กน้อย และเบากว่าเสียงปุ่ม)', opts: four('hit_pierce'), now: 'hit_pierce_2', seq: HITS, vol: .6 },
    { id: 'hit_magic', name: 'เวท', when: 'โจมตีปกติโดนศัตรู เวท แสง ระเบิด พิณ เช่น เซอร์ซี เซเลเน่ เธทิส (ปุ่มฟังเล่นแบบตีรัว 4 ครั้ง เสียงสูงต่ำต่างกันเล็กน้อย และเบากว่าเสียงปุ่ม)', opts: [[5, 'หยดน้ำ'], [6, 'เครื่องสาย'], [7, 'ลม'], [8, 'ไฟ']].map(([n, t]) => [`hit_magic_${n}`, `แบบ ${n} ${t}`]), now: 'hit_magic_8', seq: HITS, vol: .6 },
    { id: 'hit_crit', name: 'คริติคอล', when: 'โจมตีปกติของฝั่งเราติดคริ ดังซ้อนกับเสียงตีของอาวุธนั้น (ปุ่มฟังเล่น 4 อาวุธ มีคม หนัก แทง เวท อย่างละ 2 ครั้ง: ครั้งแรกตีธรรมดา ครั้งที่สองติดคริ)', opts: ['กระแทกหนัก', 'กระแทกหนัก', 'โลหะกังวาน', 'โลหะกังวาน', 'ระเบิดประกาย', 'ระเบิดประกาย', 'ฟันฉีก', 'ฟันฉีก'].map((t, i) => [`hit_crit_${i + 1}`, `แบบ ${i + 1} ${t}`]), now: '', vol: .6,
      seq: [.35, 1.15, 1.95, 2.75].map(t => [t, 1]), under: ['hit_blade_1', 'hit_heavy_4', 'hit_pierce_2', 'hit_magic_8'].flatMap((f, i) => [[f, i * .8], [f, i * .8 + .35]]) },
  ] },
  // อัลติแยกรายฮีโร่ (ผู้ใช้กำหนด 2026-12-30) ไฟล์เดียว: ก่อนวินาทีที่ cut = รวมพลัง หลังจากนั้น = ระเบิด  hits = [โดนกี่ครั้ง, ห่างกันกี่วินาที] ตาม hitAt ใน awake.js เลขท้าย = แบบที่ผู้ใช้เลือก
  { id: 'ult', name: 'อัลติ', rows: [
    ['suriyan', 'เฮลิออส', 'ดาบตะวัน', 'ดาบเพลิงฟันขวาง', 'ดาบเพลิงผ่าพื้น', 1, 0, 2],
    ['circe', 'เซอร์ซี', 'วงเวทเพลิง', 'เสาไฟจากวงเวท', 'ฟีนิกซ์พุ่งชน', 1, 0, 1],
    ['tharawadi', 'แอมฟิไทรต์', 'คลื่นสมุทร', 'คลื่นยักษ์ซัด', 'ตรีศูลกับเสาน้ำ', 1, 0, 4],
    ['achilles', 'อคิลลีส', 'โล่ทลายคลื่น', 'โล่พุ่งชน', 'ม้าคลื่นกับหอก', 2, 0.3, 4],
    ['orion', 'โอไรออน', 'ศรกลุ่มดาว', 'ศรพุ่งปัก', 'ห่าศรดาว', 1, 0, 3],
    ['artemis', 'อาร์เทมิส', 'วงดาบจันทร์', 'ดาบหมุนเฉือน', 'ดาบไขว้กับสายลม', 2, 0.25, 4],
    ['lycaon', 'ไลคาออน', 'คลั่งใต้จันทร์เพ็ญ', 'ขู่แล้วข่วน', 'หอนแล้วข่วน', 7, 0.12, 2],
    ['selene', 'เซเลเน่', 'คืนชีพใต้แสงจันทร์', 'ระฆังอุ่นกับพิณ', 'ปีกกับเสียงประสาน', 1, 0, 1],
    ['hades', 'ฮาเดส', 'ประตูยมโลก', 'ประตูกับเซอร์เบอรัสงับ', 'วิญญาณกับโซ่ทุบ', 2, 0.3, 1],
  ].map(([id, n, u, a, b, k, gap, pick]) => ({ id: `ult_${id}`, name: n, when: `ใช้อัลติ "${u}" รวมพลังแล้วกระแทก${k > 1 ? ` ${k} ครั้ง` : ''}`, opts: [a, a, b, b].map((t, i) => [`ult_${id}_${i + 1}`, `แบบ ${i + 1} ${t}`]), now: pick ? `ult_${id}_${pick}` : '', cut: .6, hits: [k, gap] })) },
];
const files = p => [...new Set(p.rows.flatMap(r => r.opts.map(o => o[0])))];
// เปิดชุดเสียง: ไฟล์ = iv 12 ไบต์ + AES-256-GCM ของ [ความยาวหัว 4 ไบต์][หัว JSON { ชื่อ: [ตัวอย่างต่อวินาที, เริ่ม, จำนวน] }][เสียง 16 บิต]
async function unpack(buf, hex) {
  const s = globalThis.crypto.subtle, k = await s.importKey('raw', Uint8Array.from(hex.match(/../g), x => parseInt(x, 16)), 'AES-GCM', false, ['decrypt']), d = await s.decrypt({ name: 'AES-GCM', iv: buf.slice(0, 12) }, k, buf.slice(12));
  const n = new DataView(d).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(d, 4, n))), o = {};
  for (const [f, [rate, at, len]] of Object.entries(h)) o[f] = { rate, data: Float32Array.from(new Int16Array(d.slice(4 + n + at * 2, 4 + n + (at + len) * 2)), v => v / 32768) }; return o;
}
const SoundList = { PARTS, files, unpack };
if (typeof module !== 'undefined' && module.exports) module.exports = SoundList; else root.SoundList = SoundList;
})(typeof window === 'undefined' ? globalThis : window);
