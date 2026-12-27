# ถอดพื้นรัศมีม่วง/แดงออกจากภาพใหญ่ของร่าง ให้ art_<id>_<form>.webp เป็นพื้นใส (ฉากหลังของฮีโร่คือ hbg_<id>.webp)
# clear(ภาพที่ลงพื้นรัศมีแล้ว, ต้นฉบับพื้นขาว, ร่าง): เทียบสองภาพนี้แล้วแก้สมการหาความใส ผ้าขาวจึงไม่หาย  new_art.py cut_art.py make_art.py เรียกให้เอง
import numpy as np
from PIL import Image
from scipy.ndimage import label, find_objects, binary_dilation
# ช่องขาวที่ถูกล้อมไว้ (ระหว่างปอยผม สายพิณ) ที่ต้องเจาะเพิ่ม: กรอบ (ซ้าย บน ขวา ล่าง) บนภาพ 560x818 เจาะเฉพาะก้อนขาวที่กลางก้อนอยู่ในกรอบ
GAPS = {'chandra_purple': [(0, 520, 100, 818), (400, 720, 520, 818)], 'chandra_red': [(0, 440, 120, 818), (70, 180, 130, 230), (450, 660, 540, 818)], 'circe_purple': [(400, 190, 470, 380)], 'circe_red': [(170, 60, 400, 200)],
        'hestia_purple': [(150, 140, 200, 185), (330, 180, 370, 270)], 'nyx_purple': [(360, 240, 395, 330), (390, 370, 424, 430), (60, 550, 120, 700), (450, 620, 490, 700)], 'nyx_red': [(440, 600, 540, 818)], 'pan_purple': [(400, 750, 440, 818)],
        'phana_red': [(390, 400, 560, 818), (0, 660, 130, 818)], 'selene_purple': [(390, 510, 510, 818), (120, 380, 220, 450)], 'selene_red': [(40, 430, 140, 720), (400, 520, 480, 660)], 'suriyan_purple': [(150, 90, 230, 150)], 'suriyan_red': [(410, 180, 480, 280)],
        'tharawadi_purple': [(0, 460, 120, 660), (500, 460, 560, 660)], 'tharawadi_red': [(130, 320, 180, 400), (50, 620, 90, 670), (400, 660, 480, 818)], 'thetis_purple': [(0, 110, 176, 818), (390, 180, 430, 260), (480, 440, 540, 540)], 'thetis_red': [(0, 110, 150, 700), (330, 270, 500, 520)]}
def punch(im, key):
    a = np.array(im).astype(float); mn = a[..., :3].min(-1); L, n = label((mn >= 244) & (a[..., 3] > 200)); hit = np.zeros(n + 1, bool); sz = np.bincount(L.ravel(), minlength=n + 1)
    for j, q in enumerate(find_objects(L), 1):
        y, x = (q[0].start + q[0].stop) / 2, (q[1].start + q[1].stop) / 2; hit[j] = sz[j] > 4 and any(b[0] <= x < b[2] and b[1] <= y < b[3] for b in GAPS.get(key, []))
    g = binary_dilation(hit[L], iterations=2) & (a[..., 3] > 0); al = np.where(g, np.minimum(a[..., 3] / 255, np.clip((252 - mn) / 200, 0, 1)), a[..., 3] / 255); k = np.maximum(al, .05)[..., None]
    c = np.where(g[..., None], np.clip((a[..., :3] - 255 * (1 - k)) / k, 0, 255), a[..., :3]); return Image.fromarray(np.dstack([c, al * 255]).astype(np.uint8), 'RGBA')
def clear(T, S, form):
    import sys; v, sys.argv = sys.argv, sys.argv[:1]; from make_forms import rays; sys.argv = v
    T, S = [np.asarray(q.convert('RGB') if hasattr(q, 'convert') else q).astype(float) for q in (T, S)]; H, W = T.shape[:2]
    B = rays(W, H, W / 2, H * .36, H, form); d = S * (1 - B / 255); w = np.maximum(d, 1)
    m = np.clip(((S - T) * w).sum(-1) / (w * w).sum(-1), 0, 1); m = np.where(S.max(-1) < 60, 0, m)  # 1 = พื้น 0 = ตัวละคร (สีเข้มวัดไม่ได้ = ตัวละคร)
    m = np.clip((m - .1) / .8, 0, 1); al = 1 - m * S.min(-1) / 255; al = np.where(al > .97, 1, np.where(al < .04, 0, al)); k = np.maximum(al, .05)[..., None]
    c = np.clip((S - 255 * (1 - k)) / k, 0, 255); return Image.fromarray(np.dstack([np.where(al[..., None] >= 1, S, c), al * 255]).astype(np.uint8), 'RGBA')
def source(f, W=560, H=818):  # ต้นฉบับ NovelAI ย่อเท่าภาพในเกม
    im = Image.open(f).convert('RGB'); s = max(W / im.width, H / im.height); im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS); x = (im.width - W) // 2; return im.crop((x, 0, x + W, H))
def save_clear(q, f):  # q = ภาพ 4 ช่องแบบคูณความใสแล้ว (premultiplied)
    k = np.maximum(q[..., 3:], 1) / 255; Image.fromarray(np.dstack([np.clip(q[..., :3] / k, 0, 255), q[..., 3]]).astype(np.uint8), 'RGBA').save(f, quality=88, method=6)
