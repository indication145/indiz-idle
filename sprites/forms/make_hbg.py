# ฉากหลังประจำตัวฮีโร่ (คอนเซปต์ของตัวนั้น โทนสีตามธาตุ): art/novelai/hbg/<id>.png 1024x1024 > game/assets/heroes/backdrops/<id>.webp
# ใช้: py sprites/forms/make_hbg.py [id]   ใช้ฉากเดียวกันทั้ง 3 ร่าง  prompt อยู่ในข้อมูลของไฟล์ png
import sys
from pathlib import Path
from PIL import Image
R = Path(__file__).resolve().parents[2]
for f in sorted((R / 'art/novelai/hbg').glob('*.png')):
    if not sys.argv[1:] or f.stem in sys.argv[1:]: Image.open(f).convert('RGB').resize((900, 900), Image.LANCZOS).save(R / f'game/assets/heroes/backdrops/{f.stem}.webp', quality=80, method=6)
