# ภาพใหญ่ 3 ร่างจากภาพ NovelAI พื้นขาว (อีออส โพรทูส อตาลันตา กลอคัส): ตัดขอบเนียน เจาะช่องขาวที่ถูกล้อมเอง แสงฟุ้งโปร่ง
# ใช้: py sprites/forms/cut_art.py [id]  อ่าน art/novelai/<id>_<ร่าง>.png ได้ heroes/covers/<id>.webp heroes/art/<id>[_<form>].webp แล้วรัน make_card.py ต่อ
# KEEP = จุดหรือกรอบในช่องขาวที่ห้ามเจาะ (ผ้า แสง ฟองคลื่น), SMALL = กรอบที่เจาะช่องเล็กด้วย (ช่องระหว่างปอยผม), GLOW = กรอบแสงฟุ้งที่ให้โปร่ง  พิกัดภาพ 832x1216
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import label, distance_transform_edt as edt, minimum_filter
R = Path(__file__).resolve().parents[2]; A = R / 'game/assets'; ids = sys.argv[1:] or ['eos', 'proteus', 'atalanta', 'glaucus', 'tharawadi', 'artemis', 'achilles', 'prometheus', 'medea', 'dionysus', 'atlas', 'hades', 'phana', 'theia', 'heracles']; sys.argv = sys.argv[:1]
from clear_art import save_clear
KEEP = {('heracles', 'red'): [(300, 320, 335, 372)], ('theia', 'purple'): [(405, 330, 482, 395), (420, 622, 500, 675)], ('hades', 'base'): [(100, 140, 150, 210)], ('hades', 'purple'): [(613, 95, 645, 127), (783, 222, 815, 254), (147, 393, 179, 425), (26, 682, 58, 714), (705, 1061, 737, 1093)], ('hades', 'red'): [(185, 325, 320, 410), (575, 340, 640, 400)],  # ไส้เปลววิญญาณ ฟันหมาป่า
        ('dionysus', 'base'): [(395, 90, 490, 185)], ('dionysus', 'purple'): [(195, 165, 275, 335), (410, 105, 482, 215)], ('dionysus', 'red'): [(425, 105, 525, 200), (70, 460, 240, 690)], ('eos', 'purple'): [(626, 96), (628, 118)], ('eos', 'red'): [(228, 233), (766, 832), (723, 827), (330, 195, 560, 400), (225, 440, 335, 492), (552, 425, 612, 482)], 
        ('atalanta', 'purple'): [(440, 62), (495, 425)], ('atalanta', 'red'): [(150, 583), (89, 613), (727, 631), (478, 655), (623, 748), (629, 896), (200, 90, 760, 460)]}
