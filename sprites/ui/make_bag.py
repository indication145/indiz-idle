# ไอคอนกระเป๋าและกล่อง SSR จาก art/novelai/ (NovelAI พื้นใส) -> game/assets/ic_bag.png, box_<ชนิด>.webp
# รัน: py sprites/ui/make_bag.py
from pathlib import Path
from PIL import Image
R = Path(__file__).resolve().parents[2]
for src, out, n in (('icon_bag', 'ic_bag.png', 96), ('box_ssr', 'box_ssr.webp', 192), ('box_pick', 'box_pick.webp', 192)):
    m = Image.open(R / f'art/novelai/{src}.png').convert('RGBA'); m = m.crop(m.getchannel('A').point(lambda v: 255 * (v > 40)).getbbox())
    m.thumbnail((n, n), Image.LANCZOS); o = Image.new('RGBA', (n, n)); o.paste(m, ((n - m.width) // 2, (n - m.height) // 2))
    o.save(R / 'game/assets' / out, **(dict(optimize=True) if out.endswith('png') else dict(quality=90, method=6)))
