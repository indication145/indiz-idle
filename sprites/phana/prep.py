# แอ็กทีออน: รันหลัง py sprites/achilles/prep.py phana แล้วต่อด้วย py sprites/forms/make_nai.py phana
# ท่ายืนร่างปกติกับร่างม่วงผิวคล้ำกว่าท่าอื่น: ปรับเฉพาะสีผิวในกรอบหน้าและมือให้เท่ากัน  พิกัดภาพ 832x832
from pathlib import Path
import numpy as np
from PIL import Image
D = Path(__file__).resolve().parents[2] / 'art/novelai/sprite/phana'
SKIN = {'base_idle': ((1.15, 1.18, 1.26), [(285, 340, 530, 488)]), 'purple_idle': ((1.18, 1.3, 1.6), [(305, 365, 540, 514), (556, 440, 620, 520), (340, 595, 415, 695)])}
for k, (g, L) in SKIN.items():
    a = np.array(Image.open(D / f'{k}.png').convert('RGBA')); c = a[..., :3].astype(float); hi, lo = c.max(-1), c.min(-1); s = (hi - lo) / np.maximum(hi, 1); h = 60 * (c[..., 1] - c[..., 2]) / np.maximum(hi - lo, 1)
    y, x = np.mgrid[0:832, 0:832]; m = np.any([(x >= q[0]) & (x < q[2]) & (y >= q[1]) & (y < q[3]) for q in L], 0) & (c[..., 0] > c[..., 1]) & (c[..., 1] > c[..., 2]) & (h > 8) & (h < 42) & (s > .22) & (s < .64) & (hi > 158)
    a[..., :3][m] = np.clip(c * g, 0, (255, 236, 215))[m]; Image.fromarray(a).save(D / f'{k}.png')
