ชิ้นส่วนภาพใหญ่ธีอาร่างแดง (แนว Live2D) ทำ 2027-01-02 **รอผู้ใช้ดูคลิปก่อน ยังไม่อยู่ในเกม**
ใส่ในเกม: รัน python3 entry.py ในโฟลเดอร์นี้ (ก๊อป atlas.webp เป็น game/assets/pup_art_theia_red.webp และเขียนแถวใน game/pup.js) แล้ว node --test tests/puppet.test.js
ทำใหม่ตามลำดับ (ต้องมีโมเดล SAM ที่ ../sam ดู ../suriyan_red/README.txt):
p2 = ตัดมาสก์ด้วย SAM  p4 = จัดทุกพิกเซลเข้าชั้น ได้ lay.npz  p5 = เติมส่วนที่ถูกบังและรวมแผ่น ได้ atlas.webp atlas.json  (แก้แค่ p5 รันได้เลย)
i1.py = ตาปิดกับปากยิ้มจาก NovelAI infill ใช้ blk1.png mth3.png  หน้าที่เหลือมาจากภาพที่ผู้ใช้อนุมัติ
shot.js = ภาพทดสอบ (rest) และเฟรมคลิป (clip) หลังรัน entry.py
