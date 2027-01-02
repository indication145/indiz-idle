# ตัดสมบัติ 4 ชิ้นหลังจาก pixellab_sheet2.png และลบกรอบทองรอบช่อง (เกมมีกรอบของตัวเอง)
# รัน: py sprites/relics/cut_sheet2.py   เปลี่ยนแบบ: แก้เลขคอลัมน์ 0-3
from pathlib import Path
from PIL import Image
HERE = Path(__file__).parent
PICK = dict(fang=(0, 0), phoenix=(0, 1), hourglass=(2, 2), crown=(1, 3))
im = Image.open(HERE / 'pixellab_sheet2.png').convert('RGB')
for n, (c, r) in PICK.items():
    t = im.crop((c * 64, r * 64, c * 64 + 64, r * 64 + 64))
    bg = t.getpixel((8, 8)); q = t.load()
    for y in range(64):
        for x in range(64):
            if min(x, y, 63 - x, 63 - y) < 6: q[x, y] = bg
    t.crop((2, 2, 62, 62)).save(HERE.parents[1] / f'game/assets/items/relics/{n}.png', optimize=True)
