# ฉากหน้าเข้าเกมและหน้ากาชา: อ่าน art/novelai/screen_<ชื่อ>.png ย่อลง game/assets/bg_<ชื่อ>.webp
# ใช้: py sprites/screens/make_screens.py   ชื่อ: login_tall (แนวตั้ง) login_wide (แนวนอน) gacha_<id SSR ประจำตู้>
from pathlib import Path
from PIL import Image
R = Path(__file__).resolve().parents[2]
for f in sorted((R / 'art/novelai').glob('screen_*.png')):
    im = Image.open(f).convert('RGB'); im.save(R / f'game/assets/bg_{f.stem[7:]}.webp', quality=84, method=6); print(f.stem, im.size)
