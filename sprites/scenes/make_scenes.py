"""สร้างฉากหลังพิกเซลอาร์ตของทุกโซน -> game/assets/world/stages/<ฉาก>_<ชั้น>.png
ใช้:  py sprites/scenes/make_scenes.py [ชื่อฉาก ...]     (ต้องมี pillow, numpy)
ชั้นภาพเรียงหลังไปหน้า: sky, cloud, far, hill, mid, gr, fg   ทุกชั้นต่อขอบซ้ายขวาได้พอดี
"""
import sys, math, zlib
from pathlib import Path
import numpy as np
from PIL import Image

OUT = Path(__file__).resolve().parents[2] / 'game' / 'assets'
H, W = 270, 960
BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16 - .47
R = np.random.default_rng(1)


# ---------- สี
def hx(c): return np.array([int(c[i:i + 2], 16) for i in (1, 3, 5)], float) if isinstance(c, str) else np.asarray(c, float)
def ramp(s): return np.array([hx(c) for c in s.split()])
def haze(r, c, t): return r * (1 - t) + hx(c) * t
def shade(t, r, x0=0, y0=0, d=.55):
    """ค่าแสง 0-1 -> สีในชุดสี พร้อม dither"""
    h, w = t.shape
    b = BAYER[np.ix_((np.arange(h) + y0) % 4, (np.arange(w) + x0) % 4)]
    return r[np.clip(np.floor(t * len(r) + b * d), 0, len(r) - 1).astype(int)]


# ---------- noise ที่ต่อขอบแนวนอนได้
def n1(w, f, oct=4, fall=.5):
    x = np.arange(w) / w * 2 * np.pi; o = np.zeros(w); a = 1; s = 0
    for _ in range(oct):
        for _ in range(3): o += a * np.sin(x * max(1, round(f * R.uniform(.7, 1.3))) + R.uniform(0, 7)) / 3
        s += a; a *= fall; f *= 2.1
    return o / s * 1.5
def n2(w, h, cx, cy, oct=3):
    o = np.zeros((h, w)); a = 1; s = 0
    for _ in range(oct):
        gx, gy = max(2, round(w / cx)), int(h / cy) + 3; g = R.random((gy, gx))
        X = np.arange(w) / w * gx; Y = np.arange(h) / cy
        xi, yi = X.astype(int), Y.astype(int); fx, fy = X - xi, (Y - yi)[:, None]
        fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy)
        A = g[yi][:, xi % gx] * (1 - fx) + g[yi][:, (xi + 1) % gx] * fx
        B = g[yi + 1][:, xi % gx] * (1 - fx) + g[yi + 1][:, (xi + 1) % gx] * fx
        o += a * (A * (1 - fy) + B * fy); s += a; a *= .5; cx = max(2, cx / 2); cy = max(1, cy / 2)
    return o / s


class Layer:
    def __init__(s, w=W): s.w = w; s.a = np.zeros((H, w, 4), np.uint8)
    def put(s, x0, y0, mask, rgb, al=255):
        ys, xs = np.nonzero(mask); Y = ys + int(y0); X = (xs + int(x0)) % s.w; ok = (Y >= 0) & (Y < H)
        Y, X, c = Y[ok], X[ok], (rgb[ys, xs][ok] if getattr(rgb, 'ndim', 1) == 3 else hx(rgb))
        if al < 255:
            o = s.a[Y, X, :3]; k = al / 255; c = np.where(s.a[Y, X, 3:] > 0, o * (1 - k) + c * k, c)
            s.a[Y, X, 3] = np.maximum(s.a[Y, X, 3], al)
        else: s.a[Y, X, 3] = 255
        s.a[Y, X, :3] = np.clip(c, 0, 255)
    def px(s, x, y, c):
        if 0 <= int(y) < H: s.a[int(y), int(x) % s.w] = [*np.clip(hx(c), 0, 255).astype(int), 255]
    def rect(s, x, y, w, h, c): s.put(x, y, np.ones((max(0, int(h)), max(0, int(w))), bool), hx(c))
    def line(s, x0, y0, x1, y1, c, t=1):
        n = int(max(abs(x1 - x0), abs(y1 - y0))) + 1
        for i in range(n):
            f = i / max(1, n - 1)
            for j in range(t): s.px(x0 + (x1 - x0) * f + j, y0 + (y1 - y0) * f, c)
    def save(s, name):
        Image.fromarray(s.a).save(OUT / f'world/stages/{name}.png', optimize=True)


# ---------- ท้องฟ้าและเมฆ
def sky(stops, steps=30):
    L = Layer(480); y = np.linspace(0, 1, H); p = [a for a, _ in stops]; c = np.array([hx(b) for _, b in stops])
    b = BAYER[np.ix_(np.arange(H) % 4, np.arange(480) % 4)]
    t = np.clip((np.floor(y[:, None] * steps + b * .95 + .5)) / steps, 0, 1)
    L.a[..., :3] = np.stack([np.interp(t, p, c[:, i]) for i in range(3)], -1); L.a[..., 3] = 255
    return L
def glow(L, cx, cy, r, c, power=1.6, amt=.8, steps=9, sy=1.):
    yy, xx = np.mgrid[0:H, 0:L.w]; d = np.hypot(xx - cx, (yy - cy) / sy) / r
    b = BAYER[np.ix_(np.arange(H) % 4, np.arange(L.w) % 4)]
    t = np.clip(1 - d, 0, 1) ** power * amt; t = np.clip(np.floor(t * steps + b * .9 + .5) / steps, 0, 1)[..., None]
    L.a[..., :3] = np.clip(L.a[..., :3] * (1 - t) + hx(c) * t, 0, 255)
def disc(L, cx, cy, r, c):
    yy, xx = np.mgrid[0:H, 0:L.w]; L.put(0, 0, np.hypot(xx - cx, yy - cy) <= r, hx(c))
def moon(L, cx, cy, r, rm):
    yy, xx = np.mgrid[-r:r + 1, -r:r + 1]; m = np.hypot(xx, yy) <= r + .2
    t = .82 - (xx + yy) / r * .16 + (n2(2 * r + 1, 2 * r + 1, r * .6, r * .6, 2) - .5) * .5
    for _ in range(9):
        a, q, s = R.uniform(0, 7), R.uniform(0, .8) * r, R.uniform(.07, .2) * r; dx, dy = xx - math.cos(a) * q, yy - math.sin(a) * q
        t = np.where(np.hypot(dx, dy) < s, t - .2, t); t = np.where((np.hypot(dx, dy) >= s) & (np.hypot(dx, dy) < s + 1.2) & (dx + dy > 0), t + .15, t)
    L.put(cx - r, cy - r, m, shade(np.clip(t, .05, .99), rm, d=.7))
def stars(L, n, ymax, cs):
    for _ in range(n):
        x, y = R.integers(0, L.w), int(R.random() ** 1.4 * ymax); c = cs[R.integers(len(cs))]; L.px(x, y, c)
        if R.random() < .07:
            q = (hx(c) + L.a[y, x - 3, :3]) / 2
            for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)): L.px(x + a, y + b, q)
def blobs(cs, w, h):
    """กลุ่มทรงกลม -> mask กับ normal ใช้ทำเมฆ พุ่มไม้ โขดหิน"""
    z = np.full((h, w), -1e9); nx = np.zeros((h, w)); ny = np.zeros((h, w)); m = np.zeros((h, w), bool); yy, xx = np.mgrid[0:h, 0:w]
    for cx, cy, r, zo in cs:
        x0, x1, y0, y1 = max(0, int(cx - r - 1)), min(w, int(cx + r + 2)), max(0, int(cy - r - 1)), min(h, int(cy + r + 2))
        if x0 >= x1 or y0 >= y1: continue
        s = np.s_[y0:y1, x0:x1]; dx, dy = (xx[s] - cx) / r, (yy[s] - cy) / r; d = dx * dx + dy * dy; k = d <= 1
        zz = np.sqrt(np.clip(1 - d, 0, 1)) * r + zo; u = k & (zz > z[s])
        z[s] = np.where(u, zz, z[s]); nx[s] = np.where(u, dx, nx[s]); ny[s] = np.where(u, dy, ny[s]); m[s] |= k
    return m, nx, ny
def cloud(L, x, base, w, h, rm, lx=-.5, al=255):
    P = 6; cs = []; peaks = [(R.uniform(.25, .75), 1)] + [(R.uniform(.1, .9), R.uniform(.35, .75)) for _ in range(3)]
    for i in range(int(w / 2.6)):
        u = R.random(); e = max(a * math.exp(-((u - p) / .17) ** 2) for p, a in peaks) * min(1, 6 * u, 6 * (1 - u)) + .1
        v = R.random() ** .8; r = R.uniform(.09, .2) * h * (1.15 - .5 * v) + 2
        cs.append((P + u * w, P + h - v * e * (h - r), r, v * 3))
    m, nx, ny = blobs(cs, int(w + 2 * P), int(h + 2 * P)); m[int(P + h):] = False
    yy = np.arange(m.shape[0])[:, None] / m.shape[0]
    t = .5 + nx * lx * .32 - ny * .3 + (.5 - yy) * .55
    L.put(x - P, base - h - P, m, shade(np.clip(t, .02, .99), rm, d=.5), al)
