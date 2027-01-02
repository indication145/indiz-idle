# ไอคอนกระเป๋าและกล่อง SSR จาก art/novelai/ (NovelAI พื้นใส) -> game/assets/ui/icons/bag.png, game/assets/items/box_<ชนิด>.webp
# รัน: py sprites/ui/make_bag.py [ชื่อไฟล์ปลายทาง ...] ไม่ใส่ชื่อ = ทุกภาพ  melt.png = ไอคอนย่อยฮีโร่ runebag.png = คลังรูน key_<rune|mat|gold>.png = กุญแจดันเจี้ยน cls_<สาย>.png = สายอาชีพ
import sys
from pathlib import Path
import numpy as np
from PIL import Image
# กล่องสุ่ม SR = กล่อง SSR ที่ย้อมทองเป็นเงิน (ใช้แสดงรางวัลฮีโร่ SR สุ่มตัว ไม่ใช่ไอเทมในกระเป๋า)
def silver(m):
    a = np.asarray(m).astype(float); r, g, b = a[..., 0], a[..., 1], a[..., 2]; k = np.clip((r - b) / 60, 0, 1)[..., None]
    y = (.3 * r + .59 * g + .11 * b)[..., None]; a[..., :3] = a[..., :3] * (1 - k) + np.clip(y * np.array([.96, 1.02, 1.16]) + 10, 0, 255) * k
    return Image.fromarray(a.astype('uint8'), 'RGBA')
# สายสนับสนุน: หุบปีกเข้าหาเหรียญ d px เหรียญจะได้ใหญ่เท่าไอคอนสายอื่นตอนย่อ (ภาพ 1024x1024 เหรียญอยู่กลางภาพ)
def tuck(m, d=70):
    a = np.asarray(m); al = a[..., 3] > 40; r = np.where(al[:, 512])[0]; cy, R = (r[0] + r[-1]) / 2, (r[-1] - r[0]) / 2 + 1; c = np.where(al[int(r[0] + R * .35)])[0]; cx = (c[0] + c[-1]) / 2
    y, x = np.mgrid[:a.shape[0], :a.shape[1]]; disc = np.hypot(x - cx, y - cy) <= R + 1; o = Image.new('RGBA', m.size)
    for cut, k in ((x > cx, d), (x < cx, -d)):
        w = a.copy(); w[disc | cut] = 0; o.alpha_composite(Image.fromarray(np.roll(w, k, 1), 'RGBA'))
    q = a.copy(); q[~disc] = 0; o.alpha_composite(Image.fromarray(q, 'RGBA')); return o
FIX = {'icon_cls_support': tuck}
R = Path(__file__).resolve().parents[2]
for src, out, n in (('icon_bag', 'ui/icons/bag.png', 96), ('icon_melt', 'ui/icons/melt.png', 96), ('icon_runebag', 'ui/icons/runebag.png', 96), *((f'icon_key_{k}', f'ui/icons/key_{k}.png', 96) for k in ('rune', 'mat', 'gold')), *((f'icon_cls_{k}', f'ui/icons/cls_{k}.png', 96) for k in ('attack', 'defense', 'hybrid', 'support')), ('box_ssr', 'items/box_ssr.webp', 192), ('box_pick', 'items/box_pick.webp', 192), ('box_ssr', 'items/box_sr.webp', 192)):
    if sys.argv[1:] and Path(out).name not in sys.argv[1:]: continue
    m = Image.open(R / f'art/novelai/{src}.png').convert('RGBA'); m = FIX.get(src, lambda v: v)(m); m = m.crop(m.getchannel('A').point(lambda v: 255 * (v > 40)).getbbox())
    m.thumbnail((n, n), Image.LANCZOS); o = Image.new('RGBA', (n, n)); o.paste(m, ((n - m.width) // 2, (n - m.height) // 2)); o = silver(o) if out == 'items/box_sr.webp' else o
    o.save(R / 'game/assets' / out, **(dict(optimize=True) if out.endswith('png') else dict(quality=90, method=6)))
