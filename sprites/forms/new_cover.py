# ใช้: py new_cover.py <id> <ภาพ NovelAI พื้นขาว.png>  ตัดพื้นขาวออก ได้ heroes/covers/<id>.webp (พื้นใส 684x1000) และ heroes/art/<id>.webp (พื้นขาว 560x818)
import sys, numpy as np
from PIL import Image, ImageDraw, ImageFilter
from make_forms import A
i, f = sys.argv[1:3]
src = Image.open(f).convert('RGB'); W, H = src.size; mn = np.array(src).min(-1)
keep = [p for p in sys.argv[3:] if ' ' in p]; holes = [p for p in sys.argv[3:] if ' ' not in p]
for poly in keep:  # กรอบ "x,y x,y x,y ..." = ผ้าขาวที่ห้ามเจาะ
    q = Image.new('L', src.size); ImageDraw.Draw(q).polygon([tuple(map(int, p.split(','))) for p in poly.split()], fill=255); mn = np.where(np.array(q) > 0, np.minimum(mn, 243), mn)
pad = Image.new('L', (W + 2, H + 2), 255); pad.paste(Image.fromarray(((mn > 246) * 255).astype(np.uint8)), (1, 1))
ImageDraw.floodfill(pad, (0, 0), 128)
pure = mn >= 252  # ช่องขาวใหญ่ๆ ที่ถูกล้อมไว้ ให้ระบุจุดเองต่อท้ายคำสั่ง เช่น 512,300 (กันผ้าขาวหายไปด้วย)
for p in holes:
    x, y = map(int, p.split(',')); assert pure[y, x], f'{p} ไม่ใช่สีขาว'; ImageDraw.floodfill(pad, (x + 1, y + 1), 128)
bg = pad.crop((1, 1, W + 1, H + 1)).point(lambda v: 255 if v == 128 else 0)
m = np.array(bg.filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(.8))).astype(float) / 255
a = 1 - m; c = np.array(src).astype(float); k = np.clip(a, .15, 1)[..., None]
c = np.clip((c - 255 * (1 - k)) / k, 0, 255)  # เอาสีขาวที่ปนอยู่ตามขอบออก
out = Image.fromarray(np.dstack([c, a * 255]).astype(np.uint8), 'RGBA').resize((684, 1000), Image.LANCZOS)
out.save(A / f'heroes/covers/{i}.webp', quality=90, method=6)
s = 560 / W; b = src.resize((560, round(H * s)), Image.LANCZOS); b.crop((0, 0, 560, 818)).save(A / f'heroes/art/{i}.webp', quality=88, method=6)
