# ประกอบชีตฮีโร่จากภาพท่าของ NovelAI (art/novelai/sprite/<id>/<ร่าง>_<ท่า>.png ร่างละ 5 ภาพ) ใช้กับอีออส โพรทูส อตาลันตา:  py sprites/forms/make_nai.py [id ...]
# ช่องละ 192x192 เท้า y=159 แถว idle 4, run 6, attack 9  จัดแนวด้วยกลางหัว (HEAD) แล้วบิดภาพเล็กน้อยก่อนย่อเป็นพิกเซล (แบบเดียวกับ sprites/orion/make_orion.py)
import sys
IDS, sys.argv = sys.argv[1:], sys.argv[:1]
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import label
R = Path(__file__).resolve().parents[2]; TALL = {'eos': 112, 'proteus': 116, 'atalanta': 114, 'glaucus': 116, 'asteria': 112, 'tharawadi': 108, 'suriyan': 112, 'artemis': 114, 'achilles': 112, 'prometheus': 114, 'medea': 110, 'dionysus': 115, 'atlas': 116, 'hades': 116, 'phana': 108, 'theia': 112}; MID = 90
ONLY = {'tharawadi': ('red',)}  # ตัวที่ใช้ภาพ NovelAI เฉพาะบางร่าง (ร่างอื่นเป็นชีต PixelLab เดิม)
# ช่องขาวที่ถูกล้อม พิกัดภาพ 832x832
HOLES = {
    'eos': {('base', 'idle'): [], ('base', 'run'): [(155, 412), (719, 471), (181, 480), (116, 538), (337, 573), (134, 601)], ('base', 'run2'): [(182, 384), (125, 423), (720, 469), (180, 479), (347, 574)], ('base', 'wind'): [(566, 160), (515, 515), (269, 412), (182, 677), (263, 726)], ('base', 'attack'): [(564, 313), (212, 351), (558, 393), (156, 391), (227, 629)], ('purple', 'idle'): [(626, 331), (654, 311), (692, 316), (653, 348), (688, 351)], ('purple', 'run'): [(652, 117), (701, 124), (613, 142), (732, 163), (607, 183), (723, 205), (638, 219), (684, 227), (636, 271), (611, 380), (670, 276), (117, 546), (249, 621), (134, 616)], ('purple', 'run2'): [(685, 102), (714, 110), (660, 113), (645, 133), (731, 132), (637, 157), (713, 192), (687, 218), (637, 308), (155, 388), (611, 436), (140, 435), (117, 557), (136, 619)], ('purple', 'wind'): [(568, 207), (611, 206), (566, 288), (181, 676)], ('purple', 'attack'): [(106, 417), (109, 491)], ('red', 'idle'): [(416, 168), (398, 174), (382, 183), (370, 196), (642, 266), (673, 267), (611, 399), (648, 290), (688, 298), (662, 320), (682, 337), (640, 364), (673, 374), (652, 418), (623, 526), (639, 545), (171, 627)], ('red', 'run'): [(681, 259), (440, 287), (608, 329), (586, 343), (609, 360), (585, 427), (566, 557), (188, 516), (118, 558), (135, 616)], ('red', 'run2'): [(441, 276), (618, 266), (659, 292), (610, 301), (653, 308), (579, 438), (191, 473), (81, 599), (318, 631), (136, 618), (206, 642), (197, 679)], ('red', 'wind'): [(594, 257), (637, 262), (596, 294), (633, 298), (595, 326), (624, 329), (574, 536), (182, 602), (195, 647), (191, 685)], ('red', 'attack'): [(122, 423), (624, 431), (691, 446), (650, 467), (490, 531), (132, 615)]},
    'proteus': {('base', 'idle'): [(475, 495)], ('base', 'run'): [(380, 503)], ('purple', 'idle'): [(508, 473), (239, 676)], ('purple', 'run'): [(288, 434), (501, 526), (507, 612)], ('purple', 'run2'): [(275, 376), (504, 624)], ('purple', 'wind'): [(252, 208), (307, 258), (528, 655)], ('red', 'idle'): [(558, 250), (567, 282), (542, 405), (221, 603)], ('red', 'run'): [(244, 358), (182, 361), (310, 409), (208, 477)], ('red', 'run2'): [(239, 360), (191, 366)], ('red', 'wind'): [(533, 580), (561, 603), (572, 620)], ('red', 'attack'): [(253, 481)]},
    'atalanta': {('base', 'idle'): [], ('base', 'run'): [(225, 247), (115, 360)], ('base', 'run2'): [(219, 251), (114, 360)], ('base', 'attack'): [(487, 504), (576, 512), (535, 526)], ('purple', 'idle'): [(168, 359)], ('purple', 'run'): [(117, 359)], ('purple', 'wind'): [(362, 550)], ('purple', 'attack'): [(234, 235), (505, 506), (573, 460)], ('red', 'idle'): [(215, 248), (197, 358)], ('red', 'run'): [(173, 292), (381, 329), (313, 349)], ('red', 'wind'): [(293, 291), (363, 387)], ('red', 'attack'): [(326, 423), (414, 580), (446, 616)]},
}
# กลางหัว (x), บนผม (y), ขยายให้หัวเท่ากันทุกท่า
HEAD = {
    'eos': {('base', 'idle'): (419, 107, 1), ('base', 'run'): (495, 185, 1), ('base', 'run2'): (495, 190, 1), ('base', 'wind'): (406, 236, 1.16), ('base', 'attack'): (401, 147, 1.06), ('purple', 'idle'): (495, 178, 1), ('purple', 'run'): (482, 203, 1), ('purple', 'run2'): (520, 185, 1), ('purple', 'wind'): (495, 208, 1.03), ('purple', 'attack'): (457, 185, 1.03), ('red', 'idle'): (469, 185, 1), ('red', 'run'): (495, 292, 1.13), ('red', 'run2'): (482, 292, 1.13), ('red', 'wind'): (482, 299, 1.13), ('red', 'attack'): (431, 294, 1.12)},
    'proteus': {('base', 'idle'): (406, 71, 1), ('base', 'run'): (457, 38, 0.9), ('base', 'run2'): (457, 38, 0.9), ('base', 'wind'): (457, 198, 1.04), ('base', 'attack'): (406, 114, 1), ('purple', 'idle'): (419, 71, 1), ('purple', 'run'): (507, 134, 1), ('purple', 'run2'): (482, 122, 1), ('purple', 'wind'): (507, 173, 1), ('purple', 'attack'): (393, 190, 1.08), ('red', 'idle'): (393, 114, 1), ('red', 'run'): (507, 132, 1), ('red', 'run2'): (507, 132, 1), ('red', 'wind'): (507, 178, 1.06), ('red', 'attack'): (381, 190, 1.08)},
    'atalanta': {('base', 'idle'): (457, 94, 1), ('base', 'run'): (507, 127, 1), ('base', 'run2'): (507, 127, 1), ('base', 'wind'): (457, 173, 1), ('base', 'attack'): (419, 203, 1.04), ('purple', 'idle'): (431, 89, 1), ('purple', 'run'): (507, 127, 1), ('purple', 'run2'): (533, 127, 1), ('purple', 'wind'): (444, 185, 1), ('purple', 'attack'): (482, 178, 1), ('red', 'idle'): (395, 89, 1), ('red', 'run'): (533, 185, 1.08), ('red', 'run2'): (520, 185, 1.06), ('red', 'wind'): (469, 266, 1.26), ('red', 'attack'): (419, 304, 1.2)},
    'glaucus': {('base', 'idle'): (410, 125, 1), ('base', 'run'): (422, 250, 1.72), ('base', 'run2'): (471, 211, 0.92), ('base', 'wind'): (388, 233, 1.05), ('base', 'attack'): (374, 144, 1.05), ('purple', 'idle'): (430, 105, 1), ('purple', 'run'): (513, 61, 0.97), ('purple', 'run2'): (458, 222, 1.07), ('purple', 'wind'): (444, 300, 1.1), ('purple', 'attack'): (416, 180, 1), ('red', 'idle'): (444, 105, 1), ('red', 'run'): (513, 227, 1.08), ('red', 'run2'): (471, 236, 1.08), ('red', 'wind'): (513, 361, 1.05), ('red', 'attack'): (458, 153, 0.95)},
    'asteria': {('base', 'idle'): (383, 42, 1), ('base', 'run'): (399, 78, 1.05), ('base', 'run2'): (438, 89, 1), ('base', 'wind'): (383, 158, 1.12), ('base', 'attack'): (311, 44, 1), ('purple', 'idle'): (374, 83, 1), ('purple', 'run'): (471, 161, 1.05), ('purple', 'run2'): (458, 100, 1), ('purple', 'wind'): (416, 194, 1.1), ('purple', 'attack'): (402, 111, 1.03), ('red', 'idle'): (388, 166, 1), ('red', 'run'): (402, 133, 0.95), ('red', 'run2'): (402, 125, 1.02), ('red', 'wind'): (402, 250, 1.1), ('red', 'attack'): (347, 172, 1)},
    'tharawadi': {('red', 'idle'): (453, 191, 1), ('red', 'run'): (524, 254, 1.06), ('red', 'run2'): (524, 254, 1.06), ('red', 'wind'): (426, 270, 1.2), ('red', 'attack'): (426, 264, 1.33)},
    'artemis': {('base', 'idle'): (417, 220, 1), ('base', 'run'): (471, 246, 0.96), ('base', 'run2'): (480, 238, 0.95), ('base', 'wind'): (520, 240, 0.95), ('base', 'attack'): (400, 209, 0.94), ('purple', 'idle'): (417, 219, 1), ('purple', 'run'): (467, 228, 0.9), ('purple', 'run2'): (459, 239, 0.93), ('purple', 'wind'): (535, 177, 0.82), ('purple', 'attack'): (395, 200, 0.9), ('red', 'idle'): (423, 256, 1), ('red', 'run'): (449, 282, 1.05), ('red', 'run2'): (451, 271, 1.03), ('red', 'wind'): (478, 276, 1.06), ('red', 'attack'): (377, 322, 1.2)},
    'achilles': {('base', 'idle'): (435, 250, 1), ('base', 'run'): (471, 269, 1.35), ('base', 'run2'): (468, 221, 1.08), ('base', 'wind'): (338, 245, 0.88), ('base', 'attack'): (297, 219, 0.95), ('purple', 'idle'): (435, 245, 1), ('purple', 'run'): (468, 173, 0.88), ('purple', 'run2'): (468, 173, 0.88), ('purple', 'wind'): (352, 140, 0.93), ('purple', 'attack'): (309, 204, 0.92), ('red', 'idle'): (456, 276, 1), ('red', 'run'): (435, 238, 1.24), ('red', 'run2'): (428, 233, 1.2), ('red', 'wind'): (340, 185, 0.92), ('red', 'attack'): (302, 231, 1.1)},  # รัน sprites/achilles/prep.py ก่อน
    'prometheus': {('base', 'idle'): (437, 261, 1), ('base', 'run'): (454, 283, 1.1), ('base', 'run2'): (475, 280, 1.03), ('base', 'wind'): (452, 240, 0.98), ('base', 'attack'): (423, 257, 1.07), ('purple', 'idle'): (440, 223, 1), ('purple', 'run'): (509, 240, 1.15), ('purple', 'run2'): (509, 240, 1.15), ('purple', 'wind'): (499, 226, 0.9), ('purple', 'attack'): (397, 252, 0.93), ('red', 'idle'): (437, 239, 1), ('red', 'run'): (492, 232, 0.76), ('red', 'run2'): (516, 281, 1), ('red', 'wind'): (530, 250, 0.85), ('red', 'attack'): (416, 260, 1)},  # รัน sprites/achilles/prep.py prometheus ก่อน
    'medea': {('base', 'idle'): (447, 200, 1), ('base', 'run'): (504, 259, 1.12), ('base', 'run2'): (499, 254, 1.12), ('base', 'wind'): (463, 183, 0.95), ('base', 'attack'): (440, 181, 0.9), ('purple', 'idle'): (466, 202, 1), ('purple', 'run'): (503, 260, 1.25), ('purple', 'run2'): (512, 254, 1.25), ('purple', 'wind'): (437, 166, 0.9), ('purple', 'attack'): (433, 204, 0.9), ('red', 'idle'): (468, 187, 1), ('red', 'run'): (551, 208, 1.08), ('red', 'run2'): (530, 229, 1), ('red', 'wind'): (453, 141, 0.92), ('red', 'attack'): (462, 198, 1)},  # รัน sprites/achilles/prep.py medea ก่อน
    'dionysus': {('base', 'idle'): (428, 235, 1), ('base', 'run'): (490, 254, 1.09), ('base', 'run2'): (494, 247, 1.04), ('base', 'wind'): (433, 195, 0.84), ('base', 'attack'): (352, 242, 0.68), ('purple', 'idle'): (435, 190, 1), ('purple', 'run'): (506, 238, 1.2), ('purple', 'run2'): (509, 238, 1.2), ('purple', 'wind'): (416, 181, 0.9), ('purple', 'attack'): (404, 233, 0.82), ('red', 'idle'): (423, 221, 1), ('red', 'run'): (480, 271, 1.1), ('red', 'run2'): (487, 276, 1.1), ('red', 'wind'): (416, 314, 0.85), ('red', 'attack'): (392, 238, 0.7)},  # รัน sprites/achilles/prep.py dionysus ก่อน
    'atlas': {('base', 'idle'): (487, 190, 1), ('base', 'run'): (540, 254, 1), ('base', 'run2'): (535, 257, 0.9), ('base', 'wind'): (452, 463, 1.45), ('base', 'attack'): (345, 257, 1.08), ('purple', 'idle'): (452, 185, 1), ('purple', 'run'): (535, 226, 0.86), ('purple', 'run2'): (547, 233, 0.86), ('purple', 'wind'): (475, 416, 1.22), ('purple', 'attack'): (368, 238, 1), ('red', 'idle'): (452, 195, 1), ('red', 'run'): (594, 304, 0.95), ('red', 'run2'): (590, 309, 0.95), ('red', 'wind'): (494, 423, 1.08), ('red', 'attack'): (368, 197, 0.93)},  # รัน sprites/achilles/prep.py atlas ก่อน
    'hades': {('base', 'idle'): (410, 328, 1), ('base', 'run'): (320, 293, 1.3), ('base', 'run2'): (305, 290, 1.33), ('base', 'wind'): (300, 290, 1.32), ('base', 'attack'): (310, 288, 1.33), ('purple', 'idle'): (425, 308, 1), ('purple', 'run'): (415, 265, 1.16), ('purple', 'run2'): (420, 265, 1.16), ('purple', 'wind'): (315, 275, 1.2), ('purple', 'attack'): (410, 255, 1.04), ('red', 'idle'): (408, 303, 1), ('red', 'run'): (395, 273, 1.45), ('red', 'run2'): (390, 278, 1.42), ('red', 'wind'): (388, 278, 1.48), ('red', 'attack'): (355, 283, 1.38)},  # รัน sprites/achilles/prep.py hades ก่อน
    'theia': {('base', 'idle'): (430, 145, 1), ('base', 'run'): (505, 215, 1.37), ('base', 'run2'): (540, 150, 1.06), ('base', 'wind'): (470, 185, 1.14), ('base', 'attack'): (470, 175, 1.14), ('purple', 'idle'): (430, 165, 1), ('purple', 'run'): (500, 258, 1.22), ('purple', 'run2'): (500, 215, 1.07), ('purple', 'wind'): (450, 190, 1.02), ('purple', 'attack'): (440, 225, 1), ('red', 'idle'): (424, 236, 1), ('red', 'run'): (496, 292, 1.1), ('red', 'run2'): (480, 275, 1.05), ('red', 'wind'): (470, 235, .92), ('red', 'attack'): (440, 215, .9)},
    'phana': {('base', 'idle'): (400, 232, 1), ('base', 'run'): (465, 295, 1.52), ('base', 'run2'): (465, 238, 1.2), ('base', 'wind'): (405, 255, 1.3), ('base', 'attack'): (430, 250, 1.28), ('purple', 'idle'): (400, 222, 1), ('purple', 'run'): (460, 250, 1.5), ('purple', 'run2'): (460, 228, 1.24), ('purple', 'wind'): (380, 170, 0.98), ('purple', 'attack'): (445, 253, 1.54), ('red', 'idle'): (420, 231, 1), ('red', 'run'): (430, 245, 1.08), ('red', 'run2'): (415, 300, 1.35), ('red', 'wind'): (420, 277, 1.2), ('red', 'attack'): (415, 313, 1.22)},  # รัน sprites/achilles/prep.py phana แล้ว sprites/phana/prep.py ก่อน
    'suriyan': {('base', 'idle'): (330, 8, 1), ('base', 'run'): (470, 232, 1.6), ('base', 'run2'): (485, 232, 1.6), ('base', 'wind'): (590, 305, 1.27), ('base', 'attack'): (370, 262, 1.72), ('purple', 'idle'): (300, 45, 1), ('purple', 'run'): (470, 238, 1.44), ('purple', 'run2'): (490, 250, 1.44), ('purple', 'wind'): (560, 305, 1.14), ('purple', 'attack'): (365, 252, 1.44), ('red', 'idle'): (315, 105, 1), ('red', 'run'): (458, 237, 1.27), ('red', 'run2'): (468, 215, 1.21), ('red', 'wind'): (585, 325, 1.2), ('red', 'attack'): (312, 203, 1.3)},  # รัน sprites/suriyan/prep.py และ prep_red.py ก่อน (อาร์เทมิสรัน sprites/artemis/prep.py ก่อน)
}
# ภาพที่เจนแบบพื้นใส: WIPE = กรอบที่ลบทิ้ง (ตัวจิ๋วหรือเงาที่เกินมา), SPARK = ประกายที่ลบเฉพาะเฟรมหลังโจมตี, FOOT = ระดับพื้นที่ตั้งเอง (มีคลื่นหรือเศษดินต่ำกว่าเท้า)
WIPE = {('glaucus', 'base', 'run2'): (646, 638, 777, 790), ('glaucus', 'purple', 'wind'): (374, 760, 471, 832), ('glaucus', 'purple', 'attack'): (361, 0, 499, 94), ('asteria', 'red', 'attack'): (222, 801, 499, 832)}
SPARK = {('phana', 'base'): (603, 405, 832, 460), ('phana', 'purple'): (598, 420, 832, 450), ('phana', 'red'): (640, 455, 832, 522), ('asteria', 'base'): (760, 327, 821, 416), ('asteria', 'purple'): (732, 449, 821, 541), ('asteria', 'red'): (749, 383, 826, 477)}
FOOT = {('phana', 'base', 'attack'): 661, ('phana', 'red', 'run2'): 688, ('phana', 'red', 'wind'): 722, ('phana', 'red', 'attack'): 760, ('glaucus', 'base', 'attack'): 693, ('glaucus', 'purple', 'attack'): 727, ('glaucus', 'red', 'attack'): 743, ('suriyan', 'red', 'idle'): 714, ('suriyan', 'base', 'idle'): 698, ('suriyan', 'purple', 'idle'): 683}
# กลอคัสร่างแดง: ย้อมเกราะเขียวเป็นน้ำเงินตามธาตุ (ผู้ใช้กำหนด 2026-12-27) กรอบเกราะในช่อง 192: แถว > (เฟรมแรก, เฟรมสุดท้าย, ซ้าย, บน, ขวา, ล่าง) ผมและผลึกไม่โดน
ARMOR = {0: [(0, 3, 66, 88, 112, 128)], 1: [(0, 2, 58, 108, 96, 138), (3, 5, 68, 111, 110, 148)], 2: [(0, 0, 66, 88, 116, 128), (8, 8, 66, 88, 114, 128), (1, 3, 46, 110, 100, 142), (4, 7, 52, 113, 90, 133)]}
def blue(a):
    from make_forms import hsv, rgb
    h, s, v = hsv(a[..., :3].astype(float)); m = np.zeros(h.shape, bool)
    for r, L in ARMOR.items():
        for f0, f1, x0, y0, x1, y1 in L:
            for f in range(f0, f1 + 1): m[r * 192 + y0:r * 192 + y1, f * 192 + x0:f * 192 + x1] = True
    m &= (h > 135) & (h < 187) & (s > .22) & (a[..., 3] > 0); a = a.copy(); a[..., :3][m] = rgb(217., np.clip(s * 1.15 + .08, 0, .9), np.clip(v * 1.08 + .04, 0, 1))[m]; return a
