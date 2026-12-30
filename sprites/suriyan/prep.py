# เฮลิออสร่างปกติและร่างม่วง: เก็บภาพดิบ NovelAI (art/novelai/sprite/suriyan/raw/) ให้พร้อมประกอบชีต แล้วรัน py sprites/forms/make_nai.py suriyan ต่อ (ร่างแดงใช้ prep_red.py)
# ร่างปกติ: ผ้าคาดหัวสีครีม > ขาวเหมือนร่างอื่น  ร่างม่วง: ท่ายืนย่อตัวให้สัดส่วนหัวต่อตัวเท่าร่างอื่น  ท่าง้างและฟัน: ย่อดาบให้พอดีช่อง
import numpy as np
from PIL import Image, ImageDraw
from prep_red import cut, D, X, Y
load = lambda k: np.array(Image.open(D / f'raw/{k}.png').convert('RGBA'))
def white(a, m):  # m = บริเวณผ้าคาดหัว (ผ้าพันคอคงสีครีม)
    c = a[..., :3].astype(float); hi, lo = c.max(-1), c.min(-1); s = (hi - lo) / np.maximum(hi, 1); h = 60 * (c[..., 1] - c[..., 2]) / np.maximum(hi - lo, 1)
    m = m & (c[..., 0] >= c[..., 1]) & (c[..., 1] > c[..., 2]) & (h > 33) & (s > .08) & (s < .62) & (hi > 90); v = np.clip(hi * 1.01, 0, 246)
    for j, k in enumerate((1, .97, .93)): a[..., j] = np.where(m, v * k, a[..., j])
    return a
def body(a, z, cx, cy):  # ร่างม่วงตัวยาวหัวเล็กกว่าร่างอื่น: ย่อเฉพาะตัว z เท่ารอบจุดคาง แล้ววางหัวเดิมทับ
    m = Image.new('L', (832, 832)); d = ImageDraw.Draw(m); d.polygon(FACE, fill=255); m = (np.array(m) > 0) | ((X < 156) & (Y < 400)) | ((X < 124) & (Y < 434)); h, b = a.copy(), a.copy(); h[~m] = 0; b[m] = 0; n = 1 / z
    o = Image.fromarray(b).transform((832, 832), Image.AFFINE, (n, 0, cx * (1 - n), 0, n, cy * (1 - n)), Image.NEAREST); o.alpha_composite(Image.fromarray(h)); return np.array(o)
FACE = [(150, 0), (150, 262), (196, 262), (200, 276), (212, 281), (230, 281), (242, 293), (262, 297), (284, 302), (286, 314), (300, 318), (350, 316), (368, 307), (382, 294), (390, 275), (440, 262), (440, 0)]  # หัวถึงขอบคาง
if __name__ == '__main__':
    OUT = {'base_idle': cut(white(load('base_idle'), (Y < 262) | ((X < 135) & (Y < 490))), (640, 560, 832, 832), 50, 47), 'base_run': white(load('base_run'), (Y < 388) | (X < 330)), 'base_run2': white(load('base_run2'), (Y < 378) | (X < 320)),
           'base_wind': cut(white(load('base_wind'), ((Y < 480) & (X > 430)) | ((X < 478) & (Y > 450) & (Y < 590))), (0, 0, 400, 450), -165, -104), 'base_attack': cut(white(load('base_attack'), (Y < 398) | (X < 280)), (600, 440, 832, 600), 78, -5),
           'purple_run': load('purple_run'), 'purple_run2': load('purple_run2'), 'purple_wind': cut(load('purple_wind'), (0, 0, 370, 430), -120, -77), 'purple_attack': cut(load('purple_attack'), (600, 440, 832, 600), 60, 0)}
    a = load('purple_idle'); a[a[..., 3] < 141] = 0; OUT['purple_idle'] = body(a, .8, 322, 316)
    for k, a in OUT.items(): Image.fromarray(a).save(D / f'{k}.png')
