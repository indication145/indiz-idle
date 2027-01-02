"""มอนสเตอร์และบอสกลางบทจากภาพ NovelAI ภาพเดียวต่อตัว art/novelai/foe/<m|b>_<id>.png (หันซ้าย พื้นขาว)
ผลลัพธ์ game/assets/enemies/monsters/<id>.png ช่อง 96 เท้า y=86, enemies/bosses/<id>.png ช่อง 208 เท้า y=196  แถว 0 idle 6 เฟรม แถว 1 attack 9 เฟรม (โดนเป้าเฟรม 5)
ท่าทำจากการยืด เอียง และบิดเฉพาะส่วน (ปีก หาง หอก หัว)  รัน: py sprites/monsters/make_foes.py [id ...]
"""
import sys
from pathlib import Path
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image, ImageFilter
R = Path(__file__).resolve().parents[2]; SRC = R / 'art/novelai/foe'; OUT = R / 'game/assets'; Z = 4
# id: (ความสูงในช่อง, [ส่วนที่บิด], ตัวเลือก)  ส่วนที่บิด = (จุดหมุน x, y, ปลาย x, y, กว้างครึ่ง, องศาตอนยืน, องศาตอนโจมตี) พิกัด 0-1 ในกรอบตัว
# องศาบวก = ปลายหมุนทวนเข็ม  hole = เจาะช่องขาวที่ถูกล้อมไว้ (ทุกช่องที่ใหญ่กว่ากี่พิกเซล หรือรายชื่อจุดกึ่งกลางช่องในต้นฉบับ)  x = เลื่อนไปขวา  lum = เพิ่มความสว่าง (ตัวเข้มที่กลืนกับฉาก)  tol = ต่างจากพื้นได้เท่าไร
FOE = {
    'm_stump':   (62, [(.3, .4, .15, 0, .3, 4, 14), (.75, .4, .85, .1, .3, -4, 14)], {}),
    'm_jelly':   (62, [(.5, .55, .5, 1, .6, 6, -22)], {'hole': [(373, 565), (446, 651), (557, 639), (522, 545), (466, 581)], 'amp': 1.6}),
    'm_skull':   (64, [(.3, .75, 0, .8, .2, 4, -30), (.6, .3, .8, 0, .3, 4, -8)], {}),
    'm_scarab':  (50, [(.4, .6, 0, .5, .5, 3, -12)], {}),
    'm_cobra':   (52, [(.5, .75, .35, 0, .45, 4, 20)], {}),
    'm_urn':     (68, [(.5, .3, .8, 0, .5, 7, 24)], {'hole': 1000}),
    'm_icewolf': (56, [(.45, .6, 0, .35, .45, 3, -12), (.75, .5, 1, 0, .3, 9, 12)], {'tol': 14}),
    'm_snowowl': (52, [(.5, .5, 1, .1, .5, 16, -30), (.25, .4, .05, 0, .25, -14, 26)], {'tol': 14}),
    'm_yeti':    (58, [(.35, .5, 0, .95, .3, 3, -26)], {'tol': 14}),
    'm_salam':   (56, [(.7, .5, .95, 0, .4, 7, 14), (.45, .7, 0, .7, .4, 3, -10)], {'lum': 1.45}),
    'm_bird':    (62, [(.5, .5, 1, .1, .5, 15, -28), (.35, .45, .3, 0, .3, -12, 24)], {'hole': 60, 'lum': 1.35}),
    'm_anvil':   (45, [(.3, .75, 0, .4, .11, 5, 30)], {}),
    'm_lamb':    (48, [(.4, .5, 0, .6, .5, 4, -14), (.8, .25, 1, 0, .25, 14, 14)], {'tol': 14}),
    'm_statue':  (66, [(.3, .7, 0, .5, .25, 3, 22)], {'tol': 14}),
    'm_harpy':   (60, [(.55, .5, 1, 0, .5, 15, -28), (.3, .45, .1, 0, .3, -12, 24)], {}),
    'b_boar':       (156, [(.45, .6, 0, .75, .5, 2, -13)], {}),
    'b_charybdis':  (162, [(.7, .7, .1, .25, .6, 3, 15)], {'hole': [(408, 403)]}),
    'b_charon':     (168, [(.5, .5, .85, 0, .3, 3, 12), (.5, .5, 0, .8, .3, 2, -14)], {'hole': [(303, 580)], 'x': 5}),
    'b_scorpion':   (166, [(.8, .6, .6, 0, .45, 4, 26), (.3, .75, 0, .85, .35, 3, -10)], {'hole': [(250, 546)]}),
    'b_griffin':    (170, [(.5, .55, 1, 0, .5, 7, -16), (.35, .5, .2, 0, .3, -5, 12)], {'tol': 14, 'hole': [(223, 790), (335, 720)]}),
    'b_bronzebull': (158, [(.4, .5, 0, .5, .45, 2, -12), (.85, .4, 1, .7, .2, 5, 9)], {'hole': 200, 'lum': 1.4}),
    'b_argus':      (160, [(.4, .45, .05, .1, .3, 1.5, 4), (.7, .4, 1, 1, .4, 2, -5)], {'hole': [(90, 514), (639, 818), (250, 583)], 'x': 9}),
}
# (กว้าง, สูง, เอียงไปข้างหน้า, เลื่อน x, ลอย, สัดส่วนการบิด)  เลื่อนกับลอยคิดเป็น % ของความสูง
IDLE = [(1, 1, 0, 0, 0, 0), (1.008, .988, .004, 0, 0, .6), (1.018, .974, .008, 0, 0, 1), (1.018, .972, .008, 0, 0, .8), (1.01, .985, .004, 0, 0, 0), (1, .998, 0, 0, 0, -.5)]
ATK = [(1.02, .97, -.04, 1, 0, -.25), (1.04, .94, -.08, 2.5, 0, -.6), (1.05, .925, -.1, 3.5, 0, -.8), (1, 1, -.03, 1, 1, -.2), (.97, 1.03, .08, -3, 2, .6), (1.04, .965, .13, -6, 0, 1), (1.05, .955, .1, -5, 0, .8), (1.02, .98, .05, -2, 0, .35), (1, 1, 0, 0, 0, 0)]

