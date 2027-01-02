# สร้างภาพร่างดาวม่วง (_purple) และดาวแดง (_red) จากภาพร่างปกติ: ย้อมชุดใหม่ + วงแสง/ปีก
# ใช้: py make_forms.py   (ต้องมี Pillow, numpy) ระบุชื่อฮีโร่เฉพาะตัวได้  ผลลัพธ์ลง game/assets/
# ถ้ามีภาพวาดชุดใหม่จริง ให้วางทับ heroes/sprites/<id>_<form>.png / heroes/art/<id>_<form>.webp ได้เลย แล้วอย่ารันไฟล์นี้ซ้ำกับตัวนั้น
import sys, math
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
A = Path(__file__).resolve().parents[2] / 'game' / 'assets'
IDS = sys.argv[1:] or ['suriyan', 'tharawadi', 'chandra', 'phana']
CELL = 192

def hsv(a):
    a = a / 255.; mx = a.max(-1); mn = a.min(-1); d = mx - mn; dd = np.where(d == 0, 1, d)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    h = np.where(mx == r, ((g - b) / dd) % 6, np.where(mx == g, (b - r) / dd + 2, (r - g) / dd + 4)) * 60
    return np.where(d == 0, 0, h), np.where(mx == 0, 0, d / np.where(mx == 0, 1, mx)), mx
def rgb(h, s, v):
    h = np.broadcast_to(h, v.shape); o = []
    for n in (5, 3, 1):
        k = (n + h / 60) % 6; o.append(v - v * s * np.clip(np.minimum(k, 4 - k), 0, 1))
    return np.stack(o, -1) * 255
def band(x, lo, hi, soft):
    if soft <= 0: return ((x >= lo) & (x <= hi)).astype(float)
    return np.clip((x - lo) / soft + .5, 0, 1) * np.clip((hi - x) / soft + .5, 0, 1)
def hband(h, lo, hi, soft):  # lo ติดลบได้ (ข้ามสีแดง)
    return np.maximum(band(h, lo, hi, soft), band(h - 360, lo, hi, soft))

# กฎ: (hue ต่ำ, สูง, sat ต่ำ, สูง, v ต่ำ, สูง, พื้นที่ฟังก์ชัน(x,y) หรือ None) -> (hue ใหม่, คูณ sat, บวก sat, คูณ v, บวก v)
low = lambda y0: (lambda x, y: y >= y0)
ANY = None
SPRITE = {
  'suriyan': {
    'armor': [(14, 48, .45, 1, .12, .9, low(94)), (27, 48, .45, 1, .9, 1, low(94))], 'cape': [(-22, 8, .5, 1, .2, 1, low(92))] },
  'tharawadi': {
    'cape': [(205, 232, .5, 1, .15, 1, low(88))], 'armor': [(200, 235, .04, .45, .3, 1, low(88))], 'crown': [(-25, 5, .3, 1, .25, 1, lambda x, y: y < 66)] },
  'chandra': {
    'robe': [(222, 243, .45, 1, .2, 1, ANY)] },
  'phana': {
    'hood': [(100, 175, .3, 1, .12, .72, ANY)],
    'leather': [(5, 38, .45, 1, .15, .85, lambda x, y: (y >= 92) | (x < 72) | (x > 128))] },
}
# ตัวสุริยันใต้หัว เว้นใบหน้าและปอยผมข้างแก้ม
SURI_BODY = lambda x, y: (y > .345) & (((x - .47) / .165) ** 2 + ((y - .335) / .088) ** 2 > 1)
ART = {
  'suriyan': {
    'armor': [(29, 62, .13, 1, .15, 1, SURI_BODY), (17, 65, .1, .85, .1, 1, SURI_BODY)], 'cape': [(-20, 14, .55, 1, .12, .85, low(.48))] },
  'tharawadi': {
    'cape': [(205, 240, .42, 1, .12, .95, low(.36))], 'crown': [(-25, 12, .25, 1, .3, 1, lambda x, y: y < .21)] },
  'chandra': {
    'robe': [(212, 254, .3, 1, .05, .55, ANY)] },
  'phana': {
    'hood': [(95, 178, .3, 1, .1, 1, lambda x, y: ~((y > .2) & (y < .31) & (x > .28) & (x < .58)))],
    'leather': [(-5, 28, .25, 1, .08, .62, low(.42))] },
}
COLOR = {  # ชุดของแต่ละร่าง
  'suriyan':   { 'purple': { 'armor': (262, .28, .02, 1.12, .04), 'cape': (274, .85, 0, 1.0, .02) },
                 'red':    { 'armor': (350, .35, .05, .5, .02),   'cape': (4, 1.1, .1, 1.25, .05) } },
  'tharawadi': { 'purple': { 'cape': (276, .85, 0, 1.0, .03), 'armor': (275, 1.1, .04, 1, 0), 'crown': (285, .8, 0, 1.0, 0) },
                 'red':    { 'cape': (352, 1.05, .05, 1.0, .05), 'armor': (345, .6, .1, .5, .02), 'crown': (42, 1.2, .15, 1.1, .05) } },
  'chandra':   { 'purple': { 'robe': (292, .3, 0, 1.75, .08) },
                 'red':    { 'robe': (350, 1.15, .08, 1.1, .02) } },
  'phana':     { 'purple': { 'hood': (272, 1.1, .05, 1.1, .02), 'leather': (235, .55, 0, .8, .03) },
                 'red':    { 'hood': (356, 1.25, .15, 1.2, .02), 'leather': (345, .35, .05, .55, .02) } },
}
GLOW = {'suriyan': ('#ffb52e', '#ff5a1f', '#fff0b0'), 'tharawadi': ('#54d3f2', '#2476d8', '#e6fbff'), 'chandra': ('#ff7ab0', '#a01e58', '#ffe3ee'), 'phana': ('#ffa04a', '#b8391f', '#ffe6a8')}

