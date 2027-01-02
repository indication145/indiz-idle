// ระบบเกมล้วน ไม่ยุ่งกับหน้าจอ: ปรับตัวเลขสมดุลได้ที่ DATA ด้านล่าง
(function (root) {
'use strict';

const DATA = {
  // เซิร์ฟเวอร์เกม: ข้อมูลแยกขาดจากกัน (ตาราง schema <db> ฟังก์ชัน <db>_* ใน Supabase เดียวกัน)  id ผูกกับเซฟในเครื่อง ห้ามเปลี่ยนหรือสลับ  เพิ่มเซิร์ฟเวอร์ต่อท้ายเท่านั้น
  // dev = เซิร์ฟเวอร์ทดสอบ ผู้เล่นทั่วไปไม่เห็น (ผู้ใช้กำหนด 2027-01-01) ทีมงานเปิดด้วย ?dev=1  ตัวกันจริงคือรายชื่อใน supabase/dev.sql
  servers: [{ id: 1, db: 'indiz', name: 'เซิร์ฟเวอร์ทดสอบ', dev: true }, { id: 2, db: 'indiz2', name: 'เซิร์ฟเวอร์ CBT' }],
  // สกิลอัลติประกอบจาก do: รายชื่อผลใน EFFECT (อยู่ใต้ DATA) ค่าของแต่ละผลเขียนไว้ในสกิลตรงๆ วิธีเขียนทั้งหมดดูที่ EFFECT และ PASSIVE
  // kind = สีเอฟเฟกต์ (fire water moon leaf), shot = วินาทีที่กระสุนบินถึงเป้า (ตัวตีไกล), look = ภาพเอฟเฟกต์ใน view.js (slash wave meteor rain vines bloom dance firework song eclipse quake moonbeam claw inferno starbow dawn serpent axes anchor starfall prism lion)
  // rare = ความหายาก (N R SR SSR) มีผลกับอัตราออกของกาชาเท่านั้น
  // awake = ค่าที่เปลี่ยนเมื่อฮีโร่ถึงดาวแดง (สกิลอเวค) ทับค่าเดิมของสกิลนั้น รวมทั้งชื่อท่า (ไอคอนคือ skills/<id>_<ท่า>_red.png)
  // skills: normal = โจมตีปกติ, passive = ทำงานเอง, ult = อัลติ (รอ cd วินาที) ไอคอนคือ assets/skills/<id>_<ชนิด>.png
  // สกิลแรงขึ้นตามดาว: ดาวม่วงและดาวแดงดวงที่ at[สกิล] (ผู้ใช้กำหนด 2026-12-26)  up = ค่าใน keys แรงขึ้นกี่ส่วน (คูณทับค่าอเวคด้วย)
  // ดาวแดงให้คุณสมบัติพิเศษตามสาย: ค่าใน normal บวกเข้าโจมตีปกติ (multi = โอกาสตีซ้ำ, crit = โอกาสคริ, weak = ทำให้เป้าตีเบาลง)  ค่าใน ult เป็นผลเสริมหลังอัลติ (do ใช้ชื่อใน EFFECT, refund = ลดคูลดาวน์รอบถัดไป)
  skillUp: {
    at: { normal: 2, passive: 4, ult: 6 },
    keys: { normal: ['mul'], passive: ['mul', 'critMul', 'execMul', 'counterMul', 'haste', 'guard', 'lowGuard', 'vuln', 'weak', 'healLow', 'allyUlt', 'waveShield', 'rise'], ult: ['mul', 'heal', 'regen', 'shield', 'revive', 'buff', 'vuln', 'weak'] },
    purple: { normal: { up: .1 }, passive: { up: .1 }, ult: { up: .1 } },
    red: {
      passive: { up: .2 },
      normal: {
        attack:  { text: 'มีโอกาส 15% ตีซ้ำทันที', multi: .15 },
        defense: { text: 'ศัตรูที่โดนตีโจมตีเบาลง 10% นาน 3 วินาที', weak: .1, weakT: 3 },
        hybrid:  { text: 'โอกาสคริติคอลเพิ่ม 10%', crit: .1 },
        support: { text: 'ตีโดนแล้วรักษาคนที่เจ็บหนักสุดเพิ่มอีก 2%', healLow: .02 },
      },
      ult: {
        attack:  { text: 'ศัตรูทุกตัวเจ็บเพิ่ม 15% นาน 5 วินาที', do: ['debuff'], vuln: .15, vulnT: 5 },
        defense: { text: 'ทั้งทีมได้โล่ 12% ของชีวิต นาน 5 วินาที', do: ['shield'], shield: .12, shieldT: 5 },
        hybrid:  { text: 'ลดคูลดาวน์อัลติครั้งถัดไป 20%', refund: .2 },
        support: { text: 'ทั้งทีมโจมตีแรงขึ้นอีก 15% นาน 6 วินาที', do: ['buff'], buff: .15, buffT: 6 },
      },
    },
  },
  // ทีมลงสนาม: จุดยืนเรียงจากหน้าสุดไปหลังสุด จำนวนจุด = จำนวนคนในทีม
  slots: [{ x: 172, y: 10 }, { x: 128, y: 0 }, { x: 88, y: -8 }, { x: 46, y: 6 }], allySlot: { x: 66, y: 16 }, // allySlot = จุดยืนของฮีโร่ที่ยืมเพื่อนมา (ตัวที่ 5)
  // สายฮีโร่: สายป้องกันยืนหน้าสุดและโดนตีก่อน (แผนฮีโร่ 13 ตัวอยู่ใน ROADMAP.md)
  classes: {
    attack:  { name: 'โจมตี', text: 'เน้นทำดาเมจ' },
    defense: { name: 'ป้องกัน', text: 'ชีวิตสูง ยืนรับแทนเพื่อน' },
    hybrid:  { name: 'ผสม', text: 'เน้นคริติคอล' },
    support: { name: 'สนับสนุน', text: 'รักษาและคุ้มกันทีม' },
  },
  heroes: {
    suriyan:   { name: 'เฮลิออส', rare: 'SSR', cls: 'attack',   role: 'นักดาบใหญ่', element: 'ธาตุไฟ', kind: 'fire',     atk: 12, hp: 150, every: 1.25, melee: true,  reach: 54,  cd: 9, skills: {
      normal:  { name: 'ฟันเพลิง', text: 'ฟันศัตรูตัวหน้าสุด แรง 1 เท่า', awake: { name: 'เพลิงผ่าตะวัน', text: 'เปลวไฟลามใส่ตัวอื่น 40%', splash: .4 } },
      passive: { name: 'ใจตะวัน', text: 'โจมตีปกติทุกครั้งที่ 4 แรงเป็น 2 เท่า', every: 4, mul: 2, look: 'slash', awake: { name: 'หัวใจสุริยะ', text: 'ทุกครั้งที่ 3 แรงเป็น 2.5 เท่า', every: 3, mul: 2.5 } },
      ult:     { name: 'ดาบตะวัน', text: 'ฟันศัตรูทุกตัว แรง 4.5 เท่า', do: ['hitAll'], look: 'slash', mul: 4.5, awake: { name: 'ดาบพิพากษาตะวัน', text: 'แรงเป็น 6.5 เท่า', mul: 6.5 } },
    } },
    tharawadi: { name: 'แอมฟิไทรต์', rare: 'SSR', cls: 'defense', role: 'นักหอก',     element: 'ธาตุน้ำ', kind: 'water',    atk: 9,  hp: 210, every: 1.35, melee: true,  reach: 88, cd: 12, skills: {
      normal:  { name: 'แทงวารี', text: 'แทงศัตรูตัวหน้าสุดจากระยะไกลกว่าดาบ แรง 1 เท่า', awake: { name: 'ตรีศูลทะลวงคลื่น', text: 'แทงทะลุใส่ตัวอื่น 50%', splash: .5 } },
      passive: { name: 'โล่สมุทร', text: 'ขณะแอมฟิไทรต์ยังยืนอยู่ ทั้งทีมเจ็บน้อยลง 10%', guard: .1, awake: { name: 'เกราะราชินีสมุทร', text: 'ทั้งทีมเจ็บน้อยลง 20%', guard: .2 } },
      ult:     { name: 'คลื่นสมุทร', text: 'รักษาทีม 25% และตีทุกตัว แรง 2 เท่า', do: ['hitAll', 'heal'], look: 'wave', mul: 2, heal: .25, awake: { name: 'มหาคลื่นตรีศูล', text: 'รักษา 40% และแรง 3.5 เท่า', mul: 3.5, heal: .4 } },
    } },
    chandra:   { name: 'เฮคาตี', rare: 'SR', cls: 'attack',  role: 'จอมเวท',     element: 'ธาตุจันทร์', kind: 'moon', shot: .38, atk: 13, hp: 95,  every: 1.9,  melee: false, cd: 13, skills: {
      normal:  { name: 'ลูกแก้วจันทร์', text: 'ยิงศัตรูตัวหน้าสุด แรง 1 เท่า และกระจายใส่ตัวอื่น 40%', splash: .4, awake: { name: 'แก้วจันทร์โลหิต', text: 'กระจายใส่ตัวอื่น 65%', splash: .65 } },
      passive: { name: 'จันทร์นำทาง', text: 'โจมตีปกติโดนเป้า ลดคูลดาวน์อัลติของตัวเอง 0.6 วินาที', haste: .6, awake: { name: 'จันทร์เร่งกาล', text: 'ลดคูลดาวน์ 1 วินาที', haste: 1 } },
      ult:     { name: 'ฝนดาวตก', text: 'ดาวตก 4 ลูก ลูกละ 1.4 เท่าใส่ทุกตัว', do: ['hitAll'], look: 'meteor', at: .45, gap: .22, n: 4, mul: 1.4, awake: { name: 'อุกกาบาตล้างโลก', text: 'ดาวตก 6 ลูก ลูกละ 1.5 เท่า', n: 6, mul: 1.5 } },
    } },
    circe:     { name: 'เซอร์ซี', rare: 'SSR', cls: 'attack', role: 'แม่มดสุริยะ', element: 'ธาตุไฟ', kind: 'fire', shot: .38, atk: 14, hp: 100, every: 1.7, melee: false, cd: 12, skills: {
      normal:  { name: 'ผลึกเพลิงเวท', text: 'ยิงศัตรูตัวหน้าสุด แรง 1 เท่า และกระจายใส่ตัวอื่น 40%', splash: .4, awake: { name: 'ผลึกสุริยะแตกดับ', text: 'กระจายใส่ตัวอื่น 70%', splash: .7 } },
      passive: { name: 'คำสาปเซอร์ซี', text: 'ตีโดนมีโอกาส 25% สาปเป้าให้เจ็บเพิ่ม 12% นาน 4 วินาที', odds: .25, vuln: .12, vulnT: 4, awake: { name: 'คัมภีร์สาปสุริยัน', text: 'โอกาส 40% เจ็บเพิ่ม 20%', odds: .4, vuln: .2 } },
      ult:     { name: 'วงเวทเพลิง', text: 'เผาศัตรูทุกตัว แรง 4 เท่า และทุกตัวโจมตีเบาลง 20% นาน 5 วินาที', do: ['hitAll', 'debuff'], look: 'inferno', mul: 4, weak: .2, weakT: 5, awake: { name: 'ฟีนิกซ์สุริยเทวี', text: 'แรงเป็น 6 เท่า โจมตีเบาลง 30%', mul: 6, weak: .3 } },
    } },
    phana:     { name: 'แอ็กทีออน', rare: 'SR', cls: 'hybrid',   role: 'นักธนูไพร',  element: 'ธาตุไม้', kind: 'leaf', shot: .22,    atk: 7.2, hp: 105, every: .85, melee: false, cd: 10, skills: {
      normal:  { name: 'ศรใบไม้', text: 'ยิงธนูเร็วใส่ศัตรูตัวหน้าสุด แรง 1 เท่า', awake: { name: 'ศรพายุไพร', text: 'แรงเป็น 1.35 เท่า', mul: 1.35 } },
      passive: { name: 'ตาเหยี่ยว', text: 'ธนูปกติมีโอกาส 22% ติดคริติคอล แรง 2.4 เท่า', crit: .22, critMul: 2.4, awake: { name: 'เนตรพญาเหยี่ยว', text: 'โอกาส 35% แรง 2.8 เท่า', crit: .35, critMul: 2.8 } },
      ult:     { name: 'ห่าธนู', text: 'ยิง 8 ดอก ดอกละ 1.05 เท่า', do: ['hitRandom'], look: 'rain', at: .4, gap: .09, chance: .22, n: 8, mul: 1.05, awake: { name: 'พายุศรนายพราน', text: 'ยิง 14 ดอก ดอกละ 1.2 เท่า', n: 14, mul: 1.2 } },
    } },
    orion:     { name: 'โอไรออน', rare: 'SSR', cls: 'hybrid', role: 'นักธนูดารา', element: 'ธาตุไม้', kind: 'leaf', shot: .22, atk: 8, hp: 110, every: .85, melee: false, cd: 11, skills: {
      normal:  { name: 'ศรมรกต', text: 'ยิงธนูเร็วใส่ศัตรูตัวหน้าสุด แรง 1 เท่า', awake: { name: 'ศรมรกตสุริยัน', text: 'แรงเป็น 1.4 เท่า', mul: 1.4 } },
      passive: { name: 'เนตรนักล่า', text: 'ธนูปกติมีโอกาส 30% ติดคริติคอล แรง 2.4 เท่า และทำให้เป้าเจ็บเพิ่ม 10% นาน 4 วินาที', crit: .3, critMul: 2.4, on: 'crit', vuln: .1, vulnT: 4, awake: { name: 'เนตรเทพดารา', text: 'โอกาส 40% แรง 2.8 เท่า เป้าเจ็บเพิ่ม 16%', crit: .4, critMul: 2.8, vuln: .16 } },
      ult:     { name: 'ศรกลุ่มดาว', text: 'ยิงศรดาวทะลุศัตรูทุกตัว 3 ระลอก ระลอกละ 1.8 เท่า และทีมโจมตีแรงขึ้น 15% นาน 5 วินาที', do: ['hitAll', 'buff'], look: 'starbow', at: .4, gap: .1, chance: .25, n: 3, mul: 1.8, buff: .15, buffT: 5, awake: { name: 'ศรเทพดารา', text: 'ระลอกละ 1.9 เท่า ทีมโจมตีแรงขึ้น 25%', mul: 1.9, buff: .25 } },
    } },
    pan:       { name: 'แพน', rare: 'SR', cls: 'defense', role: 'ผู้พิทักษ์ป่า', element: 'ธาตุไม้', kind: 'leaf', atk: 8, hp: 230, every: 1.5, melee: true, reach: 60, cd: 13, skills: {
      normal:  { name: 'กระแทกโล่ไม้', text: 'กระแทกศัตรูตัวหน้าสุด แรง 1 เท่า', awake: { name: 'โล่พฤกษาคลั่ง', text: 'ฟื้นชีวิตตัวเอง 2% ทุกครั้งที่ตี', healSelf: .02 } },
      passive: { name: 'รากมั่นคง', text: 'ชีวิตต่ำกว่าครึ่ง เจ็บน้อยลง 25%', lowAt: .5, lowGuard: .25, awake: { name: 'รากนิรันดร์', text: 'ชีวิตต่ำกว่าครึ่ง เจ็บน้อยลง 40%', lowGuard: .4 } },
      ult:     { name: 'ป่าโอบล้อม', text: 'ยั่วยุ 5 วินาที และได้โล่ 30% ของชีวิตตัวเอง', do: ['taunt', 'shieldSelf'], look: 'vines', taunt: 5, shield: .3, shieldT: 5, awake: { name: 'พฤกษาโลกคุ้มภัย', text: 'ยั่วยุ 7 วินาที โล่ 50%', taunt: 7, shield: .5, shieldT: 7 } },
    } },
    chloris:   { name: 'คลอริส', rare: 'R', cls: 'support', role: 'หมอดอกไม้', element: 'ธาตุไม้', kind: 'leaf', shot: .3, atk: 8, hp: 105, every: 1.4, melee: false, cd: 12, skills: {
      normal:  { name: 'กลีบหอม', text: 'ส่งกลีบดอกไม้ใส่ศัตรูตัวหน้าสุด แรง 1 เท่า', look: 'petal', mul: 1, awake: { name: 'กลีบกุหลาบเพลิง', text: 'แรงเป็น 1.3 เท่า', mul: 1.3 } },
      passive: { name: 'ละอองเกสร', text: 'ตีโดนทุกครั้งที่ 3 รักษาคนที่เจ็บหนักสุด 5%', healEvery: 3, healLow: .05, awake: { name: 'เกสรทิพย์', text: 'รักษา 9%', healLow: .09 } },
      ult:     { name: 'สวนคลอริส', text: 'รักษาทั้งทีม 22%', do: ['heal'], look: 'bloom', need: .75, heal: .22, awake: { name: 'มหาอุทยานบุปผา', text: 'รักษา 35% และรักษาต่ออีกวินาทีละ 2% นาน 5 วินาที', do: ['heal', 'regen'], heal: .35, regen: .02, regenT: 5 } },
    } },
    triton:    { name: 'ไทรทัน', rare: 'N', cls: 'attack', role: 'นักดาบคู่', element: 'ธาตุน้ำ', kind: 'water', atk: 8, hp: 125, every: .95, melee: true, reach: 54, cd: 8, skills: {
      normal:  { name: 'ดาบสายธาร', text: 'ฟันศัตรูตัวหน้าสุด แรง 1 เท่า', mul: 1, awake: { name: 'ดาบกระแสคลั่ง', text: 'แรงเป็น 1.3 เท่า', mul: 1.3 } },
      passive: { name: 'กระแสสังหาร', text: 'ศัตรูที่ชีวิตต่ำกว่า 30% โดนแรงขึ้น 1.5 เท่า', execAt: .3, execMul: 1.5, awake: { name: 'คลื่นประหาร', text: 'ชีวิตต่ำกว่า 40% โดนแรงขึ้น 2 เท่า', execAt: .4, execMul: 2 } },
      ult:     { name: 'ระบำคู่วารี', text: 'ฟันศัตรูตัวหน้าสุด 6 ครั้ง ครั้งละ 1 เท่า', do: ['hitFront'], look: 'dance', n: 6, mul: 1, awake: { name: 'ระบำวังวนพิฆาต', text: 'ฟัน 9 ครั้ง', n: 9 } },
    } },
    hestia:    { name: 'เฮสเทีย', rare: 'N', cls: 'hybrid', role: 'นักปรุงระเบิด', element: 'ธาตุไฟ', kind: 'fire', shot: .38, atk: 9, hp: 100, every: 1.3, melee: false, cd: 11, skills: {
      normal:  { name: 'ขวดเพลิง', text: 'ขว้างขวดใส่ศัตรูตัวหน้าสุด แรง 1 เท่า และกระจายใส่ตัวอื่น 30%', look: 'flask', splash: .3, awake: { name: 'ขวดเพลิงนรก', text: 'กระจาย 55%', splash: .55 } },
      passive: { name: 'ควันแสบตา', text: 'โดนเป้ามีโอกาส 20% ทำให้เป้าโจมตีเบาลง 15% นาน 4 วินาที', odds: .2, weak: .15, weakT: 4, awake: { name: 'หมอกพิษโลหิต', text: 'โอกาส 35% เบาลง 25%', odds: .35, weak: .25 } },
      ult:     { name: 'ดอกไม้ไฟ', text: 'ตีศัตรูทุกตัว แรง 2 เท่า และทุกตัวเจ็บเพิ่ม 10% นาน 5 วินาที', do: ['hitAll', 'debuff'], look: 'firework', n: 1, mul: 2, vuln: .1, vulnT: 5, awake: { name: 'มหาดอกไม้เพลิง', text: 'แรงเป็น 3 เท่า เจ็บเพิ่ม 18%', mul: 3, vuln: .18 } },
    } },
    thetis:    { name: 'เธทิส', rare: 'SR', cls: 'support', role: 'นักพิณมุก', element: 'ธาตุน้ำ', kind: 'water', shot: .38, atk: 10, hp: 120, every: 1.5, melee: false, cd: 13, skills: {
      normal:  { name: 'คลื่นเสียงมุก', text: 'ดีดพิณใส่ศัตรูตัวหน้าสุด แรง 1 เท่า', look: 'note', awake: { name: 'คลื่นเสียงมุกทอง', text: 'กระจายใส่ตัวอื่น 40%', splash: .4 } },
      passive: { name: 'ฟองมุก', text: 'เริ่มคลื่นศัตรูใหม่ ทั้งทีมได้โล่ 6% ของชีวิต', waveShield: .06, awake: { name: 'ฟองมุกศักดิ์สิทธิ์', text: 'โล่ 12%', waveShield: .12 } },
      ult:     { name: 'เพลงสมุทร', text: 'ทั้งทีมได้โล่ 22% ของชีวิต นาน 6 วินาที', do: ['shield'], look: 'song', shield: .22, shieldT: 6, awake: { name: 'มหาบรรเลงสมุทร', text: 'โล่ 35%', shield: .35 } },
    } },
    nyx:       { name: 'นิกซ์', rare: 'SR', cls: 'hybrid', role: 'นักเคียว', element: 'ธาตุจันทร์', kind: 'moon', atk: 9, hp: 125, every: 1.1, melee: true, reach: 66, cd: 11, skills: {
      normal:  { name: 'เคียวเงา', text: 'เกี่ยวศัตรูตัวหน้าสุด แรง 1 เท่า', mul: 1, awake: { name: 'เคียวรัตติกาล', text: 'แรงเป็น 1.3 เท่า', mul: 1.3 } },
      passive: { name: 'ตรานิกซ์', text: 'โอกาส 20% ติดคริติคอล แรง 2.4 เท่า คริแล้วเป้าเจ็บเพิ่ม 12% นาน 4 วินาที', crit: .2, critMul: 2.4, on: 'crit', vuln: .12, vulnT: 4, awake: { name: 'ตราอเวจี', text: 'โอกาส 35% เจ็บเพิ่ม 20%', crit: .35, vuln: .2 } },
      ult:     { name: 'คืนเดือนดับ', text: 'ฟันศัตรูตัวหน้าสุด แรง 4 เท่า และทั้งทีมโจมตี +20% นาน 6 วินาที', do: ['hitFront', 'buff'], look: 'eclipse', mul: 4, buff: .2, buffT: 6, awake: { name: 'ราตรีกลืนตะวัน', text: 'แรงเป็น 6 เท่า โจมตี +35%', mul: 6, buff: .35 } },
    } },
    hephaestus: { name: 'เฮเฟสตัส', rare: 'R', cls: 'defense', role: 'อัศวินค้อน', element: 'ธาตุไฟ', kind: 'fire', atk: 9, hp: 225, every: 1.6, melee: true, reach: 60, cd: 12, skills: {
      normal:  { name: 'ค้อนลาวา', text: 'ทุบศัตรูตัวหน้าสุด แรง 1 เท่า', awake: { name: 'ค้อนเพลิงเทพ', text: 'ลาวาลามใส่ตัวอื่น 40%', splash: .4 } },
      passive: { name: 'เกราะระอุ', text: 'โดนตีมีโอกาส 25% สวนกลับ แรง 1.2 เท่า', counter: .25, counterMul: 1.2, awake: { name: 'เกราะแกนภูเขาไฟ', text: 'โอกาส 40% แรง 1.6 เท่า', counter: .4, counterMul: 1.6 } },
      ult:     { name: 'ภูผาเพลิง', text: 'ตีศัตรูทุกตัว แรง 2.5 เท่า และยั่วยุ 4 วินาที', do: ['hitAll', 'taunt'], look: 'quake', mul: 2.5, taunt: 4, awake: { name: 'ค้อนถล่มภูผา', text: 'แรงเป็น 3.5 เท่า ยั่วยุ 6 วินาที', mul: 3.5, taunt: 6 } },
    } },
    selene:    { name: 'เซเลเน่', rare: 'SSR', cls: 'support', role: 'นักบวชจันทร์', element: 'ธาตุจันทร์', kind: 'moon', shot: .38, atk: 12, hp: 115, every: 1.6, melee: false, cd: 16, skills: {
      normal:  { name: 'แสงเพ็ญ', text: 'ส่งแสงจันทร์ใส่ศัตรูตัวหน้าสุด แรง 1 เท่า', awake: { name: 'แสงเพ็ญทอง', text: 'ทุกครั้งที่ตีโดน ฟื้นชีวิตคนที่เจ็บหนักสุด 2%', healLow: .02 } },
      passive: { name: 'พรแห่งจันทร์', text: 'เพื่อนใช้อัลติ จะรักษาคนที่เจ็บหนักสุด 6%', allyUlt: .06, awake: { name: 'พรจันทราเทวี', text: 'รักษา 10%', allyUlt: .1 } },
      ult:     { name: 'คืนชีพใต้แสงจันทร์', text: 'ชุบเพื่อนที่ล้ม 1 คน ด้วยชีวิต 40% และรักษาทั้งทีม 20%', do: ['revive', 'heal'], look: 'moonbeam', need: .6, revive: .4, reviveN: 1, heal: .2, awake: { name: 'ปีกจันทราคืนชีพ', text: 'ชุบทุกคนที่ล้ม และรักษา 35%', reviveN: 9, heal: .35 } },
    } },
    lycaon:    { name: 'ไลคาออน', rare: 'SSR', cls: 'hybrid', role: 'นักสู้กรงเล็บ', element: 'ธาตุจันทร์', kind: 'moon', atk: 9, hp: 145, every: .95, melee: true, reach: 50, cd: 10, skills: {
      normal:  { name: 'กรงเล็บจันทร์', text: 'ข่วนศัตรูตัวหน้าสุด แรง 1 เท่า ฟื้นชีวิตตัวเอง 1% ทุกครั้งที่ตี', mul: 1, healSelf: .01, awake: { name: 'กรงเล็บจันทร์เลือด', text: 'ฟื้นชีวิตตัวเอง 2% ทุกครั้งที่ตี', healSelf: .02 } },
      passive: { name: 'สัญชาตญาณป่า', text: 'โอกาส 20% ติดคริติคอล แรง 2.4 เท่า และโดนตีมีโอกาส 20% สวนกลับ แรง 1 เท่า', crit: .2, critMul: 2.4, counter: .2, counterMul: 1, awake: { name: 'สัญชาตญาณราชันหมาป่า', text: 'คริติคอล 30% สวนกลับ 35%', crit: .3, counter: .35 } },
      ult:     { name: 'คลั่งใต้จันทร์เพ็ญ', text: 'ข่วนศัตรูตัวหน้าสุด 7 ครั้ง ครั้งละ 1 เท่า และศัตรูทุกตัวเจ็บเพิ่ม 10% นาน 5 วินาที', do: ['hitFront', 'debuff'], look: 'claw', n: 7, mul: 1, chance: .25, critMul: 2.4, vuln: .1, vulnT: 5, awake: { name: 'ราชันหมาป่าจันทร์เลือด', text: 'ข่วน 10 ครั้ง เจ็บเพิ่ม 18%', n: 10, vuln: .18 } },
    } },
    hypnos:    { name: 'ฮิปนอส', rare: 'N', cls: 'defense', role: 'ผู้พิทักษ์ฝัน', element: 'ธาตุจันทร์', kind: 'moon', atk: 8, hp: 215, every: 1.55, melee: true, reach: 58, cd: 12, skills: {
      normal:  { name: 'กระแทกโล่จันทร์', text: 'กระแทกศัตรูตัวหน้าสุด แรง 1 เท่า', mul: 1, awake: { name: 'โล่จันทราสะกด', text: 'แรง 1.3 เท่า', mul: 1.3 } },
      passive: { name: 'ชวนง่วง', text: 'ตีโดนมีโอกาส 25% ทำให้เป้าโจมตีเบาลง 10% นาน 4 วินาที', odds: .25, weak: .1, weakT: 4, awake: { name: 'มนตร์นิทรา', text: 'โอกาส 40% เบาลง 18%', odds: .4, weak: .18 } },
      ult:     { name: 'นิทราใต้แสงจันทร์', text: 'กล่อมศัตรูทุกตัวจนมึน 1.5 วินาที โจมตีเบาลง 20% นาน 5 วินาที และยั่วยุ 4 วินาที', do: ['taunt', 'debuff', 'stun'], look: 'moonbeam', stun: 1.5, taunt: 4, weak: .2, weakT: 5, awake: { name: 'นิทรานิรันดร์', text: 'มึน 2.2 วินาที ยั่วยุ 6 วินาที เบาลง 32%', stun: 2.2, taunt: 6, weak: .32 } },
    } },
    eos:       { name: 'อีออส', rare: 'SR', cls: 'support', role: 'เทพีรุ่งอรุณ', element: 'ธาตุไฟ', kind: 'fire', shot: .38, atk: 9, hp: 110, every: 1.45, melee: false, cd: 13, skills: {
      normal:  { name: 'แสงแรกอรุณ', text: 'ส่งแสงอรุณใส่ศัตรูตัวหน้าสุด แรง 1 เท่า', mul: 1, awake: { name: 'สุริยะแรกแย้ม', text: 'แรงเป็น 1.3 เท่า', mul: 1.3 } },
      passive: { name: 'โคมปลุกอรุณ', text: 'โจมตีปกติโดนเป้า ลดคูลดาวน์อัลติของตัวเอง 0.4 วินาที', haste: .4, awake: { name: 'โคมสุริยะนิรันดร์', text: 'ลดคูลดาวน์ 0.7 วินาที', haste: .7 } },
      ult:     { name: 'พรรุ่งอรุณ', text: 'ทั้งทีมฟื้นชีวิตวินาทีละ 3% นาน 5 วินาที และโจมตีแรงขึ้น 18% นาน 6 วินาที', do: ['regen', 'buff'], look: 'dawn', regen: .03, regenT: 5, buff: .18, buffT: 6, awake: { name: 'มหาอรุโณทัย', text: 'ฟื้นวินาทีละ 5% โจมตีแรงขึ้น 30%', regen: .05, buff: .3 } },
    } },
    proteus:   { name: 'โพรทูส', rare: 'SR', cls: 'hybrid', role: 'เทพแปลงกาย', element: 'ธาตุน้ำ', kind: 'water', atk: 8.5, hp: 135, every: 1.05, melee: true, reach: 58, cd: 11, skills: {
      normal:  { name: 'ดาบปะการัง', text: 'ฟันศัตรูตัวหน้าสุด แรง 1 เท่า', mul: 1, awake: { name: 'ดาบมังกรสมุทร', text: 'แรงเป็น 1.3 เท่า', mul: 1.3 } },
      passive: { name: 'ร่างแปรเปลี่ยน', text: 'โอกาส 18% ติดคริติคอล แรง 2.3 เท่า คริแล้วเป้าโจมตีเบาลง 12% นาน 4 วินาที', crit: .18, critMul: 2.3, on: 'crit', weak: .12, weakT: 4, awake: { name: 'ร่างมังกรบรรพกาล', text: 'โอกาส 32% เบาลง 20%', crit: .32, weak: .2 } },
      ult:     { name: 'อสรพิษวารี', text: 'งูน้ำกวาดศัตรูทุกตัว แรง 2.6 เท่า และทุกตัวโจมตีเบาลง 15% นาน 5 วินาที', do: ['hitAll', 'debuff'], look: 'serpent', chance: .18, mul: 2.6, weak: .15, weakT: 5, awake: { name: 'มังกรกลืนชล', text: 'แรงเป็น 4 เท่า โจมตีเบาลง 25%', mul: 4, weak: .25 } },
    } },
    atalanta:  { name: 'อตาลันตา', rare: 'R', cls: 'attack', role: 'นักล่าขวานคู่', element: 'ธาตุไม้', kind: 'leaf', atk: 9.5, hp: 130, every: 1, melee: true, reach: 54, cd: 10, skills: {
      normal:  { name: 'ขวานคู่ล่าไพร', text: 'จามศัตรูตัวหน้าสุด แรง 1 เท่า', awake: { name: 'ขวานทองผ่าไพร', text: 'แรงเหวี่ยงโดนตัวอื่น 35%', splash: .35 } },
      passive: { name: 'แอปเปิลทองคำ', text: 'โจมตีปกติทุกครั้งที่ 3 แรงเป็น 1.7 เท่า', every: 3, mul: 1.7, look: 'slash', awake: { name: 'พรแอปเปิลสวรรค์', text: 'ทุกครั้งที่ 3 แรงเป็น 2.3 เท่า', mul: 2.3 } },
      ult:     { name: 'พายุขวานคู่', text: 'ขว้างขวานหมุนผ่านศัตรูทุกตัว 3 รอบ รอบละ 1.1 เท่า', do: ['hitAll'], look: 'axes', at: .45, gap: .14, n: 3, mul: 1.1, awake: { name: 'พิโรธหมีทอง', text: '4 รอบ รอบละ 1.3 เท่า', n: 4, mul: 1.3 } },
    } },
    glaucus:   { name: 'กลอคัส', rare: 'R', cls: 'hybrid', role: 'นักรบสมอเรือ', element: 'ธาตุน้ำ', kind: 'water', atk: 9, hp: 140, every: 1.2, melee: true, reach: 60, cd: 11, skills: {
      normal:  { name: 'เหวี่ยงสมอ', text: 'ฟาดสมอใส่ศัตรูตัวหน้าสุด แรง 1 เท่า', awake: { name: 'สมอทองกวาดทะเล', text: 'แรงเหวี่ยงโดนตัวอื่น 35%', splash: .35 } },
      passive: { name: 'ใจชาวเล', text: 'โอกาส 18% ติดคริติคอล แรง 2.3 เท่า และเมื่อชีวิตต่ำกว่า 40% เจ็บน้อยลง 15%', crit: .18, critMul: 2.3, lowAt: .4, lowGuard: .15, awake: { name: 'หัวใจเทพสมุทร', text: 'คริติคอล 30% เจ็บน้อยลง 25%', crit: .3, lowGuard: .25 } },
      ult:     { name: 'สมอผ่าสมุทร', text: 'ทุ่มสมอยักษ์ใส่ศัตรูทุกตัว แรง 2.3 เท่า ทุกตัวโจมตีเบาลง 18% นาน 5 วินาที และตัวหน้าสุดมึน 2 วินาที', do: ['hitAll', 'debuff', 'stunFront'], look: 'anchor', stun: 2, chance: .18, mul: 2.3, weak: .18, weakT: 5, awake: { name: 'วาฬพิโรธ', text: 'แรงเป็น 3.5 เท่า โจมตีเบาลง 28% มึน 3 วินาที', stun: 3, mul: 3.5, weak: .28 } },
    } },
    asteria:   { name: 'แอสทีเรีย', rare: 'R', cls: 'support', role: 'เทพีดาวตก', element: 'ธาตุจันทร์', kind: 'moon', shot: .38, atk: 9, hp: 110, every: 1.45, melee: false, cd: 13, skills: {
      normal:  { name: 'ละอองดาว', text: 'ส่งดาวดวงเล็กใส่ศัตรูตัวหน้าสุด แรง 1 เท่า', awake: { name: 'ประกายดาราจักร', text: 'ทุกครั้งที่ตีโดน ฟื้นชีวิตคนที่เจ็บหนักสุด 1.5%', healLow: .015 } },
      passive: { name: 'เข็มทิศดวงดาว', text: 'ตีโดนมีโอกาส 30% ทำให้เป้าเจ็บเพิ่ม 10% นาน 4 วินาที', odds: .3, vuln: .1, vulnT: 4, awake: { name: 'แผนที่จักรวาล', text: 'โอกาส 45% เจ็บเพิ่ม 16%', odds: .45, vuln: .16 } },
      ult:     { name: 'ฝนดาวอธิษฐาน', text: 'ดาวตกใส่ศัตรูทุกตัว แรง 1.9 เท่า และทั้งทีมโจมตีแรงขึ้น 20% นาน 6 วินาที', do: ['hitAll', 'buff'], look: 'starfall', mul: 1.9, buff: .2, buffT: 6, awake: { name: 'ทางช้างเผือก', text: 'แรงเป็น 3 เท่า โจมตีแรงขึ้น 32%', mul: 3, buff: .32 } },
    } },
    artemis:   { name: 'อาร์เทมิส', rare: 'SSR', cls: 'attack', role: 'เทพีนักล่า', element: 'ธาตุไม้', kind: 'leaf', atk: 11, hp: 140, every: 1.05, melee: true, reach: 58, cd: 10, skills: {
      normal:  { name: 'ดาบจันทร์คู่', text: 'ฟันศัตรูตัวหน้าสุด แรง 1 เท่า มีโอกาส 25% ฟันซ้ำทันที', multi: .25, awake: { name: 'คมจันทร์มรกต', text: 'โอกาสฟันซ้ำ 45%', multi: .45 } },
      passive: { name: 'สัญชาตญาณล่า', text: 'ศัตรูที่ชีวิตต่ำกว่า 50% โดนแรงขึ้น 1.3 เท่า', execAt: .5, execMul: 1.3, awake: { name: 'ราชินีแห่งพงไพร', text: 'ชีวิตต่ำกว่า 60% โดนแรงขึ้น 1.6 เท่า', execAt: .6, execMul: 1.6 } },
      ult:     { name: 'วงดาบจันทร์', text: 'ขว้างดาบคู่โคจรตัดศัตรูทุกตัว 2 รอบ รอบละ 2.1 เท่า', do: ['hitAll'], look: 'crescent', at: .5, gap: .25, n: 2, mul: 2.1, awake: { name: 'กวางเทพล่าจันทร์', text: 'ตี 3 ครั้ง ครั้งละ 2.1 เท่า', n: 3 } },
    } },
    achilles:  { name: 'อคิลลีส', rare: 'SSR', cls: 'attack', role: 'วีรบุรุษโล่สมุทร', element: 'ธาตุน้ำ', kind: 'water', atk: 11, hp: 150, every: 1.15, melee: true, reach: 80, cd: 10, skills: {
      normal:  { name: 'หอกเพลีออน', text: 'แทงศัตรูตัวหน้าสุด แรง 1 เท่า', awake: { name: 'หอกผลึกสมุทร', text: 'แทงทะลุโดนตัวอื่น 45%', splash: .45 } },
      passive: { name: 'กายาอมตะ', text: 'ตีโดนแล้วลดคูลดาวน์อัลติ 0.2 วินาที และเมื่อชีวิตต่ำกว่า 50% เจ็บน้อยลง 20%', haste: .2, lowAt: .5, lowGuard: .2, awake: { name: 'ส้นเท้าปีกทอง', text: 'ลดคูลดาวน์ 0.4 วินาที เจ็บน้อยลง 35%', haste: .4, lowGuard: .35 } },
      ult:     { name: 'โล่ทลายคลื่น', text: 'พุ่งโล่ชนแล้วแทงหอกทะลุศัตรูทุกตัว 2 ครั้ง ครั้งละ 1.7 เท่า และได้โล่ 15% ของชีวิตตัวเอง นาน 5 วินาที', do: ['hitAll', 'shieldSelf'], look: 'aegis', at: .5, gap: .3, n: 2, mul: 1.7, shield: .15, shieldT: 5, awake: { name: 'อาชาคลื่นพิฆาต', text: 'แรงครั้งละ 2.6 เท่า โล่ 25%', mul: 2.6, shield: .25 } },
    } },
    prometheus: { name: 'โพรมีธีอุส', rare: 'SR', cls: 'defense', role: 'ผู้พิทักษ์คบเพลิง', element: 'ธาตุไฟ', kind: 'fire', atk: 8.5, hp: 225, every: 1.5, melee: true, reach: 62, cd: 13, skills: {
      normal:  { name: 'คบเพลิงพิทักษ์', text: 'ฟาดคบเพลิงใส่ศัตรูตัวหน้าสุด แรง 1 เท่า', mul: 1, awake: { name: 'เพลิงแห่งไททัน', text: 'แรงเป็น 1.3 เท่า ไฟลามใส่ตัวอื่น 25%', mul: 1.3, splash: .25 } },
      passive: { name: 'ผู้มอบไฟ', text: 'ขณะโพรมีธีอุสยังยืนอยู่ ทั้งทีมเจ็บน้อยลง 6%', guard: .06, awake: { name: 'เพลิงคุ้มมวลมนุษย์', text: 'ทั้งทีมเจ็บน้อยลง 10%', guard: .1 } },
      ult:     { name: 'โซ่ตรวนเพลิง', text: 'โซ่มัดศัตรูทุกตัว แรง 1.5 เท่า และมึน 1.5 วินาที ยั่วยุ 4 วินาที และทั้งทีมได้โล่ 10% ของชีวิต นาน 5 วินาที', do: ['hitAll', 'taunt', 'shield', 'stun'], look: 'shackle', stun: 1.5, mul: 1.5, taunt: 4, shield: .1, shieldT: 5, awake: { name: 'อินทรีปลดโซ่', text: 'แรงเป็น 2.5 เท่า มึน 2.2 วินาที ยั่วยุ 6 วินาที โล่ 18%', stun: 2.2, mul: 2.5, taunt: 6, shield: .18 } },
    } },
    medea:     { name: 'เมเดีย', rare: 'SR', cls: 'hybrid', role: 'แม่มดแห่งคอลคิส', element: 'ธาตุไฟ', kind: 'fire', shot: .38, atk: 10, hp: 120, every: 1.35, melee: false, cd: 12, skills: {
      normal:  { name: 'อักขระเพลิง', text: 'ส่งอักขระไฟใส่ศัตรูตัวหน้าสุด แรง 1 เท่า', mul: 1, awake: { name: 'อักขระมังกร', text: 'แรงเป็น 1.2 เท่า ไฟลามใส่ตัวอื่น 25%', mul: 1.2, splash: .25 } },
      passive: { name: 'หม้อปรุงยาชุบวัย', text: 'ตีโดนทุกครั้งที่ 4 รักษาคนที่เจ็บหนักสุด 3% และมีโอกาส 20% สาปเป้าให้เจ็บเพิ่ม 8% นาน 4 วินาที', healEvery: 4, healLow: .03, odds: .2, vuln: .08, vulnT: 4, awake: { name: 'คำสาปขนแกะทองคำ', text: 'รักษา 5% โอกาสสาป 35% เจ็บเพิ่ม 14%', healLow: .05, odds: .35, vuln: .14 } },
      ult:     { name: 'คัมภีร์เผาผลาญ', text: 'หน้าคัมภีร์ล้อมเผาศัตรูทุกตัว แรง 2.4 เท่า และทั้งทีมฟื้นชีวิตวินาทีละ 2% นาน 5 วินาที', do: ['hitAll', 'regen'], look: 'grimoire', mul: 2.4, regen: .02, regenT: 5, awake: { name: 'มังกรรัดเพลิง', text: 'แรงเป็น 3.6 เท่า ฟื้นวินาทีละ 3.5%', mul: 3.6, regen: .035 } },
    } },
    dionysus:  { name: 'ไดโอนีซุส', rare: 'SR', cls: 'support', role: 'เทพแห่งเถาองุ่น', element: 'ธาตุไม้', kind: 'leaf', shot: .34, atk: 9, hp: 120, every: 1.45, melee: false, cd: 13, skills: {
      normal:  { name: 'สาดน้ำองุ่น', text: 'สาดน้ำองุ่นใส่ศัตรูตัวหน้าสุด แรง 1 เท่า กระเซ็นใส่ตัวอื่น 20%', mul: 1, splash: .2, awake: { name: 'คลื่นองุ่นทิพย์', text: 'แรงเป็น 1.2 เท่า กระเซ็น 45%', mul: 1.2, splash: .45 } },
      passive: { name: 'งานเลี้ยงไม่เลิกรา', text: 'เพื่อนใช้อัลติ จะรักษาคนที่เจ็บหนักสุด 4% และตีโดนมีโอกาส 20% ทำให้เป้าโจมตีเบาลง 8% นาน 4 วินาที', allyUlt: .04, odds: .2, weak: .08, weakT: 4, awake: { name: 'เทศกาลนิรันดร์', text: 'รักษา 7% โอกาส 35% โจมตีเบาลง 14%', allyUlt: .07, odds: .35, weak: .14 } },
      ult:     { name: 'จอกทองรื่นเริง', text: 'รักษาทั้งทีม 16% และทำให้ศัตรูทุกตัวโจมตีเบาลง 18% นาน 5 วินาที', do: ['heal', 'debuff'], look: 'revel', need: .8, heal: .16, weak: .18, weakT: 5, awake: { name: 'เสือดาวล้อมทีม', text: 'รักษา 26% โจมตีเบาลง 30%', heal: .26, weak: .3 } },
    } },
    atlas:     { name: 'แอตลาส', rare: 'SR', cls: 'defense', role: 'ผู้แบกท้องฟ้า', element: 'ธาตุจันทร์', kind: 'moon', atk: 8, hp: 230, every: 1.55, melee: true, reach: 62, cd: 13, skills: {
      normal:  { name: 'ลูกโลกดารา', text: 'กระแทกลูกโลกใส่ศัตรูตัวหน้าสุด แรง 1 เท่า', mul: 1, awake: { name: 'แรงกดสุริยคราส', text: 'แรงเป็น 1.2 เท่า และทำให้เป้าโจมตีเบาลง 8% นาน 3 วินาที', mul: 1.2, weak: .08, weakT: 3 } },
      passive: { name: 'บ่าไททัน', text: 'เริ่มคลื่นศัตรูใหม่ ทั้งทีมได้โล่ 5% ของชีวิต และเมื่อชีวิตต่ำกว่าครึ่ง แอตลาสเจ็บน้อยลง 15%', waveShield: .05, lowAt: .5, lowGuard: .15, awake: { name: 'ไททันไร้โซ่', text: 'โล่ 9% เจ็บน้อยลง 28%', waveShield: .09, lowGuard: .28 } },
      ult:     { name: 'โดมดารา', text: 'ยั่วยุ 4 วินาที ได้โล่ 22% ของชีวิตตัวเอง และทั้งทีมฟื้นชีวิตวินาทีละ 1.5% นาน 5 วินาที', do: ['taunt', 'shieldSelf', 'regen'], look: 'firmament', taunt: 4, shield: .22, shieldT: 5, regen: .015, regenT: 5, awake: { name: 'ไททันค้ำสวรรค์', text: 'ยั่วยุ 6 วินาที โล่ 36% ฟื้นวินาทีละ 2.5%', taunt: 6, shield: .36, regen: .025 } },
    } },
    theia:     { name: 'ธีอา', rare: 'SSR', cls: 'support', role: 'เทพีประกายแสง', element: 'ธาตุไฟ', kind: 'fire', shot: .3, atk: 11, hp: 115, every: 1.5, melee: false, cd: 14, skills: {
      normal:  { name: 'ลำแสงกระจก', text: 'สะท้อนลำแสงใส่ศัตรูตัวหน้าสุด แรง 1 เท่า', mul: 1, awake: { name: 'ลำแสงเจ็ดสี', text: 'แสงกระจายใส่ตัวอื่น 30%', splash: .3 } },
      passive: { name: 'แสงแห่งมารดา', text: 'เพื่อนใช้อัลติ จะรักษาคนที่เจ็บหนักสุด 4%', allyUlt: .04, awake: { name: 'อ้อมกอดตะวัน', text: 'รักษา 7%', allyUlt: .07 } },
      ult:     { name: 'ประกายสวรรค์', text: 'รักษาทั้งทีม 18% และลดคูลดาวน์อัลติที่เหลือของเพื่อนทุกคน 25%', do: ['heal', 'rush'], look: 'prism', at: .6, heal: .18, rush: .25, awake: { name: 'มหาปริซึม', text: 'รักษา 30% ลดคูลดาวน์ที่เหลือ 35%', heal: .3, rush: .35 } },
    } },
  },
  // max = เลเวลสูงสุด มีทุกชิ้น (ผู้ใช้กำหนด 2026-12-27) เต็มแล้วทองไหลไปตีบวกและสุ่มออปชันรูน
  // สมบัติ: พาสซีฟทั้งทีม อัปด้วยทองอย่างเดียว  per = ผลต่อเลเวล, cost = ราคาเลเวลแรก, grow = ราคาคูณต่อเลเวล
  relics: {
    sword: { name: 'ดาบแก้ว',     text: 'พลังโจมตีทั้งทีม', per: .10, cost: 150, grow: 2, max: 20 },
    lotus: { name: 'โล่กลีบบัว',   text: 'พลังชีวิตทั้งทีม', per: .10, cost: 120, grow: 2, max: 20 },
    bell:  { name: 'กระดิ่งลม',    text: 'ลดคูลดาวน์อัลติ', per: .04, cost: 400, grow: 2.8, max: 12 },
    purse: { name: 'ถุงเงินนำโชค', text: 'ทองที่ได้รับ', per: .12, cost: 200, grow: 2.2, max: 15 },
    // ปลดล็อกเมื่อฮีโร่ตัวใดก็ได้ถึงเลเวล need  mul = ผลคูณทบต่อเลเวล (แรงกว่า per ที่บวกเพิ่มทีละเท่ากัน ช่วยให้ช่วงหลังไม่ตัน)
    fang:    { name: 'เขี้ยวมังกร', text: 'พลังโจมตีทั้งทีม', need: 50,   mul: 1.08, cost: 1500, grow: 1.5, max: 30 },
    phoenix: { name: 'ขนนกฟีนิกซ์',    text: 'พลังชีวิตทั้งทีม', need: 100,  mul: 1.06, cost: 3e5, grow: 1.5, max: 25 },
    hourglass: { name: 'นาฬิกานิรันดร์', text: 'ทองที่ได้รับ', need: 300, mul: 1.05, cost: 5e7, grow: 1.6, max: 15 },
    crown:   { name: 'มงกุฎอินดิซ',    text: 'โจมตีและชีวิตทั้งทีม', need: 500, mul: 1.10, cost: 5e8, grow: 1.6, max: 15 },
  },
  monsters: { lotus: 'สไลม์บัว', shroom: 'เห็ดหน้ามุ่ย', bat: 'ค้างคาวราตรี', crab: 'ปูหินแดง', slime: 'สไลม์น้ำ', wisp: 'ผีไฟฟ้า',
    stump: 'ตอไม้เฝ้าป่า', jelly: 'แมงกะพรุนเรืองแสง', skull: 'ทหารโครงกระดูก', scarab: 'ด้วงสุริยะ', cobra: 'งูเห่าทราย', urn: 'ไหผีสิง', icewolf: 'หมาป่าน้ำแข็ง', snowowl: 'นกฮูกหิมะ', yeti: 'เยติน้อย',
    salam: 'ซาลาแมนเดอร์', bird: 'นกสำริด', anvil: 'ทั่งมีชีวิต', lamb: 'แกะเมฆ', statue: 'รูปปั้นทหาร', harpy: 'ฮาร์ปี้น้อย' },
  // ธาตุ: beats = ธาตุที่ชนะ (จันทร์เป็นกลาง)  adv = ตีธาตุที่ชนะแรงกี่เท่า, weak = ตีธาตุที่แพ้ ใช้ทั้งฮีโร่ตีมอนสเตอร์และมอนสเตอร์ตีฮีโร่
  elements: { fire: { name: 'ไฟ', beats: 'leaf' }, water: { name: 'น้ำ', beats: 'fire' }, leaf: { name: 'ไม้', beats: 'water' }, moon: { name: 'จันทร์', beats: '' } },
  elemMul: { adv: 1.25, weak: .8 },
  monEl: { lotus: 'leaf', shroom: 'leaf', bat: 'moon', crab: 'fire', slime: 'water', wisp: 'fire', golem: 'leaf', reef: 'water', night: 'moon', cyclops: 'leaf', hydra: 'water', medusa: 'moon', cerberus: 'fire', kraken: 'water', ladon: 'leaf', sphinx: 'moon', typhon: 'moon', mimic: 'moon', chimera: 'fire', boreas: 'water', talos: 'fire', minotaur: 'leaf',
    stump: 'leaf', jelly: 'water', skull: 'moon', scarab: 'fire', cobra: 'leaf', urn: 'moon', icewolf: 'water', snowowl: 'moon', yeti: 'water', salam: 'fire', bird: 'fire', anvil: 'moon', lamb: 'water', statue: 'moon', harpy: 'leaf',
    boar: 'leaf', charybdis: 'water', charon: 'moon', scorpion: 'fire', griffin: 'water', bronzebull: 'fire', argus: 'leaf' },
  // โบนัสทีม: มีผลกับทุกคนที่ลงสนาม  cls = สายเดียวกัน, same = ธาตุเดียวกัน  v = [ครบ 2 คน, ครบ 3 คน, ครบ 4 คน (ถ้ามี)]  allCls/allEl = ครบทั้ง 4 แบบ
  // stat: atk โจมตี, hp ชีวิต, crit โอกาสคริ, guard เจ็บน้อยลง, cd ลดคูลดาวน์
  bonds: {
    cls: { attack: { stat: 'atk', v: [.08, .15] }, defense: { stat: 'guard', v: [.08, .15] }, hybrid: { stat: 'crit', v: [.05, .1] }, support: { stat: 'cd', v: [.08, .15] } },
    same: { stat: 'atk', v: [.05, .1, .15] }, // 2 3 4 คน (คนที่ 4 ผู้ใช้ให้เพิ่ม 2026-12-28)
    allCls: { atk: .1, hp: .1 }, allEl: { hp: .1 },
  },
  // boss = บอสใหญ่ด่าน x-10, mid = บอสกลางบทด่าน x-5 (ธาตุเดียวกับบอสใหญ่ ความยากจึงเท่าเดิม) อ่านผ่าน game.biome(ด่าน) จะได้บอสของด่านนั้นเอง
  // scenes = ฉากหลังในโซน แบ่งจำนวนด่านเท่ากัน (แสงและอากาศรายด่านอยู่ใน scene.js)
  biomes: [
    { id: 'day',   name: 'ทุ่งปรางค์ร้าง', mons: ['lotus', 'shroom', 'stump'], mid: 'boar', midName: 'หมูป่าเอรีมันทัส', boss: 'golem', bossName: 'ยักษ์ศิลาเฝ้าปรางค์', scenes: [{ id: 'meadow', name: 'ทุ่งปรางค์ร้าง' }, { id: 'forest', name: 'ป่าน้ำตกลืมเลือน' }] },
    { id: 'coast', name: 'หาดอัสดง',      mons: ['crab', 'slime', 'jelly'], mid: 'charybdis', midName: 'คาริบดิส เจ้าน้ำวน', boss: 'reef',  bossName: 'ยักษ์ปะการัง', scenes: [{ id: 'beach', name: 'หาดอัสดง' }, { id: 'village', name: 'หมู่บ้านกลางน้ำ' }] },
    { id: 'night', name: 'เมืองจันทร์ดับ', mons: ['wisp', 'bat', 'skull'], mid: 'charon', midName: 'คารอน คนแจวเรือ', boss: 'night', bossName: 'ยักษ์รัตติกาล', scenes: [{ id: 'city', name: 'เมืองจันทร์ดับ' }, { id: 'eclipse', name: 'วังจันทรคราส' }] },
    { id: 'desert', name: 'ทะเลทรายวิหารร้าง', mons: ['scarab', 'cobra', 'urn'], mid: 'scorpion', midName: 'แมงป่องสกอร์ปิออส', boss: 'chimera', bossName: 'คิเมร่า อสูรสองเศียร', scenes: [{ id: 'desert', name: 'ทะเลทรายวิหารร้าง' }, { id: 'desert', name: 'ลานเทวรูปทราย' }] },
    { id: 'snow', name: 'ยอดเขาเหมันต์', mons: ['icewolf', 'snowowl', 'yeti'], mid: 'griffin', midName: 'กริฟฟินเหมันต์', boss: 'boreas', bossName: 'โบเรอัส เทพลมหนาว', scenes: [{ id: 'snow', name: 'ยอดเขาเหมันต์' }, { id: 'snow', name: 'วิหารน้ำแข็ง' }] },
    { id: 'forge', name: 'โรงตีเหล็กลาวา', mons: ['salam', 'bird', 'anvil'], mid: 'bronzebull', midName: 'กระทิงสำริดพ่นไฟ', boss: 'talos', bossName: 'ทาลอส ยักษ์สำริด', scenes: [{ id: 'forge', name: 'โรงตีเหล็กลาวา' }, { id: 'forge', name: 'เตาหลอมทวยเทพ' }] },
    { id: 'olympus', name: 'เกาะลอยฟ้าโอลิมปัส', mons: ['lamb', 'statue', 'harpy'], mid: 'argus', midName: 'อาร์กัส ผู้พิทักษ์', boss: 'minotaur', bossName: 'มิโนทอร์ เจ้าเขาวงกต', scenes: [{ id: 'olympus', name: 'เกาะลอยฟ้า' }, { id: 'olympus', name: 'วิหารโอลิมปัส' }] },
  ],
  perBiome: 10, wavesPerStage: 3, bossEvery: 5, bossTime: 35,
  // ตัวเลขทั้งเกมโตแบบ [k, p] = (1 + n / k) ^ p อ่านผ่าน grow()  ช่วงแรกเร็วแล้วชะลอลงเอง ไม่คูณทบทุกด่านแบบเดิมที่พุ่งถึง 10^20 (ผู้ใช้ให้แก้ 2026-12-27)
  // แก้ค่ากลุ่มนี้ต้องรัน node tests/gems.js 60 60 แล้วเทียบกับ CLAUDE.md  dmgCap = ดาเมจสูงสุดต่อการตี 1 ครั้ง (ผู้ใช้กำหนด เพิ่มจาก 1e8 เมื่อ 2026-12-29)
  dmgCap: 1e9, lvUp: [40, 2.6], starMul: .3,
  redMul: { UR: 1.6, SSR: 1.35, SR: 1.1 }, // พลังโจมตีและชีวิตคูณเพิ่มเมื่อถึงดาวแดง ตามระดับ (R N = 1) ผู้ใช้กำหนดให้ SSR ดาวแดงแรงกว่าชัดเจน  อารีน่าไม่ใช้ (สมดุลอยู่ที่ arena.tune)
  // ดาวฮีโร่แบบ Knights Chronicle: ได้ตัวมาเริ่มที่เหลือง 4 ดาว สูงสุดสีละ 6 ดาว เหลือง 4-6 > ม่วง 1-6 > แดง 1-6
  // h.star ในเซฟนับ 1-15 (1 = เหลือง 4, 4 = ม่วง 1, 10 = แดง 1) อ่านผ่าน starInfo เสมอ  maxStar คำนวณให้เองด้านล่าง
  starStart: 4, starsPerTier: 6, starTiers: [{ id: 'gold', name: 'ดาวเหลือง' }, { id: 'purple', name: 'ดาวม่วง' }, { id: 'red', name: 'ดาวแดง' }],
  // ระดับที่ใช้เป็นตัวช่วยอัพดาวให้ฮีโร่ธาตุเดียวกันได้ (SSR ใช้ได้แค่กับตัวเอง)
  helper: ['N', 'R', 'SR'],
  // ราคาต่อดาวที่ 1-6 ของสีนั้น ใช้ทั้งสองอย่าง: slot = จำนวนตัวละคร (1 ตัว = 1 ช่อง ตัวเดียวกันหรือตัวช่วยก็ได้), n = หิน  seal = หินธาตุเดียวกับฮีโร่, soul = หินอเวค
  // ดาวเหลืองใช้ตัวเดียวกัน 1 ตัว ไม่ใช้หิน  แดงดวงแรกแพงเป็นพิเศษ เพราะปลดร่างแดงและสกิลอเวค
  // own = ในช่องทั้งหมด ต้องเป็นตัวซ้ำของตัวเองอย่างน้อยกี่ตัว แยกตามระดับ (ระดับที่ไม่เขียน = ไม่บังคับ)  ม่วงบังคับเฉพาะ SSR แดงบังคับทุกระดับ
  starUp: { purple: { mat: 'seal', slot: [1, 1, 2, 3, 3, 4], own: { SSR: [0, 1, 0, 1, 0, 2], UR: [0, 1, 0, 1, 0, 2] }, n: [80, 120, 180, 250, 350, 450] }, red: { mat: 'soul', slot: [9, 6, 4, 7, 5, 10], own: { N: [0, 2, 0, 2, 0, 4], R: [0, 2, 0, 2, 0, 4], SR: [0, 2, 0, 2, 0, 4], SSR: [0, 2, 0, 2, 0, 4], UR: [0, 2, 0, 2, 0, 4] }, n: [700, 350, 375, 400, 425, 450] } },
  // ย่อยตัวซ้ำ 1 ตัวได้หินกี่ก้อน: N R SR ได้หินธาตุของฮีโร่ตัวนั้น SSR ได้หินอเวค
  melt: { N: 10, R: 15, SR: 25, SSR: 50, UR: 100 },
  // รีเซ็ตดาว (ตั้งแต่เหลือง 5 ทุกระดับ): ดาวเหลืองกลับเหลือง 4 ได้ตัวซ้ำคืนครบ ม่วงขึ้นไป full = ระดับที่กลับเหลือง 4 ระดับอื่นกลับเหลือง 6 คืนตามที่ใช้จริง (h.used)  mat = สัดส่วนหินที่คืน (1 = คืนครบ 0 = ไม่คืน)
  // full = ระดับที่กลับไปดาวแรกและได้ตัวซ้ำของตัวเองคืนเป็นตัวซ้ำครบ ที่เหลือเป็นการ์ดธาตุ  ระดับอื่นกลับไปเหลืองเต็ม ตัวซ้ำของตัวเองที่ใช้หลังจากนั้นคืนเป็นตัวซ้ำเหมือนกัน (ผู้ใช้กำหนด 2026-12-30)
  // old = ราคาดาวแดงก่อน 26 ธ.ค. 2026 ใช้ประเมินฮีโร่ที่อัพไว้ก่อนเริ่มจด
  // gems = เพชรที่ต้องจ่ายถ้ารีเซ็ตตอนเป็นดาวแดง (ดาวม่วงฟรี)  gold = สัดส่วนทองที่คืนตอนรีเซ็ตเลเวล
  reset: { gems: 1000, gold: 1, mat: 1, full: ['SSR', 'UR'], old: { slot: [9, 4, 4, 5, 5, 6], n: [1400, 700, 750, 800, 850, 900] } },
  // ภูตธาตุ (เดิมชื่อการ์ดธาตุ): s.cards = จำนวนที่ใส่ช่องอัพดาวธาตุเดียวกันได้ ย่อยไม่ได้  ตัวที่ลงสนามคือ elf_<ธาตุ> ใน DATA.elves
  // กล่องในกระเป๋า เซฟ s.boxes = จำนวนที่มี  เปิดผ่าน game.openBox  ฮีโร่ประจำดันเจี้ยนพิเศษไม่อยู่ในกล่อง
  boxes: { ssr: 'กล่องสุ่ม SSR', pick: 'กล่องเลือก SSR' },
  cards: { fire: 'ภูตไฟ', water: 'ภูตน้ำ', leaf: 'ภูตไม้', moon: 'ภูตจันทร์' },
  // ตัวละครภูต: ระดับ N ดาวเหลือง 4 ตลอด มีแค่โจมตีปกติ อัปเลเวลและใส่รูนได้ ไม่ออกในกาชา
  elves: {
    fire:  { cls: 'attack', role: 'ภูตเปลวไฟ', element: 'ธาตุไฟ', shot: .3, atk: 8, hp: 100, every: 1.2, melee: false, hit: { name: 'พ่นไฟ', text: 'พ่นลูกไฟใส่ศัตรูทีละตัว' } },
    water: { cls: 'hybrid', role: 'ภูตหยดน้ำ', element: 'ธาตุน้ำ', shot: .3, atk: 7.5, hp: 115, every: 1.2, melee: false, hit: { name: 'พ่นฟองน้ำ', text: 'พ่นฟองน้ำใส่ศัตรูทีละตัว' } },
    leaf:  { cls: 'defense', role: 'ภูตเมล็ดพันธุ์', element: 'ธาตุไม้', atk: 7, hp: 190, every: 1.5, melee: true, reach: 50, hit: { name: 'พุ่งชน', text: 'กระโดดชนศัตรูทีละตัว' } },
    moon:  { cls: 'attack', role: 'ภูตราตรี', element: 'ธาตุจันทร์', shot: .3, atk: 8, hp: 100, every: 1.2, melee: false, hit: { name: 'แสงเสี้ยวจันทร์', text: 'ยิงแสงจันทร์ใส่ศัตรูทีละตัว' } },
  },
  // ฮีโร่ระดับ UR ช่วงทดสอบ (ผู้ใช้กำหนด 2026-12-30): ได้จากหน้าแอดมินเท่านั้น ไม่มีทางได้ในเกม
  // อ่านผ่าน DATA.heroes[id] ได้ แต่ไม่โผล่ตอนวน Object.keys(DATA.heroes) เหมือนภูตธาตุ จึงไม่เข้ากาชา กล่อง ดันธาตุ หอคอย คู่ซ้อม สมุด และรายชื่อฮีโร่ที่ยังไม่มี
  ur: {
    hades: { name: 'ฮาเดส', rare: 'UR', cls: 'attack', role: 'ราชาแห่งยมโลก', element: 'ธาตุจันทร์', kind: 'moon', atk: 13, hp: 165, every: 1.2, melee: true, reach: 88, cd: 10, skills: {
      normal:  { name: 'ทวนสองง่าม', text: 'แทงศัตรูตัวหน้าสุด แรง 1 เท่า ฟื้นชีวิตตัวเอง 2%', healSelf: .02, awake: { name: 'ทวนช่วงชิงวิญญาณ', text: 'แรงลามใส่ตัวอื่น 50% และฟื้นชีวิตตัวเอง 4%', splash: .5, healSelf: .04 } },
      passive: { name: 'บัญชีวิญญาณ', text: 'โจมตีปกติใส่ศัตรูที่ชีวิตต่ำกว่า 40% แรงขึ้น 60%', execAt: .4, execMul: 1.6, look: 'eclipse', awake: { name: 'ผู้พิพากษายมโลก', text: 'ทำงานเมื่อชีวิตต่ำกว่า 50% แรงขึ้น 90% และโจมตีโดนแต่ละครั้งลดคูลดาวน์อัลติ 0.4 วินาที', execAt: .5, execMul: 1.9, haste: .4 } },
      ult:     { name: 'ประตูยมโลก', text: 'มือวิญญาณฉุดศัตรูทุกตัว 2 ครั้ง ครั้งละ 1.7 เท่า ศัตรูโจมตีเบาลง 20% นาน 5 วินาที', do: ['hitAll', 'debuff'], look: 'underworld', at: .5, gap: .3, n: 2, mul: 1.7, weak: .2, weakT: 5, awake: { name: 'เซอร์เบอรัสคลั่ง', text: 'เซอร์เบอรัสพุ่งออกจากประตู งับ 3 ครั้ง ครั้งละ 1.8 เท่า ศัตรูโจมตีเบาลง 30%', n: 3, mul: 1.8, weak: .3 } } } },
  },
  mats: { fire: 'หินธาตุไฟ', water: 'หินธาตุน้ำ', leaf: 'หินธาตุไม้', moon: 'หินธาตุจันทร์', soul: 'หินอเวค' },
  costBase: 9, costGrow: [40, 5.8],
  // เพดานเลเวลตามดาว (ผู้ใช้เลือกแบบ Knights Chronicle 2026-12-27): base = เพดานของดาวเหลือง ม่วง แดง (แดง 6 ไม่มีเพดาน)
  // ถึงเพดานแล้วปลดขีดจำกัดได้ทีละ step เลเวล จ่ายทอง = gold เท่าของค่าอัป step เลเวลนั้น และหินธาตุของฮีโร่ stone ก้อนต่อทุก 100 เลเวล  ภูตธาตุปลดไม่ได้ (เป็นอาหาร)
  // max = ปลดได้ไกลสุดของแต่ละสี แต่ถ้ามีฮีโร่ในไอดีเลเวลสูงกว่านั้น ปลดตามได้ถึงเลเวลตัวที่สูงสุด (ผู้ใช้กำหนด 2026-12-28 อ่านผ่าน game.capMax)
  // แก้แล้วต้องรัน node tests/gems.js (ปิดเทียบด้วย LVCAP=0) กับ tests/red.js
  lvCap: { base: [300, 600, 1000], max: [500, 900, Infinity], step: 50, gold: 1, stone: 5 },
  // stageGrow = ด่านยากขึ้นอีก [ชีวิต, โจมตี] เฉพาะด่านเนื้อเรื่อง (ยกกำลังเพิ่ม)  ดันเจี้ยน หอคอย ดันพิเศษไม่โดน
  stageGrow: [.4, .3],
  monHp: 26, monHpGrow: [40, 6], monAtk: 5, monAtkGrow: [40, 4.7], bossHp: 9, bossAtk: 2.2,
  gold: 5, goldGrow: [40, 4.2], bossGold: 12,
  gemStage: 28, gemBoss: 180,
  // กาชาออกฮีโร่ทุกครั้ง  pity = ถ้ายังไม่ครบทุกตัว ได้ตัวใหม่แน่นอนภายในกี่ครั้ง (ครั้งแรกสุดได้ตัวใหม่เสมอ)
  // rates = โอกาสออกของแต่ละระดับ (%) รวมกันต้องได้ 100 ในระดับเดียวกันทุกตัวออกเท่ากัน  ssr = ได้ SSR แน่นอนภายในกี่ครั้ง
  resetHour: 23, // ขึ้นวันใหม่กี่โมง (เวลาไทย): รอบดันเจี้ยนและอารีน่ากลับมาเต็ม ภารกิจ เช็คอิน และสุ่มฟรีเริ่มใหม่
  news: 52, // เลขประกาศล่าสุด (ข้อความอยู่ใน newsShow ของ ui.js) เพิ่มทีละ 1 เมื่อมีประกาศใหม่ ผู้เล่นเดิมจะเห็นตอนเข้าเกมครั้งถัดไป
  // ตู้กาชา: SSR รวม 6% เท่ากันทุกตู้ N R SR ออกได้ครบทุกตู้ (ฮีโร่ประจำดันเจี้ยนพิเศษใน souls ไม่ออก)
  // ตู้เรทอัพ: ssr = SSR ที่ออกในตู้นี้เท่านั้น (รวมตัว up), up = ตัวที่ออกมากกว่าองค์อื่นในตู้ mul เท่า  id ตู้ห้ามใช้ชื่อฮีโร่ล้วน (เซฟเก่ามีค่านั้นค้างอยู่)
  // ชดเชยฮีโร่ที่ลดเป็น SR: คนที่มี had อยู่ก่อนอัปเดตรับ get 1 ตัว ครั้งเดียว  key = ช่องในเซฟ (ต้องมีใน newSave ด้วย), was = ชื่อเดิมถ้าเปลี่ยนชื่อ
  swaps: [{ key: 'swap', had: 'chandra', get: 'circe' }, { key: 'swap2', had: 'phana', get: 'orion', was: 'โอไรออน' }],
  // ฮีโร่ที่ทำเสร็จแล้วแต่ยังไม่เปิดตัว: ได้จากตู้เรทอัพที่แอดมินใส่ไว้เท่านั้น ยังไม่เข้าตู้รวม กล่อง เช็คชื่อ หอคอย คู่ซ้อม สมุด (ซ่อนด้วยวิธีเดียวกับ ur)  เข้าตู้รวมถาวร = ย้ายแถวไปไว้ใน heroes
  soon: {
    heracles:  { name: 'เฮราคลีส', rare: 'SSR', cls: 'defense', role: 'ผู้พิชิตราชสีห์', element: 'ธาตุไม้', kind: 'leaf', atk: 9, hp: 225, every: 1.5, melee: true, reach: 64, cd: 13, skills: {
      normal:  { name: 'กระบองมะกอก', text: 'ฟาดศัตรูตัวหน้าสุด แรง 1 เท่า', mul: 1, awake: { name: 'กระบองสะท้านปฐพี', text: 'แรงกระแทกกระจายใส่ตัวอื่น 40%', splash: .4 } },
      passive: { name: 'ไม่มีวันล้ม', text: 'ล้มครั้งแรกของด่าน ลุกขึ้นเองด้วยชีวิต 30%', rise: .3, awake: { name: 'วีรบุรุษอมตะ', text: 'ลุกขึ้นด้วยชีวิต 50%', rise: .5 } },
      ult:     { name: 'ราชสีห์คำราม', text: 'ตีศัตรูทุกตัว แรง 2.2 เท่า ได้โล่ 20% ของชีวิตตัวเอง นาน 5 วินาที และยั่วยุ 4 วินาที', do: ['hitAll', 'shieldSelf', 'taunt'], look: 'lion', mul: 2.2, shield: .2, shieldT: 5, taunt: 4, awake: { name: 'สิบสองภารกิจ', text: 'แรงเป็น 3.4 เท่า โล่ 30% ยั่วยุ 5 วินาที', mul: 3.4, shield: .3, taunt: 5 } },
    } },
  },
  // บนเว็บจริงรายการตู้มาจากหน้าแอดมิน แท็บตู้ (ตาราง banners > Core.setBanners) ตู้เรทอัพข้างล่างใช้เมื่อไม่มีเซิร์ฟเวอร์ และเป็นค่าเริ่มต้นของตาราง  start stop = เวลาเปิดปิด (มิลลิวินาที ไม่มี = ไม่จำกัด)
  banners: { all: { name: 'ประตูแห่งโอลิมปัส' },
    up_artemis: { name: 'เทพีล่าจันทร์', up: 'artemis', mul: 2, ssr: ['artemis', 'orion', 'selene', 'lycaon', 'suriyan'] },
    up_achilles: { name: 'วีรบุรุษแห่งทรอย', up: 'achilles', mul: 2, ssr: ['achilles', 'tharawadi', 'suriyan', 'orion', 'selene'] } },
  // ภารกิจของตู้เรทอัพ: [สุ่มตู้นั้นครบกี่ครั้ง, แจกฮีโร่ตัวเด่นของตู้กี่ตัว] รับได้ครั้งเดียวต่อตู้ ไม่แตะตัวนับการันตี (ผู้ใช้กำหนด 2026-12-31)
  mile: [[50, 1], [100, 1], [200, 2]],
  // shout = สุ่ม 10 ครั้งได้ SSR ตั้งแต่กี่ตัวจึงประกาศให้ทุกคนเห็น
  pull: { cost1: 220, cost10: 2000, pity: 5, ssr: 30, shout: 2, rates: { SSR: 6, SR: 38, R: 28, N: 28 } },
  // ดันเจี้ยนพิเศษ: ตู้ตามช่วงเวลา บอสคือฮีโร่ประจำตู้ ชนะแล้วมีโอกาสได้ตัวนั้น  ฮีโร่ในตารางนี้ไม่ออกจากกาชาทุกตู้และฮีโร่แจกฟรี
  // daily = ชนะได้วันละกี่รอบ (แพ้ไม่เสีย), days = เปิดกี่วัน, rate = โอกาสได้ฮีโร่ต่อการชนะ, pity = ได้แน่นอนภายในกี่ชนะ (ชนะครั้งแรกของตู้ได้แน่นอน), stone = หินธาตุเมื่อไม่ได้ฮีโร่, cap = ผลลดได้ไม่เกินเท่าไร
  // วันเปิดปิดบนเว็บจริงมาจากหน้าแอดมิน แท็บดันพิเศษ (ตาราง souls > Core.setSouls) เปิดซ้ำได้หลายรอบ  start กับ days ในนี้ใช้เฉพาะตอนไม่มีเซิร์ฟเวอร์  ดันใหม่ใส่ใน list แล้วขึ้นให้ตั้งวันในหน้าแอดมินเอง
  // list.<id>: start = วันเปิดของแต่ละเซิร์ฟเวอร์ { เลขเซิร์ฟเวอร์: 'ปี-เดือน-วัน' } ว่าง = ยังไม่เปิด (วันใหม่เริ่ม 23:00 ของคืนก่อนหน้า ปิดเองเมื่อครบ days), star = ดาวของบอส, duel = เลือดและพลังโจมตีบอส
  // raid = ข้อมูลบุกยึด { id ฮีโร่ในทีม, stat: atk hp ult (ดาเมจอัลติ) care (โล่และการฟื้นเลือด), v (ติดลบ = ตัวแดง), el = มีผลเฉพาะธาตุนี้ }  id ตู้ห้ามเปลี่ยน เซฟผูกไว้
  souls: { name: 'หฤโหด', lv: 400, daily: 3, days: 20, rate: .1, pity: 3, stone: 24, cap: .8,
    // ของที่บอสใส่ (ผู้ใช้กำหนด 2026-12-27): รูน 6 ดาว +15 ครบ 6 เม็ด ชุดตรงสาย ออปชันรองคิดค่าเฉลี่ย  duel ของแต่ละตู้คือพลังตัวเปล่าที่ดาวแดง 1 แล้วคูณดาวกับรูนเพิ่มใน soulGear
    gear: { star: 6, lv: 15, sets: { attack: ['rage', 'assault'], hybrid: ['rage', 'assault'], defense: ['protect', 'protect', 'life'], support: ['life', 'life', 'protect'] } }, list: {
    s_circe: { name: 'วังแม่มดสุริยะ', hero: 'circe', start: { 1: '2026-12-27', 2: '2026-12-27' }, scene: 55, mons: ['salam', 'wisp'], star: 15, duel: { hp: 1.25, atk: .75, time: Infinity /* สู้ได้ไม่จำกัดเวลา (ผู้ใช้กำหนด 2026-12-27) */ }, raid: [
      { id: 'tharawadi', stat: 'atk', el: 'water', v: .6 }, { id: 'proteus', stat: 'ult', v: .5 }, { id: 'triton', stat: 'atk', el: 'water', v: .3 },
      { id: 'thetis', stat: 'care', v: .5 }, { id: 'glaucus', stat: 'hp', el: 'water', v: .5 }, { id: 'hypnos', stat: 'hp', v: .3 }, { id: 'nyx', stat: 'atk', v: .3 },
      { id: 'orion', stat: 'atk', v: -.5 }, { id: 'atalanta', stat: 'hp', v: -.3 }] },
    // ผู้ใช้ยืนยันบุกยึดชุดนี้ 2027-01-02 วันเปิดผู้ใช้กำหนดเองในหน้าแอดมิน  เปิดได้ทั้งที่เฮราคลีสยังอยู่ใน DATA.soon
    s_heracles: { name: 'ป่าราชสีห์คลั่ง', hero: 'heracles', start: { 1: '', 2: '' }, scene: 8, mons: ['stump', 'harpy'], star: 15, duel: { hp: .8, atk: 1.3, time: Infinity }, raid: [
      { id: 'suriyan', stat: 'atk', el: 'fire', v: .6 }, { id: 'theia', stat: 'ult', v: .3 }, { id: 'medea', stat: 'ult', v: .5 }, { id: 'eos', stat: 'care', v: .5 },
      { id: 'prometheus', stat: 'hp', el: 'fire', v: .3 }, { id: 'hephaestus', stat: 'hp', el: 'fire', v: .5 }, { id: 'hestia', stat: 'atk', el: 'fire', v: .3 }, { id: 'hypnos', stat: 'hp', v: .3 },
      { id: 'artemis', stat: 'atk', v: -.5 }, { id: 'atlas', stat: 'hp', v: -.3 }] },
  } },
  // อีเวนต์จำกัดเวลา (ปีใหม่ 2027 ผู้ใช้อนุมัติกติกา 2026-12-30): ทำกิจกรรมได้พลุ (coin) เอาไปแลกของ  เปิดใหม่คราวหน้าเปลี่ยน id start และของในร้าน
  // start = วันแรกแยกตามเซิร์ฟเวอร์ เริ่ม resetHour ของคืนก่อนหน้า ('' = ปิด), days = เก็บพลุได้กี่วัน, after = ร้านเปิดต่ออีกกี่วัน
  // earn: ทำครบทุก per ครั้งได้ give ดอก ไม่เกิน max ต่อวัน (จำกัดเพราะจำนวนมอนสเตอร์ที่ฆ่าได้ต่างกันมากตามด่าน)  gift = รับได้ครั้งเดียว  ของในร้านใช้รูปแบบ gain() และห้ามแจกทอง
  fest: { id: 'ny2027', name: 'พลุฉลองปีใหม่', coin: 'พลุ', start: { 1: '2026-12-30', 2: '2026-12-30' }, days: 10, after: 3, gift: { gems: 2027, ticket: 10 },
    earn: {
      login:   { text: 'เข้าเกมกดรับ', per: 1, give: 20, max: 20 },
      kill:    { text: 'กำจัดมอนสเตอร์', per: 5, give: 1, max: 30 },
      dungeon: { text: 'ลงดันเจี้ยน', per: 1, give: 2, max: 20 },
      arena:   { text: 'สู้ในอารีน่า', per: 1, give: 4, max: 20 },
      raid:    { text: 'ตีบอสโลก', per: 1, give: 10, max: 10 },
    },
    shop: {
      frame:  { cost: 150, max: 1, get: { frame: 'ny2027' } },
      ticket: { cost: 30, max: 10, get: { ticket: 10 } },
      soul:   { cost: 40, max: 6, get: { mat: { soul: 50 } } },
      keys:   { cost: 40, max: 5, get: { key: { rune: 5 } } },
      card:   { cost: 15, max: 10, get: { card: 1 } },
      hero:   { cost: 100, max: 1, get: { hero: 'SSR' } },
    },
  },
  frames: { ny2027: { name: 'ปีใหม่ 2027', from: 'อีเวนต์ปีใหม่' } }, // กรอบรูปที่ได้มาแล้วใช้ได้ตลอด (s.frames) ภาพ ui/frames/vip_<id>.webp  id ใหม่ต้องเพิ่มใน indiz.face_frame และ .vfr ใน style.css ด้วย
  // ภารกิจรายวัน: ทำครบ n แล้วกดรับเพชร เริ่มนับใหม่ทุกวัน
  quests: {
    kill: { text: 'กำจัดมอนสเตอร์', n: 300, gems: 300 },
    ult:  { text: 'ใช้อัลติ', n: 30, gems: 300 },
    boss: { text: 'ชนะบอส (ด่านหรือดันเจี้ยน)', n: 3, gems: 350 },
    dungeon: { text: 'ลงดันเจี้ยน', n: 1, gems: 175, gold: 500 },
    arena: { text: 'สู้ในอารีน่า', n: 1, gems: 125, stone: 150 },
  },
  // ภารกิจรายสัปดาห์และรายเดือน: นับจากการเล่นจริงผ่าน count() เริ่มใหม่วันจันทร์และวันที่ 1 (เวลา resetHour)  รางวัลรูปแบบเดียวกับ gain()
  // เป้ารายสัปดาห์ตั้งไว้ราว 5 วันของคนเล่นวันละ 1 ชม. (ดันวันละ 22 รอบ อารีน่าวันละ 10) ห้ามให้ครบในวันเดียว รายเดือนราว 4 เท่า
  missions: {
    week: {
      check:   { text: 'เช็คชื่อ', n: 5, gems: 250 },
      kill:    { text: 'กำจัดมอนสเตอร์', n: 3000, gems: 250 },
      boss:    { text: 'ชนะบอส', n: 30, gems: 250 },
      dungeon: { text: 'ลงดันเจี้ยน', n: 100, gems: 250, gold: 1500 },
      arena:   { text: 'สู้ในอารีน่า', n: 50, gems: 250, stone: 500 },
      pull:    { text: 'อัญเชิญ', n: 30, gems: 250 },
    },
    month: {
      check:   { text: 'เช็คชื่อ', n: 25, gems: 500, ticket: 5 },
      kill:    { text: 'กำจัดมอนสเตอร์', n: 12000, gems: 500 },
      boss:    { text: 'ชนะบอส', n: 120, gems: 500 },
      dungeon: { text: 'ลงดันเจี้ยน', n: 400, gems: 500, gold: 5000 },
      arena:   { text: 'สู้ในอารีน่า', n: 200, gems: 500, stone: 1500 },
      pull:    { text: 'อัญเชิญ', n: 120, gems: 500, ticket: 5 },
    },
  },
  clearGift: { ticket: 10, first: 3, every: 5 }, // ผ่านด่านท้ายบทครั้งแรก รับตั๋วสุ่มจุดละ ticket ใบ: บท 1 ถึง first แล้วทุก every บท (1-10 2-10 3-10 5-10 10-10 15-10 ...) กดรับในภารกิจแท็บท้าทาย  เซฟ clearGift = คิดของไปแล้วถึงบทไหน
  starGift: [{ star: 4, gems: 100 }, { star: 10, gems: 300 }, { star: 15, gems: 1000 }], // ฮีโร่ตัวไหนถึงม่วง 1 แดง 1 แดง 6 ครั้งแรกรับเพชรขั้นละครั้ง (ทุกตัว ยกเว้นภูตธาตุ) star นับแบบในเซฟ
  lvGift: { at: [50, 150, 300], gems: 50 }, // ของเดิมที่เลิกแล้ว (2026-12-27) ใช้คิดเพชรเลเวลที่ค้างรับให้เซฟเก่าใน oldLv เท่านั้น
  // เพชรในเช็คอินและหอคอยตั้งใจให้น้อย (SSR ดาวแดงต้องช้า) เพิ่มแล้วต้องรัน tests/gems.js และ tests/red.js
  // เช็คอินรายวัน 28 วันตาม Knights Chronicle: รับวันละช่อง ขาดวันไม่เริ่มใหม่ ครบแล้ววนช่องแรก  รูปแบบของรางวัลดูที่ gain()  เปลี่ยนจำนวนวัน = ทุกคนเริ่มนับวันที่ 1 ใหม่ (checkin.r)
  checkin: [
    { gems: 500 }, { stone: 1000 }, { card: 3 }, { rune: 6 }, { gems: 500 }, { ticket: 5 }, { hero: 'SR', ticket: 5 },
    { card: 3 }, { mat: { fire: 25, water: 25, leaf: 25, moon: 25 } }, { gold: 9000 }, { gems: 1000 }, { stone: 1250 }, { mat: { soul: 50 } }, { hero: 'SSR', ticket: 10 },
    { gems: 1000 }, { card: 3 }, { mat: { fire: 25, water: 25, leaf: 25, moon: 25 } }, { gold: 12000 }, { rune: 6, runeN: 2 }, { ticket: 5 }, { hero: 'SR', ticket: 10, rune: 6, runeN: 3 },
    { mat: { soul: 50 } }, { ticket: 5 }, { rune: 6, runeN: 3 }, { card: 5 }, { stone: 1500 }, { gems: 1500 }, { hero: 'SSR', ticket: 10, rune: 6, runeN: 5, mat: { soul: 50 } },
  ],
  // หอคอย: ผ่านทีละชั้น รางวัลชั้นละครั้ง ไม่ใช้กุญแจ แพ้ลองใหม่ได้เรื่อยๆ  แต่ละชั้นคำนวณที่ towerFloor()
  // lv = ความยากเทียบเท่าด่าน, ease = ชั้นที่มีกติกาทีมยากเป็นกี่เท่าของปกติ (เพราะใช้ทีมหลักไม่ได้เต็มที่)
  // rule / prize เรียงตามเลขท้ายของชั้น 1-9 แล้ว 0  el, cls = ต้องมีธาตุหรือสายนั้นอย่างน้อย 2 คน (สลับไปทุก 10 ชั้น)  ssr = SSR ได้ไม่เกินกี่คน
  tower: {
    name: 'หอคอยโอลิมปัส', max: 200, hall: 101, // hall = ตั้งแต่ชั้นนี้เจอแต่ทีมฮีโร่ทุกชั้น (ผู้ใช้กำหนด 2026-12-30)
    lv: f => Math.round(f <= 100 ? 8 + 2.6 * f + .035 * f * f : 618 + 4.2 * (f - 100)), ease: .8, ready: 1.5, // ready = อัลติเหลืออีกกี่วินาทีตอนเริ่มสู้ (ไม่มีคลื่นมอนสเตอร์ก่อนบอส)
    rule: ['', '', 'el', '', '', 'cls', '', '', 'ssr', ''],
    // รูนของทีมฮีโร่ชั้น hall ขึ้นไป (ผู้ใช้กำหนด 2026-12-30): lv = ตั้งแต่ชั้นไหนใส่รูน [ดาว, เลขบวก] ชุดและออปชันใช้รูนแนะนำของฮีโร่ตัวนั้น (runeAdvice)  hp atk = แทนค่าใน duel ให้รวมกับผลรูนแล้วไม่ยากเกิน
    gear: { lv: [[101, 5, 9], [121, 6, 9], [141, 6, 12], [161, 6, 15]], hp: .115, atk: .36 },
    // ชั้นที่ลงท้ายด้วย 5 และ 8 คู่ต่อสู้เป็นทีมฮีโร่ของเกมเอง 4 คน ครบ 4 สาย: rare = ระดับที่ออกได้ตั้งแต่ชั้น from, star = ดาว (มีผลกับร่างและภาพเท่านั้น)
    // hp atk = เทียบกับบอสด่านเดียวกันต่อคน, gap = เว้นระหว่างอัลติของทีมนี้ (วินาที), time = เวลาสู้
    duel: { on: [5, 8], hp: .5, atk: .55, gap: 2.6, time: 45, hpBy: { defense: 1.5, support: .9, attack: .8, hybrid: .8 }, atkBy: { defense: .7, support: .6, attack: 1.25, hybrid: 1.1 },
      rare: [{ from: 1, l: ['N', 'R'], star: 2 }, { from: 21, l: ['N', 'R', 'SR'], star: 5 }, { from: 41, l: ['R', 'SR', 'SSR'], star: 8 }, { from: 61, l: ['SR', 'SSR'], star: 11 }, { from: 81, l: ['SSR'], star: 15 }] },
    prize: f => [{ gold: 300 }, { stone: 5 * (30 + f) }, { seal: 100 }, { gold: 300 }, { gems: 100 }, { rune: f < 30 ? 4 : f < 60 ? 5 : 6, runeN: 5 }, { gold: 300 }, { stone: 5 * (30 + f) }, { seal: 100 }, f % 20 ? { gems: 300, soul: 150 } : { ticket: 5, soul: 150 }][(f - 1) % 10], // runeN = รูนกี่เม็ด
  },
  // เขาวงกตรายสัปดาห์ (ผู้ใช้อนุมัติกติกา 2027-01-01 ROADMAP หัวข้อ 22)  on = เซิร์ฟเวอร์ที่เปิดให้เข้า  trial = รุ่นทดลอง: ไม่นับสิทธิ์ ไม่แจกรางวัล
  // squad = พาไปได้กี่ตัว min = อย่างน้อย  runs = รอบต่อสัปดาห์  rows = ห้องต่อชั้น (ห้องสุดท้ายบอส) cols = ทางเดินกี่แถว
  // tiers = กี่ชั้น step = ความยากของแต่ละชั้นเป็นกี่เท่าของชั้นแรก  rest = พักหลังล้มบอสประจำชั้น: คนที่ไหวฟื้น heal คนที่ล้มกลับมาด้วยเลือด rise  (floors คือระดับความยาก ไม่ใช่ชั้น)
  // lv = ความยากเป็นกี่เท่าของด่านไกลสุดที่ผ่านตอนเริ่มรอบ (ใช้เลขด่านตายตัวแล้วจำลองได้แต่ง่ายไปกับเป็นไปไม่ได้ เพราะพลังแต่ละสัปดาห์ห่างกันมาก) grow = ยากขึ้นต่อห้อง  foe = [ชีวิต, โจมตี] คูณศัตรูแต่ละแบบของห้อง (ปรับด้วย node tests/maze-balance.js)
  maze: {
    name: 'เขาวงกตไดดาลัส', on: [1, 2], need: 30, squad: 8, min: 4, runs: 3, tiers: 3, rows: 6, cols: 3, step: [1, 1.15, 1.3], rest: { heal: .4, rise: .5 },
    floors: [{ name: 'ง่าย', lv: .7 }, { name: 'ปกติ', lv: .86 }, { name: 'ยาก', lv: .97 }, { name: 'ฝันร้าย', lv: 1.02 }], grow: .04,
    // รางวัลรายสัปดาห์ (ผู้ใช้สั่งทำ 2027-01-02): แถว = ระดับ ช่อง = ล้มบอสชั้น 1 2 3  รับขั้นละครั้ง ผ่านระดับสูงกว่านับให้ระดับล่างด้วย  รวมรายระดับ [เพชร ตั๋ว หินอเวค] = 900 0 50, 1,200 3 100, 1,300 5 150, 1,600 7 200 (ผู้ใช้กำหนด)  ไม่มีทองและ SSR  แก้แล้วต้องรัน tests/red.js tests/gems.js
    prize: [
      [{ gems: 240 }, { gems: 300, mat: { soul: 20 } }, { gems: 360, mat: { soul: 30 } }],
      [{ gems: 320 }, { gems: 390, ticket: 1, mat: { soul: 40 } }, { gems: 490, ticket: 2, mat: { soul: 60 } }],
      [{ gems: 350 }, { gems: 420, ticket: 2, mat: { soul: 60 } }, { gems: 530, ticket: 3, mat: { soul: 90 } }],
      [{ gems: 420 }, { gems: 520, ticket: 3, mat: { soul: 80 } }, { gems: 660, ticket: 4, mat: { soul: 120 } }],
    ],
    foe: { fight: [2, 7], elite: [1.5, 7], boss: [2, 7] }, time: { fight: 75, boss: 60 }, mend: .35, // time = วินาทีต่อห้อง หมดเวลา = ทีมที่ลงล้มทั้งชุด  mend = คำสาปเขาวงกต ฟื้นเลือดตอนสู้ได้ผลเท่านี้ (ไม่งั้นมีหมอคนเดียวเลือดเต็มตลอด ไม่ต้องสลับตัว)
    coin: { fight: 20, elite: 35, chest: 45, pass: 10, statue: 30, curse: 60, boss: 40 }, // pass = ไม่รับพร
    spring: { heal: .4, rise: .6 }, shop: { boon: 35, potion: 25, rise: 45, heal: .3, back: .5 }, quiz: { blood: .2, pray: .2, bet: 20, win: 60, curse: .5 },
    // พรจากเทพ: v = ค่าที่ระดับ 1 2 3 (ได้ซ้ำ = ระดับเพิ่ม) พรหายากได้ทีเดียว 2 ระดับ  stat = บวกเข้าค่ารูนของทั้งทีม  ชนิดอื่นทำงานใน core.js ผ่าน game.mz
    boons: {
      bolt:  { god: 'ซุส', name: 'สายฟ้าลงทัณฑ์', icon: 'cls_hybrid', v: [1, 1.7, 2.5], text: v => `คริแล้วฟ้าผ่าศัตรูอีกตัว ${v} ของพลังโจมตี` },
      crit:  { god: 'ซุส', name: 'เนตรอัสนี', icon: 's-ruin', stat: 'crit', v: [.15, .25, .35], text: v => `โอกาสคริ +${v}` },
      wall:  { god: 'โพไซดอน', name: 'กำแพงคลื่น', icon: 's-protect', v: [.2, .32, .45], text: v => `เริ่มห้องพร้อมโล่ ${v} ของชีวิต` },
      tide:  { god: 'โพไซดอน', name: 'กระแสเมตตา', icon: 'water', stat: 'care', v: [.4, .7, 1], text: v => `แรงรักษาและโล่ +${v}` },
      rage:  { god: 'อาเรส', name: 'เลือดนักรบ', icon: 's-rage', v: [.6, 1, 1.5], text: v => `ยิ่งเลือดน้อยยิ่งตีแรง สูงสุด +${v}` },
      drain: { god: 'อาเรส', name: 'กระหายศึก', icon: 's-life', stat: 'regen', v: [.03, .05, .08], text: v => `โจมตีแล้วฟื้นชีวิต ${v}` },
      guard: { god: 'อาธีน่า', name: 'โล่อีจิส', icon: 'def', stat: 'def', v: [.25, .45, .65], text: v => `ป้องกัน +${v}` },
      riposte: { god: 'อาธีน่า', name: 'กลศึกสวนกลับ', icon: 's-revenge', stat: 'counter', v: [.25, .4, .6], text: v => `โอกาสสวนกลับ +${v}` },
      dawn:  { god: 'อพอลโล', name: 'แสงรุ่งอรุณ', icon: 'fire', v: [.12, .2, .28], text: v => `ชนะแต่ละห้อง ฟื้นเลือดทั้งทีม ${v}` },
      haste: { god: 'เฮอร์มีส', name: 'รองเท้ามีปีก', icon: 's-speed', stat: 'aspd', v: [.2, .35, .5], text: v => `ความเร็วโจมตี +${v}` },
      swift: { god: 'เฮอร์มีส', name: 'ข่าวด่วนสวรรค์', icon: 'time', stat: 'charge', v: [.3, .55, .8], text: v => `เริ่มห้อง คูลดาวน์อัลติลดลง ${v}` },
      hunt:  { god: 'อาร์เทมิส', name: 'ตรานักล่า', icon: 's-assault', stat: 'boss', v: [.3, .5, .75], text: v => `ดาเมจใส่บอส +${v}` },
      forge: { god: 'เฮเฟสตัส', name: 'คมเตาหลอม', icon: 'atk', stat: 'atk', v: [.2, .35, .5], text: v => `พลังโจมตี +${v}` },
      feast: { god: 'ดีมิเทอร์', name: 'เก็บเกี่ยว', icon: 'wood', v: [.03, .05, .08], text: v => `ศัตรูล้ม 1 ตัว ทีมฟื้นเลือด ${v}` },
      rise:  { god: 'ฮาเดส', name: 'ยังไม่ถึงคราว', icon: 's-agility', v: [.3, .5, .7], text: v => `ห้องละครั้ง คนที่จะล้มรอดด้วยชีวิต ${v}` },
      charm: { god: 'อโฟรไดที', name: 'มนตร์เสน่ห์', icon: 'hp', v: [.15, .25, .35], text: v => `ศัตรูโจมตีเบาลง ${v}` },
    },
  },
  // ภารกิจเริ่มต้น: ทำทีละข้อตามลำดับ รับเพชรครั้งเดียวต่อเซฟ  ความคืบหน้าอ่านจากเซฟที่ guideNow  tab = หน้าที่พาไป  ห้ามสลับหรือแทรกกลางหลังเปิดจริง (เซฟเก็บแค่ว่ารับไปกี่ข้อ)
  guide: [
    { id: 'pull',  text: 'เปิดตู้กาชาครั้งแรก',      n: 1,  gems: 300,  tab: 'gacha',   hint: 'ครั้งแรกได้ SSR แน่นอน' },
    { id: 'lv',    text: 'อัปฮีโร่ให้ถึงเลเวล 5',     n: 5,  gems: 300,  tab: 'heroes',  hint: 'สู้แล้วได้ทอง กดปุ่มใต้การ์ดเพื่ออัปเลเวล' },
    { id: 'stage', text: 'ชนะบอสด่าน 1-5',         n: 5,  gems: 300, ticket: 2, tab: 'battle',  hint: 'ทีมสู้เอง แตะไอคอนท่าบนการ์ดเพื่อใช้อัลติ' },
    { id: 'relic', text: 'อัปสมบัติ 1 ครั้ง',         n: 1,  gems: 300,  tab: 'relics',  hint: 'สมบัติช่วยทั้งทีม ใช้ทองอัป' },
    { id: 'pull',  text: 'อัญเชิญครบ 5 ครั้ง',       n: 5,  ticket: 5, tab: 'gacha',   hint: 'ฮีโร่ใหม่เข้าทีมให้เองถ้ายังมีที่ว่าง' },
    { id: 'stage', text: 'ผ่านด่าน 1-10',          n: 10, gems: 300, ticket: 3, tab: 'battle',  hint: 'ถ้าสู้ไม่ไหว ให้อัปเลเวลฮีโร่ก่อน' },
    { id: 'rune',  text: 'ชนะดันเจี้ยนรูนครั้งแรก',    n: 1,  gems: 500, ticket: 10, tab: 'dungeon', hint: 'เลือกดันเจี้ยนแล้วลงระดับง่าย' },
  ],
  book: { N: 50, R: 100, SR: 200, SSR: 500 }, // สมุดฮีโร่: เพชรที่ได้เมื่อมีฮีโร่ตัวนั้นครั้งแรก ตัวละครั้งเดียว (กดรับเอง)
  gemLevel: 30, // เพชรต่อเลเวลผู้เล่นที่เพิ่ม 1
  expBase: 10, expStep: 5,
  offlineCap: 8 * 3600, offlineRate: .6,
  // ร้านค้า (ราคาเป็นบาท)  once = ซื้อได้ครั้งเดียว, goldMin = ทองเท่ากับที่ทีมหาได้กี่นาที, days = จำนวนวันพรีเมียม
  shop: [
    // แพ็กเฮลิออส 2 ขั้น (ผู้ใช้กำหนด 2026-12-29): ซื้อครบแล้วใช้กับเฮลิออสได้ถึง star พอดี (3 = เหลือง 6, 10 = แดง 1) ของต้องพอตาม starUp มีเทสต์เทียบ
    // need = ผ่านด่านนี้แล้วแพ็กจึงโผล่, after = ต้องซื้อแพ็กนี้ก่อน, hero = [ตัวละคร, กี่ตัว]
    { id: 'helios1', name: 'แพ็กเริ่มต้น เฮลิออส', baht: 35, once: true, star: 3, need: 0, hero: ['suriyan', 3] },
    { id: 'helios2', name: 'แพ็กเฮลิออส ดาวแดง', baht: 199, once: true, star: 10, need: 100, after: 'helios1', hero: ['suriyan', 4], mat: { fire: 1430, soul: 700 }, card: { fire: 19 } },
    { id: 'starter', name: 'แพ็กเริ่มต้น', baht: 35, gems: 900, goldMin: 120, once: true, off: true }, // off = เลิกขายแล้ว เก็บไว้ให้คนที่จ่ายไปก่อนหน้าได้ของครบ ห้ามลบ
    { id: 'premium', name: 'พรีเมียมรายเดือน', baht: 149, gems: 600, days: 30 },
    { id: 'plus', name: 'พรีเมียม+ รายเดือน', baht: 399, gems: 1000, days: 30, plus: true }, // สิทธิ์พรีเมียมครบ + DATA.plus + ความเร็ว x3
    { id: 'gem1', name: 'เพชรกำมือ', baht: 69, gems: 700 },
    { id: 'gem2', name: 'เพชรถุงใหญ่', baht: 179, gems: 2000 },
    { id: 'gem3', name: 'เพชรหีบสมบัติ', baht: 349, gems: 4200 },
  ],
  // ของขวัญสมัครสมาชิกช่วง CBT: ให้ครั้งเดียวต่อเซฟ (gems เพชร, pack แพ็กในร้านที่แถม) จบ CBT แล้วตั้งเป็น null
  // wipe = จบ CBT แล้วล้างเซฟทุกคน ประกาศล่วงหน้าอย่างน้อยกี่วัน (ข้อความอยู่ใน wipeNote ของ ui.js)
  // reset = ค่ารีเซ็ตดาวแดงช่วง CBT (เพชร) แทน DATA.reset.gems ตั้ง cbt เป็น null แล้วกลับไปราคาปกติเอง
  cbt: { gems: 6000, pack: 'premium', wipe: 14, reset: 1 },
  // มึน (ผู้ใช้กำหนด 2026-12-28): บอสมึนแค่ส่วน boss ของเวลา หายแล้วไม่ติดซ้ำ gap วินาที กันล็อกศัตรูจนด่านง่ายเกิน บอสโลกไม่ติดเลย
  stun: { boss: .5, gap: 6 },
  // สิทธิ์ระหว่างเป็นพรีเมียม: เพชรรายวัน ทองเพิ่ม และเวลาเก็บทองออฟไลน์
  premium: { daily: 100, gold: .2, offlineCap: 12 * 3600 },
  plus: { ticket: 3, keys: 2, gold: 1, offline: 2, sweep: true }, // sweep = กวาดล้างดันเจี้ยนได้เฉพาะพรีเมียม+ (false = ทุกคน ใช้ในตัวจำลอง)  offline = ทองออฟไลน์กี่เท่า (ความเร็ว x3 ไม่มีผลตอนปิดเกม)  ที่เหลือคือสิทธิ์เพิ่มของพรีเมียม+ ต่อวัน: ตั๋วสุ่ม (กดรับพร้อมเพชร) กุญแจดันรูนและวัตถุดิบอย่างละกี่ดอก ดันทองกี่ครั้ง (รวมในยอดเต็ม)
  speed: { free: 2, plus: 3 }, // ความเร็วสูงสุด: ทุกคน / พรีเมียม+
  // รูน: ฮีโร่ตัวละ 6 ช่อง สีละ 2 (แดง=โจมตี น้ำเงิน=ป้องกัน เขียว=ชีวิต) แต่ละเม็ดมีออปชันรอง 3 อย่าง ซ้ำกันได้ (ผู้ใช้กำหนด 2026-12-29)
  // ออปชันหลัก = ดาว x main x (1 + mainLv x เลเวลตีบวก)  ออปชันรองต่อครั้ง = ดาว x per x (0.7 ถึง 1) เพิ่มสุ่ม 1 อย่างทุก subEvery เลเวล
  runes: {
    colors: {
      red:   { name: 'รูนแดง',   stat: 'atk', subs: ['atk', 'crit', 'cdmg', 'multi', 'aspd', 'boss', 'cdr'] },
      blue:  { name: 'รูนน้ำเงิน', stat: 'def', subs: ['def', 'hp', 'regen', 'counter', 'boss', 'care', 'cdr'] },
      green: { name: 'รูนเขียว',  stat: 'hp',  subs: ['hp', 'regen', 'crit', 'cdmg', 'counter', 'aspd', 'care'] },
    },
    slots: ['red', 'red', 'blue', 'blue', 'green', 'green'],
    stats: {
      // was = ค่าก่อนปรับ 2026-12-29 ใช้แปลงรูนเก่าให้แรงขึ้นตามสัดส่วน (runeUp)
      atk: { name: 'พลังโจมตี', per: .0075 }, def: { name: 'พลังป้องกัน', per: .0075 }, hp: { name: 'พลังชีวิต', per: .0075, was: .005 },
      crit: { name: 'โอกาสคริ', per: .005, was: .004 }, cdmg: { name: 'ความแรงคริ', per: .012, was: .008 }, multi: { name: 'โอกาสตีซ้ำ', per: .0045, was: .003 },
      aspd: { name: 'ความเร็วโจมตี', per: .004 }, counter: { name: 'โอกาสสวนกลับ', per: .006, was: .004 }, regen: { name: 'ฟื้นชีวิตเมื่อโจมตี', per: .0006, was: .0004 }, boss: { name: 'แรงใส่บอส', per: .009, was: .006 },
      care: { name: 'แรงรักษาและโล่', per: .009 }, cdr: { name: 'ลดคูลดาวน์', per: .003, max: .4 }, // max = รวมจากรูนทั้งตัวไม่เกินนี้
    },
    // n = จำนวนเม็ดที่ต้องใส่ให้ครบชุด ครบ 2 รอบได้ผล 2 เท่า
    sets: {
      rage:    { name: 'เกรี้ยวกราด', n: 4, stat: 'atk', v: .20, fit: 'ตัวดาเมจทุกตัว' },
      ruin:    { name: 'ทำลายล้าง',  n: 4, stat: 'cdmg', v: .40, fit: 'ตัวที่คริบ่อย ใส่คู่ชุดจู่โจม' },
      speed:   { name: 'ต่อเนื่อง',   n: 4, stat: 'multi', v: .20, fit: 'ตัวที่โจมตีปกติแรงหรือโดนหลายตัว' },
      agility: { name: 'ว่องไว',     n: 4, stat: 'aspd', v: .25, fit: 'ตัวที่พึ่งโจมตีปกติและพาสซีฟ' },
      assault: { name: 'จู่โจม',     n: 2, stat: 'crit', v: .05, fit: 'ตัวดาเมจสายคริ' },
      protect: { name: 'พิทักษ์',    n: 2, stat: 'def', v: .10, fit: 'แนวหน้าที่ต้องการความอึด' },
      life:    { name: 'ชีวา',      n: 2, stat: 'hp', v: .10, fit: 'แนวหน้าและตัวฮีล' },
      revenge: { name: 'ล้างแค้น',   n: 2, stat: 'counter', v: .10, fit: 'แนวหน้าที่โดนตีบ่อย' },
    },
    // คะแนนรูนของแต่ละสาย (runeFit): [ดาเมจ, ความอึด, การช่วยทีม]  foes = ศัตรูเฉลี่ยที่โดนท่าหมู่, hits = โดนตีวินาทีละกี่ครั้ง [สายป้องกัน, ตีใกล้, ตีไกล]  haste = ความเร็วโจมตีให้ผลจริงกี่ส่วน (ช่วงร่ายอัลติไม่ได้ตี เทียบกับผลจำลองบอสโลก 2026-12-30)  near = ชุดที่คะแนนห่างจากดีสุดไม่เกินนี้ถือว่าใช้แทนกันได้  top = แนะนำออปชันรองสีละกี่แบบ
    fit: { attack: [1, .5, 0], hybrid: [1, .5, .1], defense: [.4, 1, .4], support: [.3, .7, .8], foes: 2, hits: [1, .3, .1], haste: .85, near: .02 }, top: 3,
    main: .02, mainLv: .2, subEvery: 3, maxStar: 6, bag: 400,
    // โอกาสตีบวกสำเร็จ +1 ถึง +15 พลาดแล้วเสียหินกับทอง แต่เลเวลไม่ลด
    rate: [1, 1, 1, .9, .85, .8, .7, .65, .6, .45, .4, .35, .15, .1, .05],
    // หินที่ใช้ตีบวก = ดาว x stoneUp ตามเลขบวกที่จะตี (+10 ขึ้นไปแพงขึ้น ผู้ใช้ให้หาทางใช้หินเพิ่ม 2026-12-31)
    stoneUp: [1, 1, 1, 2, 2, 2, 3, 3, 3, 8, 8, 8, 15, 15, 15],
    // ทองที่ใช้ตีบวก = gold ตามดาว (1 ถึง 6) x goldUp ตามเลขบวกที่จะตี (+1 ถึง +15) เท่ากันทุกคน ไม่ขึ้นกับด่านหรือโบนัสทอง
    // เทียบรายได้ชั่วโมงละ 2,000 ตัว: รูน 6 ดาวตี +6 ได้ตั้งแต่เริ่มหาได้ (บทที่ 17), +9 ราวบทที่ 25, +15 ราวบทที่ 45
    gold: [200, 600, 2e3, 6e3, 1.5e4, 4e4],
    goldUp: [1, 2, 4, 8, 15, 30, 70, 160, 400, 700, 1200, 2e3, 4e3, 7e3, 1.2e4],
    // สุ่มออปชันรองใหม่ 1 ช่อง: ทอง = ค่าตีบวกครั้งแรกของดาวนั้น x gold, หิน = ดาว x stone  เท่ากันทุกคน (ระหว่างค่าตี +11 กับ +12)
    // lock = ล็อกชนิดเดิมไว้ สุ่มแค่ค่า แพงขึ้นกี่เท่า (ทั้งทองและหิน)
    reroll: { gold: 1500, stone: 25, lock: 2 },
    // แปลงรูน: ดาวเท่ากัน fuse[ดาว] เม็ด -> ดาวสูงขึ้น 1  5 ดาวแปลงเป็น 6 ดาวไม่ได้ ให้ 6 ดาวหายาก (ผู้ใช้กำหนด 2026-12-31)
    fuse: { 1: 3, 2: 3, 3: 3, 4: 3 },
    // ออปชันแถว 4 (ผู้ใช้กำหนด 2026-12-31 แนวเกม ROM): ติดมากับรูน 6 ดาวจากดันรูนฝันร้ายเท่านั้น สุ่มใหม่ไม่ได้ ตีบวกแล้วค่าไม่ขึ้น
    // odds = โอกาสต่อรูน 6 ดาว 1 เม็ด, lv = โอกาส (%) ของ Lv.1-4  pair = คู่ออปชันรองที่ติดมาด้วยตอนดรอป (รีทีหลังได้ แถว 4 ยังอยู่)
    // stat = ช่องใน runeSum ที่บวกเข้าไป, v = ค่าของ Lv.1-4  ผลอยู่ใน strike cast careOf startStage wound และ Side.hit
    row4: { odds: .01, lv: [40, 30, 20, 10], kinds: {
      blade: { name: 'คมดาบ', stat: 'melee', colors: ['red'], pair: ['atk', 'aspd'], v: [.01, .02, .03, .05], text: 'ดาเมจของฮีโร่ตีใกล้' },
      arch:  { name: 'ศรแม่น', stat: 'range', colors: ['red'], pair: ['crit', 'multi'], v: [.01, .02, .03, .05], text: 'ดาเมจของฮีโร่ตีไกล' },
      magic: { name: 'มนตรา', stat: 'ult', colors: ['red'], pair: ['atk', 'cdr'], v: [.02, .04, .06, .08], text: 'ดาเมจอัลติ' },
      sharp: { name: 'เฉียบคม', stat: 'cdmg', colors: ['red', 'green'], pair: ['crit', 'cdmg'], v: [.03, .06, .09, .12], text: 'ความแรงคริ' },
      swift: { name: 'ร่ายไว', stat: 'charge', colors: ['red', 'blue'], pair: ['boss', 'cdr'], v: [.03, .06, .09, .12], text: 'เกจอัลติตอนเริ่มด่าน' },
      tough: { name: 'ทรหด', stat: 'tough', colors: ['blue', 'green'], pair: ['hp', 'counter'], v: [.01, .02, .03, .04], text: 'ลดดาเมจที่ได้รับ' },
      mercy: { name: 'เมตตา', stat: 'mercy', colors: ['blue', 'green'], pair: ['care', 'regen'], v: [.01, .02, .03, .05], text: 'รักษาและโล่ของทั้งทีม' },
    } },
  },
  // ดันเจี้ยน 3 แบบ: รูน (มี sets = ชุดที่ดรอป) วัตถุดิบอัพดาว (mat = ธาตุของตัวละครที่ดรอป หรือ soul = หินอเวค) กุญแจแยกกัน และทอง (gold) จำกัดครั้งต่อวัน
  // scene = เลขด่านที่ยืมฉากมาใช้
  dungeons: {
    golem: { name: 'ถ้ำศิลา',     scene: 10, sets: ['protect', 'life', 'revenge'],  boss: 'cyclops', bossName: 'ไซคลอปส์ ยักษ์ตาเดียว', mons: ['lotus', 'shroom', 'bat'] },
    reef:  { name: 'วิหารปะการัง', scene: 20, sets: ['assault', 'agility', 'speed'], boss: 'hydra',   bossName: 'ไฮดรา อสรพิษห้าเศียร',  mons: ['crab', 'slime', 'bat'] },
    night: { name: 'หอรัตติกาล',   scene: 30, sets: ['rage', 'ruin', 'assault'],     boss: 'medusa',  bossName: 'เมดูซ่า ราชินีกอร์กอน', mons: ['wisp', 'bat', 'shroom'] },
    m_fire:  { name: 'ปล่องเพลิง',  scene: 14, mat: 'fire',  boss: 'cerberus', bossName: 'เซอร์เบอรัส สุนัขสามหัว',  mons: ['crab', 'wisp'] },
    m_water: { name: 'วังวนคราม',   scene: 18, mat: 'water', boss: 'kraken',   bossName: 'คราเคน อสูรใต้สมุทร',     mons: ['slime'] },
    m_leaf:  { name: 'สวนโบราณ',   scene: 3,  mat: 'leaf',  boss: 'ladon',    bossName: 'ลาดอน มังกรเฝ้าสวน',      mons: ['lotus', 'shroom'] },
    m_moon:  { name: 'ลานจันทรา',   scene: 23, mat: 'moon',  boss: 'sphinx',   bossName: 'สฟิงซ์แห่งจันทรา',        mons: ['bat'] },
    m_soul:  { name: 'แท่นอเวค',    scene: 28, mat: 'soul',  boss: 'typhon',   bossName: 'ไทฟอน ราชาแห่งอสูร',      mons: ['bat', 'wisp'] },
    g_gold:  { name: 'คลังทองไมดาส', scene: 25, gold: true, boss: 'mimic', bossName: 'มิมิก กล่องสมบัติทองคำ', mons: ['wisp', 'bat'] },
  },
  // lv = ความยากเทียบเท่าด่านนั้น, stars = โอกาสได้ดาวต่างๆ (%)  กุญแจเสียเมื่อชนะเท่านั้น
  dungeon: {
    need: 10, keyCap: 10, keyHold: 999, bonus: .25, // กุญแจรูนและวัตถุดิบ (แยกกัน): เติมเต็มทุกวันตอน resetHour (วันละ 10 รอบ) คุมเวลาไปถึงดาวแดง  keyHold = ถือเกินเต็มได้ถึงเท่านี้ (จดหมาย ร้านค้า อีเวนต์ เช่น 17/12) วันใหม่ไม่เติมเพิ่มจนกว่าจะใช้ลงมาต่ำกว่าเต็ม
    runeN: 5, runeStone: f => [77, 134, 182, 230][f - 1], // รูนกี่เม็ดและหินเสริมรูนต่อรอบของระดับ f
    goldDaily: 2, goldKills: f => [180, 360, 520, 660][f - 1], // ดันเจี้ยนทอง: ชนะได้วันละกี่ครั้ง / ทองที่ได้เท่ากับมอนสเตอร์กี่ตัวของด่านสูงสุดที่ไปถึง
    // ดันธาตุ 4 แห่งตกตัวละคร N R SR ของธาตุนั้นแทนหินธาตุ (ผู้ใช้กำหนด 2026-12-28 หินธาตุได้จากการย่อย): heroN = กี่ตัวต่อรอบ, heroRate = โอกาส (%) ของระดับ f  แท่นอเวคยังให้หิน (soul)
    heroN: f => [1, 1, 2, 2][f - 1], heroRate: f => [{ N: 70, R: 28, SR: 2 }, { N: 62, R: 32, SR: 6 }, { N: 55, R: 35, SR: 10 }, { N: 50, R: 35, SR: 15 }][f - 1],
    soul: f => [4, 7, 12, 19][f - 1], // จำนวนวัตถุดิบต่อครั้งของระดับ f ระดับสูงกว่าต้องได้มากกว่าเสมอ (โชคดีหรือผ่านครั้งแรกได้ 2 เท่า)
    was: [1, 4, 7, 10], // เซฟเดิมมี 10 ชั้น: ผ่านชั้นไหนแล้วนับว่าผ่านระดับ 1-4 (oldFloors)
    floors: [ // 4 ระดับ เลขระดับ f = 1-4 ชื่อเรียกผ่าน name  rune = ความยากของดันรูน ส่วน lv ใช้กับดันวัตถุดิบและทอง อ่านผ่าน game.floorLv(id, f)
      { name: 'ง่าย', lv: 15, rune: 20, stars: { 1: 40, 2: 60 } }, { name: 'ปกติ', lv: 50, rune: 70, stars: { 3: 60, 4: 40 } }, { name: 'ยาก', lv: 150, rune: 180, stars: { 4: 60, 5: 40 } }, { name: 'ฝันร้าย', lv: 270, rune: 320, stars: { 5: 90, 6: 10 } },
    ],
  },
  // บอสโลก (ระบบสู้อยู่ใน raid.js หน้าจออยู่ใน raid_ui.js): ทุกคนช่วยกันลดเลือดก้อนเดียว รอบละ 1 สัปดาห์ ทุกคนเลเวลเท่ากันแบบอารีน่า
  // need daily cap base ต้องตรงกับ supabase/raid.sql  แก้รางวัลแล้วรัน node tests/red.js และ node tests/gems.js
  raid: {
    shown: 10000, // เลขดาเมจ เลือดบอส และเป้ารางวัลบนจอคูณกี่เท่า (ผู้ใช้กำหนด 2026-12-30 ให้เหมือนอารีน่า) แสดงผลอย่างเดียว ค่าจริงในเซฟและเซิร์ฟเวอร์ไม่คูณ
    boss: 'nemesis', name: 'เนเมซิส', title: 'เทพีแห่งการพิพากษา', el: 'moon', need: 20, daily: 3, time: 90,
    hp: 3, atk: 45, hit: { mul: 1, part: .11 }, every: 2.2, favor: .3, // hp = ชีวิตทีมคูณกี่เท่า, favor = ธาตุประจำสัปดาห์ตีแรงขึ้น
    first: 4, gap: 6.5, rage: 45, rageUp: .13, gapRage: 5, // first/gap = สกิลแรก/ห่างกันกี่วินาที, หลัง rage วินาทีบอสตีแรงขึ้นวินาทีละ rageUp
    order: ['scythe', 'chain', 'orb', 'scales'], orderRage: ['judge', 'chain', 'scythe', 'orb', 'scales'],
    skills: { // wind = เตือนก่อนกี่วินาที, mul = แรงกี่เท่าของ atk, part = บวกกี่ส่วนของชีวิตสูงสุดของเป้า
      scythe: { name: 'เคียวพิพากษา', wind: 1.1, mul: 1, part: .27 },
      chain:  { name: 'โซ่พันธนาการ', wind: 1.2, mul: .6, part: .22, n: 1, stun: 3 },
      orb:    { name: 'ลูกแก้วชะตา', wind: 1.2, mul: 1.2, part: .45, weak: .4, weakT: 6 },
      scales: { name: 'ตราชั่งกรรม', wind: 1, time: 4, back: .03, every: .35 }, // back = เสียเลือดกี่ส่วนต่อครั้งที่ตี, every = คนละไม่ถี่กว่ากี่วินาที
      judge:  { name: 'คำพิพากษาสุดท้าย', wind: 1.8, mul: 1.5, part: .5 },
    },
    base: 1000000, cap: 600000, // base = เลือดบอสต่ำสุด (สัปดาห์ถัดไป = ดาเมจรวมของสัปดาห์ก่อน), cap = ดาเมจสูงสุดที่รับต่อครั้ง
    // รางวัลต่อสัปดาห์: mine = ดาเมจรวมของเราถึง at, team = เลือดบอสเหลือไม่เกิน at (ต้องร่วมตีอย่างน้อย 1 ครั้ง)  seal = หินธาตุของธาตุประจำสัปดาห์
    mine: [{ at: 5000, gems: 100, gold: 100, stone: 200 }, { at: 25000, gems: 150, stone: 300, seal: 25 }, { at: 80000, gems: 250, gold: 200, seal: 35 }, { at: 300000, gems: 400, stone: 500, seal: 50, soul: 20 }, { at: 1200000, gems: 600, seal: 60, soul: 50 }], // ผู้ใช้ให้เพิ่ม 2026-12-28 (ทองเท่าเดิม)
    team: [{ at: .75, gems: 150, gold: 200, stone: 200 }, { at: .5, gems: 200, stone: 300 }, { at: .25, gems: 250, stone: 400, seal: 40 }, { at: 0, gems: 400, ticket: 3, soul: 50 }],
  },
  // อารีน่า: สู้กับทีมที่ผู้เล่นอื่นตั้งรับไว้ (ระบบสู้อยู่ใน arena.js) ทุกคนเลเวลเท่ากันและไม่นับสมบัติ วัดกันที่ดาว รูน และการจัดทีม
  // pts/floor = คะแนนตั้งต้น/ต่ำสุด ใช้ค่าเดียวกันใน supabase/arena.sql  หินใน shop มีผลกับวันได้ดาวแดง แก้แล้วรัน node tests/red.js
  arena: {
    shown: 10000, // เลขดาเมจ ฟื้นชีวิต และ DPS บนจออารีน่าคูณกี่เท่า (ผู้ใช้แจ้งว่าเลขน้อยไป 2026-12-30 เพราะทุกคนเลเวล 1) แสดงผลอย่างเดียว ไม่มีผลกับการสู้
    need: 10, cap: 10, every: 3600, hp: 3, rage: 25, rageUp: .06, limit: 90, ultGap: .9, // cap = สะสมสิทธิ์ได้กี่ครั้ง, every = คืน 1 ครั้งทุกกี่วินาที (ผู้ใช้กำหนด 2026-12-28 ต้องตรงกับ arena.sql), hp = ชีวิตคูณกี่เท่า, หลัง rage วินาทีดาเมจเพิ่มวินาทีละ rageUp, เกิน limit วินาทีฝ่ายรับชนะ, ultGap = อัลติเว้นกันกี่วินาที
    // tune = ตัวคูณพลังโจมตีและชีวิตรายตัว [ก่อนอเวค, หลังอเวค] ใช้เฉพาะอารีน่า ให้ทุกตัวอัตราชนะใกล้กัน (SSR สูงกว่าเล็กน้อย)
    // เพิ่มฮีโร่หรือแก้สกิล: รัน node tests/arena-tune.js แล้ววางค่าที่ได้ที่นี่
    tune: { suriyan: [0.87, 0.88], tharawadi: [0.64, 0.63], chandra: [0.96, 0.87], circe: [0.95, 0.93], phana: [1.36, 1.25], orion: [0.95, 0.93], pan: [0.67, 0.72], chloris: [1.21, 1.12], triton: [1.12, 1.18], hestia: [1.5, 1.64], thetis: [1.41, 1.5], nyx: [1.13, 1.04], hephaestus: [0.8, 0.88], selene: [0.68, 0.75], lycaon: [0.89, 1], hypnos: [0.75, 0.75], eos: [1.55, 1.18], proteus: [1.15, 1.2], atalanta: [1.09, 1.1], glaucus: [1.03, 1.03], asteria: [1.7, 1.59], artemis: [0.9, 1], achilles: [0.87, 0.89], prometheus: [0.65, 0.58], medea: [1.18, 1.28], theia: [1.19, 1.23], dionysus: [1.2, 0.99], atlas: [0.67, 0.77], heracles: [0.69, 0.79], hades: [0.76, 0.63] },
    foes: 6, pool: 12, bots: [-100, -60, -20, 20, 60, 100], // foes = คู่ให้เลือกกี่คน (ผู้ใช้ให้เพิ่มจาก 3 เมื่อ 2026-12-29), pool = สุ่มจากคนที่คะแนนใกล้สุดกี่คน, bots = คะแนนคู่ซ้อมห่างจากเรา  ทั้งสามค่าต้องตรงกับ indiz_arena ใน arena.sql
    pts: 900, floor: 800, win: { gems: 200, coin: 150 }, lose: { gems: 100, coin: 50 }, // เพชรและเหรียญอารีน่าต่อครั้ง (ผู้ใช้กำหนด 2026-12-28)
    // from = คะแนนขั้นต่ำ, coin กับ gems = รางวัลจบสัปดาห์, first = เพชรตอนถึงขั้นนี้ครั้งแรก (ครั้งเดียวต่อเซฟ)  คะแนนปลอมได้ที่เครื่องผู้เล่น ผู้ใช้ให้เพิ่มเพชรจบสัปดาห์อีกรอบ 2026-12-28 อย่าให้มากกว่านี้จนกว่าเซิร์ฟเวอร์จะคิดผลเอง
    tiers: [
      { id: 'bronze', name: 'บรอนซ์', from: 0, coin: 500, gems: 500, first: 0 }, { id: 'silver', name: 'ซิลเวอร์', from: 1000, coin: 1000, gems: 1000, first: 400 }, { id: 'gold', name: 'โกลด์', from: 1150, coin: 1500, gems: 2000, first: 600 },
      { id: 'plat', name: 'แพลทินัม', from: 1350, coin: 2250, gems: 3500, first: 900 }, { id: 'god', name: 'เทพ', from: 1600, coin: 3000, gems: 5000, first: 1500 },
    ],
    win1: { gold: 500, stone: 150 }, // ชนะครั้งแรกของวัน
    // max = ซื้อได้กี่ครั้งต่อสัปดาห์, n = ได้กี่ก้อน/ดอกต่อครั้ง  หินอเวคเป็นของหลัก (ผู้ใช้กำหนด 2026-12-28) ซื้อครบทั้งร้าน 5,820 เหรียญ สู้วันละ 10 ครั้งได้ราวสัปดาห์ละ 7,700
    shop: {
      soul:  { name: 'หินอเวค 50 ก้อน', n: 50, cost: 500, max: 8 },
      rune:  { name: 'รูน 6 ดาว สุ่มชุด', cost: 300, max: 3 },
      keys:  { name: 'กุญแจดันรูน 1 ดอก', n: 1, cost: 60, max: 5 },
      stone: { name: 'หินเสริมรูน 500 ก้อน', n: 500, cost: 100, max: 5 },
      gold:  { name: 'ทอง 30 นาที', min: 30, cost: 40, max: 3 }, // min = ทองเท่ากับที่ทีมหาได้กี่นาที
    },
  },
};

DATA.maxStar = DATA.starsPerTier * DATA.starTiers.length - DATA.starStart + 1;
// จำนวนตัวละครที่ใช้ขึ้นจากดาว star ไปดาวถัดไป และที่ต้องใช้อีกทั้งหมดจนดาวเต็ม
const slotNeed = star => { const i = starInfo(star + 1), q = DATA.starUp[i.id]; return q ? q.slot[i.n - 1] : 1; };
const ownNeed = (rare, star) => { const i = starInfo(star + 1), q = DATA.starUp[i.id]; return q ? q.own?.[rare]?.[i.n - 1] || 0 : 1; }; // ตัวซ้ำของตัวเองที่บังคับใช้
// ของที่ใช้อัพดาวไปแล้ว { at: ดาวตอนที่จด, own: ตัวซ้ำของตัวเอง, el: ตัวธาตุและการ์ด, seal, soul: หิน }  ไม่ได้จดไว้ (อัพก่อนมีระบบนี้ หรือแอดมินตั้งดาว) = ประเมินจากราคาเดิม
const GOLD = DATA.starsPerTier - DATA.starStart + 1; // เลขดาวของเหลืองเต็ม
function usedOf(id, h) {
  if (h.used && h.used.at === h.star) return { ...h.used };
  const o = { at: h.star, own: Math.min(h.star, GOLD) - 1, el: 0, seal: 0, soul: 0 };
  for (let s = GOLD; s < h.star; s++) { const i = starInfo(s + 1), q = i.id === 'red' ? DATA.reset.old : DATA.starUp[i.id], own = i.id === 'red' ? 0 : ownNeed(DATA.heroes[id].rare, s); o.own += own; o.el += q.slot[i.n - 1] - own; o[DATA.starUp[i.id].mat] += q.n[i.n - 1]; }
  return o;
}
const slotLeft = star => { let n = 0; for (; star < DATA.maxStar; star++) n += slotNeed(star); return n; };
// ดาวรวม -> สีและจำนวนดาวในสีนั้น เช่น 1 = ดาวเหลือง 4, 5 = ดาวม่วง 2
function starInfo(star) {
  const k = star + DATA.starStart - 1, tier = Math.min(DATA.starTiers.length - 1, Math.floor((k - 1) / DATA.starsPerTier));
  return { tier, n: k - tier * DATA.starsPerTier, id: DATA.starTiers[tier].id, name: DATA.starTiers[tier].name };
}

// ฉากหลังของด่าน
function sceneOf(st) {
  const b = DATA.biomes[Math.floor((st - 1) / DATA.perBiome) % DATA.biomes.length];
  return b.scenes[Math.floor((st - 1) % DATA.perBiome / DATA.perBiome * b.scenes.length)];
}

// ชื่อด่านแบบ บท-ด่าน (บทละ perBiome ด่าน) เลขด่านจริงในเซฟยังเป็นเลขเดียวต่อเนื่อง
const stageName = st => `${Math.floor((st - 1) / DATA.perBiome) + 1}-${(st - 1) % DATA.perBiome + 1}`;

// ธาตุ a ตีธาตุ b: 1 ได้เปรียบ, -1 เสียเปรียบ, 0 เท่ากัน
const versus = (a, b) => DATA.elements[a].beats === b ? 1 : DATA.elements[b].beats === a ? -1 : 0;
const elemMul = (a, b) => [DATA.elemMul.weak, 1, DATA.elemMul.adv][versus(a, b) + 1];

// ผลของอัลติ: ใส่ชื่อใน do ของสกิล ทุกผลเริ่มที่วินาที at (ปกติ .5) ถ้าตีหลายครั้งเว้นทีละ gap (ปกติ .12)
const ultHits = q => q.do.concat(q.plus ? q.plus.do : []).some(k => k.startsWith('hit')); // อัลตินี้ทำดาเมจไหม
const EFFECT = {
  // ตี: mul แรงกี่เท่า, n กี่ครั้ง, chance โอกาสคริ, critMul แรงคริ
  hitAll:    (g, u, q, a) => g.times(q, () => g.alive().forEach(m => g.strike(u.id, m, a * q.mul, g.hitOpt(u, q)))),
  hitFront:  (g, u, q, a) => g.times(q, () => g.strike(u.id, g.nearest(), a * q.mul, g.hitOpt(u, q))),
  hitRandom: (g, u, q, a) => g.times(q, () => { const l = g.alive(); if (l.length) g.strike(u.id, l[Math.floor(g.rnd() * l.length)], a * q.mul, g.hitOpt(u, q)); }),
  // ทีม: สัดส่วนคิดจากชีวิตเต็มของคนที่ได้รับ
  heal:      (g, u, q) => g.once(q, () => g.up().forEach(w => g.heal(w, q.heal, u.id))),
  regen:     (g, u, q) => g.once(q, () => g.up().forEach(w => { w.regen = q.regen; w.regenT = q.regenT; w.regenBy = u.id; })),                        // ฟื้นวินาทีละ regen นาน regenT
  shield:    (g, u, q) => g.once(q, () => g.up().forEach(w => g.shield(w, q.shield, q.shieldT, u.id))),                                  // โล่ทั้งทีม นาน shieldT
  shieldSelf: (g, u, q) => g.once(q, () => { if (!u.dead) g.shield(u, q.shield, q.shieldT, u.id); }),
  buff:      (g, u, q) => g.once(q, () => g.up().forEach(w => { w.buff = Math.max(w.buffT > 0 ? w.buff : 0, q.buff); w.buffT = q.buffT; g.emit('buff', { x: w.x, y: w.y }); })), // โจมตี +buff นาน buffT
  revive:    (g, u, q) => g.once(q, () => g.units.filter(w => w.dead).slice(0, q.reviveN || 1).forEach(w => g.revive(w, q.revive, u.id))), // ชุบ reviveN คน ด้วยชีวิต revive
  taunt:     (g, u, q) => g.once(q, () => { if (!u.dead) { u.tauntT = q.taunt; g.emit('proc', { x: u.x, y: u.y, text: 'ยั่วยุ!' }); } }), // ศัตรูทุกตัวตีคนนี้ นาน taunt
  // ศัตรูทุกตัว: vuln = เจ็บเพิ่ม, weak = โจมตีเบาลง
  debuff:    (g, u, q) => g.once(q, () => g.alive().forEach(m => g.weaken(m, q))),
  // มึน: หยุดตีและหยุดนับคูลดาวน์อัลตินาน stun วินาที กติกากันล็อกอยู่ที่ DATA.stun
  stun:      (g, u, q) => g.once(q, () => g.alive().forEach(m => g.stun(m, q.stun))),
  stunFront: (g, u, q) => g.once(q, () => g.stun(g.nearest(), q.stun)),
  // เพื่อน (ไม่รวมตัวเอง): ลดคูลดาวน์อัลติเป็นสัดส่วนของเวลาที่เหลือ คนที่พร้อมอยู่แล้วไม่ได้อะไร จึงวนใช้ไม่รู้จบไม่ได้
  rush:      (g, u, q) => g.once(q, () => g.up().forEach(w => { if (w === u || !(w.sk > 0)) return; w.sk *= 1 - q.rush; g.emit('rush', { x: w.x, y: w.y }); })),
};
// ค่าที่ใส่ในพาสซีฟได้ (ผสมกันได้ ไม่ต้องมี do)
//   every + mul           โจมตีปกติทุกครั้งที่ every แรง mul เท่า
//   crit + critMul        โอกาสและแรงคริของโจมตีปกติ
//   haste                 ตีโดนแล้วลดคูลดาวน์อัลติของตัวเอง (วินาที)
//   guard                 ทั้งทีมเจ็บน้อยลงขณะยังยืนอยู่
//   execAt + execMul      เป้าที่ชีวิตต่ำกว่า execAt โดนแรงขึ้น execMul เท่า
//   vuln/weak + vulnT/weakT   ตีโดนแล้วติดดีบัฟ: on: 'crit' = เฉพาะตอนคริ หรือ odds = โอกาส
//   healEvery + healLow   ตีโดนทุกครั้งที่ healEvery รักษาคนที่เจ็บหนักสุด
//   allyUlt               เพื่อนใช้อัลติ รักษาคนที่เจ็บหนักสุด
//   waveShield            เริ่มคลื่นศัตรูใหม่ ทั้งทีมได้โล่
//   counter + counterMul  โดนตีแล้วมีโอกาสสวนกลับ
//   lowAt + lowGuard      ชีวิตตัวเองต่ำกว่า lowAt เจ็บน้อยลง
//   rise                  ล้มครั้งแรกของด่าน ลุกเองด้วยชีวิตสัดส่วนนี้ (บอสดันเจี้ยนพิเศษก็ใช้)
// ค่าที่ใส่ในโจมตีปกติได้: mul, splash (กระจาย), healSelf, healLow, multi, crit, weak + weakT
// ค่าที่ใส่ในอัลติเพิ่มได้: need = อัลติออโต้จะรอจนมีคนล้มหรือชีวิตต่ำกว่า need (ใช้กับอัลติช่วยทีม)

// ชั้นของหอคอย: หน้าตาเหมือนข้อมูลใน DATA.dungeons (ฉาก บอส ลูกน้อง) บวก lv, rule และ prize
const FOES = [...DATA.biomes.map((b, i) => ({ boss: b.boss, bossName: b.bossName, mons: b.mons, scene: (i + 1) * DATA.perBiome })), ...Object.values(DATA.dungeons).map(d => ({ boss: d.boss, bossName: d.bossName, mons: d.mons, scene: d.scene }))];
const HALF = DATA.biomes.map(b => Object.assign({}, b, { boss: b.mid, bossName: b.midName })); // ครึ่งแรกของบท: เจอบอสกลางบท
const duelTeam = f => {
  const D = DATA.tower.duel, r = D.rare.filter(r => f >= r.from).pop(), n = Math.floor((f - 1) / 10) * 2 + ((f - 1) % 10 > 5 ? 1 : 0), all = Object.keys(DATA.heroes).filter(id => r.l.includes(DATA.heroes[id].rare)), l = [];
  for (const c of ['defense', 'support', 'attack', 'hybrid']) { const by = all.filter(id => DATA.heroes[id].cls === c && !l.includes(id)); if (by.length) l.push(by[n % by.length]); }
  const lead = l.slice().sort((a, b) => r.l.indexOf(DATA.heroes[b].rare) - r.l.indexOf(DATA.heroes[a].rare))[0]; // ชื่อทีมตามคนที่หายากที่สุด
  return { heroes: l.sort((a, b) => !!DATA.heroes[b].melee - !!DATA.heroes[a].melee), lead, star: r.star, boss: null, bossName: 'ทีม' + DATA.heroes[lead].name, el: DATA.heroes[lead].kind };
};
// รูนแนะนำของฮีโร่ที่ดาวแดง 6 (ระบบเดียวกับกล่องรูนแนะนำในหน้าฮีโร่) { sets: [ชุด ซ้ำตามรอบ], subs: { สี: [ออปชัน] } }  คิดครั้งเดียวต่อตัว
const bestBox = {}, bestRunes = id => bestBox[id] = bestBox[id] || (() => { const a = new Game({ heroes: { [id]: { lv: 1, star: DATA.maxStar, dup: 0 } } }, () => .5).runeAdvice(id); return { sets: a.sets.flatMap(([k, n]) => Array(n).fill(k)), subs: a.subs }; })();
// ชั้น hall ขึ้นไป: ทีมฮีโร่ทุกชั้น  ปกติ = SR SSR ครบ 4 สาย, ชั้นบังคับธาตุ (prey) = ธาตุที่แพ้ทั้งทีม, ชั้นท้ายสิบ = SSR ล้วน  ฮีโร่ใหม่เข้าเองตาม rare cls kind
const hallTeam = (f, prey) => {
  const H = DATA.heroes, n = f - DATA.tower.hall, ids = Object.keys(H), ssr = l => l.filter(id => H[id].rare === 'SSR'), l = [], turn = (by, k) => by[(n * k + Math.floor(n / by.length)) % by.length];
  if (prey || f % 10 === 0) { const fours = (by, k) => k ? by.flatMap((id, i) => fours(by.slice(i + 1), k - 1).map(q => [id, ...q])) : [[]], all = fours(prey ? ids.filter(id => H[id].kind === prey) : ssr(ids), 4); l.push(...all[(Math.floor(n / 10) * 11 + 4) % all.length]); }
  else ['defense', 'support', 'attack', 'hybrid'].forEach((c, i) => l.push(turn(ids.filter(id => H[id].cls === c && ['SR', 'SSR'].includes(H[id].rare)), [1, 3, 2, 5][i])));
  const top = ssr(l), lead = turn(top.length ? top : l, 1), G = DATA.tower.gear, [, star, lv] = G.lv.filter(q => f >= q[0]).pop();
  const runes = Object.fromEntries(l.map(id => [id, { star, lv, ...bestRunes(id) }])); // รูนครบ 6 เม็ดของแต่ละคน
  return { heroes: l.sort((a, b) => !!H[b].melee - !!H[a].melee), lead, runes, duel: { hp: G.hp, atk: G.atk }, star: DATA.maxStar, boss: null, bossName: 'ทีม' + H[lead].name, el: H[lead].kind };
};
// อัลติของฮีโร่ฝั่งศัตรู: แปลงผลใน EFFECT เป็นแบบง่าย  ตี = เท่าของโจมตีปกติ, heal shield = สัดส่วนชีวิต
const FOE_ULT = { hitAll: { all: 1.5 }, hitFront: { front: 3.2 }, hitRandom: { rand: 1.3, n: 4 }, heal: { heal: .15 }, regen: { heal: .1 }, revive: { heal: .1 }, shield: { shield: .15 }, shieldSelf: { self: .25 }, taunt: { self: .15 }, buff: { buff: .25 }, rush: { rush: .25 } };
// ดันเจี้ยนพิเศษ: ข้อมูลของตู้ในรูปเดียวกับ DATA.dungeons (มี heroes = บอสเป็นฮีโร่ แบบทีมประลองในหอคอย)
const SOUL = DATA.souls.list; for (const k in SOUL) { const d = SOUL[k], h = DATA.heroes[d.hero] || DATA.soon[d.hero]; Object.assign(d, { heroes: [d.hero], lead: d.hero, el: h.kind, boss: null, bossName: `${h.name} ${h.role}`, soul: true }); }
// รูนก่อนปรับค่าออปชัน 2026-12-29 (ไม่มี g): เพิ่มค่าตามสัดส่วนใหม่ครั้งเดียว ไม่ให้เม็ดเก่าอ่อนกว่าเม็ดใหม่  จำไว้ที่ตัวรูน เพราะเซิร์ฟเวอร์ส่งรูนของคู่ต่อสู้มาเป็นรายเม็ด
const runeUp = r => { if (r.g === 2) return r; const R = DATA.runes; r.g = 2; for (const q of r.sub || []) { const s = R.stats[q[0]]; if (s && s.was) q[1] = Math.min(q[1] * s.per / s.was, s.per * r.star * (q[2] || 1 + Math.floor(r.lv / R.subEvery))); } return r; };
const soulOnly = id => Object.values(SOUL).some(d => d.hero === id);
// ผลรวมรูน 6 เม็ดของฮีโร่ฝั่งศัตรู: { star, lv, sets: [ชุดที่ครบ], subs: { สี: [ออปชัน] } } ไม่ระบุ subs = เฉลี่ยทุกแบบของสีนั้น  ค่าออปชันคิดเป็นค่าเฉลี่ย ไม่สุ่ม
const gearSum = G => {
  const R = DATA.runes, o = Object.fromEntries(Object.keys(R.stats).map(k => [k, 0])), rolls = 1 + Math.floor(G.lv / R.subEvery) / 3;
  for (const c of R.slots) { o[R.colors[c].stat] += G.star * R.main * (1 + R.mainLv * G.lv); const subs = G.subs ? G.subs[c] : R.colors[c].subs; for (const k of subs) o[k] += G.star * R.stats[k].per * .85 * rolls * 3 / subs.length; }
  for (const k of G.sets) o[R.sets[k].stat] += R.sets[k].v; return o;
};
const gearOf = (b, id) => b.runes && b.runes[id] ? gearSum(b.runes[id]) : null, gearHp = r => r ? (1 + r.hp) * (1 + r.def) : 1; // พลังป้องกันคิดรวมเป็นชีวิต
// พลังของบอสดันเจี้ยนพิเศษจากดาวและรูน เทียบกับตัวเปล่าที่ดาวแดง 1: { atk, hp (รวมพลังป้องกันแล้ว), crit, cdmg }
const soulGear = d => {
  const G = DATA.souls.gear, o = gearSum({ star: G.star, lv: G.lv, sets: G.sets[DATA.heroes[d.hero].cls] }), st = (1 + (d.star - 1) * DATA.starMul) / (1 + 9 * DATA.starMul); return { atk: st * (1 + o.atk), hp: st * (1 + o.hp) * (1 + o.def), crit: o.crit, cdmg: o.cdmg };
};
const duelOf = b => { const D = { ...DATA.tower.duel, ...b.duel }; if (!b.soul) return D; const g = soulGear(b); return { ...D, hp: D.hp * g.hp, atk: D.atk * g.atk, crit: g.crit, cdmg: g.cdmg }; };
const floorBox = {}; // คำนวณครั้งเดียวต่อชั้น
const grow = ([k, p], n) => Math.pow(1 + n / k, p);
// ทองรวมที่ใช้อัปฮีโร่ 1 ตัวจากเลเวล 1 ถึง lv (จำไว้ ไม่คิดซ้ำ)
const costBox = [0, 0], costTo = lv => { for (let i = costBox.length; i <= lv; i++) costBox[i] = costBox[i - 1] + Math.ceil(DATA.costBase * grow(DATA.costGrow, i - 2)); return costBox[lv]; };
const towerFloor = f => floorBox[f] = floorBox[f] || makeFloor(f);
function makeFloor(f) {
  const T = DATA.tower, ten = Math.floor((f - 1) / 10), els = Object.keys(DATA.elements), type = T.rule[(f - 1) % 10], pick = (l, n) => l[n % l.length];
  const rule = type === 'el' ? { el: pick(els, ten) } : type === 'cls' ? { cls: pick(Object.keys(DATA.classes), ten) } : type === 'ssr' ? { ssr: 1 } : null;
  const prey = rule && rule.el && DATA.elements[rule.el].beats, foe = pick(prey ? FOES.filter(b => DATA.monEl[b.boss] === prey) : FOES, prey ? ten : f * 5 + ten); // ชั้นบังคับธาตุ บอสแพ้ธาตุนั้น
  const p = T.prize(f), prize = Object.assign({}, p); if (p.seal) { delete prize.seal; prize.mat = { [rule && rule.el || pick(els, f)]: p.seal }; } if (p.soul) { delete prize.soul; prize.mat = { soul: p.soul }; }
  return Object.assign({ f, name: T.name, lv: Math.max(1, Math.round(T.lv(f) * (rule ? T.ease : 1))), rule, prize, el: DATA.monEl[foe.boss] }, foe, f >= T.hall ? hallTeam(f, rule && rule.el && (prey || rule.el)) : T.duel.on.includes(f % 10) ? duelTeam(f) : {});
}

// โบนัสสกิลตามดาวทั้งหมดของฮีโร่: [{ kind, tier, n, star (เลขแบบ h.star), text, ...ค่า }] เรียงตามดาว
const upBox = {};
const skillUps = id => upBox[id] = upBox[id] || ['purple', 'red'].flatMap(tier => Object.entries(DATA.skillUp.at).map(([kind, n]) => {
  const U = DATA.skillUp[tier][kind], v = U.up ? U : U[DATA.heroes[id].cls]; return { ...v, kind, tier, n, star: DATA.starTiers.findIndex(t => t.id === tier) * DATA.starsPerTier + n - DATA.starStart + 1, text: v.text || `แรงขึ้น ${Math.round(v.up * 100)}%` }; }));
// ภูตธาตุอ่านผ่าน DATA.heroes[id] ได้เหมือนฮีโร่ แต่ไม่โผล่ตอนวน Object.keys(DATA.heroes) จึงไม่เข้ากาชา หอคอย คู่ซ้อม หรือรายชื่อฮีโร่
const ELVES = Object.keys(DATA.elves).map(k => 'elf_' + k);
for (const k in DATA.elves) { const { hit, ...d } = DATA.elves[k]; Object.defineProperty(DATA.heroes, 'elf_' + k, { value: { name: DATA.cards[k], rare: 'N', kind: k, elf: true, cd: 0, ...d, skills: { normal: hit, passive: {}, ult: {} } } }); }
const URS = Object.keys(DATA.ur); for (const k of URS) Object.defineProperty(DATA.heroes, k, { value: DATA.ur[k] }); // ฮีโร่ UR ใช้วิธีเดียวกัน
const SOON = Object.keys(DATA.soon), HID = [...SOON, ...URS]; for (const k of SOON) Object.defineProperty(DATA.heroes, k, { value: DATA.soon[k], configurable: true }); // ฮีโร่ที่ยังไม่เปิดตัว
const topRare = id => !DATA.helper.includes(DATA.heroes[id].rare); // SSR ขึ้นไป: ใช้ช่วยตัวอื่นอัพดาวไม่ได้
// ค่าสกิลจริงที่ดาวนี้ = ค่าเดิม + อเวค + โบนัสตามดาว (จำผลไว้ เพราะถูกเรียกทุกเฟรม)
const skBox = {};
function skillAt(id, kind, star) {
  const key = id + kind + star; if (skBox[key]) return skBox[key];
  const k = DATA.heroes[id].skills[kind], q = Object.assign({}, k, starInfo(star).id === 'red' ? k.awake : null);
  if (kind === 'normal') q.mul = q.mul || 1;
  for (const u of skillUps(id)) {
    if (u.kind !== kind || star < u.star) continue;
    if (u.up) { for (const p of DATA.skillUp.keys[kind]) if (q[p]) q[p] *= 1 + u.up; }
    else if (kind === 'normal') { for (const p of ['multi', 'crit', 'weak', 'weakT', 'healLow']) if (u[p]) q[p] = (q[p] || 0) + u[p]; }
    else if (u.refund) q.refund = u.refund;
    else if (q.buff && u.buff) q.buff += u.buff; // บัฟไม่บวกทบ จึงรวมเข้าบัฟเดิมของท่า
    else q.plus = { do: u.do, at: q.at, vuln: u.vuln, vulnT: u.vulnT, shield: u.shield, shieldT: u.shieldT, buff: u.buff, buffT: u.buffT };
  }
  return skBox[key] = q;
}

const SAVE_VERSION = 1;
const newSave = () => ({
  v: SAVE_VERSION, gold: 0, gems: 660, stage: 1, best: 1, push: true,
  heroes: {}, // เริ่มเกมยังไม่มีฮีโร่ อัญเชิญครั้งแรกได้ SSR แน่นอน (ssrLeft)
  team: [], teams: [[], [], []], teamNo: 0, relics: {}, pity: 0, pulls: 0, ssr: 0, banner: 'all', freeDay: '', // pity = สุ่มมากี่ครั้งแล้วตั้งแต่ได้ตัวใหม่, ssr = ตั้งแต่ได้ SSR (นับรวมทุกตู้), banner = ตู้ที่เลือกอยู่
  quest: { day: '', got: [] }, week: { day: '', got: [] }, month: { day: '', got: [] }, // ภารกิจ: day = วัน วันจันทร์ หรือเดือนที่กำลังนับ ช่องอื่น = จำนวนที่ทำแล้ว (ชื่อใน DATA.quests และ DATA.missions)
  clearGift: 0, starGift: {}, lvGem: 1, // lvGem = เลเวลผู้เล่นที่รับเพชรไปแล้ว
  shop: { starter: false, helios1: false, helios2: false, until: 0, plus: 0, day: '', plusDay: '', receipts: [], player: '' },
  // teams = ทีมสำเร็จรูป 3 ทีม, teamNo = ทีมที่ใช้ลงด่าน, team = ทีมที่อยู่ในสนามตอนนี้ (ในดันเจี้ยนอาจเป็นอีกทีม)
  matKeys: { keys: DATA.dungeon.keyCap, keyT: 0 }, // กุญแจดันเจี้ยนวัตถุดิบ (ของดันเจี้ยนรูนอยู่ใน runes)
  checkin: { day: '', n: 0, r: DATA.checkin.length }, // เช็คอิน: วันที่รับล่าสุด รับมาแล้วทั้งหมดกี่ครั้ง และรอบละกี่วัน
  tower: 0, // ชั้นสูงสุดของหอคอยที่ผ่านแล้ว
  maze: { v: 1, week: '', n: 0, best: {}, got: [], run: null }, // เขาวงกต: v = 1 นับรอบจริงแล้ว (ก่อนหน้านั้นเป็นรุ่นทดลอง เล่นไม่จำกัด), n = สัปดาห์นี้เข้าไปกี่รอบ, got = ขั้นรางวัลที่รับแล้วของสัปดาห์ (เลขจาก mazeSteps), best = { ระดับ: ห้องไกลสุดของสัปดาห์ }, run = รอบที่ค้างอยู่ (mazeStart)
  ticket: 0, // ตั๋วสุ่ม 1 ใบ = อัญเชิญ 1 ครั้ง ใช้ได้ทุกตู้ เรทและการันตีเหมือนใช้เพชร
  goldRun: { day: '', n: 0, x: 0 }, // ดันเจี้ยนทอง: วันนี้ใช้สิทธิ์ไปแล้วกี่ครั้ง x = กุญแจแจก ใช้หลังสิทธิ์ของวันหมด ข้ามวันไม่หาย
  soul: { id: '', start: '', day: '', n: 0, win: 0, miss: 0, help: [] }, // ดันเจี้ยนพิเศษ: help = รหัสเพื่อนที่ยืมฮีโร่แล้วชนะวันนี้, ตู้และวันเปิดที่กำลังนับ, n = วันนี้ชนะไปแล้ว, win = ชนะทั้งหมดของตู้, miss = ชนะติดกันที่ยังไม่ได้ฮีโร่
  cards: {}, // การ์ดธาตุจากการรีเซ็ตดาว (ชื่อใน DATA.cards)
  mats: {}, // วัตถุดิบอัพดาว (ชื่อใน DATA.mats)  ตัวซ้ำที่ยังไม่ใช้อยู่ใน heroes.<id>.dup
  runes: { list: [], next: 1, stone: 0, keys: DATA.dungeon.keyCap, keyT: 0, floor: {}, tiers: 4 }, // floor = ระดับสูงสุดที่ผ่านแล้วของแต่ละดันเจี้ยน (1-4), tiers = แปลงจาก 10 ชั้นแล้ว
  // อารีน่า: day/n = วันนี้สู้ไปแล้วกี่ครั้ง, week = สัปดาห์ของ pts win lose buy, def = ทีมตั้งรับ (ว่าง = ใช้ทีมลงด่าน), log = ผลล่าสุด [ชื่อคู่, ชนะ, คะแนนที่เปลี่ยน]
  arena: { day: '', n: 0, at: 0, week: '', pts: DATA.arena.pts, win: 0, lose: 0, coin: 0, def: [], buy: {}, log: [], top: 0, first: 0, won: '' }, // n = สิทธิ์ที่ใช้ไปและยังไม่คืน, at = เวลาที่เริ่มนับคืนครั้งถัดไป, top = คะแนนสูงสุดที่เคยถึง, first = รับรางวัลขั้นแรกถึงไปแล้วกี่ขั้น, won = วันที่รับรางวัลชนะครั้งแรกล่าสุด
  raid: { day: '', n: 0, week: '', dmg: 0, best: 0, part: 1, mine: 0, team: 0, old: null }, used: { tower: [], raid: [] }, // used = ทีมล่าสุดที่ผ่านหอคอย และทีมที่ทำดาเมจบอสโลกสูงสุดของสัปดาห์ (ใช้สรุปเมต้าในหน้าแอดมิน)  บอสโลก: old = { week, team } สัปดาห์ก่อนที่รอเลือดสุดท้ายจากเซิร์ฟเวอร์, n = ตีไปแล้ววันนี้, dmg/best = ดาเมจรวม/สูงสุดของสัปดาห์, part = เลือดบอสที่เห็นล่าสุด, mine/team = รับรางวัลไปแล้วกี่ขั้น
  swap: 0, swap2: 0, // ของชดเชย DATA.swaps: 1 = รอรับ, 0 = รับแล้วหรือไม่มีสิทธิ์ (เซฟเก่าที่ยังไม่มีช่องนี้คิดใน oldSwap)
  fest: { id: '', day: '', coin: 0, got: {}, buy: {}, gift: false }, frames: [], boxes: {}, // fest = อีเวนต์: got = วันนี้ทำไปกี่ครั้ง buy = แลกไปกี่ครั้ง, frames = กรอบรูปที่ได้มา (DATA.frames)
  book: [], // สมุดฮีโร่: id ฮีโร่ที่รับเพชรครั้งแรกไปแล้ว
  mail: [], // เลขของแจกจากแอดมินที่รับแล้ว (200 รายการล่าสุด)
  news: DATA.news, // เลขประกาศล่าสุดที่อ่านแล้ว (ผู้เล่นใหม่ไม่ต้องเห็นประกาศเก่า)
  mile: {}, // ภารกิจของตู้เรทอัพ: { ตู้: { n: สุ่มตู้นี้ไปกี่ครั้ง, got: รับไปแล้วกี่ขั้น } }
  acc: false, // เคยส่งขึ้นบัญชีแล้ว = ตัวจริงอยู่ในบัญชี เข้าบัญชีครั้งหน้ายึดเซฟในบัญชี (joined ใน ui.js) กันย้อนเซฟมาสุ่มใหม่
  era: -1, // เลขรอบของเซฟ เทียบกับเซิร์ฟเวอร์ (conf era ใน supabase/setup.sql) ต่ำกว่า = เซฟก่อนล้าง ใช้ต่อไม่ได้  -1 = เกมใหม่ที่ยังไม่รู้เลขรอบ (Member.stamp ใส่ให้) เซฟที่ไม่มีช่องนี้ = 0
  roll: 0, // ใส่ผลสุ่มจากสมุดบนเซิร์ฟเวอร์ถึงแถวไหนแล้ว (supabase/gacha.sql) 0 = ยังไม่เคยสุ่มบนเซิร์ฟเวอร์
  name: '', guide: 0, // ชื่อผู้เล่น และจำนวนภารกิจเริ่มต้นที่รับรางวัลแล้ว
  rate: 0, last: 0, auto: true, speed: 1, sound: true, kills: 0,
  eco: 2, // รุ่นของตัวเลขสมดุล (2 = เลิกโตแบบคูณทบ 2026-12-27) เซฟรุ่นเก่าแปลงด้วย toEco
});

// ชื่อผู้เล่น: ตัดอักขระควบคุมและเครื่องหมายที่ใช้ใน HTML ยาวไม่เกิน 16
const cleanName = v => typeof v === 'string' ? Array.from(v.normalize('NFC').replace(/[\p{C}<>&"'`]/gu, '').replace(/\s+/g, ' ').trim()).slice(0, 16).join('').trim() : '';
// เซฟก่อนมีภารกิจเริ่มต้น: เล่นพ้นบทแรกแล้วถือว่าทำครบ
const oldGuide = j => j.best > DATA.perBiome ? DATA.guide.length : 0;

// เช็คอินที่ยังเป็นรอบเก่า (7 วัน): เริ่มวันที่ 1 ของรอบใหม่ วันที่รับแล้วยังนับอยู่
// เซฟก่อนมี starGift: เพชรเลเวลฮีโร่ที่ถึงแล้วแต่ยังไม่ได้กดรับ จ่ายให้ครั้งเดียวตอนแปลง
const oldLv = (j, heroes) => { const got = j.lvGift && typeof j.lvGift === 'object' ? j.lvGift : {}; return Object.keys(heroes).filter(id => DATA.heroes[id] && !DATA.heroes[id].elf).reduce((a, id) => a + Math.max(0, DATA.lvGift.at.filter(l => heroes[id].lv >= l).length - (+got[id] || 0)) * DATA.lvGift.gems, 0); };
const oldCheck = c => c.r === DATA.checkin.length ? c : { day: c.day, n: 0, r: DATA.checkin.length };

const oldSwap = (j, w) => j.heroes && j.heroes[w.had] && !j.heroes[w.get] ? 1 : 0;

// ตรวจเซฟที่มาจากภายนอก (รหัสเซฟ หรือเซิร์ฟเวอร์สมาชิก): รับเฉพาะช่องและค่าที่รู้จัก เพราะค่าในเซฟถูกนำไปวาดหน้าจอ คืน null ถ้าใช้ไม่ได้
// เพิ่มช่องใหม่ใน newSave ต้องเพิ่มที่นี่ด้วย ไม่งั้นค่าหายตอนโหลดจากบัญชี
// ชั้นที่ผ่านแล้วของเซฟเดิม (10 ชั้น) -> 4 ระดับ  เซฟที่แปลงแล้วคืนค่าเดิม
const oldFloors = r => r.tiers === DATA.dungeon.floors.length ? r.floor : Object.fromEntries(Object.entries(r.floor || {}).map(([k, v]) => [k, DATA.dungeon.was.filter(n => v >= n).length]));
// เซฟก่อนเปลี่ยนตัวเลขสมดุล: ด่าน ดาว ฮีโร่ รูน เพชร อยู่ครบ  เลเวล สมบัติ ทอง ปรับเป็นระดับที่คนถึงด่านนั้นควรมีในสูตรใหม่ (ค่าจาก tests/gems.js)  ไม่เกินบท 2 ไม่ต้องแปลง
function toEco(s) {
  s.eco = 2; if (!(s.best > 20)) return s;
  const ref = Math.round(s.best * (1.2 + s.best / 800)), top = Math.max(1, ...Object.values(s.heroes).map(h => h.lv)), pay = DATA.costBase * grow(DATA.costGrow, ref);
  s.heroes = Object.fromEntries(Object.entries(s.heroes).map(([k, h]) => [k, { ...h, lv: Math.max(Math.min(h.lv, 20), Math.round(ref * h.lv / top)) }]));
  s.relics = Object.fromEntries(Object.entries(s.relics).map(([k, n]) => { const r = DATA.relics[k]; return [k, r ? Math.min(n, r.max || 1e5, Math.max(0, Math.floor(Math.log(pay / r.cost) / Math.log(r.grow)) + 1)) : n]; }));
  s.gold = Math.min(s.gold, pay * 30); s.rate = Math.min(s.rate, DATA.gold * grow(DATA.goldGrow, s.best - 1) * .6); return s;
}
// ฮีโร่ที่ยืมเพื่อนมา (ตัวที่ 5 ในดันเจี้ยนพิเศษ): { who: รหัสเพื่อน, name, id, lv, star }  แรงเท่าเจ้าของแต่ไม่มีรูน เพราะเซิร์ฟเวอร์ไม่ส่งรูน  ข้อมูลมาจากคนอื่น ต้องล้างก่อนใช้เสมอ
const palCode = v => typeof v === 'string' && /^[a-z0-9]{8}$/.test(v);
function cleanAlly(o) {
  if (!o || typeof o !== 'object' || !palCode(o.who) || typeof o.id !== 'string' || !Object.hasOwn(DATA.heroes, o.id) || DATA.heroes[o.id].elf) return null;
  const int = (v, max) => Math.min(max, Math.max(1, Math.floor(+v) || 1)); return { who: o.who, name: cleanName(o.name), id: o.id, lv: int(o.lv, 1e5), star: int(o.star, DATA.maxStar) };
}
// รายการตู้เรทอัพจากเซิร์ฟเวอร์ แทนของเดิมทั้งหมด (ตู้รวมอยู่เสมอ)  ตู้ที่มีฮีโร่ซึ่งเกมรุ่นนี้ไม่รู้จัก หรือไม่ออกจากกาชา = ข้าม  แก้ในตัวเดิมเพราะหลายที่จำ DATA.banners ไว้  en = ใช้ชื่ออังกฤษ
const BID = /^up_[a-z0-9_]{1,40}$/;
function setBanners(list, en) {
  const B = DATA.banners, ok = id => typeof id === 'string' && Object.hasOwn(DATA.heroes, id) && DATA.heroes[id].rare === 'SSR' && !soulOnly(id), ms = v => Number.isFinite(v) && v > 0 ? v : 0, text = v => typeof v === 'string' ? v.replace(/[<>&"'`]/g, '').trim().slice(0, 40) : '';
  for (const k of Object.keys(B)) if (k !== 'all') delete B[k];
  for (const b of Array.isArray(list) ? list : []) {
    if (!b || typeof b.id !== 'string' || !BID.test(b.id) || !ok(b.up) || !Array.isArray(b.ssr)) continue; const ssr = [...new Set([b.up, ...b.ssr])]; if (ssr.length < 2 || !ssr.every(ok)) continue;
    B[b.id] = { name: en && text(b.en) || text(b.name) || DATA.heroes[b.up].name, up: b.up, mul: 2, ssr, start: ms(b.start), stop: ms(b.stop) };
  }
}
// รอบเปิดของดันเจี้ยนพิเศษจากเซิร์ฟเวอร์ [{ id, start, stop }] เวลาเป็นมิลลิวินาที แทนวันเปิดในโค้ดทั้งหมด  ดันที่เกมรุ่นนี้ไม่รู้จักถูกข้าม  ไม่ใช่รายการ = กลับไปใช้วันในโค้ด
let soulRuns = null;
function setSouls(list) { const ok = v => Number.isFinite(v) && v > 0; soulRuns = Array.isArray(list) ? list.filter(r => r && typeof r.id === 'string' && Object.hasOwn(SOUL, r.id) && ok(r.start) && ok(r.stop) && r.stop > r.start).map(({ id, start, stop }) => ({ id, start, stop })).sort((a, b) => a.start - b.start) : null; }
function soulRounds(id) { if (soulRuns) return soulRuns.filter(r => r.id === id); const d = SOUL[id].start[api.server]; if (!d) return []; const start = Date.parse(d + 'T00:00:00+07:00') - (24 - DATA.resetHour) * 36e5; return [{ id, start, stop: start + DATA.souls.days * 864e5 }]; }
// วันที่เคยเปิดรวมทุกรอบจนถึงตอนนี้ (หน้าแอดมินใช้คิดเพดานตรวจเซฟ)
const soulDays = () => Object.keys(SOUL).flatMap(soulRounds).filter(r => r.start <= api.clock()).reduce((a, r) => a + Math.ceil((r.stop - r.start) / 864e5) + 1, 0);
// ภารกิจของตู้เรทอัพจากภายนอก: รับได้ไม่เกินขั้นที่ครบ  ตู้ที่ยังไม่รู้จักเก็บไว้ก่อน เพราะรายการตู้มาจากเซิร์ฟเวอร์ทีหลังเซฟได้
function cleanMile(j) {
  const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {}, int = (v, max) => typeof v === 'number' && Number.isFinite(v) ? Math.floor(Math.min(max, Math.max(0, v))) : 0;
  return Object.fromEntries(Object.keys(obj(j)).filter(b => BID.test(b)).slice(-300).map(b => { const q = obj(j[b]), n = int(q.n, 1e9); return [b, { n, got: int(q.got, DATA.mile.filter(m => m[0] <= n).length) }]; }));
}
// เขาวงกต: รอบที่ค้างอยู่ใช้ได้เฉพาะที่ทีมยังมีครบและทางเดินถูกต้อง ไม่งั้นทิ้งรอบ
function cleanMaze(j, heroes) {
  const M = DATA.maze, obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {}, arr = v => Array.isArray(v) ? v : [], num = (v, max) => typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(0, v)) : 0, int = (v, max) => Math.floor(num(v, max)), day = v => typeof v === 'string' && /^[\d-]{1,10}$/.test(v) ? v : '';
  const o = { v: obj(j).v === 1 ? 1 : 0, week: day(obj(j).week), n: int(obj(j).n, 1e4), best: {}, got: [...new Set(arr(obj(j).got).map(k => int(k, M.floors.length * M.tiers - 1)))], run: null }, r = obj(obj(j).run); for (let f = 1; f <= M.floors.length; f++) { const v = int(obj(obj(j).best)[f], M.rows * M.tiers); if (v) o.best[f] = v; }
  const squad = [...new Set(arr(r.squad))].filter(id => typeof id === 'string' && Object.hasOwn(heroes, id)).slice(0, M.squad), path = arr(r.path).map(c => int(c, M.cols - 1)).slice(0, M.rows), f = int(r.f, M.floors.length); if (!f || !day(r.week) || squad.length < M.min || squad.length !== arr(r.squad).length) return o;
  const open = ['', 'fight', 'boon', 'rare', 'spring', 'chest', 'shop', 'quiz'].includes(r.open) ? r.open : ''; if (open && !path.length) return o;
  o.run = { week: r.week, no: int(r.no, 1e4), f, lv: Math.max(1, int(r.lv, 1e6)), squad, team: arr(r.team).filter(id => squad.includes(id)).slice(0, DATA.slots.length), path, open, fl: int(r.fl, M.tiers - 1), coin: int(r.coin, 1e4), turn: int(r.turn, 1e3), buy: [...new Set(arr(r.buy).map(k => int(k, 9)))], end: ['win', 'lose'].includes(r.end) ? r.end : '',
    hp: Object.fromEntries(squad.map(id => [id, typeof obj(r.hp)[id] === 'number' ? num(r.hp[id], 1) : 1])), sk: Object.fromEntries(squad.map(id => [id, num(obj(r.sk)[id], 1)])), boons: Object.fromEntries(Object.keys(obj(r.boons)).filter(k => Object.hasOwn(M.boons, k)).map(k => [k, int(r.boons[k], 3)]).filter(q => q[1])) };
  return o;
}
function cleanSave(j) {
  const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {}, arr = v => Array.isArray(v) ? v : [], has = (o, k) => typeof k === 'string' && Object.hasOwn(o, k);
  const num = (v, d = 0, min = 0, max = Number.MAX_VALUE) => typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : d, int = (...a) => Math.floor(num(...a));
  const day = v => typeof v === 'string' && /^[\d-]{1,10}$/.test(v) ? v : '', pick = (v, D, f) => Object.fromEntries(Object.keys(obj(v)).filter(k => has(D, k)).map(k => [k, f(v[k], k)]));
  if (obj(j).v !== SAVE_VERSION) return null;
  const s = newSave(), hero = k => has(DATA.heroes, k), R = DATA.runes;
  const heroes = pick(j.heroes, DATA.heroes, (h, h0) => { const o = { lv: int(obj(h).lv, 1, 1, 1e5), star: int(obj(h).star, 1, 1, DATA.maxStar), dup: int(obj(h).dup, 0, 0, 1e5) }, u = obj(obj(h).used), lim = int(obj(h).lim, 0, 0, 1e5); if (lim && !DATA.heroes[h0].elf) o.lim = lim;
    if (DATA.heroes[h0].elf) { o.star = 1; o.dup = 0; } if (o.star > 1 && u.at === o.star) o.used = { at: o.star, own: int(u.own, 0, 0, 1e3), el: int(u.el, 0, 0, 1e3), seal: int(u.seal, 0, 0, 1e5), soul: int(u.soul, 0, 0, 1e5) }; return o; }); if (!Object.keys(heroes).length && (!j.heroes || Object.keys(j.heroes).length || int(j.pulls) || int(j.best) > 1)) return null; // ไม่มีฮีโร่ได้เฉพาะเซฟที่ยังไม่เคยอัญเชิญ
  s.heroes = heroes; s.team = arr(j.team).filter(k => has(heroes, k)); s.teams = s.teams.map((_, i) => arr(arr(j.teams)[i]).filter(k => has(heroes, k))); s.teamNo = int(j.teamNo, 0, 0, s.teams.length - 1); s.relics = pick(j.relics, DATA.relics, v => int(v, 0, 0, 1e5)); s.mats = pick(j.mats, DATA.mats, v => int(v, 0, 0, 1e9)); s.cards = pick(j.cards, DATA.cards, v => int(v, 0, 0, 1e6)); s.boxes = pick(j.boxes, DATA.boxes, v => int(v, 0, 0, 1e4));
  for (const k of ['gold', 'rate', 'last']) s[k] = num(j[k], s[k]);
  for (const k of ['gems', 'ticket', 'pity', 'pulls', 'ssr', 'kills']) s[k] = int(j[k], s[k], 0, 1e12);
  for (const k of ['stage', 'best', 'lvGem']) s[k] = int(j[k], 1, 1, 1e6); s.stage = Math.min(s.stage, s.best);
  s.era = int(j.era, 0, -1, 1e9); s.acc = j.acc === true; s.mile = cleanMile(j.mile); s.roll = int(j.roll, 0, 0, 1e9);
  for (const k of ['push', 'auto', 'sound']) if (typeof j[k] === 'boolean') s[k] = j[k];
  s.mail = [...new Set(arr(j.mail).filter(n => Number.isSafeInteger(n) && n > 0))].slice(-200);
  s.book = [...new Set(arr(j.book).filter(k => hero(k) && !DATA.heroes[k].elf))];
  for (const w of DATA.swaps) s[w.key] = int(j[w.key], oldSwap(j, w), 0, 1); s.news = int(j.news, 0, 0, DATA.news); s.name = cleanName(j.name); s.guide = int(j.guide, oldGuide(j), 0, DATA.guide.length);
  s.speed = int(j.speed, 1, 1, DATA.speed.plus); s.freeDay = day(j.freeDay); if (has(DATA.banners, j.banner)) s.banner = j.banner; if (hero(j.icon)) s.icon = j.icon; s.frames = [...new Set(arr(j.frames).filter(k => has(DATA.frames, k)))]; if (['', 'vip', 'plus'].includes(j.frame) || has(DATA.frames, j.frame)) s.frame = j.frame;
  const fe = obj(j.fest); if (fe.id === DATA.fest.id) s.fest = { id: fe.id, day: day(fe.day), coin: int(fe.coin, 0, 0, 1e5), got: pick(fe.got, DATA.fest.earn, v => int(v, 0, 0, 1e4)), buy: pick(fe.buy, DATA.fest.shop, (v, k) => int(v, 0, 0, DATA.fest.shop[k].max)), gift: fe.gift === true };
  const q = obj(j.quest), w = obj(j.shop), r = obj(j.runes), ids = new Set(), at = new Set();
  const miss = (q, D) => ({ day: day(q.day), ...pick(q, D, v => int(v, 0, 0, 1e9)), got: [...new Set(arr(q.got).filter(k => has(D, k)))] });
  s.quest = miss(q, DATA.quests); for (const t of ['week', 'month']) s[t] = miss(obj(j[t]), DATA.missions[t]);
  s.clearGift = int(j.clearGift, 0, 0, 1e5); s.starGift = Object.fromEntries(Object.entries(pick(j.starGift, DATA.heroes, v => int(v, 0, 0, DATA.starGift.length))).filter(([k, v]) => v && !DATA.heroes[k].elf)); if (j.starGift === undefined) s.gems += oldLv(j, heroes);
  s.shop = { ...Object.fromEntries(DATA.shop.filter(p => p.once).map(p => [p.id, w[p.id] === true])), until: num(w.until), plus: Math.min(num(w.plus), num(w.until)), day: day(w.day), plusDay: day(w.plusDay), receipts: arr(w.receipts).filter(k => typeof k === 'string' && /^[\w-]{1,80}$/.test(k)), player: typeof w.player === 'string' && /^[0-9a-f]{32}$/.test(w.player) ? w.player : '' };
  const list = arr(r.list).slice(0, R.bag + 50 + 12 * (Object.keys(DATA.heroes).length + HID.length + ELVES.length)).map(obj).filter(x => has(R.sets, x.set) && has(R.colors, x.c) && Number.isInteger(x.id) && x.id > 0 && !ids.has(x.id) && ids.add(x.id)).map(x => {
    const o = { id: x.id, set: x.set, c: x.c, star: int(x.star, 1, 1, R.maxStar), lv: int(x.lv, 0, 0, R.rate.length), sub: arr(x.sub).filter(p => Array.isArray(p) && has(R.stats, p[0])).slice(0, 3).map(p => [p[0], num(p[1], 0, 0, 1), ...(int(p[2]) ? [int(p[2], 1, 1, 1 + R.rate.length / R.subEvery)] : [])]), by: '', at: 0, lock: x.lock === true, g: x.g === 2 ? 2 : 1 }, slot = x.by + ':' + x.at, x4 = arr(x.x);
    if (o.star === R.maxStar && has(R.row4.kinds, x4[0]) && R.row4.kinds[x4[0]].colors.includes(o.c)) o.x = [x4[0], int(x4[1], 1, 1, R.row4.lv.length)];
    if (has(heroes, x.by) && R.slots[x.at] === x.c && !at.has(slot)) { at.add(slot); o.by = x.by; o.at = x.at; } return runeUp(o); });
  s.runes = { list, next: Math.max(int(r.next, 1, 1, 1e12), ...list.map(x => x.id + 1)), stone: int(r.stone), keys: int(r.keys, 0, 0, DATA.dungeon.keyHold), keyT: num(r.keyT), floor: pick(oldFloors(r), DATA.dungeons, v => int(v, 0, 0, DATA.dungeon.floors.length)), tiers: DATA.dungeon.floors.length };
  const mk = obj(j.matKeys); s.matKeys = { keys: int(mk.keys, DATA.dungeon.keyCap, 0, DATA.dungeon.keyHold), keyT: num(mk.keyT) }; // เกิน keyCap ได้ (เซฟเดิมและของแจก) แต่ไม่เติมเพิ่มจนกว่าจะใช้ไป
  const gr = obj(j.goldRun); s.goldRun = { day: day(gr.day), n: int(gr.n, 0, 0, DATA.dungeon.goldDaily + DATA.plus.gold), x: int(gr.x, 0, 0, 99) };
  const so = obj(j.soul); s.soul = { id: has(SOUL, so.id) ? so.id : '', start: day(so.start), day: day(so.day), n: int(so.n, 0, 0, DATA.souls.daily), win: int(so.win, 0, 0, 1e4), miss: int(so.miss, 0, 0, DATA.souls.pity - 1), help: [...new Set(arr(so.help).filter(palCode))].slice(0, DATA.souls.daily) };
  const ci = obj(j.checkin); s.checkin = oldCheck({ day: day(ci.day), n: int(ci.n, 0, 0, 1e6), r: int(ci.r) }); s.tower = int(j.tower, 0, 0, DATA.tower.max); s.maze = cleanMaze(j.maze, heroes);
  const ar = obj(j.arena); s.arena = { day: day(ar.day), n: int(ar.n, 0, 0, DATA.arena.cap), at: num(ar.at), week: day(ar.week), pts: int(ar.pts, DATA.arena.pts, DATA.arena.floor, 1e5), win: int(ar.win, 0, 0, 1e6), lose: int(ar.lose, 0, 0, 1e6), coin: int(ar.coin, 0, 0, 1e9),
    def: [...new Set(arr(ar.def).filter(k => has(heroes, k)))].slice(0, DATA.slots.length), buy: pick(ar.buy, DATA.arena.shop, v => int(v, 0, 0, 99)), log: arr(ar.log).filter(Array.isArray).slice(0, 10).map(l => [cleanName(l[0]), l[1] === true, int(l[2], 0, -999, 999)]),
    top: int(ar.top, 0, 0, 1e5), first: int(ar.first, 0, 0, DATA.arena.tiers.length), won: day(ar.won) };
  const us = obj(j.used); s.used = Object.fromEntries(['tower', 'raid'].map(k => [k, [...new Set(arr(us[k]).filter(id => has(heroes, id)))].slice(0, DATA.slots.length)]));
  const rd = obj(j.raid); s.raid = { day: day(rd.day), n: int(rd.n, 0, 0, DATA.raid.daily), week: day(rd.week), dmg: int(rd.dmg, 0, 0, 1e12), best: int(rd.best, 0, 0, 1e12), part: num(rd.part, 1, 0, 1), mine: int(rd.mine, 0, 0, DATA.raid.mine.length), team: int(rd.team, 0, 0, DATA.raid.team.length), old: rd.old && day(rd.old.week) ? { week: rd.old.week, team: int(rd.old.team, 0, 0, DATA.raid.team.length) } : null };
  return j.eco === 2 ? s : toEco(s);
}

// ค่าที่แอดมินแก้ได้ ใช้ร่วมกันทั้งเกมและหน้าแอดมิน (game/admin/)  ops = { add: { ช่อง: จำนวน }, set: { ช่อง: ค่า } }
// จดหมายจากทีมงาน: kind = ประเภท  รายการที่มี set หรือลดค่า = แก้ค่า (mailFix) มีผลทันที ไม่เข้ากล่องจดหมาย
const MAILS = { gift: 'ของขวัญ', thanks: 'สมนาคุณ', sorry: 'ชดเชย', info: 'แจ้งข่าว' };
const mailFix = ops => !!ops && (Object.keys(ops.set || {}).length > 0 || Object.values(ops.add || {}).some(v => typeof v === 'number' && v < 0));
const OPS = { gold: ['ทอง', s => [s, 'gold']], gems: ['เพชร', s => [s, 'gems']], ticket: ['ตั๋วสุ่ม', s => [s, 'ticket']], best: ['ด่านสูงสุด (2-1 = 11)', s => [s, 'best']], kills: ['EXP ผู้เล่น', s => [s, 'kills']],
  stone: ['หินเสริมรูน', s => [s.runes, 'stone']], 'key.rune': ['กุญแจดันรูน', s => [s.runes, 'keys']], 'key.mat': ['กุญแจวัตถุดิบ', s => [s.matKeys, 'keys']], 'key.gold': ['กุญแจดันทอง', s => [s.goldRun, 'x']], premium: ['วันพรีเมียม', null], plus: ['วันพรีเมียม+', null], 'arena.coin': ['เหรียญอารีน่า', s => [s.arena, 'coin']] };
for (const k in DATA.cards) OPS['card.' + k] = [DATA.cards[k], s => [s.cards, k]];
for (const k in DATA.boxes) OPS['box.' + k] = [DATA.boxes[k], s => [s.boxes, k]];
for (const k in DATA.mats) OPS['mat.' + k] = [DATA.mats[k], s => [s.mats, k]];
for (const k in DATA.relics) OPS['relic.' + k] = ['สมบัติ ' + DATA.relics[k].name + ' (เลเวล)', s => [s.relics, k]];
for (const k of [...Object.keys(DATA.heroes), ...HID]) for (const [f, t] of [['lv', 'เลเวล'], ['star', 'ดาว 1-15 (1 = เหลือง 4, 4 = ม่วง 1, 10 = แดง 1)'], ['dup', 'ตัวซ้ำ']]) OPS[`hero.${k}.${f}`] = [`${DATA.heroes[k].name}${DATA.heroes[k].rare === 'UR' ? ' (UR ทดสอบ)' : ''} ${t}`, s => [s.heroes[k] = s.heroes[k] || { lv: 1, star: 1, dup: 0 }, f]];
// รูนสำเร็จรูป rune.<ชุด>.<ออปชัน>_<สี>: 6 ดาว +15 ออปชันรองเหมือนกัน 3 แถวเต็มค่า จำนวน = กี่เม็ด เพิ่มได้อย่างเดียว ครั้งละไม่เกิน 10
const MADE = {};
for (const u in DATA.runes.sets) for (const c in DATA.runes.colors) for (const k of DATA.runes.colors[c].subs) {
  const id = `rune.${u}.${k}_${c}`, R = DATA.runes; MADE[id] = { u, c, subs: [k, k, k] }; OPS[id] = [`${R.colors[c].name} ${R.sets[u].name} 6 ดาว +15 ${R.stats[k].name} 3 แถว`, null];
}
// รูนสำเร็จรูปที่มีออปชันแถว 4 เลเวลสูงสุด rune4.<ชนิด>_<สี>.<ชุด>: แถว 1-3 เป็นคู่ออปชันของชนิดนั้น (ผู้ใช้สั่งให้ส่งเข้าบัญชีทดสอบ 2026-12-31 ใช้จากหน้าแอดมินเท่านั้น)
for (const k in DATA.runes.row4.kinds) for (const c of DATA.runes.row4.kinds[k].colors) for (const u in DATA.runes.sets) {
  const id = `rune4.${k}_${c}.${u}`, R = DATA.runes, X = R.row4, [a, b] = X.kinds[k].pair; MADE[id] = { u, c, subs: [a, b, a], x: [k, X.lv.length] };
  OPS[id] = [`${R.colors[c].name} ${R.sets[u].name} 6 ดาว +15 แถว 4 ${X.kinds[k].name} Lv.${X.lv.length}`, null];
}
const madeN = (s, { u, c, subs, x }) => s.runes.list.filter(r => r.set === u && r.c === c && r.star === DATA.runes.maxStar && r.lv === DATA.runes.rate.length && r.sub.length === 3 && r.sub.every((q, i) => q[0] === subs[i]) && String(r.x || '') === String(x || '')).length;
function madeAdd(s, { u, c, subs, x }, n) {
  const R = DATA.runes, roll = 3 + R.rate.length / R.subEvery; // 3 แถว + ครั้งที่อัปตอนตีบวกถึง +15
  for (let i = 0; i < Math.min(10, Math.floor(n)); i++) s.runes.list.push({ id: s.runes.next++, set: u, c, star: R.maxStar, lv: R.rate.length, sub: subs.map((k, j) => { const t = Math.floor((roll + 2 - j) / 3); return [k, R.stats[k].per * R.maxStar * t, t]; }), by: '', at: 0, lock: !!x, g: 2, ...(x && { x: [...x] }) });
}
// คืน { save: เซฟใหม่ที่ล้างค่าแล้ว, list: [[ช่อง, ก่อน, หลัง]] } ไม่แตะเซฟเดิม  ช่องที่ไม่รู้จักหรือค่าที่ไม่ใช่ตัวเลขถูกข้าม
function applyOps(save, ops, now = api.clock()) {
  const old = cleanSave(save), s = cleanSave(save), used = []; if (!s) return null;
  const days = x => Math.max(0, x.shop.until - now) / 864e5, read = (x, k) => { if (MADE[k]) return madeN(x, MADE[k]); if (k === 'premium') return Math.ceil(days(x)); if (k === 'plus') return Math.ceil(Math.max(0, x.shop.plus - now) / 864e5); const h = k.startsWith('hero.') && k.split('.'); if (h && !x.heroes[h[1]]) return 0; const [o, f] = OPS[k][1](x); return o[f] || 0; };
  for (const how of ['set', 'add']) for (const [k, v] of Object.entries((ops && ops[how]) || {})) {
    if (!Object.hasOwn(OPS, k) || typeof v !== 'number' || !Number.isFinite(v)) continue; if (!used.includes(k)) used.push(k);
    if (MADE[k]) { if (how === 'add') madeAdd(s, MADE[k], v); continue; }
    if (k === 'premium') { s.shop.until = Math.max(0, how === 'set' ? (v > 0 ? now + v * 864e5 : 0) : Math.max(now, s.shop.until) + v * 864e5); continue; }
    if (k === 'plus') { const w = s.shop, had = Math.max(now, w.plus); w.plus = Math.max(0, how === 'set' ? (v > 0 ? now + v * 864e5 : 0) : had + v * 864e5); if (w.plus > had) w.until = Math.max(now, w.until) + w.plus - had; continue; } // วันพรีเมียมเดิมต่อท้าย เหมือนตอนซื้อ
    const [o, f] = OPS[k][1](s); o[f] = how === 'set' ? v : (o[f] || 0) + v;
  }
  const out = cleanSave(s); return { save: out, list: used.map(k => [k, read(old, k), read(out, k)]).filter(x => x[1] !== x[2]) };
}

class Game {
  constructor(save, rnd) {
    this.s = Object.assign(newSave(), save || {}); if (save && save.era === undefined) this.s.era = 0; if (save && save.eco !== 2) toEco(this.s); this.s.runes.list.forEach(runeUp); if (save && save.guide === undefined) this.s.guide = oldGuide(save); if (save && save.news === undefined) this.s.news = 0; if (save && save.starGift === undefined) { this.s.gems += oldLv(save, this.s.heroes); delete this.s.lvGift; } if (save) for (const w of DATA.swaps) if (save[w.key] === undefined) this.s[w.key] = oldSwap(save, w);
    if (!Object.hasOwn(DATA.banners, this.s.banner)) this.s.banner = 'all'; // เซฟเก่าเลือกตู้ที่ลบไปแล้วค้างไว้: กลับไปตู้รวม ไม่งั้นหน้าอัญเชิญว่าง
    const r = this.s.runes; if (r.tiers !== DATA.dungeon.floors.length) this.s.runes = { ...r, floor: oldFloors(r), tiers: DATA.dungeon.floors.length };
    this.s.checkin = oldCheck(this.s.checkin); this.s.arena = { ...newSave().arena, ...this.s.arena };
    this.rnd = rnd || Math.random;
    this.ev = [];            // เหตุการณ์ให้หน้าจอหยิบไปวาด
    this.time = 0;
    this.scroll = 0;
    this.units = [];
    this.dg = null;          // ดันเจี้ยนที่กำลังสู้ { id, f }
    this.ally = null;        // ฮีโร่ที่ยืมเพื่อนมา อยู่ใน s.team ต่อท้ายเฉพาะรอบนั้น ค่าอ่านผ่าน who(id)
    this.rb = {};            // ผลรวมรูนของฮีโร่แต่ละตัว (คำนวณครั้งเดียวจนกว่าจะเปลี่ยนรูน)
    this.joinElves(); this.fixTeam(); this.syncUnits();
    this.startStage(this.s.stage);
  }
  emit(type, o) { if (this.ev.length < 300) this.ev.push(Object.assign({ type }, o)); }

  // ---------- ค่าพลัง
  relic(id) { return (this.s.relics[id] || 0) * DATA.relics[id].per; }
  relicMul(id) { return Math.pow(DATA.relics[id].mul, this.s.relics[id] || 0); }
  topLv() { return Math.max(1, ...Object.values(this.s.heroes).map(h => h.lv)); }
  relicOpen(id) { return !!this.s.relics[id] || this.topLv() >= (DATA.relics[id].need || 0); }
  // โบนัสทีมที่ได้จากรายชื่อฮีโร่ ids  { id, type: cls|same|allCls|allEl, key, n, add: { ค่า: เท่าไร } }
  bonds(ids = this.s.team) {
    const B = DATA.bonds, out = [], count = f => { const n = {}; for (const id of ids) { const k = DATA.heroes[id][f]; n[k] = (n[k] || 0) + 1; } return n; };
    const put = (type, key, n, d) => { if (n >= 2) out.push({ type, key, n, add: { [d.stat]: d.v[Math.min(n - 2, d.v.length - 1)] } }); };
    const c = count('cls'), e = count('kind');
    for (const k of Object.keys(DATA.classes)) put('cls', k, c[k] || 0, B.cls[k]);
    for (const k of Object.keys(DATA.elements)) put('same', k, e[k] || 0, B.same);
    if (Object.keys(DATA.classes).every(k => c[k])) out.push({ type: 'allCls', n: 4, add: B.allCls });
    if (Object.keys(DATA.elements).every(k => e[k])) out.push({ type: 'allEl', n: 4, add: B.allEl });
    return out;
  }
  bondSum(ids = this.s.team) {
    const k = ids.join(); if (this.bondKey === k) return this.bondVal;
    const o = { atk: 0, hp: 0, crit: 0, guard: 0, cd: 0 }; for (const b of this.bonds(ids)) for (const s of Object.keys(b.add)) o[s] += b.add[s];
    this.bondKey = k; return this.bondVal = o;
  }
  // team = ทีมที่ใช้คิดโบนัส (ฮีโร่ที่ไม่อยู่ในทีมไม่ได้โบนัส)
  isAlly(id) { return !!this.ally && this.ally.id === id; }
  who(id) { return this.isAlly(id) ? this.ally : this.s.heroes[id]; } // เลเวลและดาวของคนในสนาม (ตัวที่ยืมมาอาจเป็นฮีโร่ที่เรามีเองด้วย)
  withAlly(ally, fn) { const was = this.ally; this.ally = ally; try { return fn(); } finally { this.ally = was; } } // null = คิดเฉพาะของเราเอง ใช้ตอนวาดหน้าเมนู
  stat(id, team = this.s.team) {
    const bo = this.bondSum(team.includes(id) ? team : []);
    const d = DATA.heroes[id], h = this.who(id) || { lv: 1, star: 1 };
    const st = (1 + (h.star - 1) * DATA.starMul) * this.redMul(id) * this.relicMul('crown'), ru = this.runeStat(id), inn = this.dg && team.includes(id);
    return {
      atk: (inn ? 1 + this.raidSum('atk', d.kind) : 1) * d.atk * grow(DATA.lvUp, h.lv - 1) * st * (1 + this.relic('sword')) * this.relicMul('fang') * (1 + ru.atk) * (1 + bo.atk),
      hp: (inn ? 1 + this.raidSum('hp', d.kind) : 1) * d.hp * grow(DATA.lvUp, h.lv - 1) * st * (1 + this.relic('lotus')) * this.relicMul('phoenix') * (1 + ru.hp) * (1 + bo.hp),
      cd: d.cd * (1 - this.relic('bell')) * (1 - bo.cd) * (1 - ru.cdr),
    };
  }
  // สเตตัสรวมของฮีโร่ 1 ตัวให้หน้าจอแสดง  v = ค่าจริงตอนสู้, r = ส่วนที่ได้จากรูน (ค่าก่อนใส่รูน = v - r เสมอ)  สูตรต้องตรงกับ stat() land() unitAct() และตอนโดนตีใน fight()
  sheet(id) {
    const d = DATA.heroes[id], t = this.stat(id), r = this.runeStat(id), p = this.sk(id, 'passive') || {}, n = this.sk(id, 'normal'), bo = this.bondSum(this.s.team.includes(id) ? this.s.team : []);
    const add = (v, k) => ({ v: v + r[k], r: r[k] }), crit = add((p.crit || (d.melee ? .08 : 0)) + (n.crit || 0) + bo.crit, 'crit'), multi = add(n.multi || 0, 'multi'), every = d.every / (1 + r.aspd);
    for (const q of [crit, multi]) { const base = Math.min(1, q.v - q.r); q.v = Math.min(1, q.v); q.r = q.v - base; } // โอกาสไม่เกิน 100%
    return { atk: { v: t.atk, r: t.atk - t.atk / (1 + r.atk) }, hp: { v: t.hp, r: t.hp - t.hp / (1 + r.hp) }, def: add(0, 'def'), every: { v: every, r: every - d.every }, cd: { v: t.cd, r: t.cd - t.cd / (1 - r.cdr) }, care: add(0, 'care'),
      crit, cdmg: add(p.critMul || 2, 'cdmg'), multi, counter: add(p.counter || 0, 'counter'), regen: add(n.healSelf || 0, 'regen'), boss: add(0, 'boss') };
  }
  // ร่างตามขั้นดาว: '' ปกติ, 'purple', 'red' (ใช้ต่อท้ายชื่อไฟล์ภาพ)
  form(id) { const h = this.who(id), i = starInfo(h ? h.star : 1); return i.tier ? i.id : ''; }
  awake(id) { return this.form(id) === 'red'; }
  redMul(id, star = this.who(id)?.star || 1) { return starInfo(star).tier && starInfo(star).id === 'red' && DATA.redMul[DATA.heroes[id].rare] || 1; }
  starGain(id) { const n = this.s.heroes[id].star; return (1 + n * DATA.starMul) / (1 + (n - 1) * DATA.starMul) * this.redMul(id, n + 1) / this.redMul(id, n); } // ดาวถัดไปแรงขึ้นกี่เท่า

  // ---------- อัพดาว
  mat(k) { return this.s.mats[k] || 0; }
  // ราคาของดาวถัดไป: slot = จำนวนตัวละคร, own = ในนั้นต้องเป็นตัวซ้ำของตัวเองกี่ตัว, mat/n/have = หินที่ใช้ (ดาวเหลืองไม่มี)  คืน null ถ้าดาวเต็ม
  starCost(id) {
    const h = this.s.heroes[id]; if (!h || h.star >= DATA.maxStar || DATA.heroes[id].elf) return null;
    const i = starInfo(h.star + 1), q = DATA.starUp[i.id], o = { slot: slotNeed(h.star), own: ownNeed(DATA.heroes[id].rare, h.star) }; if (!q) return o;
    o.mat = q.mat === 'seal' ? DATA.heroes[id].kind : q.mat; o.n = q.n[i.n - 1]; o.have = this.mat(o.mat); return o;
  }
  // ตัวละครที่ใส่ช่องได้: ตัวเดียวกันก่อน แล้ว N R SR ธาตุเดียวกัน (ม่วงขึ้นไป)  นับเฉพาะตัวซ้ำ ฮีโร่ที่มีอยู่ไม่หาย
  feedList(id) {
    const c = this.starCost(id), H = DATA.heroes, r = k => DATA.helper.indexOf(H[k].rare); if (!c) return [];
    const l = c.mat ? this.owned().filter(k => k !== id && !H[k].elf && H[k].kind === H[id].kind && r(k) >= 0).sort((a, b) => r(a) - r(b)) : [];
    const o = [id, ...l].map(k => ({ id: k, have: this.s.heroes[k].dup || 0 })), k = H[id].kind;
    if (c.mat && this.s.cards[k]) o.splice(1, 0, { id: 'card_' + k, card: k, have: this.s.cards[k] }); return o; // การ์ดใช้อย่างอื่นไม่ได้ จึงใช้ก่อนตัวช่วย
  }
  feedHave(id) { return this.feedList(id).reduce((a, x) => a + x.have, 0); }
  // ตัวซ้ำของตัวเองที่ต้องเก็บไว้ใช้กับดาวหลังจากดาวถัดไป
  ownLater(id, from = this.s.heroes[id].star + 1) { let n = 0; for (let i = from; i < DATA.maxStar; i++) n += ownNeed(DATA.heroes[id].rare, i); return n; }
  // เลือกให้อัตโนมัติ: ตัวซ้ำของตัวเองเท่าที่ดาวนี้บังคับ > การ์ดธาตุ > N R SR (ระดับต่ำก่อน)  คืนรายชื่อเท่าที่มี ไม่เกินจำนวนช่อง
  // N R SR: ตัวซ้ำของตัวเองที่ดาวต่อไปบังคับ เก็บไว้หยิบท้ายสุด  SSR ที่ไม่ได้บังคับหยิบท้ายสุด  safe = ไม่หยิบเลย ปล่อยช่องว่างไว้ (หน้าจอใช้แบบนี้เสมอ ผู้เล่นต้องแตะใส่เอง)
  feedPlan(id, safe) {
    const c = this.starCost(id); if (!c) return []; const [me, ...l] = this.feedList(id), fill = (k, n) => Array(Math.max(0, Math.min(n, c.slot))).fill(k), must = Math.min(me.have, c.own);
    const ssr = topRare(id), own = { id, have: me.have - must }, late = Math.min(own.have, this.ownLater(id)), r = x => x.card ? -1 : DATA.helper.indexOf(DATA.heroes[x.id].rare);
    const rest = (ssr ? l : [...[{ id, have: own.have - late }, ...l].sort((a, b) => r(a) - r(b)), { id, have: late }]).flatMap(x => fill(x.id, x.have)).slice(0, c.slot - c.own);
    return [...fill(id, must), ...rest, ...(ssr && !safe ? fill(id, own.have) : [])].slice(0, c.slot);
  }
  matReady(id) { const c = this.starCost(id); return !!c && (!c.mat || c.have >= c.n); }
  starReady(id) { return this.matReady(id) && this.feedHave(id) >= this.starCost(id).slot && this.s.heroes[id].dup >= this.starCost(id).own; }
  // pick = รายชื่อตัวละครที่ใส่ในช่อง (ซ้ำชื่อได้) ไม่ใส่ = เลือกให้  สำเร็จเสมอ
  starUp(id, pick = this.feedPlan(id)) {
    if (!this.matReady(id)) return null; const c = this.starCost(id), h = this.s.heroes[id], l = this.feedList(id);
    if (pick.length !== c.slot || pick.filter(k => k === id).length < c.own || pick.some(k => { const x = l.find(x => x.id === k); return !x || --x.have < 0; })) return null;
    const from = h.star, a = this.stat(id); for (const k of pick) { const x = l.find(x => x.id === k); if (x.card) this.s.cards[x.card]--; else this.s.heroes[k].dup--; } if (c.mat) this.s.mats[c.mat] -= c.n;
    const u = usedOf(id, h), own = pick.filter(k => k === id).length; u.own += own; u.el += pick.length - own; if (c.mat) u[c.mat === 'soul' ? 'soul' : 'seal'] += c.n; u.at = ++h.star; h.used = u;
    this.runeChanged(); return { id, from, star: h.star, tierUp: starInfo(h.star).tier > starInfo(from).tier, a, b: this.stat(id) };
  }
  // รีเซ็ตดาวจะได้อะไรคืน: { star: ดาวหลังรีเซ็ต, dup: ตัวซ้ำของตัวเอง, card, n: จำนวนการ์ด, mats }  null = ไม่มีดาวให้รีเซ็ต
  resetGain(id) {
    const h = this.s.heroes[id]; if (!h || h.star <= 1) return null;
    const full = h.star <= GOLD || DATA.reset.full.includes(DATA.heroes[id].rare), u = usedOf(id, h); // ตัวที่อัพก่อนมีบันทึก: คืนตัวซ้ำให้พออัพกลับดาวเดิม โดยหักจากภูตธาตุ จำนวนรวมเท่าเดิม
    { let need = 0; for (let i = 1; i < h.star; i++) need += ownNeed(DATA.heroes[id].rare, i); const d = Math.min(u.el, Math.max(0, need - u.own)); u.own += d; u.el -= d; }
    const o = { star: full ? 1 : GOLD, dup: u.own - (full ? 0 : GOLD - 1), card: DATA.heroes[id].kind, n: u.el, mats: {}, gems: this.awake(id) ? this.resetFee() : 0 }; // gems = ค่ารีเซ็ต
    for (const [k, v] of [[o.card, u.seal], ['soul', u.soul]]) { const n = Math.floor(v * DATA.reset.mat); if (n) o.mats[k] = n; }
    return o;
  }
  resetStar(id) {
    const o = this.resetGain(id), h = this.s.heroes[id]; if (!o || this.s.gems < o.gems) return null; this.s.gems -= o.gems; h.star = o.star; h.dup = (h.dup || 0) + o.dup; delete h.used; if (o.n) this.s.cards[o.card] = (this.s.cards[o.card] || 0) + o.n; this.joinElves();
    for (const k in o.mats) this.s.mats[k] = this.mat(k) + o.mats[k]; this.runeChanged(); return o;
  }
  // รีเซ็ตเลเวลกลับไป 1 ได้ทองที่ใช้อัปคืน (คิดจากราคาปัจจุบันของแต่ละเลเวล) ไม่แตะดาว รูน และเพชรเลเวลที่รับไปแล้ว  0 = ยังเลเวล 1
  lvBack(id) { const h = this.s.heroes[id]; return h && h.lv > 1 ? Math.floor(costTo(h.lv) * DATA.reset.gold) : 0; }
  resetLv(id) { const n = this.lvBack(id); if (!n) return 0; this.s.heroes[id].lv = 1; this.s.gold += n; this.runeChanged(); return n; }
  // ---------- ย่อยฮีโร่: เฉพาะตัวซ้ำ ฮีโร่ที่มีอยู่ไม่หาย
  // spare = ส่วนที่เหลือใช้: N R SR เก็บไว้พออัพดาวเหลืองของตัวเอง ถ้าเป็นม่วงแล้วเก็บส่วนที่ดาวแดงบังคับด้วย  SSR เก็บไว้พออัพจนดาวเต็ม (ไม่มีตัวอื่นแทนได้เท่าตัวเอง)
  // เรียง N R SR SSR (ตัวหายากอยู่ท้าย กันเผลอย่อย) ระดับเดียวกันเรียงตามธาตุ
  meltList() {
    const EL = Object.keys(DATA.elements), at = id => DATA.helper.concat('SSR', 'UR').indexOf(DATA.heroes[id].rare) * 10 + EL.indexOf(DATA.heroes[id].kind);
    return this.owned().filter(id => this.s.heroes[id].dup > 0).sort((a, b) => at(a) - at(b)).map(id => {
      const h = this.s.heroes[id], H = DATA.heroes[id], ssr = topRare(id), keep = ssr ? slotLeft(h.star) : Math.max(0, DATA.starsPerTier - DATA.starStart + 1 - h.star) + (starInfo(h.star).tier ? this.ownLater(id, h.star) : 0);
      return { id, have: h.dup, val: DATA.melt[H.rare], mat: ssr ? 'soul' : H.kind, spare: Math.max(0, h.dup - keep) }; });
  }
  // pick = { id: จำนวน }  คืนหินที่จะได้ { ชื่อหิน: จำนวน } หรือ null ถ้าเลือกไม่ถูกต้อง
  meltGain(pick) {
    const l = this.meltList(), o = {}; for (const [id, n] of Object.entries(pick)) { const x = l.find(x => x.id === id); if (!x || !Number.isInteger(n) || n < 1 || n > x.have) return null; o[x.mat] = (o[x.mat] || 0) + n * x.val; }
    return Object.keys(o).length ? o : null;
  }
  meltHeroes(pick) {
    const o = this.meltGain(pick); if (!o) return null;
    for (const id in pick) this.s.heroes[id].dup -= pick[id]; for (const k in o) this.s.mats[k] = this.mat(k) + o[k]; return o;
  }
  // ย่อย N R SR ธาตุเดียวกันส่วนที่เหลือใช้ (ระดับต่ำก่อน) ให้หินธาตุพอดาวม่วงถัดไปของ id โดยเหลือตัวไว้ใส่ช่องครบ  ไม่พอ = ไม่ย่อยเลย (ใช้กับผู้เล่น AI และตัวจำลอง ผู้เล่นเลือกย่อยเองเสมอ)
  meltFor(id) {
    const c = this.starCost(id); if (!c || !c.mat || c.mat === 'soul' || c.have >= c.n) return false;
    let need = c.n - c.have, free = this.feedHave(id) - c.slot; const pick = {};
    for (const x of this.meltList()) if (x.mat === c.mat && x.id !== id) { const n = Math.min(x.spare, free, Math.ceil(need / x.val)); if (n > 0) { pick[x.id] = n; need -= n * x.val; free -= n; } }
    return need <= 0 && !!this.meltHeroes(pick);
  }
  sk(id, kind) { return skillAt(id, kind, this.who(id).star); }
  // พลังรายตัว: hit = ส่วนจากโจมตี, live = ส่วนจากชีวิต  พลังทีม = รวมทุกตัว
  powerOf(ids = this.s.team) { const bo = this.bondSum(ids); return ids.map(id => { const t = this.stat(id, ids), r = this.runeStat(id); return { id, hit: t.atk * this.sideUp(id) / DATA.heroes[id].every * 8 * (1 + r.aspd) * (1 + r.multi) * (1 + Math.min(1, r.crit + bo.crit) * (1 + r.cdmg)), live: t.hp * (1 + r.def) / (1 - bo.guard) / (1 - r.tough) }; }); }
  power(ids) { return this.powerOf(ids).reduce((a, r) => a + r.hit + r.live, 0); }
  // เลเวลเกินเพดาน = Infinity (อัปไม่ได้จนกว่าจะปลดหรืออัพดาว)
  cost(id, n = 1) {
    const lv = this.s.heroes[id].lv; return n > this.lvRoom(id) ? Infinity : costTo(lv + n) - costTo(lv);
  }
  // เพดานเลเวลตอนนี้  h.lim = เพดานที่ปลดไว้ (เลขเลเวล ไม่บวกทบกับดาว)  คนที่เลเวลเกินอยู่ก่อนไม่โดนลด
  lvCap(id) { const h = this.s.heroes[id], t = starInfo(h.star); return h.star >= DATA.maxStar ? Infinity : Math.max(DATA.lvCap.base[t.tier], h.lim || 0, h.lv); }
  lvRoom(id) { return this.lvCap(id) - this.s.heroes[id].lv; }
  // เลเวลสูงสุดของฮีโร่ในไอดี (ไม่นับตัวที่ยืมเพื่อน) และเลเวลที่ปลดไปได้ไกลสุดของฮีโร่ตัวนี้ (ลงตัวกับ step เสมอ)
  topLv() { return Math.max(1, ...Object.values(this.s.heroes).map(h => h.lv)); }
  capMax(id) { const C = DATA.lvCap; return Math.max(C.max[starInfo(this.s.heroes[id].star).tier], Math.floor(this.topLv() / C.step) * C.step); }
  // ปลดจนสุดแล้ว ต้องอัพดาวหรือพาตัวนำขึ้นก่อน
  capFull(id) { return this.lvCap(id) >= this.capMax(id); }
  // ปลดขีดจำกัด: null = ยังไม่ถึงเพดานหรือปลดไม่ได้
  capCost(id) {
    if (!this.s.heroes[id] || DATA.heroes[id].elf || this.lvRoom(id) || this.capFull(id)) return null; const C = DATA.lvCap, from = this.lvCap(id), to = (Math.floor(from / C.step) + 1) * C.step, mat = DATA.heroes[id].kind;
    const gold = Math.ceil((costTo(to) - costTo(to - C.step)) * C.gold), n = Math.ceil(to / 100) * C.stone; return { from, to, gold, mat, n, have: this.mat(mat), ok: this.s.gold >= gold && this.mat(mat) >= n };
  }
  capUp(id) { const c = this.capCost(id); if (!c || !c.ok) return null; this.s.gold -= c.gold; this.s.mats[c.mat] = c.have - c.n; this.s.heroes[id].lim = c.to; return c; }
  relicCost(id, n = 1) {
    const r = DATA.relics[id], lv = this.s.relics[id] || 0; let c = 0;
    for (let i = 0; i < n; i++) c += Math.ceil(r.cost * Math.pow(r.grow, lv + i));
    return c;
  }
  relicLeft(id) { const m = DATA.relics[id].max; return m ? Math.max(0, m - (this.s.relics[id] || 0)) : Infinity; }
  relicBuy(id) { const left = this.relicLeft(id); let n = 0; while (n < left && this.relicCost(id, n + 1) <= this.s.gold) n++; return n; }
  relicUp(id, n = 1) {
    if (!DATA.relics[id] || !this.relicOpen(id) || n < 1 || n > this.relicLeft(id)) return false;
    const c = this.relicCost(id, n); if (c > this.s.gold) return false;
    this.s.gold -= c; this.s.relics[id] = (this.s.relics[id] || 0) + n; return true;
  }
  maxBuy(id) {
    if (!this.lvRoom(id)) return 0;
    const lv = this.s.heroes[id].lv, top = this.s.gold + costTo(lv); if (!(costTo(lv + 1) <= top)) return 0;
    let a = 1, b = 2; while (b < 1e4 && costTo(lv + b) <= top) { a = b; b *= 2; }
    while (b - a > 1) { const m = a + b >> 1; if (costTo(lv + m) <= top) a = m; else b = m; }
    return Math.min(a, this.lvRoom(id));
  }
  levelUp(id, n) {
    if (!this.s.heroes[id] || n < 1) return false;
    const c = this.cost(id, n);
    if (c > this.s.gold) return false;
    const before = this.stat(id).hp;
    this.s.gold -= c; this.s.heroes[id].lv += n;
    const u = this.units.find(u => u.id === id);
    if (u) { u.max = this.stat(id).hp; if (!u.dead) u.hp = Math.min(u.max, u.hp + u.max - before); this.emit('levelup', { x: u.x, y: u.y }); }
    return true;
  }

  // ---------- ด่าน
  // ระดับความยากที่กำลังสู้อยู่ (ด่านปกติ หรือชั้นของดันเจี้ยน)
  // เลเวลผู้เล่น: มอนสเตอร์ 1 ตัว = 1 EXP คิดจาก s.kills โดยตรง เลเวลแรกใช้ expBase แล้วเพิ่มทีละ expStep (ไม่มีผลกับพลัง)
  playerExp(k = this.s.kills) {
    const a = DATA.expStep / 2, b = DATA.expBase - a, n = Math.floor((-b + Math.sqrt(b * b + 4 * a * k)) / (2 * a) + 1e-9);
    return { lv: n + 1, now: k - (a * n * n + b * n), need: DATA.expBase + DATA.expStep * n };
  }
  // เลเวลผู้เล่นเพิ่ม = ได้เพชร (เซฟเก่าได้ย้อนหลังครั้งเดียว)
  levelGems() {
    const lv = this.playerExp().lv, n = lv - this.s.lvGem; if (n <= 0) return;
    this.s.lvGem = lv; this.s.gems += n * DATA.gemLevel; this.emit('plevel', { lv, gems: n * DATA.gemLevel });
  }
  // ---------- ภารกิจรายวัน
  // ภารกิจเริ่มต้นข้อที่ทำอยู่ { ...ข้อมูลใน DATA.guide, i, now } ครบแล้วได้ null
  guideNow() {
    const s = this.s, d = DATA.guide[s.guide]; if (!d) return null;
    const now = { pull: () => s.pulls, lv: () => this.topLv(), stage: () => s.best - 1, relic: () => Object.values(s.relics).reduce((a, b) => a + b, 0), rune: () => Object.keys(s.runes.floor).filter(id => this.dgType(id) === 'rune').length }[d.id]();
    return Object.assign({}, d, { i: s.guide, now: Math.min(now, d.n) });
  }
  claimGuide() { const g = this.guideNow(); if (!g || g.now < g.n) return null; this.s.guide++; return this.gain({ gems: g.gems || 0, ticket: g.ticket || 0 }); } // คืนของที่ได้ หรือ null
  setName(v) { const n = cleanName(v); if (n) this.s.name = n; return !!n; }
  // t = day week month  ของวันใช้ today จากหน้าจอ ของสัปดาห์และเดือนใช้นาฬิกาเกม
  questList(t = 'day') { return t === 'day' ? DATA.quests : DATA.missions[t]; }
  quest(today, t = 'day') {
    const k = t === 'day' ? 'quest' : t; if (t !== 'day') { const d = arenaDay(api.clock()); today = t === 'week' ? d.week : d.day.slice(0, 7); }
    if (this.s[k].day !== today) this.s[k] = { day: today, got: [] }; return this.s[k];
  }
  // นับความคืบหน้าของภารกิจทุกแบบ (k = ชื่อใน DATA.quests DATA.missions)
  count(k, n = 1) { for (const q of [this.s.quest, this.s.week, this.s.month]) q[k] = (q[k] || 0) + n; this.festCount(k, n); }
  // ---------- อีเวนต์ (DATA.fest)  on = ยังเปิดอยู่ (รวมช่วงร้าน), open = เก็บพลุได้, left = เก็บได้อีกกี่วัน, shop = ร้านเปิดอีกกี่วัน (นับวันนี้ด้วย), wait = อีกกี่วันเริ่ม
  festAt(now = api.clock()) {
    const F = DATA.fest, start = F.start[api.server] || ''; if (!start) return { on: false, open: false, left: 0, shop: 0, wait: 0 };
    const n = Math.round((Date.parse(arenaDay(now).day) - Date.parse(start)) / 864e5), all = F.days + F.after; return { on: n >= 0 && n < all, open: n >= 0 && n < F.days, left: n < 0 ? 0 : Math.max(0, F.days - n), shop: n < 0 ? 0 : Math.max(0, all - n), wait: Math.max(0, -n) };
  }
  // null = ไม่ได้อยู่ในช่วงอีเวนต์
  festBox(now = api.clock()) {
    if (!this.festAt(now).on) return null; const F = DATA.fest, { day } = arenaDay(now); let b = this.s.fest;
    if (!b || b.id !== F.id) b = this.s.fest = { id: F.id, day, coin: 0, got: {}, buy: {}, gift: false }; if (b.day !== day) { b.day = day; b.got = {}; } return b;
  }
  festCount(k, n = 1) {
    const e = DATA.fest.earn[k]; if (!e || !this.s.shop || !this.festAt().open) return 0; const b = this.festBox(), was = this.festGot(k); // เกินเพดานของวันไม่นับ
    b.got[k] = Math.min(e.max / e.give * e.per, (b.got[k] || 0) + n); const v = this.festGot(k) - was; b.coin += v; return v;
  }
  festGot(k) { const e = DATA.fest.earn[k], b = this.festBox(); return b ? Math.floor((b.got[k] || 0) / e.per) * e.give : 0; } // วันนี้ได้จากช่องนี้กี่ดอก
  festLogin() { return !this.noHero() && !this.festGot('login') ? this.festCount('login') : 0; }
  festGift() { const b = this.festBox(); if (!b || b.gift || this.noHero()) return null; b.gift = true; return this.gain(DATA.fest.gift); }
  festReady() { const b = this.festBox(); return !!b && !this.noHero() && (!b.gift || this.festAt().open && !this.festGot('login')); } // มีของให้กดรับ
  festCan(k) { const q = DATA.fest.shop[k], b = this.festBox(); return !!q && !!b && !this.noHero() && b.coin >= q.cost && (b.buy[k] || 0) < q.max && !(q.get.frame && this.s.frames.includes(q.get.frame)); }
  // คืนของที่ได้, { full } = คลังรูนเต็ม ไม่เสียพลุ (ถ้ามีรูนในร้าน), null = แลกไม่ได้
  festBuy(k) {
    if (!this.festCan(k)) return null; const q = DATA.fest.shop[k], b = this.festBox(); if (q.get.rune && this.bagFull()) return { full: true };
    b.coin -= q.cost; b.buy[k] = (b.buy[k] || 0) + 1; if (q.get.frame) { this.s.frames.push(q.get.frame); this.s.frame = q.get.frame; return { ...q.get }; } return this.gain(q.get);
  }
  canQuest(k, today, t = 'day') { const q = this.quest(today, t), d = this.questList(t)[k]; return !!d && q[k] >= d.n && !q.got.includes(k); }
  // คืนของที่ได้ หรือ null
  claimQuest(k, today, t = 'day') { if (!this.canQuest(k, today, t)) return null; this.s[t === 'day' ? 'quest' : t].got.push(k); const { text, n, ...p } = this.questList(t)[k]; return this.gain(p); }
  // ---------- ตั๋วสุ่มจากการผ่านด่านท้ายบทครั้งแรก  คืนจำนวนตั๋วที่ได้
  clearTicket(ch) { const c = DATA.clearGift; return ch > 0 && (ch <= c.first || ch % c.every === 0) ? c.ticket : 0; } // ตั๋วของบทที่ ch (บทที่ไม่แจกได้ 0)
  clearList() { const l = [], top = Math.floor((this.s.best - 1) / DATA.perBiome); for (let i = this.s.clearGift + 1; i <= top; i++) if (this.clearTicket(i)) l.push(i); return l; } // บทที่ผ่านแล้วและรอรับ
  clearNext() { let i = Math.max(this.s.clearGift, Math.floor((this.s.best - 1) / DATA.perBiome)) + 1; while (!this.clearTicket(i)) i++; return i; } // บทแจกตั๋วถัดไปที่ยังไม่ผ่าน
  claimClear() { const l = this.clearList(), n = l.reduce((a, i) => a + this.clearTicket(i), 0); if (l.length) this.s.clearGift = l[l.length - 1]; this.s.ticket += n; return n; }
  // ---------- เพชรจากดาวฮีโร่: ขั้นที่ถึงแล้วแต่ยังไม่ได้รับ  รับแล้วรีเซ็ตดาวมาอัพใหม่ไม่ได้ซ้ำ
  starSteps(id) { const h = this.s.heroes[id]; return h && !DATA.heroes[id].elf ? DATA.starGift.slice(this.s.starGift[id] || 0).filter(g => h.star >= g.star) : []; }
  claimStar(id) { const l = this.starSteps(id), n = l.reduce((a, g) => a + g.gems, 0); if (n) { this.s.starGift[id] = (this.s.starGift[id] || 0) + l.length; this.s.gems += n; } return n; }
  // ---------- รางวัลอารีน่าที่ถึงขั้นนั้นครั้งแรก
  firstReady() { const a = this.arenaBox(), n = this.arenaOpen() ? DATA.arena.tiers.filter(t => a.top >= t.from).length : 0; return DATA.arena.tiers.slice(a.first, n).filter(t => t.first); }
  claimFirst() { const l = this.firstReady(), n = l.reduce((a, t) => a + t.first, 0); if (n) { this.s.arena.first = DATA.arena.tiers.indexOf(l[l.length - 1]) + 1; this.s.gems += n; } return n; }
  // จำนวนรางวัลที่รอกดรับ แยกตามแท็บของหน้าภารกิจ และกดรับทั้งหมด (คืนรายการของที่ได้)
  deeds(today) {
    const n = {}; for (const t of ['day', 'week', 'month']) n[t] = Object.keys(this.questList(t)).filter(k => this.canQuest(k, today, t)).length;
    n.feat = this.clearList().length + this.firstReady().length + this.owned().reduce((a, id) => a + this.starSteps(id).length, 0); return n;
  }
  claimDeeds(today) {
    const out = []; for (const t of ['day', 'week', 'month']) for (const k of Object.keys(this.questList(t))) { const o = this.claimQuest(k, today, t); if (o) out.push(o); }
    const c = this.claimClear(); if (c) out.push({ ticket: c });
    const g = this.claimFirst() + this.owned().reduce((a, id) => a + this.claimStar(id), 0); if (g) out.push({ gems: g }); return out;
  }
  // ---------- สมุดฮีโร่ (ภูตธาตุไม่นับ เพราะไม่ได้มาจากการอัญเชิญ)
  bookReady() { return [...Object.keys(DATA.heroes), ...SOON].filter(id => this.s.heroes[id] && !this.s.book.includes(id)); }
  // รับเพชรของฮีโร่ตัวเดียว หรือทุกตัวที่รับได้ (ไม่ใส่ id)  คืนเพชรที่ได้
  claimBook(id) { const l = this.bookReady().filter(k => !id || k === id), n = l.reduce((a, k) => a + DATA.book[DATA.heroes[k].rare], 0); this.s.book.push(...l); this.s.gems += n; return n; }
  // ---------- เช็คอินรายวัน
  checkAt() { return this.s.checkin.n % DATA.checkin.length; } // ช่องถัดไปที่จะรับ (นับจาก 0)
  canCheck(today) { return !this.noHero() && this.s.checkin.day !== today; }
  claimCheck(today) { if (!this.canCheck(today)) return null; const p = DATA.checkin[this.checkAt()]; this.s.checkin = { ...this.s.checkin, day: today, n: this.s.checkin.n + 1 }; this.count('check'); return this.gain(p); }
  // ให้รางวัล  { gems, ticket: ตั๋วสุ่ม, gold: เท่ามอนสเตอร์กี่ตัวของด่านสูงสุด, stone, mat: { ชื่อ: จำนวน }, card: ภูตธาตุกี่ตัว (สุ่มธาตุ), hero: ระดับ (สุ่มฮีโร่ 1 ตัว), rune: ดาว (สุ่มชุด), runeN: กี่เม็ด (ไม่ใส่ = 1) }  คืนของที่ได้จริง
  prize(p) { return p.gold ? Object.assign({}, p, { gold: Math.ceil(this.killGold(this.s.best) * p.gold) }) : p; }
  gain(p) {
    const s = this.s, o = Object.assign({}, this.prize(p)); s.gems += o.gems || 0; s.ticket += o.ticket || 0; s.gold += o.gold || 0; for (const k in o.mat) s.mats[k] = this.mat(k) + o.mat[k]; for (const k in o.box) s.boxes[k] = (s.boxes[k] || 0) + o.box[k];
    if (o.card) { const l = Object.keys(DATA.cards), n = o.card; o.card = {}; for (let i = 0; i < n; i++) { const k = l[Math.floor(this.rnd() * l.length)]; o.card[k] = (o.card[k] || 0) + 1; s.cards[k] = (s.cards[k] || 0) + 1; } this.joinElves(); }
    if (o.hero) o.hero = this.giveHero(o.hero);
    if (o.rune) { const l = Object.keys(DATA.runes.sets), star = o.rune, full = this.bagFull(); o.runes = Array.from({ length: o.runeN || 1 }, () => { const r = this.newRune(star, l[Math.floor(this.rnd() * l.length)]); if (!full) s.runes.list.push(r); else { r.melted = true; o.stone = (o.stone || 0) + this.runeStones(r); } return r; }); o.rune = o.runes[0]; }
    for (const k in o.key) { const have = this.keys(k); this.keyBox(k).keys = have + o.key[k]; } // เกินเต็มได้
    s.runes.stone += o.stone || 0; return o;
  }
  // ---------- หอคอย  ระหว่างสู้ dg = { id: 'tower', f }
  towerNext() { return this.s.tower < DATA.tower.max ? this.s.tower + 1 : 0; } // ชั้นที่ต้องผ่านต่อไป ครบแล้วได้ 0
  // ทีมนี้ผ่านกติกาของชั้นไหม
  towerOk(f, ids) {
    const r = towerFloor(f).rule, H = DATA.heroes; if (!ids.length) return false; if (!r) return true;
    return r.ssr !== undefined ? ids.filter(topRare).length <= r.ssr : ids.filter(id => r.el ? H[id].kind === r.el : H[id].cls === r.cls).length >= 2;
  }
  // ข้อมูลของที่ที่กำลังสู้ (ดันเจี้ยนหรือชั้นของหอคอย)
  place(dg = this.dg) { return dg.id === 'maze' ? this.mazeRoom(dg) : dg.id === 'tower' ? towerFloor(dg.f) : SOUL[dg.id] || DATA.dungeons[dg.id]; }
  level() { return !this.dg ? this.s.stage : this.dg.id === 'tower' || this.dg.id === 'maze' ? this.place().lv : SOUL[this.dg.id] ? DATA.souls.lv : this.floorLv(this.dg.id, this.dg.f); }
  floorLv(id, f) { const F = DATA.dungeon.floors[f - 1]; return this.dgType(id) === 'rune' ? F.rune : F.lv; } // ความยากของระดับ f เท่ากับด่านไหน ดันรูนแยกจากดันอื่น (ผู้ใช้กำหนด 2027-01-02)
  sceneStage() { return this.dg ? this.place().scene : this.s.stage; }
  biome(st) { if (st === undefined) { if (this.dg) return this.place(); st = this.s.stage; } return ((st - 1) % DATA.perBiome < DATA.bossEvery ? HALF : DATA.biomes)[Math.floor((st - 1) / DATA.perBiome) % DATA.biomes.length]; }
  isBossStage(st) { if (st === undefined) { if (this.dg) return !this.place().calm; st = this.s.stage; } return st % DATA.bossEvery === 0; }
  goldMul() { return (1 + this.relic('purse') + (this.premium() ? DATA.premium.gold : 0)) * this.relicMul('hourglass'); }
  killGold(st = this.dg && (this.dg.id === 'tower' || this.dg.id === 'maze') ? Math.min(this.level(), this.s.best) : this.level()) { return DATA.gold * grow(DATA.goldGrow, st - 1) * this.goldMul(); }

  // ---------- ทีมลงสนาม  s.team เรียงจากหน้าสุดไปหลังสุด ผู้เล่นจัดลำดับเองได้
  // lineUp = ลำดับแนะนำ: สายป้องกัน > ตีใกล้ > ตีไกล
  lineUp(ids) { const all = Object.keys(DATA.heroes), rank = id => (DATA.heroes[id].cls === 'defense' ? 0 : DATA.heroes[id].melee ? 1 : 2) * 100 + all.indexOf(id); return ids.slice().sort((a, b) => rank(a) - rank(b)); }
  // แทรกคนใหม่ในจุดที่เหมาะ โดยไม่ขยับลำดับที่จัดไว้
  joinTeam(ids, id) { const i = ids.findIndex(k => this.lineUp([k, id])[0] === id); return i < 0 ? [...ids, id] : [...ids.slice(0, i), id, ...ids.slice(i)]; }
  owned() { return [...Object.keys(DATA.heroes), ...HID, ...ELVES].filter(id => this.s.heroes[id]); }
  // ได้ภูตธาตุตัวแรก = ภูตตัวนั้นเข้าร่วมถาวร (ใช้อัพดาวจนหมดก็ไม่หาย) ไม่หักจำนวน  รอจนมีฮีโร่จริงก่อน ไม่งั้นข้ามการอัญเชิญครั้งแรก
  joinElves() { if (!this.noHero()) for (const k in this.s.cards) if (this.s.cards[k] > 0 && !this.s.heroes['elf_' + k]) this.s.heroes['elf_' + k] = { lv: 1, star: 1, dup: 0 }; }
  bench() { return this.owned().filter(id => !this.s.team.includes(id)); }
  // เซฟเก่าที่ยังไม่มีทีม: เอาตัวที่พลังสูงสุดลงให้เอง
  fixTeam() {
    const s = this.s, own = this.owned(), n = DATA.slots.length, ok = l => [...new Set(Array.isArray(l) ? l : [])].filter(id => own.includes(id)).slice(0, n);
    s.teams = [0, 1, 2].map(i => ok((s.teams || [])[i])); if (!s.teams[s.teamNo]) s.teamNo = 0;
    if (!s.teams[s.teamNo].length) { const t = ok(s.team); s.teams[s.teamNo] = t.length ? t : this.lineUp(own.sort((a, b) => this.power([b]) - this.power([a])).slice(0, n)); }
    s.team = s.teams[s.teamNo];
  }
  // เปลี่ยนทีมที่ใช้ลงด่าน แล้วเริ่มด่านเดิมใหม่ (ระหว่างสู้ดันเจี้ยนเปลี่ยนไม่ได้)
  setTeam(ids) { return !this.dg && this.setTeams(this.s.teams.map((t, i) => i === this.s.teamNo ? ids : t), this.s.teamNo); }
  // บันทึกทั้ง 3 ทีม  no = ทีมที่ใช้ลงด่าน (ห้ามว่าง) ถ้ากำลังสู้ดันเจี้ยน ทีมใหม่จะลงสนามเมื่อจบ
  // สลับเลเวล: ตัวที่เข้าแทน (to) ได้เลเวลของตัวที่ถูกแทน (from) ส่วน from ได้เลเวลเดิมของ to  ทองรวมเท่าเดิม  ติดเพดานดาว = ส่วนเกินคืนเป็นทอง  null = ไม่ต้องสลับ (to สูงกว่าหรือเท่ากันอยู่แล้ว)
  lvGive(to, from) {
    const a = this.s.heroes[to], b = this.s.heroes[from]; if (!a || !b || to === from || b.lv <= a.lv) return null;
    const lv = Math.min(b.lv, this.lvCap(to)); return lv > a.lv ? { to, from, lv, left: a.lv, back: Math.floor((costTo(b.lv) - costTo(lv)) * DATA.reset.gold) } : null;
  }
  lvSwap(list) { const out = []; for (const m of list) { const g = this.lvGive(m.to, m.from); if (g) { this.s.heroes[g.to].lv = g.lv; this.s.heroes[g.from].lv = g.left; out.push(g); } } return out; }
  // ลองสลับดูโดยไม่แตะเซฟ (หน้าจัดทีมก่อนกดบันทึก)
  lvTry(list, fn) { const h = this.s.heroes, was = list.flatMap(m => [m.to, m.from]).filter(id => h[id]).map(id => [id, h[id].lv]); try { return fn(this.lvSwap(list)); } finally { for (const [id, lv] of was) h[id].lv = lv; } }
  // swaps = [{ to, from }] สลับเลเวลตอนเปลี่ยนตัว ทำพร้อมบันทึกทีม  ระหว่างสู้ดันเจี้ยนไม่สลับ
  setTeams(teams, no, swaps = []) {
    const l = teams.map(t => [...new Set(t)]);
    if (l.length !== this.s.teams.length || !l[no] || !l[no].length || l.some(t => t.length > DATA.slots.length || t.some(id => !this.s.heroes[id] || !DATA.heroes[id]))) return false;
    this.s.teams = l; this.s.teamNo = no;
    if (swaps.length && !this.dg) { for (const g of this.lvSwap(swaps)) this.s.gold += g.back; this.runeChanged(); }
    if (!this.dg && l[no].join() !== this.s.team.join()) this.startStage(this.s.stage, true);
    return true;
  }
  spot(id) { return this.isAlly(id) ? DATA.allySlot : DATA.slots[this.s.team.indexOf(id)]; }
  syncUnits() {
    this.units = this.units.filter(u => this.s.team.includes(u.id));
    for (const u of this.units) u.y = this.spot(u.id).y;
    for (const id of this.s.team) {
      if (this.units.some(u => u.id === id)) continue;
      const d = DATA.heroes[id], hp = this.stat(id).hp;
      this.units.push({ id, x: this.spot(id).x - 160, y: this.spot(id).y, hp, max: hp, cd: .3 + this.rnd() * .4, sk: d.cd * .4, act: null, t: 0, dead: false, moving: true, hurt: 0 });
    }
    this.units.sort((a, b) => this.s.team.indexOf(a.id) - this.s.team.indexOf(b.id));
  }
  startStage(st, quiet, dg = null) {
    const mz = dg && dg.id === 'maze', was = this.dg && this.dg.id === 'maze'; if (was && !mz) { if (!this.mazeDone) this.mazeKeep(); this.emit('maze', { win: this.mazeWon }); } if (mz || was) { this.mz = mz ? this.mazeBoons() : null; this.rb = {}; }
    this.ally = dg && dg.ally || null; const own = mz ? dg.squad : this.s.teams[dg ? dg.team : this.s.teamNo], t = this.ally ? [...own, this.ally.id] : own; if (t !== this.s.team) { this.s.team = t; this.syncUnits(); } // เข้าออกดันเจี้ยนสลับทีมให้เอง
    this.meterNew(st, dg);
    this.dg = dg; this.s.stage = st; this.wave = 0; this.mons = []; this.shots = []; this.jobs = [];
    this.stageT = 0; this.stageGold = 0; this.boss = null; this.duel = false;
    for (const u of this.units) { u.max = this.stat(u.id).hp; u.hp = u.max; u.risen = false; this.clearFx(u); if (u.dead) { u.dead = false; u.x = -60; } }
    if (dg && dg.id === 'tower') { this.wave = DATA.wavesPerStage - 1; this.units.forEach((u, i) => { u.sk = Math.min(u.sk, DATA.tower.ready + i * .7); }); } // หอคอยเข้าฉากบอสทันที อัลติเกือบพร้อมทุกคน
    if (mz) this.mazeEnter(dg);
    for (const u of this.units) { const v = this.runeStat(u.id).charge; if (v) u.sk = Math.max(0, u.sk - this.stat(u.id).cd * v); } // รูนแถว 4 ร่ายไว
    this.phase = 'run'; this.phaseT = 1.5;
    this.meter.gate = this.bossGate();
    if (dg) this.emit('dungeon', { id: dg.id, f: dg.f }); else if (!quiet) this.emit('stage', { st });
  }
  // ---------- สถิติการต่อสู้ (ไม่อยู่ในเซฟ)  meter = รอบนี้, meterOld = รอบก่อน  นับเวลาเฉพาะตอนสู้ ดาเมจนับก่อนหักโล่ เท่ากับตัวเลขที่ลอยขึ้น
  // who[id] = { out ทำได้, in รับ (รวมที่โล่กัน), block โล่กัน, heal ฟื้นเลือดให้ทีม (ผู้รักษาได้แต้ม นับเฉพาะที่เลือดเพิ่มจริง รวมดูดเลือดและชุบชีวิต), leech ส่วนที่ดูดเลือดคืนตัวเองตอนตี }  tap = แตะช่วยตี  boss bossT = ดาเมจและเวลาช่วงสู้บอส  end = 'win' | 'fail'
  meterNew(st, dg) {
    const m = this.meter; if (m && m.t > 0 && (m.end || m.t > 2)) this.meterOld = m;
    this.meter = { st, dg: dg && { id: dg.id, f: dg.f }, t: 0, tap: 0, boss: 0, bossT: 0, end: '', gate: null, who: Object.fromEntries(this.units.map(u => [u.id, { out: 0, in: 0, block: 0, heal: 0, leech: 0 }])) };
  }
  meterAdd(id, k, v) { const w = this.meter.who; (w[id] = w[id] || { out: 0, in: 0, block: 0, heal: 0, leech: 0 })[k] += v; }
  // เติมเลือดให้ w แล้วจดให้คนรักษา by  leech = ดูดเลือดคืนตัวเองตอนตี (อารีน่าใช้ meter ของแต่ละฝั่งด้วย)
  // แรงรักษาและโล่ของ by: บุกยึด + รูนของตัวเอง + รูนแถว 4 เมตตาของทุกคนในทีม
  careOf(by) { return 1 + this.raidSum('care') + (by ? this.runeStat(by).care + this.s.team.reduce((a, id) => a + this.runeStat(id).mercy, 0) : 0); }
  mend(w, v, by, leech) { if (!leech) v *= this.careOf(by); if (this.mz) v *= DATA.maze.mend; const was = w.hp; w.hp = Math.min(w.max, w.hp + v); const got = w.hp - was; if (by && got > 0 && this.meter) { this.meterAdd(by, 'heal', got); if (leech) this.meterAdd(by, 'leech', got); } }
  // รวมผลให้หน้าจอ: dps = ดาเมจต่อวินาที, hurt = รับต่อวินาที, bossDps = เฉพาะช่วงสู้บอส (0 = ยังไม่ได้สู้บอสนานพอ)
  meterSum(m = this.meter) {
    const t = Math.max(1, m.t), l = Object.entries(m.who), sum = k => l.reduce((a, [, w]) => a + w[k], 0), out = sum('out') + m.tap, took = sum('in'), cure = sum('heal');
    return { t: m.t, out, in: took, dps: out / t, hurt: took / t, heal: cure, hps: cure / t, tap: m.tap / t, bossDps: m.bossT >= 2 ? m.boss / m.bossT : 0,
      rows: l.map(([id, w]) => ({ id, ...w, dps: w.out / t, part: out ? w.out / out : 0, hurt: took ? w.in / took : 0, cure: cure ? w.heal / cure : 0 })) };
  }
  // บอสของด่านนี้ หรือด่านบอสถัดไป: เลือดรวม เวลา และดาเมจต่อวินาทีที่ต้องทำให้ทัน (ยังไม่คิดธาตุ)
  bossGate() {
    const st = this.dg ? this.level() : Math.ceil(this.s.stage / DATA.bossEvery) * DATA.bossEvery, b = this.dg ? this.biome() : this.biome(st), D = duelOf(b);
    const n = b.heroes ? b.heroes.reduce((a, id) => a + D.hp * D.hpBy[DATA.heroes[id].cls] * gearHp(gearOf(b, id)), 0) : 1, hp = this.foe(st).hp * DATA.bossHp * n, time = b.heroes ? D.time : this.mz ? DATA.maze.time.boss : DATA.bossTime;
    return { st, hp, time, dps: hp / time };
  }
  // ชีวิตและพลังโจมตีของมอนสเตอร์ธรรมดาที่เลขด่านนี้
  foe(st) { const [h, a] = this.dg ? [0, 0] : DATA.stageGrow, up = (g, x) => grow([g[0], g[1] + x], st - 1); const z = this.dg && this.place().foe || [1, 1]; return { hp: DATA.monHp * up(DATA.monHpGrow, h) * z[0], atk: DATA.monAtk * up(DATA.monAtkGrow, a) * z[1] }; }
  spawn() {
    const st = this.level(), b = this.biome(), last = this.wave === DATA.wavesPerStage - 1;
    const { hp, atk } = this.foe(st);
    this.mons = []; this.duel = false;
    for (const u of this.up()) { const v = this.sk(u.id, 'passive').waveShield; if (v) { this.passive(u); this.up().forEach(w => this.shield(w, v, 1e9, u.id)); } }
    if (last && b.heroes) { // ทีมฮีโร่ในหอคอย: ยืนกลับด้านกับทีมเรา ใช้โจมตีปกติและอัลติของตัวเอง
      const D = duelOf(b); this.duel = true; this.bossT = D.time; this.duelT = 3;
      b.heroes.forEach((id, i) => { const h = DATA.heroes[id], s = this.spot2(i), r = gearOf(b, id), v = hp * DATA.bossHp * D.hp * D.hpBy[h.cls] * gearHp(r); this.mons.push({ kind: id, hero: id, star: b.star, el: h.kind, x: s.x + 300, tx: s.x, y: s.y, hp: v, max: v, atk: atk * DATA.bossAtk * D.atk * D.atkBy[h.cls] * (r ? 1 + r.atk : 1), cd: 1 + i * .3, every: (h.every || 1.8) / (r ? 1 + r.aspd : 1), sk: h.cd * .35, gear: r, hurt: 0, t: 0, act: 0, lord: !!b.soul, crit: r ? r.crit : D.crit || 0, cdmg: r ? r.cdmg : D.cdmg || 0 }); });
      this.emit('boss', { name: b.bossName, duel: true });
    } else if (last && this.isBossStage()) {
      this.boss = { kind: b.boss, boss: true, x: 620, tx: 372, y: 4, hp: hp * DATA.bossHp, max: hp * DATA.bossHp, atk: atk * DATA.bossAtk, cd: 2, every: 2.3, hurt: 0, t: 0, act: 0 };
      this.boss.el = DATA.monEl[b.boss]; this.mons.push(this.boss); this.bossT = this.mz ? DATA.maze.time.boss : DATA.bossTime;
      this.emit('boss', { name: b.bossName });
    } else {
      const n = 2 + (st > 2 ? 1 : 0) - (this.wave === 0 && st > 2 && this.rnd() < .4 ? 1 : 0);
      for (let i = 0; i < n; i++) {
        const kind = b.mons[Math.floor(this.rnd() * b.mons.length)];
        this.mons.push({ kind, el: DATA.monEl[kind], x: 560 + i * 54, tx: 306 + i * 56, y: [2, 12, -6][i], hp, max: hp, atk, cd: 1.1 + this.rnd() * .9, every: 1.8, hurt: 0, t: this.rnd() * 9, act: 0 });
      }
    }
  }
  spot2(i) { const s = DATA.slots[i]; return { x: 480 - s.x, y: s.y }; }
  alive() { return this.mons.filter(m => m.hp > 0); }
  nearest() { let b = null; for (const m of this.mons) if (m.hp > 0 && (!b || m.x < b.x)) b = m; return b; }

  hit(m, dmg, o = {}) {
    if (!m || m.hp <= 0) return;
    if (m.vulnT > 0) dmg *= 1 + m.vuln;
    const crit = o.crit || false; if (crit) dmg *= o.critMul || 2;
    dmg = Math.min(DATA.dmgCap, dmg * (.92 + this.rnd() * .16));
    if (o.by) this.meterAdd(o.by, 'out', dmg); else this.meter.tap += dmg; if (m.boss || m.hero) this.meter.boss += dmg;
    if (m.shield > 0) { const k = Math.min(m.shield, dmg); m.shield -= k; dmg -= k; }
    m.hp -= dmg; m.hurt = .16;
    if (!dmg) this.emit('block', { x: m.x, y: m.y }); else this.emit('dmg', { x: m.x, y: m.y, v: dmg, crit, boss: m.boss || !!m.hero, man: !!m.hero, kind: o.kind, adv: o.adv || 0, by: o.mark ? o.by : '', again: !!(o.mark && this.again) }); // by = ใครโจมตีปกติ ใช้วาดรอยอาวุธ (hit.js) อัลติไม่ใส่  again = ครั้งที่สองของตีซ้ำ (เสียง)
    if (m.hp <= 0 && m.lord) this.riseUp(null, m);
    if (m.hp <= 0) {
      m.hp = 0; m.die = .45; this.s.kills++; this.count('kill'); if (m.boss) this.count('boss'); this.levelGems();
      const g = this.killGold() * (m.boss ? DATA.bossGold : 1);
      this.s.gold += g; this.stageGold = (this.stageGold || 0) + g;
      this.emit('kill', { x: m.x, y: m.y, g, boss: m.boss }); if (this.mz && this.mz.feast) for (const w of this.up()) w.hp = Math.min(w.max, w.hp + w.max * this.mz.feast);
    }
  }
  // ฮีโร่ตี: รวมโอกาสคริ ความแรงคริ และแรงใส่บอสจากรูน
  strike(id, m, dmg, o = {}) {
    if (!m || m.hp <= 0) return false;
    const r = this.runeStat(id), crit = this.rnd() < (o.chance || 0) + r.crit + this.bondSum().crit, el = DATA.heroes[id].kind;
    this.hit(m, dmg * this.sideUp(id) * (m.boss || m.lord ? 1 + r.boss : 1) * elemMul(el, m.el), { by: id, mark: o.mark, kind: o.kind, adv: versus(el, m.el), crit, critMul: (o.critMul || 2) + r.cdmg }); if (o.mark && m.gear && m.hp > 0 && !(m.stunT > 0) && this.rnd() < m.gear.counter) { const u = this.up().find(w => w.id === id); if (u) { this.emit('proc', { x: u.x, y: u.y, text: 'โดนสวนกลับ!' }); this.wound(u, m, m.atk, true); } }
    if (crit && this.mz && this.mz.bolt && !(this.time < this.boltT)) { const l = this.alive().filter(w => w !== m), w = l[Math.floor(this.rnd() * l.length)] || (m.hp > 0 ? m : null); if (w) { this.boltT = this.time + .25; this.emit('proc', { x: w.x, y: w.y, text: 'ฟ้าผ่า!' }); this.hit(w, this.stat(id).atk * this.mz.bolt, { by: id, kind: 'tap' }); } } // พรซุส เว้นอย่างน้อย .25 วินาที
    return crit;
  }
  sideUp(id) { const r = this.runeStat(id); return 1 + (DATA.heroes[id].melee ? r.melee : r.range); } // รูนแถว 4 คมดาบ (ตีใกล้) ศรแม่น (ตีไกล) คูณดาเมจทุกแบบของตัวนั้น
  later(t, fn) { this.jobs.push({ t, fn }); }
  // ---------- ชิ้นส่วนที่ EFFECT และพาสซีฟใช้
  once(q, fn) { this.later(q.at || .5, fn); }
  times(q, fn) { for (let i = 0; i < (q.n || 1); i++) this.later((q.at || .5) + i * (q.gap || .12), fn); }
  hitOpt(u, q) { return { kind: DATA.heroes[u.id].kind, chance: q.chance, critMul: q.critMul }; }
  up() { return this.units.filter(u => !u.dead); }
  atk(u) { return this.stat(u.id).atk * (u.buffT > 0 ? 1 + u.buff : 1) * (this.dg && u.weakT > 0 ? 1 - u.weak : 1) * (this.mz && this.mz.rage ? 1 + this.mz.rage * (1 - u.hp / u.max) : 1); }
  heal(w, part, by, leech) { const h = w.max * part; this.mend(w, h, by, leech); this.emit('heal', { x: w.x, y: w.y, v: h }); }
  // รักษาคนที่เจ็บหนักสุด (เต็มทุกคนแล้ว = ไม่ทำอะไร)
  healLow(part, by) { const l = this.up().filter(w => w.hp < w.max).sort((a, b) => a.hp / a.max - b.hp / b.max)[0]; if (l) this.heal(l, part, by); return !!l; }
  // โล่ไม่บวกทบ ใช้อันที่หนากว่า
  shield(w, part, t = 1e9, by = '') { const v = w.max * part * this.careOf(by); if (v < (w.shield || 0)) return; w.shield = v; w.shieldT = t; this.emit('shield', { x: w.x, y: w.y }); }
  revive(w, part, by) { Object.assign(w, { dead: false, hp: 0, act: null, t: 0 }); this.mend(w, w.max * part, by); this.emit('revive', { x: w.x, y: w.y }); }
  // พาสซีฟ rise: ชีวิตหมดครั้งแรกของด่านแล้วลุกทันที ไม่นับว่าล้ม (โดนชุบแล้วก็ไม่ได้สิทธิ์ใหม่)  m = บอสดันเจี้ยนพิเศษที่มีพาสซีฟนี้
  riseUp(u, m) { const v = (m ? skillAt(m.hero, 'passive', m.star) : this.sk(u.id, 'passive')).rise, w = m || u; if (!v || w.risen) return false; w.risen = true; w.hp = w.max * Math.min(1, v); this.emit('rise', { x: w.x, y: w.y, v: w.hp }); return true; }
  // ดีบัฟไม่บวกทบ อันที่แรงกว่าชนะ
  weaken(m, q) { for (const k of ['vuln', 'weak']) if (q[k] && !(m[k + 'T'] > 0 && m[k] > q[k])) { m[k] = q[k]; m[k + 'T'] = q[k + 'T']; } }
  // m = มอนสเตอร์ หรือฮีโร่อีกฝั่งในอารีน่า (บอสโลก noStun = ไม่ติดมึน)
  stun(m, t) {
    if (!m || m.hp <= 0 || m.stunT > 0 || m.stunCd > 0) return; if (m.noStun) return this.emit('proc', { x: m.x, y: m.y, text: 'ต้านมึน!' });
    m.stunT = t * (m.boss || m.lord ? DATA.stun.boss : 1); m.stunCd = m.stunT + DATA.stun.gap; m.cd = Math.max(m.cd || 0, .6); this.emit('stun', { x: m.x, y: m.y });
  }
  clearFx(u) { u.stunT = u.stunCd = u.shield = u.shieldT = u.tauntT = u.buffT = u.regenT = u.vulnT = u.weakT = 0; }
  // นับถอยหลังผลที่มีเวลา
  tickFx(dt) {
    for (const u of this.units) {
      if (u.regenT > 0 && !u.dead) this.mend(u, u.max * u.regen * Math.min(dt, u.regenT), u.regenBy);
      for (const k of ['shieldT', 'tauntT', 'buffT', 'regenT', 'stunT', 'stunCd']) if (u[k] > 0) u[k] -= dt;
      if (u.shield && !(u.shieldT > 0)) u.shield = 0;
      if (this.dg) for (const k of ['vulnT', 'weakT']) if (u[k] > 0) u[k] -= dt; // คำสาปจากบอสดันเจี้ยนพิเศษ
    }
    for (const m of this.mons) for (const k of m.u ? ['vulnT', 'weakT'] : ['vulnT', 'weakT', 'stunT', 'stunCd']) if (m[k] > 0) m[k] -= dt; // m.u = ฮีโร่อีกฝั่งในอารีน่า นับมึนที่ฝั่งตัวเองแล้ว
  }

  tap() {
    const now = this.time; if (this.phase !== 'fight' || now - (this.tapT || -1) < .11) return false;
    this.tapT = now; const m = this.nearest(); if (!m) return false;
    this.hit(m, this.units.reduce((a, u) => a + this.stat(u.id).atk, 0) * .15, { kind: 'tap' });
    return true;
  }

  // อัลติออโต้ควรใช้ตอนนี้ไหม
  wantUlt(u) { const n = this.sk(u.id, 'ult').need; return !n || this.units.some(w => w.dead || w.hp / w.max < n); }
  cast(id) {
    const u = this.units.find(u => u.id === id);
    if (!u || u.dead || u.sk > 0 || this.phase !== 'fight' || !this.alive().length) return false;
    const q = this.sk(id, 'ult'), a = this.atk(u) * (1 + this.raidSum('ult')) * (1 + this.runeStat(id).ult); if (!q.do) return false; // ภูตธาตุไม่มีอัลติ
    this.count('ult'); u.sk = this.stat(id).cd * (1 - (q.refund || 0)); u.act = 'attack'; u.t = 0; u.rush = 1; u.pending = false; u.cd = Math.max(u.cd, .9);
    this.emit('skill', { id, x: u.x, y: u.y, name: q.name, awake: this.awake(id), n: q.n, look: q.look });
    for (const k of q.do) EFFECT[k](this, u, q, a); if (q.plus) for (const k of q.plus.do) EFFECT[k](this, u, q.plus, a);
    // รูนฟื้นชีวิตเมื่อโจมตี: อัลติที่ทำดาเมจฟื้น 1 ครั้งต่อการใช้ ไม่นับทุกฮิต (ผู้ใช้กำหนด 2026-12-30)
    if (ultHits(q)) this.once(q, () => { const r = this.runeStat(id).regen; if (r && !u.dead) this.mend(u, u.max * r, id, true); });
    for (const w of this.up()) { const h = w !== u && this.sk(w.id, 'passive').allyUlt; if (h && this.healLow(h, w.id)) this.passive(w); }
    return true;
  }

  // ---------- เดินเวลา
  tick(dt) {
    if (!this.s.team.length) return; // ยังไม่ได้อัญเชิญฮีโร่คนแรก
    this.time += dt; this.stageT += dt; this.tickFx(dt);
    for (const j of this.jobs) j.t -= dt;
    const due = this.jobs.filter(j => j.t <= 0); this.jobs = this.jobs.filter(j => j.t > 0); due.forEach(j => j.fn());
    for (const m of this.mons) { m.t += dt; m.hurt = Math.max(0, m.hurt - dt); m.act = Math.max(0, m.act - dt); if (m.die) m.die = Math.max(.0001, m.die - dt); if (m.x > m.tx) m.x = Math.max(m.tx, m.x - 210 * dt); }

    if (this.phase === 'run') {
      this.scroll += 95 * dt; this.phaseT -= dt;
      for (const u of this.units) this.moveTo(u, this.spot(u.id).x, dt, true);
      if (this.phaseT <= 0) { this.spawn(); this.phase = 'enter'; }
    } else if (this.phase === 'enter') {
      this.scroll += 95 * dt;
      for (const u of this.units) this.moveTo(u, this.spot(u.id).x, dt, true);
      if (this.mons.every(m => m.x <= m.tx)) this.phase = 'fight';
    } else if (this.phase === 'fight') this.fight(dt);
    else if (this.phase === 'clear' || this.phase === 'fail') {
      this.phaseT -= dt;
      for (const u of this.units) { u.t += dt; if (u.act === 'attack' && u.t > .72) u.act = null; u.moving = false; }
      if (this.phaseT <= 0) this.phase === 'clear' ? this.nextWave() : this.startStage(this.s.stage);
    }
    for (const u of this.units) { u.hurt = Math.max(0, u.hurt - dt); if (this.phase !== 'fight') u.sk = Math.max(0, u.sk - dt * .5); }
    for (const p of this.shots) { p.t += dt; if (p.t >= p.dur && !p.done) { p.done = true; this.landShot(p); } }
    this.shots = this.shots.filter(p => !p.done);
  }
  moveTo(u, x, dt, run) {
    if (u.dead) return true;
    const d = x - u.x, sp = 185 * dt;
    u.t += dt; if (u.act === 'attack' && u.t > .72) u.act = null;
    if (Math.abs(d) <= sp) { u.x = x; u.moving = !!run; u.back = false; return true; }
    u.x += Math.sign(d) * sp; u.moving = true; u.back = d < 0 && !run; return false;
  }
  passive(u) { this.emit('passive', { id: u.id, x: u.x, y: u.y }); }
  guard() { return this.units.reduce((a, u) => u.dead ? a : a * (1 - (this.sk(u.id, 'passive').guard || 0)), 1); }
  landShot(p) { const m = p.m.hp > 0 ? p.m : this.nearest(), u = this.units.find(u => u.id === p.id); if (m && u) this.landHit(u, m, p.dmg, p.again); }
  // โจมตีปกติโดนเป้า: พาสซีฟที่ทำงานตอนตีโดนอยู่ตรงนี้ทั้งหมด
  land(u, m, a) {
    const d = DATA.heroes[u.id], ps = this.sk(u.id, 'passive'), nm = this.sk(u.id, 'normal');
    if (ps.haste && u.sk > 0) { u.sk = Math.max(0, u.sk - ps.haste); this.passive(u); }
    const exec = ps.execAt && m.hp / m.max < ps.execAt; if (exec) this.passive(u);
    const crit = this.strike(u.id, m, exec ? a * ps.execMul : a, { mark: true, kind: d.kind, chance: (ps.crit || (d.melee ? .08 : 0)) + (nm.crit || 0), critMul: ps.critMul });
    if (crit && ps.crit) this.passive(u);
    if ((ps.vuln || ps.weak) && m.hp > 0 && (ps.on === 'crit' ? crit : this.rnd() < ps.odds)) { this.weaken(m, ps); if (ps.on !== 'crit') this.passive(u); }
    if (ps.healEvery && (u.hits = (u.hits || 0) + 1) >= ps.healEvery) { u.hits = 0; if (this.healLow(ps.healLow, u.id)) this.passive(u); }
    if (nm.weak && m.hp > 0) this.weaken(m, nm);
    if (nm.healSelf && !u.dead && u.hp < u.max) this.heal(u, nm.healSelf, u.id, true);
    if (nm.healLow) this.healLow(nm.healLow, u.id);
    this.splash(u.id, m, a, d.kind);
  }
  splash(id, m, dmg, kind) { const s = this.sk(id, 'normal').splash; if (s) for (const o of this.alive()) if (o !== m) this.strike(id, o, dmg * s, { mark: true, kind }); }
  // ปล่อยโจมตีปกติ 1 ครั้ง
  swing(u, m, a, again = false) { // again = ครั้งที่สองของตีซ้ำ ใช้เลือกเสียงเท่านั้น
    if (!m) return; const d = DATA.heroes[u.id];
    if (d.melee) this.landHit(u, m, a, again);
    else this.shots.push({ id: u.id, x: u.x + 26, y: u.y, m, dmg: a, t: 0, dur: d.shot || .38, kind: d.kind, again });
  }
  landHit(u, m, a, again) { this.again = again; this.land(u, m, a); this.again = false; }
  fight(dt) {
    this.meter.t += dt; if (this.boss || this.duel) this.meter.bossT += dt;
    if (this.boss || this.duel) { this.bossT -= dt; if (this.bossT <= 0 && (this.duel ? this.alive().length : this.boss.hp > 0)) return this.fail(this.duel ? 'หมดเวลาประลอง' : 'หมดเวลาสู้บอส'); }
    if (this.mz && !this.mazeDone && (this.mazeT += dt) > 1 && this.units.some(u => !u.dead)) { this.mazeT = 0; this.mazeKeep(); } // จดเลือดทุกวินาที ปิดเกมกลางห้องแล้วเลือดไม่กลับมาเต็ม
    if (this.mz && !this.boss && this.meter.t > DATA.maze.time.fight) return this.fail('หมดเวลาในห้องนี้');
    if (this.duel) this.foeUlts(dt);
    const front = this.nearest();
    if (!front) {
      if (this.jobs.length || this.shots.length) { /* รอเอฟเฟกต์จบ */ }
      this.phase = 'clear'; this.phaseT = .55; return;
    }
    for (const u of this.units) if (!u.dead) this.unitAct(u, front, dt);
    for (const m of this.mons) {
      if (m.hp <= 0 || m.stunT > 0) continue;
      m.cd -= dt; if (m.cd > 0) continue;
      m.cd = m.every; m.act = .35;
      const up = this.units.filter(u => !u.dead); if (!up.length) break;
      const bait = up.find(u => u.tauntT > 0), tg = bait ? [bait] : m.boss ? up.slice(0, 2) : [this.rnd() < .75 ? up[0] : up[Math.floor(this.rnd() * up.length)]];
      for (const u of tg) { this.wound(u, m, m.atk); if (m.lord) this.lordHit(u, m, up); if (m.gear && m.hp > 0) this.gearHit(u, m); }
    }
    if (this.units.every(u => u.dead)) this.fail('ทีมหมดแรง');
  }
  // ฮีโร่ของเราโดนศัตรู m ตีแรง atk  ult = โดนอัลติ (ไม่สวนกลับ)
  wound(u, m, atk, ult) {
        if (m.buffT > 0) atk *= 1 + m.buff; if (m.crit && this.rnd() < m.crit) atk *= 2 + m.cdmg; if (this.dg && u.vulnT > 0) atk *= 1 + u.vuln;
        const r = this.runeStat(u.id), ps = this.sk(u.id, 'passive'), low = ps.lowAt && u.hp / u.max < ps.lowAt ? 1 - ps.lowGuard : 1;
        const el = DATA.heroes[u.id].kind, g = this.guard() * (1 - this.bondSum().guard) * elemMul(m.el, el) / (1 + r.def) * (1 - r.tough) * low * (m.weakT > 0 ? 1 - m.weak : 1) * (1 - (this.mz && this.mz.charm || 0)), dmg = atk * g * (.9 + this.rnd() * .2), block = Math.min(u.shield || 0, dmg);
        this.meterAdd(u.id, 'in', dmg); this.meterAdd(u.id, 'block', block);
        if (block) u.shield -= block;
        u.hp -= dmg - block; u.hurt = .18;
        if (block >= dmg) this.emit('block', { x: u.x, y: u.y, v: block }); else this.emit('ouch', { x: u.x, y: u.y, v: block ? dmg - block : atk * g, guard: this.guard() < 1 || low < 1, adv: versus(m.el, el) });
        if (u.hp <= 0) this.riseUp(u);
        if (u.hp <= 0 && this.mz && this.mz.rise && !this.mz.used) { this.mz.used = true; u.hp = u.max * this.mz.rise; this.emit('proc', { x: u.x, y: u.y, text: 'ยังไม่ถึงคราว!' }); } // พรฮาเดส ห้องละครั้ง
        if (u.hp <= 0) { u.hp = 0; u.dead = true; u.act = null; u.moving = false; this.emit('down', { x: u.x, y: u.y, id: u.id }); }
        if (u.dead || ult) return;
        if (r.counter && this.rnd() < r.counter) { this.emit('proc', { x: u.x, y: u.y, text: 'สวนกลับ!' }); this.strike(u.id, m, this.stat(u.id).atk, { kind: 'tap' }); }
        if (ps.counter && this.rnd() < ps.counter) { this.passive(u); this.strike(u.id, m, this.atk(u) * ps.counterMul, { kind: DATA.heroes[u.id].kind }); }
  }
  // ฮีโร่ในหอคอยที่ใส่รูนตีโดน u: ตีซ้ำและฟื้นชีวิต (สวนกลับอยู่ใน strike แรงรักษากับลดคูลดาวน์อยู่ใน foeUlts)
  gearHit(u, m) { const r = m.gear; m.hp = Math.min(m.max, m.hp + m.max * r.regen); if (!u.dead && this.rnd() < r.multi) { this.emit('proc', { x: u.x, y: u.y, text: 'โดนตีซ้ำ!' }); this.wound(u, m, m.atk, true); } }
  // บอสดันเจี้ยนพิเศษตีโดน u: ใช้สกิลปกติ (กระจายใส่คนอื่น) และพาสซีฟ (คำสาป) ของฮีโร่ตัวนั้นเต็มๆ  พาสซีฟแบบอื่นต้องเพิ่มที่นี่เมื่อมีตู้ใหม่
  lordHit(u, m, up) {
    const nm = skillAt(m.hero, 'normal', m.star), ps = skillAt(m.hero, 'passive', m.star);
    if (nm.splash) for (const w of up) if (w !== u && !w.dead) this.wound(w, m, m.atk * nm.splash, true);
    if ((ps.vuln || ps.weak) && !u.dead && this.rnd() < (ps.odds || .25)) { this.weaken(u, ps); this.emit('proc', { x: u.x, y: u.y, text: ps.name }); }
  }
  // อัลติของทีมฮีโร่ในหอคอย ออกทีละคน
  foeUlts(dt) {
    this.duelT -= dt; for (const m of this.mons) { if (!(m.stunT > 0)) m.sk -= dt; if (m.buffT > 0) m.buffT -= dt; if (m.shieldT > 0 && (m.shieldT -= dt) <= 0) m.shield = 0; }
    if (this.duelT > 0) return; const m = this.alive().filter(m => m.sk <= 0 && !(m.stunT > 0)).sort((a, b) => a.sk - b.sk)[0]; if (!m) return;
    const h = DATA.heroes[m.hero], q = h.skills.ult, red = starInfo(m.star).id === 'red', fx = q.do.map(k => FOE_ULT[k]).filter(Boolean);
    const care = 1 + (m.gear ? m.gear.care : 0); this.duelT = DATA.tower.duel.gap; m.sk = h.cd * (1 - (m.gear ? Math.min(DATA.runes.stats.cdr.max, m.gear.cdr) : 0)); m.cd = Math.max(m.cd, 1); m.cast = .7;
    this.emit('foeult', { id: m.hero, x: 480 - m.x, y: m.y, name: red && q.awake && q.awake.name || q.name, awake: red, n: q.n, look: q.look });
    const guard = (l, v) => l.forEach(w => { w.shield = Math.max(w.shield || 0, w.max * v); w.shieldT = 6; });
    this.later(.5, () => { if (m.hp <= 0) return; const up = this.up();
      if (m.lord) { const Q = skillAt(m.hero, 'ult', m.star); for (const w of [Q, Q.plus]) if (w && (w.weak || w.vuln)) up.forEach(u => this.weaken(u, w)); } // ดีบัฟของอัลติ มีเฉพาะบอสดันเจี้ยนพิเศษ
      if (m.gear && ultHits(q)) m.hp = Math.min(m.max, m.hp + m.max * m.gear.regen); // กติกาเดียวกับฝั่งเรา
      for (const f of fx) {
        if (f.all) up.forEach(u => this.wound(u, m, m.atk * f.all, true)); else if (f.front) this.wound(up.find(u => u.tauntT > 0) || up[0], m, m.atk * f.front, true);
        else if (f.rand) for (let i = 0; i < f.n; i++) this.later(i * .12, () => { const l = this.up(); if (l.length) this.wound(l[Math.floor(this.rnd() * l.length)], m, m.atk * f.rand, true); });
        if (f.heal) this.alive().forEach(w => { w.hp = Math.min(w.max, w.hp + w.max * f.heal * care); }); if (f.shield) guard(this.alive(), f.shield * care); if (f.self) guard([m], f.self * care); if (f.buff) this.alive().forEach(w => { w.buff = f.buff; w.buffT = 6; }); if (f.rush) this.alive().forEach(w => { if (w !== m && w.sk > 0) w.sk *= 1 - f.rush; });
      } });
  }
  // ฮีโร่ 1 ตัวในสนาม: เดินเข้าระยะ ตี และใช้อัลติ (อารีน่าใช้ร่วมกัน ใน arena.js)
  inReach(u, front, dt) { const d = DATA.heroes[u.id]; return d.melee ? this.moveTo(u, front.x - d.reach - (front.boss ? 34 : 0), dt) : this.moveTo(u, this.spot(u.id).x, dt); }
  unitAct(u, front, dt) {
    if (u.stunT > 0) { u.act = null; u.pending = u.moving = false; u.t += dt; return; } // มึน: อารีน่าและบอสโลก
    const d = DATA.heroes[u.id];
    u.sk = Math.max(0, u.sk - dt); u.cd -= dt;
    if (u.act === 'attack') {
      u.t += dt * (u.rush || 1); u.moving = false;
      if (u.pending && u.t >= (d.melee ? .48 : .24)) {
        u.pending = false; let a = this.atk(u) * this.sk(u.id, 'normal').mul; const ps = this.sk(u.id, 'passive');
        if (ps.every && (u.combo = (u.combo || 0) + 1) >= ps.every) { u.combo = 0; a *= ps.mul; this.passive(u); }
        this.swing(u, d.melee && u.target && u.target.hp > 0 ? u.target : front, a);
        const r = this.runeStat(u.id);
        if (r.regen) this.mend(u, u.max * r.regen, u.id, true);
        const multi = r.multi + (this.sk(u.id, 'normal').multi || 0);
        if (multi && this.rnd() < multi) { this.emit('proc', { x: u.x, y: u.y, text: 'ตีซ้ำ!' }); this.later(.16, () => { if (!u.dead && this.phase === 'fight') this.swing(u, this.nearest(), a, true); }); }
      }
      if (u.t > .72) { u.act = null; u.t = 0; }
      return;
    }
    if (!this.inReach(u, front, dt)) return;
    if (this.s.auto && u.sk <= 0 && this.wantUlt(u) && this.cast(u.id)) return;
    // ท่าโจมตียาว .72 วินาที ถ้ารูนทำให้ตีถี่กว่านั้น เล่นท่าเร็วขึ้นตาม (rush) ไม่งั้นความเร็วโจมตีตันที่ความยาวท่า
    if (u.cd <= 0) { const every = d.every / (1 + this.runeStat(u.id).aspd); u.act = 'attack'; u.t = 0; u.rush = Math.max(1, .72 / (every * .9)); u.pending = true; u.target = front; u.cd = every + Math.max(u.cd, -dt); }
  }
  fail(why) {
    this.meter.end = 'fail'; this.phase = 'fail'; this.phaseT = 1.6; this.jobs = []; this.shots = [];
    this.emit('fail', { why, dg: this.dg }); if (this.dg && this.dg.id === 'maze') this.mazeLost();
    if (this.dg) { this.boss = null; return; } // แพ้ดันเจี้ยน: ไม่เสียกุญแจ กลับไปด่านเดิม
    if (this.s.stage > 1) { this.s.stage--; }
    this.s.push = false; this.boss = null;
  }
  nextWave() {
    if (this.duel) this.count('boss');
    this.mons = []; this.wave++; this.boss = null; this.duel = false;
    if (!this.mz) for (const u of this.units) if (!u.dead) u.hp = Math.min(u.max, u.hp + u.max * .12); // เขาวงกตเลือดไม่ฟื้นเอง
    if (this.wave < DATA.wavesPerStage) { this.phase = 'run'; this.phaseT = 1.1; return; }
    this.meter.end = 'win';
    if (this.dg) { const { id, f } = this.dg; this.winDungeon(id, f); this.startStage(this.s.stage, true); return; }
    const st = this.s.stage;
    // รายได้ต่อวินาที ใช้คิดทองตอนออฟไลน์
    const r = (this.stageGold || 0) / Math.max(4, this.stageT); this.stageGold = 0;
    this.s.rate = this.s.rate ? this.s.rate * .6 + r * .4 : r;
    if (st >= this.s.best) {
      const gems = this.isBossStage(st) ? DATA.gemBoss : DATA.gemStage;
      this.s.gems += gems; this.s.best = st + 1; this.emit('first', { gems, st });
    }
    this.startStage(this.s.push ? Math.min(st + 1, this.s.best) : st, !this.s.push);
  }
  goStage(st) { st = Math.max(1, Math.min(st, this.s.best)); this.startStage(st); }
  setPush(on) { this.s.push = on; if (on && this.s.stage < this.s.best) this.startStage(this.s.stage + 1); }

  // ---------- ดันเจี้ยน (รูน วัตถุดิบ และทอง)
  dgType(id) { if (id === 'tower' || id === 'maze') return id; if (SOUL[id]) return 'soul'; const d = DATA.dungeons[id]; return d.gold ? 'gold' : d.mat ? 'mat' : 'rune'; }
  goldDrop(f) { return Math.ceil(this.killGold(this.s.best) * DATA.dungeon.goldKills(f)); }
  // สิทธิ์ดันเจี้ยนทองที่เหลือวันนี้ เริ่มใหม่ตอน resetHour
  goldBox(now = api.clock()) { const { day } = arenaDay(now); if (this.s.goldRun.day !== day) this.s.goldRun = { day, n: 0, x: this.s.goldRun.x || 0 }; return this.s.goldRun; }
  // ---------- ดันเจี้ยนพิเศษ (DATA.souls)
  // รอบตอนนี้ของดันนี้ (เปิดอยู่ > รอบถัดไป > รอบล่าสุดที่ปิดแล้ว): start = วันของรอบ ใช้แยกรอบในเซฟ, open = เปิดอยู่, left = เหลือกี่วันรวมวันนี้, wait = อีกกี่วันเปิด (0 = เปิดแล้วหรือยังไม่กำหนดวัน), at stop = เวลาเปิดปิด
  soulAt(id, now = api.clock()) {
    const l = soulRounds(id), r = l.find(r => r.start <= now && now < r.stop) || l.find(r => r.start > now) || l[l.length - 1]; if (!r) return { start: '', open: false, left: 0, wait: 0, at: 0, stop: 0 };
    const day = t => Date.parse(arenaDay(t).day), from = Math.max(now, r.start);
    return { start: arenaDay(r.start).day, open: now >= r.start && now < r.stop, left: now < r.stop ? Math.round((day(r.stop - 1) - day(from)) / 864e5) + 1 : 0, wait: now < r.start ? Math.ceil((r.start - now) / 864e5) : 0, at: r.start, stop: r.stop };
  }
  // ตู้ที่ต้องแสดง: เปิดอยู่ หรือกำหนดวันเปิดแล้ว
  soulList(now = api.clock()) { return Object.keys(SOUL).filter(id => { const a = this.soulAt(id, now); return a.open || a.wait > 0; }); }
  // ความคืบหน้าของรอบนี้  ดันที่ไม่ได้เปิดอยู่ได้กล่องเปล่าที่ไม่ลงเซฟ จะได้ไม่ล้างของดันที่เปิดอยู่ตอนแตะดู
  soulBox(id, now = api.clock()) { const { start, open } = this.soulAt(id, now), { day } = arenaDay(now); let s = this.s.soul; if (s.id !== id || s.start !== start) { s = { id, start, day, n: 0, win: 0, miss: 0, help: [] }; if (open) this.s.soul = s; } s.help = s.help || []; if (s.day !== day) { s.day = day; s.n = 0; s.help = []; } return s; }
  // ยืมตัวนี้ลงดันกับทีมนี้ได้ไหม: '' = ได้, 'team' = มีตัวนี้ในทีมแล้ว, 'used' = วันนี้ชนะกับเพื่อนคนนี้ไปแล้ว, 'bad' = ใช้ไม่ได้ (แพ้ไม่นับ)
  allyWhy(id, ally, team) { return !SOUL[id] || !cleanAlly(ally) ? 'bad' : team.includes(ally.id) ? 'team' : this.soulBox(id).help.includes(ally.who) ? 'used' : ''; }
  soulLeft(id, now = api.clock()) { return this.soulAt(id, now).open ? Math.max(0, DATA.souls.daily - this.soulBox(id, now).n) : 0; }
  soulSure(id) { const s = this.soulBox(id); return s.win ? DATA.souls.pity - s.miss : 1; } // ชนะอีกกี่ครั้งได้ฮีโร่แน่นอน
  // ผลบุกยึดรวมของทีมที่กำลังสู้
  raidSum(stat, el) { const d = this.dg && SOUL[this.dg.id]; return d ? Math.max(-DATA.souls.cap, d.raid.reduce((a, r) => a + (r.stat === stat && (!r.el || r.el === el) && this.s.team.includes(r.id) ? r.v : 0), 0)) : 0; }
  soulWin(id) {
    const D = DATA.souls, d = SOUL[id], sure = this.soulSure(id) === 1, s = this.soulBox(id), o = { id, f: 1, soul: true, first: !s.win }; this.count('dungeon'); s.n++; s.win++; if (this.ally && this.dg) s.help.push(this.ally.who);
    if (sure || this.rnd() < D.rate) { s.miss = 0; o.hero = this.takeHero(d.hero); } else { s.miss++; o.mat = d.el; o.n = D.stone; this.s.mats[d.el] = this.mat(d.el) + D.stone; }
    return o;
  }
  // จำนวนต่อรอบ: หินอเวคกี่ก้อน หรือตัวละครกี่ตัว
  matDrop(id, f) { const D = DATA.dungeon; return DATA.dungeons[id].mat === 'soul' ? D.soul(f) : D.heroN(f); }
  // ดันที่ตกตัวละคร: { ระดับ: { p: โอกาส %, ids } } ไม่ใช่ดันแบบนี้ = null  ธาตุที่ไม่มีตัวระดับนั้น โอกาสไปรวมที่ระดับ R (เช่นธาตุไม้ไม่มี N) ในระดับเดียวกันโอกาสเท่ากัน
  dropHeroes(id, f) {
    const k = DATA.dungeons[id]?.mat; if (!k || k === 'soul') return null; const o = {}, H = DATA.heroes, r = DATA.dungeon.heroRate(f), of = q => this.pullIds().filter(i => H[i].kind === k && H[i].rare === q);
    for (const q of Object.keys(r)) { const to = of(q).length ? q : 'R', ids = of(to); if (ids.length) o[to] = { p: (o[to]?.p || 0) + r[q], ids }; } return o;
  }
  dropHero(id, f) { const l = Object.values(this.dropHeroes(id, f)); let x = this.rnd() * l.reduce((a, q) => a + q.p, 0), q = l[l.length - 1]; for (const v of l) if ((x -= v.p) < 0) { q = v; break; } return this.takeHero(q.ids[Math.floor(this.rnd() * q.ids.length)]); }
  dungeonOpen() { return this.s.best > DATA.dungeon.need; }
  floorTop(id) { return Math.min(DATA.dungeon.floors.length, (this.s.runes.floor[id] || 0) + 1); }
  // กุญแจตอนนี้ (เติมเต็มทุกวันตอน resetHour รวมตอนปิดเกม) keyT = เวลาที่เช็คล่าสุด  type = 'rune' | 'mat' | 'gold' (gold = จำนวนครั้งที่เหลือวันนี้)
  keyBox(type) { return type === 'mat' ? this.s.matKeys : this.s.runes; }
  keyMax(type, now = api.clock()) { const D = DATA.dungeon, P = this.plus(now) ? DATA.plus : { keys: 0, gold: 0 }; return type === 'gold' ? D.goldDaily + P.gold : D.keyCap + P.keys; }
  keys(type, now = api.clock()) {
    if (type === 'gold') { const b = this.goldBox(now); return Math.max(0, this.keyMax(type, now) - b.n) + (b.x || 0); }
    const s = this.keyBox(type), cap = this.keyMax(type, now);
    if (s.keyT && now > s.keyT && arenaDay(now).day !== arenaDay(s.keyT).day) s.keys = Math.max(cap, s.keys);
    s.keyT = now;
    return s.keys;
  }
  keyWait(type, now = api.clock()) { return this.keys(type, now) >= this.keyMax(type, now) ? 0 : resetWait(now); }
  // no = ทีมสำเร็จรูปที่ส่งไป ไม่ระบุ = ทีมที่ใช้ลงด่าน จบแล้วกลับเป็นทีมลงด่านเอง
  canEnter(id, f) { if (id === 'tower') return this.dungeonOpen() && !this.dg && f > 0 && f === this.towerNext(); if (SOUL[id]) return this.dungeonOpen() && !this.dg && f === 1 && this.soulLeft(id) > 0; return !!DATA.dungeons[id] && this.dungeonOpen() && !this.dg && f >= 1 && f <= this.floorTop(id) && this.keys(this.dgType(id)) > 0; }
  enterDungeon(id, f, no = this.s.teamNo, ally = null) { if (ally && this.allyWhy(id, ally, this.s.teams[no] || [])) return false; if (!this.canEnter(id, f) || !(this.s.teams[no] || []).length || id === 'tower' && !this.towerOk(f, this.s.teams[no])) return false; this.startStage(this.s.stage, true, { id, f, team: no, ally: cleanAlly(ally) }); return true; }
  leaveDungeon() { if (this.dg) this.startStage(this.s.stage); }
  // กวาดล้าง: เก็บของจากระดับที่เคยผ่านแล้วโดยไม่ต้องสู้ เฉพาะพรีเมียม+ (ผู้ใช้กำหนด 2027-01-02)
  canSweep() { return !DATA.plus.sweep || this.plus(); }
  sweep(id, f) { return this.canSweep() && id !== 'tower' && !SOUL[id] && this.canEnter(id, f) && f <= (this.s.runes.floor[id] || 0) ? this.loot(id, f, false) : null; }
  winDungeon(id, f) {
    if (id === 'maze') return this.mazeWin();
    if (id === 'tower') { if (f === this.towerNext()) { this.s.tower = f; this.s.used.tower = this.s.team.slice(); this.emit('loot', { id, f, first: true, prize: this.gain(towerFloor(f).prize) }); } return; }
    if (SOUL[id]) return this.emit('loot', this.soulWin(id));
    const s = this.s.runes, first = f > (s.floor[id] || 0); if (first) s.floor[id] = f;
    this.emit('loot', this.loot(id, f, first));
  }
  loot(id, f, first) {
    const s = this.s.runes, D = DATA.dungeon, t = D.floors[f - 1].stars, { sets, mat } = DATA.dungeons[id], type = this.dgType(id), box = this.keyBox(type), out = []; this.count('dungeon');
    if (type === 'gold') { const b = this.goldBox(); if (b.n < this.keyMax('gold') || !b.x) b.n++; else b.x--; } else { this.keys(type); box.keys = Math.max(0, box.keys - 1); }
    const n = 1 + (first || this.rnd() < D.bonus ? 1 : 0);
    if (type === 'gold') { const v = this.goldDrop(f) * n; this.s.gold += v; return { id, f, first, gold: v, lucky: n > 1 && !first }; }
    if (mat && mat !== 'soul') return { id, f, first, heroes: Array.from({ length: this.matDrop(id, f) * n }, () => this.dropHero(id, f)), lucky: n > 1 && !first };
    if (mat) { const v = this.matDrop(id, f) * n; this.s.mats[mat] = this.mat(mat) + v; return { id, f, first, mat, n: v, lucky: n > 1 && !first }; }
    let stone = D.runeStone(f); const full = this.bagFull(); // มีที่ว่างตอนเริ่ม = เข้าครบทั้งรอบแม้เกินนิดหน่อย เต็มอยู่แล้ว = แยกเป็นหิน (หน้าจอถามก่อนลง)
    for (let i = 0; i < n * D.runeN; i++) {
      let x = this.rnd() * 100, star = 1; for (const k of Object.keys(t)) { star = +k; if ((x -= t[k]) < 0) break; }
      const r = this.newRune(star, sets[Math.floor(this.rnd() * sets.length)]);
      if (star === DATA.runes.maxStar && this.rnd() < DATA.runes.row4.odds) this.giveRow4(r);
      if (full && !r.x) { r.melted = true; stone += this.runeStones(r); } else s.list.push(r); out.push(r);
    }
    s.stone += stone; return { id, f, first, runes: out, stone, lucky: n > 1 && !first };
  }

  // ---------- รูน  { id, set, c: สี, star, lv, sub: [[ออปชัน, ค่า, ทอยมากี่ครั้ง (เม็ดเก่าไม่มี อ่านผ่าน subN)]], by: ฮีโร่ที่ใส่, at: ช่อง, lock, g: รุ่นของค่าออปชัน (2 = หลังปรับ 2026-12-29) }
  newRune(star, set) {
    const S = DATA.runes, cs = Object.keys(S.colors), c = cs[Math.floor(this.rnd() * cs.length)], pool = S.colors[c].subs, sub = [];
    while (sub.length < 3) { const k = pool[Math.floor(this.rnd() * pool.length)]; sub.push([k, this.subRoll(k, star), 1]); }
    return { id: this.s.runes.next++, set, c, star, lv: 0, sub, by: '', at: 0, lock: false, g: 2 };
  }
  // ใส่ออปชันแถว 4 ให้รูน: r.x = [ชนิด, เลเวล 1-4]  ชนิดสุ่มจากที่สีนั้นออกได้ ใส่คู่ออปชันรองให้ครบ และล็อกไว้กันแยกพลาด
  giveRow4(r) {
    const X = DATA.runes.row4, l = Object.keys(X.kinds).filter(k => X.kinds[k].colors.includes(r.c)), k = l[Math.floor(this.rnd() * l.length)]; let p = this.rnd() * 100, lv = 1; while (lv < X.lv.length && (p -= X.lv[lv - 1]) >= 0) lv++;
    const skip = Math.floor(this.rnd() * 3); [0, 1, 2].filter(i => i !== skip).forEach((i, j) => { const q = X.kinds[k].pair[j]; r.sub[i] = [q, this.subRoll(q, r.star), 1]; });
    r.x = [k, lv]; r.lock = true; return r;
  }
  subRoll(k, star) { return DATA.runes.stats[k].per * star * (.7 + this.rnd() * .3); }
  bagN() { return this.s.runes.list.filter(r => !r.by).length; } // เม็ดที่ใส่อยู่ไม่กินที่คลัง (ผู้ใช้กำหนด 2026-12-29)
  bagFull() { return this.bagN() >= DATA.runes.bag; }
  rune(id) { return this.s.runes.list.find(r => r.id === id); }
  runeMain(r, lv = r.lv) { return r.star * DATA.runes.main * (1 + DATA.runes.mainLv * lv); }
  worn(hid) { const o = []; for (const r of this.s.runes.list) if (r.by === hid) o[r.at] = r; return o; }
  // จำนวนเม็ดและจำนวนครั้งที่ครบชุด ของฮีโร่ 1 ตัว
  runeSets(hid, l = this.worn(hid)) { const n = {}; l.forEach(r => { n[r.set] = (n[r.set] || 0) + 1; }); return Object.keys(n).map(id => ({ id, n: n[id], on: Math.floor(n[id] / DATA.runes.sets[id].n) })); }
  runeStat(hid) {
    if (this.isAlly(hid)) return this.runeSum([]);
    return this.rb[hid] || (this.rb[hid] = this.mazeStat(hid, this.runeSum(this.worn(hid))));
  }
  runeSum(l) {
    const o = {}, X = DATA.runes.row4.kinds; for (const k of Object.keys(DATA.runes.stats)) o[k] = 0; for (const k in X) o[X[k].stat] = 0;
    l.forEach(r => { o[DATA.runes.colors[r.c].stat] += this.runeMain(r); for (const [k, v] of r.sub) o[k] += v; if (r.x) o[X[r.x[0]].stat] += X[r.x[0]].v[r.x[1] - 1]; });
    for (const q of this.runeSets('', l)) o[DATA.runes.sets[q.id].stat] += DATA.runes.sets[q.id].v * q.on;
    o.cdr = Math.min(o.cdr, DATA.runes.stats.cdr.max); return o;
  }
  // ผลรวมรูนถ้าเอาเม็ด id มาใส่ช่อง at (ไม่แตะเซฟ) ใช้เทียบก่อนเปลี่ยน  คืน { now, next, sets: ชุดหลังเปลี่ยน }
  runeTry(hid, id, at) {
    const r = this.rune(id), l = this.worn(hid).slice(); if (!r || DATA.runes.slots[at] !== r.c) return null; const now = this.runeSum(l), i = l.indexOf(r);
    if (i >= 0) delete l[i]; l[at] = r; return { now, next: this.runeSum(l), sets: this.runeSets(hid, l) };
  }
  runeChanged() {
    this.rb = {};
    for (const u of this.units) { const m = this.stat(u.id).hp; if (m !== u.max) { u.hp = u.dead ? 0 : u.hp / u.max * m; u.max = m; } }
  }
  equip(id, hid, at) {
    const r = this.rune(id); if (!r || !this.s.heroes[hid] || DATA.runes.slots[at] !== r.c) return false;
    const old = this.worn(hid)[at]; if (old) old.by = '';
    r.by = hid; r.at = at; this.runeChanged(); return true;
  }
  // คะแนนชุดรูนของฮีโร่: เน้นดาเมจ รองลงมาคือความอึด ใช้เทียบตอนใส่อัตโนมัติ
  runeScore(hid, l) {
    const t = this.runeSum(l), p = this.sk(hid, 'passive'), u = this.sk(hid, 'ult'), heals = ['heal', 'regen', 'revive', 'shield', 'shieldSelf'].some(k => (u.do || []).includes(k)) || p.healLow || p.waveShield || p.allyUlt, crit = Math.min(1, (p.crit || (DATA.heroes[hid].melee ? .08 : 0)) + (this.sk(hid, 'normal').crit || 0) + t.crit);
    return (1 + (DATA.heroes[hid].melee ? t.melee : t.range)) * (1 + t.ult * .4 + t.charge * .1) / (1 - t.tough) * (1 + t.mercy * .4) * (1 + t.atk) * (1 + t.aspd) * (1 + t.multi) * (1 + crit * ((p.critMul || 2) - 1 + t.cdmg)) * (1 + t.boss * .5) * (1 + t.counter * .3) * (u.do ? 1 + t.cdr * .6 : 1) * (heals ? 1 + t.care * .4 : 1) * Math.sqrt((1 + t.hp) * (1 + t.def) * (1 + t.regen * 10));
  }
  // คะแนนของรูนแนะนำ (ผู้ใช้ให้เพิ่ม 2026-12-30): คิดจากสกิลจริงและสายของตัวนั้น คืนฟังก์ชัน ผลรวมรูน -> คะแนน
  // แยกจาก runeScore ที่เน้นดาเมจให้ลุยด่านไว เพราะใช้แทนกันแล้วด่านวันที่ 30 ช้าลงราว 5%
  // ตีซ้ำ ความเร็วโจมตี มีผลเฉพาะโจมตีปกติ  ลดคูลดาวน์มีผลเฉพาะอัลติ  น้ำหนัก ดาเมจ ความอึด การช่วยทีม ตามสายอยู่ที่ DATA.runes.fit
  runeFit(hid) {
    const d = DATA.heroes[hid], p = this.sk(hid, 'passive') || {}, n = this.sk(hid, 'normal'), u = this.sk(hid, 'ult') || {}, has = l => l.some(k => (u.do || []).includes(k)), F = DATA.runes.fit, [dmg, live, aid] = F[d.cls] || F.attack;
    const base = (n.mul || 1) * (1 + (n.splash || 0) * (F.foes - 1)) * (p.every ? 1 + (p.mul - 1) / p.every : 1), pc = (p.crit || (d.melee ? .08 : 0)) + (n.crit || 0), hits = F.hits[d.cls === 'defense' ? 0 : d.melee ? 1 : 2];
    const burst = has(['hitAll', 'hitFront', 'hitRandom']) ? u.mul * (u.n || 1) * (has(['hitAll']) ? F.foes : 1) : 0, cares = has(['heal', 'regen', 'revive', 'shield', 'shieldSelf']) || p.healLow || p.waveShield || p.allyUlt || n.healLow;
    const crit = (c, m, t) => 1 + Math.min(1, c + t.crit) * ((m || 2) - 1 + t.cdmg);
    return t => {
      const rate = (1 + t.aspd * F.haste) / d.every, cast = u.do ? (1 + (p.haste || 0) * rate) / (d.cd * (1 - t.cdr)) : 0;
      const out = (1 + (d.melee ? t.melee : t.range)) * (1 + t.atk) * (1 + t.boss * .5) * (base * rate * (1 + (n.multi || 0) + t.multi) * crit(pc, p.critMul, t) + burst * cast * (1 + t.ult + t.charge * .2) * crit(u.chance || 0, u.critMul, t) + t.counter * hits * crit(0, 2, t));
      return out ** dmg * ((1 + t.hp) * (1 + t.def) / (1 - t.tough) * (1 + t.regen * 10 * (rate + (burst ? cast : 0)))) ** live * ((cast || 1) * (cares ? 1 + t.care + t.mercy : 1 + t.mercy * .5)) ** aid;
    };
  }
  // ชุดและออปชันรองที่เหมาะกับฮีโร่ ไม่ขึ้นกับรูนที่มีอยู่ คำแนะนำจึงไม่เปลี่ยนไปมา  คืน { sets: [[ชุด, ครบกี่รอบ]], or: ชุด 4 เม็ดอื่นที่ใช้แทนได้ (อาจว่าง), subs: { สี: [ออปชันรองเรียงจากดีสุด] } }
  runeAdvice(hid) {
    const R = DATA.runes, fit = this.runeFit(hid), base = this.runeSum([]), S = Object.keys(R.sets), subs = {}; for (const c of R.slots) base[R.colors[c].stat] += this.runeMain({ star: R.maxStar, lv: 9 });
    for (const k of Object.keys(R.stats)) base[k] += R.stats[k].per * 5; // ฐานเปรียบเทียบ = ใส่รูน 6 ดาว +9 ครบ และมีออปชันรองติดมาบ้าง
    const v = Object.fromEntries(Object.keys(R.stats).map(k => [k, fit({ ...base, [k]: base[k] + R.stats[k].per * 3 })]));
    for (const c of Object.keys(R.colors)) subs[c] = R.colors[c].subs.slice().sort((a, b) => v[b] - v[a]).slice(0, R.top);
    let top = 0, best = []; const four = {}, walk = (i, left, l) => {
      if (!left) { const t = { ...base }; for (const s of l) t[R.sets[s].stat] += R.sets[s].v; const n = fit(t), k = l.find(s => R.sets[s].n === 4); if (k) four[k] = Math.max(four[k] || 0, n); if (n > top) { top = n; best = l; } return; }
      for (let j = i; j < S.length; j++) if (R.sets[S[j]].n <= left) walk(j, left - R.sets[S[j]].n, [...l, S[j]]);
    }; walk(0, R.slots.length, []);
    const main = best.some(s => R.sets[s].n === 4); // ชุดหลักเป็นแบบ 2 เม็ดล้วน (สายอึด) ไม่ต้องเสนอชุด 4 เม็ดแทน
    return { sets: [...new Set(best)].sort((a, b) => R.sets[b].n - R.sets[a].n).map(s => [s, best.filter(q => q === s).length]), or: main ? Object.keys(four).filter(s => !best.includes(s) && four[s] >= top * (1 - R.fit.near)).sort((a, b) => four[b] - four[a]) : [], subs };
  }
  // เลือกรูนที่ดีที่สุดจากที่ใส่อยู่และเม็ดว่างในคลัง (ไม่ดึงจากฮีโร่ตัวอื่น) คืนจำนวนช่องที่เปลี่ยน
  // role = เลือกตามรูนแนะนำ (runeFit) แทนแบบเน้นลุยด่าน
  autoEquip(hid, role) {
    if (!this.s.heroes[hid]) return 0;
    const slots = DATA.runes.slots, pool = this.s.runes.list.filter(r => !r.by || r.by === hid), now = this.worn(hid), fit = role && this.runeFit(hid), score = l => fit ? fit(this.runeSum(l)) : this.runeScore(hid, l);
    // ไล่สลับทีละช่องจนไม่ดีขึ้น  เริ่มหลายแบบ (ชุดเดิม และเน้นแต่ละเซ็ต) กันพลาดโบนัสที่ต้องใส่ครบ 4 เม็ด
    const climb = l => { let v = score(l), go = true;
      while (go) { go = false; slots.forEach((c, i) => { for (const r of pool) { if (r.c !== c || l.includes(r)) continue; const o = l[i]; l[i] = r; const n = score(l); if (n > v + 1e-9) { v = n; go = true; } else if (o) l[i] = o; else delete l[i]; } }); }
      return { l, v }; };
    let best = climb(now.slice());
    for (const set of Object.keys(DATA.runes.sets)) {
      const l = [], order = pool.filter(r => r.set === set).sort((a, b) => this.runeMain(b) - this.runeMain(a));
      slots.forEach((c, i) => { const r = order.find(r => r.c === c && !l.includes(r)); if (r) l[i] = r; });
      const q = climb(l); if (q.v > best.v + 1e-9) best = q;
    }
    const had = new Set(now.filter(Boolean)); let n = 0; best.l.forEach(r => { if (!had.has(r)) n++; });
    if (n) { now.forEach(r => { r.by = ''; }); best.l.forEach((r, i) => { r.by = hid; r.at = i; }); this.runeChanged(); }
    return n;
  }
  // ย้ายเม็ดที่ใส่อยู่ไปช่อง at ของฮีโร่ hid (สีต้องตรง) ช่องนั้นมีรูนอยู่แล้ว = สลับกัน
  runeMove(id, hid, at) {
    const r = this.rune(id); if (!r || !r.by || !this.s.heroes[hid] || DATA.runes.slots[at] !== r.c || r.by === hid && r.at === at) return false;
    const o = this.worn(hid)[at]; if (o) { o.by = r.by; o.at = r.at; } r.by = hid; r.at = at; this.runeChanged(); return true;
  }
  // สลับรูนทั้ง 6 ช่องระหว่างฮีโร่ 2 ตัว อีกตัวไม่มีรูน = ย้ายไปทั้งหมด  คืนจำนวนเม็ดที่ขยับ
  runeSwap(a, b) {
    const l = this.s.runes.list.filter(r => r.by && (r.by === a || r.by === b)); if (a === b || !this.s.heroes[a] || !this.s.heroes[b] || !l.length) return 0;
    for (const r of l) r.by = r.by === a ? b : a; this.runeChanged(); return l.length;
  }
  unequip(id) { const r = this.rune(id); if (!r || !r.by) return false; r.by = ''; this.runeChanged(); return true; }
  // ถอดรูนทุกช่องของฮีโร่กลับเข้าคลัง คืนจำนวนเม็ดที่ถอด
  unequipAll(hid) { const l = this.worn(hid).filter(Boolean); for (const r of l) r.by = ''; if (l.length) this.runeChanged(); return l.length; }
  // ค่าตีบวก: ขึ้นกับดาวและเลขบวกของรูนเท่านั้น ทุกคนจ่ายเท่ากัน
  runeCost(r) { return { stone: r.star * (DATA.runes.stoneUp[r.lv] || 0), gold: DATA.runes.gold[r.star - 1] * (DATA.runes.goldUp[r.lv] || 0) }; }
  enhance(id) {
    const r = this.rune(id), S = DATA.runes; if (!r || r.lv >= S.rate.length) return null; this.re = null;
    const c = this.runeCost(r); if (c.stone > this.s.runes.stone || c.gold > this.s.gold) return null;
    this.s.runes.stone -= c.stone; this.s.gold -= c.gold;
    if (this.rnd() >= S.rate[r.lv]) return { ok: false };
    r.lv++; let up = '';
    if (r.lv % S.subEvery === 0) { const q = r.sub[Math.floor(this.rnd() * r.sub.length)]; q[2] = this.subN(r, q) + 1; q[1] += this.subRoll(q[0], r.star); up = q[0]; }
    if (r.by) this.runeChanged();
    return { ok: true, up };
  }
  // ---------- สุ่มออปชันรองใหม่ทีละช่อง ผลที่ได้รอใน this.re จนกดใช้ (rerollTake) ไม่กด = ของเดิมอยู่ครบ
  subMax(k, star, n = 1) { return DATA.runes.stats[k].per * star * n; }
  // ออปชันนี้ทอยมากี่ครั้ง (1 + ครั้งที่อัปตอนตีบวก)  เม็ดเก่าที่ไม่ได้จดไว้ประเมินจากค่า
  subN(r, q) { return q[2] || Math.max(1, Math.min(1 + Math.floor(r.lv / DATA.runes.subEvery), Math.ceil(q[1] / this.subMax(q[0], r.star) - 1e-9))); }
  rerollCost(r, lock) { const q = DATA.runes.reroll, m = lock ? q.lock : 1; return { stone: r.star * q.stone * m, gold: DATA.runes.gold[r.star - 1] * q.gold * m }; }
  // ออปชันที่ออกได้ของช่อง i: ทุกแบบของสีนั้น โอกาสเท่ากัน ซ้ำกับช่องอื่นได้  lock = ชนิดเดิมเท่านั้น
  rerollPool(r, i, lock) { return lock ? [r.sub[i][0]] : DATA.runes.colors[r.c].subs; }
  canReroll(r, lock) { const c = this.rerollCost(r, lock); return c.stone <= this.s.runes.stone && c.gold <= this.s.gold; }
  reroll(id, i, lock) {
    const r = this.rune(id), q = r && r.sub[i]; if (!q || !this.canReroll(r, lock)) return null;
    const c = this.rerollCost(r, lock), pool = this.rerollPool(r, i, lock), k = pool[Math.floor(this.rnd() * pool.length)], n = this.subN(r, q); let v = 0; for (let t = 0; t < n; t++) v += this.subRoll(k, r.star);
    this.s.runes.stone -= c.stone; this.s.gold -= c.gold; return this.re = { id, i, lock: !!lock, sub: [k, v, n] };
  }
  rerollTake() { const e = this.re, r = e && this.rune(e.id); this.re = null; if (!r) return false; r.sub[e.i] = e.sub; if (r.by) this.runeChanged(); return true; }
  runeStones(r) { return r.star * r.star + r.lv * r.star; }
  // แยกเป็นหิน (ข้ามเม็ดที่ใส่อยู่หรือล็อกไว้) คืนจำนวนหินที่ได้
  salvage(ids) {
    const s = this.s.runes, del = new Set(ids.filter(i => { const r = this.rune(i); return r && !r.by && !r.lock; }));
    let n = 0; s.list = s.list.filter(r => { if (!del.has(r.id)) return true; n += this.runeStones(r); return false; });
    s.stone += n; return n;
  }
  // เม็ดที่ใช้แยก/แปลงเป็นกลุ่มได้: ไม่ได้ใส่ ไม่ล็อก ยังไม่ตีบวก
  spare(star) { return this.s.runes.list.filter(r => r.star === star && !r.by && !r.lock && !r.lv && !r.x); }
  fuse(star) {
    const S = DATA.runes, n = S.fuse[star], l = this.spare(star).slice(0, n); if (!n || l.length < n) return null;
    const all = Object.keys(S.sets), r = this.newRune(star + 1, all[Math.floor(this.rnd() * all.length)]);
    this.s.runes.list = this.s.runes.list.filter(x => !l.includes(x)); this.s.runes.list.push(r); return r;
  }

  // ---------- กาชา
  // จ่ายด้วยอะไร: ฟรีรายวัน > ตั๋ว (ต้องพอทั้งชุด) > เพชร  ไม่พอได้ ''
  // ค่าอัญเชิญ n ครั้ง: ใช้ตั๋วที่มีก่อน ครั้งที่เหลือจ่ายเพชรตามราคาต่อครั้งของชุดนั้น
  pullCost(n) { const ticket = Math.min(n, this.s.ticket); return { ticket, gems: Math.ceil((n === 10 ? DATA.pull.cost10 : DATA.pull.cost1 * n) * (n - ticket) / n) }; }
  canPull(n, today) { if (!this.bannerOn(this.s.banner)) return ''; if (n === 1 && today && this.s.freeDay !== today) return 'free'; const c = this.pullCost(n); return this.s.gems < c.gems ? '' : !c.gems ? 'ticket' : c.ticket ? 'mix' : 'gems'; }
  pull(n, today) {
    const how = this.canPull(n, today); if (!how) return null;
    if (how === 'free') this.s.freeDay = today; else { const c = this.pullCost(n); this.s.ticket -= c.ticket; this.s.gems -= c.gems; }
    this.count('pull', n); const out = []; for (let i = 0; i < n; i++) out.push(this.grantHero());
    const b = this.s.banner; if (DATA.banners[b].up) { const q = this.mileOf(b); this.s.mile[b] = { n: q.n + n, got: q.got }; }
    this.syncUnits(); this.runeChanged(); // คนใหม่เข้าทีมแล้วโบนัสทีมอาจเปลี่ยน
    return out;
  }
  // ใส่ผลสุ่ม 1 แถวจากสมุดบนเซิร์ฟเวอร์ (supabase/gacha.sql) ลงเซฟ ผลยึดเซิร์ฟเวอร์เสมอ  ต้องเรียงตามเลข ใส่ซ้ำไม่ได้  คืนผลแบบเดียวกับ pull openBox claimMile หรือ null ถ้าใส่ไม่ได้
  applyRoll(w) {
    const s = this.s, o = w && w.out || {}, a = w && w.arg || {}, ids = o.ids || [], n0 = v => Math.max(0, Math.floor(+v) || 0);
    if (!w || !(w.kind === 'new' ? w.n > s.roll : w.n === s.roll + 1) || !Array.isArray(ids) || !ids.every(id => typeof id === 'string' && Object.hasOwn(DATA.heroes, id))) return null;
    const get = id => { const h = s.heroes[id]; if (!h) { this.addHero(id); return { t: 'hero', id, isNew: true, star: 1 }; } h.dup = (h.dup || 0) + 1; return { t: 'hero', id, star: h.star, dup: h.dup }; };
    if (w.kind === 'pull') { s.ticket = Math.max(0, s.ticket - n0(o.ticket)); s.gems = Math.max(0, s.gems - n0(o.gems)); if (o.how === 'free') s.freeDay = o.day; this.count('pull', ids.length); }
    else if (w.kind === 'box') s.boxes.ssr = Math.max(0, (s.boxes.ssr || 0) - 1);
    const got = ids.map(get), st = w.st || {}; for (const k of ['pulls', 'pity', 'ssr']) s[k] = n0(st[k]); s.mile = cleanMile(st.mile); s.roll = w.n; this.syncUnits(); this.runeChanged();
    return w.kind === 'pull' ? got : w.kind === 'box' ? { id: ids[0], isNew: !!got[0].isNew } : w.kind === 'mile' ? { id: ids[0], n: ids.length, isNew: got.some(x => x.isNew) } : {};
  }
  // ตู้เปิดอยู่ไหม (ตู้รวมเปิดตลอด)  bannerList = ตู้ที่ต้องแสดง: เปิดอยู่ หรือปิดแล้วแต่ยังมีรางวัลภารกิจรอรับ  bannerFix = ตู้ที่เลือกไว้หายไปแล้ว กลับไปตู้รวม
  bannerOn(id, now = api.clock()) { if (!Object.hasOwn(DATA.banners, id)) return false; const b = DATA.banners[id]; return !(b.start && now < b.start) && !(b.stop && now >= b.stop); }
  bannerList(now = api.clock()) { return Object.keys(DATA.banners).filter(id => this.bannerOn(id, now) || DATA.banners[id].stop && now >= DATA.banners[id].stop && this.mileOf(id).ready > 0); }
  bannerFix(now = api.clock()) { if (!this.bannerList(now).includes(this.s.banner)) this.s.banner = 'all'; }
  // ภารกิจของตู้เรทอัพ: ready = ขั้นที่ครบแล้วแต่ยังไม่รับ
  mileOf(b) { const q = this.s.mile[b] || { n: 0, got: 0 }; return { n: q.n, got: q.got, ready: DATA.mile.filter(m => m[0] <= q.n).length - q.got }; }
  mileReady() { return Object.keys(DATA.banners).some(b => DATA.banners[b].up && this.mileOf(b).ready > 0); }
  // รับทุกขั้นที่ครบแล้ว คืน { id, n, isNew } หรือ null
  claimMile(b) {
    if (!Object.hasOwn(DATA.banners, b) || !DATA.banners[b].up) return null; const q = this.mileOf(b); if (q.ready < 1) return null;
    const id = DATA.banners[b].up, n = DATA.mile.slice(q.got, q.got + q.ready).reduce((a, m) => a + m[1], 0); this.s.mile[b] = { n: q.n, got: q.got + q.ready };
    let isNew = false; for (let i = 0; i < n; i++) isNew = this.takeHero(id).isNew || isNew; return { id, n, isNew };
  }
  setBanner(id) { if (Object.hasOwn(DATA.banners, id)) this.s.banner = id; }
  // น้ำหนักของฮีโร่ในระดับตัวเองตามตู้ที่เลือก: ตัวเรทอัพออกมากกว่าองค์อื่นในตู้ mul เท่า
  weight(id, banner = this.s.banner) { const b = DATA.banners[banner]; return b && b.up === id ? b.mul : 1; }
  // ฮีโร่ที่ออกได้ในตู้ ไม่ระบุตู้ = ทุกตัวที่ออกจากกาชา (ของแจกและดันเจี้ยนใช้แบบนี้)
  pullIds(banner = 'all') { const l = DATA.banners[banner]?.ssr; return [...Object.keys(DATA.heroes), ...(l ? SOON : [])].filter(id => !soulOnly(id) && (!l || DATA.heroes[id].rare !== 'SSR' || l.includes(id))); }
  // เหลืออีกกี่ครั้งจะได้ฮีโร่ใหม่แน่นอน (0 = มีครบทุกตัวในตู้ที่เลือกแล้ว)
  pityLeft() {
    const fresh = this.pullIds(this.s.banner).filter(i => !this.s.heroes[i]); if (!fresh.length) return 0;
    const n = this.s.pulls ? Math.max(1, DATA.pull.pity - this.s.pity) : 1;
    return n === 1 && this.ssrLeft() === 1 && !fresh.some(i => DATA.heroes[i].rare === 'SSR') ? 2 : n; // สลับมาจากตู้ที่มีครบแล้วการันตีชนกันได้: ครั้งนี้ออก SSR ครั้งถัดไปเป็นตัวใหม่
  }
  // ตัวที่ยังไม่มีในตู้ และโอกาสของแต่ละตัว (%) ในครั้งที่การันตีตัวใหม่
  freshOdds() { const f = this.pullIds(this.s.banner).filter(i => !this.s.heroes[i]); return this.odds(this.pityLeft() === 1 ? this.pullPool() : f); }
  hasNews() { return !this.noHero() && this.s.news < DATA.news; }
  noHero() { return !this.owned().some(id => !DATA.heroes[id].elf); }
  // เหลืออีกกี่ครั้งจะได้ SSR แน่นอน (ยังไม่มีฮีโร่เลย = ครั้งแรกได้ SSR)
  ssrLeft() { return this.noHero() ? 1 : Math.max(1, DATA.pull.ssr - this.s.ssr); }
  // โอกาสออก (%) ของฮีโร่แต่ละตัวในรายชื่อ ids: แบ่งตามระดับก่อน แล้วแบ่งในระดับตาม weight (ระดับที่ไม่มีตัวให้ออกถูกตัดออก)
  odds(ids, banner = this.s.banner) {
    ids = ids || this.pullIds(banner); const l = DATA.banners[banner]?.ssr; if (l) ids = ids.filter(id => DATA.heroes[id].rare !== 'SSR' || l.includes(id)); // ตัด SSR ที่ไม่ออกในตู้นี้
    const n = {}; for (const id of ids) n[DATA.heroes[id].rare] = (n[DATA.heroes[id].rare] || 0) + this.weight(id, banner);
    const all = Object.keys(n).reduce((a, k) => a + DATA.pull.rates[k], 0);
    return Object.fromEntries(ids.map(id => [id, DATA.pull.rates[DATA.heroes[id].rare] * this.weight(id, banner) / n[DATA.heroes[id].rare] / all * 100]));
  }
  // รายชื่อที่ออกได้ในครั้งถัดไป ตามการันตีตัวใหม่และการันตี SSR
  pullPool() {
    const ids = this.pullIds(this.s.banner), ssr = id => DATA.heroes[id].rare === 'SSR', fresh = ids.filter(id => !this.s.heroes[id]), nw = this.pityLeft(), sr = this.ssrLeft();
    // การันตีสองแบบจะมาชนกัน: ออก SSR ก่อน 1 ครั้ง ครั้งถัดไปจึงเป็นตัวใหม่ ได้ครบทั้งสองอย่าง
    if (sr === 1 && nw === 1) return fresh.filter(ssr);
    if (sr === 1 || sr === 2 && nw === 2) return ids.filter(ssr);
    return nw === 1 ? fresh : ids;
  }
  // ได้ฮีโร่ใหม่: ทีมยังไม่เต็มเข้าทีมให้เลย
  addHero(id) { const s = this.s; s.heroes[id] = { lv: 1, star: 1, dup: 0 }; const t = s.teams[s.teamNo]; if (t.length < DATA.slots.length) { s.teams[s.teamNo] = this.joinTeam(t, id); if (!this.dg) s.team = s.teams[s.teamNo]; } }
  // ของชดเชย DATA.swaps ที่รอรับ (ทีละรายการ) คืน id ฮีโร่ที่ได้ หรือ null ถ้าไม่มีสิทธิ์  มีตัวนั้นอยู่แล้วได้เป็นตัวซ้ำ
  swapDue() { return DATA.swaps.find(w => this.s[w.key]) || null; }
  claimSwap() { const w = this.swapDue(); if (!w) return null; const id = w.get, h = this.s.heroes[id]; this.s[w.key] = 0; if (h) h.dup = (h.dup || 0) + 1; else this.addHero(id); return id; }
  // ฮีโร่แจกฟรีตามระดับ (เช็คอิน) ทุกตัวในระดับนั้นโอกาสเท่ากัน ไม่นับเป็นการสุ่มและไม่กระทบการันตี
  giveHero(rare) {
    const l = this.pullIds().filter(i => DATA.heroes[i].rare === rare), id = l[Math.floor(this.rnd() * l.length)]; return this.takeHero(id);
  }
  // กล่อง SSR: boxIds = ตัวที่ออกหรือเลือกได้  กล่องสุ่มโอกาสเท่ากันทุกองค์  กล่องเลือกต้องระบุ id  คืน null ถ้าเปิดไม่ได้
  boxIds() { return this.pullIds().filter(i => DATA.heroes[i].rare === 'SSR'); }
  openBox(k, id) {
    const n = Object.hasOwn(DATA.boxes, k) && this.s.boxes[k] || 0; if (!n || this.noHero() || k === 'pick' && !this.boxIds().includes(id)) return null; // เกมใหม่ต้องอัญเชิญครั้งแรกก่อน
    this.s.boxes[k] = n - 1; return k === 'pick' ? this.takeHero(id) : this.giveHero('SSR');
  }
  // ได้ฮีโร่ตัวที่ระบุ มีแล้ว = ตัวซ้ำ  ไม่แตะตัวนับการันตีของกาชา
  takeHero(id) {
    const h = this.s.heroes[id]; if (h) h.dup = (h.dup || 0) + 1; else this.addHero(id);
    this.syncUnits(); this.runeChanged(); return { id, isNew: !h };
  }
  grantHero() {
    const odds = Object.entries(this.odds(this.pullPool())); let x = this.rnd() * 100, id = odds[odds.length - 1][0];
    for (const [k, p] of odds) if ((x -= p) < 0) { id = k; break; }
    const h = this.s.heroes[id]; this.s.ssr = DATA.heroes[id].rare === 'SSR' ? 0 : this.s.ssr + 1;
    this.s.pulls++; this.s.pity++;
    if (!h) {
      this.s.pity = 0; this.addHero(id); return { t: 'hero', id, isNew: true, star: 1 };
    }
    h.dup = (h.dup || 0) + 1; return { t: 'hero', id, star: h.star, dup: h.dup }; // ได้เป็นตัวซ้ำเสมอ ไม่มีเพดาน ไม่แจกเพชร (เหลือใช้เอาไปย่อยได้)
  }

  // ---------- ร้านค้า (การเก็บเงินอยู่ใน pay.js ตรงนี้แค่ให้ของ)
  // กรอบรูปโปรไฟล์: ใช้ได้ตามสิทธิ์ที่มีตอนนี้ หมดอายุแล้วหายเอง กรอบจากอีเวนต์ (s.frames) ใช้ได้ตลอด  s.frame = ที่เลือกไว้ ('' ไม่ใส่ 'vip' 'plus') ไม่มีช่องนี้ = ใส่อันสูงสุดให้
  frameOk(k) { return k === 'plus' ? this.plus() : k === 'vip' ? this.premium() : !k || (this.s.frames || []).includes(k); }
  frame() { const k = this.s.frame ?? 'plus'; return this.frameOk(k) ? k : k && this.premium() ? 'vip' : ''; }
  premium(now = api.clock()) { return this.s.shop.until > now; }
  // พรีเมียม+ เป็นพรีเมียมด้วยเสมอ (plus ไม่เกิน until)
  plus(now = api.clock()) { return this.s.shop.plus > now && this.premium(now); }
  // ความเร็วที่ใช้จริง: หมดสิทธิ์แล้วกลับมา x2 เอง
  topSpeed() { return this.plus() ? DATA.speed.plus : DATA.speed.free; }
  pace() { return Math.min(this.s.speed, this.topSpeed()); }
  nextSpeed() { const n = this.pace() + 1; return this.s.speed = n > this.topSpeed() ? 1 : n; }
  canBuy(id) { const p = DATA.shop.find(p => p.id === id); return !!p && !p.off && !(p.once && this.s.shop[id]) && this.packOpen(p) && (!p.after || !!this.s.shop[p.after]) && !(p.hero && this.noHero()); } // ยังไม่มีฮีโร่: ให้อัญเชิญครั้งแรก (SSR แน่นอน) ก่อน
  packOpen(p) { return !p.need || this.s.best > p.need; } // แพ็กโผล่ในร้านหรือยัง
  // ให้ของตามใบเสร็จ ใบเดิมใช้ซ้ำไม่ได้  พรีเมียมซื้อซ้ำ = ต่อวันเพิ่ม
  // ไม่เช็ก once ตรงนี้: ถ้าจ่ายเงินมาแล้วต้องได้ของเสมอ (การกันซื้อซ้ำทำก่อนจ่าย)
  deliver(id, receipt, now = api.clock()) {
    const p = DATA.shop.find(p => p.id === id), w = this.s.shop;
    if (!receipt || !p || w.receipts.includes(receipt)) return null;
    const gold = p.goldMin ? Math.round(Math.max(200, (this.s.rate || this.killGold() / 3) * 60 * p.goldMin)) : 0;
    w.receipts.push(receipt); if (p.once) w[id] = true;
    if (p.days) w.until = Math.max(now, w.until) + p.days * 864e5;
    const fresh = p.plus && !this.plus(now); if (fresh) for (const k of ['rune', 'mat']) this.keys(k, now);
    if (p.plus) w.plus = Math.max(now, w.plus || 0) + p.days * 864e5; // ใช้พรีเมียม+ ก่อน วันพรีเมียมเดิมต่อท้าย
    if (fresh) this.plusKeys();
    this.s.gems += p.gems || 0; this.s.gold += gold; this.s.ticket += p.ticket || 0;
    const [hero, n] = p.hero || [], isNew = !!hero && !this.s.heroes[hero]; for (let i = 0; i < n; i++) this.takeHero(hero);
    for (const k in p.mat) this.s.mats[k] = this.mat(k) + p.mat[k]; for (const k in p.card) this.s.cards[k] = (this.s.cards[k] || 0) + p.card[k]; if (p.card) this.joinElves();
    return { id, gems: p.gems || 0, ticket: p.ticket || 0, gold, days: p.days || 0, plus: !!p.plus, hero: hero && { id: hero, n, isNew }, mat: p.mat, card: p.card };
  }
  // เพิ่งเริ่มพรีเมียม+ (ซื้อ หรือรับจากจดหมาย) ได้กุญแจของวันนี้ทันที ไม่ต้องรอ 23:00
  plusKeys() { for (const k of ['rune', 'mat']) this.keyBox(k).keys += DATA.plus.keys; }
  // ค่ารีเซ็ตดาวของฮีโร่ดาวแดง
  resetFee() { return DATA.cbt?.reset ?? DATA.reset.gems; }
  // ของแจกและการแก้ค่าจากแอดมิน: แต่ละเลขทำครั้งเดียวต่อเซฟ  คืน [{ note, list }] ของรายการที่เพิ่งทำ
  takeMail(mail) {
    const out = [], st = this.s.stage, had = this.plus(); if (Array.isArray(mail) && mail.length) for (const k of ['rune', 'mat']) this.keys(k);
    for (const m of Array.isArray(mail) ? mail : []) {
      if (!m || !Number.isSafeInteger(m.id) || m.id < 1 || this.s.mail.includes(m.id)) continue;
      if (this.mailOld(m)) continue; const r = applyOps(this.s, m.ops); if (!r) continue;
      for (const k in r.save) if (k !== 'team' && k !== 'teams') this.s[k] = r.save[k];
      this.s.mail = [...this.s.mail, m.id].slice(-200); out.push({ note: typeof m.note === 'string' ? m.note.slice(0, 500) : '', list: r.list });
    }
    if (!had && this.plus()) this.plusKeys();
    if (out.length) { this.joinElves(); this.syncUnits(); this.runeChanged(); if (!this.dg && this.s.stage !== st) this.startStage(this.s.stage); }
    return out;
  }
  // ---------- กล่องจดหมาย: ของที่ยังไม่รับอยู่บนเซิร์ฟเวอร์ this.box คือสำเนาจากการซิงก์ล่าสุด (ไม่อยู่ในเซฟ) กดรับแล้วเลขเข้า s.mail
  // คืน { fixed: ผลของรายการแก้ค่าที่ทำทันที, fresh: จำนวนจดหมายที่เพิ่งมา }
  putMail(list) {
    const l = (Array.isArray(list) ? list : []).filter(m => m && Number.isSafeInteger(m.id) && m.id > 0), was = new Set((this.box || []).map(m => m.id)), text = (t, n) => typeof t === 'string' ? t.slice(0, n) : '', time = t => Date.parse(t) || 0;
    const fixed = this.takeMail(l.filter(m => mailFix(m.ops)));
    this.box = l.filter(m => !mailFix(m.ops) && !this.s.mail.includes(m.id)).map(m => { const kind = Object.hasOwn(MAILS, m.kind) ? m.kind : 'gift'; return { id: m.id, kind, title: text(m.title, 60) || MAILS[kind] + 'จากทีมงาน', note: text(m.note, 500), at: time(m.at), until: time(m.until), ops: m.ops || {} }; }).sort((a, b) => b.id - a.id);
    return { fixed, fresh: this.box.filter(m => !was.has(m.id)).length };
  }
  mails(now = api.clock()) { return (this.box || []).filter(m => !m.until || m.until > now); }
  mailItems(m) { return Object.entries((m.ops && m.ops.add) || {}).filter(([k, v]) => Object.hasOwn(OPS, k) && typeof v === 'number' && Number.isFinite(v) && v > 0); }
  // มีของที่เกมรุ่นนี้ไม่รู้จัก (หน้าเก่าที่ยังไม่โหลดใหม่): ห้ามรับหรือจดว่ารับแล้ว รอเกมรุ่นใหม่ ไม่งั้นของหาย
  mailOld(m) { return ['add', 'set'].some(h => Object.keys((m.ops && m.ops[h]) || {}).some(k => !Object.hasOwn(OPS, k))); }
  // ของที่จะล้นถ้ารับตอนนี้ (เช่น กุญแจเต็ม) [[ช่อง, จำนวนที่จะได้จริง]]
  mailLoss(m) {
    this.keys('rune'); this.keys('mat'); const r = applyOps(this.s, m.ops), out = []; if (!r) return out;
    for (const [k, v] of this.mailItems(m)) { if (/^(gold|premium|plus)$/.test(k)) continue; const x = r.list.find(x => x[0] === k), got = x ? x[2] - x[1] : 0; if (got < v) out.push([k, got]); } return out;
  }
  // คืนผลที่ได้ หรือ null ถ้าไม่มีจดหมายนี้ หมดอายุ หรือรับไปแล้ว
  claimMail(id, now) { const m = this.mails(now).find(m => m.id === id); if (!m) return null; this.keys('rune'); this.keys('mat'); const r = this.takeMail([m])[0]; if (!r) return null; this.box = this.box.filter(x => x.id !== id); return { ...r, mail: m }; }
  // รับทั้งหมด เว้นฉบับที่ของจะล้นหรือต้องใช้เกมรุ่นใหม่  คืน { list: ผลแต่ละฉบับ, left: จำนวนที่เว้นไว้ }
  claimAll(now) { const list = []; let left = 0; for (const m of this.mails(now)) { if (this.mailOld(m) || this.mailLoss(m).length) { left++; continue; } const r = this.claimMail(m.id, now); if (r) list.push(r); } return { list, left }; }
  // ของขวัญ CBT ใช้ใบเสร็จ 'cbt-gift' กันรับซ้ำ คืน null ถ้ารับแล้วหรือปิดแจก
  canGift() { return !!DATA.cbt && !this.s.shop.receipts.includes('cbt-gift'); }
  claimGift(now) { if (!this.canGift()) return null; const o = this.deliver(DATA.cbt.pack, 'cbt-gift', now); this.s.gems += DATA.cbt.gems; return Object.assign(o, { gems: o.gems + DATA.cbt.gems }); }
  // ของรายวัน: เพชร (พรีเมียม) และตั๋ว (พรีเมียม+) นับวันแยกกัน ซื้อพรีเมียม+ หลังรับเพชรแล้วยังได้ตั๋วของวันนั้น
  dailyGift(today, now) { const w = this.s.shop; return { gems: this.premium(now) && w.day !== today ? DATA.premium.daily : 0, ticket: this.plus(now) && w.plusDay !== today ? DATA.plus.ticket : 0 }; }
  canDaily(today, now) { const o = this.dailyGift(today, now); return o.gems + o.ticket > 0; }
  claimDaily(today, now) { const o = this.dailyGift(today, now), w = this.s.shop; if (!(o.gems + o.ticket)) return null; if (o.gems) w.day = today; if (o.ticket) w.plusDay = today; this.s.gems += o.gems; this.s.ticket += o.ticket; return o; }

  // ---------- เขาวงกต  รอบที่กำลังเล่น = s.maze.run  { week, no, f ระดับ, squad ที่พาไป, team ชุดล่าสุดที่ลง, fl ชั้นที่อยู่ (0-2), path ช่องที่เดินแล้วในชั้นนี้ (เลขทางเดินของแต่ละแถว), open ห้องที่ยังทำไม่เสร็จ, coin, turn ลำดับการสุ่ม, buy ของที่ซื้อแล้ว, end, hp sk สัดส่วนเลือดและคูลดาวน์, boons ระดับพร }
  // ผังมาจากสัปดาห์ พรและเหตุการณ์มาจากสัปดาห์ + เลขรอบ ปิดเกมเปิดใหม่ได้ตัวเลือกเดิม
  mazeOpen() { return DATA.maze.on.includes(api.server); }
  mazeReady() { return this.mazeOpen() && this.s.best > DATA.maze.need; }
  // รอบที่ค้างข้ามสัปดาห์เล่นต่อจนจบได้ นับเป็นรอบแรกของสัปดาห์ใหม่  รางวัลที่ยังไม่กดรับให้เองเลย -> อยู่ใน this.mazeLate จนกว่าหน้าจอจะหยิบไปแสดง
  mazeBox(now = api.clock()) {
    const m = this.s.maze, { week } = arenaDay(now), held = m.run && !m.run.end ? 1 : 0; if (m.v !== 1) Object.assign(m, { v: 1, n: held, got: m.got || [] }); // เซฟจากรุ่นทดลอง: รอบที่เคยเล่นไม่นับ สถิติยังนับ
    if (m.week !== week) { const o = m.week && this.mazeTake(m); if (o) this.mazeLate = o; Object.assign(m, { week, n: held, best: {}, got: [] }); } return m;
  }
  mazeLeft(now) { return Math.max(0, DATA.maze.runs - this.mazeBox(now).n); }
  // ขั้นรางวัลทั้งหมดของสัปดาห์ { i เลขขั้น, f ระดับ, fl ชั้น, p ของ, ok ถึงแล้ว, got รับแล้ว }  ผ่านระดับสูงกว่า = ระดับล่างถึงด้วย
  mazeSteps(m = this.mazeBox()) { const M = DATA.maze, far = f => Math.max(0, ...M.floors.map((_, i) => i + 1 >= f ? m.best[i + 1] || 0 : 0)); return M.prize.flatMap((l, a) => l.map((p, b) => ({ i: a * M.tiers + b, f: a + 1, fl: b + 1, p, ok: far(a + 1) >= (b + 1) * M.rows, got: m.got.includes(a * M.tiers + b) }))); }
  mazeTake(m) { const l = this.mazeSteps(m).filter(q => q.ok && !q.got), sum = { mat: {} }; if (!l.length) return null; for (const { i, p: { mat = {}, ...p } } of l) { m.got.push(i); for (const k in p) sum[k] = (sum[k] || 0) + p[k]; for (const k in mat) sum.mat[k] = (sum.mat[k] || 0) + mat[k]; } return this.gain(sum); }
  mazeClaim(now) { return this.mazeTake(this.mazeBox(now)); }
  mazeDue(now) { const m = this.mazeBox(now); return this.mazeSteps(m).filter(q => q.ok && !q.got).length; } // กี่ขั้นที่รอกดรับ
  mazeStart(f, ids, now) {
    const M = DATA.maze, m = this.mazeBox(now), l = [...new Set(ids)]; if (!this.mazeReady() || m.run || !M.floors[f - 1] || this.mazeLeft(now) < 1 || l.length < M.min || l.length > M.squad || l.some(id => !this.s.heroes[id])) return false;
    m.n++; const all = v => Object.fromEntries(l.map(id => [id, v])); m.run = { week: m.week, no: m.n, f, lv: this.mazeLv(f), squad: l, team: [], fl: 0, path: [], open: '', coin: 0, turn: 0, buy: [], end: '', hp: all(1), sk: all(.4), boons: {} }; return true;
  }
  mazeLv(f) { return Math.round((this.s.best - 1) * DATA.maze.floors[f - 1].lv); } // ความยากของระดับ f เทียบเท่าด่านไหน
  mazeRnd(k) { const r = this.s.maze.run; return seedRnd(`${r.week}:${r.no}:${r.f}:${r.turn}:${k}`); }
  mazeMap() { const r = this.s.maze.run; return r ? mazeMap(r.week, r.fl) : mazeMap(this.mazeBox().week); }
  mazeFar() { const r = this.s.maze.run; return (r.fl || 0) * DATA.maze.rows + r.path.length; } // ห้องที่เท่าไรนับจากชั้นแรก
  // ทางที่เดินต่อได้ (เลขช่องในแถวถัดไป)
  mazeNext() { const r = this.s.maze.run; if (!r || r.end || r.open) return []; const row = this.mazeMap()[r.path.length], at = r.path[r.path.length - 1]; return !row ? [] : row.map((q, i) => i).filter(i => !r.path.length || row.length === 1 || Math.abs(i - at) <= 1); }
  mazeUp() { const r = this.s.maze.run; return r.squad.filter(id => r.hp[id] > 0); } // คนที่ยังไม่ล้ม
  mazeRoom({ lv, row, col, week, fl = 0 }) {
    const M = DATA.maze, q = mazeMap(week, fl)[row][col], b = DATA.biomes[q.b], boss = q.t === 'boss', mid = q.t === 'elite';
    return { name: M.name, t: q.t, calm: q.t === 'fight', fl, last: boss && fl >= M.tiers - 1, lv: Math.round(lv * M.step[fl] * (1 + M.grow * row)), foe: M.foe[q.t], scene: q.b * DATA.perBiome + 1 + row, mons: b.mons, boss: mid ? b.mid : b.boss, bossName: q.t === 'fight' ? 'ห้องสู้' : mid ? b.midName : b.bossName };
  }
  // ทีมแนะนำของห้อง: ชุดเดิมที่ยังไหวก่อน แล้วเติมตัวที่เลือดเหลือและแรงสุด
  mazeTeam() { const r = this.s.maze.run, up = this.mazeUp(), old = r.team.filter(id => up.includes(id)), v = Object.fromEntries(up.map(id => [id, this.power([id]) * r.hp[id]])); return this.lineUp([...old, ...up.filter(id => !old.includes(id)).sort((a, b) => v[b] - v[a])].slice(0, DATA.slots.length)); }
  // เดินเข้าห้อง col ของแถวถัดไป  ห้องสู้ต้องเรียก mazeFight ต่อ
  mazeGo(col) { const r = this.s.maze.run; if (this.dg || !this.mazeNext().includes(col)) return false; const t = this.mazeMap()[r.path.length][col].t; r.path.push(col); r.turn++; r.buy = []; r.open = t === 'elite' || t === 'boss' ? 'fight' : t; return true; }
  mazeHere() { const r = this.s.maze.run, row = r.path.length - 1; return row < 0 ? null : { f: r.f, lv: r.lv, fl: r.fl || 0, row, col: r.path[row], week: r.week }; }
  mazeFight(ids) {
    const r = this.s.maze.run, up = r && this.mazeUp(), l = [...new Set(ids)]; if (!r || this.dg || r.open !== 'fight' || !l.length || l.length > DATA.slots.length || l.some(id => !up.includes(id))) return false;
    r.team = l.slice(); this.startStage(this.s.stage, true, { id: 'maze', ...this.mazeHere(), squad: l }); return true;
  }
  mazeBoons() { const o = {}, b = this.s.maze.run.boons; for (const k in b) o[k] = DATA.maze.boons[k].v[b[k] - 1]; return o; } // ค่าพรที่มีผลตอนนี้ { ชนิด: ค่า }
  mazeStat(hid, o) { if (this.mz && this.s.maze.run && this.s.maze.run.squad.includes(hid)) for (const k in this.mz) { const s = DATA.maze.boons[k]?.stat; if (s) o[s] += this.mz[k]; } return o; }  // mz.used (พรฮาเดสใช้ไปแล้ว) ไม่ใช่พร
  mazeEnter(dg) {
    const r = this.s.maze.run, solo = !this.place().calm; this.mazeWon = this.mazeDone = false; this.mazeT = 0; this.wave = solo ? DATA.wavesPerStage - 1 : 1; this.boltT = 0;
    for (const u of this.units) { u.max = this.stat(u.id).hp; u.hp = u.max * r.hp[u.id]; u.sk = this.stat(u.id).cd * r.sk[u.id]; if (this.mz.wall) this.shield(u, this.mz.wall); }
  }
  // จดเลือดและคูลดาวน์ของทีมที่ลงสนามกลับเข้ารอบ
  mazeKeep() { const r = this.s.maze.run; if (r) for (const u of this.units) if (u.id in r.hp) { r.hp[u.id] = u.dead ? 0 : Math.min(1, u.hp / u.max); r.sk[u.id] = Math.min(1, u.sk / this.stat(u.id).cd); } }
  mazeWin() {
    const r = this.s.maze.run; this.mazeKeep(); this.mazeWon = this.mazeDone = true; if (!r) return; const t = this.place().t, M = DATA.maze, n = this.mazeFar();
    const m = this.mazeBox(); if (n > (m.best[r.f] || 0)) m.best[r.f] = n; r.coin += M.coin[t] || 0; if (this.mz.dawn) this.mazeHeal(this.mz.dawn);
    if (this.place().last) { r.open = ''; r.end = 'win'; } else { r.open = t !== 'fight' ? 'rare' : 'boon'; r.turn++; }
  }
  mazeLost() { const r = this.s.maze.run; if (!r) return; this.mazeKeep(); this.mazeDone = true; for (const u of this.units) if (u.id in r.hp) r.hp[u.id] = 0; if (!this.mazeUp().length) { r.open = ''; r.end = 'lose'; } }
  mazeHeal(v) { const r = this.s.maze.run; for (const id of this.mazeUp()) r.hp[id] = Math.min(1, r.hp[id] + v); }
  // พร 3 แบบให้เลือก  ห้องเดิมได้ชุดเดิมเสมอ  คืน [{ k, lv ระดับหลังรับ, was }]
  mazeOffer(rare = this.s.maze.run.open === 'rare') {
    const r = this.s.maze.run, rnd = this.mazeRnd('boon'), l = Object.keys(DATA.maze.boons).filter(k => (r.boons[k] || 0) < 3), o = []; while (o.length < 3 && l.length) o.push(l.splice(Math.floor(rnd() * l.length), 1)[0]);
    return o.map(k => ({ k, was: r.boons[k] || 0, lv: Math.min(3, (r.boons[k] || 0) + (rare ? 2 : 1)) }));
  }
  mazePick(i) { const r = this.s.maze.run; if (!r || this.dg || !['boon', 'rare'].includes(r.open)) return null; const o = i < 0 ? null : this.mazeOffer()[i]; if (i >= 0 && !o) return null; if (o) r.boons[o.k] = o.lv; else r.coin += DATA.maze.coin.pass; r.open = ''; return { ...(o || { coin: DATA.maze.coin.pass }), up: this.mazeClimb() }; }
  // ล้มบอสประจำชั้นและเลือกพรแล้ว: พักทีมแล้วขึ้นชั้นต่อไป  คืนเลขชั้นใหม่ หรือ 0 ถ้ายังไม่จบชั้น
  mazeClimb() { const r = this.s.maze.run, M = DATA.maze; if (r.path.length < M.rows || (r.fl || 0) >= M.tiers - 1) return 0; for (const id of r.squad) r.hp[id] = r.hp[id] > 0 ? Math.min(1, r.hp[id] + M.rest.heal) : M.rest.rise; r.fl = (r.fl || 0) + 1; r.path = []; return r.fl + 1; }
  mazeQuiz() { return ['altar', 'dice', 'statue', 'curse'][Math.floor(this.mazeRnd('quiz')() * 4)]; }
  mazeTop() { const r = this.s.maze.run; return this.mazeUp().sort((a, b) => r.hp[b] - r.hp[a] || this.power([b]) - this.power([a]))[0]; } // คนที่เลือดเหลือมากสุด
  // ทำอะไรในห้องที่ไม่ต้องสู้  คืน { text สิ่งที่เกิด } หรือ null ถ้าทำไม่ได้  id = ฮีโร่ที่จะชุบ
  mazeDo(k, id) {
    const r = this.s.maze.run, M = DATA.maze, S = M.shop, Q = M.quiz, C = M.coin; if (!r || this.dg || !r.open) return null; const t = r.open, quiz = t === 'quiz' && this.mazeQuiz(), done = text => { r.open = ''; return { text }; }, rare = text => { r.open = 'rare'; r.turn++; return { text }; }, pay = n => r.coin >= n && (r.coin -= n, true), fallen = id && r.hp[id] === 0;
    if (k === 'leave') return t === 'shop' || quiz ? done('เดินต่อ') : null;
    if (t === 'spring') { if (k === 'heal') { this.mazeHeal(M.spring.heal); return done('ทั้งทีมฟื้นเลือดแล้ว'); } if (k === 'rise' && fallen) { r.hp[id] = M.spring.rise; return done(`${DATA.heroes[id].name}ฟื้นแล้ว`); } return null; }
    if (t === 'chest') { if (k === 'coin') { r.coin += C.chest; return done(`ได้เหรียญ ${C.chest}`); } if (k === 'boon') { r.open = 'boon'; r.turn++; return { text: 'เลือกพรได้ 1 อย่าง' }; } return null; }
    if (t === 'shop') {
      if (/^b[0-2]$/.test(k)) { const i = +k[1], o = r.buy.includes(i) ? null : this.mazeShop()[i]; if (!o || !pay(S.boon)) return null; r.boons[o.k] = Math.min(3, (r.boons[o.k] || 0) + 1); r.buy.push(i); return { text: `ได้พร${M.boons[o.k].name}` }; }
      if (k === 'potion' && !r.buy.includes(3) && pay(S.potion)) { this.mazeHeal(S.heal); r.buy.push(3); return { text: 'ทั้งทีมฟื้นเลือดแล้ว' }; }
      if (k === 'rise' && fallen && !r.buy.includes(4) && pay(S.rise)) { r.hp[id] = S.back; r.buy.push(4); return { text: `${DATA.heroes[id].name}ฟื้นแล้ว` }; } return null;
    }
    if (quiz === 'altar' && k === 'yes') { for (const h of this.mazeUp()) r.hp[h] = Math.max(.05, r.hp[h] - Q.blood); return rare('เทพรับเลือดแล้ว เลือกพรหายากได้ 1 อย่าง'); }
    if (quiz === 'dice' && k === 'yes' && pay(Q.bet)) { const win = this.mazeRnd('dice')() < .5; if (win) r.coin += Q.win; return done(win ? `โชคดี! ได้เหรียญ ${Q.win}` : 'แพ้พนัน เสียเหรียญไปแล้ว'); }
    if (quiz === 'statue') { if (k === 'yes') { this.mazeHeal(Q.pray); return done('ทั้งทีมฟื้นเลือดแล้ว'); } if (k === 'no') { r.coin += C.statue; return done(`ได้เหรียญ ${C.statue}`); } }
    if (quiz === 'curse' && k === 'yes') { const h = this.mazeTop(); r.hp[h] *= 1 - Q.curse; r.coin += C.curse; return done(`ได้เหรียญ ${C.curse} ${DATA.heroes[h].name}เสียเลือดครึ่งหนึ่ง`); }
    return null;
  }
  // พร 3 อย่างในร้าน คงเดิมระหว่างอยู่ในร้าน (ไม่ขึ้นกับพรที่เพิ่งซื้อ) ชิ้นที่เต็มระดับแล้ว = null
  mazeShop() { const r = this.s.maze.run, rnd = this.mazeRnd('shop'), l = Object.keys(DATA.maze.boons), o = []; while (o.length < 3) o.push(l.splice(Math.floor(rnd() * l.length), 1)[0]); return o.map(k => (r.boons[k] || 0) < 3 ? { k, was: r.boons[k] || 0, lv: (r.boons[k] || 0) + 1 } : null); }
  mazeQuit() { if (this.dg && this.dg.id === 'maze') return false; this.s.maze.run = null; return true; } // ปิดหน้าสรุป หรือยอมแพ้
  // ---------- บอสโลก (สิทธิ์ ดาเมจ รางวัล) วันและสัปดาห์เดียวกับอารีน่า
  raidOpen() { return this.s.best > DATA.raid.need; }
  // ขึ้นสัปดาห์ใหม่: รางวัลที่ถึงแล้วแต่ยังไม่กดรับ ให้เองเลย -> อยู่ใน this.raidWon จนกว่าหน้าจอจะหยิบไปแสดง
  raidBox(now = api.clock()) {
    const a = this.s.raid, { day, week } = arenaDay(now); if (a.day !== day) { a.day = day; a.n = 0; }
    if (a.week !== week) { const o = a.week && this.raidTake(a); if (o) this.raidWon = o; if (a.week && a.dmg > 0) a.old = { week: a.week, team: a.team }; Object.assign(a, { week, dmg: 0, best: 0, part: 1, mine: 0, team: 0 }); }
    return a;
  }
  raidLeft(now) { return Math.max(0, DATA.raid.daily - this.raidBox(now).n); }
  raidDone(dmg, now, team) { const a = this.raidBox(now); if (a.n >= DATA.raid.daily) return false; dmg = Math.min(DATA.raid.cap, Math.max(0, Math.round(dmg) || 0)); a.n++; this.festCount('raid'); a.dmg += dmg; if (team && dmg > a.best) this.s.used.raid = team.slice(); a.best = Math.max(a.best, dmg); return true; }
  // จำนวนขั้นที่ถึงแล้ว [ของเรา, ของทุกคน]
  raidGot(a = this.s.raid) { const R = DATA.raid; return [R.mine.filter(q => a.dmg >= q.at).length, a.dmg > 0 ? R.team.filter(q => a.part <= q.at).length : 0]; }
  raidReady(now) { const a = this.raidBox(now), [m, t] = this.raidGot(a); return Math.max(0, m - a.mine) + Math.max(0, t - a.team); }
  // เลือดสุดท้ายของสัปดาห์ที่แล้วจากเซิร์ฟเวอร์: ให้รางวัลรวมส่วนที่บอสโดนลดหลังเราเข้าดูครั้งสุดท้าย
  raidPrev(week, part) { const a = this.s.raid, o = a.old; if (!o) return null; a.old = null; return o.week === week ? this.raidTake({ week, dmg: 1, part, mine: DATA.raid.mine.length, team: o.team }) : null; }
  raidClaim(now) { return this.raidTake(this.raidBox(now)); }
  raidTake(a) {
    const [m, t] = this.raidGot(a), l = [...DATA.raid.mine.slice(a.mine, m), ...DATA.raid.team.slice(a.team, t)]; if (!l.length) return null;
    a.mine = Math.max(a.mine, m); a.team = Math.max(a.team, t); const sum = { mat: {} };
    for (const q of l) { const { mat = {}, ...p } = raidPrize(q, a.week); for (const k in p) sum[k] = (sum[k] || 0) + p[k]; for (const k in mat) sum.mat[k] = (sum.mat[k] || 0) + mat[k]; }
    return this.gain(sum);
  }

  // ---------- อารีน่า (สิทธิ์ คะแนน เหรียญ ร้าน) วันและสัปดาห์นับตามเวลาไทยเหมือนเซิร์ฟเวอร์ สัปดาห์เริ่มวันจันทร์
  arenaOpen() { return this.s.best > DATA.arena.need; }
  // อัปเดตวันและสัปดาห์ ถ้าขึ้นสัปดาห์ใหม่ รับเหรียญของสัปดาห์ก่อนให้เอง -> { coin, tier } อยู่ใน this.arenaWon จนกว่าหน้าจอจะหยิบไปแสดง
  arenaBox(now = api.clock()) {
    const a = this.s.arena, { day, week } = arenaDay(now); a.top = Math.max(a.top, a.pts); a.day = day;
    const step = DATA.arena.every * 1000; if (!a.n || !a.at || a.at > now) a.at = now; else { const k = Math.min(a.n, Math.floor((now - a.at) / step)); a.n -= k; a.at = a.n ? a.at + k * step : now; } // คืนสิทธิ์ตามเวลา รวมตอนปิดเกม
    if (a.week !== week) {
      if (a.week && a.win + a.lose) { const t = arenaTier(a.pts); a.coin += t.coin; this.s.gems += t.gems; this.arenaWon = { coin: t.coin, gems: t.gems, tier: t.name }; }
      if (a.week) a.pts = arenaSoft(a.pts); a.week = week; a.win = a.lose = 0; a.buy = {};
    }
    return a;
  }
  arenaLeft(now) { return Math.max(0, DATA.arena.cap - this.arenaBox(now).n); }
  arenaWait(now = api.clock()) { const a = this.arenaBox(now); return a.n ? Math.max(1, Math.ceil((a.at + DATA.arena.every * 1000 - now) / 1000)) : 0; } // อีกกี่วินาทีได้คืน 1 ครั้ง (0 = เต็ม)
  // ยึดคะแนนและสิทธิ์ตามเซิร์ฟเวอร์  r = คำตอบของ indiz_arena (wait = อีกกี่วินาทีได้คืน 1 ครั้ง)
  arenaSync(r, now = api.clock()) {
    const a = this.arenaBox(now), D = DATA.arena, int = v => Number.isFinite(v) ? Math.max(0, Math.floor(v)) : 0;
    a.pts = Math.max(D.floor, int(r.pts)); a.win = int(r.win); a.lose = int(r.lose); a.n = Math.min(D.cap, int(r.n)); a.at = now - (D.every - Math.min(D.every, int(r.wait) || D.every)) * 1000; return a;
  }
  arenaTeam() { const l = this.s.arena.def.filter(id => this.s.heroes[id]); return l.length ? l : this.s.teams[this.s.teamNo]; }
  setArenaTeam(ids) { const l = [...new Set(ids)]; if (!l.length || l.length > DATA.slots.length || l.some(id => !this.s.heroes[id])) return false; this.s.arena.def = l; return true; }
  // ใช้สิทธิ์ 1 ครั้งแล้วบันทึกผล  delta = คะแนนที่เซิร์ฟเวอร์คิดให้ (ไม่ใส่ = คิดเอง)
  arenaDone(name, win, foePts, delta, now) {
    const a = this.arenaBox(now), D = DATA.arena, { gems, coin } = win ? D.win : D.lose; if (a.n >= D.cap) return null;
    const d = delta === undefined ? Math.max(D.floor - a.pts, arenaDelta(a.pts, foePts, win)) : delta;
    a.n++; a.pts += d; a[win ? 'win' : 'lose']++; a.coin += coin; this.s.gems += gems; a.log = [[cleanName(name), win, d], ...a.log].slice(0, 10); this.count('arena');
    const first = win && a.won !== a.day ? this.gain(D.win1) : null; if (first) a.won = a.day; return { win, delta: d, gems, coin, first };
  }
  arenaCan(k, now) { const q = DATA.arena.shop[k], a = this.arenaBox(now); return !!q && a.coin >= q.cost && (a.buy[k] || 0) < q.max; }
  arenaBuy(k, now) {
    if (!this.arenaCan(k, now)) return null; const a = this.s.arena, r = this.s.runes, { n } = DATA.arena.shop[k], out = {};
    if (k === 'rune' && this.bagFull()) return { full: true }; // ไม่มีที่เก็บ ไม่เสียเหรียญ
    a.coin -= DATA.arena.shop[k].cost; a.buy[k] = (a.buy[k] || 0) + 1;
    if (k === 'rune') { const l = Object.keys(DATA.runes.sets); out.rune = this.newRune(6, l[Math.floor(this.rnd() * l.length)]); r.list.push(out.rune); }
    else if (k === 'soul') this.s.mats.soul = this.mat('soul') + n;
    else if (k === 'keys') r.keys = this.keys('rune', now) + n;
    else if (k === 'stone') r.stone += n;
    else if (k === 'gold') this.s.gold += out.gold = Math.max(this.s.rate, this.killGold(this.s.best) / 3) * DATA.arena.shop.gold.min * 60;
    return out;
  }

  // ---------- ออฟไลน์
  offline(sec) {
    const left = api.clock() - sec * 1000, cap = this.premium(left) ? DATA.premium.offlineCap : DATA.offlineCap, mul = this.plus(left) ? DATA.plus.offline : 1; // นับสิทธิ์ที่มีตอนออกจากเกม
    const t = Math.min(sec, cap), g = this.s.rate * t * DATA.offlineRate * mul;
    if (g > 0) this.s.gold += g;
    return { sec: t, gold: g, cap, mul };
  }
}

// วันและวันจันทร์ของสัปดาห์ตามเวลาไทย โดยขึ้นวันใหม่ตอน DATA.resetHour (ตรงกับ indiz.arena_now ใน supabase/arena.sql แก้แล้วต้องแก้ทั้งสองที่) ใช้กับดันเจี้ยน อารีน่า ภารกิจ เช็คอิน และสุ่มฟรี
function arenaDay(now) { const d = new Date(now + (31 - DATA.resetHour) * 36e5), f = x => x.toISOString().slice(0, 10); return { day: f(d), week: f(new Date(+d - (d.getUTCDay() + 6) % 7 * 864e5)) }; }
// เขาวงกต: สุ่มจากข้อความ (ข้อความเดิมได้ผลเดิมทุกเครื่อง)
function seedRnd(t) { let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = h + 0x6D2B79F5 | 0; let x = Math.imul(h ^ h >>> 15, 1 | h); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; }; }
// ผังของสัปดาห์: แถวละ 3 ห้อง { t ชนิด, b ศัตรูจากบทไหน } แถวสุดท้ายบอสห้องเดียว  เดินได้เฉพาะช่องตรงหน้าและเยื้องข้าง 1 ช่อง
const mazeBox = {};
function mazeMap(week, fl = 0) {
  const key = fl ? `${week}:${fl}` : week; if (mazeBox[key]) return mazeBox[key]; const rnd = seedRnd('map:' + key), one = l => l[Math.floor(rnd() * l.length)], mix = l => { for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; }, B = DATA.biomes.length;
  const rows = [['fight', 'fight', 'fight'], ['fight', 'fight', one(['chest', 'quiz'])], ['fight', 'elite', one(['shop', 'quiz', 'chest'])], ['fight', 'elite', one(['spring', 'quiz'])], ['spring', 'shop', one(['elite', 'fight'])]];
  const bs = Array.from({ length: B - 1 }, (_, i) => i), rb = seedRnd('boss:' + week); for (let i = bs.length - 1; i > 0; i--) { const j = Math.floor(rb() * (i + 1)); [bs[i], bs[j]] = [bs[j], bs[i]]; }
  return mazeBox[key] = [...rows.map(l => { const bs = mix(Array.from({ length: B }, (_, i) => i)); return mix(l).map((t, i) => ({ t, b: bs[i] })); }), [{ t: 'boss', b: fl >= DATA.maze.tiers - 1 ? B - 1 : bs[fl] }]]; // ชั้นสุดท้าย = มิโนทอร์ เจ้าเขาวงกต  ชั้นอื่นสุ่มตามสัปดาห์ ไม่ซ้ำกัน
}
const weekWait = now => { const d = (now + (31 - DATA.resetHour) * 36e5 - 3456e5) % 6048e5; return Math.ceil((6048e5 - d) / 1000); }; // อีกกี่วินาทีจบสัปดาห์ (1 ม.ค. 1970 = พฤหัส วันจันทร์แรกคือวันที่ 5)
const resetWait = now => Math.ceil((864e5 - (now + (31 - DATA.resetHour) * 36e5) % 864e5) / 1000); // อีกกี่วินาทีถึงเวลาเติมรอบ
const arenaTier = pts => DATA.arena.tiers.filter(t => pts >= t.from).pop();
// ขึ้นสัปดาห์ใหม่: คะแนนขยับกลับเข้าหาค่าตั้งต้นครึ่งทาง
const arenaSoft = pts => Math.floor((pts + DATA.arena.pts) / 2);
const arenaDelta = (me, foe, win) => win ? Math.max(10, Math.min(30, 20 + Math.trunc((foe - me) / 20))) : -Math.max(5, Math.min(15, 10 - Math.trunc((foe - me) / 40)));

// ธาตุที่ตีบอสโลกแรงขึ้นของสัปดาห์นั้น วนครบ 4 ธาตุ และรางวัล 1 ขั้นในรูปที่ gain() ใช้
const raidEl = week => Object.keys(DATA.elements)[((Math.round(Date.parse(week) / 6048e5) || 0) % 4 + 4) % 4];
function raidPrize(q, week) { const { at, seal, soul, ...p } = q; if (seal || soul) p.mat = Object.assign({}, seal && { [raidEl(week)]: seal }, soul && { soul }); return p; }

const UNITS = ['', 'K', 'M', 'B', 'T'];
for (const a of 'abcd') for (const b of 'abcdefghijklmnopqrstuvwxyz') UNITS.push(a + b); // ถึงราว 10^324 เท่าที่ตัวเลขในเบราว์เซอร์เก็บได้
function fmt(n) {
  n = Math.floor(n); if (n < 10000) return n.toLocaleString('en-US');
  let i = 0; while (n >= 1000 && i < UNITS.length - 1) { n /= 1000; i++; }
  return (n < 9.995 ? n.toFixed(2) : n < 99.95 ? n.toFixed(1) : Math.floor(n)) + UNITS[i];
}

// clock = เวลาที่ใช้คิดของรายวัน กุญแจ พรีเมียม  หน้าเกมเปลี่ยนเป็นเวลาเซิร์ฟเวอร์ (Member.clock) ห้ามเรียก Date.now() ตรงๆ ในระบบเกม
const api = { setBanners, setSouls, soulRounds, soulDays, clock: () => Date.now(), server: 1 /* เซิร์ฟเวอร์ที่เล่นอยู่ (ui.js ตั้งให้) */, cleanMile, cleanMaze, mazeMap, soulOnly, soulGear, cleanAlly, palCode, grow, costTo, skillUps, skillAt, towerFloor, versus, sceneOf, stageName, DATA, EFFECT, Game, starInfo, fmt, newSave, cleanSave, cleanName, OPS, MAILS, mailFix, applyOps, arenaDay, arenaTier, weekWait, arenaSoft, arenaDelta, raidEl, raidPrize };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Core = api;
})(typeof window !== 'undefined' ? window : globalThis);
