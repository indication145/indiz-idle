# ภาพแบนเนอร์ดันเจี้ยน: อ่าน art/novelai/banner_<บอส>.png (1280x512) ย่อลง game/assets/dungeons/<บอส>.webp (960x384)
# ใช้: py sprites/dungeon/make_banners.py [บอส ...]  ไม่ใส่ชื่อ = ทำทุกไฟล์
import sys
from pathlib import Path
from PIL import Image
R = Path(__file__).resolve().parents[2]
for f in sorted((R / 'art/novelai').glob('banner_*.png')):
    n = f.stem[7:]
    if sys.argv[1:] and n not in sys.argv[1:]: continue
    im = Image.open(f).convert('RGB').resize((960, 384), Image.LANCZOS)
    im.save(R / f'game/assets/dungeons/{n}.webp', quality=86, method=6); print(n)