def dye(a, rules, cols, soft, norm):
    H, W = a.shape[:2]; y, x = np.mgrid[0:H, 0:W]
    if norm: x, y = x / W, y / H
    else: x, y = x % CELL, y % CELL
    h, s, v = hsv(a); out = a.astype(float)
    for name, rr in rules.items():
        m = np.zeros((H, W))
        for (h0, h1, s0, s1, v0, v1, reg) in rr:
            q = hband(h, h0, h1, 8 * soft) * band(s, s0, s1 + .2, .12 * soft) * band(v, v0, v1 + (.2 if v1 >= 1 else 0), .08 * soft)
            m = np.maximum(m, q if reg is None else q * reg(x, y))
        if soft: m = np.array(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.GaussianBlur(1.2))) / 255.  # กันรอยย้อมเป็นจุด
        nh, sm, sa, vm, va = cols[name]
        out += (rgb(nh, np.clip(s * sm + sa, 0, 1), np.clip(v * vm + va, 0, 1)) - out) * m[..., None]
    return np.clip(out, 0, 255).astype(np.uint8)

def head(c, i):  # จุดกลางหัวของเฟรม ใช้ยึดวงแสงและปีก
    a = np.array(c); h, s, v = hsv(a[..., :3].astype(float)); y, x = np.mgrid[0:CELL, 0:CELL]
    r = {'suriyan': (12, 26), 'tharawadi': (172, 190), 'chandra': (222, 246), 'phana': (110, 165)}[i]
    m = (a[..., 3] > 128) & (h > r[0]) & (h < r[1]) & (s > .4) & (v > .3) & (y < 92) & (x > 40) & (x < 140)
    return (np.median(x[m]), 68) if m.sum() > 60 else (92, 68)

def poly(d, p, f, o): d.polygon([(round(a), round(b)) for a, b in p], fill=f, outline=o)
def wing(d, x, y, side, k, c, flap, big):
    n = 5 if big else 3
    for j in range(n):  # ขนนกจากล่างขึ้นบน
        a = math.radians(-8 + j * (19 if big else 24) + flap * (4 + j * 2)); L = (34 + j * 8 if big else 26 + j * 8) * k
        dx, dy = side * math.cos(a), -math.sin(a); nx, ny = -dy, dx; w = 6.5
        tip = (x + dx * L, y + dy * L); mid = (x + dx * L * .62, y + dy * L * .62)
        poly(d, [(x, y), (mid[0] + nx * w, mid[1] + ny * w), tip, (mid[0] - nx * w, mid[1] - ny * w)], c[1], '#2a0d1c')
        poly(d, [(x + dx * L * .3, y + dy * L * .3), (mid[0] + nx * w * .4, mid[1] + ny * w * .4), (x + dx * (L - 5), y + dy * (L - 5)), (mid[0] - nx * w * .4, mid[1] - ny * w * .4)], c[0], None)
    d.rectangle([round(x) - 2, round(y) - 2, round(x) + 2, round(y) + 2], fill=c[2])
def halo(d, x, y, rot):
    R = 37
    d.ellipse([x - R - 1, y - R - 1, x + R + 1, y + R + 1], outline='#3b1766', width=5)
    d.ellipse([x - R + 1, y - R + 1, x + R - 1, y + R - 1], outline='#c58bff', width=2)
    for j in range(8):
        a = rot + j * math.pi / 4; px, py = x + math.cos(a) * R, y + math.sin(a) * R
        poly(d, [(px, py - 5), (px + 4, py), (px, py + 5), (px - 4, py)], '#f0dcff' if j % 2 else '#ffe07a', '#3b1766')

