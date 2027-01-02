"""ฉากบท 4-7 จากภาพ PixelLab (pixellab/<ฉาก>.png 768x272) -> game/assets/world/stages/<ฉาก>_<ชั้น>.png
ใช้:  py sprites/scenes/make_zones.py [desert snow forge olympus]
ภาพ PixelLab เป็นชั้น mid: ลบฟ้าออก แล้วต่อขอบซ้ายขวาด้วยรอยตัดที่ต่างกันน้อยที่สุด (กว้างจึงไม่เท่า 960) ชั้นอื่นวาดด้วยโค้ดชุดเดียวกับ make_scenes.py
"""
import sys, zlib
import make_scenes as m
from make_scenes import *
SRC = Path(__file__).parent / 'pixellab'
OV = 44   # ความกว้างช่วงที่ซ้อนกันตอนต่อขอบ

def cut_sky(a, sky, tol=5, hole=0):
    """ลบฟ้า: ลามจากขอบบนผ่านสีในรายการ sky  hole = ลบช่องฟ้าที่ถูกล้อมไว้ (ระหว่างเสา) ที่ใหญ่กว่านี้ด้วย (0 = ไม่ลบ)"""
    h, w = a.shape[:2]; c = a[..., :3].astype(int); near = np.zeros((h, w), bool); seen = np.zeros((h, w), bool); gone = np.zeros((h, w), bool)
    for s in sky.split(): near |= np.abs(c - hx(s)).max(-1) <= tol
    for y, x in zip(*np.nonzero(near)):
        if seen[y, x]: continue
        part = [(y, x)]; seen[y, x] = True
        for Y, X in part:
            for v, u in ((Y + 1, X), (Y - 1, X), (Y, X + 1), (Y, X - 1)):
                if 0 <= v < h and 0 <= u < w and near[v, u] and not seen[v, u]: seen[v, u] = True; part.append((v, u))
        if y < 2 or hole and len(part) >= hole:
            for q in part: gone[q] = True
    a[gone] = 0; return a

def loop(a, lo, hi):
    """ตัดภาพช่วง x = lo[0..1] ถึง hi[0..1] ให้ปลายขวาต่อกับต้นซ้ายได้ เลือกตำแหน่งและแนวตัดที่ต่างกันน้อยที่สุด"""
    f = a.astype(float); f[..., 3] *= 2; best = (1e18,)
    for x0 in range(lo[0], lo[1], 2):
        for x1 in range(hi[0], hi[1], 2):
            e = np.abs(f[:, x0:x0 + OV] - f[:, x1:x1 + OV]).sum(-1); d = e.copy()
            for y in range(1, len(d)):
                p = np.pad(d[y - 1], 1, constant_values=1e15); d[y] += np.minimum(np.minimum(p[:-2], p[1:-1]), p[2:])
            if d[-1].min() < best[0]: best = (d[-1].min(), x0, x1, d)
    _, x0, x1, d = best; o = a[:, x0:x1].copy(); x = int(d[-1].argmin())
    for y in range(len(d) - 1, -1, -1):
        o[y, :x] = a[y, x1:x1 + x]                       # ซ้ายของรอยตัดใช้ภาพปลายขวา จึงต่อเนื่องจากขอบขวา
        if y: s = max(0, x - 1); x = s + int(d[y - 1, s:x + 2].argmin())
    print('  ต่อขอบ', x0, x1, 'ต่างเฉลี่ย', round(best[0] / len(d) / 4, 1)); return o

def mid(name, dy, lo, hi, **k):
    a = np.asarray(Image.open(SRC / f'{name}.png').convert('RGBA')).copy(); a = loop(cut_sky(a, **k), lo, hi)
    L = Layer(a.shape[1]); src = a[max(0, -dy):]; y0 = max(0, dy); n = min(H - y0, len(src)); L.a[y0:y0 + n] = src[:n]; return L
