ชิ้นส่วนภาพใหญ่ธีอาร่างปกติ (base) และร่างม่วง (purple) ทำ 2027-01-02 ผู้ใช้อนุมัติแล้ว อยู่ในเกม
ใส่ในเกม: python3 entry.py base และ python3 entry.py purple แล้ว node --test tests/puppet.test.js
(ร่างปกติได้ pup_cover_theia.webp ร่างม่วงได้ pup_art_theia_purple.webp และแถวใน game/pup.js)
(มาสก์ m2.npz ไม่ได้เก็บไว้เพราะใหญ่ p2 สร้างให้ใหม่ แก้แค่ p5 หรือ entry รันได้เลย)
ทำใหม่ตามลำดับ ใส่ชื่อร่างต่อท้ายทุกคำสั่ง: p2 (มาสก์ SAM ใช้โมเดลตาม ../suriyan_red/README.txt) > p4 (จัดทุกพิกเซลเข้าชั้น แก้มือเฉพาะจุดในส่วน "แก้มือ") > p5 (เติมส่วนที่ถูกบัง ตา ปาก รวมแผ่น) > entry
ตาปิดกับปากยิ้มจาก NovelAI infill: blk4 (base) blk1 (purple) mth1  หน้าที่เหลือมาจากภาพที่ผู้ใช้อนุมัติ
ภาพทดสอบและคลิป: ../theia_red/shot.js ใส่ชื่อภาพเป็นตัวที่สอง
