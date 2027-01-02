# ไอคอนสกิลร่างอเวค: ตัดกลางภาพต้นฉบับ NovelAI (sprites/skills/awake/<id>_<ท่า>.webp) ย่อเป็น 64x64 พิกเซล ใส่ขอบทองแดง
# ใช้: py sprites/skills/make_awake.py [ชื่อ ...]   ผลลัพธ์ game/assets/skills/<id>_<ท่า>_red.png
import sys, pathlib
from PIL import Image, ImageEnhance
R = pathlib.Path(__file__).resolve().parents[2]; SRC = R / 'sprites/skills/awake'; N = 64
CROP = {}  # ชื่อ: สัดส่วนที่เก็บไว้ (ค่าปกติ .88)
def make(p):
    im = Image.open(p).convert('RGB'); w = im.width; k = int(w * CROP.get(p.stem, .88)); o = (w - k) // 2
    im = im.crop((o, o, o + k, o + k)).resize((N, N), Image.BOX)
    im = ImageEnhance.Color(ImageEnhance.Contrast(im).enhance(1.25)).enhance(1.15).quantize(40, dither=0).convert('RGB'); q = im.load()
    for d, c in ((0, (92, 16, 26)), (1, (255, 196, 74)), (2, (150, 40, 30))):
        for i in range(d, N - d):
            for x, y in ((i, d), (i, N - 1 - d), (d, i), (N - 1 - d, i)): q[x, y] = c
    im.save(R / f'game/assets/skills/{p.stem}_red.png', optimize=True)
for p in sorted(SRC.glob('*.*')):
    if len(sys.argv) < 2 or p.stem in sys.argv[1:]: make(p)
