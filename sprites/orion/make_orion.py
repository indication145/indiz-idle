# ประกอบชีตโอไรออน (orion) จากภาพท่าของ NovelAI (art/novelai/sprite/orion/<ร่าง>_<ท่า>.png ร่างละ 5 ภาพ):  py sprites/orion/make_orion.py
# ช่องละ 192x192 เท้า y=159 แถว idle 4, run 6, attack 9 (ปล่อยศรที่เฟรม 5)  จัดแนวด้วยกลางหัว (HEAD) แล้วบิดภาพเล็กน้อยก่อนย่อเป็นพิกเซล
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import label
R = Path(__file__).resolve().parents[2]; SRC = R / 'art/novelai/sprite/orion'; TALL = 116; MID = 90
# ช่องขาวที่ถูกล้อม (ในคันธนู ใต้แขน ในวงแสง) พิกัดภาพ 832x832
HOLES = {('base', 'idle'): [(536, 555)], ('base', 'run'): [(321, 397), (564, 579)], ('base', 'run2'): [(614, 574)], ('base', 'wind'): [(608, 303), (486, 148)], ('base', 'attack'): [(545, 273), (526, 508), (376, 137), (428, 150)],
         ('purple', 'idle'): [(583, 507), (271, 530)], ('purple', 'run'): [(637, 525), (426, 589), (453, 613)], ('purple', 'run2'): [(608, 509), (293, 638), (322, 651)], ('purple', 'wind'): [(514, 532), (626, 389), (641, 423)], ('purple', 'attack'): [(649, 384), (583, 437), (474, 503), (535, 475)],
         ('red', 'idle'): [(435, 49), (454, 84), (485, 107), (502, 124), (640, 535)], ('red', 'run'): [(609, 543)], ('red', 'run2'): [(680, 527)], ('red', 'wind'): [(591, 294), (575, 550), (263, 199), (223, 250)], ('red', 'attack'): [(209, 219)]}
# กลางหัว (x), บนผม (y), ขยายให้หัวเท่ากันทุกท่า, แสงปล่อยศรเริ่มที่ x (ลบในเฟรมหลังปล่อย)
HEAD = {('base', 'idle'): (385, 100, 1.1), ('base', 'run'): (462, 50, 1), ('base', 'run2'): (447, 50, 1), ('base', 'wind'): (380, 50, 1), ('base', 'attack'): (340, 110, 1.13),
        ('purple', 'idle'): (425, 113, 1.12), ('purple', 'run'): (445, 55, 1), ('purple', 'run2'): (465, 55, 1), ('purple', 'wind'): (335, 135, 1.08), ('purple', 'attack'): (310, 135, 1.12),
        ('red', 'idle'): (430, 105, 1), ('red', 'run'): (470, 130, 1), ('red', 'run2'): (462, 105, .97), ('red', 'wind'): (380, 120, 1), ('red', 'attack'): (350, 125, 1.03)}
BURST = {'base': 612, 'purple': 545, 'red': 668}
def cut(form, k):
    a = np.array(Image.open(SRC / f'{form}_{k}.png').convert('RGB')).astype(int); bg = np.median(a[:6].reshape(-1, 3), 0)
    p = Image.new('L', (834, 834), 255); p.paste(Image.fromarray(((abs(a - bg).max(-1) < 14) * 255).astype(np.uint8)), (1, 1)); ImageDraw.floodfill(p, (0, 0), 128)
    for x, y in HOLES.get((form, k), []): assert p.getpixel((x + 1, y + 1)) in (255, 128), (form, k, x, y); ImageDraw.floodfill(p, (x + 1, y + 1), 128)
    return np.dstack([a, np.where(np.array(p)[1:-1, 1:-1] == 128, 0, 255)]).astype(np.uint8)
def still(a, form):  # ภาพหลังปล่อยศร ไม่มีแสงระเบิด
    a = a.copy(); r, g, b = [a[..., i].astype(int) for i in range(3)]; x = np.arange(832)[None, :].repeat(832, 0)
    m = (x > BURST[form]) & ((g > r + 25) if form == 'purple' else True); a[m, 3] = 0
    if form == 'purple': a[(x > 590), 3] = 0
    return a
