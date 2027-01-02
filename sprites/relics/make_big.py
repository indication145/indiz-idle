# ภาพใหญ่ของสมบัติในแผงล่างของหน้าสมบัติ: ตัดขอบว่างจากต้นฉบับ NovelAI พื้นใส (art/novelai/relic/<id>.png) แล้วย่อ
# ฉากหลังของแต่ละชิ้น: art/novelai/relic/bg/<id>.png > game/assets/items/relics/<id>_bg.webp
# ใช้: py sprites/relics/make_big.py [id ...]   ผลลัพธ์ game/assets/items/relics/<id>_big.webp
import sys
from pathlib import Path
import numpy as np
from PIL import Image
R = Path(__file__).resolve().parents[2]; SRC = R / 'art/novelai/relic'
for p in [SRC / f'{n}.png' for n in sys.argv[1:]] or sorted(SRC.glob('*.png')):
    im = Image.open(p); assert im.mode == 'RGBA' and (np.array(im.getchannel('A')) < 9).mean() > .1, f'{p.name} ต้องเป็นพื้นใส'
    im = im.crop(im.getchannel('A').point(lambda a: 255 * (a > 24)).getbbox()); im.thumbnail((460, 460), Image.LANCZOS)
    o = R / f'game/assets/items/relics/{p.stem}_big.webp'; im.save(o, quality=88, method=6); print(p.stem, im.size, o.stat().st_size // 1024, 'KB')
for p in [SRC / f'bg/{n}.png' for n in sys.argv[1:]] or sorted((SRC / 'bg').glob('*.png')):
    o = R / f'game/assets/items/relics/{p.stem}_bg.webp'; Image.open(p).convert('RGB').resize((760, 760), Image.LANCZOS).save(o, quality=80, method=6); print('bg', p.stem, o.stat().st_size // 1024, 'KB')
