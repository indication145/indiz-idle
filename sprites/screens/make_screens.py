# ฉากหน้าเข้าเกมและหน้ากาชา: อ่าน art/novelai/screen_<ชื่อ>.png ย่อลง game/assets/screens/login_bg_<tall|wide>.webp และ game/assets/gacha/<all|ตู้>.webp
# ใช้: py sprites/screens/make_screens.py   ชื่อ: login_tall (แนวตั้ง) login_wide (แนวนอน) gacha (ฉากหลังตู้)
from pathlib import Path
from PIL import Image
R = Path(__file__).resolve().parents[2]
DIR = {'login': 'screens/login_bg_', 'gacha': 'gacha/'}
for f in sorted((R / 'art/novelai').glob('screen_*.png')):
    k, _, name = f.stem[7:].partition('_'); name = name or 'all'; im = Image.open(f).convert('RGB'); im.save(R / f'game/assets/{DIR[k]}{name}.webp', quality=84, method=6); print(f.stem, im.size)
