# ใช้: py new_art.py <id> <purple|red> <ภาพ NovelAI พื้นขาว.png>  ย่อเป็น 560x818 ตัดพื้นใส ลง game/assets/heroes/art/<id>_<form>.webp
# ถ้าเสื้อผ้าสีขาวโดนย้อม ใส่กรอบกันไว้ต่อท้าย เป็นจุดบนภาพ 560x818: "x,y x,y x,y ..." (ใส่ได้หลายกรอบ)  จุดเดี่ยว x,y = ช่องขาวเล็กๆ ที่ต้องเจาะเพิ่ม
# ถ้าพื้นหลังมีแสงฟุ้งหรือสะเก็ดไฟ (ไม่ใช่ขาวล้วน) เติมคำว่า glow ต่อท้าย
import sys, numpy as np
from PIL import Image, ImageDraw
from make_forms import A, backdrop
from clear_art import clear, punch
glow = 'glow' in sys.argv; sys.argv = [q for q in sys.argv if q != 'glow']
i, form, f = sys.argv[1:4]
im = Image.open(f).convert('RGB'); s = max(560 / im.width, 818 / im.height); im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
x = (im.width - 560) // 2; im = im.crop((x, 0, x + 560, 818))
for poly in [p for p in sys.argv[4:] if ' ' in p]:
    m = Image.new('L', im.size); ImageDraw.Draw(m).polygon([tuple(map(int, p.split(','))) for p in poly.split()], fill=255)
    im = Image.composite(im.point(lambda v: min(v, 243)), im, m)
punch(clear(backdrop(im, np.array(im).astype(float), form, [tuple(map(int, p.split(','))) for p in sys.argv[4:] if ' ' not in p], glow), im, form), f'{i}_{form}').save(A / f'heroes/art/{i}_{form}.webp', quality=88, method=6)
