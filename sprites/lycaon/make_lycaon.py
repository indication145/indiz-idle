# ประกอบชีตไลคาออนจาก art/pixellab/lycaon/v1:  py sprites/lycaon/make_lycaon.py
# ช่องละ 192x192 เท้า y=159 แถว idle, run, attack  ใช้กลางหัวของเฟรมแรกเป็นแกน ทุกเฟรมในท่าเลื่อนเท่ากัน ท่าจึงไม่สั่น
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
R = Path(__file__).resolve().parents[2]; SRC = R / 'art/pixellab/lycaon/v1'
FORM = {'': 'Idle', 'purple': 'purple', 'red': 'red'}; ROW = {'idle': 'breathing_idle', 'run': 'running', 'attack': 'facing_right'}
# หางที่ PixelLab วาดเกินในท่าโจมตี (ร่างม่วง/แดงไม่มีหาง): {(ร่าง, เฟรม): ขอบเขตที่ลบ} แล้วเติมเส้นขอบดำให้รอยลบ
TAIL = {('purple', 5): [40,55,70,55,70,68,66,68,66,92,73,98,68,107,60,106,54,102,50,99,40,92], ('purple', 6): [40,57,69,57,69,69,64,70,64,92,72,98,67,109,56,109,48,105,42,94],
        ('purple', 7): [42,53,66,53,64,66,60,70,60,88,69,94,69,106,60,105,50,100,42,90], ('red', 5): [35,85,50,95,72,101,72,110,60,113,50,113,40,102],
        ('red', 6): [34,80,48,80,54,101,71,103,71,114,66,117,44,117,34,100], ('red', 7): [28,76,50,76,50,99,64,103,64,115,50,115,28,95], ('red', 8): [26,76,50,76,50,96,54,99,53,112,46,106,40,98,26,96]}
def cut(f, poly):
    m = Image.new('L', f.size); ImageDraw.Draw(m).polygon(poly, fill=255); a = np.array(f); hit = (np.array(m) > 0) & (a[..., 3] > 0); a[hit] = 0
    o = a[..., 3] > 200; near = np.zeros_like(o)
    for ax, d in ((0, 1), (0, -1), (1, 1), (1, -1)): near |= np.roll(o, d, ax)
    a[hit & near] = (16, 14, 24, 255); return Image.fromarray(a)
foot = lambda f: np.nonzero((np.array(f)[:, :, 3] > 200).sum(1) > 5)[0].max() + 1
for form, src in FORM.items():
    sheet = Image.new('RGBA', (192 * 9, 576)); tag = f'lycaon_{form}' if form else 'lycaon'; out = R / 'sprites/lycaon' / form
    for r, (act, key) in enumerate(ROW.items()):
        fr = [Image.open(f).convert('RGBA') for f in sorted(SRC.glob(f'{src}/animations/{key}*/south-east/*.png'))]
        if act == 'attack': fr = [cut(f, TAIL[form, i]) if (form, i) in TAIL else f for i, f in enumerate(fr)]
        a = np.array(fr[0])[:, :, 3] > 200; top = np.nonzero(a.sum(1) > 5)[0].min(); x = np.nonzero(a[top:top + 40])[1]
        dx = 94 - round((x.min() + x.max()) / 2); dy = 159 - max(foot(f) for f in (fr if act == 'run' else fr[:1]))
        strip = Image.new('RGBA', (192 * len(fr), 192))
        for i, f in enumerate(fr):
            c = Image.new('RGBA', (192, 192)); c.paste(f, (dx, dy)); b = f.getbbox(); strip.paste(c, (i * 192, 0))
            if b[0] + dx < 0 or b[2] + dx > 192 or b[1] + dy < 0 or b[3] + dy > 192: print('ล้นช่อง', tag, act, i, b, dx, dy)
        strip.save(out / f'{tag}_{act}.png'); sheet.paste(strip, (0, r * 192)); print(tag, act, len(fr), 'สูง', 159 - strip.getbbox()[1])
    sheet.save(out / f'{tag}_sheet.png'); sheet.save(R / f'game/assets/heroes/sprites/{tag}.png')
