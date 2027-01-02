// หลอดโหลดบนหน้าเข้าเกม (ผู้ใช้ให้เพิ่ม 2027-01-01 กันเข้าใจผิดว่าเกมค้าง): ตัวเลขมาจากของที่โหลดเสร็จจริง ห้ามทำเป็นเลขหลอก
// ไฟล์เกม 20% แรก (นับสคริปต์ที่โหลดเสร็จ) ภาพ 80% หลัง (view.js เรียก Boot.pics)  ครบแล้ว ui.js เรียก Boot.done แล้วปุ่มเริ่มขึ้นแทน
// โหลดก่อนชุดแปล จึงเขียนข้อความสองภาษาไว้ที่นี่เอง
(function () {
var N = 25, SLOW = 8000, js = 0, pics = 0, now = 0, off = false, t = 0; // N = จำนวนสคริปต์ที่หน้าเข้าเกมรอ โดยประมาณ  SLOW = เลขไม่ขยับกี่มิลลิวินาทีจึงบอกว่าเน็ตช้า
var say = function (th, en) { return window.Lang && Lang.id === 'en' ? en : th; }, el = function (id) { return document.getElementById(id); };
function draw(slow) {
  var b = el('load'); if (!b || off) return; el('loadT').textContent = say('กำลังโหลด', 'Loading'); el('loadN').textContent = now + '%'; el('loadB').style.width = now + '%'; b.setAttribute('aria-valuenow', now);
  el('loadS').textContent = slow ? say('เน็ตช้า กำลังโหลดต่ออยู่ เกมไม่ได้ค้าง', 'Slow connection. Still loading') : say('ครั้งแรกอาจใช้เวลาสักครู่', 'First load takes a moment');
}
function step() { var p = Math.min(99, Math.floor(Math.min(1, js / N) * 20 + pics * 80)); if (off || p <= now) return; now = p; draw(); clearTimeout(t); t = setTimeout(draw, SLOW, true); }
function onJs(e) { if (e.target.tagName === 'SCRIPT' && !e.target.async) { js++; step(); } }
document.addEventListener('load', onJs, true); document.addEventListener('DOMContentLoaded', function () { draw(); }); t = setTimeout(draw, SLOW, true);
window.Boot = {
  pics: function (k) { pics = k; step(); },
  done: function () { if (off) return; now = 100; draw(); off = true; clearTimeout(t); document.removeEventListener('load', onJs, true); var b = el('load'); if (b) b.hidden = true; },
};
})();
