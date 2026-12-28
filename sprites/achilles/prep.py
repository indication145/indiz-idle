# เก็บภาพท่าของอคิลลีส (หรือฮีโร่อื่นที่อาวุธล้นช่อง เช่น prometheus) ก่อนประกอบชีต: หอกยาวกับผ้าคลุมล้นช่อง 192 จึงบีบเฉพาะส่วนปลายที่ล้น (หัว ตัว และโล่ไม่โดน)
# ใช้: py sprites/achilles/prep.py [id] แล้ว py sprites/forms/make_nai.py <id>   อ่าน art/novelai/sprite/<id>/raw/ เขียน art/novelai/sprite/<id>/
import re, ast, sys
from pathlib import Path
import numpy as np
from PIL import Image
I = sys.argv[1] if len(sys.argv) > 1 else 'achilles'; R = Path(__file__).resolve().parents[2]; D = R / 'art/novelai/sprite' / I; T = (R / 'sprites/forms/make_nai.py').read_text('utf8')
HEAD = ast.literal_eval(re.search(rf"'{I}': (\{{\(.*?\)\}})", T)[1]); TALL = int(re.search(rf"'{I}': (\d+)", T)[1]); LEFT, RIGHT, UP = 82, 96, 150  # ที่ว่างรอบหัว หน่วยพิกเซลในช่อง (เผื่อผ้าพลิ้ว)
def squash(n, at, lo, hi, start):  # แกน: ส่วนที่เลย start ถูกบีบให้จบที่ lo..hi พอดี
    i = np.arange(n); o = i.astype(float)
    for end, lim, d in ((lo, at[1], -1), (hi, at[2], 1)):
        a = at[0] + d * start[d > 0]; far = abs(end - a)
        if d * (end - at[0]) > lim: k = (lim - start[d > 0]) / far; m = d * (i - a) > 0; o[m] = a + (i[m] - a) / k
    return o.round().astype(int)
for form in ('base', 'purple', 'red'):
    s0 = 0
    for k in ('idle', 'run', 'run2', 'wind', 'attack'):
        a = np.array(Image.open(D / 'raw' / f'{form}_{k}.png').convert('RGBA')); m = a[..., 3] > 140; hx, top, z = HEAD[form, k]; ys, xs = np.nonzero(m); foot = np.nonzero(m.sum(1) > 6)[0].max()
        s0 = s0 or TALL / (foot - top) / z; s = s0 * z; X = squash(832, (hx, LEFT / s, RIGHT / s), xs.min(), xs.max(), (66 / s, 56 / s)); Y = squash(832, (foot, UP / s, 999), ys.min(), foot, ((foot - top) + 4, 0))
        ok = (X >= 0) & (X < 832), (Y >= 0) & (Y < 832); b = a[np.clip(Y, 0, 831)][:, np.clip(X, 0, 831)]; b[~ok[1]] = 0; b[:, ~ok[0]] = 0; Image.fromarray(b).save(D / f'{form}_{k}.png')
