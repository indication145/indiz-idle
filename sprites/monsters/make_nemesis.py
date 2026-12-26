"""ประกอบสไปรต์บอสโลก เนเมซิส -> sprites/monsters/boss/nemesis_sheet.png ช่อง 352x352 เท้า y=340 หันซ้าย
แถว 0 idle 8 เฟรม, แถว 1 attack 9 เฟรม (ดาเมจออกเฟรม 5), แถว 2 cast 8 เฟรม (ร่ายเวท)
ต้นฉบับ NovelAI ใน art/novelai/sprite/nemesis/<idle|wind|attack|cast>.png  รัน: py sprites/monsters/make_nemesis.py
"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import label
R = Path(__file__).resolve().parents[2]; C, FOOT, TALL = 352, 340, 252
# กลางหัว x, y ของเท้า, ขยายให้ตัวเท่าท่ายืน, กรอบที่ห้ามเจาะ (ลูกแก้ว เสี้ยวดาบ)
POSE = {'idle': (447, 993, 1, None), 'wind': (456, 993, 1.17, None), 'attack': (480, 993, 1.12, (0, 140, 520, 1024)), 'cast': (450, 950, 1.17, (480, 0, 660, 185))}
def cut(k):
    a = np.array(Image.open(R / f'art/novelai/sprite/nemesis/{k}.png').convert('RGB')).astype(int); H, W = a.shape[:2]
    w = a.min(-1) > 243; p = Image.new('L', (W + 2, H + 2), 255); p.paste(Image.fromarray((w * 255).astype(np.uint8)), (1, 1)); ImageDraw.floodfill(p, (0, 0), 128)
    out = np.array(p)[1:-1, 1:-1] == 128; L, _ = label(w & ~out); n = np.bincount(L.ravel()); box = POSE[k][3]
    for i in np.nonzero(n > 60)[0]:  # ช่องขาวที่ปีกกับผมล้อมไว้
        if not i: continue
        y, x = np.nonzero(L == i)
        if abs(x.mean() - POSE[k][0]) < 95: continue  # ผิวหน้าและขาสีเกือบขาว
        if not (box and box[0] <= x.mean() <= box[2] and box[1] <= y.mean() <= box[3]): out |= L == i
    return np.dstack([a, np.where(out, 0, 255)]).astype(np.uint8)
def warp(a, hx, foot, flap, sway, rise):  # ปีกและผมขยับตามระยะห่างจากกลางตัว เท้าอยู่ที่เดิม
    H, W = a.shape[:2]; y, x = np.mgrid[0:H, 0:W].astype(float); far = np.clip((abs(x - hx) - 90) / 380, 0, 1); h = np.clip((foot - y) / foot, 0, 1)
    side = np.sign(x - hx); hem = np.clip((y - 600) / 350, 0, 1) * np.clip((abs(x - hx) - 40) / 200, 0, 1)
    sy = y + flap * far * far + rise * h; sx = x - side * flap * .35 * far - sway * hem
    return a[np.clip(sy.round().astype(int), 0, H - 1), np.clip(sx.round().astype(int), 0, W - 1)]
# (ภาพ, กระพือปีก, ชายผ้า, ยืดตัว, ลอย)
W = lambda k, amp, up: [(k, amp * np.sin(t * np.pi / 4), 14 * np.sin(t * np.pi / 4 + 1), 7 * np.sin(t * np.pi / 4 - .6) + 7, round(up + (3 if up else 0) * np.sin(t * np.pi / 4))) for t in range(8)]
ACT = [W('idle', 26, 0), [('idle', 0, 0, 0, 0), ('wind', -20, 8, 4, 4), ('wind', 10, 12, 8, 8), ('wind', 22, 14, 12, 10), ('attack', 0, 0, 0, 2), ('attack', 24, 14, 0, 0), ('attack', 34, 22, 0, 0), ('attack', 16, 10, 0, 0), ('idle', -10, 4, 0, 0)], W('cast', 34, 14)]
if __name__ == '__main__':
    P = {k: cut(k) for k in POSE}; s0 = TALL / 965; sheet = Image.new('RGBA', (C * 9, C * 3))
    for r, L in enumerate(ACT):
        for n, (k, fl, sw, ri, up) in enumerate(L):
            hx, foot, z, _ = POSE[k]; w = warp(P[k], hx, foot, fl, sw, ri).astype(float); w[..., :3] *= w[..., 3:] / 255; m = round(1024 * s0 * z); s = m / 1024
            im = np.dstack([np.array(Image.fromarray(w[..., j].astype(np.float32), 'F').resize((m, m), Image.BOX)) for j in range(4)]); al = im[..., 3]
            q = np.dstack([np.clip(im[..., :3] * 255 / np.maximum(al[..., None], 1), 0, 255), np.where(al > 120, 255, 0)]).astype(np.uint8); lb, _ = label(q[..., 3] > 0, np.ones((3, 3))); q[(np.bincount(lb.ravel()) < 14)[lb]] = 0
            im = Image.fromarray(q, 'RGBA'); dx = C // 2 + 6 - round(hx * s); dy = FOOT - round(foot * s) - up; b = im.getbbox()
            if b[0] + dx < 0 or b[2] + dx > C or b[1] + dy < 0 or b[3] + dy > C: print('ล้นช่อง', r, n, k, b, dx, dy)
            c = Image.new('RGBA', (C, C)); c.paste(im, (dx, dy)); sheet.paste(c, (n * C, r * C))
    al = sheet.getchannel('A'); sheet = sheet.convert('RGB').quantize(128, kmeans=2, dither=0).convert('RGBA'); sheet.putalpha(al); a = np.array(sheet); a[a[..., 3] == 0] = 0
    sheet = Image.fromarray(a); sheet.save(R / 'sprites/monsters/boss/nemesis_sheet.png', optimize=True); print('MON: idle [8, .14], attack [9, .1, 5], cast [8, .12], c: 352, f: 340')
