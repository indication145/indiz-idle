"""กรอบรูปโปรไฟล์ VIP (พรีเมียม) และ VIP+ (พรีเมียม+) จากภาพ NovelAI พื้นใส art/novelai/frame_vip.png, frame_vip_plus.png
รัน: py sprites/ui/make_vip.py   ได้ game/assets/vip_<vip|plus>.webp
ช่องรูปถูกจัดให้อยู่กลางภาพ ลายล้นออกด้านละ OVER % ของรูป ต้องตรงกับ inset ของ .v-vip .v-plus ใน style.css
แบบสำรองอยู่ที่ art/novelai/alt/frame_<vip|plus>_<เลข>.png
"""
from pathlib import Path
from PIL import Image
ROOT = Path(__file__).resolve().parents[2]
UNIT, OVER = 2, {'vip': 32, 'plus': 56}  # รูป 100 หน่วย หน่วยละ 2 พิกเซล


def hole(im):
    a = im.getchannel('A').load(); w, h = im.size

    def run(x, y, dx, dy):
        while 0 <= x < w and 0 <= y < h and a[x, y] < 60: x += dx; y += dy
        return x if dx else y
    l, r = run(w // 2, h // 2, -1, 0), run(w // 2, h // 2, 1, 0)
    q = (3 * l + r) // 4  # วัดบนล่างเยื้องจากกลาง จะได้ไม่ชนเพชร
    return l, run(q, h // 2, 0, -1), r, run(q, h // 2, 0, 1)


for name, src in (('vip', 'frame_vip'), ('plus', 'frame_vip_plus')):
    SIZE, HOLE = (100 + OVER[name] * 2) * UNIT, 97 * UNIT  # ช่องเล็กกว่ารูปนิดเดียว ขอบรูปจะได้ไม่โผล่
    im = Image.open(ROOT / 'art' / 'novelai' / f'{src}.png').convert('RGBA')
    l, t, r, b = hole(im); kx, ky = SIZE * (r - l) / HOLE / 2, SIZE * (b - t) / HOLE / 2; cx, cy = (l + r) / 2, (t + b) / 2
    pad = 400; big = Image.new('RGBA', (im.width + pad * 2, im.height + pad * 2)); big.paste(im, (pad, pad))
    out = big.convert('RGBa').resize((SIZE, SIZE), Image.LANCZOS, (cx - kx + pad, cy - ky + pad, cx + kx + pad, cy + ky + pad)).convert('RGBA')
    f = ROOT / 'game' / 'assets' / f'vip_{name}.webp'; out.save(f, quality=90, method=6)
    print(f.name, f.stat().st_size, 'ช่อง', (l, t, r, b), 'ลาย', out.getchannel('A').point(lambda v: 255 * (v > 60)).getbbox())