SMALL = {('heracles', 'base'): [(150, 40, 400, 420), (560, 870, 832, 1040), (690, 820, 760, 880)], ('heracles', 'purple'): [(440, 980, 700, 1110)], ('theia', 'base'): [(300, 0, 545, 130)], ('theia', 'purple'): [(270, 0, 560, 128), (270, 128, 345, 250), (495, 128, 560, 250)], ('theia', 'red'): [(240, 0, 560, 160)], ('dionysus', 'base'): [(330, 60, 560, 210), (0, 180, 832, 760)], ('dionysus', 'purple'): [(0, 0, 832, 1216)], ('dionysus', 'red'): [(0, 0, 832, 1216)], ('prometheus', 'red'): [(0, 60, 330, 1000), (720, 150, 832, 380)], ('artemis', 'base'): [(300, 0, 560, 122)], ('artemis', 'purple'): [(280, 0, 570, 95)], ('artemis', 'red'): [(260, 0, 600, 142)], ('eos', 'base'): [(60, 420, 320, 660), (520, 420, 820, 660)], ('eos', 'purple'): [(130, 260, 350, 800), (590, 440, 720, 740)], ('atalanta', 'base'): [(100, 30, 400, 260)], ('atalanta', 'purple'): [(120, 30, 420, 340)]}
GLOW = {('eos', 'base'): [(30, 165, 255, 400)], ('atalanta', 'red'): [(0, 560, 300, 900), (540, 590, 832, 960)]}
# ONLY = เจาะเฉพาะช่องขาวที่จุดเหล่านี้ (ใช้แทน KEEP กับตัวที่มีผ้าขาว ฟองคลื่น หรือประกายเยอะ)
WHITE = {('tharawadi', 'red'): 241}  # ระดับสีที่ถือเป็นพื้นขาว (ภาพนี้พื้นมีคราบครีมจางๆ)
HAZE = {('prometheus', 'purple'): (84, 18, 218, 200, 212), ('medea', 'base'): (8, 125, 300, 290, 205, 1), ('medea', 'purple'): (2, 120, 296, 320, 200, 1), ('medea', 'red'): (560, 115, 830, 420, 205, 1)}  # กรอบเปลวไฟที่มีแสงขาวฟุ้งรอบ: พื้นหลัง = ส่วนที่สว่างเกินค่าท้ายและต่อถึงขอบกรอบ ไส้ไฟสีขาวไม่โดน (ค่าที่ 6 = 1: เจาะช่องขาวที่ถูกล้อมด้วยตามปกติ)
VIOLET = {('dionysus', 'base'): 95, ('dionysus', 'purple'): 95, ('hades', 'base'): 95, ('hades', 'purple'): 95, ('hades', 'red'): 95}  # แสงม่วงฟุ้งรอบสายน้ำ (ต่อถึงพื้นหลัง): โปร่งตามความซีด ค่า = ห่างจากขาวเท่าไรจึงทึบ
GREEN = {('phana', 'red'): [(180, 20, 612, 240), (636, 0, 832, 250), (600, 480, 740, 600), (0, 640, 130, 892), (572, 455, 616, 520)]}  # กรอบแสงเขียวฟุ้งรอบผลึก (ต่อถึงพื้นหลัง) ให้โปร่งตามความซีด
# SOFT = กรอบแสงขาวฟุ้งรอบผลึกใสและไฟ (ธีอา): ส่วนสีซีดที่ต่อถึงพื้นหลังโปร่งตามความซีด ไม่มีขอบขาว (ผมกับทองไม่โดน ค่าที่ 5 = 1: แสงส้มรอบไฟโปร่งด้วย)
SOFT = {('heracles', 'red'): [(700, 690, 832, 905)], ('theia', 'base'): [(140, 235, 265, 325), (110, 335, 192, 425), (50, 460, 104, 520), (530, 135, 790, 335), (650, 345, 740, 425), (725, 475, 790, 525)],
        ('theia', 'purple'): [(70, 70, 285, 335), (70, 320, 232, 425), (540, 60, 790, 385), (590, 380, 690, 450)], ('theia', 'red'): [(40, 30, 322, 425), (20, 430, 262, 745, 1), (512, 0, 815, 430), (572, 430, 815, 775, 1)]}
FACET = {('phana', 'red'): [[(794, 40), (794, 54), (786, 89), (763, 127), (752, 116), (771, 66)], [(725, 58), (733, 89), (727, 105), (717, 89)]]}  # หน้าผลึกสีซีดที่ห้ามโปร่ง (รูปหลายเหลี่ยม)
SOLID = {('phana', 'red'): [(700, 188, 495, 290), (185, 720, 372, 362)], ('tharawadi', 'red'): [(199, 373, 253, 473), (274, 511, 293, 547)]}  # เส้นที่ห้ามโปร่ง (ด้ามตรีศูลสีเงินขาว)
ONLY = {('theia', 'red'): [(593, 108), (293, 133), (153, 148), (433, 148), (183, 178), (603, 178), (338, 308), (278, 348), (658, 483), (183, 503), (623, 533)],
        ('phana', 'red'): [(686, 173), (259, 196), (301, 191), (321, 197), (323, 266), (317, 277), (297, 272), (621, 321), (656, 354), (667, 400), (686, 469), (667, 512), (537, 553)],
        ('atlas', 'base'): [(204, 33), (272, 49), (134, 64), (81, 116), (120, 132), (156, 233), (168, 282)], ('atlas', 'purple'): [(692, 23), (634, 36), (755, 92), (553, 135), (788, 173), (563, 207), (724, 227), (685, 244), (597, 259)],
        ('atlas', 'red'): [(150, 56), (193, 62), (218, 80), (234, 92), (273, 124), (275, 165), (215, 300), (100, 304), (126, 459), (183, 514), (496, 516), (175, 542)],
        ('glaucus', 'base'): [(494, 100), (554, 254), (161, 390), (69, 630), (413, 831), (249, 545), (202, 565), (244, 566)],
        ('glaucus', 'purple'): [(456, 402), (488, 417), (463, 464), (502, 501), (717, 737), (705, 784), (566, 798), (636, 847), (705, 837), (723, 890), (617, 919), (640, 933)], ('glaucus', 'red'): [(367, 387), (182, 1062)],
        ('tharawadi', 'red'): [(402, 115), (460, 121), (482, 119), (468, 146), (498, 134), (407, 143), (505, 146), (509, 192), (335, 227), (116, 254), (184, 290), (174, 294), (169, 272), (124, 296), (144, 312), (137, 321), (677, 335), (747, 361), (757, 430), (797, 441), (637, 482), (752, 487), (247, 518), (244, 460), (326, 493), (315, 437), (294, 419), (634, 606), (580, 667), (689, 749), (597, 966), (636, 366), (563, 508), (731, 460), (795, 462), (305, 492)],
        ('proteus', 'base'): [(201, 577), (348, 745), (576, 277)], ('proteus', 'purple'): [(463, 428), (321, 766)], ('artemis', 'base'): [(557, 537), (466, 1007), (549, 459), (524, 230)],
        ('artemis', 'purple'): [(134, 721), (707, 708), (537, 96), (312, 107), (358, 420), (418, 1037), (335, 534)],
        ('artemis', 'red'): [(536, 49), (319, 54), (553, 159), (305, 163), (296, 140), (492, 168), (354, 251), (213, 609), (361, 461), (479, 453)],
        ('achilles', 'base'): [(441, 449), (389, 572), (164, 653)], ('achilles', 'purple'): [(213, 514), (307, 622)], ('achilles', 'red'): [(375, 230), (490, 429), (228, 662), (178, 687), (203, 670), (610, 703)],
        ('proteus', 'red'): [(222, 108), (447, 208), (535, 265), (598, 346)]}
