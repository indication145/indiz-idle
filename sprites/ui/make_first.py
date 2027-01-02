# ไอคอนแพ็กเติมเงินครั้งแรก: เฮลิออสโผล่จากเหรียญสุริยะ มีดาวเหลือง 6 ดวงด้านล่าง -> game/assets/items/pack_first.webp (192x192 พื้นใส)
# รัน: py sprites/ui/make_first.py   ตัวละครมาจากภาพในเกม heroes/covers/suriyan.webp  ป้ายข้อความเป็น HTML (#firstPack ใน index.html)
import math
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageFilter
A = Path(__file__).resolve().parents[2] / 'game/assets'; N = 768; cx, cy, R = 384, 392, 318
def disc(r, blur=0):
    m = Image.new('L', (N, N)); ImageDraw.Draw(m).ellipse((cx - r, cy - r, cx + r, cy + r), fill=255); return m.filter(ImageFilter.GaussianBlur(blur)) if blur else m
def fall(top, bot):  # ไล่สีบนลงล่าง
    g = Image.new('RGBA', (1, N)); [g.putpixel((0, y), tuple(round(a + (b - a) * y / N) for a, b in zip(top, bot)) + (255,)) for y in range(N)]; return g.resize((N, N))
o = Image.new('RGBA', (N, N))
# เปลวสุริยะรอบเหรียญ
ray = Image.new('L', (N, N)); d = ImageDraw.Draw(ray)
for i in range(16):
    a = math.tau * i / 16 + math.pi / 16; r = 372 if i % 2 else 350; w = .13
    d.polygon([(cx + math.cos(a + s) * q, cy + math.sin(a + s) * q) for s, q in ((-w, 300), (0, r), (w, 300))], fill=255)
o.paste((26, 14, 40, 255), mask=ray.filter(ImageFilter.MaxFilter(13))); o.paste(fall((255, 240, 150), (240, 120, 30)), mask=ray)
# ขอบทองสามชั้น
o.paste((26, 14, 40, 255), mask=disc(R + 8)); o.paste(fall((255, 246, 190), (196, 112, 20)), mask=disc(R)); o.paste(fall((190, 106, 20), (255, 226, 130)), mask=disc(R - 20)); o.paste((74, 20, 24, 255), mask=disc(R - 34))
# พื้นในเหรียญ: แดงเพลิงกับลำแสง
inner = disc(R - 40); bg = fall((255, 150, 50), (150, 18, 40)); d = ImageDraw.Draw(bg, 'RGBA')
beam = Image.new('RGBA', (N, N)); d = ImageDraw.Draw(beam)
for i in range(12):
    a = math.tau * i / 12; d.polygon([(cx, cy - 40)] + [(cx + math.cos(a + s) * 500, cy - 40 + math.sin(a + s) * 500) for s in (-.11, .11)], fill=(255, 226, 130, 105))
bg.alpha_composite(beam); glow = Image.new('RGBA', (N, N), (255, 244, 190, 0)); glow.putalpha(disc(190, 60).point(lambda v: v * 200 // 255)); bg.alpha_composite(glow); o.paste(bg, mask=inner)
# ตัวละคร: ส่วนบนล้นขอบเหรียญ ส่วนล่างอยู่ในเหรียญ
h = Image.open(A / 'heroes/covers/suriyan.webp').convert('RGBA'); k = 1.3; h = h.resize((round(h.width * k), round(h.height * k)), Image.LANCZOS)
hero = Image.new('RGBA', (N, N)); hero.paste(h, (cx - round(296 * k), 30 - round(88 * k)))
keep = disc(R - 40); ImageDraw.Draw(keep).rectangle((cx - 262, 0, cx + 214, cy - 120), fill=255); hero.putalpha(ImageChops.multiply(hero.getchannel('A'), keep))
line = hero.getchannel('A').filter(ImageFilter.MaxFilter(11)).filter(ImageFilter.GaussianBlur(1.5)); o.paste((40, 14, 24, 255), mask=ImageChops.multiply(line, ImageChops.lighter(keep, disc(R - 40)))); o.alpha_composite(hero)
# เงาล่างให้ดาวอ่านง่าย แล้ววางดาวเหลือง 6 ดวงโค้งตามเหรียญ
sh = Image.new('L', (N, N)); ImageDraw.Draw(sh).rectangle((0, cy + 130, N, N), fill=150); o.paste((60, 8, 24, 255), mask=ImageChops.multiply(sh.filter(ImageFilter.GaussianBlur(40)), inner))
star = Image.open(A / 'ui/stars/gold.webp').convert('RGBA'); star = star.crop(star.getbbox())
for i in range(6):
    a = math.radians(90 + (2.5 - i) * 20); t = star.resize((112, 112), Image.LANCZOS).rotate(-(math.degrees(a) - 90) * -1, resample=Image.BICUBIC, expand=True); x, y = cx + math.cos(a) * 286, cy + math.sin(a) * 286
    b = Image.new('RGBA', (N, N)); b.paste(t, (round(x - t.width / 2), round(y - t.height / 2))); o.paste((40, 14, 24, 255), mask=b.getchannel('A').filter(ImageFilter.MaxFilter(9))); o.alpha_composite(b)
o.resize((192, 192), Image.LANCZOS).save(A / 'items/pack_first.webp', quality=92, method=6)