def warp(a, lift, sway, lean, foot, top, eye):
    H, W = a.shape[:2]; y, x = np.mgrid[0:H, 0:W].astype(float); h = np.clip((foot - y) / (foot - top), 0, 1); back = np.clip((eye - 60 - x) / 240, 0, 1)
    sx = x - lean * h - sway * back * np.sin(h * 5 + 1); sy = y + lift * np.clip(h * 1.6, 0, 1) - sway * .5 * back
    return a[np.clip(sy.round().astype(int), 0, H - 1), np.clip(sx.round().astype(int), 0, W - 1)]
# (ภาพ, ยกตัว, พลิ้ว, เอน, ลอยจากพื้น)
ACT = {'idle': [('idle', 0, 0, 0, 0), ('idle', 4, 6, 0, 0), ('idle', 8, 9, 0, 0), ('idle', 4, 4, 0, 0)],
       'run': [('run', 0, 0, 0, 0), ('run', 3, 9, 4, 3), ('run', 0, 14, 6, 1), ('run2', 0, 5, 2, 0), ('run2', 4, 10, 4, 3), ('run2', 0, 14, 5, 1)],
       'attack': [('idle', 0, 0, 8, 0), ('wind', 0, 0, 6, 0), ('wind', 2, 5, -4, 0), ('wind', 4, 9, -12, 0), ('attack', 0, 16, -8, 0), ('still', 0, 14, -2, 0), ('still', 0, 9, 4, 0), ('still', 0, 4, 2, 0), ('idle', 0, 3, 4, 0)]}
for form in ('base', 'purple', 'red'):
    P = {}
    for k in ('idle', 'run', 'run2', 'wind', 'attack'):
        a = cut(form, k); foot = np.nonzero((a[..., 3] > 0).sum(1) > 6)[0].max(); P[k] = (a, foot, *HEAD[form, k])
    P['still'] = (still(P['attack'][0], form), *P['attack'][1:]); s0 = TALL / (P['idle'][1] - P['idle'][3]) / P['idle'][4]; rows = []
    for act, fr in ACT.items():
        L = []
        for k, lift, sway, lean, up in fr:
            a, f, hx, t, z = P[k]; s = s0 * z; w = warp(a, lift, sway, lean, f, t, hx).astype(float); w[..., :3] *= w[..., 3:] / 255; n = round(832 * s)
            im = np.dstack([np.array(Image.fromarray(w[..., i].astype(np.float32), 'F').resize((n, n), Image.BOX)) for i in range(4)]); al = im[..., 3]
            im = Image.fromarray(np.dstack([np.clip(np.where(al[..., None] > 1, im[..., :3] * 255 / np.maximum(al[..., None], 1), 0), 0, 255), np.where(al > 110, 255, 0)]).astype(np.uint8), 'RGBA')
            q = np.array(im); lb, m = label(q[..., 3] > 0, np.ones((3, 3))); q[(np.bincount(lb.ravel()) < 9)[lb]] = 0; im = Image.fromarray(q) if k == 'still' else im  # เศษแสงที่ค้าง
            c = Image.new('RGBA', (192, 192)); dx = MID - round(hx * s); dy = 159 - round((f + 1) * s) - up; c.paste(im, (dx, dy)); L.append(c); b = im.getbbox()
            if b[0] + dx < 0 or b[2] + dx > 192 or b[1] + dy < 0: print('ล้นช่อง', form, act, k, b, dx, dy)
        rows.append(L)
    sheet = Image.new('RGBA', (192 * 9, 576))
    for r, L in enumerate(rows):
        for i, c in enumerate(L): sheet.paste(c, (i * 192, r * 192))
    al = sheet.getchannel('A'); sheet = sheet.convert('RGB').quantize(160, kmeans=3, dither=0).convert('RGBA'); sheet.putalpha(al); a = np.array(sheet); a[a[..., 3] == 0] = 0; sheet = Image.fromarray(a)
    tag = 'orion' if form == 'base' else f'orion_{form}'; out = R / 'sprites/orion' / ('' if form == 'base' else form); out.mkdir(exist_ok=True)
    for r, act in enumerate(ACT): sheet.crop((0, r * 192, 192 * len(ACT[act]), r * 192 + 192)).save(out / f'{tag}_{act}.png')
    sheet.save(out / f'{tag}_sheet.png'); sheet.save(R / f'game/assets/heroes/sprites/{tag}.png', optimize=True); print(tag, round(s0, 3))
