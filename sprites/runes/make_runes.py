# ตัดรูน 8 ชุดจาก pixellab_sheet.png (สีแดง) แล้วย้อมเป็นน้ำเงินและเขียว -> game/assets/items/runes/<ชุด>_<สี>.png 60x60
# รัน: py sprites/runes/make_runes.py   เปลี่ยนแบบ: แก้ ROW เป็น 0 (สองแถวบน) หรือ 2 (สองแถวล่าง)
import colorsys
from pathlib import Path
from PIL import Image, ImageFilter
HERE = Path(__file__).parent
SETS = ['rage', 'ruin', 'speed', 'agility', 'assault', 'protect', 'life', 'revenge']
ROW = 0
# สี: (hue ใหม่, คูณความอิ่ม, คูณความสว่าง)
TINT = dict(red=None, blue=(.585, .92, 1.08), green=(.365, .82, .88))
im = Image.open(HERE / 'pixellab_sheet.png').convert('RGBA'); C = im.width // 4
for i, n in enumerate(SETS):
    x, y = i % 4 * C, (ROW + i // 4) * C
    t = im.crop((x, y, x + C, y + C)); b = t.getbbox()
    out = Image.new('RGBA', (60, 60)); g = t.crop(b); out.paste(g, ((60 - g.width) // 2, (60 - g.height) // 2))
    for c, k in TINT.items():
        o = out.copy(); q = o.load()
        if k:
            for Y in range(60):
                for X in range(60):
                    r, gg, bb, a = q[X, Y]
                    if not a: continue
                    h, s, v = colorsys.rgb_to_hsv(r / 255, gg / 255, bb / 255)
                    d = (h + .5) % 1 - .5  # ระยะจากสีแดง เก็บไว้ให้เฉดยังไล่เหมือนเดิม
                    q[X, Y] = (*(round(z * 255) for z in colorsys.hsv_to_rgb((k[0] + d * .6) % 1, min(1, s * k[1]), min(1, v * (1 + (k[2] - 1) * s)))), a)
        o.save(HERE.parents[1] / f'game/assets/items/runes/{n}_{c}.png', optimize=True)

# ตราชุดรูน: ดึงสัญลักษณ์ขาวกลางเม็ดออกมาเป็นไอคอน -> game/assets/ui/icons/s-<ชุด>.png (แดง = ใส ขาว = ทึบ)
for i, n in enumerate(SETS):
    x, y = i % 4 * C, (ROW + i // 4) * C
    t = im.crop((x, y, x + C, y + C)); b = t.getbbox(); cx, cy = (b[0] + b[2]) / 2, (b[1] + b[3]) / 2
    o = Image.new('RGBA', t.size)
    for Y in range(C):
        for X in range(C):
            r, g, bb, a = t.getpixel((X, Y))
            if a and g > 120 and bb > 120 and X - cx + Y - cy > -22 and abs(X - cx) < 17 and abs(Y - cy) < 19: o.putpixel((X, Y), (255, 255, 255, 255 if g > 200 else 170))
    # ให้อ่านออกตอนย่อเหลือ 18px: โล่ถมทึบทั้งใบ เป้าเล็งเส้นหนาขึ้น 1 จุด
    if n == 'protect':
        for Y in range(C):
            row = [X for X in range(C) if o.getpixel((X, Y))[3]]
            for X in range(row[0], row[-1] + 1) if row else (): o.putpixel((X, Y), (255, 255, 255, 255))
    if n == 'assault': o = Image.merge('RGBA', [Image.new('L', o.size, 255)] * 3 + [o.getchannel('A').filter(ImageFilter.MaxFilter(3))])
    g = o.crop(o.getbbox()); s = max(g.size) + 2
    q = Image.new('RGBA', (s, s)); q.paste(g, ((s - g.width) // 2, (s - g.height) // 2))
    q.save(HERE.parents[1] / f'game/assets/ui/icons/s-{n}.png', optimize=True)