def drifts(L, top, rm, seed_f=5, amp=5):
    """พื้นทรายหรือหิมะเป็นลอน"""
    yy = np.arange(H - top)[:, None]; t = .74 + (n2(W, H - top, 50, 4, 4) - .5) * .7 - yy / 190 + np.sin((yy + n1(W, seed_f, 3)[None] * amp) * .62) * .06; L.put(0, top, t > -9, shade(np.clip(t, .02, .98), rm, 0, top))
    e = (top - 1 + n1(W, 9, 3) * 1.8).astype(int); [L.rect(x, e[x], 1, top + 2 - e[x], rm[-1]) for x in range(W)]


def desert():
    """บท 4 ทะเลทรายวิหารร้าง"""
    S = sky([(0, '#4d7fb0'), (.3, '#7fb0c8'), (.55, '#c4d6c4'), (.72, '#f6deaa'), (1, '#f9e2b0')]); glow(S, 120, 120, 190, '#fff2c8', 1.6, .8); disc(S, 120, 104, 19, '#fff0b8'); disc(S, 120, 104, 16, '#fffbe6')
    C = Layer(); cr = ramp('#b98f86 #d8ad92 #efcfa6 #fae6c2 #fff7e2'); wisps(C, 20, 30, 120, '#fdeccb', 120)
    for x, y, w, h in ((40, 96, 150, 30), (330, 66, 120, 24), (560, 112, 190, 36), (800, 80, 130, 26)): cloud(C, x, y, w, h, cr, -.4, 230)
    F = Layer(); mountains(F, 178, 46, 5, haze(ramp('#8a5a52 #b07a5e #d09a6e #e8bc88'), '#f3d3a0', .35), '#f6dcae', .7, bottom=240)
    A = Layer(); mountains(A, 196, 30, 4, ramp('#a9683f #c98a50 #e2ab68 #f4cb88'), '#f2cf94', .35, sharp=False, bottom=240, oct=3, lit=.6)
    M = mid('desert', -26, (0, 70), (640, 724), sky='#97a6af #abbabd #b8c5c3 #c7d0c4', hole=6)
    G = Layer(); sd = ramp('#8f5a38 #b77a46 #d79c5a #ecbb76 #f8d597 #ffe9ba'); drifts(G, 210, sd)
    rr = ramp('#5e3f38 #86604a #b08862 #d5b183 #f2d9ab')
    for _ in range(120): x, y = R.integers(W), R.uniform(216, 266); w = R.integers(6, 22); G.rect(x, y, w, 1, sd[1]); G.rect(x + 1, y + 1, w, 1, sd[-1])
    for _ in range(12): rock(G, R.integers(W), R.uniform(220, 264), R.uniform(8, 20), R.uniform(4, 9), rr)
    P = Layer(); [rock(P, x, 275, w, h, rr[:-1]) for x, w, h in ((90, 50, 16), (360, 34, 12), (600, 56, 18), (850, 40, 13))]; front(P, ramp('#4a3a22 #6d5a2e #97803c #c0a556'), None, .18, 13)
    return dict(sky=S, cloud=C, far=F, hill=A, mid=M, gr=G, fg=P)

