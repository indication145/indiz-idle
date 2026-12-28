# เก็บภาพท่าของอาร์เทมิสก่อนประกอบชีต: ย่อความสูงเขากวางร่างแดงให้พอดีช่อง 192
# ใช้: py sprites/artemis/prep.py แล้ว py sprites/forms/make_nai.py artemis   อ่าน art/novelai/sprite/artemis/raw/ เขียน art/novelai/sprite/artemis/
import shutil
from pathlib import Path
import numpy as np
from PIL import Image
D = Path(__file__).resolve().parents[2] / 'art/novelai/sprite/artemis'
for f in (D / 'raw').glob('*.png'): shutil.copy(f, D / f.name)
def horns(n, top, k):  # top = แนวบนผม, k = เหลือความสูงเขากี่ส่วน ท่ายืนทำผ้าคลุมโปร่งให้ทึบเหมือนท่าอื่น
    a = np.array(Image.open(D / 'raw' / n).convert('RGBA')); y = np.arange(top); s = np.round(top - (top - y) / k).astype(int); a[..., 3] = np.where(a[..., 3] > 70, 255, 0) if n == 'red_idle.png' else a[..., 3]; b = a.copy(); b[:top] = np.where((s >= 0)[:, None, None], a[np.clip(s, 0, top)], 0); Image.fromarray(b).save(D / n)
for n, top in (('idle', 256), ('run', 282), ('run2', 271), ('wind', 276), ('attack', 322)): horns(f'red_{n}.png', top, .78)