def parts(mask):
    """แยกก้อนที่ติดกัน คืนรายการ (y, x) แบบเร็วพอสำหรับภาพ 832"""
    left = mask.copy(); h, w = mask.shape; out = []
    for y, x in np.argwhere(mask):
        if not left[y, x]: continue
        left[y, x] = False; l = [(y, x)]
        for a, b in l:
            for c, d in ((a + 1, b), (a - 1, b), (a, b + 1), (a, b - 1)):
                if 0 <= c < h and 0 <= d < w and left[c, d]: left[c, d] = False; l.append((c, d))
        out.append(l)
    return out
def gap(l, h):
    if not isinstance(h, list): return h and len(l) > h
    y, x = np.array(l).mean(0); return any(abs(x - a) < 7 and abs(y - b) < 7 for a, b in h)
def cut(k, opt):
    a = np.array(Image.open(SRC / f'{k}.png').convert('RGB')).astype(int); bg = a[0, 0]; near = np.pad(abs(a - bg).max(-1) < opt.get('tol', 30), 1, constant_values=True); out = np.zeros(near.shape, bool)
    for n, l in enumerate(parts(near)):
        if (0, 0) == tuple(l[0]) or gap(l, opt.get('hole')): out[tuple(np.array(l).T)] = True
    m = np.where(out[1:-1, 1:-1], 0, 255).astype(np.uint8)
    m = Image.fromarray(m).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(.7)); box = m.point(lambda v: 255 * (v > 90)).getbbox()
    a = 255 * (a / 255) ** (1 / opt.get('lum', 1)); return np.dstack([a, np.array(m)]).astype(np.uint8)[box[1]:box[3], box[0]:box[2]]