def snow():
    """บท 5 ยอดเขาเหมันต์: แสงเหนือวาดสดใน scene.js"""
    S = sky([(0, '#070b20'), (.3, '#0f1c3c'), (.55, '#1c3c5e'), (.75, '#3b6f88'), (1, '#7fb4bc')]); stars(S, 150, 150, ramp('#ffffff #c6ecff #a8d0ff'))
    C = Layer(); cr = ramp('#1a2c4c #28456a #3d6488 #6592ab #a4c9d4'); wisps(C, 14, 40, 130, '#4d7a98', 110)
    for x, y, w, h in ((60, 132, 180, 34), (420, 110, 150, 28), (700, 140, 210, 40)): cloud(C, x, y, w, h, cr, .2, 220)
    F = Layer(); mountains(F, 190, 92, 6, ramp('#24406a #3a608a #6d97b6 #b2d3e2 #eef9ff'), '#5f93a8', .55, bottom=240)
    A = Layer(); treeline(A, 200, 16, 9, ramp('#152a44 #1f3d58 #37607a #7ba6b8'), (3, 7))
    M = mid('snow', -28, (0, 76), (560, 724), sky='#1a1b24 #272932 #21222b', tol=3)
    G = Layer(); sn = ramp('#4d7ba0 #78a6c4 #a5cbde #cce6f0 #e8f6fb #ffffff'); drifts(G, 210, sn, 4, 4)
    ice = ramp('#2f6a94 #4f9cc0 #8ed0e2 #d4f6fb')
    for _ in range(16):
        x, y, w = R.integers(W), R.uniform(222, 262), R.integers(18, 52); [G.rect(x + j * 2, y + j, w - j * 4, 1, ice[2 if j else 3]) for j in range(4) if w > j * 4]; G.rect(x + w * .3, y + 1, w * .2, 1, '#ffffff')
    for _ in range(12): rock(G, R.integers(W), R.uniform(220, 264), R.uniform(9, 20), R.uniform(5, 9), ramp('#2c4258 #46647c #7596ac #cfe6f0 #ffffff'))
    P = Layer(); [rock(P, x, 276, w, h, ramp('#2c4a6a #5f8cac #a9cfe0 #eefaff')) for x, w, h in ((60, 60, 18), (330, 44, 13), (640, 66, 19), (880, 40, 13))]; front(P, ramp('#1f3c58 #3d6a88 #7fb0c6 #d8f0f6'), None, .16, 12)
    return dict(sky=S, cloud=C, far=F, hill=A, mid=M, gr=G, fg=P)

def forge():
    """บท 6 โรงตีเหล็กลาวา"""
    S = sky([(0, '#0c0609'), (.3, '#1c0a0f'), (.52, '#3c1214'), (.68, '#7a2417'), (.8, '#c4481c'), (1, '#e8702a')]); glow(S, 250, 215, 230, '#ff8a34', 1.6, .55, sy=.6)
    C = Layer(); cr = ramp('#140a0e #22101a #381a20 #552722 #7d3a26'); wisps(C, 20, 30, 140, '#4a1e1c', 120)
    for x, y, w, h in ((30, 110, 210, 44), (300, 70, 180, 36), (560, 126, 230, 50), (810, 88, 150, 34)): cloud(C, x, y, w, h, cr, 0, 235)
    F = Layer(); mountains(F, 178, 74, 6, ramp('#1e0e14 #30161a #4a2020 #6e3024'), '#b8451e', .75, bottom=240)
    A = Layer(); br = ramp('#1a0f14 #2a181a #45281f #6b4028 #9a6534')
    for x, h, w in ((30, 104, 20), (120, 70, 14), (260, 122, 24), (330, 80, 14), (470, 96, 18), (590, 130, 24), (650, 74, 14), (770, 108, 20), (890, 84, 16)):   # ปล่องเตาหลอม
        tower(A, x, 214, h, [(0, w), (.1, w), (.11, w * .74), (.86, w * .6), (.87, w * .8), (1, w * .8)], br, [(.11, .3), (.5, .2), (.87, .35)], 4, .2); halo(A, x, 214 - h, 14, '#ff7a2c', .5)
    mountains(A, 204, 14, 9, ramp('#160c11 #221216 #38201e'), '#7a2a18', .4, bottom=240)
    M = mid('forge', 18, (0, 80), (620, 724), sky='#040404 #000000 #080607', tol=6); M.a[..., :3] = np.clip(M.a[..., :3] * 1.28 + (M.a[..., 3:] > 0) * np.array([10, 4, 6]), 0, 255)   # สว่างขึ้นให้เห็นเตาชัด
    G = Layer(); tiles(G, 210, ramp('#1d151e #30232d #4a383e #68534f #8a7062 #b09376'))
    lv = ramp('#a3240f #e8541a #ff9a30 #ffe08a')
    for _ in range(13):   # รอยแยกลาวา
        x, y = float(R.integers(W)), R.uniform(216, 262); n = int(R.integers(14, 44)); halo(G, x + n / 2, y, 16, '#ff6a20', .35)
        for j in range(n): y += R.uniform(-.7, .7); G.rect(x + j, y, 1, 2, lv[1 if j < 4 or j > n - 5 else 2]); (4 < j < n - 5) and G.px(x + j, y, lv[3])
    P = Layer(); [rock(P, x, 276, w, h, ramp('#100a10 #1e141a #33232a #523a38')) for x, w, h in ((40, 60, 18), (250, 40, 12), (520, 66, 20), (760, 44, 14), (900, 34, 11))]
    return dict(sky=S, cloud=C, far=F, hill=A, mid=M, gr=G, fg=P)

