ชิ้นส่วนภาพใหญ่เฮลิออสร่างแดง (แนว Live2D) ใช้ในเกมผ่าน game/puppet.js ข้อมูลจุดหมุนอยู่ใน game/pup.js (ผู้ใช้อนุมัติจากคลิป 2027-01-02)
รันในโฟลเดอร์นี้ตามลำดับ (ต้องมี opencv-python-headless onnxruntime):
p2 p3 = ตัดมาสก์ชิ้นส่วนและตา ด้วย SAM ViT-B ONNX (sam_vit_b_01ec64.encoder.onnx .decoder.onnx จาก release v0.0.0 ของ danielgatis/rembg วางไว้ที่ ../sam ไม่อยู่ใน git)
p4 = จัดทุกพิกเซลเข้าชั้น ได้ lay.npz   p5 = เติมส่วนที่ถูกบังและรวมเป็นแผ่นเดียว ได้ atlas.webp (ก๊อปไปเป็น game/assets/heroes/puppets/suriyan_red.webp) กับ atlas.json (ใส่ใน game/pup.js)
blk3.png mth3.png = ตาปิดและยิ้มกว้าง NovelAI infill (inf.py) จากภาพเดิมที่ผู้ใช้อนุมัติ ห้ามให้ NovelAI วาดหน้าใหม่ทั้งหน้า
m2.npz เก็บแค่ขาวดำ ถ้าจะรัน p4 ใหม่ต้องรัน p2 ก่อน แก้แค่ p5 รันได้เลย