def wisps(L, n, y0, y1, c, al=120):
    for _ in range(n):
        x, y, w = R.integers(0, L.w), R.integers(y0, y1), R.integers(40, 150)
        for j in range(R.integers(2, 5)):
            a = int(R.integers(0, w // 2)); L.put(x + a, y + j, np.ones((1, int(R.integers(w // 4, w - a + 6))), bool), hx(c), al)


# ---------- ภูมิประเทศ
def mountains(L, base, amp, f, rm, hz, hzt=.75, sharp=True, bottom=230, oct=5, lit=1.):
    n = n1(L.w, f, oct, .52); n = 1 - np.abs(n) * 1.5 if sharp else n * .5 + .5; top = (base - amp * n).astype(int)
    h = bottom - top.min(); y0 = top.min(); yy = np.arange(h)[:, None] + y0; dep = yy - top[None]
    a = n2(L.w, h + 1, 34, 30, 4); s = np.zeros((h, L.w))
    for y in range(h): s[y] = np.roll(a[y], int(y * .55))
    f1 = (s - np.roll(s, 5, 1)) * 2.6
    t = np.clip(.5 + f1 * lit + np.gradient(top.astype(float))[None] * .12 * np.exp(-dep / 30) - dep / 260, .02, .98)
    c = shade(t, rm, 0, y0, .8); k = np.clip(np.floor(np.clip(dep / max(1, bottom - top.mean()), 0, 1) * 8 + BAYER[np.ix_(yy[:, 0] % 4, np.arange(L.w) % 4)]) / 8, 0, 1)[..., None] * hzt
    L.put(0, y0, dep >= 0, c * (1 - k) + hx(hz) * k); return top
def treeline(L, base, amp, f, rm, r=(4, 9), step=3, bottom=235):
    top = base - amp * (n1(L.w, f, 3) * .5 + .5); cs = []; P = 24
    for x in range(-P, L.w + P, step):
        for d in (0, 7, 15, 25): cs.append((x + P + R.uniform(-2, 2), top[x % L.w] + d + R.uniform(-3, 3), R.uniform(*r), d * .5))
    # วาดบนแผ่นกว้างแล้วพับขอบ
    m, nx, ny = blobs(cs, L.w + 2 * P, bottom); yy, xx = np.mgrid[0:bottom, 0:L.w + 2 * P]; tt = np.r_[top[-P:], top, top[:P]][None]
    t = .5 - nx * .24 - ny * .32 - (yy - tt) / 70 + (R.random(m.shape) - .5) * .2
    fill = yy > tt + 14; c = shade(np.clip(t, .02, .98), rm); L.put(-P, 0, fill | m, c)
def karst(L, x, base, w, h, rock, leaf):
    """เขาหินปูนกลางทะเล"""
    ww = int(w * 1.3); hh = int(h); yy, xx = np.mgrid[0:hh, 0:ww]; v = 1 - yy / hh
    a, b = R.uniform(0, 7), R.uniform(0, 7); c = ww / 2 + np.sin(v * 3 + a) * w * .05
    prof = np.clip(1 - v ** R.uniform(3, 5), 0, 1) ** .55 * (1 - .22 * v) * w / 2 * (1 + .07 * np.sin(v * 13 + b) + .04 * np.sin(v * 31 + a)); prof = np.where(v < .05, prof * .86, prof)
    m = np.abs(xx - c) < prof; u = (xx - c) / np.maximum(prof, 1); s = n2(ww, hh, 5, 26, 3)
    t = .62 - u * .36 + (s - .5) * .85; L.put(x - ww // 2, base - hh, m, shade(np.clip(t, .02, .98), rock))
    cs = []
    for _ in range(int(w * 2.2)):
        vv = 1 - R.random() ** 1.8 * .75; q = np.interp(1 - vv, np.arange(hh) / hh, prof.max(1)); cs.append((ww / 2 + R.uniform(-1, .9) * q, (1 - vv) * hh + 2 + 6, R.uniform(1.4, 2 + w * .035), 0))
    m2, nx, ny = blobs(cs, ww, hh + 8); L.put(x - ww // 2, base - hh - 6, m2, shade(np.clip(.5 - nx * .25 - ny * .35 + (R.random(m2.shape) - .5) * .2, .02, .98), leaf))


# ---------- ต้นไม้
def foliage(L, x, y, w, h, rm, r=(3, 6), dens=1.):
    P = 8; cs = []; n = int(w * h / 26 * dens)
    for _ in range(n):
        a, q = R.uniform(0, 2 * math.pi), math.sqrt(R.random()); u, v = math.cos(a) * q, math.sin(a) * q
        cs.append((P + w / 2 + u * (w / 2 - 3), P + h / 2 + v * (h / 2 - 3) - (1 - u * u) * 2, R.uniform(*r), v * 9 + R.uniform(-3, 3)))
    m, nx, ny = blobs(cs, int(w + 2 * P), int(h + 2 * P)); yy, xx = np.mgrid[0:m.shape[0], 0:m.shape[1]]
    gx, gy = (xx - P - w / 2) / (w / 2), (yy - P - h / 2) / (h / 2)
    t = .5 - nx * .2 - ny * .3 - gx * .14 - gy * .22 + (R.random(m.shape) - .5) * .24
    L.put(x - w / 2 - P, y - h / 2 - P, m, shade(np.clip(t, .02, .98), rm, d=.4))
def trunk(L, x, base, h, w, rm, lean=0., root=1.6):
    for i in range(int(h)):
        v = i / h; ww = w * (1 - .4 * v) + w * (root - 1) * math.exp(-v * 14); cx = x + lean * v * v + math.sin(v * 5 + x) * w * .12; n = max(1, int(ww))
        u = np.arange(n) / n; t = .82 - u * .75 + np.sin(u * 17 + v * 6 + x) * .13
        L.put(cx - n / 2, base - i, np.ones((1, n), bool), shade(np.clip(t, 0, .98)[None], rm, 0, base - i, .8))
def tree(L, x, base, h, w, leaf, bark, tw=6, blossoms=None):
    trunk(L, x, base, h * .72, tw, bark, R.uniform(-5, 5))
    for s in (-1, 1): L.line(x, base - h * .42, x + s * w * .27, base - h * .68, bark[1], 2)
    for u, v, a, b in ((-.27, .62, .5, .3), (.27, .64, .52, .3), (0, .56, .5, .25), (-.12, .82, .56, .34), (.16, .8, .5, .32)): foliage(L, x + u * w, base - h * v, w * a, h * b, leaf)
    if blossoms is not None:
        for _ in range(int(w * 1.6)):
            a, q = R.uniform(0, 7), math.sqrt(R.random()); X, Y = int(x + math.cos(a) * q * w * .46), int(base - h * .74 + math.sin(a) * q * h * .22)
            if L.a[Y % H, X % L.w, 3]: c = blossoms[R.integers(len(blossoms))]; L.px(X, Y, c); L.px(X + 1, Y, c); L.px(X, Y + 1, c * .86)
def palm(L, x, base, h, leaf, bark, lean=14, size=30):
    for i in range(int(h)):
        v = i / h; cx = x + lean * v ** 1.6; w = max(3, int(5 - 2 * v + 3 * math.exp(-v * 16)))
        for j in range(w): L.px(cx + j - w / 2, base - i, bark[int(np.clip((1 - j / w) * len(bark) - (1.2 if i % 5 == 0 else 0), 0, len(bark) - 1))])
    X, Y = x + lean, base - h; n = len(leaf)
    fr = [(a, R.uniform(.88, 1.12)) for a in (200, 340, 172, 8, 215, 325, 238, 302, 268)]
    for k, (a, q) in enumerate(fr):
        a = math.radians(a + R.uniform(-6, 6)); l = size * q; ex, ey = math.cos(a) * l, math.sin(a) * l * .75; p = None
        for i in range(int(l * 1.5)):
            t = i / (l * 1.5); px, py = X + ex * t, Y + ey * t + l * .62 * t * t
            ln = (math.sin(min(1, t * 1.15) * math.pi) ** .7) * size * .26 + 1
            for j in range(int(ln)):
                f = j / ln; c = leaf[int(np.clip(n * (.88 - f * .6 - .22 * (math.cos(a) > 0) - (.25 if k < 2 else 0) + (.12 if i % 3 == 0 else -.06)), 0, n - 1))]
                if i % 3 != 2 or f < .55: L.px(px - math.copysign(j * .3, ex), py + j, c)
    for a, b in ((-3, 1), (1, 2), (3, 0)): L.rect(X + a - 1, Y + b, 4, 4, bark[0]); L.px(X + a, Y + b + 1, bark[-1])
def tuft(L, x, y, h, rm, n=6, spread=5):
    for _ in range(n):
        hh = h * R.uniform(.5, 1); dx = R.uniform(-spread, spread); k = R.uniform(-.5, .5) * hh * .6
        for i in range(int(hh)): v = i / hh; L.px(x + dx + k * v * v, y - i, rm[int(np.clip(v * len(rm) * .9 + R.uniform(-.4, .5), 0, len(rm) - 1))])
def fern(L, x, y, s, rm, n=7):
    for a in np.linspace(195, 345, n):
        a = math.radians(a + R.uniform(-6, 6)); l = s * R.uniform(.8, 1.1)
        for i in range(int(l)):
            t = i / l; X, Y = x + math.cos(a) * l * t, y + math.sin(a) * l * t + l * .5 * t * t; w = int(3.2 * math.sin(math.pi * min(1, t + .12)))
            for j in range(-w, w + 1): L.px(X, Y + j if abs(math.cos(a)) > .4 else Y, rm[int(np.clip((.75 - .25 * np.sign(j) - .3 * t + .1 * (i % 2)) * len(rm), 0, len(rm) - 1))]) if abs(math.cos(a)) > .4 else L.px(X + j, Y, rm[int(np.clip((.7 - j * .1) * len(rm), 0, len(rm) - 1))])
def rock(L, x, base, w, h, rm, moss=None):
    cs = [(w / 2 + R.uniform(-.28, .28) * w + 2, h * R.uniform(.55, .95) + 2, R.uniform(.28, .5) * h + 2, 0) for _ in range(6)]
    m, nx, ny = blobs(cs, int(w + 5), int(h + 2)); q = np.round(nx * 2) / 2, np.round(ny * 2) / 2
    t = .5 - q[0] * .3 - q[1] * .38 + (R.random(m.shape) - .5) * .12; L.put(x - w / 2, base - h, m, shade(np.clip(t, .02, .98), rm, d=.3))
    if moss is not None: L.put(x - w / 2, base - h, m & (ny < -.45 + R.random(m.shape) * .25), shade(np.clip(.6 - nx * .4, 0, .98), moss))


# ---------- สถาปัตยกรรม
def tower(L, x, base, h, prof, rm, bands=(), facets=0, wear=.12, gold=None):
    """ทรงหมุนรอบแกน: prof = [(สูง 0-1, ครึ่งกว้าง px)], bands = เส้นคาด"""
    p = np.array(prof, float); hh = int(h); v = 1 - (np.arange(hh) + .5) / hh; w = np.interp(v, p[:, 0], p[:, 1]); M = int(w.max()) + 2
    xx = np.arange(-M, M + 1)[None]; m = np.abs(xx) <= w[:, None] - .5 + 1e-6; m[:, M] = True; u = xx / np.maximum(w[:, None], 1)
    if facets: u = np.round(u * facets) / facets
    t = .66 - u * .42 - np.clip(u - .55, 0, 1) * .35 + (n2(2 * M + 1, hh, 4, 4, 2) - .5) * wear * 4 * .6
    for b, d in bands:
        i = int((1 - b) * hh); 
        if 0 <= i < hh: t[i] -= d
        if 0 < i: t[i - 1] += d * .7
    c = shade(np.clip(t, .02, .98), rm, d=.45)
    if gold is not None: g = (v > gold[0]); c[g] = shade(np.clip(t, .02, .98), gold[1])[g]
    L.put(x - M, base - hh, m, c)
def creeper(L, x, y, w, h, rm, x0=-1e9, x1=1e9):
    """มอสห้อยจากขอบ: ขอบบนเรียบ ปลายล่างแหว่ง"""
    k = 0
    for i in range(int(w)):
        k += R.uniform(-1.4, 1.4); d = h * math.sin(math.pi * (i + .5) / w) ** .6 + k
        for j in range(int(max(1, d))):
            X = x - w / 2 + i
            if x0 <= X <= x1: L.px(X, y + j - 1, rm[int(np.clip((.95 - j / max(3, h) * .7 - i / w * .2 + R.uniform(-.16, .16)) * len(rm), 0, len(rm) - 1))])
def prang(L, x, base, h, rm, moss=None, door='#2a1c28', ruin=0.):
    w = h * .235; pr = [(0, w * 1.32), (.035, w * 1.32), (.036, w * 1.2), (.075, w * 1.2), (.076, w * 1.08), (.11, w * 1.08), (.111, w * .9), (.36, w * .88), (.361, w * 1.04), (.395, w * 1.04)]; b = [(.036, .3), (.076, .3), (.111, .35), (.362, .3), (.39, .2)]; n = 7
    for i in range(n):
        a, z = .396 + i / n * .53, .396 + (i + 1) / n * .53; q = w * (1 - (i / n) ** 2.1) ** .62 * .93
        pr += [(a, q), (z - .02, q * .93), (z - .019, q * .84), (z - .001, q * .84)]; b += [(a + .003, .32), (z - .02, .22)]
    pr += [(.93, w * .16), (.95, w * .2), (.955, w * .08), (1, .5)]
    tower(L, x, base, h, pr, rm, b, 4)
    for i in range(n - 1):   # กลีบขนุน
        a = .396 + (i + .15) / n * .53; q = w * (1 - (i / n) ** 2.1) ** .62 * .93; hh = int(h * .042)
        for u in (-.98, -.62, -.24, .24, .62, .98):
            X = x + u * q
            for j in range(hh): r = max(0, (1 - j / hh) * h * .016); L.rect(X - r, base - h * a - j, int(2 * r) + 1, 1, rm[int(np.clip((.95 - u * .42 - .1 * (j < 2)) * len(rm), 0, len(rm) - 1))])
    dw, dh = max(3, int(w * .42)), int(h * .2); Y = base - h * .115
    for j in range(int(dh * 1.45)):   # ซุ้มประตู
        v = j / (dh * 1.45); r = dw * (1.0 if v < .6 else max(0, 1 - ((v - .6) / .4) ** 1.4)) ; L.rect(x - r, Y - j, int(2 * r) + 1, 1, rm[-2] if v > .56 else rm[-3])
        if v < .62: r2 = dw * .55; L.rect(x - r2, Y - j, int(2 * r2) + 1, 1, door); L.px(x - r2, Y - j, rm[0])
    if moss is not None:
        for _ in range(int(h * .13)):   # มอสและไม้เลื้อยเกาะตามขอบชั้น
            i = R.integers(0, n + 2); v = (.396 + i / n * .53) if i < n - 1 else R.choice([.076, .111, .36]); q = np.interp(v, [p[0] for p in pr], [p[1] for p in pr])
            creeper(L, x + R.uniform(-.95, .8) * q, base - v * h, R.uniform(.25, .7) * q, R.uniform(3, 4 + h * .06), moss, x - q, x + q)
def chedi(L, x, base, h, rm, gold=None):
    w = h * .27
    pr = [(0, w * 1.3), (.05, w * 1.3), (.051, w * 1.14), (.1, w * 1.14), (.101, w * 1.0), (.14, w * 1.0), (.16, w * .94), (.2, w * .9), (.28, w * .82), (.36, w * .7), (.42, w * .5), (.45, w * .38), (.451, w * .46), (.5, w * .46), (.501, w * .28), (.53, w * .3)]
    b = [(.051, .3), (.101, .3), (.145, .25), (.17, .25), (.2, .2), (.451, .3), (.501, .3)]
    for i in range(8): a = .53 + i * .032; q = w * (.3 - i * .028); pr += [(a, q), (a + .024, q), (a + .025, q * .75), (a + .031, q * .75)]; b.append((a, .3))
    pr += [(.8, w * .06), (.86, w * .1), (.9, w * .04), (1, .5)]; tower(L, x, base, h, pr, rm, b, 0, .06, gold)
def temple(L, x, base, w, h, wall, roof, gold, lit=None):
    """วิหารหน้าจั่วซ้อนชั้น"""
    bh = int(h * .3); bw = w * .72
    L.rect(x - bw / 2 - 5, base - 4, bw + 10, 4, wall[1]); L.rect(x - bw / 2 - 5, base - 4, bw + 10, 1, wall[-1]); L.rect(x - bw / 2 - 2, base - 7, bw + 4, 3, wall[2])
    yy, xx = np.mgrid[0:bh, 0:int(bw)]; L.put(x - bw / 2, base - 7 - bh, xx >= 0, shade(np.clip(.72 - xx / bw * .45 - (yy < 6) * .3, 0, .98), wall))
    for i in range(5):
        X = x - bw / 2 + (bw - 4) * i / 4; L.rect(X, base - 7 - bh, 4, bh, wall[-1]); L.rect(X + 3, base - 7 - bh, 1, bh, wall[1]); L.rect(X - 1, base - 7 - bh, 6, 3, gold[-2]); L.rect(X - 1, base - 9, 6, 2, gold[1])
    for i in range(4):
        X = x - bw / 2 + (bw - 4) * (i + .5) / 4 + 2; dw = 4 if i in (0, 3) else 5; dh = int(bh * .62)
        for j in range(dh + 5): r = dw / 2 if j < dh else dw / 2 * (1 - (j - dh) / 5); L.rect(X - r - 1, base - 7 - j, 2 * r + 2, 1, gold[2]); L.rect(X - r, base - 7 - j, 2 * r, 1, (lit if lit is not None and j < dh else roof[0]))
    top = base - 7 - bh
    for k, (sc, off) in enumerate(((1.12, 0), (.86, .17), (.6, .34))):
        hw = w / 2 * sc; rh = int(h * .42 * sc ** .6); y0 = top + 4 - h * off
        for j in range(rh):
            v = j / rh; r = hw * (1 - v) ** 1.32; Y = y0 - j; n = int(2 * r) + 1; X = np.arange(n) - r
            t = .62 - X / hw * .3 - .28 * ((j % 4) == 0) + .12 * ((X.astype(int) + j // 4) % 3 == 0); L.put(x - r, Y, np.ones((1, n), bool), shade(np.clip(t, .02, .98)[None], roof, d=.3))
            ri = r * .62 - 2
            if k == 2 and ri > 1 and v < .8:   # หน้าบัน
                L.rect(x - ri, Y, 2 * ri + 1, 1, roof[1]); L.px(x - ri, Y, gold[-1]); L.px(x + ri, Y, gold[1])
                for q in range(int(-ri) + 2, int(ri) - 1):
                    if (abs(q) + j) % 6 == 0 or (abs(q) - j) % 6 == 0: L.px(x + q, Y, gold[2])
                if j < 2: L.rect(x - ri, Y, 2 * ri + 1, 1, gold[3 - j])
                if abs(v - .3) < .13: rr = 3.2 * (1 - abs(v - .3) / .15); L.rect(x - rr, Y, 2 * rr + 1, 1, gold[-1])
            L.rect(x - r - 1, Y, 3, 1, gold[-1]); L.rect(x + r - 1, Y, 3, 1, gold[-3])
        for s in (-1, 1):
            for j in range(6): L.px(x + s * (hw + j * .7), y0 - j * 1.1, gold[-1 if s < 0 else -3])   # หางหงส์
        for j in range(int(5 + 5 * sc)): L.px(x + (1 if j > 4 else 0), y0 - rh - j, gold[-1])          # ช่อฟ้า
def lantern(L, x, y, s, c, deep, core='#fff6c8'):
    L.line(x, y - s - 5, x, y - s, deep)
    for j in range(-s, s + 1):
        r = int(s * .85 * math.sqrt(max(0, 1 - (j / (s + .6)) ** 2)) + .5); L.rect(x - r, y + j, 2 * r + 1, 1, c); L.rect(x + r, y + j, 1, 1, deep)
        if abs(j) < s * .6: L.rect(x - r // 2, y + j, r + 1, 1, core)
    L.rect(x - s // 2, y - s - 1, s + 1, 1, deep); L.rect(x - s // 2, y + s + 1, s + 1, 1, deep); L.line(x, y + s + 2, x, y + s + 5, c)
def halo(L, x, y, r, c, amt=.5):
    yy, xx = np.mgrid[-r:r + 1, -r:r + 1]; t = np.clip(1 - np.hypot(xx, yy) / r, 0, 1) ** 1.5 * amt; b = BAYER[np.ix_(yy[:, 0] % 4, xx[0] % 4)]; t = np.clip(np.floor(t * 8 + b + .4) / 8, 0, 1)
    for j in range(2 * r + 1):
        Y = int(y) - r + j
        if not 0 <= Y < H: continue
        X = (np.arange(2 * r + 1) + int(x) - r) % L.w; a = L.a[Y, X, 3] > 0; k = (t[j] * a)[:, None]; L.a[Y, X, :3] = L.a[Y, X, :3] * (1 - k) + hx(c) * k
def stilt(L, x, base, w, h, wood, thatch, lit, deck=26):
    """บ้านไม้ยกเสา"""
    for i in range(5): X = x - w / 2 + 3 + (w - 8) * i / 4; L.rect(X, base - deck, 3, deck + 14, wood[1]); L.rect(X, base - deck, 1, deck + 14, wood[3])
    L.line(x - w / 2, base - 5, x + w / 2, base - deck + 4, wood[0]); L.rect(x - w / 2 - 7, base - deck - 3, w + 14, 4, wood[2]); L.rect(x - w / 2 - 7, base - deck - 3, w + 14, 1, wood[-1])
    bh = int(h * .42); y = base - deck - 3 - bh; yy, xx = np.mgrid[0:bh, 0:int(w)]
    L.put(x - w / 2, y, xx >= 0, shade(np.clip(.68 - xx / w * .35 - .25 * (xx % 6 == 0) - (yy < 5) * .3 + (R.random(xx.shape) - .5) * .1, 0, .98), wood, d=.3))
    for i in range(max(1, int(w / 22))):
        X = x - w / 2 + 7 + i * 20; L.rect(X, y + 7, 11, 10, wood[0]); L.rect(X + 1, y + 8, 9, 8, lit); L.rect(X + 2, y + 9, 5, 4, '#fff1b0'); L.rect(X + 5, y + 8, 1, 8, wood[0])
    rh = int(h * .58)
    for j in range(rh):
        v = j / rh; r = (w / 2 + 9) * (1 - v) ** .82 * (1 - .0) + w * .12 * v; n = int(2 * r); X = np.arange(n) / max(1, n); t = .72 - X * .45 - .22 * (j % 5 == 0) + (R.random(n) - .5) * .28
        L.put(x - r, y + 3 - j, np.ones((1, n), bool), shade(np.clip(t, .02, .98)[None], thatch))
    for s in (-1, 1): L.line(x + s * w * .13, y + 3 - rh, x + s * w * .2, y - 5 - rh, thatch[-1], 2)
def boat(L, x, y, s, wood, acc):
    for j in range(int(s * .2)):
        v = j / (s * .2); L.rect(x - s * (.42 - .1 * v), y + j - s * .1, s * (.84 - .2 * v), 1, wood[int(np.clip((1 - v) * len(wood), 0, len(wood) - 1))])
    for i in range(int(s * .3)): v = i / (s * .3); L.rect(x + s * .36 + i * .8, y - s * .1 - v * v * s * .24, 3, 3, wood[-2]); 
    for i in range(3): L.rect(x + s * .5 + i, y - s * .2 + i * 2 - 3, 2, 5, acc[i % len(acc)])
    L.rect(x - s * .25, y - s * .34, s * .42, 3, acc[0]); L.rect(x - s * .25, y - s * .34, s * .42, 1, '#ffe9c0')
    for i in (0, 1): L.rect(x - s * .22 + i * s * .34, y - s * .32, 1, s * .24, wood[0])


# ---------- พื้น
def fringe(L, y, rm, hmin=2, hmax=6, step=1):
    for x in range(0, L.w, step):
        k = int(R.uniform(hmin, hmax + 1))
        for i in range(k): L.px(x, y - i, rm[int(np.clip(len(rm) * (.35 + .6 * i / hmax) + R.uniform(-.7, .7), 0, len(rm) - 1))])
def ground(L, top, grass, path, p0=212, p1=250, wig=3., flowers=None, stones=None):
    h = H - top; yy = np.arange(h)[:, None] + top
    t = .56 + (n2(L.w, h, 26, 4, 3) - .5) * .95 - (yy - top) / h * .14; L.put(0, top, np.ones((h, L.w), bool), shade(np.clip(t, .02, .98), grass, 0, top))
    fringe(L, top, grass)
    a, b = p0 + n1(L.w, 7, 3) * wig, p1 + n1(L.w, 6, 3) * wig * 1.3; m = (yy > a) & (yy < b)
    t = .62 + (n2(L.w, h, 40, 3, 4) - .5) * .8 - np.exp(-(yy - a) / 2.5) * .5 + np.exp(-(b - yy) / 2) * .12; L.put(0, top, m, shade(np.clip(t, .02, .98), path, 0, top))
    for _ in range(170):
        x = R.integers(L.w); y = R.uniform(a[x] + 3, b[x] - 2); w = int(R.uniform(2, 7)); L.rect(x, y, w, 1, path[-1]); L.rect(x, y + 1, w, 1 + (w > 4), path[2]); L.rect(x + 1, y + 2 + (w > 4), w, 1, path[0])
    if stones is not None:
        for _ in range(26):
            x = int(R.integers(L.w)); y = R.uniform(a[x] + 5, b[x] - 8); w, d = int(R.uniform(16, 34)), int(R.uniform(4, 7))
            for j in range(d): r = w / 2 * math.sqrt(1 - ((j - d / 2) / (d / 2 + .8)) ** 2); L.rect(x - r, y + j, 2 * r, 1, stones[-1 if j == 0 else -2 if j < d - 2 else -3])
            for j in range(R.integers(1, 4)): L.px(x + R.uniform(-w / 3, w / 3), y + R.integers(1, d - 1), stones[0])
            L.rect(x - w / 2 + 3, y + d, w - 5, 1, path[0])
    for x in range(0, L.w, 5): tuft(L, x, a[x] + 2, R.uniform(3, 6), grass[:-1], 3, 3)
    for x in range(0, L.w, 4): tuft(L, x, b[x] + 4, R.uniform(4, 8), grass, 4, 3)
    for _ in range(80): x = R.integers(L.w); tuft(L, x, R.uniform(b[x] + 6, H + 4), R.uniform(4, 8), grass[1:], 4, 4)
    if flowers is not None:
        for _ in range(95):
            x = int(R.integers(L.w)); y = R.uniform(top + 1, a[x] - 1) if R.random() < .45 else R.uniform(b[x] + 1, H - 2); c = flowers[R.integers(len(flowers))]
            L.px(x, y + 1, grass[0]); L.px(x, y, c); L.px(x - 1, y - 1, c); L.px(x + 1, y - 1, c); L.px(x, y - 2, c); L.px(x, y - 1, '#fff2a8')
def tiles(L, top, rm, moss=None, grout=0):
    rows = [(top, 4, 40), (top + 4, 6, 60), (top + 10, 9, 80), (top + 19, 12, 96), (top + 31, 15, 120), (top + 46, 20, 160)]
    for k, (y, h, w) in enumerate(rows):
        for i in range(L.w // w):
            x = i * w + (k % 2) * w // 2; t = np.full((h, w), .56 + R.uniform(-.14, .14)) + (n2(w, h, 9, 3, 2) - .5) * .45; t += (y - top) / 60 * -.12 + .05; t[0] += .17; t[-1] = .16; t[:, -1] = .16; t[:, 0] += .1
            L.put(x, y, t > -9, shade(np.clip(t, .01, .98), rm, x, y))
            if R.random() < .3:
                X, Y = x + R.uniform(.2, .7) * w, y + 1
                for _ in range(h - 2): L.px(X, Y, rm[0]); X += R.integers(-1, 2); Y += 1
    if moss is not None:
        for k, (y, h, w) in enumerate(rows):
            for i in range(L.w // w):
                if R.random() < .5: tuft(L, i * w + (k % 2) * w // 2, y + 1, R.uniform(3, 4 + k), moss, 5, 4)
def planks(L, top, rm, front, water):
    """พื้นสะพาน: กระดานวางตามแนวเดิน แผ่นใกล้หนากว่า"""
    y = top
    for k, h in enumerate((3, 5, 6, 8, 9, 10)):
        x = int(R.integers(0, 90)); end = x + L.w
        while x < end:
            w = int(R.integers(90, 190)); w = end - x if end - x - w < 60 else w
            t = .56 + R.uniform(-.12, .12) + (n2(w, h, 40, 2, 3) - .5) * .7; t[0] += .2; t[-1] = .05; t[:, -1] = .05; t[:, 0] += .12
            L.put(x, y, t > -9, shade(np.clip(t, .01, .98), rm, x, y))
            if h > 4: [L.rect(x + q, y + h // 2 - 1, 2, 1, rm[0]) for q in (4, w - 7)]
            x += w
        y += h
    L.rect(0, front, L.w, 7, rm[2]); L.rect(0, front, L.w, 1, rm[-1]); L.rect(0, front + 6, L.w, 2, rm[0])
    h = H - front - 8; t = .4 + (n2(L.w, h, 22, 2, 3) - .5) * 1.2; L.put(0, front + 8, t > -9, shade(np.clip(t, .02, .98), water)); L.rect(0, front + 8, L.w, 2, water[0])
    for x in range(20, L.w, 80): L.rect(x, front + 4, 9, 20, rm[1]); L.rect(x, front + 4, 2, 20, rm[3]); L.rect(x + 7, front + 4, 2, 20, rm[0])
def water(L, y0, y1, rm, sun=None, sunrm=None, sunw=22):
    h = y1 - y0; yy = np.arange(h)[:, None]; t = .62 - yy / h * .32 + (n2(L.w, h, 34, 1.6, 3) - .5) * 1.0; L.put(0, y0, np.ones((h, L.w), bool), shade(np.clip(t, .02, .98), rm, 0, y0))
    if sun is not None:
        for j in range(h):
            for _ in range(int(6 + j * .1)):
                w = int(R.uniform(3, 7 + j * .32)); x = sun + R.normal(0, sunw * (.35 + j / h)) - w / 2; L.rect(x, y0 + j, w, 1, sunrm[int(np.clip(R.uniform(0, 1) * len(sunrm), 0, len(sunrm) - 1))])
def front(L, rm, flowers=None, dens=1., hmax=20):
    """หญ้าหน้าสุด อยู่หน้าตัวละคร จึงเตี้ยและเว้นช่อง"""
    n = n1(L.w, 9, 2)
    for x in range(0, L.w, 3):
        if n[x] > -.15 / dens: tuft(L, x, H + 3, (.45 + min(1, n[x] + .3) * .55) * hmax, rm, 5, 3)
        if flowers is not None and n[x] > .35 and R.random() < .16:
            y = H - R.uniform(8, hmax * .85); c = flowers[R.integers(len(flowers))]; L.line(x, H, x, y, rm[1]); L.rect(x - 1, y - 1, 3, 3, c); L.px(x, y - 2, c); L.px(x, y + 2, c); L.px(x - 2, y, c); L.px(x + 2, y, c); L.px(x, y, '#fff2a8')


# ==================== ฉาก ====================
def meadow():
    """1-5 ทุ่งปรางค์ร้าง: ฟ้าใส เมฆก้อนใหญ่ ปรางค์กลางทุ่ง"""
    S = sky([(0, '#2f7fd0'), (.3, '#58abe8'), (.55, '#9bd8f2'), (.72, '#d6f2ee'), (1, '#f4f6d8')]); glow(S, 372, 52, 190, '#fff6cf', 1.8, .85); disc(S, 372, 52, 19, '#fff3b8'); disc(S, 372, 52, 16, '#fffdf0')
    C = Layer(); cr = ramp('#8fbbe0 #a9cdea #c5e0f3 #dff0f9 #f3fafc #ffffff'); wisps(C, 14, 14, 70, '#e8f6fc', 110)
    for x, y, w, h in ((60, 172, 230, 96), (330, 176, 170, 58), (520, 170, 250, 112), (800, 176, 190, 72)): cloud(C, x, y, w, h, cr, .5)
    for x, y, w, h in ((230, 62, 76, 22), (470, 44, 100, 26), (760, 70, 70, 20)): cloud(C, x, y, w, h, cr, .5, 235)
    F = Layer(); mountains(F, 168, 58, 5, haze(ramp('#3f6fa0 #4f83b0 #6798bf #84b1cd #a4cad9'), '#b9e2ee', .25), '#cdeee6', .8); mountains(F, 184, 34, 8, ramp('#4a8f94 #59a29d #70b5a6 #8cc7b0 #a9d8bb'), '#d5f0cf', .7, False)
    A = Layer(); lf = ramp('#3f8a62 #4d9c66 #62af6b #7cc274 #9ad480'); st = haze(ramp('#6b5a6c #8b7480 #ab9190 #c9b19f #e2cfb4 #f3e7c9'), '#cfe9dc', .38)
    treeline(A, 186, 12, 5, haze(lf, '#bfe6cf', .35))
    for x, h in ((150, 78), (186, 52), (560, 66), (840, 84), (806, 50), (876, 56)): prang(A, x, 196, h, st, None, '#7a7f86')
    treeline(A, 201, 9, 7, lf, (3, 7))
    M = Layer(); gl = ramp('#1f5a4a #2a7350 #3a8c52 #57a757 #7fc261 #aedb74'); bk = ramp('#4a3038 #6a4540 #8c6048 #b08458'); sr = ramp('#4f3f52 #705867 #967a78 #b99b88 #d8bf9f #f0dfba'); ms = ramp('#2f6e4a #46884f #6aa855 #96c866')
    treeline(M, 207, 6, 11, haze(gl, '#9fd6a4', .22), (3, 6))
    prang(M, 250, 212, 148, sr, ms); prang(M, 196, 212, 88, sr, ms); prang(M, 306, 212, 80, sr, ms)
    tree(M, 90, 212, 112, 118, gl, bk, 9); palm(M, 392, 212, 104, gl, bk, 16, 33); palm(M, 424, 213, 76, gl, bk, -12, 27)
    prang(M, 560, 212, 74, sr, ms); tree(M, 660, 213, 128, 136, gl, bk, 10, ramp('#ffb347 #ff8a3c #ffd070')); chedi(M, 770, 212, 112, sr); palm(M, 850, 213, 116, gl, bk, -18, 34); palm(M, 505, 212, 90, gl, bk, 14, 30)
    for x in (30, 150, 345, 470, 600, 730, 810, 905): foliage(M, x, 208, R.uniform(26, 44), R.uniform(14, 22), gl)
    for x, w, h in ((352, 24, 15), (524, 30, 18), (720, 22, 14), (930, 28, 17)): rock(M, x, 213, w, h, sr, ms)
    G = Layer(); ground(G, 208, ramp('#2c7a44 #3d9148 #55a94d #74c054 #98d463 #bfe67c'), ramp('#8a5a40 #ab7a50 #c79a66 #dcb87f #ebd09a #f6e4b6'), 215, 249, 3, ramp('#ffffff #ff8fa8 #ffd24a #c9a0ff'), ramp('#7a6a70 #9a8a86 #b9aa9c #d3c7b2'))
    P = Layer(); front(P, ramp('#123f38 #1b5a42 #2a7748 #43944d #66b256'), ramp('#ff9db4 #ffe07a #ffffff'))
    return dict(sky=S, cloud=C, far=F, hill=A, mid=M, gr=G, fg=P)


def forest():
    """6-10 ป่าน้ำตก: ลำแสงผ่านเรือนยอด น้ำตก รากไม้คลุมซากหิน"""
    S = sky([(0, '#5fb58e'), (.3, '#9ad8a4'), (.55, '#d6f3bd'), (.75, '#eefad0'), (1, '#d9f2c4')]); glow(S, 250, 70, 210, '#fffde0', 1.5, .9)
    C = Layer(); treeline(C, 150, 46, 4, haze(ramp('#6fba96 #7fc59c #93d0a4 #a9dbae'), '#d4f0c4', .45), (6, 13), 4)
    F = Layer(); rk = haze(ramp('#3f6d68 #527f74 #6a9482 #88ab92 #a8c3a6'), '#bfe6bf', .3); rg = mountains(F, 142, 78, 4, rk, '#c8ecc0', .5, False, lit=1.7)
    for x, w in ((130, 30), (168, 12), (400, 22), (640, 40), (690, 14), (880, 24)):   # น้ำตก
        top = int(rg[x:x + w].max()) + 5
        for i in range(w):
            c = ramp('#a9dfe0 #c9eeea #e6faf4 #ffffff')
            for y in range(top + int(abs(i - w / 2) * .35), 214): L = .55 + .4 * math.sin(i * 1.9) + .25 * math.sin(i * .7 + y * .05); F.px(x + i, y, c[int(np.clip(L * 3 + R.uniform(-.4, .6), 0, 3))])
        cloud(F, x - 22, 214, w + 44, 24, ramp('#c4ecdf #dcf6ea #f4fdf6 #ffffff'), 0)
    A = Layer(); lf = ramp('#2f7a5c #3c8c62 #519f68 #6bb371 #8cc87d'); bk2 = haze(ramp('#33503f #47654a #5f7d57 #7f9a68'), '#9fd6a4', .3)
    for x in range(20, W, 74): trunk(A, x + R.uniform(-16, 16), 210, 216, R.uniform(9, 17), bk2, R.uniform(-14, 14), 1.5)
    for x in range(0, W, 40): foliage(A, x + R.uniform(-9, 9), R.uniform(0, 26), R.uniform(66, 100), R.uniform(34, 56), haze(lf, '#a6dba0', .25), (4, 8))
    treeline(A, 196, 14, 8, lf, (4, 8))
    M = Layer(); gl = ramp('#123f3a #1b5743 #28704a #3f8c4f #63aa56 #94cc66'); bk = ramp('#2a2430 #43363a #634f46 #87705a #ab9570'); sr = ramp('#33443f #4b5d52 #687a66 #89997c #abb895 #ccd4ae'); ms = ramp('#235a40 #37754a #559352 #80b45c')
    treeline(M, 208, 6, 10, gl[:-1], (3, 7))
    for x, w, l in ((60, 30, 10), (398, 38, -16), (610, 26, 8), (880, 34, -8)):
        trunk(M, x, 214, 220, w, bk, l, 2.1)
        for y in range(44, 206, 27): q = x + l * (1 - y / 214) ** 2; creeper(M, q + R.uniform(-.25, .1) * w, y, w * R.uniform(.35, .7), R.uniform(7, 20), ms, q - w * .3, q + w * .3)
    # ซุ้มประตูหินถูกรากไม้โอบ
    def gate(x, s):
        for q in (-1, 1): tower(M, x + q * 28 * s, 213, 74 * s, [(0, 14 * s), (.08, 14 * s), (.081, 11 * s), (.8, 10 * s), (.81, 13 * s), (1, 13 * s)], sr, [(.08, .3), (.3, .15), (.52, .15), (.81, .3)], 3, .2)
        for i, w in enumerate((46, 42, 34, 25, 15)): y = 213 - 74 * s - (i + 1) * 9 * s; yy, xx = np.mgrid[0:int(9 * s), 0:int(2 * w * s)]; M.put(x - w * s, y, xx >= 0, shade(np.clip(.74 - xx / (2 * w * s) * .45 - .35 * (yy >= 9 * s - 2) + .15 * (yy == 0) + (n2(xx.shape[1], xx.shape[0], 5, 4, 2) - .5) * .5, 0, .98), sr))
        for i in range(24): foliage(M, x + R.uniform(-46, 44) * s, 213 - R.uniform(60, 122) * s, R.uniform(7, 17), R.uniform(5, 10), ms, (2, 3.5), 1.5) if i % 2 else None
        for q in range(7):
            X = x + R.uniform(-40, 40) * s; Y = 213 - 108 * s
            while Y < 214: M.rect(X, Y, 3 if q % 2 else 2, 1, bk[2 if q % 2 else 1]); M.px(X, Y, bk[4 if q % 2 else 3]); X += R.uniform(-.9, .9) * (1 if abs(X - x) > 18 * s else 1.8); Y += 1
    gate(240, 1.); foliage(M, 240, 82, 90, 34, gl); gate(745, .85); foliage(M, 745, 100, 78, 30, gl); prang(M, 510, 213, 96, sr, ms)
    for x in range(0, W, 32): foliage(M, x + R.uniform(-9, 9), R.uniform(-6, 12), R.uniform(50, 86), R.uniform(26, 44), gl, (3, 7))
    for x in range(14, W, 38):   # เถาวัลย์
        X, y1 = x + R.uniform(-12, 12), R.uniform(30, 74)
        for y in range(0, int(y1)): M.px(X + math.sin(y * .09 + x) * 2, y, gl[1]); (M.px(X + math.sin(y * .09 + x) * 2 + (1 if y % 6 < 3 else -1), y, gl[4]) if y % 3 == 0 else None)
    for x in (120, 176, 318, 452, 560, 668, 820, 930): fern(M, x, 209, R.uniform(20, 32), gl)
    for x, w, h in ((150, 34, 20), (345, 28, 17), (580, 36, 22), (850, 26, 16)): rock(M, x, 213, w, h, sr, ms)
    G = Layer(); ground(G, 208, ramp('#17503f #226646 #337f4c #4f9a53 #77b75e #a6d272'), ramp('#3f3a3c #5a5048 #786a55 #978667 #b3a37d #cfc299'), 215, 249, 3.5, ramp('#ffffff #ffd9f0 #9beeff'), ramp('#435248 #5f6e5c #7f8d73 #a2ae8c'))
    P = Layer(); front(P, ramp('#092c2c #0f3f36 #1a563f #2b7046 #468c4e'), None, 1., 18)
    for x in (70, 300, 520, 760, 900): fern(P, x, 270, 19, ramp('#092c2c #123f38 #1f5c42 #36794a'), 6)
    return dict(sky=S, cloud=C, far=F, hill=A, mid=M, gr=G, fg=P)


def beach():
    """11-15 หาดอัสดง: ดวงอาทิตย์ตกทะเล เกาะหินปูน เรือหางยาว"""
    S = sky([(0, '#5a3f8e'), (.2, '#a2559a'), (.38, '#e8717c'), (.52, '#ff9e6a'), (.63, '#ffd08a'), (.7, '#ffeab0'), (1, '#ffeab0')]); glow(S, 312, 150, 200, '#fff0b0', 1.5, .85, sy=.8); disc(S, 312, 146, 33, '#ffe08a'); disc(S, 312, 146, 30, '#fff6cf')
    water(S, 164, H, ramp('#7a4a86 #a85a88 #d9757f #f79a78 #ffbf86 #ffdca0'), 312, ramp('#ffd58c #ffeab0 #fffbe0'), 26)
    C = Layer(); cr = ramp('#84508f #ad5f95 #d9768f #f7988a #ffc195 #ffe6b8'); wisps(C, 22, 20, 130, '#ffc09a', 130)
    for x, y, w, h in ((20, 118, 190, 46), (270, 74, 150, 32), (480, 132, 250, 64), (760, 92, 170, 40), (640, 50, 110, 24)): cloud(C, x, y, w, h, cr, .3, 240)
    F = Layer(); rk = haze(ramp('#5d3f72 #7b4f80 #a0658a #c98390 #eaa794'), '#ffb58a', .22); gl = haze(ramp('#3d3f68 #4f5276 #6d6a84 #94858c'), '#ff9e80', .15)
    for x, w, h in ((70, 46, 82), (106, 30, 50), (40, 26, 36), (440, 34, 58), (474, 54, 100), (520, 28, 42), (735, 40, 70), (770, 24, 40), (900, 30, 44)): karst(F, x, 168, w, h, rk, gl)
    for x in range(0, W, 7):
        if F.a[166, x, 3]: F.rect(x - 4, 168, R.integers(6, 14), 1, '#ffe2b0'); F.rect(x - 3, 170, R.integers(3, 9), 1, '#9a5a88'); F.rect(x - 1, 173, R.integers(3, 7), 1, '#a85a88')
    A = Layer(); wd = ramp('#3d2440 #5f3548 #8a4d4c #b87355 #dfa066')
    for x, y, s in ((200, 186, 62), (610, 180, 46), (850, 190, 70)):
        for j in range(5): A.rect(x - s * .34 + R.uniform(-4, 4), y + s * .1 + j * 2, s * .7 - j * 6, 1, '#8a4a7c')
        boat(A, x, y, s, wd, ramp('#e0524f #ffd24a #5fc0c0'))
    for y, c, al in ((194, '#ffd9a8', 190), (196, '#fff3da', 255), (201, '#ffcf9c', 190), (203, '#fff6e2', 255)):   # คลื่นซัดหาด
        n = (n1(W, 14, 3) * 2).astype(int)
        for x in range(W):
            if (x * 7 + y * 13) % 97 > 12: A.put(x, y + n[x], np.ones((2 if al == 255 else 3, 1), bool), hx(c), al)
    M = Layer(); pg = ramp('#1d2f52 #25495e #336660 #55845a #8fa65a #d3c767'); bk = ramp('#3a2038 #5c3040 #864a45 #b8734e #e8a563')
    palm(M, 90, 214, 128, pg, bk, 34, 39); palm(M, 122, 214, 92, pg, bk, -22, 32); palm(M, 470, 214, 114, pg, bk, -30, 37); palm(M, 700, 214, 136, pg, bk, 26, 40); palm(M, 745, 214, 98, pg, bk, 38, 33); palm(M, 905, 214, 84, pg, bk, -14, 30)
    rr = ramp('#43294c #643a58 #8f5562 #bd7a69 #e8a878')
    for x, w, h in ((40, 40, 22), (150, 26, 14), (440, 44, 26), (660, 30, 17), (780, 46, 25), (940, 26, 15)): rock(M, x, 214, w, h, rr)
    stilt(M, 300, 214, 58, 56, ramp('#3a2038 #5c3040 #864a45 #a9634c #cf8c58'), ramp('#4a2b45 #714248 #a0644f #cf9058 #f0bd70'), '#ffb84a', 16); boat(M, 570, 206, 96, ramp('#3a2038 #5f3044 #8f4a4a #c07352 #eaa868'), ramp('#d8434a #ffd24a #58bcc0'))
    for x in (60, 170, 350, 520, 630, 800, 880): foliage(M, x, 210, R.uniform(20, 34), R.uniform(9, 15), pg[:-1])
    G = Layer(); sand = ramp('#9a5c5c #c07f66 #de9f74 #f2bd88 #fcd7a2 #ffeac0'); yy = np.arange(H - 209)[:, None]; t = .72 + (n2(W, H - 209, 44, 3, 4) - .5) * .75 - yy / 200 + np.sin((yy + n1(W, 6, 3)[None] * 5) * .75) * .05; G.put(0, 209, t > -9, shade(np.clip(t, .02, .98), sand, 0, 209))
    e = (208 + n1(W, 9, 3) * 1.6).astype(int); [G.rect(x, e[x], 1, 4, sand[-1]) for x in range(W)]
    for _ in range(150): x, y, w = R.integers(W), R.uniform(214, 266), R.integers(5, 20); G.rect(x, y, w, 1, sand[1]); G.rect(x + 1, y + 1, w, 1, sand[-1])
    for _ in range(26):   # เปลือกหอยและดาวทะเล
        x, y = R.integers(W), R.uniform(214, 262)
        if R.random() < .5: G.rect(x - 2, y, 5, 2, '#fff4e4'); G.rect(x - 1, y - 1, 3, 1, '#ffd9d0'); G.rect(x - 1, y + 2, 4, 1, sand[1])
        else: [G.rect(x + a, y + b, 2, 1, '#e8584f') for a, b in ((0, 0), (0, -1), (0, -2), (-2, 0), (2, 0), (-1, 1), (1, 1), (-2, 2), (2, 2))]
    for x in range(12, W, 62): tuft(G, x + R.uniform(-20, 20), 215, R.uniform(8, 13), pg[1:], 9, 6)
    P = Layer(); front(P, ramp('#1c1f44 #243a56 #33585e #5a7a58 #a39a58'), None, .3, 17)
    for x in (210, 480, 830): rock(P, x, 274, 44, 17, rr[:-1])
    return dict(sky=S, cloud=C, far=F, hill=A, mid=M, gr=G, fg=P)


def village():
    """16-20 หมู่บ้านกลางน้ำ: ยามโพล้เพล้ บ้านไม้ยกเสา โคมไฟบนสะพาน"""
    S = sky([(0, '#1d2a66'), (.22, '#3d4396'), (.42, '#7a5bb4'), (.56, '#c77bb8'), (.66, '#f7a7a8'), (.72, '#ffcfae'), (1, '#ffcfae')]); stars(S, 70, 90, ramp('#ffffff #cfd6ff #ffe6c8')); glow(S, 150, 172, 170, '#ffd9a8', 1.6, .7, sy=.6)
    water(S, 172, H, ramp('#23306e #37408a #5a55a2 #8a6cb4 #c088ba #f0aeb4'), 150, ramp('#f7b0ac #ffd0b0 #ffe9c8'), 34)
    C = Layer(); cr = ramp('#4a4596 #6954a6 #9466b2 #c47fb6 #eda3b0 #ffd0b4'); wisps(C, 20, 40, 140, '#d890b8', 120)
    for x, y, w, h in ((40, 146, 220, 54), (320, 100, 140, 28), (500, 150, 230, 70), (790, 128, 170, 44)): cloud(C, x, y, w, h, cr, -.4, 235)
    F = Layer(); rk = haze(ramp('#2f3474 #414488 #5c589c #8070ae #a88abc'), '#c080b8', .18); gl = ramp('#263670 #33487c #496088 #6a7a94')
    for x, w, h in ((230, 50, 92), (268, 34, 60), (196, 28, 40), (560, 60, 112), (606, 36, 66), (820, 44, 80), (860, 28, 46), (420, 26, 36), (20, 38, 58)): karst(F, x, 176, w, h, rk, gl)
    for x in range(0, W, 6):
        if F.a[174, x, 3]: F.rect(x - 3, 176, R.integers(4, 12), 1, '#dba0c0'); F.rect(x, 179, R.integers(3, 8), 1, '#4a4a94'); F.rect(x, 182, R.integers(2, 6), 1, '#4a4a94')
    A = Layer(); w2 = haze(ramp('#2a2250 #43305e #64456c #8a6078 #b58488'), '#8a6cb4', .3); t2 = haze(ramp('#33285a #54396a #7d5478 #a97784 #d6a094'), '#8a6cb4', .25)
    for x, w, h in ((70, 46, 44), (134, 34, 36), (350, 50, 48), (480, 38, 38), (690, 54, 50), (762, 36, 36), (920, 42, 42)):
        stilt(A, x, 192, w, h, w2, t2, '#ffb14a', 14)
        for j in range(8): A.rect(x - 8 + R.uniform(-5, 5), 206 + j * 2, R.integers(4, 15), 1, '#ffb878' if j % 2 else '#e08aa0')
    M = Layer(); wd = ramp('#1f1636 #38244a #5a3a56 #83555f #b07c6a #dba981'); th = ramp('#2d1f46 #4d3154 #78495c #a86d62 #d69a70 #f3c78a'); pg = ramp('#12264a #1b3d58 #2a5a62 #48796a #7f9c74')
    palm(M, 60, 218, 120, pg, wd, 24, 36); palm(M, 640, 218, 128, pg, wd, -26, 38); palm(M, 676, 218, 90, pg, wd, 20, 31); palm(M, 880, 218, 104, pg, wd, 18, 34)
    stilt(M, 215, 218, 104, 92, wd, th, '#ffa93e', 22); stilt(M, 500, 218, 82, 78, wd, th, '#ffa93e', 20); stilt(M, 790, 218, 96, 86, wd, th, '#ffa93e', 24)
    for x in range(0, W, 120):   # เสาโคม
        M.rect(x + 40, 152, 4, 62, wd[1]); M.rect(x + 40, 152, 1, 62, wd[4]); M.rect(x + 34, 151, 16, 3, wd[3])
        for i in range(120):
            y = 156 + 15 * 4 * (i / 120) * (1 - i / 120); M.px(x + 42 + i, y, wd[0])
            if i in (24, 60, 96): c, d = (('#ff9a3c', '#b0402c'), ('#ff6f6a', '#8a2848'), ('#ffc84a', '#b0602c'))[(i // 36) % 3]; M.px(x + 42 + i, y + 1, wd[0]); lantern(M, x + 42 + i, y + 11, 5, c, d)
    for x in range(0, W, 120):
        for i in (24, 60, 96): halo(M, x + 42 + i, 156 + 60 * (i / 120) * (1 - i / 120) + 11, 24, '#ffc46a', .55)
    for x in range(0, W, 24): M.rect(x + 8, 198, 3, 16, wd[2]); M.rect(x + 8, 198, 1, 16, wd[4])
    M.rect(0, 199, W, 2, wd[3]); M.rect(0, 199, W, 1, wd[5]); M.rect(0, 206, W, 1, wd[2])
    for x, c in ((320, 0), (590, 1), (930, 0)): tower(M, x, 214, 18, [(0, 5), (.4, 9), (.75, 7), (.8, 5), (.9, 7), (1, 7)], ramp('#3a2348 #6a3a56 #a05a5c #d28a6a'), [(.8, .3)])
    G = Layer(); planks(G, 211, ramp('#33203f #55344c #7a4e58 #9c6b62 #be8d72 #dcb189'), 252, ramp('#1c2660 #2c357c #474a98 #7463ae #b583bc'))
    for x in range(42, W, 60): halo(G, x, 218, 30, '#ffb868', .28)
    P = Layer()
    for x in range(100, W, 240): P.rect(x, 246, 11, 30, '#2a1a38'); P.rect(x, 246, 3, 30, '#6a4456'); P.rect(x - 1, 244, 13, 4, '#8a5c60'); [P.rect(x - 1, y, 13, 2, '#c79a78') for y in (252, 255, 258)]
    return dict(sky=S, cloud=C, far=F, hill=A, mid=M, gr=G, fg=P)


def city():
    """21-25 เมืองจันทร์ดับ: พระจันทร์ดวงใหญ่ วัดทองยามค่ำ โคมแดง"""
    S = sky([(0, '#0c0f33'), (.3, '#1b1f5c'), (.52, '#363489'), (.7, '#6a50ae'), (.8, '#9a6cc0'), (1, '#9a6cc0')]); stars(S, 190, 160, ramp('#ffffff #b9c6ff #ffe9c4 #8f9cf0')); glow(S, 332, 78, 150, '#a9a6ff', 1.5, .62); moon(S, 332, 78, 40, ramp('#b7a9d8 #d5c7df #eedfd8 #fbf1d6 #fffceb'))
    C = Layer(); cr = ramp('#232767 #323382 #4a449c #6b5ab4 #9478c8 #c3a4dc'); wisps(C, 16, 50, 150, '#6a5cb8', 120)
    for x, y, w, h in ((30, 160, 210, 50), (300, 168, 180, 40), (540, 158, 240, 62), (820, 166, 150, 40), (420, 108, 120, 22)): cloud(C, x, y, w, h, cr, .4, 235)
    F = Layer(); mountains(F, 180, 34, 5, ramp('#262a6a #2f3278 #3d3d8a #4f4a9c'), '#6a56ac', .7); fr = haze(ramp('#2a2866 #38337a #4d428e #6b57a4 #9077ba'), '#6a56ac', .2); fg = haze(ramp('#5a4a86 #8a6a90 #c49a92 #f0cd96'), '#7a60b0', .35)
    for x, h, k in ((60, 70, 0), (110, 92, 1), (150, 58, 0), (320, 84, 0), (368, 60, 1), (520, 104, 1), (565, 66, 0), (610, 80, 0), (770, 90, 0), (815, 64, 1), (900, 76, 1)): prang(F, x, 200, h, fr, None, '#f0b860') if k else chedi(F, x, 200, h, fr, (.5, fg))
    A = Layer(); wl = haze(ramp('#2e2a62 #453d7c #675a98 #9084b4 #bcb2d0'), '#5a4aa0', .15); rf = ramp('#2c1d52 #472660 #6a336c #914878 #b8647e'); gd = ramp('#6a4468 #9a6860 #cf9a5c #f2c868 #ffeaa0')
    treeline(A, 196, 8, 7, ramp('#1b2358 #232f66 #2f3f76 #435588'), (3, 7))
    for x, w, h in ((190, 74, 72), (440, 90, 84), (700, 78, 74), (930, 70, 66)): temple(A, x, 208, w, h, wl, rf, gd, '#ffb850')
    chedi(A, 300, 208, 92, wl, (.5, gd)); chedi(A, 585, 208, 78, wl, (.5, gd)); chedi(A, 820, 208, 96, wl, (.5, gd)); treeline(A, 206, 4, 12, ramp('#161c4a #1e2857 #293766 #3a4b78'), (2, 5))
    M = Layer(); W2 = ramp('#262456 #3d3872 #5f5792 #8c84b4 #bdb6d2 #e6e0e8'); R2 = ramp('#2a1446 #4f1f54 #7c2f5c #ac4660 #d66f68'); G2 = ramp('#5c3454 #97604c #d19a48 #f7cc5c #fff0a4'); bl = ramp('#101c48 #17305a #21486a #356678 #5a8a86'); bk = ramp('#1f1840 #3a2a54 #5c456a #866a84')
    # กำแพงแก้ว
    M.rect(0, 192, W, 22, W2[2]); M.rect(0, 190, W, 3, W2[4]); M.rect(0, 193, W, 1, W2[1]); M.rect(0, 209, W, 5, W2[1]); M.rect(0, 209, W, 1, W2[3])
    for x in range(0, W, 16): M.rect(x + 5, 197, 6, 9, W2[1]); M.rect(x + 5, 197, 1, 9, W2[0]); M.rect(x + 6, 196, 4, 1, W2[1]); M.rect(x + 10, 198, 1, 8, W2[3])
    for x in range(0, W, 96): M.rect(x, 184, 10, 30, W2[3]); M.rect(x + 7, 184, 3, 30, W2[1]); M.rect(x, 184, 2, 30, W2[5]); M.rect(x - 2, 183, 14, 3, G2[3]); tower(M, x + 5, 183, 12, [(0, 4), (.3, 5), (.6, 2), (1, .5)], G2)
    temple(M, 250, 214, 150, 142, W2, R2, G2, '#ffb443'); chedi(M, 730, 214, 150, W2, (.44, G2)); temple(M, 540, 214, 104, 100, W2, R2, G2, '#ffb443')
    pk = ramp('#ffe6f4 #ffb8dc #ffffff'); tree(M, 100, 214, 104, 116, bl, bk, 8, pk); tree(M, 410, 214, 94, 100, bl, bk, 7, pk); tree(M, 850, 214, 112, 122, bl, bk, 9, pk); tree(M, 640, 214, 76, 80, bl, bk, 6, pk)
    for x in (20, 164, 336, 470, 612, 800, 930):
        M.rect(x, 158, 3, 56, bk[0]); M.rect(x, 158, 1, 56, bk[3]); M.rect(x - 7, 158, 17, 2, G2[2]); M.rect(x - 7, 158, 17, 1, G2[4])
        for s in (-6, 8): lantern(M, x + s, 172, 6, '#ff6a4a', '#8f1f3c'); 
        for s in (-6, 8): halo(M, x + s, 172, 26, '#ff9a5a', .5)
    G = Layer(); tiles(G, 211, ramp('#232052 #37316e #4c4588 #655da2 #837cba #aaa6d4'), ramp('#17305a #24506c #3f7680 #6aa094'))
    for x in (20, 164, 336, 470, 612, 800, 930): halo(G, x, 219, 34, '#ff9a6a', .34)
    P = Layer(); front(P, ramp('#080c2c #0e173e #162752 #234066 #386078'), ramp('#ffb8dc #e6d8ff'), .55, 17)
    return dict(sky=S, cloud=C, far=F, hill=A, mid=M, gr=G, fg=P)


def eclipse():
    """26-30 วังจันทรคราส: จันทร์ดำมีวงแสง เกาะลอย บัวและผลึกเรืองแสง"""
    S = sky([(0, '#0a0620'), (.25, '#1d0c40'), (.45, '#43155f'), (.6, '#7d2476'), (.72, '#c24480'), (.82, '#f08a86'), (1, '#f08a86')]); stars(S, 170, 170, ramp('#ffffff #ffc4ea #9fe8ff #c79cff'))
    glow(S, 240, 92, 175, '#d84ab0', 1.6, .75); glow(S, 240, 92, 84, '#ffd9b0', 1.1, .95)
    for i in range(44):   # แฉกแสงรอบจันทร์
        a = i / 44 * 2 * math.pi; l = R.uniform(52, 60 + 26 * (i % 4 == 0)); S.line(240 + math.cos(a) * 46, 92 + math.sin(a) * 46, 240 + math.cos(a) * l, 92 + math.sin(a) * l, '#ffe6c4')
    disc(S, 240, 92, 47, '#fff6e0'); disc(S, 240, 92, 45, '#ffc98a'); disc(S, 240, 92, 43, '#1a0a30'); disc(S, 243, 95, 38, '#12061f')
    C = Layer(); cr = ramp('#250f48 #3f1759 #66226c #96347a #cc5686 #f59a92'); wisps(C, 18, 60, 160, '#a03a84', 120)
    for x, y, w, h in ((10, 176, 240, 56), (290, 184, 200, 44), (520, 178, 250, 68), (800, 180, 170, 48)): cloud(C, x, y, w, h, cr, 0, 240)
    ir = ramp('#1c1140 #2f1d58 #4b2f74 #6f4a90 #9a6fae'); il = ramp('#10324e #17506a #238080 #46b092 #92e2a6'); pr = ramp('#241748 #3b2664 #5b3f84 #8662a6 #b58cc6 #e2bce0')
    def isle(L, x, y, w, h, rk, lf, hz=0):
        yy, xx = np.mgrid[0:int(h), 0:int(w)]; v = yy / h; n = n2(int(w), int(h), 7, 14, 3); prof = w / 2 * (1 - v ** 1.3) * (.8 + .4 * n); m = np.abs(xx - w / 2) < prof
        L.put(x - w / 2, y, m, shade(np.clip(.72 - (xx - w / 2) / w * .7 - v * .45 + (n - .5) * .9, .02, .98), rk)); foliage(L, x, y + 1, w * 1.02, 9, lf, (2, 4), 2.4)
        for i in range(int(w / 9)): X = x + R.uniform(-.45, .45) * w; [L.px(X + math.sin(j * .3) * 1, y + 3 + j, lf[2 if j % 3 else 4]) for j in range(int(R.uniform(5, h * .5)))]
    F = Layer(); mountains(F, 196, 46, 7, ramp('#2a1450 #3b1b5e #54266e #75357c'), '#b44a82', .7)
    hr, hl, hp = haze(ir, '#8a2f7c', .32), haze(il, '#8a2f7c', .3), haze(pr, '#8a2f7c', .28)
    for x, y, w, h, t in ((90, 118, 78, 46, 54), (380, 92, 50, 34, 34), (560, 132, 96, 52, 62), (800, 100, 66, 42, 46)): prang(F, x, y + 2, t, hp, None, '#ffb070'); isle(F, x, y, w, h, hr, hl)
    A = Layer(); 
    for x, h in ((60, 78), (240, 98), (290, 64), (470, 88), (650, 110), (700, 70), (880, 92)): prang(A, x, 206, h, haze(pr, '#7a2a78', .25), None, '#7fe8e0')
    treeline(A, 200, 8, 8, ramp('#1a1046 #241a56 #2c2f6a #35507c'), (3, 7))
    M = Layer(); cy = ramp('#1c5a8c #2a94b8 #58d4dc #b4fbf0 #ffffff'); mg = ramp('#6a1f7c #a8369c #e868b8 #ffb4dc #ffffff')
    def crystal(x, base, h, c):
        for dx, s, l in ((-6, .55, -.35), (6, .65, .32), (0, 1, .04)):
            hh = h * s; w = max(3, hh * .2)
            for j in range(int(hh)): v = j / hh; r = w / 2 * (1 if v < .72 else (1 - v) / .28); X = x + dx + l * j; n = int(2 * r) + 1; [M.px(X - r + i, base - j, c[3 if i < n * .3 else 2 if i < n * .55 else 1 if i < n * .85 else 0]) for i in range(n)]
        halo(M, x, base - h * .4, int(h * .9) + 6, c[2], .35)
    treeline(M, 209, 5, 12, ramp('#130c38 #1b1448 #20285c #2a4a70'), (3, 6))
    prang(M, 170, 214, 156, pr, il, '#7ff0e4'); prang(M, 116, 214, 96, pr, il, '#7ff0e4'); prang(M, 224, 214, 90, pr, il, '#7ff0e4'); prang(M, 620, 214, 132, pr, il, '#7ff0e4'); chedi(M, 700, 214, 100, pr); chedi(M, 400, 214, 118, pr)
    for x, d, k in ((170, 34, 1.), (116, 20, .6), (224, 20, .6), (620, 28, .85)): halo(M, x, 214 - 34 * k, d, '#7ff0e4', .45)
    for x, w in ((300, 9), (330, 9), (490, 9), (520, 9), (800, 10), (836, 10), (872, 10)):   # เสาหัก
        h = R.uniform(46, 92); tower(M, x, 214, h, [(0, w), (.08, w), (.081, w * .72), (.88, w * .66), (.89, w * .9), (1, w * .9)], pr, [(.081, .3), (.4, .12), (.89, .3)], 4, .2); foliage(M, x, 214 - h, w * 2.2, 8, il, (2, 3.4), 2)
    ph = ramp('#2a1048 #54186a #8c2a86 #c84a9c #f58cba'); bk = ramp('#1a0e34 #33204e #553a6c #83608e'); tree(M, 40, 214, 116, 120, ph, bk, 9, ramp('#ffc4e4 #ff8cc8')); tree(M, 560, 214, 90, 96, ph, bk, 7, ramp('#ffc4e4 #ff8cc8')); tree(M, 930, 214, 124, 120, ph, bk, 9, ramp('#ffc4e4 #ff8cc8')); tree(M, 760, 214, 84, 88, ph, bk, 7, ramp('#ffc4e4'))
    for x, h, c in ((80, 26, cy), (270, 34, mg), (360, 24, cy), (460, 38, cy), (585, 24, mg), (665, 30, cy), (740, 26, mg), (855, 36, cy)): crystal(x, 214, h, c)
    G = Layer(); tiles(G, 211, ramp('#1d1140 #311c5a #482b74 #64408e #8a5caa #b888c8'), ramp('#17506a #238c86 #5fd0a4 #b8f6c0'))
    for _ in range(16):   # อักขระเรืองแสงบนพื้น
        x, y = int(R.integers(W)), R.choice([218, 228, 240, 254]); [G.rect(x + a, y + b, c, 1, '#7ff0e4') for a, b, c in ((-5, 0, 11), (-3, 2, 2), (2, 2, 2), (-1, 3, 3), (-4, -2, 3), (2, -2, 3))]; halo(G, x, y, 15, '#58d4dc', .4)
    P = Layer(); front(P, ramp('#0a0522 #150a34 #221248 #3a1f62 #6a3486'), ramp('#7ff0e4 #ff9cd4'), .55, 17)
    return dict(sky=S, cloud=C, far=F, hill=A, mid=M, gr=G, fg=P)


SCENES = dict(meadow=meadow, forest=forest, beach=beach, village=village, city=city, eclipse=eclipse)
if __name__ == '__main__':
    for n in sys.argv[1:] or SCENES:
        R = np.random.default_rng(zlib.crc32(n.encode()))
        for k, l in SCENES[n]().items(): l.save(f'{n}_{k}')
        print(n, 'เสร็จ')
