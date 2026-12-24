สไปรต์ตัวละคร (หันขวาทั้งหมด พื้นใส)

ช่องละ 192x192 px ทุกตัว ทุกท่า
จุดยึดเท้า (pivot): กึ่งกลางแนวนอน, y = 159 จากขอบบน
  Unity pivot (นับจากล่าง): x 0.5, y 0.172
  Godot / เว็บ (นับจากบน): x 0.5, y 0.828

ไฟล์ในแต่ละโฟลเดอร์
  <ชื่อ>_idle.png / _run.png / _attack.png   แถบเฟรมแนวนอน แยกตามท่า
  <ชื่อ>_sheet.png + _sheet.json             รวมทุกท่า แถว 1 idle, 2 run, 3 attack

จำนวนเฟรมและความเร็วที่แนะนำ
  suriyan    idle 4 (180 ms)  run 6 (90 ms)  attack 9 (80 ms)  โดนเป้าที่เฟรม 7
  tharawadi  idle 4 (180 ms)  run 8 (90 ms)  attack 9 (80 ms)  โดนเป้าที่เฟรม 7
  chandra    idle 4 (200 ms)  run 8 (80 ms)  attack 9 (80 ms)  ปล่อยเวทที่เฟรม 4
  phana      idle 8 (160 ms)  run 8 (80 ms)  attack 8 (80 ms)  ปล่อยธนูที่เฟรม 4
  (เฟรมแรกนับเป็น 1)

ตั้งค่าการแสดงผลภาพเป็น Point / Nearest เพื่อให้พิกเซลคม
