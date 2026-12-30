# ไอคอนกระเป๋าและกล่อง SSR จาก art/novelai/ (NovelAI พื้นใส) -> game/assets/ic_bag.png, box_<ชนิด>.webp
# รัน: py sprites/ui/make_bag.py [ชื่อไฟล์ปลายทาง ...] ไม่ใส่ชื่อ = ทุกภาพ  ic_melt = ไอคอนย่อยฮีโร่ ic_runebag = คลังรูน ic_key_<rune|mat|gold> = กุญแจดันเจี้ยน
import sys
from pathlib import Path
import numpy as np
from PIL import Image
# กล่องสุ่ม SR = กล่อง SSR ที่ย้อมทองเป็นเงิน (ใช้แสดงรางวัลฮีโร่ SR สุ่มตัว ไม่ใช่ไอเทมในกระเป๋า)
def silver(m):
    a = np.asarray(m).astype(float); r, g, b = a[..., 0], a[..., 1], a[..., 2]; k = np.clip((r - b) / 60, 0, 1)[..., None]
    y = (.3 * r + .59 * g + .11 * b)[..., None]; a[..., :3] = a[..., :3] * (1 - k) + np.clip(y * np.array([.96, 1.02, 1.16]) + 10, 0, 255) * k
    return Image.fromarray(a.astype('uint8'), 'RGBA')
R = Path(__file__).resolve().parents[2]
for src, out, n in (('icon_bag', 'ic_bag.png', 96), ('icon_melt', 'ic_melt.png', 96), ('icon_runebag', 'ic_runebag.png', 96), *((f'icon_key_{k}', f'ic_key_{k}.png', 96) for k in ('rune', 'mat', 'gold')), ('box_ssr', 'box_ssr.webp', 192), ('box_pick', 'box_pick.webp', 192), ('box_ssr', 'box_sr.webp', 192)):
    if sys.argv[1:] and out not in sys.argv[1:]: continue
    m = Image.open(R / f'art/novelai/{src}.png').convert('RGBA'); m = m.crop(m.getchannel('A').point(lambda v: 255 * (v > 40)).getbbox())
    m.thumbnail((n, n), Image.LANCZOS); o = Image.new('RGBA', (n, n)); o.paste(m, ((n - m.width) // 2, (n - m.height) // 2)); o = silver(o) if out == 'box_sr.webp' else o
    o.save(R / 'game/assets' / out, **(dict(optimize=True) if out.endswith('png') else dict(quality=90, method=6)))
