"""ตัดบอสดันเจี้ยนรายตัวจากแผ่น PixelLab เป็นภาพตั้งต้นสำหรับทำท่าทาง (<id>_base.png 192x192 เท้า y=178 หันซ้าย)
รัน: py sprites/monsters/cut_dungeon.py
"""
from pathlib import Path
from PIL import Image, ImageOps
HERE = Path(__file__).parent
# แผ่น, ช่อง, พลิกซ้ายขวา
CUT = {'cyclops': (1, 0, 1), 'hydra': (1, 1, 0), 'medusa': (1, 2, 0), 'cerberus': (1, 3, 0),
       'kraken': (2, 0, 1), 'ladon': (2, 1, 1), 'sphinx': (2, 2, 1), 'typhon': (2, 3, 1),
       'mimic': (3, 1, 1)}
for n, (s, q, flip) in CUT.items():
    c = Image.open(HERE / f'dungeon_bosses_raw{s}.png').convert('RGBA').crop((q % 2 * 144, q // 2 * 144, q % 2 * 144 + 144, q // 2 * 144 + 144))
    if flip: c = ImageOps.mirror(c)
    c = c.crop(c.getbbox()); o = Image.new('RGBA', (192, 192)); o.paste(c, ((192 - c.width) // 2, 178 - c.height)); o.save(HERE / f'{n}_base.png'); print(n, c.size)
