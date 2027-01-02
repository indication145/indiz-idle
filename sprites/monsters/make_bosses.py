"""ประกอบสไปรต์บอสตัวใหญ่ (รุ่น 2) -> game/assets/enemies/bosses/<id>.png ช่อง 208x208 เท้า y=196 แถว 0 idle แถว 1 attack
ต้นฉบับ PixelLab ใน boss/: <id>_base.png ภาพนิ่ง (edit-image-pixen จากภาพรุ่นเก่า), <id>_attack.png และ <id>_idle.png เฟรมเรียงแนวนอน (animate-with-text-v3)
รัน: py sprites/monsters/make_bosses.py [id ...]   แล้วใส่จำนวนเฟรมที่พิมพ์ออกมาในตาราง MON ใน game/view.js
"""
import sys, colorsys
from pathlib import Path
from PIL import Image
HERE = Path(__file__).parent; OUT = HERE.parents[1] / 'game' / 'assets'; C, FOOT = 208, 196
# เฟรม: (แถว, ลำดับ[, หายใจกี่พิกเซล])  a = attack, i = idle  ตัวที่ไม่มีแถบ idle ใช้เฟรมต้นของท่าโจมตีบวกท่าหายใจจากโค้ด (breath)
def pp(r, n): return [(r, k) for k in (*range(n), *range(n - 2, 0, -1))]
def br(r, *ks): return [(r, k, b) for k, b in zip(ks, (0, 1, 2, 3, 3, 2, 1, 0))]
PICK = {
    'golem':    (pp('i', 5), [('a', k) for k in (0, 3, 4, 5, 6, 7, 8, 9, 10)]),
    'reef':     (br('a', 1, 1, 1, 1, 1, 1, 1, 1), [('a', k) for k in range(1, 9)]),
    'night':    (br('a', 0, 0, 1, 1, 1, 1, 0, 0), [('a', k) for k in range(9)]),
    'cyclops':  (br('a', 0, 0, 1, 1, 1, 1, 0, 0), [('a', k) for k in (0, 2, 3, 4, 5, 6, 8, 0)]),
    'hydra':    (pp('i', 5), [('a', k) for k in range(9)]),
    'medusa':   (pp('i', 5), [('a', k) for k in range(9)]),
    'cerberus': ([('a', k) for k in (0, 1, 2, 1)], [('a', k) for k in range(9)]),
    'kraken':   (pp('i', 5), [('a', k) for k in range(9)]),
    'ladon':    (pp('i', 5), [('a', k) for k in range(9)]),
    'sphinx':   (br('a', 0, 0, 0, 0, 0, 0, 0, 0), [('a', k) for k in range(9)]),
    'typhon':   (br('a', 0, 0, 1, 1, 1, 1, 0, 0), [('a', k) for k in range(9)]),
    'mimic':    (pp('a', 4), [('a', k) for k in (0, 1, 3, 4, 5, 6, 8)]),
    'chimera':  (pp('a', 3), [('a', k) for k in (0, 1, 2, 3, 4, 5, 7, 8)]),
    'boreas':   (br('a', 0, 0, 1, 1, 1, 1, 0, 0), [('a', k) for k in (0, 1, 3, 4, 5, 7, 8, 0)]),
    'talos':    (br('a', 0, 0, 1, 1, 1, 1, 0, 0), [('a', k) for k in range(9)]),
    'minotaur': (br('a', 0, 0, 0, 0, 0, 0, 0, 0), [('a', k) for k in (0, 2, 3, 4, 5, 6, 7, 8)]),
}
# บอสที่ขยายใหญ่กว่าต้นฉบับ: (กี่เท่า, ขนาดช่องใหม่)  ต้องใส่ c และ f ใน MON ให้ตรง (f = เท้า = ช่อง - 12)
BIG = {b: (1.35, 288) for b in ('cyclops', 'hydra', 'medusa', 'cerberus', 'kraken', 'ladon', 'sphinx', 'typhon', 'mimic')}  # บอสดันเจี้ยนทุกตัว
# สีเอฟเฟกต์ที่ AI แถมมาและต้องลบ: ช่วงเฉดสี (องศา) ความสดขั้นต่ำ ความสว่างขั้นต่ำ
KEY = {'reef': (48, 70, .6, .85), 'hydra': (65, 130, .5, .5), 'cerberus': (75, 150, .5, .4)}
# เอฟเฟกต์สีเดียวเรียบ: (สี, ต่างได้เท่าไร, ก้อนใหญ่กว่ากี่พิกเซลจึงลบ)
FLAT = {'minotaur': [((220, 252, 251), 6, 14)], 'chimera': [((228, 252, 60), 20, 2), ((182, 199, 44), 12, 1)], 'boreas': [((32, 254, 243), 60, 1), ((122, 215, 127), 40, 1), ((80, 235, 185), 45, 1)]}