def sprites(i, form):
    src = Image.open(A / f'heroes/sprites/{i}.png').convert('RGBA'); a = np.array(src)
    a[..., :3] = dye(a[..., :3].astype(float), SPRITE[i], COLOR[i][form], 0, False); body = Image.fromarray(a); out = Image.new('RGBA', src.size)
    for r in range(src.height // CELL):
        cols = [c for c in range(src.width // CELL) if src.crop((c * CELL, r * CELL, (c + 1) * CELL, (r + 1) * CELL)).getbbox()]
        for c in cols:
            box = (c * CELL, r * CELL, (c + 1) * CELL, (r + 1) * CELL); cell = Image.new('RGBA', (CELL, CELL)); d = ImageDraw.Draw(cell)
            x, y = head(src.crop(box), i); ph = 2 * math.pi * c / len(cols)
            if form == 'purple': halo(d, round(x), y - 2, ph / 8 if r < 2 else 0)
            else: wing(d, x + 6, y + 36, 1, .95, GLOW[i], math.sin(ph), False); wing(d, x - 8, y + 36, -1, 1, GLOW[i], math.sin(ph), True)
            cell.alpha_composite(body.crop(box)); out.paste(cell, box[:2])
    out.save(A / f'heroes/sprites/{i}_{form}.png', optimize=True)

def rays(W, H, cx, cy, unit, form):  # พื้นรัศมีของร่าง ใช้ทั้งในภาพ art_ และฉากกว้าง form_<สี>.webp (make_bg.py) ให้ต่อกันสนิท
    y, x = np.mgrid[0:H, 0:W]; ang = np.arctan2(y - cy, x - cx); dist = np.hypot(x - cx, y - cy) / unit
    ray = (np.sin(ang * 14) > 0) * .13 * np.clip(dist * 3, 0, 1); t = np.clip(1.05 - dist * 1.25, 0, 1) + ray
    c0, c1 = [np.array(q, float) for q in (((44, 16, 84), (196, 140, 255)) if form == 'purple' else ((70, 6, 20), (255, 122, 84)))]
    return c0 + (c1 - c0) * np.clip(t, 0, 1)[..., None]

def backdrop(im, a, form, holes=(), glow=False):  # im = ภาพพื้นขาว, a = พิกเซลที่จะใช้จริง, glow = พื้นมีแสงฟุ้ง/สะเก็ดไฟ
    W, H = im.size
    # พื้นขาวนอกตัวละคร: ไล่จากขอบภาพ
    white = Image.fromarray(((np.array(im).min(-1) > 244) * 255).astype(np.uint8)); pad = Image.new('L', (W + 2, H + 2), 255); pad.paste(white, (1, 1))
    if glow:  # แสงสีอุ่นสว่างนับเป็นพื้นด้วย
        n = np.array(im).astype(int); white = Image.fromarray((((n[..., 0] > 228) & (n[..., 1] > 135) & (n[..., 0] + 10 >= n[..., 2])) * 255).astype(np.uint8)); pad.paste(white, (1, 1))
    ImageDraw.floodfill(pad, (0, 0), 128)
    pure = np.array(im).min(-1) >= 253  # ช่องขาวที่ถูกล้อมไว้ เช่น ในคันธนู ระหว่างปอยผม
    for yy in range(4, H, 7):
        for xx in range(4, W, 7):
            if pure[yy - 3:yy + 4, xx - 3:xx + 4].all() and pad.getpixel((xx + 1, yy + 1)) == 255: ImageDraw.floodfill(pad, (xx + 1, yy + 1), 128)
    for q in holes:  # จุดเดียวอาจตกบนเส้นขอบ จึงหาพิกเซลขาวรอบๆ
        for dy in range(-6, 7):
            for dx in range(-6, 7):
                if pad.getpixel((q[0] + dx + 1, q[1] + dy + 1)) == 255: ImageDraw.floodfill(pad, (q[0] + dx + 1, q[1] + dy + 1), 128)
    bg = pad.crop((1, 1, W + 1, H + 1)).point(lambda v: 255 if v == 128 else 0)
    m = np.array(bg.filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(.8))).astype(float)[..., None] / 255
    B = rays(W, H, W / 2, H * .36, H, form)
    if glow:  # ถอดสีขาวออกเป็นความใส เหลือเฉพาะเนื้อแสง วางบนพื้นใหม่
        k = a.min(-1, keepdims=True) / 255; return Image.fromarray(np.clip(a * (1 - m) + (a - 255 * k + B * k) * m, 0, 255).astype(np.uint8))
    # คูณสีพื้นเข้ากับขอบภาพ จะได้ไม่มีเส้นขาวรอบตัว
    return Image.fromarray(np.clip(a * (1 - m) + B * m * np.clip(a / 255, .0, 1), 0, 255).astype(np.uint8))

REAL = {(h, f) for h in ('suriyan', 'tharawadi', 'chandra', 'phana', 'pan', 'chloris', 'triton', 'hestia', 'thetis', 'nyx', 'hephaestus', 'selene', 'lycaon', 'hypnos', 'circe', 'orion', 'eos', 'proteus', 'atalanta', 'glaucus', 'asteria', 'artemis', 'achilles', 'prometheus', 'medea', 'dionysus', 'atlas', 'hades', 'theia', 'heracles') for f in ('purple', 'red')}  # ร่างที่ใช้ภาพวาดชุดจริงแล้ว ห้ามสร้างทับ
def art(i, form):
    im = Image.open(A / f'heroes/art/{i}.webp').convert('RGB')
    backdrop(im, dye(np.array(im).astype(float), ART[i], COLOR[i][form], 1, True).astype(float), form).save(A / f'heroes/art/{i}_{form}.webp', quality=86, method=6)

if __name__ == '__main__':
    for i in IDS:
        for f in ('purple', 'red'):
            if (i, f) not in REAL: sprites(i, f); art(i, f)
