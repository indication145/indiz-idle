"""แบนเนอร์ดันเจี้ยนพิเศษ dungeons/soul_<ฮีโร่>.webp 960x384: ฉากประจำตัวฮีโร่ + ภาพร่างแดงจริงในเกม (ฮีโร่อยู่ซ้าย ขวาเว้นให้ชื่อ)
รัน: py sprites/dungeon/make_soul_banner.py [ฮีโร่]
"""
import sys
from pathlib import Path
from PIL import Image, ImageEnhance, ImageFilter, ImageDraw
A = Path(__file__).resolve().parents[2] / 'game' / 'assets'
# กว้างของตัวละครในแบนเนอร์, กลางตัว x, ขยับขึ้น (ส่วนของภาพที่ตัดหัวทิ้ง)
AT = {'circe': (560, 235, .05), 'heracles': (600, 205, .03)}
GLOW = {'heracles': (190, 240, 120, 120)}  # แสงหลังตัว ไม่ใส่ = ส้ม
for h in sys.argv[1:] or AT:
    w, cx, cut = AT[h]
    bg = Image.open(A / f'heroes/backdrops/{h}.webp').convert('RGB').resize((960, 960), Image.LANCZOS).crop((0, 170, 960, 554))
    bg = ImageEnhance.Brightness(bg.filter(ImageFilter.GaussianBlur(2))).enhance(.72).convert('RGBA')
    glow = Image.new('RGBA', bg.size); ImageDraw.Draw(glow).ellipse((cx - 230, -40, cx + 230, 420), fill=GLOW.get(h, (255, 170, 70, 130))); bg.alpha_composite(glow.filter(ImageFilter.GaussianBlur(60)))
    im = Image.open(A / f'heroes/art/{h}_red.webp').convert('RGBA'); im = im.crop(im.getbbox()); im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS); y = round(im.height * cut)
    im = im.crop((0, y, w, min(im.height, y + 384))); x = cx - w // 2; im = im.crop((max(0, -x), 0, im.width, im.height)); bg.alpha_composite(im, (max(0, x), 0))
    bg.convert('RGB').save(A / f'dungeons/soul_{h}.webp', quality=88, method=6); print(h)