def clear(a, w=None):  # พื้นใสมาแล้ว: ตัดเงาใต้เท้า (จาง) กับเศษเล็กๆ ทิ้ง
    m = a[..., 3] > 140; m[slice(w[1], w[3]) if w else slice(0), slice(w[0], w[2]) if w else slice(0)] = False; L, _ = label(m, np.ones((3, 3))); sz = np.bincount(L.ravel()); m &= (sz > 300)[L]; a = a.copy(); a[..., 3] = np.where(m, 255, 0); return a
def cut(i, form, k):
    im = Image.open(R / f'art/novelai/sprite/{i}/{form}_{k}.png')
    if im.mode == 'RGBA' and (np.array(im.getchannel('A')) < 9).mean() > .1: return clear(np.array(im), WIPE.get((i, form, k)))  # เจนแบบพื้นใส
    a = np.array(im.convert('RGB')).astype(int); bg = np.median(a[:6].reshape(-1, 3), 0)
    p = Image.new('L', (834, 834), 255); p.paste(Image.fromarray(((abs(a - bg).max(-1) < 14) * 255).astype(np.uint8)), (1, 1)); ImageDraw.floodfill(p, (0, 0), 128)
    for x, y in HOLES.get(i, {}).get((form, k), []): assert p.getpixel((x + 1, y + 1)) in (255, 128), (i, form, k, x, y); ImageDraw.floodfill(p, (x + 1, y + 1), 128)
    return np.dstack([a, np.where(np.array(p)[1:-1, 1:-1] == 128, 0, 255)]).astype(np.uint8)