HAND = {('theia', 'red'): [[(630, 359), (638, 348), (642, 346), (647, 352), (650, 361), (649, 371), (646, 376), (636, 363)], [(646, 378), (653, 375), (657, 363), (664, 355), (661, 373), (658, 380), (646, 387)]]}  # นิ้วซีดในแสงฟุ้ง: ทึบเสมอ และเติมสีผิว
def cut(i, form):
    a = np.clip(np.array(Image.open(R / f'art/novelai/{i}_{form}.png').convert('RGB')).astype(float) * 255 / WHITE.get((i, form), 250), 0, 255); H, W = a.shape[:2]; mn = a.min(-1); y, x = np.mgrid[0:H, 0:W]
    box = lambda l: np.any([(x >= q[0]) & (x < q[2]) & (y >= q[1]) & (y < q[3]) for q in l], 0) if l else np.zeros((H, W), bool)
    L, n = label(mn > 250); sz = np.bincount(L.ravel(), minlength=n + 1); out = set(np.unique(np.concatenate([L[0], L[-1], L[:, 0], L[:, -1]]))); sm = np.bincount(L[box(SMALL.get((i, form)))].ravel(), minlength=n + 1) > 0
    keep = {k for p in KEEP.get((i, form), []) for k in np.unique(L[max(0, p[1] - 6):p[1] + 7, max(0, p[0] - 6):p[0] + 7] if len(p) < 4 else L[p[1]:p[3], p[0]:p[2]])} - out
    ok = np.array([j > 0 and (j in out or (j not in keep and (sz[j] > 118 or (sm[j] and sz[j] > 14)))) for j in range(n + 1)]); bg = ok[L]
    if (i, form) in ONLY: bg = np.isin(L, [k for k in out | {L[q[1], q[0]] for q in ONLY[i, form]} | set(np.nonzero(sm & (sz > 14))[0]) if k])
    if i == 'artemis': P, m = label(~bg, np.ones((3, 3))); bg |= (np.bincount(P.ravel()) < (90 if form == 'red' else 30))[P]  # เศษฝุ่นรอบเขา
    if (i, form) in HAZE: x0, y0, x1, y1, z, *more = HAZE[i, form]; Q, _ = label(mn[y0:y1, x0:x1] > z); bg[y0:y1, x0:x1] = np.isin(Q, np.setdiff1d(np.concatenate([Q[0], Q[:, 0], Q[:, -1]]), 0)) | (bg[y0:y1, x0:x1] & bool(more))
    s = Image.new('L', (W, H)); [ImageDraw.Draw(s).line(q, 255, 5 if i == 'phana' else 9) for q in SOLID.get((i, form), [])]; bg &= np.array(s) == 0
    d = edt(~bg); dark = minimum_filter(mn, 7); al = np.where(bg, 0., 1.); e = (d > 0) & (d <= 3); al[e] = np.clip((255 - mn[e]) / np.maximum(255 - dark[e], 30), 0, 1)
    g = box(GLOW.get((i, form))) & (mn > 120) & (a[..., 0] + 3 >= a[..., 2]) if i == 'eos' else box(GLOW.get((i, form))) & (mn > 150) & (a[..., 1] > a[..., 0] + 6)
    t = np.clip((d - 26) / 14, 0, 1); q = np.clip((255 - mn) / 255 * 1.5, 0, 1); al[g] = np.minimum(al[g], (q + (1 - q) * t)[g])  # แสงใกล้ขอบโปร่ง แกนยังสว่าง
    if (i, form) in VIOLET:
        r_, g_, b_ = a[..., 0], a[..., 1], a[..., 2]; hue = (r_ - g_ >= 2) & (b_ - g_ >= 3) & (b_ >= r_ - 4) & (mn > 120); Q, _ = label(hue | bg, np.ones((3, 3))); vi = hue & np.isin(Q, np.setdiff1d(np.unique(Q[bg]), 0)); al[vi] = np.clip((255 - mn[vi]) / VIOLET[i, form], 0, 1)
        lo = (mn > 215) & ~vi & (edt(~(vi & (al < .6))) < 4) & (d < 60) & (a.max(-1) - mn < 14); al[lo] = np.clip((255 - mn[lo]) / VIOLET[i, form], 0, 1)  # เศษขาวในแสง
    if (i, form) in GREEN: f = Image.new('L', (W, H)); [ImageDraw.Draw(f).polygon(q, 255) for q in FACET[i, form]]; hue = box(GREEN[i, form]) & (((a[..., 1] >= a[..., 0]) & (a[..., 1] >= a[..., 2]) & (mn > 172)) | (mn > 222)) & ~(np.array(f) > 0); Q, _ = label(hue | bg, np.ones((3, 3))); gr = hue & np.isin(Q, np.setdiff1d(np.append(np.unique(Q[bg]), [Q[111, 272], Q[156, 254]]), 0)); al[gr] = np.clip((255 - mn[gr]) / 125, 0, 1)
    if (i, form) in SOFT: m = box(SOFT[i, form]) & (mn > 150) & ((a[..., 0] - a[..., 2] < 30) | box([q for q in SOFT[i, form] if len(q) > 4])); Q, _ = label(m | bg, np.ones((3, 3))); m &= np.isin(Q, np.setdiff1d(np.unique(Q[bg]), 0)); al[m] = np.clip((255 - mn[m]) / 105, 0, 1)
    if i == 'theia' and form != 'base': Q, _ = label((mn > 225) & ((x < 14) | (x > W - 15))); al[np.isin(Q, np.setdiff1d(np.unique(np.r_[Q[:, 0], Q[:, -1]]), 0))] = 0  # เศษขาวระหว่างเปลวไฟที่ชิดขอบภาพ
    if (i, form) in HAND: f = Image.new('L', (W, H)); [ImageDraw.Draw(f).polygon(q, 255) for q in HAND[i, form]]; m = np.array(f) > 0; a[m] = a[m] * (1, .93, .87); al[m] = 1
    k = np.maximum(al, .04)[..., None]; c = np.clip((a - 255 * (1 - k)) / k, 0, 255); return np.where(al[..., None] > .995, a, c), al
if __name__ == '__main__':
    for i in ids:
        for form in ('red',) if i in ('tharawadi', 'phana') else ('base', 'purple', 'red'):  # แอมฟิไทรต์กับแอ็กทีออนใช้ไฟล์นี้เฉพาะร่างแดง
            c, al = cut(i, form); pre = np.dstack([c * al[..., None], al * 255]); fit = lambda w, h: np.dstack([np.array(Image.fromarray(pre[..., j].astype(np.float32), 'F').resize((w, h), Image.LANCZOS)) for j in range(4)]).clip(0, 255)
            q = fit(560, 818)
            if form == 'base': Image.fromarray((q[..., :3] + 255 - q[..., 3:]).clip(0, 255).astype(np.uint8)).save(A / f'heroes/art/{i}.webp', quality=88, method=6)
            else: save_clear(q, A / f'heroes/art/{i}_{form}.webp')
            if form == 'base': p = fit(684, 1000); k = np.maximum(p[..., 3:], 1) / 255; Image.fromarray(np.dstack([np.clip(p[..., :3] / k, 0, 255), p[..., 3]]).astype(np.uint8), 'RGBA').save(A / f'heroes/covers/{i}.webp', quality=90, method=6)
