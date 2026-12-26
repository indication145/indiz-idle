# ภาพเอฟเฟกต์อัลติ: ตัดพื้นขาวจากต้นฉบับ NovelAI (art/novelai/fx/<ชื่อ>.png) ย่อเป็นพิกเซลขนาดจริงในฉาก
# ใช้: py sprites/fx/make_fx.py [ชื่อ ...]   ผลลัพธ์ game/assets/fx_<ชื่อ>.png  (ชื่อที่ลงท้าย _s = ขนาดเล็กของภาพเดียวกัน)
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import label
R = Path(__file__).resolve().parents[2]
# ความกว้างในฉาก (พิกเซล), ช่องขาวที่ถูกล้อมเล็กสุดที่ต้องเจาะ (0 = ไม่เจาะ), สัดส่วนล่างที่ค่อยๆ จาง
FX = {'axe': (170, 0, 0), 'axe_s': (54, 0, 0), 'dragon': (310, 60, 0), 'dragon_s': (180, 60, 0), 'dragon_back': (330, 60, 0), 'bear': (270, 0, .16), 'sun': (290, 120, 0)}
for n in sys.argv[1:] or FX:
    W, hole, fade = FX[n]; a = np.array(Image.open(R / f"art/novelai/fx/{n.removesuffix('_s')}.png").convert('RGB')).astype(int); h, w = a.shape[:2]
    white = a.min(-1) > 238; p = Image.new('L', (w + 2, h + 2), 255); p.paste(Image.fromarray((white * 255).astype(np.uint8)), (1, 1)); ImageDraw.floodfill(p, (0, 0), 128); al = np.array(p)[1:-1, 1:-1] != 128
    if hole:
        L, _ = label(white & al & (a.min(-1) > 249)); sz = np.bincount(L.ravel()); sz[0] = 0; sz[L[h // 2 - 20:h // 2 + 20, w // 2 - 20:w // 2 + 20]] = 0; al &= ~(sz >= hole)[L]
    L, _ = label(al, np.ones((3, 3))); sz = np.bincount(L.ravel()); al &= (sz > 40)[L]; al = al * 255.
    y, x = np.nonzero(al); y0, y1, x0, x1 = y.min(), y.max() + 1, x.min(), x.max() + 1; a = a[y0:y1, x0:x1]; al = al[y0:y1, x0:x1]
    s = (W, round(W * al.shape[0] / al.shape[1])); B = lambda m: np.array(Image.fromarray(m.astype(np.float32), 'F').resize(s, Image.BOX)); A = B(al); c = np.dstack([B(a[..., i] * al / 255) for i in range(3)]) * 255 / np.maximum(A, 1)[..., None]
    A = np.where(A > 110, 255., 0)
    if fade: A *= np.clip((s[1] - 1 - np.arange(s[1])) / (s[1] * fade), 0, 1)[:, None]
    im = Image.fromarray(np.clip(c, 0, 255).astype(np.uint8)).quantize(96, kmeans=2, dither=0).convert('RGBA'); im.putalpha(Image.fromarray(A.astype(np.uint8))); b = np.array(im); b[b[..., 3] == 0] = 0
    Image.fromarray(b).save(R / f'game/assets/fx_{n}.png', optimize=True); print(n, s)
