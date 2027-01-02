# ภาพการ์ดครึ่งตัว สำหรับฮีโร่ที่ภาพใหญ่เห็นเต็มตัว (หน้าเล็กกว่าเพื่อน): ตัดจาก heroes/covers heroes/art ได้ heroes/cards/<id>[_<form>].webp  ใช้: py sprites/forms/make_card.py
# ใส่ id ต่อท้าย = ทำเฉพาะตัวนั้น (ไม่ใส่ = ทำใหม่ทุกตัว ช้าหลายนาที)
# ฮีโร่ในตารางนี้ต้องอยู่ใน BUST ของ game/ui.js ด้วย  ค่า = ซ้าย บน กว้าง เป็นสัดส่วนของภาพ
import sys
from pathlib import Path
from PIL import Image
A = Path(__file__).resolve().parents[2] / 'game/assets'
CARD = {('circe', ''): (.2, 0, .62), ('circe', 'purple'): (.16, .01, .67), ('circe', 'red'): (.17, .1, .68),
        ('orion', ''): (.2, .02, .62), ('orion', 'purple'): (.13, .06, .66), ('orion', 'red'): (.17, .13, .67),
        ('eos', ''): (.2, 0, .62), ('eos', 'purple'): (.2, .07, .62), ('eos', 'red'): (.27, .16, .48), ('proteus', ''): (.16, 0, .6), ('proteus', 'purple'): (.19, 0, .6), ('proteus', 'red'): (.26, .13, .48),
        ('atalanta', ''): (.24, .02, .66), ('atalanta', 'purple'): (.25, .03, .66), ('atalanta', 'red'): (.28, .19, .48),
        ('glaucus', ''): (.19, 0, .6), ('glaucus', 'purple'): (.19, 0, .6), ('glaucus', 'red'): (.26, .15, .48), ('asteria', ''): (.2, 0, .6), ('asteria', 'purple'): (.2, 0, .6), ('asteria', 'red'): (.27, .12, .48),
        ('artemis', ''): (.223, 0, .6), ('artemis', 'purple'): (.2, 0, .6), ('artemis', 'red'): (.227, 0, .6),
        ('achilles', ''): (.335, 0, .6), ('achilles', 'purple'): (.265, 0, .6), ('achilles', 'red'): (.205, 0, .6),
        ('prometheus', ''): (.22, 0, .6), ('prometheus', 'purple'): (.24, 0, .6), ('prometheus', 'red'): (.18, 0, .6),
        ('hades', ''): (.17, 0, .6), ('hades', 'purple'): (.18, 0, .6), ('hades', 'red'): (.23, 0, .6),
        ('atlas', ''): (.14, 0, .6), ('atlas', 'purple'): (.27, 0, .6), ('atlas', 'red'): (.1, 0, .6),
        ('dionysus', ''): (.22, .01, .6), ('dionysus', 'purple'): (.235, .01, .6), ('dionysus', 'red'): (.25, 0, .6),
        ('medea', ''): (.19, 0, .6), ('medea', 'purple'): (.168, 0, .6), ('medea', 'red'): (.263, 0, .6),
        ('theia', ''): (.21, 0, .6), ('theia', 'purple'): (.24, 0, .6), ('theia', 'red'): (.25, 0, .6),
        ('heracles', ''): (.27, 0, .6), ('heracles', 'purple'): (.24, 0, .6), ('heracles', 'red'): (.3, 0, .6),
        ('phana', 'red'): (.2, 0, .6), ('tharawadi', 'red'): (.25, .03, .52)}  # แอมฟิไทรต์กับแอ็กทีออนมีเฉพาะร่างแดง (ใน BUST เขียน tharawadi_red phana_red)
for (i, f), (x, y, w) in CARD.items():
    if sys.argv[1:] and i not in sys.argv[1:]: continue  # ใส่ id = ทำเฉพาะตัวนั้น ไฟล์ของตัวอื่นไม่ถูกเขียนใหม่
    im = Image.open(A / (f'heroes/art/{i}_{f}.webp' if f else f'heroes/covers/{i}.webp')); W, H = im.size
    im.crop((round(x * W), round(y * H), round((x + w) * W), round((y + w) * H))).resize((480, 702), Image.LANCZOS).save(A / f'heroes/cards/{i}{"_" + f if f else ""}.webp', quality=88, method=6)
