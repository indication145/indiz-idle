"""บอสดันเจี้ยนทอง "ทาลอส": ย้อมยักษ์ศิลา (b_golem.png) เป็นทองคำ แล้วประกอบแบนเนอร์ dg_talos.webp จากฉากในเกม
รัน: py sprites/dungeon/make_talos.py   (ถ้ามีภาพวาดจริง ใช้ make_banners.py แทน แล้วลบส่วนแบนเนอร์ในไฟล์นี้)
"""
import random
from pathlib import Path
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter
A = Path(__file__).resolve().parents[2] / 'game' / 'assets'
RAMP = [(0, (38, 18, 22)), (60, (104, 52, 22)), (115, (188, 112, 28)), (170, (240, 180, 50)), (215, (255, 226, 120)), (255, (255, 250, 214))]
def gold(v):
    for (a, p), (b, q) in zip(RAMP, RAMP[1:]):
        if v <= b: t = (v - a) / (b - a); return tuple(round(x + (y - x) * t) for x, y in zip(p, q))
im = Image.open(A / 'b_golem.png').convert('RGBA'); al = im.getchannel('A')
lum = im.convert('L'); vals = sorted(l for l, a in zip(lum.getdata(), al.getdata()) if a > 20); lo, hi = vals[len(vals) // 50], vals[-len(vals) // 50]
lut = [gold(max(0, min(255, (v - lo) * 255 / (hi - lo)))) for v in range(256)]
out = Image.new('RGBA', im.size); out.putdata([(*lut[l], a) if a else (0, 0, 0, 0) for l, a in zip(lum.getdata(), al.getdata())]); out.save(A / 'b_talos.png')

# แบนเนอร์ 960x384 บอสอยู่ซ้าย ขวาเว้นให้ชื่อ
bg = Image.new('RGBA', (480, 270)); 
for n in ('sky', 'far', 'hill', 'mid', 'gr'): bg.alpha_composite(Image.open(A / f'bg_eclipse_{n}.png').convert('RGBA').crop((0, 0, 480, 270)))
bg = bg.crop((0, 60, 480, 252)).convert('L'); bg = Image.merge('RGB', [bg.point([gold(v)[i] for v in range(256)]) for i in range(3)])
bg = ImageEnhance.Brightness(bg).enhance(.6).resize((960, 384), Image.NEAREST).convert('RGBA')
glow = Image.new('RGBA', bg.size); ImageDraw.Draw(glow).ellipse((60, -10, 480, 400), fill=(255, 205, 90, 150)); bg.alpha_composite(glow.filter(ImageFilter.GaussianBlur(60)))
boss = out.crop((0, 0, 192, 192)); boss = boss.crop(boss.getbbox()); boss = boss.resize((boss.width * 3, boss.height * 3), Image.NEAREST); 
rnd = random.Random(7); d = ImageDraw.Draw(bg)
def pile(n, y0, x1):
    pts = sorted((rnd.uniform(y0, 384), rnd.uniform(-10, x1)) for _ in range(n))
    for y, x in pts:
        if y < y0 + (x / x1) ** 2 * (384 - y0): continue
        d.ellipse((x, y, x + 30, y + 15), fill=(120, 62, 16, 255)); d.ellipse((x, y - 5, x + 30, y + 10), fill=(214, 140, 34, 255)); d.ellipse((x + 4, y - 3, x + 26, y + 7), fill=(255, 214, 92, 255))
pile(260, 290, 760); bg.alpha_composite(boss, (270 - boss.width // 2, 372 - boss.height)) if boss.height <= 372 else bg.alpha_composite(boss.crop((0, 0, boss.width, 362)), (270 - boss.width // 2, 22)); pile(320, 335, 960)
bg.convert('RGB').save(A / 'dg_talos.webp', quality=88, method=6)
