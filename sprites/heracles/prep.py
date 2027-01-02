# เฮราคลีสร่างปกติ: ผมในท่าวิ่ง 2 ออกส้มกว่าท่าอื่น ปรับให้เป็นสีทองเท่ากัน  รันหลัง sprites/achilles/prep.py heracles ก่อน make_nai.py heracles:  python3 sprites/heracles/prep.py
from pathlib import Path
import numpy as np
from PIL import Image
P = Path(__file__).resolve().parents[2] / 'art/novelai/sprite/heracles/base_run2.png'; a = np.array(Image.open(P).convert('RGBA')); h = np.array(Image.fromarray(a[..., :3]).convert('HSV')).astype(int)
m = (h[..., 0] >= 15) & (h[..., 0] <= 32) & (h[..., 1] > 150) & (h[..., 2] > 130); h[..., 0][m] += 6; h[..., 1][m] = h[..., 1][m] * .84  # ผิวสีจางกว่านี้ จึงไม่โดน
a[..., :3] = np.array(Image.fromarray(h.clip(0, 255).astype(np.uint8), 'HSV').convert('RGB')); Image.fromarray(a).save(P); print('ปรับสี', int(m.sum()))
