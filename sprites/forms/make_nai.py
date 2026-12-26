# ประกอบชีตฮีโร่จากภาพท่าของ NovelAI (art/novelai/sprite/<id>/<ร่าง>_<ท่า>.png ร่างละ 5 ภาพ) ใช้กับอีออส โพรทูส อตาลันตา:  py sprites/forms/make_nai.py [id ...]
# ช่องละ 192x192 เท้า y=159 แถว idle 4, run 6, attack 9  จัดแนวด้วยกลางหัว (HEAD) แล้วบิดภาพเล็กน้อยก่อนย่อเป็นพิกเซล (แบบเดียวกับ sprites/orion/make_orion.py)
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import label
R = Path(__file__).resolve().parents[2]; TALL = {'eos': 112, 'proteus': 116, 'atalanta': 114}; MID = 90
# ช่องขาวที่ถูกล้อม พิกัดภาพ 832x832
HOLES = {
    'eos': {('base', 'idle'): [(546, 297), (218, 369), (542, 405), (515, 441), (194, 648), (233, 710)], ('base', 'run'): [(155, 412), (719, 471), (181, 480), (116, 538), (337, 573), (134, 601)], ('base', 'run2'): [(182, 384), (125, 423), (720, 469), (180, 479), (347, 574)], ('base', 'wind'): [(566, 160), (515, 515), (269, 412), (182, 677), (263, 726)], ('base', 'attack'): [(564, 313), (212, 351), (558, 393), (156, 391), (227, 629)], ('purple', 'idle'): [(592, 163), (207, 466), (572, 570), (182, 685)], ('purple', 'run'): [(652, 117), (701, 124), (613, 142), (732, 163), (607, 183), (723, 205), (638, 219), (684, 227), (636, 271), (611, 380), (670, 276), (117, 546), (249, 621), (134, 616)], ('purple', 'run2'): [(685, 102), (714, 110), (660, 113), (645, 133), (731, 132), (637, 157), (713, 192), (687, 218), (637, 308), (155, 388), (611, 436), (140, 435), (117, 557), (136, 619)], ('purple', 'wind'): [(568, 207), (611, 206), (566, 288), (181, 676)], ('purple', 'attack'): [(106, 417), (109, 491)], ('red', 'idle'): [(373, 200), (336, 193), (309, 282), (607, 284), (649, 288), (592, 303), (601, 326), (570, 405), (639, 329), (601, 372), (631, 376), (571, 560), (131, 664)], ('red', 'run'): [(681, 259), (440, 287), (608, 329), (586, 343), (609, 360), (585, 427), (566, 557), (188, 516), (118, 558), (135, 616)], ('red', 'run2'): [(441, 276), (618, 266), (659, 292), (610, 301), (653, 308), (579, 438), (191, 473), (81, 599), (318, 631), (136, 618), (206, 642), (197, 679)], ('red', 'wind'): [(594, 257), (637, 262), (596, 294), (633, 298), (595, 326), (624, 329), (574, 536), (182, 602), (195, 647), (191, 685)], ('red', 'attack'): [(122, 423), (624, 431), (691, 446), (650, 467), (490, 531), (132, 615)]},
    'proteus': {('base', 'idle'): [(492, 439)], ('base', 'run'): [(380, 503)], ('purple', 'idle'): [(588, 296), (498, 512)], ('purple', 'run'): [(288, 434), (501, 526), (507, 612)], ('purple', 'run2'): [(275, 376), (504, 624)], ('purple', 'wind'): [(252, 208), (307, 258), (528, 655)], ('red', 'idle'): [(539, 331), (541, 400), (583, 357)], ('red', 'run'): [(244, 358), (182, 361), (310, 409), (208, 477)], ('red', 'run2'): [(239, 360), (191, 366)], ('red', 'wind'): [(533, 580), (561, 603), (572, 620)], ('red', 'attack'): [(253, 481)]},
    'atalanta': {('base', 'idle'): [(318, 422), (195, 429)], ('base', 'run'): [(225, 247), (115, 360)], ('base', 'run2'): [(219, 251), (114, 360)], ('base', 'attack'): [(487, 504), (576, 512), (535, 526)], ('purple', 'idle'): [(294, 322), (129, 426)], ('purple', 'run'): [(117, 359)], ('purple', 'wind'): [(362, 550)], ('purple', 'attack'): [(234, 235), (505, 506), (573, 460)], ('red', 'idle'): [(128, 348)], ('red', 'run'): [(173, 292), (381, 329), (313, 349)], ('red', 'wind'): [(293, 291), (363, 387)], ('red', 'attack'): [(326, 423), (414, 580), (446, 616)]},
}
# กลางหัว (x), บนผม (y), ขยายให้หัวเท่ากันทุกท่า
HEAD = {
    'eos': {('base', 'idle'): (419, 107, 1), ('base', 'run'): (495, 185, 1), ('base', 'run2'): (495, 190, 1), ('base', 'wind'): (406, 236, 1.16), ('base', 'attack'): (401, 147, 1.06), ('purple', 'idle'): (495, 178, 1), ('purple', 'run'): (482, 203, 1), ('purple', 'run2'): (520, 185, 1), ('purple', 'wind'): (495, 208, 1.03), ('purple', 'attack'): (457, 185, 1.03), ('red', 'idle'): (469, 185, 1), ('red', 'run'): (495, 292, 1.13), ('red', 'run2'): (482, 292, 1.13), ('red', 'wind'): (482, 299, 1.13), ('red', 'attack'): (431, 294, 1.12)},
    'proteus': {('base', 'idle'): (406, 71, 1), ('base', 'run'): (457, 38, 0.9), ('base', 'run2'): (457, 38, 0.9), ('base', 'wind'): (457, 198, 1.04), ('base', 'attack'): (406, 114, 1), ('purple', 'idle'): (419, 71, 1), ('purple', 'run'): (507, 134, 1), ('purple', 'run2'): (482, 122, 1), ('purple', 'wind'): (507, 173, 1), ('purple', 'attack'): (393, 190, 1.08), ('red', 'idle'): (393, 114, 1), ('red', 'run'): (507, 132, 1), ('red', 'run2'): (507, 132, 1), ('red', 'wind'): (507, 178, 1.06), ('red', 'attack'): (381, 190, 1.08)},
    'atalanta': {('base', 'idle'): (457, 94, 1), ('base', 'run'): (507, 127, 1), ('base', 'run2'): (507, 127, 1), ('base', 'wind'): (457, 173, 1), ('base', 'attack'): (419, 203, 1.04), ('purple', 'idle'): (431, 89, 1), ('purple', 'run'): (507, 127, 1), ('purple', 'run2'): (533, 127, 1), ('purple', 'wind'): (444, 185, 1), ('purple', 'attack'): (482, 178, 1), ('red', 'idle'): (444, 89, 1), ('red', 'run'): (533, 185, 1.08), ('red', 'run2'): (520, 185, 1.06), ('red', 'wind'): (469, 266, 1.26), ('red', 'attack'): (419, 304, 1.2)},
}
def cut(i, form, k):
    a = np.array(Image.open(R / f'art/novelai/sprite/{i}/{form}_{k}.png').convert('RGB')).astype(int); bg = np.median(a[:6].reshape(-1, 3), 0)
    p = Image.new('L', (834, 834), 255); p.paste(Image.fromarray(((abs(a - bg).max(-1) < 14) * 255).astype(np.uint8)), (1, 1)); ImageDraw.floodfill(p, (0, 0), 128)
    for x, y in HOLES[i].get((form, k), []): assert p.getpixel((x + 1, y + 1)) in (255, 128), (i, form, k, x, y); ImageDraw.floodfill(p, (x + 1, y + 1), 128)
    return np.dstack([a, np.where(np.array(p)[1:-1, 1:-1] == 128, 0, 255)]).astype(np.uint8)
