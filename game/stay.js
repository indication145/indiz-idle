// กันหน้าจอมือถือดับระหว่างเปิดเกม (Screen Wake Lock) ทีมจะได้สู้ต่อเนื่อง ปิดได้ในตั้งค่า จำไว้ในเครื่อง ไม่อยู่ในเซฟ
// เบราว์เซอร์ปลดให้เองทุกครั้งที่สลับแอปหรือล็อกจอ จึงต้องขอใหม่ตอนกลับมา  ขอไม่ผ่าน (โหมดประหยัดแบต) = ลองใหม่เมื่อแตะจอและทุก 30 วินาที
(function () {
const KEY = 'indiz-idle-stay'; let lock = null, asking = false, run = false;
const Stay = {
  on: true, state: 'off', // off = ยังไม่ได้กัน, held = กันจอดับอยู่, no = เครื่องไม่ยอมให้ (มักเป็นโหมดประหยัดแบต)
  can: () => !!(navigator.wakeLock && navigator.wakeLock.request),
  tell: () => {}, // หน้าจอตั้งค่าใช้วาดข้อความใหม่เมื่อสถานะเปลี่ยน
  mark(s) { if (Stay.state !== s) { Stay.state = s; Stay.tell(); } },
  want: () => run && Stay.on && Stay.can() && !document.hidden,
  async hold() {
    if (lock || asking || !Stay.want()) return; asking = true;
    try {
      const l = await navigator.wakeLock.request('screen');
      if (l.released) Stay.mark('off');
      else if (!Stay.want()) await l.release(); // ปิดปุ่มหรือสลับแอประหว่างรอ
      else { lock = l; l.addEventListener('release', () => { if (lock === l) { lock = null; Stay.mark('off'); } }); Stay.mark('held'); }
    } catch (e) { Stay.mark('no'); } finally { asking = false; }
  },
  async drop() { const l = lock; lock = null; Stay.mark('off'); if (l) try { await l.release(); } catch (e) { /* ปลดไปแล้ว */ } },
  set(on) { Stay.on = on; try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (e) { /* จำได้เฉพาะรอบนี้ */ } return on ? Stay.hold() : Stay.drop(); },
  start() { if (run) return; run = true; Stay.hold(); document.addEventListener('visibilitychange', () => Stay.hold()); document.addEventListener('pointerup', () => Stay.hold()); setInterval(() => Stay.hold(), 30e3); },
  stop() { run = false; return Stay.drop(); }, // แท็บนี้หยุดแล้ว ปล่อยให้จอดับได้
};
try { Stay.on = localStorage.getItem(KEY) !== '0'; } catch (e) { /* ใช้แบบเปิด */ }
window.Stay = Stay;
})();