def still(a, i, form):  # อตาลันตา โพรทูส: เฟรมหลังฟัน ไม่มีเสี้ยวแสง
    a = a.copy(); r, g, b = [a[..., j].astype(int) for j in range(3)]; y, x = np.mgrid[0:832, 0:832]
    if i == 'atalanta':
        L, _ = label((g > r + 14) & (g > b + 14) & (a[..., 3] > 0)); m = np.isin(L, np.unique(L[(L > 0) & ((y < 165) | ((x > 700) & (y < 300)))]))
        for _ in range(3): m |= np.roll(m, 1, 0) | np.roll(m, -1, 0) | np.roll(m, 1, 1) | np.roll(m, -1, 1)
        a[m & (g > r + 4) & (y < (475 if form == 'base' else 462)), 3] = 0
    if (i, form) in SPARK: x0, y0, x1, y1 = SPARK[i, form]; a[y0:y1, x0:x1, 3] = 0
    if (i, form) == ('phana', 'red'): a[486:499, 604:832, 3] = 0  # ก้านลูกศร
    if i == 'glaucus':  # เศษดิน เสี้ยวฟัน และคลื่น (เว้นผลึกบนสมอ)
        box = lambda *q: (x > q[0]) & (y > q[1]) & (x < q[2]) & (y < q[3]); cy = (b > r + 40) & (g > r + 30) & (g > 120)
        m = {'base': box(444, 277, 832, 832) & (r > b + 5), 'purple': box(555, 0, 832, 832) & cy & ~box(541, 532, 621, 621) & ~box(693, 555, 771, 655), 'red': (box(208, 527, 832, 832) | box(727, 416, 832, 832)) & cy & ~box(588, 588, 682, 682)}[form]
        for _ in range(2): m |= (np.roll(m, 1, 0) | np.roll(m, -1, 0) | np.roll(m, 1, 1) | np.roll(m, -1, 1)) & (g > r)
        a[m, 3] = 0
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
for i in IDS or TALL:
    for form in ONLY.get(i, ('base', 'purple', 'red')):
        P = {}
        for k in ('idle', 'run', 'run2', 'wind', 'attack'):
            a = cut(i, form, k); foot = FOOT.get((i, form, k)) or np.nonzero((a[..., 3] > 0).sum(1) > 6)[0].max(); P[k] = (a, foot, *HEAD[i][form, k])
        P['still'] = (still(P['attack'][0], i, form), *P['attack'][1:]); s0 = TALL[i] / (P['idle'][1] - P['idle'][3]) / P['idle'][4]; rows = []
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
        al = sheet.getchannel('A'); sheet = sheet.convert('RGB').quantize(160, kmeans=3, dither=0).convert('RGBA'); sheet.putalpha(al); a = np.array(sheet); a[a[..., 3] == 0] = 0; sheet = Image.fromarray(blue(a) if (i, form) == ('glaucus', 'red') else a)
        tag = i if form == 'base' else f'{i}_{form}'; out = R / 'sprites' / i / ('' if form == 'base' else form); out.mkdir(parents=True, exist_ok=True)
        for r, act in enumerate(ACT): sheet.crop((0, r * 192, 192 * len(ACT[act]), r * 192 + 192)).save(out / f'{tag}_{act}.png')
        sheet.save(out / f'{tag}_sheet.png'); sheet.save(R / f'game/assets/heroes/sprites/{tag}.png', optimize=True); print(tag, round(s0, 3))