def still(a, i, form):  # อตาลันตา โพรทูส: เฟรมหลังฟัน ไม่มีเสี้ยวแสง
    a = a.copy(); r, g, b = [a[..., j].astype(int) for j in range(3)]; y, x = np.mgrid[0:832, 0:832]
    if i == 'atalanta':
        L, _ = label((g > r + 14) & (g > b + 14) & (a[..., 3] > 0)); m = np.isin(L, np.unique(L[(L > 0) & ((y < 165) | ((x > 700) & (y < 300)))]))
        for _ in range(3): m |= np.roll(m, 1, 0) | np.roll(m, -1, 0) | np.roll(m, 1, 1) | np.roll(m, -1, 1)
        a[m & (g > r + 4) & (y < (475 if form == 'base' else 462)), 3] = 0
    if i == 'proteus' and form == 'base': a[(x > 555) & (r < g + 20), 3] = 0
    return a
def warp(a, lift, sway, lean, foot, top, eye):
    H, W = a.shape[:2]; y, x = np.mgrid[0:H, 0:W].astype(float); h = np.clip((foot - y) / (foot - top), 0, 1); back = np.clip((eye - 60 - x) / 240, 0, 1)
    sx = x - lean * h - sway * back * np.sin(h * 5 + 1); sy = y + lift * np.clip(h * 1.6, 0, 1) - sway * .5 * back
    return a[np.clip(sy.round().astype(int), 0, H - 1), np.clip(sx.round().astype(int), 0, W - 1)]
