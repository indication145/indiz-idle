# รูป "ภูตธาตุ สุ่มธาตุ" ของรางวัล: ภูต 4 ธาตุในช่องเดียว มี ? ตรงกลาง -> game/assets/items/elf_any.webp
# รัน: py sprites/elf/make_any.py   จัดกรอบหน้าแต่ละตัวที่ BOX (กลางหน้า x, y และความกว้างที่ตัดจากภาพ 684x1000)
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
A = Path(__file__).resolve().parents[2] / 'game/assets'
BOX = dict(fire=(333, 480, 560), water=(331, 370, 520), leaf=(340, 415, 580), moon=(330, 375, 540))
TONE = dict(fire=('#ffd9a0', '#d8431f'), water=('#c4efff', '#1f6fd6'), leaf=('#e0f7ae', '#3c8f3a'), moon=('#e9dcff', '#6a45b8'))
N = 768; H = N // 2; o = Image.new('RGBA', (N, N))
for i, k in enumerate(BOX):
    x, y, w = BOX[k]; a, b = TONE[k]; g = Image.radial_gradient('L').resize((H, H))
    t = Image.composite(Image.new('RGBA', (H, H), b), Image.new('RGBA', (H, H), a), g)
    m = Image.open(A / f'heroes/covers/elf_{k}.webp').convert('RGBA').crop((x - w // 2, y - w // 2, x + w // 2, y + w // 2)).resize((H, H), Image.LANCZOS)
    t.alpha_composite(m); o.paste(t, (i % 2 * H, i // 2 * H))
d = ImageDraw.Draw(o)
for w, c in ((30, '#1a1130'), (14, '#ffd84a')): d.line((H, 0, H, N), fill=c, width=w); d.line((0, H, N, H), fill=c, width=w)
for r, c in ((146, '#1a1130'), (132, '#ffd84a'), (114, '#4a2f8f')): d.ellipse((H - r, H - r, H + r, H + r), fill=c)
# เครื่องหมาย ? วาดด้วยเส้น ไม่ต้องใช้ฟอนต์
q = Image.new('L', (N, N)); e = ImageDraw.Draw(q); e.arc((H - 52, H - 84, H + 52, H + 20), 170, 430, fill=255, width=32)
e.line((H + 14, H + 2, H, H + 24, H, H + 40), fill=255, width=32, joint='curve'); e.ellipse((H - 19, H + 52, H + 19, H + 90), fill=255)
o.paste(Image.new('RGBA', (N, N), '#1a1130'), mask=q.filter(ImageFilter.MaxFilter(15))); o.paste(Image.new('RGBA', (N, N), '#fff3c4'), mask=q)
o.convert('RGB').resize((192, 192), Image.LANCZOS).save(A / 'items/elf_any.webp', quality=90, method=6)
