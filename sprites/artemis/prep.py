# เก็บภาพท่าของอาร์เทมิสก่อนประกอบชีต: เขากวางของสองจังหวะวิ่งให้เหมือนกัน และสีผมท่าโจมตีร่างปกติให้ตรงกับท่ายืน
# ใช้: py sprites/artemis/prep.py แล้ว py sprites/forms/make_nai.py artemis   อ่าน art/novelai/sprite/artemis/raw/ เขียนทับ art/novelai/sprite/artemis/
import shutil
from pathlib import Path
import numpy as np
from PIL import Image
D = Path(__file__).resolve().parents[2] / 'art/novelai/sprite/artemis'
for f in (D / 'raw').glob('*.png'): shutil.copy(f, D / f.name)
load = lambda n: np.array(Image.open(D / 'raw' / n).convert('RGBA')); save = lambda a, n: Image.fromarray(a).save(D / n)
hair = lambda a: (a[..., 0] > a[..., 1] * 1.7) & (a[..., 0] > a[..., 2] * 1.25) & (a[..., 3] > 140)
def horns(src, dst, out, p, q, low):  # ยกเขาจาก src ไปใส่ dst: p q = (กลางหัว, บนผม) ของสองภาพ, low = เลยแนวผมลงมาเท่าไร
    a, b = load(src), load(dst); dx, dy = q[0] - p[0], q[1] - p[1]; y = np.arange(832)[:, None]
    b[(y < q[1] - 3) | ((y < q[1] + low) & ~hair(b.astype(int)))] = 0; t = a.copy(); t[(y >= p[1] + low) | hair(a.astype(int))] = 0; t = np.roll(t, (dy, dx), (0, 1)); m = t[..., 3] > 0; b[m] = t[m]; save(b, out)
horns('red_run.png', 'red_run2.png', 'red_run2.png', (488, 295), (506, 298), 6)
horns('purple_run2.png', 'purple_run.png', 'purple_run.png', (516, 274), (512, 290), 0)
a = load('base_attack.png').astype(float); m = hair(a); a[..., 2][m] *= .72; a[..., 1][m] = np.minimum(255, a[..., 1][m] * 1.12 + 6); a[..., 0][m] *= .97; save(a.astype(np.uint8), 'base_attack.png')
