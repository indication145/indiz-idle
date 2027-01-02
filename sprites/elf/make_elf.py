# ภูตธาตุ 4 ตัว จากภาพเดียวต่อตัว art/novelai/elf_<ธาตุ>_base.png: ภาพใหญ่ cover_ ชีต h_ และไอคอน sk_
# ท่าทั้งหมดทำจากการยืด หด เอียง ภาพเดิม หน้าตาจึงตรงกับภาพใหญ่ทุกเฟรม   ใช้: python3 sprites/elf/make_elf.py
# ช่องละ 192x192 เท้า y=159 แถว idle 4, run 6, attack 9 (SHEET ใน game/view.js)
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter
R = Path(__file__).resolve().parents[2]; A = R / 'game/assets'; MID, FOOT = 92, 159
TALL = {'fire': 88, 'water': 90, 'leaf': 92, 'moon': 88}  # ความสูงในช่อง (ฮีโร่ราว 115)
HOLES = {}  # ช่องขาวที่ถูกล้อมไว้ ต้องเจาะเพิ่ม: ธาตุ: [(x, y)]
# (กว้าง, สูง, เอียงไปข้างหน้า, เลื่อน x, ลอยจากพื้น)
IDLE = [(1, 1, 0, 0, 0), (1.02, .975, 0, 0, 0), (1.04, .95, 0, 0, 0), (1.02, .975, 0, 0, 0)]
RUN = [(1.08, .9, .04, 0, 0), (.96, 1.05, .1, 0, 5), (.95, 1.06, .12, 0, 9), (.97, 1.03, .1, 0, 6), (1.03, .97, .06, 0, 1), (1.1, .88, .02, 0, 0)]
SHOT = [(1.05, .94, -.1, -2, 0), (1.12, .86, -.18, -5, 0), (1.1, .88, -.14, -5, 0), (.92, 1.09, .2, 5, 6), (.95, 1.05, .22, 7, 4), (1.02, .98, .14, 5, 0), (1.05, .94, .08, 3, 0), (1.02, .98, .03, 1, 0), (1, 1, 0, 0, 0)]
BASH = [(1.03, .96, -.06, -2, 0), (1.08, .9, -.14, -4, 0), (1.12, .86, -.2, -6, 0), (1.1, .88, -.2, -7, 0), (.95, 1.06, -.05, -2, 10), (.93, 1.08, .24, 8, 8), (1.1, .88, .26, 14, 0), (1.05, .94, .12, 7, 0), (1, 1, .02, 2, 0)]
def cut(k):
    im = Image.open(R / f'art/novelai/elf_{k}_base.png').convert('RGB'); a = np.array(im).astype(int); bg = np.median(a[:6].reshape(-1, 3), 0); h, w = a.shape[:2]
    p = Image.new('L', (w + 2, h + 2), 255); p.paste(Image.fromarray(((abs(a - bg).max(-1) < 40) * 255).astype(np.uint8)), (1, 1)); ImageDraw.floodfill(p, (0, 0), 128)
    for x, y in HOLES.get(k, []): ImageDraw.floodfill(p, (x + 1, y + 1), 128)
    m = Image.fromarray(np.where(np.array(p)[1:-1, 1:-1] == 128, 0, 255).astype(np.uint8)).filter(ImageFilter.MinFilter(5)).filter(ImageFilter.GaussianBlur(.8))
    im = im.convert('RGBA'); im.putalpha(m); return im.crop(m.point(lambda v: 255 * (v > 40)).getbbox())
def pose(im, tall, sx, sy, lean, dx, up):
    s = tall / im.height; w, h = 192 * 4, 192 * 4; fx, fy = im.width / 2, im.height; cx, cy = (MID + dx) * 4, (FOOT - up) * 4; z = 1 / (s * 4)
    # จากช่องผลลัพธ์ (ใหญ่ 4 เท่า) ย้อนกลับไปหาภาพต้นฉบับ: เท้าอยู่กับที่ หัวเอียงไปข้างหน้า
    im = im.copy(); q = np.array(im).astype(float); q[..., :3] *= q[..., 3:] / 255; im = Image.fromarray(q.astype(np.uint8), 'RGBA')
    o = im.transform((w, h), Image.AFFINE, (z / sx, lean * z / sx, fx - (cx + lean * cy) * z / sx, 0, z / sy, fy - cy * z / sy), Image.BILINEAR)
    a = np.array(o.resize((192, 192), Image.BOX)).astype(float); al = a[..., 3:]
    return Image.fromarray(np.dstack([np.clip(a[..., :3] * 255 / np.maximum(al, 1), 0, 255), np.where(al > 110, 255, 0)]).astype(np.uint8), 'RGBA')
for k, tall in TALL.items():
    im = cut(k); c = Image.new('RGBA', (684, 1000)); f = min(580 / im.width, 790 / im.height); b = im.resize((round(im.width * f), round(im.height * f)), Image.LANCZOS)
    c.paste(b, ((684 - b.width) // 2, 1000 - b.height - 75)); c.save(A / f'heroes/covers/elf_{k}.webp', quality=88, method=6)
    im = im.resize((round(im.width * tall * 4 / im.height), tall * 4), Image.LANCZOS); sheet = Image.new('RGBA', (192 * 9, 576))
    for r, row in enumerate((IDLE, RUN, BASH if k == 'leaf' else SHOT)):
        for n, p in enumerate(row):
            g = pose(im, tall, *p); x0, y0, x1, y1 = g.getbbox(); sheet.paste(g, (n * 192, r * 192))
            if x0 < 2 or x1 > 190 or y0 < 2: print('ล้นช่อง', k, r, n, g.getbbox())
    al = sheet.getchannel('A'); sheet = sheet.convert('RGB').quantize(64, kmeans=3, dither=0).convert('RGBA'); sheet.putalpha(al); a = np.array(sheet); a[a[..., 3] == 0] = 0
    Image.fromarray(a).save(A / f'heroes/sprites/elf_{k}.png', optimize=True)
    i = Image.open(R / f'sprites/elf/icons/{k}.webp').convert('RGB'); o = i.width // 14; i = i.crop((o, o, i.width - o, i.height - o)).resize((48, 48), Image.BOX)
    ImageEnhance.Contrast(i).enhance(1.15).quantize(40, dither=0).convert('RGB').save(A / f'skills/elf_{k}_normal.png', optimize=True)
