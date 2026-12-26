# ใช้: py make_bg.py  ฉากรัศมีหลังภาพใหญ่ร่างม่วง/แดง ลง game/assets/form_<purple|red>.webp
# กว้าง 2454 สูง 1400: ส่วนล่างตรงกลาง 560x818 ตรงกับพื้นของ art_<id>_<form>.webp พอดี ขนาดนี้ผูกกับ .fbg ใน style.css
import sys
sys.argv = sys.argv[:1]
import numpy as np
from PIL import Image
from make_forms import A, rays
for f in ('purple', 'red'):
    Image.fromarray(rays(2454, 1400, 1227, 1400 - 818 + 818 * .36, 818, f).astype(np.uint8)).save(A / f'form_{f}.webp', quality=88, method=6)
