// อัปเดตเกมเอง: ถาม version.txt เป็นระยะ เว็บใหม่กว่าหน้าที่เปิดอยู่ = รอจังหวะว่างแล้วโหลดหน้าใหม่ให้ ผู้เล่นไม่ต้องรีเฟรช
// เลขเวอร์ชันใส่ตอน deploy (.github/stamp.sh) เปิดจากไฟล์หรือ localhost ไม่มีเลข จึงไม่ทำงาน
(function () {
const EVERY = 120e3, RETRY = 600e3, FREE = 8e3, AWAY = 120e3, KEY = 'indiz-idle-update'; // ถามทุกกี่มิลลิวินาที, โหลดแล้วยังได้ไฟล์เก่าให้เว้นเท่าไร, ไม่แตะจอนานเท่าไรจึงโหลดได้, และเมื่อมีหน้าต่างเปิดค้าง
const get = () => { try { return JSON.parse(sessionStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
const Update = {
  build: (document.querySelector('meta[name="indiz-build"]') || {}).content || '', next: '',
  back: null, // เพิ่งโหลดใหม่เพราะอัปเดต: { tab } = หน้าที่ค้างไว้ ให้เข้าเกมต่อเอง
  newer(text) { const n = String(text).trim(); return /^[0-9a-f]{7,40}$/.test(n) && n !== Update.build ? n : ''; },
  async check() {
    if (!Update.build) return '';
    try { const r = await fetch('version.txt?t=' + Date.now(), { cache: 'no-store', signal: AbortSignal.timeout(8000) }); if (r.ok) Update.next = Update.newer(await r.text()); } catch (e) { /* เน็ตหลุด ถามใหม่รอบหน้า */ }
    const m = get(); if (Update.next && m.to === Update.next && Date.now() - m.at < RETRY) Update.next = ''; // เพิ่งโหลดไปแล้วแต่ยังได้ไฟล์เก่า กันโหลดวน
    return Update.next;
  },
  // o = { busy: ห้ามขัด (สู้ในดัน จ่ายเงิน กำลังพิมพ์), dialog: มีหน้าต่างเปิดอยู่, idle: ไม่แตะจอมากี่มิลลิวินาที, hidden: จอถูกย่อ }
  ready: o => !!Update.next && !o.busy && o.idle >= (o.dialog ? AWAY : o.hidden ? 0 : FREE),
  // tab = หน้าที่จะกลับมา  ไม่ใส่ = ยังอยู่หน้าเข้าเกม
  go(tab) {
    const n = Update.next, u = new URL(location.href); let ok = true; try { sessionStorage.setItem(KEY, JSON.stringify({ to: n, at: Date.now(), tab })); } catch (e) { ok = false; }
    if (!ok) { Update.build = ''; return false; } // จำไม่ได้ว่าโหลดแล้ว อาจวนไม่จบ ปล่อยให้ผู้เล่นรีเฟรชเอง
    if (u.searchParams.get('b') === n) location.reload(); else { u.searchParams.set('b', n); location.replace(u.href); }
    return true;
  },
  // กำลังจะโหลดหน้าใหม่เองด้วยเหตุอื่น (เปลี่ยนภาษา) ให้กลับเข้าหน้านี้
  keep(tab) { try { sessionStorage.setItem(KEY, JSON.stringify({ at: Date.now(), tab })); } catch (e) { /* แตะเริ่มใหม่เอง */ } },
  start(tick) {
    if (!Update.build) return; let at = Date.now(); Update.check();
    const ask = () => { if (Date.now() - at >= EVERY) { at = Date.now(); Update.check(); } };
    setInterval(() => { ask(); if (Update.next) tick(); }, 2000); document.addEventListener('visibilitychange', () => { if (!document.hidden) { at = 0; ask(); } });
  },
};
const m = get(); if (m.tab && Date.now() - m.at < 60e3) { Update.back = { tab: m.tab, done: m.to === Update.build }; try { sessionStorage.setItem(KEY, JSON.stringify({ to: m.to, at: m.at })); } catch (e) { /* อ่านไปแล้ว */ } }
window.Update = Update;
})();
