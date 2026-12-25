# บอสดันเจี้ยนวัตถุดิบ ย้อมสีจากบอสเดิม (ยักษ์ลาวามีเปลวไฟวาดเพิ่ม) -> game/assets/b_magma.png (จาก golem), b_doom.png (จาก night)
# รัน: py sprites/monsters/make_variants.py   (หลัง make_monsters.py)
import colorsys, math
from pathlib import Path
from PIL import Image
A = Path(__file__).resolve().parents[2] / 'game/assets'
def magma(h, s, v):
    if .17 < h < .45: return .06, 1, min(1, v * 1.75)        # มอส -> ลาวา
    if s > .62 and v > .6: return .11, .9, min(1, v * 1.1)   # ทอง/ตา ให้สว่างขึ้น
    return .01, min(1, s * 1.1 + .12), v * .62               # หิน -> หินแดงคล้ำ
def doom(h, s, v):
    if .55 < h < .97 and s > .2: return .985, min(1, s * 1.2), min(1, v * 1.08)  # ม่วง -> แดงเลือด
    return h, s, v
# เปลวไฟลุกจากขอบบนของตัว (หัว ไหล่ แขน กระบอง) ขยับทุกเฟรม วนครบรอบที่ n เฟรม
FIRE = [(255, 244, 170), (255, 196, 60), (255, 128, 24), (214, 52, 16), (120, 20, 14)]
def flames(im, rows=((0, 6), (1, 9)), C=192):
    out = im.copy(); q = out.load(); p = im.load()
    for r, n in rows:
        for k in range(n):
            X, Y = k * C, r * C; ph = 2 * math.pi * k / n
            box = im.crop((X, Y, X + C, Y + C)).getbbox(); top = {}
            for x in range(box[0], box[2]):
                y = next((y for y in range(box[1], box[3]) if p[X + x, Y + y][3] > 100), None)
                if y is not None and y < box[1] + 62: top[x] = y
            for x, y in top.items():
                w = math.sin(x * .55 + ph) + .7 * math.sin(x * .23 - ph * 2) + .5 * math.sin(x * 1.3 + ph * 3)
                h = int(max(0, 5 + w * 5)); h = min(h, 2 + 3 * min(x - min(top), max(top) - x))  # ลิ้นไฟสูงต่ำสลับกัน ปลายสองข้างเรียว
                for i in range(-3, h):
                    yy = y - i - 1; xx = x + round(math.sin(i * .5 + ph) * max(0, i) * .12)
                    if 0 <= yy < C and 0 <= xx < C and (i < 0 or not p[X + xx, Y + yy][3]): q[X + xx, Y + yy] = (*FIRE[min(4, max(0, int((i + 3) / (h + 3) * 5)))], 255)
    return out
for src, out, fn in (('golem', 'magma', magma), ('night', 'doom', doom)):
    im = Image.open(A / f'b_{src}.png').convert('RGBA'); memo = {}
    def f(p):
        if not p[3]: return p
        if p not in memo: memo[p] = (*(round(z * 255) for z in colorsys.hsv_to_rgb(*fn(*colorsys.rgb_to_hsv(*(c / 255 for c in p[:3]))))), p[3])
        return memo[p]
    im.putdata([f(p) for p in im.getdata()]); im = flames(im) if out == 'magma' else im; im.save(A / f'b_{out}.png', optimize=True)