def flat(im, c, tol, big):
    px = im.load(); ok = lambda p: p[3] and max(abs(p[i] - c[i]) for i in range(3)) <= tol; seen = set()
    for y in range(C):
        for x in range(C):
            if (x, y) in seen or not ok(px[x, y]): continue
            part = [(x, y)]; seen.add((x, y))
            for a, b in part:
                for q in ((a + 1, b), (a - 1, b), (a, b + 1), (a, b - 1)):
                    if 0 <= q[0] < C and 0 <= q[1] < C and q not in seen and ok(px[q]): seen.add(q); part.append(q)
            if len(part) >= big:
                for q in part: px[q] = (0, 0, 0, 0)
    return im
def key(im, r):
    px = im.load()
    for y in range(C):
        for x in range(C):
            p = px[x, y]
            if p[3]:
                h, s, v = colorsys.rgb_to_hsv(*(c / 255 for c in p[:3]))
                if r[0] <= h * 360 <= r[1] and s >= r[2] and v >= r[3]: px[x, y] = (0, 0, 0, 0)
    return im
def specks(im, small=30):
    """ลบเศษลอยที่เล็กกว่า small พิกเซล"""
    px = im.load(); seen = set()
    for y in range(C):
        for x in range(C):
            if (x, y) in seen or px[x, y][3] < 20: continue
            st = [(x, y)]; seen.add((x, y)); part = []
            while st:
                a, b = st.pop(); part.append((a, b))
                for q in [(a + i, b + j) for i in (-1, 0, 1) for j in (-1, 0, 1)]:
                    if 0 <= q[0] < C and 0 <= q[1] < C and q not in seen and px[q][3] >= 20: seen.add(q); st.append(q)
            if len(part) < small:
                for q in part: px[q] = (0, 0, 0, 0)
    return im
def epx(im):
    """ขยาย 2 เท่าแบบ Scale2x ขอบเฉียงไม่เป็นขั้นบันได"""
    w, h = im.size; s = im.load(); o = Image.new('RGBA', (w * 2, h * 2)); d = o.load(); g = lambda x, y: s[min(max(x, 0), w - 1), min(max(y, 0), h - 1)]
    for y in range(h):
        for x in range(w):
            p, a, b, c, e = s[x, y], g(x, y - 1), g(x + 1, y), g(x - 1, y), g(x, y + 1)
            d[x * 2, y * 2] = a if c == a and c != e and a != b else p; d[x * 2 + 1, y * 2] = b if a == b and a != c and b != e else p
            d[x * 2, y * 2 + 1] = c if e == c and e != b and c != a else p; d[x * 2 + 1, y * 2 + 1] = e if b == e and b != a and e != c else p
    return o
def enlarge(im, z, cell):
    """ขยาย z เท่า วางในช่อง cell เท้าอยู่ที่ cell - 12"""
    k = round(C * z); b = epx(epx(im)).resize((k, k), Image.NEAREST); o = Image.new('RGBA', (cell, cell)); o.paste(b, ((cell - k) // 2, cell - 12 - round(FOOT * z))); return o
def breath(im, n, top, foot):
    """ยืดอกขึ้น n พิกเซลโดยซ้ำแถวช่วงกลางตัว เท้าอยู่ที่เดิม"""
    if not n: return im
    rows = [round(top + (foot - top) * f) for f in (.42, .5, .58)][:n]; o = Image.new('RGBA', im.size); y = C - 1; s = C - 1
    while y >= 0 and s >= 0:
        o.paste(im.crop((0, s, C, s + 1)), (0, y)); y -= 1
        if s in rows: o.paste(im.crop((0, s, C, s + 1)), (0, y)); y -= 1
        s -= 1
    return o

for mid in sys.argv[1:] or PICK:
    src = {r: Image.open(p).convert('RGBA') for r, n in (('a', 'attack'), ('i', 'idle')) if (p := HERE / 'boss' / f'{mid}_{n}.png').exists()}; memo = {}
    def frame(r, k):
        if (r, k) not in memo:
            f = src[r].crop((k * C, 0, k * C + C, C))
            if mid in KEY and k: f = key(f, KEY[mid])
            for z in FLAT.get(mid, ()) if k else (): f = flat(f, *z)
            f.putalpha(f.getchannel('A').point(lambda v: 255 if v > 110 else 0)); memo[r, k] = specks(f)
        return memo[r, k]
    rows = PICK[mid]; b = frame(*rows[0][0][:2]).getbbox(); dy = FOOT - b[3]; dx = C // 2 - (b[0] + b[2]) // 2
    z, cell = BIG.get(mid, (1, C)); out = Image.new('RGBA', (cell * max(map(len, rows)), cell * 2))
    for r, l in enumerate(rows):
        for n, (s, k, *up) in enumerate(l):
            f = Image.new('RGBA', (C, C)); f.paste(breath(frame(s, k), up[0] if up else 0, b[1], b[3]), (dx, dy)); out.paste(enlarge(f, z, cell) if z > 1 else f, (n * cell, r * cell))
    out.quantize(255, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE).save(OUT / f'enemies/bosses/{mid}.png', optimize=True)
    print(mid, 'idle', len(rows[0]), 'attack', len(rows[1]), 'h', round((b[3] - b[1]) * z), flush=True)
