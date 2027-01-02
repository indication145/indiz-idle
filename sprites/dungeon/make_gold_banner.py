"""แบนเนอร์ดันเจี้ยนทอง dungeons/mimic.webp: บอสมิมิก (enemies/bosses/mimic.png) บนกองทอง ฉากหลังย้อมทองจากฉากในเกม
รัน: py sprites/dungeon/make_gold_banner.py   (ถ้ามีภาพวาด art/novelai/banner_mimic.png ใช้ make_banners.py แทน)
"""
import random
from pathlib import Path
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter
A = Path(__file__).resolve().parents[2] / 'game' / 'assets'
RAMP = [(0, (38, 18, 22)), (60, (104, 52, 22)), (115, (188, 112, 28)), (170, (240, 180, 50)), (215, (255, 226, 120)), (255, (255, 250, 214))]
def gold(v):
    for (a, p), (b, q) in zip(RAMP, RAMP[1:]):
        if v <= b: t = (v - a) / (b - a); return tuple(round(x + (y - x) * t) for x, y in zip(p, q))
# แบนเนอร์ 960x384 บอสอยู่ซ้าย ขวาเว้นให้ชื่อ
bg = Image.new('RGBA', (480, 270)); 
for n in ('sky', 'far', 'hill', 'mid', 'gr'): bg.alpha_composite(Image.open(A / f'world/stages/eclipse_{n}.png').convert('RGBA').crop((0, 0, 480, 270)))
bg = bg.crop((0, 60, 480, 252)).convert('L'); bg = Image.merge('RGB', [bg.point([gold(v)[i] for v in range(256)]) for i in range(3)])
bg = ImageEnhance.Brightness(bg).enhance(.42).resize((960, 384), Image.NEAREST).convert('RGBA')
glow = Image.new('RGBA', bg.size); ImageDraw.Draw(glow).ellipse((60, -10, 480, 400), fill=(255, 205, 90, 150)); bg.alpha_composite(glow.filter(ImageFilter.GaussianBlur(60)))
boss = Image.open(A / 'enemies/bosses/mimic.png').convert('RGBA').crop((0, 0, 288, 288)); boss = boss.crop(boss.getbbox()); boss = boss.resize((round(boss.width * 2 / 1.35), round(boss.height * 2 / 1.35)), Image.NEAREST); 
rnd = random.Random(7); d = ImageDraw.Draw(bg)
def pile(n, y0, x1):
    pts = sorted((rnd.uniform(y0, 384), rnd.uniform(-10, x1)) for _ in range(n))
    for y, x in pts:
        if y < y0 + (x / x1) ** 2 * (384 - y0): continue
        d.ellipse((x, y, x + 30, y + 15), fill=(120, 62, 16, 255)); d.ellipse((x, y - 5, x + 30, y + 10), fill=(214, 140, 34, 255)); d.ellipse((x + 4, y - 3, x + 26, y + 7), fill=(255, 214, 92, 255))
pile(260, 290, 760); bg.alpha_composite(boss, (270 - boss.width // 2, 366 - boss.height)) if boss.height <= 372 else bg.alpha_composite(boss.crop((0, 0, boss.width, 362)), (270 - boss.width // 2, 22)); pile(320, 335, 960)
bg.convert('RGB').save(A / 'dungeons/mimic.webp', quality=88, method=6)
