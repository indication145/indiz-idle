# ประกอบชีตเซอร์ซีจากภาพท่าของ NovelAI (art/novelai/sprite/circe/<ร่าง>_<ท่า>.png ร่างละ 5 ภาพ):  py sprites/circe/make_circe.py
# ช่องละ 192x192 เท้า y=159 แถว idle 4, run 6, attack 9  จัดแนวด้วยตาสีเขียว แล้วบิดภาพเล็กน้อย (หายใจ ผมพลิ้ว) ก่อนย่อเป็นพิกเซล
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import label
R = Path(__file__).resolve().parents[2]; SRC = R / 'art/novelai/sprite/circe'; TALL = 128; EYE = 100
def cut(f, tol=14):  # ลบพื้น: จากขอบภาพ และช่องที่ถูกล้อม (สีเดียวกับพื้นและเรียบสนิท ผ้าขาวมีเงาจึงไม่โดน)
    im = Image.open(f).convert('RGB'); a = np.array(im).astype(int); bg = np.median(np.concatenate([a[:6].reshape(-1, 3), a[-6:].reshape(-1, 3)]), 0)
    near = (abs(a - bg).max(-1) < tol); m = Image.fromarray((near * 255).astype(np.uint8)); p = Image.new('L', (im.width + 2, im.height + 2), 255); p.paste(m, (1, 1)); ImageDraw.floodfill(p, (0, 0), 128)
    q = np.array(p)[1:-1, 1:-1]; return np.dstack([a, np.where(q == 128, 0, 255)]).astype(np.uint8)
def holes(a, pts):  # จุดในช่องว่างที่ถูกล้อม (ภาพต้นฉบับ 832x832)
    for x, y in pts:
        c = a[y, x, :3].astype(int); p = Image.fromarray(((abs(a[..., :3].astype(int) - c).max(-1) < 14) * 255).astype(np.uint8)).copy(); assert p.getpixel((x, y)) == 255; ImageDraw.floodfill(p, (x, y), 128); a[np.array(p) == 128, 3] = 0
    return a
HOLES = {  # ร่างอเวคไม่มีผ้าขาว เจาะช่องขาวเองทั้งหมด (ดู auto) เว้นตาขาว
    ('base', 'idle'): [(539, 251), (613, 283), (552, 255), (592, 265), (545, 280), (573, 294), (633, 278), (627, 301), (589, 310), (532, 364)],
    ('base', 'run'): [(173,383),(136,427),(153,494),(222,540),(724,421),(712,430),(743,458),(742,488),(725,513),(715,528),(665,428),(663,454),(640,496)],
    ('base', 'run2'): [(173,387),(148,426),(161,493),(223,538),(294,542)], ('base', 'wind'): [(611,346),(658,254),(731,320),(747,292),(188,673)], ('base', 'attack'): [(162,389),(126,435),(61,519),(748,293)],
    ('purple', 'idle'): [(553, 363), (560, 404), (533, 429), (594, 423)], ('purple', 'run'): [(204,482),(669,421),(648,432),(632,465),(725,474),(684,539)],
    ('purple', 'run2'): [(138,605),(645,540),(706,450),(619,488),(740,519),(686,542),(647,461),(739,471)], ('purple', 'wind'): [(545,344),(580,368)], ('purple', 'attack'): [(705,305),(660,316),(725,331),(743,360),(635,357),(695,399)]}
TOL = {('purple', 'wind'): 34}  # แสงฟุ้งรอบคทา
def auto(a, eye, ey):
    L, n = label((a[..., :3].min(-1) > 244) & (a[..., 3] > 0)); sz = np.bincount(L.ravel())
    for i in range(1, n + 1):
        if sz[i] < 150: continue
        y, x = np.nonzero(L == i)
        if abs(x.mean() - eye) > 90 or abs(y.mean() - ey) > 60: a[L == i, 3] = 0
    return a
def warp(a, lift, sway, lean, foot, top, eye):  # lift ยกตัวบน, sway ผมและชายผ้าด้านหลังพลิ้ว, lean เอนตัว (พิกเซลของภาพต้นฉบับ)
    H, W = a.shape[:2]; y, x = np.mgrid[0:H, 0:W].astype(float); h = np.clip((foot - y) / (foot - top), 0, 1); back = np.clip((eye - 40 - x) / 260, 0, 1)
    sx = x - lean * h - sway * back * np.sin(h * 5 + 1) ; sy = y + lift * np.clip(h * 1.6, 0, 1) - sway * .5 * back
    sx = np.clip(sx.round().astype(int), 0, W - 1); sy = np.clip(sy.round().astype(int), 0, H - 1); return a[sy, sx]
