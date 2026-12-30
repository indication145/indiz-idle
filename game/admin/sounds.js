// รายการเสียงในแท็บ "เสียง" ของหน้าแอดมิน  เพิ่มเสียงใหม่: ใส่แถวที่นี่ วางไฟล์ .wav แล้วรัน node sprites/sounds/make_admin.js (อ่านรายการจากไฟล์นี้)
// id = ชื่อในฐานข้อมูล, name = ประเภทเสียง, when = ดังตอนไหน, opts = แบบให้เลือก [ชื่อไฟล์, ป้าย], now = แบบที่อยู่ในเกมตอนนี้ ('' = ยังไม่มีในเกม)
(function (root) {
'use strict';
const four = f => [1, 2, 3, 4].map(n => [`${f}_${n}`, `แบบ ${n}`]);
const PARTS = [
  { id: 'ui', name: 'ปุ่มและเมนู', rows: [
    { id: 'ui_tap', name: 'แตะปุ่ม', when: 'กดปุ่ม แท็บ หรือลิงก์ทุกอันที่ไม่มีเสียงของตัวเอง', opts: four('ui_tap'), now: 'ui_tap_4' },
    { id: 'ui_open', name: 'เปิดหน้าต่าง', when: 'หน้าต่างเด้งขึ้นมา และตอนเข้าเกม', opts: four('ui_open'), now: 'ui_open_3' },
    { id: 'ui_level', name: 'อัปเลเวล', when: 'อัปเลเวลฮีโร่หรือสมบัติ รวมตอนกดค้างอัปรัว', opts: [...four('ui_level'), ['ui_reward_4', 'รับรางวัล 4']], now: 'ui_reward_4' },
    { id: 'ui_reward', name: 'รับรางวัล', when: 'รับของจากเช็คชื่อ ภารกิจ จดหมาย สมุดฮีโร่ และดันเจี้ยน', opts: four('ui_reward'), now: 'ui_reward_4' },
    { id: 'ui_win', name: 'สำเร็จ', when: 'ตีบวกรูนติด อัพดาว ใส่รูน ชนะอารีน่า จบรอบบอสโลก', opts: four('ui_win'), now: 'ui_win_2' },
    { id: 'ui_fail', name: 'ไม่สำเร็จ', when: 'ตีบวกรูนไม่ติด แพ้อารีน่า', opts: four('ui_fail'), now: 'ui_fail_3' },
  ] },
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
