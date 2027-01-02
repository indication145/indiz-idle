// ฉากหลังของด่าน: ภาพ 7 ชั้นเลื่อนไม่เท่ากัน + แสงและอากาศเฉพาะด่าน
// ภาพ assets/world/stages/<ฉาก>_<ชั้น>.png สร้างจาก sprites/scenes/make_scenes.py
(function () {
'use strict';
const H = 270, FADE = .8;
let W = 480; // ความกว้างของฉาก จอแนวนอนกว้างกว่า 480 ได้ (พื้นที่ของทีมยังเป็น 480 กลางฉาก ดู View.resize)
// ช่วงของภาพฟ้า (กว้าง 480) ที่ไม่มีดวงอาทิตย์ ดวงจันทร์ หรือแสงสะท้อนน้ำ: บวก = นับจากขอบซ้าย ลบ = นับจากขอบขวา  ฉากใหม่ต้องเพิ่ม
const SKY_CLEAR = { meadow: 200, forest: 150, beach: 220, village: -200, city: 230, eclipse: 170, desert: -240, snow: 240, forge: 80, olympus: 220 };
let TOP = 0; // ท้องฟ้าที่ต่อเพิ่มเหนือภาพเดิม (พิกเซล) สำหรับจอแนวตั้ง พิกัด y ติดลบได้ถึง -TOP
// [ชั้น, ความเร็วเทียบกับพื้น] เรียงหลังไปหน้า (fg วาดทีหลัง อยู่หน้าตัวละคร)
const LAYERS = [['sky', 0], ['cloud', .04], ['far', .1], ['hill', .22], ['mid', .45], ['gr', 1], ['fg', 1.25]];

// moods = 5 ด่านของฉาก ด่านที่ 5 คือบอส (ใส่ 10 แบบได้ ถ้าฉากเดียวใช้ทั้งบท 5 แบบหลังคือครึ่งหลังของบท)  name ชื่อช่วงเวลา, tint [สี, โหมดผสม, ความเข้ม], fx [ชนิด, จำนวน]
const SCENES = {
  meadow: { rays: [330, '#fff3c0'], moods: [
    { name: 'ยามเช้า', tint: ['#ffd9a0', 'soft-light', .45], fx: [['pollen', 14], ['bird', 4]], rays: .1 },
    { name: 'ยามสาย', fx: [['butterfly', 5], ['bird', 3], ['pollen', 8]] },
    { name: 'ลมทุ่งพัด', tint: ['#c8ffe0', 'soft-light', .35], fx: [['leaf', 22], ['bird', 5]], wind: 5 },
    { name: 'ยามเย็น', tint: ['#ffb066', 'multiply', .5], fx: [['pollen', 22], ['bird', 6]], rays: .13 },
    { name: 'ฟ้าครึ้มก่อนศึก', tint: ['#8f86b8', 'multiply', .72], fx: [['leaf', 26], ['ember', 16]], wind: 9 } ] },
  forest: { rays: [250, '#fbffd8'], falls: [[130, 30], [168, 12], [400, 22], [640, 40], [690, 14], [880, 24]], moods: [
    { name: 'แสงแรก', fx: [['pollen', 20], ['butterfly', 4]], rays: .16 },
    { name: 'หมอกบาง', tint: ['#dff7ea', 'soft-light', .4], fx: [['fog', 5], ['leaf', 8]], rays: .08 },
    { name: 'ฝนโปรย', tint: ['#7fa6b0', 'multiply', .55], fx: [['rain', 70], ['fog', 3]] },
    { name: 'หิ่งห้อยยามค่ำ', tint: ['#3f6796', 'multiply', .72], fx: [['firefly', 30]] },
    { name: 'ป่าอาถรรพ์', tint: ['#5f8f9c', 'multiply', .7], fx: [['fog', 5], ['spore', 26], ['ember', 10]] } ] },
  beach: { water: [166, 196, '#fff3cf'], moods: [
    { name: 'แดดบ่าย', tint: ['#ffe9b8', 'soft-light', .5], fx: [['bird', 6]] },
    { name: 'ตะวันคล้อย', fx: [['bird', 4], ['pollen', 10]] },
    { name: 'ลมทะเล', tint: ['#ffc0d8', 'soft-light', .4], fx: [['petal', 18], ['bird', 7]], wind: 6 },
    { name: 'แสงสุดท้าย', tint: ['#b87aa8', 'multiply', .5], fx: [['firefly', 12], ['bird', 3]] },
    { name: 'ทะเลเดือด', tint: ['#c0566c', 'multiply', .55], fx: [['ember', 34], ['bird', 3]], wind: 9 } ] },
  village: { water: [174, 208, '#ffe2c4'], stars: 80, moods: [
    { name: 'โพล้เพล้', tint: ['#ffc6a0', 'soft-light', .5], fx: [['bird', 5]] },
    { name: 'คืนลอยโคม', fx: [['skylantern', 14]] },
    { name: 'หิ่งห้อยริมน้ำ', tint: ['#7f8be0', 'multiply', .35], fx: [['firefly', 28]] },
    { name: 'ฝนค่ำ', tint: ['#6f7cb8', 'multiply', .55], fx: [['rain', 80]] },
    { name: 'คลื่นลมแรง', tint: ['#8a5a92', 'multiply', .6], fx: [['rain', 50], ['ember', 18]], wind: 10 } ] },
  city: { stars: 130, moods: [
    { name: 'จันทร์เต็มดวง', fx: [['petal', 14]] },
    { name: 'งานโคมลอย', tint: ['#ffb080', 'soft-light', .35], fx: [['skylantern', 18]] },
    { name: 'ฝนดาวตก', tint: ['#8fa4ff', 'soft-light', .4], fx: [['shooting', 5], ['petal', 8]] },
    { name: 'หมอกราตรี', tint: ['#6a78c8', 'multiply', .45], fx: [['fog', 6], ['firefly', 14]] },
    { name: 'คืนต้องสาป', tint: ['#a8527c', 'multiply', .6], fx: [['ember', 30], ['fog', 3]] } ] },
  eclipse: { stars: 130, corona: [240, 92, 47], moods: [
    { name: 'เริ่มคราส', fx: [['stardust', 20]] },
    { name: 'กลีบบุปผาปลิว', tint: ['#ff9cd4', 'soft-light', .35], fx: [['petal', 30]] },
    { name: 'ดาวร่วง', tint: ['#7fb0ff', 'soft-light', .45], fx: [['shooting', 6], ['stardust', 14]] },
    { name: 'ม่านวิญญาณ', tint: ['#5f8fc8', 'multiply', .5], fx: [['spore', 34], ['fog', 4]] },
    { name: 'คราสเต็มดวง', tint: ['#c03a5c', 'multiply', .55], fx: [['ember', 40], ['stardust', 12]] } ] },
  desert: { rays: [330, '#fff0c0'], moods: [
    { name: 'รุ่งสางเหนือเนินทราย', tint: ['#ffc890', 'soft-light', .5], fx: [['bird', 4], ['sand', 14]], rays: .1 },
    { name: 'แดดเที่ยง', fx: [['sand', 18], ['bird', 3]] },
    { name: 'ลมทรายพัด', tint: ['#ffd9a0', 'soft-light', .45], fx: [['sand', 60]], wind: 6 },
    { name: 'เย็นย่ำ', tint: ['#ff9a5c', 'multiply', .5], fx: [['sand', 20], ['bird', 5]], rays: .12 },
    { name: 'พายุทราย', tint: ['#c8743c', 'multiply', .55], fx: [['sand', 90], ['fog', 4]], wind: 10 },
    { name: 'โพล้เพล้', tint: ['#d98aa8', 'multiply', .45], fx: [['sand', 14], ['bird', 4]] },
    { name: 'คืนทะเลทราย', tint: ['#4a5cb0', 'multiply', .7], fx: [['stardust', 24], ['firefly', 10]] },
    { name: 'ดาวตกเหนือวิหาร', tint: ['#5a58b8', 'multiply', .65], fx: [['shooting', 5], ['sand', 12]] },
    { name: 'หมอกฝุ่น', tint: ['#b89078', 'multiply', .5], fx: [['fog', 6], ['sand', 30]] },
    { name: 'ตะวันเลือด', tint: ['#c8402c', 'multiply', .55], fx: [['ember', 34], ['sand', 40]], wind: 6 } ] },
  snow: { stars: 110, aurora: 1, moods: [
    { name: 'แสงเหนือ', fx: [['snow', 26]] },
    { name: 'หิมะโปรย', tint: ['#c8e4ff', 'soft-light', .35], fx: [['snow', 60]] },
    { name: 'หมอกน้ำแข็ง', tint: ['#8fb4d8', 'multiply', .4], fx: [['fog', 6], ['snow', 20]] },
    { name: 'คืนฟ้าใส', fx: [['shooting', 4], ['stardust', 18]] },
    { name: 'พายุหิมะ', tint: ['#6a8cc0', 'multiply', .5], fx: [['snow', 150]], wind: 9 },
    { name: 'เกล็ดน้ำแข็งพราว', tint: ['#a0fff0', 'soft-light', .4], fx: [['stardust', 30], ['snow', 20]] },
    { name: 'วิญญาณเหมันต์', tint: ['#5c9cc8', 'multiply', .4], fx: [['spore', 34], ['snow', 20]] },
    { name: 'หิมะหนัก', tint: ['#b4c8ec', 'multiply', .4], fx: [['snow', 100]], wind: 3 },
    { name: 'ดาวร่วงเหนือยอดเขา', tint: ['#9a8cff', 'soft-light', .45], fx: [['shooting', 7], ['snow', 16]] },
    { name: 'ลมหายใจโบเรอัส', tint: ['#4c62b8', 'multiply', .55], fx: [['snow', 170], ['fog', 4]], wind: 12 } ] },
  forge: { moods: [
    { name: 'เตาแรก', fx: [['ember', 26]] },
    { name: 'ควันเตาหลอม', tint: ['#a87868', 'multiply', .4], fx: [['fog', 5], ['ember', 18]] },
    { name: 'ประกายไฟ', tint: ['#ffb060', 'soft-light', .5], fx: [['ember', 60]] },
    { name: 'เถ้าโปรย', tint: ['#8878a0', 'multiply', .4], fx: [['ash', 50], ['ember', 14]] },
    { name: 'ลาวาเดือด', tint: ['#ff8a50', 'soft-light', .4], fx: [['ember', 80]], wind: 4 },
    { name: 'กะดึก', tint: ['#7078c0', 'multiply', .4], fx: [['ember', 22], ['ash', 14]] },
    { name: 'ไฟสีคราม', tint: ['#5cc8ff', 'soft-light', .5], fx: [['spore', 30], ['ember', 12]] },
    { name: 'ฝนเถ้า', tint: ['#807080', 'multiply', .45], fx: [['ash', 90]], wind: 5 },
    { name: 'เตาทวยเทพ', tint: ['#ffd870', 'soft-light', .55], fx: [['ember', 40], ['stardust', 20]] },
    { name: 'หัวใจทาลอสลุกโชน', tint: ['#ff5a30', 'soft-light', .45], fx: [['ember', 100], ['fog', 3]], wind: 6 } ] },
  olympus: { rays: [340, '#fff6d0'], moods: [
    { name: 'เช้าเหนือเมฆ', tint: ['#ffe0b0', 'soft-light', .45], fx: [['bird', 5], ['pollen', 12]], rays: .12 },
    { name: 'ฟ้าใส', fx: [['bird', 4], ['butterfly', 4]] },
    { name: 'กลีบมะกอกปลิว', tint: ['#d8ffd8', 'soft-light', .35], fx: [['leaf', 24], ['bird', 3]], wind: 4 },
    { name: 'ทะเลหมอก', tint: ['#c8d8f8', 'multiply', .35], fx: [['fog', 7]] },
    { name: 'เมฆพิโรธ', tint: ['#7a80b8', 'multiply', .6], fx: [['rain', 60], ['leaf', 14]], wind: 8 },
    { name: 'ยามทอง', tint: ['#ffb45c', 'multiply', .45], fx: [['pollen', 26], ['bird', 5]], rays: .15 },
    { name: 'สนธยาสีกุหลาบ', tint: ['#ff9cc4', 'multiply', .45], fx: [['petal', 28]] },
    { name: 'คืนแห่งเทพ', tint: ['#4c5cb8', 'multiply', .7], fx: [['stardust', 30], ['shooting', 3]] },
    { name: 'โคมลอยถวายเทพ', tint: ['#6a58b0', 'multiply', .6], fx: [['skylantern', 16]] },
    { name: 'พิพากษาโอลิมปัส', tint: ['#b8487c', 'multiply', .55], fx: [['ember', 36], ['stardust', 16]], wind: 5 } ] },
};

const names = [];
for (const s of Object.keys(SCENES)) for (const [l] of LAYERS) names.push(`bg_${s}_${l}`);
const mod = (a, n) => ((a % n) + n) % n;
const hash = n => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

// อนุภาคคำนวณตำแหน่งจากเวลาโดยตรง ไม่ต้องเก็บสถานะ  a,b,c = เลขสุ่มประจำตัว 0-1
const wrap = (x, pad = 20) => mod(x, W + pad * 2) - pad;
const FX = {
  pollen(k, t, s, a, b, c) { k.globalAlpha = .35 + .4 * Math.sin(t * 1.5 + a * 9); k.fillStyle = '#fff6c0'; k.fillRect(wrap(a * (W + 40) + t * (5 + c * 8) - s * .6) | 0, (60 + b * 150 + Math.sin(t * .8 + c * 9) * 8) | 0, 1 + (c > .7), 1 + (c > .7)); },
  bird(k, t, s, a, b, c) {
    const x = wrap(a * 90 + b * 420 - t * (9 + c * 5) - s * .05, 60) | 0, y = (36 + b * 60 + a * 16 + Math.sin(t + a * 9) * 3) | 0, f = Math.sin(t * 7 + a * 20) > 0 ? -2 : 1;
    k.globalAlpha = .75; k.fillStyle = '#3a3658'; k.fillRect(x, y, 2, 1); k.fillRect(x - 2, y + (f < 0 ? -1 : 0), 2, 1); k.fillRect(x + 2, y + (f < 0 ? -1 : 0), 2, 1); k.fillRect(x - 4, y + f, 2, 1); k.fillRect(x + 4, y + f, 2, 1);
  },
  butterfly(k, t, s, a, b, c) { const x = wrap(a * (W + 40) + t * 10 + Math.sin(t * 1.3 + b * 9) * 16 - s) | 0, y = (178 + b * 34 + Math.sin(t * 2.1 + a * 9) * 9) | 0, w = Math.sin(t * 16 + a * 9) > 0 ? 3 : 1; k.fillStyle = ['#ffd24a', '#ff9db4', '#ffffff'][c * 3 | 0]; k.fillRect(x - w, y - 1, w, 3); k.fillRect(x + 1, y - 1, w, 3); k.fillStyle = '#3a2438'; k.fillRect(x, y, 1, 3); },
  leaf(k, t, s, a, b, c, w) { drift(k, t, s, a, b, c, w, ['#8fcf5a', '#d8c04a', '#5aa84e']); },
  petal(k, t, s, a, b, c, w) { drift(k, t, s, a, b, c, w, ['#ffc4e0', '#ff9cc8', '#fff0f8']); },
  rain(k, t, s, a, b, c) { const sp = 330 + c * 120, y = mod(b * (300 + TOP) + t * sp, 300 + TOP) - 20 - TOP, x = wrap(a * (W + 40) - t * 70 - s) | 0, l = 6 + c * 7; k.globalAlpha = .28 + c * .25; k.fillStyle = '#d6ecff'; k.fillRect(x + 1, y | 0, 1, l / 2 | 0); k.fillRect(x, (y + l / 2) | 0, 1, l / 2 | 0); const g = 214 + b * 46; if (y > 252 - c * 20) { k.fillRect(x - 2, g | 0, 1, 1); k.fillRect(x + 2, g | 0, 1, 1); k.fillRect(x - 1, (g + 1) | 0, 3, 1); } },
  firefly(k, t, s, a, b, c) { const g = Math.max(0, Math.sin(t * (1 + c) + a * 20)); if (g < .05) return; const x = wrap(a * (W + 40) + Math.sin(t * .7 + b * 9) * 18 - s * .7) | 0, y = (120 + b * 100 + Math.sin(t * .9 + c * 9) * 12) | 0; k.fillStyle = '#e8ff8a'; k.globalAlpha = g * .16; k.fillRect(x - 3, y - 2, 7, 5); k.fillRect(x - 2, y - 3, 5, 7); k.globalAlpha = g * .4; k.fillRect(x - 1, y - 1, 3, 3); k.globalAlpha = g; k.fillStyle = '#fbffd8'; k.fillRect(x, y, 1, 1); },
  spore(k, t, s, a, b, c) { const y = 226 - mod(b * 150 + t * (8 + c * 9), 150), x = wrap(a * (W + 40) + Math.sin(t + b * 9) * 9 - s * .7) | 0; k.fillStyle = c > .5 ? '#7ff0e4' : '#a8b8ff'; k.globalAlpha = .2; k.fillRect(x - 1, (y - 1) | 0, 4, 4); k.globalAlpha = .85; k.fillRect(x, y | 0, 2, 2); },
  ember(k, t, s, a, b, c) { const l = mod(b + t * (.13 + c * .14), 1), y = 264 - l * 210; k.globalAlpha = (1 - l) * .95; k.fillStyle = l < .35 ? '#ffe08a' : l < .7 ? '#ff8a3c' : '#e0423c'; k.fillRect(wrap(a * (W + 40) - t * 14 + Math.sin(t * 2 + c * 9) * 9 - s * .8) | 0, y | 0, 1 + (c > .5), 1 + (c > .5)); },
  stardust(k, t, s, a, b, c) { const p = Math.max(0, Math.sin(t * (1.4 + c) + a * 30)), x = wrap(a * (W + 40) - s * .25) | 0, y = (40 + b * 150 - Math.sin(t * .4 + c * 9) * 8) | 0; k.fillStyle = c > .5 ? '#ffe6f8' : '#b4fbf0'; k.globalAlpha = p; k.fillRect(x, y, 1, 1); if (p > .6) { k.globalAlpha = p * .5; k.fillRect(x - 1, y, 3, 1); k.fillRect(x, y - 1, 1, 3); } },
  shooting(k, t, s, a, b, c, w, i) { const cy = 3.2 + a * 3, q = mod(t + b * cy, cy), n = Math.floor((t + b * cy) / cy), f = q / .7; if (f > 1) return; const x = W / 4 + hash(n * 7 + i) * W * .8 - f * 130, y = 8 - TOP * .7 * hash(n * 5 + i) + hash(n * 3 + i) * 60 + f * 62; for (let j = 0; j < 26; j++) { k.globalAlpha = (1 - j / 26) * Math.min(1, (1 - f) * 3); k.fillStyle = j < 5 ? '#ffffff' : '#a9c4ff'; k.fillRect((x + j * 1.6) | 0, (y - j * .76) | 0, j < 3 ? 2 : 1, j < 3 ? 2 : 1); } },
  skylantern(k, t, s, a, b, c) {
    const y = (200 - mod(b * (230 + TOP) + t * (5 + c * 5), 230 + TOP)) | 0, z = c > .55 ? 2 : 1, x = wrap(a * (W + 40) + Math.sin(t * .5 + b * 9) * 7 - s * .12) | 0;
    k.fillStyle = '#ff9a4a'; k.globalAlpha = .13 + .04 * Math.sin(t * 5 + a * 9); k.fillRect(x - 4 * z, y - 3 * z, 8 * z + 1, 8 * z); k.fillRect(x - 3 * z, y - 4 * z, 6 * z + 1, 10 * z);
    k.globalAlpha = 1; k.fillStyle = '#e8703a'; k.fillRect(x - z, y - 2 * z, 2 * z + 1, 4 * z); k.fillStyle = '#ffc46a'; k.fillRect(x - z, y - z, 2 * z, 3 * z); k.fillStyle = '#fff3c0'; k.fillRect(x, y + z, z, z);
  },
  snow(k, t, s, a, b, c, w) { const z = c > .72 ? 2 : 1, x = wrap(a * (W + 40) - t * (6 + w * 13) * (.7 + c * .6) + Math.sin(t * .9 + b * 9) * 9 - s * (.5 + c * .5)) | 0, y = mod(b * (290 + TOP) + t * (20 + c * 30 + w * 5), 290 + TOP) - 10 - TOP; k.globalAlpha = .55 + c * .4; k.fillStyle = '#f2fbff'; k.fillRect(x, y | 0, z, z); },
  ash(k, t, s, a, b, c, w) { const x = wrap(a * (W + 40) - t * (5 + w * 9) + Math.sin(t * .8 + b * 9) * 11 - s * .7) | 0, y = mod(b * (290 + TOP) + t * (12 + c * 14), 290 + TOP) - 10 - TOP; k.globalAlpha = .6; k.fillStyle = c > .5 ? '#b8a8a4' : '#786a70'; k.fillRect(x, y | 0, 1 + (c > .6), 1); },
  sand(k, t, s, a, b, c, w) { const x = wrap(a * (W + 40) - t * (40 + c * 60 + w * 26) - s) | 0, y = (130 + b * 132 + Math.sin(t * 2 + a * 9) * 4) | 0; k.globalAlpha = .3 + c * .4; k.fillStyle = c > .5 ? '#ffe9b8' : '#e0a860'; k.fillRect(x, y, 2 + (c * 4 + w * .6 | 0), 1); },
  fog(k, t, s, a, b, c) { const x = wrap(a * 900 - t * (4 + c * 6) - s * .5, 210), y = 176 + b * 40; k.fillStyle = '#e6f2f4'; for (let j = 0; j < 7; j++) { const w = 250 * Math.sin((j + 1) / 8 * Math.PI) + Math.sin(t * .3 + j * 2 + a * 9) * 14; k.globalAlpha = .075; k.fillRect((x - w / 2 + (j % 2) * 12) | 0, (y + j * 4) | 0, w | 0, 7); } },
};
function drift(k, t, s, a, b, c, w, cs) {
  const v = 14 + c * 12 + w * 9, x = wrap(a * (W + 40) - t * v - s) | 0, y = mod(b * (290 + TOP) + t * (13 + c * 12), 290 + TOP) - 10 - TOP + Math.sin(t * 1.7 + a * 9) * 7, f = Math.sin(t * 4 + b * 20);
  k.globalAlpha = .9; k.fillStyle = cs[c * 3 | 0]; f > .3 ? k.fillRect(x, y | 0, 3, 2) : f > -.3 ? k.fillRect(x, y | 0, 2, 2) : k.fillRect(x, y | 0, 2, 3);
}
const PARTY = [['#fff0a8', '#ffb43c'], ['#ffd0f0', '#ff5cb0'], ['#c8f4ff', '#3cb4ff'], ['#dcffc8', '#4cd86a'], ['#ffd8c8', '#ff5a4a']]; // สีพลุ [หัว, หาง]
const FRONT = { leaf: 1, petal: 1, rain: 1, ember: 1, firefly: 1, snow: 1, ash: 1, sand: 1 }; // ชนิดที่ครึ่งหนึ่งลอยอยู่หน้าตัวละคร

class Scene {
  constructor(img) {
    this.img = img; this.t = 0; this.key = null; this.fade = 0; this.calm = matchMedia('(prefers-reduced-motion: reduce)');
    const mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; const k = c.getContext('2d'); k.imageSmoothingEnabled = false; return k; };
    this.now = mk(); this.old = mk();
  }
  resize(top, w = 480) { TOP = this.top = top; W = this.w = w; this.vg = null; for (const k of [this.now, this.old]) { k.canvas.width = w; k.canvas.height = H + top; k.setTransform(1, 0, 0, 1, 0, top); k.imageSmoothingEnabled = false; } this.fade = 0; }
  // ฟ้าที่ต่อเพิ่ม (วาดครั้งเดียวต่อฉาก): ปูลาย 8x4 จากมุมซ้ายบนของ sky ซึ่งไม่มีดาว แล้วทับด้วยแสงของแถวบนสุดแบบเบลอที่จางหายไปด้านบน  มุมซ้ายบน 8x4 ของภาพ sky จึงห้ามมีดาว
  skyTop(id, sky) {
    const key = id + TOP + '/' + W; if (this.capKey === key) return this.cap;
    const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const k = c.getContext('2d'); k.imageSmoothingEnabled = false; return k; }, k = mk(W, TOP), tile = mk(8, 4), small = mk(24, 1), glow = mk(W, TOP);
    tile.drawImage(sky, 0, 0, 8, 4, 0, 0, 8, 4); k.translate(0, TOP % 4); k.fillStyle = k.createPattern(tile.canvas, 'repeat'); k.fillRect(0, -4, W, TOP + 4); k.setTransform(1, 0, 0, 1, 0, 0);
    small.imageSmoothingEnabled = glow.imageSmoothingEnabled = true; small.imageSmoothingQuality = 'high'; small.drawImage(W > 480 && this.skyWide(id) || sky, 0, 0, W > 480 ? W : 480, 4, 0, 0, 24, 1); glow.drawImage(small.canvas, 0, 0, 24, 1, 0, 0, W, TOP);
    const g = glow.createLinearGradient(0, TOP, 0, Math.max(0, TOP - 140)); g.addColorStop(0, '#000'); g.addColorStop(1, '#0000'); glow.globalCompositeOperation = 'destination-in'; glow.fillStyle = g; glow.fillRect(0, 0, W, TOP);
    k.drawImage(glow.canvas, 0, 0); this.capKey = key; return this.cap = k.canvas;
  }
  // ต่อฟ้าด้านบน: ฟ้าจาก skyTop แล้วเติมดาว เมฆ หรือพุ่มไม้ (ป่า)
  // พลุฉลองอีเวนต์ (party = ระดับเอฟเฟกต์ 0-2, 0 = ไม่มี) พุ่งขึ้นแล้วแตกบนฟ้า หลังภูเขา
  fireworks(k, t) {
    if (!t) return; for (let i = 0; i < this.party + 1; i++) {
      const T = 3.4 + i * .9, q = t / T + i * .37, n = Math.floor(q), a = (q - n) * T, r = j => hash(n * 7.3 + i * 31 + j), x = (.08 + r(1) * .84) * W, lo = Math.min(96, 70 + TOP * .1), y = lo - r(2) * (lo - 40 + TOP * .45), c = PARTY[Math.floor(r(3) * PARTY.length)];
      if (a < .7) { const f = a / .7, h = 170 + (y - 170) * (1 - (1 - f) ** 2); k.fillStyle = '#fff2c0'; for (let j = 0; j < 5; j++) { k.globalAlpha = .9 - j * .17; k.fillRect(x | 0, (h + j * 4) | 0, 1, 3); } continue; }
      const f = (a - .7) / 1.7; if (f > 1) continue; const e = 1 - (1 - f) ** 3, R = 34 + r(4) * 26, m = 30;
      if (f < .12) { k.globalAlpha = 1 - f / .12; k.fillStyle = '#fff'; k.fillRect((x - 4) | 0, (y - 4) | 0, 9, 9); }
      for (let j = 0; j < m; j++) { const g = j / m * Math.PI * 2 + r(5), in_ = j % 2 ? 1 : .58; for (let z = 7; z >= 0; z--) { const d = R * in_ * Math.max(0, e - z * .055); k.globalAlpha = Math.max(0, (1 - f ** 3) * (1 - z * .11)) * (f > .6 && (j + (t * 14 | 0)) % 3 === 0 ? .25 : 1); k.fillStyle = z ? c[1] : c[0]; const p = z > 4 ? 1 : z ? 2 : 3; k.fillRect((x + Math.cos(g) * d) | 0, (y + Math.sin(g) * d + f * f * 16) | 0, p, p); } }
    }
    k.globalAlpha = 1;
  }
  above(k, s, x, t) {
    if (!TOP) return; const sky = this.img[`bg_${s.id}_sky`]; if (sky && sky.width) k.drawImage(this.skyTop(s.id, sky), 0, -TOP);
    if (s.def.stars) { k.fillStyle = '#fff'; for (let i = 0; i < TOP / 4; i++) { k.globalAlpha = .25 + .55 * hash(i + 300) * (.7 + .3 * Math.sin(t * 2 + i)); k.fillRect(hash(i + 400) * W | 0, -(hash(i + 500) * TOP | 0) - 1, 1, 1); } k.globalAlpha = 1; }
    if (s.id !== 'forest') { k.globalAlpha = .7; this.tile(k, s.id, 'cloud', x * .7 + 300, -TOP * .5 | 0, 78); this.tile(k, s.id, 'cloud', x * .5 + 620, -TOP * .95 | 0, 78); k.globalAlpha = 1; }
  }
  canopy(k, x) {
    const i = this.img.bg_forest_mid; if (!TOP || !i || !i.width) return;
    for (let n = 1; n * 20 < TOP + 24; n++) { const o = Math.floor(mod(x + n * 137, i.width)), y = -n * 20; for (const X of [-o, i.width - o]) k.drawImage(i, 0, 0, i.width, 28, X, y, i.width, 28); k.fillStyle = 'rgba(8,30,34,.13)'; k.fillRect(0, -TOP, W, TOP + y + 20); }
  }
  // ด่าน -> ฉากและบรรยากาศ รอบถัดไป (ด่าน 31+) สลับลำดับบรรยากาศให้ไม่ซ้ำเดิม
  static info(st) {
    const sc = Core.sceneOf(st), i = (st - 1) % 5, round = Math.floor((st - 1) / (Core.DATA.biomes.length * Core.DATA.perBiome));
    const def = SCENES[sc.id], boss = i === 4, half = def.moods.length > 5 && (st - 1) % Core.DATA.perBiome > 4 ? 5 : 0;
    return { id: sc.id, name: sc.name, def, boss, mood: def.moods[half + (boss ? 4 : (i + round) % 4)], off: st * 173 };
  }
  tile(k, id, l, x, y = 0, h = H) { const i = this.img[`bg_${id}_${l}`]; if (!i || !i.width) return; const w = i.width; for (x = -Math.floor(mod(x, w)); x < W; x += w) k.drawImage(i, 0, 0, w, h, x, y, w, h); }
  // ฟ้าของจอแนวนอนที่กว้างกว่า 480: ภาพฟ้าจริงอยู่กลาง สองข้างต่อด้วยช่วงที่ไม่มีดวงอาทิตย์หรือดวงจันทร์ กลับซ้ายขวาสลับกันให้ไม่เห็นรอยต่อ
  skyWide(id) {
    const i = this.img[`bg_${id}_sky`]; if (!i || !i.width) return null; const key = id + W; if (this.wideKey === key) return this.wideSky;
    const c = document.createElement('canvas'), k = c.getContext('2d'), n = SKY_CLEAR[id] || 170, a = n > 0 ? 0 : 480 + n, w = Math.abs(n), x0 = (W - 480) >> 1; c.width = W; c.height = H; k.imageSmoothingEnabled = false;
    const put = (x, flip) => { k.save(); k.translate(flip ? x + w : x, 0); k.scale(flip ? -1 : 1, 1); k.drawImage(i, a, 0, w, H, 0, 0, w, H); k.restore(); };
    const F = 70, m = document.createElement('canvas'), q = m.getContext('2d'); // F = ช่วงที่จางเข้าหากัน
    for (let j = 0, x = x0 + 480 - F; x < W; x += w, j++) put(x, (n < 0) === (j % 2 === 0)); for (let j = 0, x = x0 + F - w; x > -w; x -= w, j++) put(x, (n > 0) === (j % 2 === 0));
    m.width = 480; m.height = H; q.drawImage(i, 0, 0); const g = q.createLinearGradient(0, 0, 480, 0); g.addColorStop(0, '#0000'); g.addColorStop(F / 480, '#000'); g.addColorStop(1 - F / 480, '#000'); g.addColorStop(1, '#0000'); q.globalCompositeOperation = 'destination-in'; q.fillStyle = g; q.fillRect(0, 0, 480, H);
    k.drawImage(m, x0, 0); this.wideKey = key; return this.wideSky = c;
  }
  fx(k, m, scroll, front) {
    if (this.calm.matches) return;
    for (const [type, n] of m.fx || []) for (let i = 0; i < n; i++) if ((!!FRONT[type] && i % 2 === 1) === front) FX[type](k, this.t, scroll, hash(i * 3 + 1), hash(i * 3 + 2), hash(i * 3 + 3), m.wind || 0, i);
    k.globalAlpha = 1;
  }

  back(main, dt, st, scroll) {
    TOP = this.top; W = this.w; // มีฉากได้หลายอัน (สนามรบกับอารีน่า) ขนาดไม่เท่ากัน
    this.t += dt; const s = this.cur = Scene.info(st), k = this.now, t = this.calm.matches ? 0 : this.t, d = s.def, m = s.mood;
    if (this.key !== st) { if (this.key !== null) { this.old.drawImage(k.canvas, 0, -TOP); this.fade = FADE; } this.key = st; }
    this.fade = Math.max(0, this.fade - dt);
    for (const [l, sp] of LAYERS) {
      if (l === 'fg') break;
      const x = l === 'sky' ? (480 - W) / 2 : scroll * sp + (sp > 0 && sp < 1 ? s.off : 0) + (l === 'cloud' ? t * (3 + (m.wind || 0)) : 0);
      if (l === 'cloud') this.above(k, s, x, t);
      const sky = l === 'sky' && W > 480 && this.skyWide(s.id); if (sky) k.drawImage(sky, 0, 0); else this.tile(k, s.id, l, x);
      if (l === 'mid' && s.id === 'forest') this.canopy(k, x);
      if (l === 'sky') this.skyLife(k, d, t);
      if (l === 'cloud' && this.party) this.fireworks(k, t);
      if (l === 'far' && d.falls) this.falls(k, d.falls, x, t);
      if (l === 'hill' && m.rays) this.rays(k, d.rays, m.rays, t);
    }
    this.fx(k, m, scroll, false);
    if (m.tint) { k.globalCompositeOperation = m.tint[1]; k.globalAlpha = m.tint[2]; k.fillStyle = m.tint[0]; k.fillRect(0, -TOP, W, H + TOP); k.globalCompositeOperation = 'source-over'; k.globalAlpha = 1; }
    if (s.boss) this.vignette(k, t);
    main.drawImage(k.canvas, 0, -TOP);
    if (this.fade > 0) { main.globalAlpha = this.fade / FADE; main.drawImage(this.old.canvas, 0, -TOP); main.globalAlpha = 1; }
  }
  front(main, scroll) {
    main.globalAlpha = 1 - this.fade / FADE; this.tile(main, this.cur.id, 'fg', scroll * 1.25); main.globalAlpha = 1;
    this.fx(main, this.cur.mood, scroll, true);
  }

  skyLife(k, d, t) {
    if (d.aurora) { k.globalCompositeOperation = 'screen'; for (let i = 0; i < 3; i++) for (let x = 0; x < W; x += 3) { const v = Math.sin(x * .011 + i * 2.1 + t * .12) * 26 + Math.sin(x * .031 - t * .2 + i) * 9, p = .5 + .5 * Math.sin(x * .05 + i * 4 + t * .5), h = 34 + p * 46, y = 74 + i * 20 + v - h; k.fillStyle = ['#38e8a0', '#3cc4d8', '#8a6cf0'][i]; for (let j = 0; j < 5; j++) { k.globalAlpha = (.1 + .2 * p) * (j + 1) / 5; k.fillRect(x, (y + j * h / 5) | 0, 3, Math.ceil(h / 5)); } } k.globalCompositeOperation = 'source-over'; }
    if (d.stars) for (let i = 0; i < 26; i++) { const p = Math.sin(t * (1 + hash(i) * 2) + i * 5); if (p < .5) continue; const x = hash(i + 50) * W | 0, y = hash(i + 90) * d.stars * .8 | 0; if (d.corona && Math.hypot(x - (W - 480) / 2 - d.corona[0], y - d.corona[1]) < 60) continue; k.globalAlpha = (p - .5) * 1.6; k.fillStyle = '#fff'; k.fillRect(x, y, 1, 1); if (i % 4 === 0) { k.globalAlpha *= .5; k.fillRect(x - 1, y, 3, 1); k.fillRect(x, y - 1, 1, 3); } }
    if (d.water) { const [a, b, c] = d.water; k.fillStyle = c; for (let i = 0; i < 60; i++) { const q = t * (.5 + hash(i)) + hash(i + 7), n = Math.floor(q), p = Math.sin((q - n) * Math.PI), v = hash(i * 5 + n), w = 2 + v * 9; k.globalAlpha = p * .65; k.fillRect(hash(i * 3 + n * 1.7) * W | 0, (a + v * (b - a)) | 0, w | 0, 1); } }
    if (d.corona) { const [cx, y, r] = d.corona, x = cx + (W - 480) / 2; k.strokeStyle = '#ffd9a8'; for (let i = 0; i < 3; i++) { const f = mod(t * .16 + i / 3, 1); k.globalAlpha = (1 - f) * .28; k.lineWidth = 2; k.beginPath(); k.arc(x, y, r + f * 46, 0, 7); k.stroke(); } }
    k.globalAlpha = 1;
  }
  falls(k, list, off, t) {
    k.fillStyle = '#ffffff';
    for (const [fx, w] of list) { const x = mod(fx - Math.floor(off), 960); for (const X of [x, x - 960]) { if (X > W || X + w < 0) continue; for (let i = 0; i < w; i += 2) { const y = mod(t * (70 + hash(i) * 40) + hash(i + fx) * 60, 60); k.globalAlpha = .6; for (let j = 0; j < 2; j++) { const Y = 136 + y + j * 60; if (Y < 204) k.fillRect((X + i) | 0, Y | 0, 1, 7); } } } }
    k.globalAlpha = 1;
  }
  rays(k, [sx, c], a, t) {
    k.fillStyle = c; k.globalCompositeOperation = 'screen';
    for (let i = 0; i < 6; i++) { const x = sx - 190 + i * 62 + Math.sin(t * .2 + i) * 9, w = 12 + hash(i) * 22; k.globalAlpha = a * (.65 + .35 * Math.sin(t * .6 + i * 2)); k.beginPath(); k.moveTo(x + 70 + TOP * .55, -4 - TOP); k.lineTo(x + 70 + TOP * .55 + w * .6, -4 - TOP); k.lineTo(x - 50 + w * 1.7, 214); k.lineTo(x - 50, 214); k.fill(); }
    k.globalCompositeOperation = 'source-over'; k.globalAlpha = 1;
  }
  vignette(k, t) {
    if (!this.vg) { this.vg = k.createRadialGradient(W / 2, 140, 110, W / 2, 140, 300); this.vg.addColorStop(0, 'rgba(30,4,24,0)'); this.vg.addColorStop(1, 'rgba(30,4,24,.9)'); }
    k.globalAlpha = .75 + Math.sin(t * 2) * .12; k.fillStyle = this.vg; k.fillRect(0, -TOP, W, H + TOP); k.globalAlpha = 1;
  }
}
Scene.names = names; window.Scene = Scene;
})();
