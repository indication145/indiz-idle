# รูปหน้าฮีโร่ขนาดเล็กสำหรับหน้าแอดมิน: game/assets/heroes/faces/<id>.webp 96x96 พื้นใส  ใช้: py sprites/ui/make_faces.py [id ...]
# ตัดจาก heroes/covers/<id>.webp ตามจุดกลางหน้าใน FACE ของ game/ui.js (สูตรเดียวกับ .pf img ใน style.css) เพิ่มฮีโร่หรือเปลี่ยนภาพใหญ่ร่างปกติต้องรันใหม่
import re, sys
from pathlib import Path
from PIL import Image
R = Path(__file__).resolve().parents[2]; A = R / 'game/assets'
face = {k: [float(n) for n in v.split(',')] for k, v in re.findall(r'(\w+): \[([\d., ]+)\]', re.search(r'const FACE = \{(.*?)\};', (R / 'game/ui.js').read_text('utf8'), re.S)[1])}
ids = sys.argv[1:] or [p.stem for p in A.glob('heroes/covers/*.webp') if not p.stem.startswith('elf_')]
for i in ids:
    im = Image.open(A / f'heroes/covers/{i}.webp').convert('RGBA'); x, y, z = (face.get(i, [.5, .28]) + [1])[:3]
    s = im.width / (1.9 * z); l, t = x * im.width - s / 2, y * 1.463 * im.width - s * .54
    im.transform((288, 288), Image.AFFINE, (s / 288, 0, l, 0, s / 288, t), Image.BICUBIC).resize((96, 96), Image.LANCZOS).save(A / f'heroes/faces/{i}.webp', quality=88)
print(len(ids), 'ภาพ')
