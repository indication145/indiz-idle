# ประกอบชีตฮิปนอสจาก art/pixellab/hypnos/v1:  py sprites/hypnos/make_hypnos.py
# ช่องละ 192x192 เท้า y=159 แถว idle, run, attack  ใช้กลางหัวของเฟรมแรกเป็นแกน ทุกเฟรมในท่าเลื่อนเท่ากัน ท่าจึงไม่สั่น
from pathlib import Path
import numpy as np
from PIL import Image
R = Path(__file__).resolve().parents[2]; SRC = R / 'art/pixellab/hypnos/v1'
FORM = {'': 'Idle', 'purple': 'purple', 'red': 'red'}; ROW = {'idle': 'breathing_idle', 'run': 'running', 'attack': 'facing_right'}
RIM = {5: (131, 98.5, 11.5, 21.5, 122), 6: (130.3, 98.8, 13, 21, 121)}  # เฟรมร่างม่วง: กลางโล่ x y รัศมี x y และเริ่มลบจาก x
SWAP = {('red', 'attack', 7): 6}  # เฟรมที่ PixelLab วาดแสงขาวทับโล่ ใช้เฟรมนี้แทน
def crumbs(a, small=40):  # ลบจุดเล็กๆ ทางขวาที่ไม่ติดกับตัวละคร
    left = {(y, x) for y, x in zip(*np.nonzero(a[..., 3]))}
    while left:
        part, todo = [], [left.pop()]
        while todo:
            y, x = q = todo.pop(); part.append(q); near = {(y + j, x + k) for j in (-1, 0, 1) for k in (-1, 0, 1)} & left; left -= near; todo += near
        if len(part) < small and min(x for _, x in part) > 95:
            for q in part: a[q] = 0
    return a
def clean(a, form, act, i):  # ลบควันและสะเก็ดที่ PixelLab วาดเกิน
    r, g, b = (a[..., n].astype(int) for n in range(3)); y, x = np.mgrid[:a.shape[0], :a.shape[1]]
    if (form, act) == ('red', 'idle'):
        a[(y >= 72) & (y <= 86) & ((x >= 118) | ((x >= 108) & (b > r) & (b > 90)))] = 0
    if (form, act) == ('purple', 'attack') and i in (5, 6, 7):
        if i in RIM:  # เส้นแสงที่ติดขอบโล่: ลบทุกอย่างนอกวงรีของโล่
            cx, cy, rx, ry, x0 = RIM[i]; a[(x >= x0) & (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 > 1) & ((r > 95) & (b > 95) | (y > cy) | (x > cx))] = 0
        a = crumbs(a)
    if (form, act, i) == ('red', 'attack', 8):
        a[((x >= 114) & ~((x <= 142) & (y >= 79) & (y <= 124))) | ((x >= 104) & (y > 124) & (np.minimum(r, b) > 200))] = 0
    return crumbs(a) if form == 'red' and i == 8 else a
foot = lambda f: np.nonzero((np.array(f)[:, :, 3] > 200).sum(1) > 5)[0].max() + 1
if __name__ == '__main__':
    for form, src in FORM.items():
        sheet = Image.new('RGBA', (192 * 9, 576)); tag = f'hypnos_{form}' if form else 'hypnos'; out = R / 'sprites/hypnos' / form
        for r, (act, key) in enumerate(ROW.items()):
            fr = [Image.open(f).convert('RGBA') for f in sorted(SRC.glob(f'{src}/animations/{key}*/south-east/*.png'))]
            fr = [Image.fromarray(clean(np.array(fr[SWAP.get((form, act, i), i)]), form, act, i)) for i in range(len(fr))]
            a = np.array(fr[0])[:, :, 3] > 200; top = np.nonzero(a.sum(1) > 5)[0].min(); x = np.nonzero(a[top:top + 40])[1]
            dx = 94 - round((x.min() + x.max()) / 2); dy = 159 - max(foot(f) for f in (fr if act == 'run' else fr[:1]))
            strip = Image.new('RGBA', (192 * len(fr), 192))
            for i, f in enumerate(fr):
                c = Image.new('RGBA', (192, 192)); c.paste(f, (dx, dy)); b = f.getbbox(); strip.paste(c, (i * 192, 0))
                if b[0] + dx < 0 or b[2] + dx > 192 or b[1] + dy < 0 or b[3] + dy > 192: print('ล้นช่อง', tag, act, i, b, dx, dy)
            strip.save(out / f'{tag}_{act}.png'); sheet.paste(strip, (0, r * 192)); print(tag, act, len(fr), 'สูง', 159 - strip.getbbox()[1])
        sheet.save(out / f'{tag}_sheet.png'); sheet.save(R / f'game/assets/heroes/sprites/{tag}.png')
