# ภาพใหญ่โอไรออน 3 ร่าง: ตัดพื้นขาวแบบละเอียด (ขอบเนียน แสงศรโปร่ง) จาก art/novelai/orion_<ร่าง>.png  ใช้: py sprites/orion/make_art.py  แล้วรัน sprites/forms/make_card.py ต่อ
# ใช้แทน new_cover.py/new_art.py เพราะพื้นต้นฉบับไม่ขาวสนิท  WHITE = ผ้าขาวที่ห้ามเจาะ, GLOW = บริเวณแสงศร (พิกัดภาพ 832x1216)
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import label, distance_transform_edt as edt, minimum_filter, gaussian_filter
R = Path(__file__).resolve().parents[2]; A = R / 'game/assets'; sys.path.insert(0, str(R / 'sprites/forms')); sys.argv = sys.argv[:1]
from make_forms import rays
WHITE = {'base': [[(330, 280), (480, 280), (480, 420), (330, 420)], [(480, 330), (620, 420), (600, 480), (470, 420)], [(330, 120), (520, 120), (520, 290), (330, 290)], [(200, 240), (300, 260), (250, 350), (195, 320)]],
         'purple': [[(545, 640), (640, 640), (770, 655), (750, 960), (545, 770)], [(320, 330), (450, 330), (545, 690), (440, 690), (250, 600)], [(300, 150), (460, 150), (460, 330), (300, 330)], [(460, 850), (560, 850), (690, 1216), (580, 1216)], [(190, 710), (350, 710), (350, 880), (190, 880)], [(600, 150), (735, 300), (735, 400), (700, 400), (640, 230)], [(480, 690), (590, 620), (680, 560), (690, 600), (500, 760)]],
         'red': [[(350, 290), (480, 290), (480, 440), (350, 440)], [(340, 440), (500, 440), (480, 860), (330, 860)], [(145, 700), (420, 650), (400, 860), (240, 1020), (150, 1045)], [(190, 840), (400, 840), (400, 1216), (190, 1216)]]}
BOW = [[(650, 180), (760, 180), (760, 440), (650, 440)], [(545, 510), (660, 560), (560, 660), (470, 660)]]  # ช่องโปร่งในคันธนูร่างปกติ
GLOW = {'base': [(690, 490), (832, 490), (832, 590), (690, 590)], 'purple': [(640, 470), (832, 470), (832, 610), (640, 610)], 'red': [(545, 270), (832, 270), (832, 610), (545, 610)]}
def mask(sz, ps):
    m = Image.new('L', sz); d = ImageDraw.Draw(m)
    for p in ps: d.polygon(p, fill=255)
    return np.array(m) > 0
def cut(form):
    a = np.clip(np.array(Image.open(R / f'art/novelai/orion_{form}.png').convert('RGB')).astype(float) * 255 / 250, 0, 255); H, W = a.shape[:2]; mn = a.min(-1)
    L, n = label(mn > 247); sz = np.bincount(L.ravel(), minlength=n + 1); out = set(np.unique(np.concatenate([L[0], L[-1], L[:, 0], L[:, -1]]))); w = mask((W, H), WHITE[form]); inn = np.bincount(L[w].ravel(), minlength=n + 1)
    ok = np.array([i > 0 and (i in out or (sz[i] > 25 and inn[i] < sz[i] * .5)) for i in range(n + 1)]); bg = ok[L]
    if form == 'base': bg |= mask((W, H), BOW) & (mn > 228)
    d = edt(~bg); dark = minimum_filter(mn, 7); al = np.where(bg, 0., 1.); e = (d > 0) & (d <= 3); al[e] = np.clip((255 - mn[e]) / np.maximum(255 - dark[e], 30), 0, 1)
    g = mask((W, H), [GLOW[form]]) & (a[..., 1] >= a[..., 0] - 2) & (a[..., 1] > 185) & (a[..., 1] - a[..., 2] > -2) & ((a[..., 1] - mn > 12) | (d < 25))
    D = {'base': 12, 'purple': 6, 'red': 19}[form]; t = np.clip((d - D) / 6, 0, 1); q = np.clip((255 - mn) / 255 * 1.15, 0, 1); al[g] = np.minimum(al[g], (q + (1 - q) * t)[g])  # แสงใกล้ขอบโปร่ง แกนศรยังสว่าง
    k = np.maximum(al, .04)[..., None]; c = np.clip((a - 255 * (1 - k)) / k, 0, 255); c = np.where(al[..., None] > .995, a, c); return c, al
for form in ('base', 'purple', 'red'):
    c, al = cut(form); H, W = al.shape; pre = np.dstack([c * al[..., None], al * 255])
    def fit(w, h): return np.dstack([np.array(Image.fromarray(pre[..., i].astype(np.float32), 'F').resize((w, h), Image.LANCZOS)) for i in range(4)]).clip(0, 255)
    if form == 'base':
        p = fit(684, 1000); k = np.maximum(p[..., 3:], 1) / 255; Image.fromarray(np.dstack([np.clip(p[..., :3] / k, 0, 255), p[..., 3]]).astype(np.uint8), 'RGBA').save(A / 'cover_orion.webp', quality=90, method=6)
        q = fit(560, 818); Image.fromarray((q[..., :3] + 255 - q[..., 3:]).clip(0, 255).astype(np.uint8)).save(A / 'art_orion.webp', quality=88, method=6)
    else:
        q = fit(560, 818); B = rays(560, 818, 280, 818 * .36, 818, form); Image.fromarray((q[..., :3] + B * (1 - q[..., 3:] / 255)).clip(0, 255).astype(np.uint8)).save(A / f'art_orion_{form}.webp', quality=88, method=6)