def pose(im, tall, cell, foot, rig, p, col, amp, off):
    sx, sy, lean, dx, up, tw = p; sx, sy = 1 + (sx - 1) * amp, 1 + (sy - 1) * amp; H, W = im.shape[:2]; n = cell * Z; S = tall * Z
    Y, X = np.mgrid[0:n, 0:n].astype(np.float32) + .5
    y = (foot - up * tall / 100) * Z - Y; x = X - (cell / 2 + off + dx * tall / 100) * Z + lean * y; x = x / sx + W / 2; y = H - y / sy  # กลับไปพิกัดภาพที่ย่อแล้ว
    for px, py, tx, ty, wd, *deg in rig:
        px, tx, py, ty = px * W, tx * W, py * H, ty * H; ux, uy = tx - px, ty - py; L = np.hypot(ux, uy); ux, uy = ux / L, uy / L
        s = np.clip(((x - px) * ux + (y - py) * uy) / L, 0, 1); o = abs((x - px) * uy - (y - py) * ux) / (wd * max(W, H)); f = np.clip(1.6 - o * 1.2, 0, 1)
        t = np.radians(deg[col] * tw) * s * s * (3 - 2 * s) * f * f * (3 - 2 * f); c, q = np.cos(t), np.sin(t); x, y = px + (x - px) * c - (y - py) * q, py + (x - px) * q + (y - py) * c
    x -= .5; y -= .5; x0, y0 = np.floor(x).astype(int), np.floor(y).astype(int); fx, fy = (x - x0)[..., None], (y - y0)[..., None]
    b = np.pad(im, ((1, 2), (1, 2), (0, 0))); g = lambda i, j: b[np.clip(j + 1, 0, H + 2), np.clip(i + 1, 0, W + 2)]
    o = (g(x0, y0) * (1 - fx) + g(x0 + 1, y0) * fx) * (1 - fy) + (g(x0, y0 + 1) * (1 - fx) + g(x0 + 1, y0 + 1) * fx) * fy
    o = o.reshape(cell, Z, cell, Z, 4).mean((1, 3)); al = o[..., 3:]
    return np.dstack([np.clip(o[..., :3] * 255 / np.maximum(al, 1), 0, 255), np.where(al > 118, 255, 0)]).astype(np.uint8)
def make(k):
    tall, rig, opt = FOE[k]; boss = k[0] == 'b'; cell, foot = (208, 196) if boss else (96, 86); im = cut(k, opt)
    z = Image.fromarray(im, 'RGBA').convert('RGBa').resize((round(im.shape[1] * tall * Z / im.shape[0]), tall * Z), Image.LANCZOS); im = np.array(z).astype(np.float32)
    sheet = np.zeros((cell * 2, cell * 9, 4), np.uint8); bad = []
    for r, row in enumerate((IDLE, ATK)):
        for n, p in enumerate(row):
            f = pose(im, tall, cell, foot, rig, p, r, opt.get('amp', 1 if boss else 1.5), opt.get('x', 0)); sheet[r * cell:(r + 1) * cell, n * cell:(n + 1) * cell] = f
            if f[:, [0, -1], 3].any() or f[0, :, 3].any(): bad.append((r, n))
    o = Image.fromarray(sheet, 'RGBA'); al = o.getchannel('A'); q = o.convert('RGB').filter(ImageFilter.UnsharpMask(.6, 70, 0)).quantize(128 if boss else 48, kmeans=2, dither=0).convert('RGBA'); q.putalpha(al)
    a = np.array(q); a[a[..., 3] == 0] = 0; Image.fromarray(a).quantize(255, method=Image.Quantize.FASTOCTREE, dither=0).save(OUT / f"enemies/{'bosses' if k[0] == 'b' else 'monsters'}/{k[2:]}.png", optimize=True)
    return f'{k} กว้าง {im.shape[1] // Z}' + (f' ล้นช่อง {bad}' if bad else '')
if __name__ == '__main__':
    with ProcessPoolExecutor(4) as x:
        for l in x.map(make, [k for k in FOE if not sys.argv[1:] or k[2:] in sys.argv[1:]]): print(l, flush=True)