# (ภาพ, ยกตัว, พลิ้ว, เอน, ลอยจากพื้น)
ACT = {'idle': [('idle', 0, 0, 0, 0), ('idle', 4, 6, 0, 0), ('idle', 8, 9, 0, 0), ('idle', 4, 4, 0, 0)],
       'run': [('run', 0, 0, 0, 0), ('run', 3, 9, 4, 3), ('run', 0, 14, 6, 1), ('run2', 0, 5, 2, 0), ('run2', 4, 10, 4, 3), ('run2', 0, 14, 5, 1)],
       'attack': [('idle', 0, 0, 8, 0), ('wind', 0, 0, 6, 0), ('wind', 2, 5, -4, 0), ('wind', 4, 9, -12, 0), ('attack', 0, 16, 4, 0), ('attack', 0, 12, 8, 0), ('still', 0, 9, 6, 0), ('still', 0, 4, 2, 0), ('idle', 0, 3, 4, 0)]}
for i in sys.argv[1:] or TALL:
    for form in ('base', 'purple', 'red'):
        P = {}
        for k in ('idle', 'run', 'run2', 'wind', 'attack'):
            a = cut(i, form, k); foot = np.nonzero((a[..., 3] > 0).sum(1) > 6)[0].max(); P[k] = (a, foot, *HEAD[i][form, k])
        P['still'] = (still(P['attack'][0], i, form), *P['attack'][1:]); s0 = TALL[i] / (P['idle'][1] - P['idle'][3]); rows = []
        for act, fr in ACT.items():
            L = []
            for k, lift, sway, lean, up in fr:
                a, f, hx, t, z = P[k]; s = s0 * z; w = warp(a, lift, sway, lean, f, t, hx).astype(float); w[..., :3] *= w[..., 3:] / 255; m = round(832 * s)
                im = np.dstack([np.array(Image.fromarray(w[..., j].astype(np.float32), 'F').resize((m, m), Image.BOX)) for j in range(4)]); al = im[..., 3]
                im = Image.fromarray(np.dstack([np.clip(np.where(al[..., None] > 1, im[..., :3] * 255 / np.maximum(al[..., None], 1), 0), 0, 255), np.where(al > 110, 255, 0)]).astype(np.uint8), 'RGBA')
                q = np.array(im); lb, _ = label(q[..., 3] > 0, np.ones((3, 3))); q[(np.bincount(lb.ravel()) < 9)[lb]] = 0; im = Image.fromarray(q) if k == 'still' else im  # เศษแสงที่ค้าง
                c = Image.new('RGBA', (192, 192)); dx = MID - round(hx * s); dy = 159 - round((f + 1) * s) - up; c.paste(im, (dx, dy)); L.append(c); b = im.getbbox()
                if b[0] + dx < 0 or b[2] + dx > 192 or b[1] + dy < 0: print('ล้นช่อง', i, form, act, k, b, dx, dy)
            rows.append(L)
        sheet = Image.new('RGBA', (192 * 9, 576))
        for r, L in enumerate(rows):
            for n, c in enumerate(L): sheet.paste(c, (n * 192, r * 192))
        al = sheet.getchannel('A'); sheet = sheet.convert('RGB').quantize(160, kmeans=3, dither=0).convert('RGBA'); sheet.putalpha(al); a = np.array(sheet); a[a[..., 3] == 0] = 0; sheet = Image.fromarray(a)
        tag = i if form == 'base' else f'{i}_{form}'; out = R / 'sprites' / i / ('' if form == 'base' else form); out.mkdir(parents=True, exist_ok=True)
        for r, act in enumerate(ACT): sheet.crop((0, r * 192, 192 * len(ACT[act]), r * 192 + 192)).save(out / f'{tag}_{act}.png')
        sheet.save(out / f'{tag}_sheet.png'); sheet.save(R / f'game/assets/h_{tag}.png', optimize=True); print(tag, round(s0, 3))