def flare(d, x, y, r, col):
    for w, k, c in ((r, 1, col[0]), (1, r, col[0]), (r // 2, 2, col[1]), (2, r // 2, col[1])): d.rectangle((x - w, y - k + 1, x + w, y + k - 1), fill=c)
FL = {'base': ((255, 90, 70, 255), (255, 240, 200, 255)), 'purple': ((190, 110, 255, 255), (245, 230, 255, 255)), 'red': ((255, 140, 40, 255), (255, 245, 190, 255))}
# (ภาพ, ยกตัว, พลิ้ว, เอน, ลอยจากพื้น, ขนาดประกาย)
ACT = {'idle': [('idle', 0, 0, 0, 0, 0), ('idle', 4, 6, 0, 0, 0), ('idle', 8, 9, 0, 0, 0), ('idle', 4, 4, 0, 0, 0)],
       'run': [('run', 0, 0, 0, 0, 0), ('run', 3, 9, 4, 3, 0), ('run', 0, 14, 6, 1, 0), ('run2', 0, 5, 2, 0, 0), ('run2', 4, 10, 4, 3, 0), ('run2', 0, 14, 5, 1, 0)],
       'attack': [('idle', 0, 0, -10, 0, 0), ('wind', 0, 0, -8, 0, 0), ('wind', 3, 6, -18, 0, 4), ('wind', 5, 10, -24, 0, 7), ('attack', 0, 18, 26, 0, 13), ('attack', 0, 14, 20, 0, 9), ('attack', 0, 9, 12, 0, 5), ('attack', 0, 4, 4, 0, 0), ('idle', 0, 3, 4, 0, 0)]}
for form in ('base', 'purple', 'red'):
    P = {}
    for k in ('idle', 'run', 'run2', 'wind', 'attack'):
        a = holes(cut(SRC / f'{form}_{k}.png', TOL.get((form, k), 14)), HOLES.get((form, k), [])); r, g, b, o = [a[..., i].astype(int) for i in range(4)]; ys = np.nonzero((o > 0).sum(1) > 6)[0]
        e = (g > r + 35) & (g > b + 10) & (g > 60) & (o > 0); ey, cy = np.nonzero(e); a = auto(a, np.median(cy), np.median(ey)) if form == 'red' else a; P[k] = (a, ys.min(), ys.max(), int(np.median(cy)))
        c = {'base': (r > 185) & (g < 95) & (b < 100), 'purple': (b > 170) & (r > 100) & (g < 130), 'red': (r > 240) & (g > 150) & (b < 120)}[form] & (o > 0); c[:, :P[k][3] + 90] = 0; c[int(ys.max() * .72):] = 0; q = np.nonzero(c); P[k] += ((int(np.median(q[1])), int(np.median(q[0]))) if len(q[0]) else None,)
    _, top, foot, _, _ = P['idle']; s = TALL / (foot - top); rows = []
    for act, fr in ACT.items():
        L = []
        for k, lift, sway, lean, up, fl in fr:
            a, t, f, eye, cr = P[k]; w = warp(a, lift, sway, lean, f, t, eye).astype(float); w[..., :3] *= w[..., 3:] / 255
            n = round(832 * s); im = np.dstack([np.array(Image.fromarray(w[..., i].astype(np.float32), 'F').resize((n, n), Image.BOX)) for i in range(4)]); al = im[..., 3]
            rgb = np.where(al[..., None] > 1, im[..., :3] * 255 / np.maximum(al[..., None], 1), 0); im = Image.fromarray(np.dstack([np.clip(rgb, 0, 255), np.where(al > 118, 255, 0)]).astype(np.uint8), 'RGBA')
            c = Image.new('RGBA', (192, 192)); dx = EYE - round(eye * s); dy = 159 - round((f + 1) * s) - up; c.paste(im, (dx, dy)); L.append((c, cr and (round((cr[0] + lean) * s) + dx, round(cr[1] * s) + dy), fl))
            box = im.getbbox()
            if box[0] + dx < 0 or box[2] + dx > 192 or box[1] + dy < 0: print('ล้นช่อง', form, act, k, box, dx, dy)
        rows.append(L)
    sheet = Image.new('RGBA', (192 * 9, 576))
    for r, L in enumerate(rows):
        for i, (c, _, _) in enumerate(L): sheet.paste(c, (i * 192, r * 192))
    al = sheet.getchannel('A'); sheet = sheet.convert('RGB').quantize(160, kmeans=3, dither=0).convert('RGB').convert('RGBA'); sheet.putalpha(al)  # จานสีเดียวกันทั้งชีต
    a = np.array(sheet); a[a[..., 3] == 0] = 0; sheet = Image.fromarray(a)
    for r, L in enumerate(rows):
        for i, (_, p, fl) in enumerate(L):
            if fl and p:
                c = sheet.crop((i * 192, r * 192, i * 192 + 192, r * 192 + 192)); flare(ImageDraw.Draw(c), *p, fl, FL[form]); sheet.paste(c, (i * 192, r * 192))
    tag = 'circe' if form == 'base' else f'circe_{form}'; out = R / 'sprites/circe' / ('' if form == 'base' else form)
    for r, act in enumerate(ACT): sheet.crop((0, r * 192, 192 * len(ACT[act]), r * 192 + 192)).save(out / f'{tag}_{act}.png')
    sheet.save(out / f'{tag}_sheet.png'); sheet.save(R / f'game/assets/heroes/sprites/{tag}.png', optimize=True); print(tag, round(s, 3), {k: v[1:] for k, v in P.items()})
