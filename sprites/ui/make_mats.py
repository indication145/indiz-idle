# วัตถุดิบอัพดาว -> game/assets/mat_<fire|water|leaf|moon|soul>.png 64x64  ใช้ไอคอนธาตุและเม็ดรูนจาก make_icons.py (ต้องรันอันนั้นก่อน)
# รัน: py sprites/ui/make_mats.py
import colorsys
from pathlib import Path
from PIL import Image
A = Path(__file__).resolve().parents[2] / 'game/assets'
N = 32  # วาดที่ 32 แล้วขยาย 2 เท่า ให้เม็ดพิกเซลเท่าไอคอนอื่น
def medal(dark, mid):
    o = Image.new('RGBA', (N, N)); p = o.load()
    for y in range(N):
        for x in range(N):
            dx, dy = abs(x - 15.5), abs(y - 15.5); d = max(dx, dy, (dx + dy) * .72)  # แปดเหลี่ยม
            if d > 15.5: continue
            lit = (x + y) < 28
            p[x, y] = ((26, 13, 40) if d > 14.4 else (255, 226, 130) if d > 12.4 and lit else (196, 128, 40) if d > 12.4 else (90, 48, 16) if d > 11.4 else mid if (x + y) < 26 else dark) + (255,)
    return o.resize((64, 64), Image.NEAREST)
for k, icon, dark, mid in [('fire', 'fire', (92, 20, 16), (128, 34, 22)), ('water', 'water', (18, 44, 104), (28, 66, 140)), ('leaf', 'wood', (20, 70, 34), (30, 96, 46)), ('moon', 'moon', (52, 28, 104), (74, 42, 138))]:
    o = medal(dark, mid); i = Image.open(A / f'ic_{icon}.png').convert('RGBA').resize((36, 36), Image.NEAREST); o.alpha_composite(i, (14, 14)); o.save(A / f'mat_{k}.png', optimize=True)
# แก่นอเวค: เม็ดรูนย้อมแดงเข้ม มีประกายทองรอบๆ
g = Image.open(A / 'ic_rune.png').convert('RGBA').resize((50, 50), Image.NEAREST); p = g.load()
for y in range(50):
    for x in range(50):
        r, gg, b, a = p[x, y]
        if a: h, s, v = colorsys.rgb_to_hsv(r / 255, gg / 255, b / 255); p[x, y] = (*(round(z * 255) for z in colorsys.hsv_to_rgb(.985, min(1, s * 1.25), min(1, v * 1.08))), a)
o = Image.new('RGBA', (64, 64)); o.alpha_composite(g, (7, 7)); q = o.load()
for cx, cy, r in [(9, 12, 7), (54, 16, 5), (52, 52, 8), (11, 50, 5)]:
    for d in range(-r, r + 1):
        for w in range(-(1 if abs(d) < r // 2 else 0), 2):
            for X, Y in ((cx + d, cy + w), (cx + w, cy + d)):
                if 0 <= X < 64 and 0 <= Y < 64: q[X, Y] = (255, 226, 130, 255) if abs(d) > 1 else (255, 255, 255, 255)
o.save(A / 'mat_soul.png', optimize=True)
