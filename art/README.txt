ภาพต้นฉบับของ Indiz Idle (เกมไม่ได้อ่านโฟลเดอร์นี้โดยตรง)

novelai/    ภาพประกอบต้นฉบับ <id>_<base|purple|red>.png  prompt ฝังอยู่ในไฟล์
            แปลงเข้าเกม: py sprites/forms/new_art.py <id> <purple|red> art/novelai/<id>_<purple|red>.png
            banner_<บอส>.png = แบนเนอร์ดันเจี้ยน แปลงด้วย py sprites/dungeon/make_banners.py
            screen_<gacha_<id>|login_tall|login_wide>.png = ฉากของแต่ละตู้กาชาและหน้าเข้าเกม แปลงด้วย py sprites/screens/make_screens.py
            alt/ = ภาพสำรองที่ไม่ได้ใช้ ต้องอยู่ในโฟลเดอร์ย่อย เพราะ make_banners.py และ make_screens.py แปลงทุก banner_* screen_* ที่อยู่ข้างนอก
pixellab/   ไฟล์ export ตัวละครจาก PixelLab แยกตามฮีโร่ (suriyan_all_forms.zip มีทุกร่าง)
poster/     โปสเตอร์เกม
concept/    ภาพทดลองและสไปรต์ชีตรุ่นแรก

สไปรต์ที่ใช้งานและสคริปต์สร้างภาพอยู่ใน sprites/  ภาพที่เกมใช้อยู่ใน game/assets/