def olympus():
    """บท 7 เกาะลอยฟ้าโอลิมปัส"""
    S = sky([(0, '#3a6fc4'), (.35, '#6ea6e2'), (.6, '#a8d2ee'), (.78, '#ffe6c0'), (1, '#fff0d4')]); glow(S, 350, 96, 170, '#fff4cc', 1.5, .8); disc(S, 350, 90, 21, '#fff2bc'); disc(S, 350, 90, 18, '#fffdf0')
    C = Layer(); cr = ramp('#8fa6d4 #b4c6e6 #d6e2f3 #f3f3f6 #ffffff'); wisps(C, 14, 24, 110, '#e6f0fa', 120)
    for x, y, w, h in ((20, 92, 180, 44), (280, 58, 130, 28), (500, 116, 210, 52), (790, 76, 150, 34)): cloud(C, x, y, w, h, cr, .3, 245)
    F = Layer(); mountains(F, 178, 66, 5, haze(ramp('#6d86b8 #8fa8d0 #b9cbe4 #e6ecf6'), '#cfe0f2', .3), '#eef0ee', .75, bottom=240)
    A = Layer(); c2 = ramp('#a9b6da #c6cfe8 #e2e6f2 #faf6f0 #ffffff')
    for x in range(-20, W, 58): cloud(A, x, 226 + R.uniform(-4, 6), R.uniform(110, 160), R.uniform(34, 62), c2, .3)
    A.rect(0, 220, W, 50, '#e2e6f2')
    M = mid('sky', -24, (40, 130), (590, 640), sky='#5d7390 #627995 #69819c #6e87a1 #748fa7 #7e9aad #85a5b2 #89aab2', tol=6, hole=8)
    G = Layer(); tiles(G, 210, ramp('#7d86ac #a3aac8 #c5c9dc #dfe0ea #f2f0ee #fffdf6'), ramp('#3f7a4c #5fa05a #92c86c #cde88a'))
    for x in range(0, W, 120): G.rect(x + 20, 211, 70, 1, '#f0c860'); G.rect(x + 20, 212, 70, 1, '#b8842c')
    P = Layer(); front(P, ramp('#2f6a4a #458a52 #72b45e #b4dc80'), ramp('#ffffff #ffd0e4 #ffe27a'), .45, 15)
    return dict(sky=S, cloud=C, far=F, hill=A, mid=M, gr=G, fg=P)


ZONES = dict(desert=desert, snow=snow, forge=forge, olympus=olympus)
if __name__ == '__main__':
    for n in sys.argv[1:] or ZONES:
        R = m.R = np.random.default_rng(zlib.crc32(n.encode())); L = ZONES[n]()
        for k, l in L.items(): l.save(f'{n}_{k}')
        print(n, 'เสร็จ กว้างชั้น mid', L['mid'].w)
