# ประกอบชีตคลอริสจากไฟล์ส่งออก PixelLab:  py sprites/chloris/make_chloris.py
# ช่องละ 192x192 เท้า y=159 แถว idle, run, attack  ใช้ตำแหน่งผมในเฟรมแรกเป็นแกนกลางตัว ทุกเฟรมในท่าเลื่อนเท่ากัน ท่าจึงไม่สั่น
import io, zipfile
from pathlib import Path
import numpy as np
from PIL import Image
R = Path(__file__).resolve().parents[2]; Z = zipfile.ZipFile(R / 'art/pixellab/chloris/chloris_v2.zip')
FORM = {'': 'Idle', 'purple': 'purple', 'red': 'red'}; ROW = {'idle': 'breathing_idle', 'run': 'running', 'attack': 'facing_right'}
for form, src in FORM.items():
    sheet = Image.new('RGBA', (192 * 9, 576)); tag = f'chloris_{form}' if form else 'chloris'; out = R / 'sprites/chloris' / form
    for r, (act, key) in enumerate(ROW.items()):
        fr = [Image.open(io.BytesIO(Z.read(n))).convert('RGBA') for n in sorted(Z.namelist()) if n.startswith(f'{src}/animations/{key}') and n.endswith('.png')]
        a = np.array(fr[0]).astype(int); hair = (a[..., 3] > 200) & (a[..., 1] > a[..., 0] + 40) & (a[..., 2] > a[..., 0] + 15); top = fr[0].getbbox()[1]; hair[top + 50:] = False
        dx = 92 - round(np.nonzero(hair)[1].mean()); dy = 159 - max(np.nonzero(np.array(f)[:, :, 3] > 200)[0].max() + 1 for f in fr[:1 if act != 'run' else None])
        strip = Image.new('RGBA', (192 * len(fr), 192))
        for i, f in enumerate(fr):
            c = Image.new('RGBA', (192, 192)); c.paste(f, (dx, dy)); b = f.getbbox(); strip.paste(c, (i * 192, 0))
            if b[0] + dx < 0 or b[2] + dx > 192 or b[1] + dy < 0 or b[3] + dy > 192: print('ล้นช่อง', tag, act, i, b, dx, dy)
        strip.save(out / f'{tag}_{act}.png'); sheet.paste(strip, (0, r * 192)); print(tag, act, len(fr), 'สูง', 159 - strip.getbbox()[1])
    sheet.save(out / f'{tag}_sheet.png'); sheet.save(R / f'game/assets/h_{tag}.png')
