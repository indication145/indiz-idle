// ภาษาไทย/อังกฤษ (ผู้ใช้ให้ทำ 2026-12-31)  จำในเครื่อง ไม่อยู่ในเซฟ  ไทย = ไฟล์เดิมทุกอย่าง
// อังกฤษ = โหลดไฟล์ใน en/ แทน (สร้างจากไฟล์ไทยด้วย node tools/make_en.js คำแปลอยู่ใน tools/en.json)  ไม่มีโฟลเดอร์ en/ = เล่นไทยตามเดิม
(function () {
var KEY = 'indiz-idle-lang', V = (document.querySelector('meta[name="indiz-build"]') || {}).content || '', q = V ? '?v=' + V : '';
var get = function () { try { return localStorage.getItem(KEY); } catch (e) { return null; } };
// ยังไม่เคยเลือก: เครื่องที่มีเซฟอยู่แล้ว ตั้งภาษาไทยไว้ในรายการ หรืออยู่ในเวลาไทย = ไทย  นอกนั้นอังกฤษ
function guess(o) { return o.save || o.langs.some(function (l) { return /^th\b/i.test(l); }) || o.zone === 'Asia/Bangkok' ? 'th' : 'en'; }
function here() {
  var save = false, zone = ''; try { for (var i = 0; i < localStorage.length; i++) if (/^indiz-idle-(save|member)/.test(localStorage.key(i))) save = true; } catch (e) { /* ไม่มีเซฟ */ }
  try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) { /* ไม่รู้เวลา */ }
  return { save: save, zone: zone, langs: [].slice.call(navigator.languages || [navigator.language || '']) };
}
var c = get(), id = c === 'th' || c === 'en' ? c : guess(here());
// ข้อความที่เซิร์ฟเวอร์ส่งมาเป็นไทยเสมอ (supabase/*.sql และ functions/)  ไม่มีในตาราง = แสดงตามที่ส่งมา
var ERR = {
  'คู่นี้สู้ไม่ได้แล้ว เลือกคู่ใหม่': 'This opponent is no longer available. Choose another',
  'ซื้อแพ็กนี้ไปแล้ว': 'You already bought this pack',
  'แพ็กนี้เลิกขายแล้ว': 'This pack is no longer sold',
  'เซิร์ฟเวอร์นี้สำหรับทีมงานทดสอบเท่านั้น': 'This server is for the test team only',
  'ตั๋วหรือเพชรไม่พอ': 'Not enough tickets or gems',
  'ไม่มีกล่องนี้': 'You do not have this box',
  'ตู้นี้ปิดแล้ว': 'This banner has ended',
  'ไม่พบตู้นี้ โหลดหน้าเกมใหม่': 'Banner not found. Please reload the game',
  'ยังไม่มีรางวัลให้รับ': 'No reward to claim yet',
  'กำลังอัญเชิญอยู่ ลองใหม่อีกครั้ง': 'A summon is in progress. Please try again',
  'ระบบอัญเชิญปิดปรับปรุงชั่วคราว': 'Summoning is under maintenance',
  'บัญชีนี้มีผลอัญเชิญที่ยังไม่เข้าเซฟ โหลดหน้าเกมใหม่': 'This account has a summon that is not in your save yet. Reload the game',
  'ต้องเข้าด้วยบัญชี Google': 'Please sign in with a Google account',
  'เครื่องนี้ต้องเข้าด้วย Google อีกครั้ง': 'Please sign in with Google again on this device',
  'ทีมนี้ยังไม่มีฮีโร่': 'This team has no heroes yet',
  'นี่คือรหัสของคุณเอง': 'This is your own code',
  'บัญชีนี้ถูกเปิดที่เครื่องอื่น': 'This account was opened on another device',
  'บัญชีนี้ยังเพิ่มเพื่อนไม่ได้': 'This account cannot add friends yet',
  'ผู้เล่นคนนี้มีคำขอค้างอยู่มาก ลองใหม่ภายหลัง': 'This player has too many pending requests. Try again later',
  'ผ่านด่าน 1-10 ก่อน': 'Clear stage 1-10 first',
  'ผ่านด่าน 2-10 ก่อน': 'Clear stage 2-10 first',
  'มีคำขอที่รอตอบ 20 คนแล้ว': 'You already have 20 pending requests',
  'มีสลิปรอตรวจ 3 รายการแล้ว รอผลก่อนส่งเพิ่ม': 'You already have 3 slips waiting. Please wait for the results first',
  'ราคาเพิ่งเปลี่ยน โหลดหน้าเกมใหม่แล้วลองอีกครั้ง': 'The price has just changed. Reload the game and try again',
  'รูปใหญ่หรือเล็กเกินไป': 'The image is too large or too small',
  'ร้านค้ายังไม่เปิดขาย': 'The shop is not open yet',
  'ลองบ่อยเกินไป รอสักครู่': 'Too many tries. Please wait a moment',
  'วันนี้ครบแล้ว กลับมาใหม่พรุ่งนี้': 'No attempts left today. Come back tomorrow',
  'สิทธิ์หมดแล้ว ได้คืนชั่วโมงละ 1 ครั้ง': 'No attempts left. You get 1 back every hour',
  'ส่งคำขอไปแล้ว รอเพื่อนกดรับ': 'Request already sent. Waiting for them to accept',
  'ส่งสลิปของแพ็กนี้แล้ว กำลังรอตรวจ': 'You already sent a slip for this pack. It is being checked',
  'อ่านรูปไม่ได้': 'The image could not be read',
  'เซฟไม่ถูกต้อง': 'Invalid save',
  'เป็นเพื่อนกันอยู่แล้ว': 'You are already friends',
  'เพื่อนของผู้เล่นคนนี้เต็มแล้ว': "This player's friends list is full",
  'เพื่อนเต็ม 30 คนแล้ว': 'Your friends list is full (30)',
  'ไม่พบการสู้ครั้งนี้': 'This fight was not found',
  'ไม่พบคำขอนี้แล้ว': 'This request no longer exists',
  'ไม่พบผู้เล่นคนนี้': 'Player not found',
  'ไม่พบรหัสเพื่อนนี้': 'Friend code not found',
  'ไม่มีสินค้านี้': 'This item does not exist',
  'ไม่มีอันดับนี้': 'This ranking does not exist',
  'ไม่มีเซิร์ฟเวอร์นี้': 'This server does not exist',
  'ไม่ได้เป็นเพื่อนกันแล้ว': 'You are no longer friends',
  'ข้อมูลไม่ถูกต้อง': 'Invalid data',
  'ข้อมูลใหญ่เกินไป': 'The data is too large',
  'ช่องทางจ่ายนี้ยังไม่เปิด ลองช่องทางอื่น': 'This payment method is not open yet. Try another one',
  'เข้าบัญชีก่อนซื้อ ของจะได้ไม่หาย': 'Sign in before buying so your items are safe',
  'ไม่พบ': 'Not found',
  'ระบบชำระเงินขัดข้อง': 'The payment system has a problem. Please try again later',
  'บัญชีนี้ใช้โค้ดของกิจกรรมนี้ไปแล้ว': 'This account has already used a code from this campaign',
  'โค้ดนี้มีคนใช้ครบแล้ว': 'This code has been fully used',
  'โค้ดนี้หมดเวลาแล้ว': 'This code has expired',
  'ไม่พบโค้ดนี้ ตรวจตัวสะกดอีกครั้ง': 'Code not found. Please check the spelling',
};
var BAN = 'บัญชีนี้ถูกระงับ: ';
var L = window.Lang = {
  id: id, KEY: KEY, guess: guess, ERR: ERR,
  err: function (t) { if (L.id !== 'en' || typeof t !== 'string') return t; return t.indexOf(BAN) === 0 ? 'Account suspended: ' + t.slice(BAN.length) : Object.prototype.hasOwnProperty.call(ERR, t) ? ERR[t] : t; },
  set: function (v) { try { localStorage.setItem(KEY, v); } catch (e) { return false; } return true; },
  // เรียกก่อนสคริปต์ของเกมใน index.html: แปลข้อความบนหน้า แล้วโหลดชุดอังกฤษแทน  แท็กชุดไทยที่ตามมาถูกครอบเป็นคอมเมนต์ (ปิดที่ท้ายรายการ)
  load: function () {
    var P = window.PAGE_EN; if (L.id !== 'en' || !P) { L.id = 'th'; return; }
    document.documentElement.lang = 'en'; var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), n, k;
    while (n = w.nextNode()) { k = n.nodeValue.trim(); if (P.text[k] != null) n.nodeValue = n.nodeValue.replace(k, function () { return P.text[k]; }); }
    [].forEach.call(document.body.querySelectorAll('[aria-label],[title],[placeholder],[alt]'), function (e) { ['aria-label', 'title', 'placeholder', 'alt'].forEach(function (a) { var v = e.getAttribute(a); if (v != null && P.text[v.trim()] != null) e.setAttribute(a, P.text[v.trim()]); }); });
    [].forEach.call(document.querySelectorAll('#legal a'), function (e) { e.setAttribute('href', e.getAttribute('href').replace('.html', '_en.html')); }); // terms_en.html privacy_en.html
    document.write(P.js.map(function (s) { return '<script src="' + s[0] + q + '"' + (s[1] ? ' async' : '') + '><\/script>'; }).join('\n') + '<!--');
  },
};
if (id === 'en') document.write('<script src="en/page.js' + q + '"><\/script>');
})();
