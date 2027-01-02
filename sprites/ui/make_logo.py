"""โลโก้เกม: วาดจากเส้นในไฟล์นี้ (พิกัดตามแบบที่ผู้ใช้ส่ง art/poster/logo_ref.png กว้าง 319)
รัน: py sprites/ui/make_logo.py
ได้  art/poster/logo.png (ใหญ่ พื้นใส)  game/assets/screens/logo.webp (ในเกม)
     game/assets/app/icon.png (แท็บเบราว์เซอร์)  game/assets/app/icon_app.png (ไอคอนบนจอมือถือ)
ต้องมี numpy กับ Pillow"""
import re, random
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[2]
X0, Y0, W, H = 10, -4, 297, 194      # กรอบภาพในพิกัดแบบ
S = 14                               # พิกเซลต่อหน่วยตอนวาด (ย่อครึ่งหนึ่งตอนบันทึก)
CX = 158.2                           # แกนกลางของดาบ
SIZE = (W * S, H * S)

LETTERS = [
    # I ตัวแรก มีปีกซ้าย
    'M18.3,45 Q23,50 33,51.8 Q60,53.2 94,54.2 Q83,58 79,63 Q76.3,66 76,72 L76,88 Q77,94.5 89,99.4 Q80,96.6 71,96.5 Q63,96.6 56.3,98.8 Q65.5,94.5 66.5,89 L66.5,68 Q66.5,63 65,60 Q50,57.4 36,57.2 L30,59 Q23,53.5 18.3,45Z',
    # N
    'M81,63 L84.8,63 L101,87 L101,65 Q100.4,59.6 93.8,57.2 Q99.6,56.4 101.8,60.4 Q104,55 110,55 Q105.2,59.5 105.2,66 L105.2,97 L104.6,101 L102.6,99.6 L85.6,73.5 L85.6,92 Q86,96 89,99.4 Q81.6,97 81,91 Z',
    # D
    'M105.8,64 L121,64 Q134.5,65 134.5,79.5 Q134.5,96 119,97 L112,97 Q108,98 105,100.7 Q108.5,95 108.5,90 L108.5,71 Q108.3,66 105.8,64Z M115.3,68.2 L118.6,68.2 Q127.6,69.4 127.6,80 Q127.6,91.6 119,92.8 L115.3,92.8Z',
    # I
    'M131,64 L145.2,64 Q142.3,67 142.3,72 L142.3,89 Q142.5,94 145.2,96.7 Q137,95.8 130,99.1 Q135.7,94.4 135.7,89 L135.7,72 Q135.5,66.6 131,64Z',
    # Z
    'M149,63.3 L174.6,63.3 Q171,65 169.2,68 L153.8,93 L162.4,93 Q166.4,92.4 167.2,83.8 Q168.4,92 171.4,97.8 L151,97.8 Q147,98 143.2,100.8 Q147.8,95.4 149.4,92.4 L163.6,68.8 L153.6,68.8 Q147.6,69.8 143.8,80.4 Q145.8,70 149,63.3Z',
    # I ของ IDLE
    'M177,63 L181.2,63.2 Q183,57 192,54.8 Q187,60 186.7,67 L186.7,89 Q186.9,94.4 189.6,97 Q180,97 172,101.6 Q179.6,96 180.2,89 L180.2,71 Q180,65.8 177,63Z',
    # D
    'M187.4,64 L203,64 Q216.5,65 216.5,79.5 Q216.5,96 201,97 L193.6,97 Q190.6,97.6 188.4,99 Q190.2,95 190.2,90 L190.2,71 Q190,66 187.4,64Z M196.6,68.2 L200.4,68.2 Q208.8,69.4 208.8,80 Q208.8,91.6 200.8,92.8 L196.6,92.8Z',
    # L
    'M211.4,63 Q216,62.2 218,66.4 Q219.6,61 226,61 Q222.4,64 222.3,70 L222.3,93 L227.6,93 Q230.6,92 231.2,83.4 Q231.8,93 233.6,97.8 L219,97.8 Q215,98 211.4,101.1 Q216.1,95.4 216.1,90 L216.1,71 Q215.8,65.6 211.4,63Z',
    # E
    'M229.5,63.3 L248.6,63.8 Q250,67 250.8,73.2 Q248.6,68.6 244.6,68.4 L240.7,68.4 L240.7,78 L244.4,78 Q247,78 247.9,75.8 L247.9,85.2 Q247,82.6 244.4,82.6 L240.7,82.6 L240.7,93 L246.4,93 Q250,92 250.1,83.4 Q251.8,92 254.6,97.9 L238,97.9 Q235,98 231.8,100.9 Q234.9,95.4 234.9,90 L234.9,71 Q234.5,65.6 229.5,63.3Z',
    # ปีกขวาบน E
    'M220.3,54.2 L260,52.5 Q275,52 283,51 Q291,49.5 298,45 Q294,53.5 286.5,59 L281,57.1 Q265,57.4 250,59 L243,60 Q239.8,61 239.8,65 Q236,61 229.5,58.5 Z',
]
ROD = ['M50,108.6 Q54,102.4 58.6,102.5 Q61,102.6 64,103.5 L254,103.5 Q257,102.6 259.4,102.5 Q264,102.4 268,108.6 Q263.4,105.2 259,105.4 L254,105.9 L64,105.9 L59,105.4 Q54.6,105.2 50,108.6Z'] + [
    f'M{x-w},104.7 Q{x-w*.4},103.9 {x-h*.75},{104.7-h*.75} L{x},{104.7-h} L{x+h*.75},{104.7-h*.75} Q{x+w*.4},103.9 {x+w},104.7 Q{x+w*.4},105.5 {x+h*.75},{104.7+h*.75} L{x},{104.7+h} L{x-h*.75},{104.7+h*.75} Q{x-w*.4},105.5 {x-w},104.7Z'
    for x, w, h in [(70.5, 8, 3.7), (136, 9, 3.7), (158.2, 5, 2.2), (180.4, 9, 3.7), (247.5, 8, 3.7)]]

# ดาบ: ครึ่งขวา (ห่างจากแกน, y) ขอบนอกกับขอบคริสตัล
OUT = [(0, 1.8), (17.4, 50), (10.6, 65), (15.4, 76.4), (10.4, 94), (10.4, 105), (15.8, 109), (9.4, 141), (0, 184)]
INN = [(0, 24), (8.8, 48), (7.2, 62), (8.2, 76), (5.6, 96), (6, 103), (7.6, 113), (5, 128), (0, 139)]
SHARDS = [[(140, 23), (145.6, 23.8), (148.2, 27.6), (145, 29.4)], [(143.4, 33.6), (146, 37), (144.4, 41.6), (142.4, 38)],
          [(128.8, 40.4), (138, 36.8), (143, 41), (137.4, 45.6)]]
SHARDS += [[(2 * CX - x + .3, y - .4) for x, y in s] for s in SHARDS]
WINGS = [[(38, 57.9), (51, 58.2), (65, 60.3), (61.4, 66.6)], [(278.6, 58), (256, 59.2), (241.4, 61), (241.6, 63.9), (250.6, 66.6)]]


def flat(d, n=14):
    """เส้น SVG (M L Q Z) เป็นรายการรูปปิด"""
    out, cur, p = [], [], None
    for c, a in re.findall(r'([MLQZ])([^MLQZ]*)', d):
        v = [float(t) for t in re.findall(r'-?\d*\.?\d+', a)]
        pts = list(zip(v[::2], v[1::2]))
        if c == 'M': cur = [pts[0]]
        elif c == 'L': cur += pts
        elif c == 'Q':
            (x1, y1), (x2, y2) = pts; x0, y0 = p
            cur += [((1-t)**2*x0+2*t*(1-t)*x1+t*t*x2, (1-t)**2*y0+2*t*(1-t)*y1+t*t*y2) for t in (i/n for i in range(1, n+1))]
        else: out.append(cur)
        if c != 'Z': p = cur[-1]
    return out


px = lambda pts: [((x - X0) * S, (y - Y0) * S) for x, y in pts]
clear = lambda: Image.new('RGBA', SIZE)
lerp = lambda a, b, t: a + (b - a) * t


def ramp(v, stops):
    k = [s[0] for s in stops]
    return np.stack([np.interp(v, k, [s[1][i] for s in stops]) for i in range(3)], -1)


CHROME = [(44, (246, 236, 228)), (57, (206, 188, 176)), (64, (250, 243, 236)), (72, (228, 216, 207)), (82.6, (255, 255, 255)),
          (83.2, (188, 166, 150)), (91, (232, 220, 210)), (95, (255, 252, 246)), (101, (206, 184, 164))]
GOLD = [(100, (250, 224, 150)), (103.4, (222, 182, 104)), (105, (176, 130, 62)), (109, (120, 80, 36))]


def metal(img, d, stops, rim, edge, bev, amp):
    """สลักรูปให้มีขอบเอียง: หาเส้นขอบที่ใกล้ที่สุดของทุกจุด แล้วลงแสงจากซ้ายบน"""
    loops = flat(d)
    xs = [x for l in loops for x, _ in l]; ys = [y for l in loops for _, y in l]
    x0, x1 = int((min(xs)-X0)*S)-2, int((max(xs)-X0)*S)+3
    y0, y1 = int((min(ys)-Y0)*S)-2, int((max(ys)-Y0)*S)+3
    m = Image.new('L', (x1-x0, y1-y0)); dr = ImageDraw.Draw(m)
    for i, l in enumerate(loops): dr.polygon([(a-x0, b-y0) for a, b in px(l)], fill=0 if i else 255)
    iy, ix = np.nonzero(np.array(m))
    qx, qy = (ix + x0 + .5)/S + X0, (iy + y0 + .5)/S + Y0
    best = np.full(len(qx), 1e9); nx = np.zeros(len(qx)); ny = np.zeros(len(qx))
    for l in loops:
        for (ax, ay), (bx, by) in zip(l, l[1:] + l[:1]):
            ex, ey = bx-ax, by-ay; L = ex*ex+ey*ey
            if L < 1e-9: continue
            t = np.clip(((qx-ax)*ex+(qy-ay)*ey)/L, 0, 1)
            dx, dy = ax+t*ex-qx, ay+t*ey-qy; r = np.hypot(dx, dy); k = r < best
            best[k] = r[k]; nx[k] = dx[k]/(r[k]+1e-6); ny[k] = dy[k]/(r[k]+1e-6)
    col = ramp(qy, stops)
    slope = np.clip((bev - best)/(bev*.25), 0, 1)             # หน้าเอียงถึงระยะ bev จากนั้นเรียบ
    light = (-.55*nx - .83*ny) * slope
    col = np.where(light[:, None] > 0, lerp(col, 255, light[:, None]*amp*.9), col*(1 + light[:, None]*amp))
    e = ramp(-.4*nx - .9*ny, edge)                            # ขอบทองบาง
    col = lerp(e, col, np.clip((best-rim)*S/2, 0, 1)[:, None])
    a = np.zeros((y1-y0, x1-x0, 4), np.uint8); a[iy, ix, :3] = np.clip(col, 0, 255); a[iy, ix, 3] = 255
    img.alpha_composite(Image.fromarray(a), (x0, y0))


VIO = [(58, 22, 118), (84, 40, 160), (118, 66, 206), (150, 98, 232), (186, 140, 250), (222, 184, 255), (246, 228, 255), (240, 164, 246)]


def gem(dr, outline, heart, rnd, line=True):
    """คริสตัล: หน้าเหลี่ยมพัดออกจากจุดใจกลาง สลับสีเข้มอ่อน"""
    pts = []
    for a, b in zip(outline, outline[1:] + outline[:1]):
        pts.append(a)
        if np.hypot(a[0]-b[0], a[1]-b[1]) > 9: pts.append(((a[0]+b[0])/2, (a[1]+b[1])/2))
    n = len(pts)
    ring = [(lerp(heart[0], p[0], q), lerp(heart[1], p[1], q)) for p, q in ((p, rnd.uniform(.38, .62)) for p in pts)]
    for i in range(n):
        j = (i+1) % n
        for tri, pal in (([pts[i], pts[j], ring[i]], VIO[:5]), ([pts[j], ring[j], ring[i]], VIO[1:6]), ([ring[i], ring[j], heart], VIO[3:])):
            dr.polygon(px(tri), fill=rnd.choice(pal))
    if line:
        for i in range(n):
            dr.line(px([pts[i], ring[i]]), fill=(226, 196, 255, 255), width=S//7)
            dr.line(px([ring[i], ring[(i+1) % n]]), fill=(240, 218, 255, 255), width=S//9)


def glow(img, c, r, col, k):
    g = clear(); ImageDraw.Draw(g).ellipse([*px([(c[0]-r, c[1]-r)])[0], *px([(c[0]+r, c[1]+r)])[0]], fill=col+(k,))
    img.alpha_composite(g.filter(ImageFilter.GaussianBlur(r*S*.6)))


def star(img, c, r):
    d = clear(); q = ImageDraw.Draw(d); t = r*.07
    for ax in ((1, 0), (0, 1)):
        k = r if ax[1] else r*.6
        q.polygon(px([(c[0]-ax[0]*k, c[1]-ax[1]*k), (c[0]+ax[1]*t, c[1]+ax[0]*t), (c[0]+ax[0]*k, c[1]+ax[1]*k), (c[0]-ax[1]*t, c[1]-ax[0]*t)]), fill=(255, 255, 255, 255))
    img.alpha_composite(d.filter(ImageFilter.GaussianBlur(S*.5))); img.alpha_composite(d)


def blade(img):
    d = clear(); q = ImageDraw.Draw(d)
    for side in (-1, 1):
        at = lambda p: (CX + side*p[0], p[1])
        for i in range(len(OUT)-1):
            a, b, c, e = OUT[i], OUT[i+1], INN[i+1], INN[i]
            dx, dy = b[0]-a[0], b[1]-a[1]; L = np.hypot(dx, dy)
            v = 176 + 62*(-.55*side*dy/L + .83*dx/L)                    # หน้าเอียงด้านนอก
            hue = lambda k: tuple(int(min(255, max(0, k*m))) for m in (.98, .985, 1.05))
            ma, mb = [((p[0]*.45+r[0]*.55), (p[1]*.45+r[1]*.55)) for p, r in ((a, e), (b, c))]
            q.polygon(px(map(at, (a, b, mb, ma))), fill=hue(v))
            q.polygon(px(map(at, (ma, mb, c, e))), fill=hue(v*.78 if side > 0 else v*1.16))
            q.line(px(map(at, (ma, mb))), fill=(255, 255, 255, 255), width=S//6)
            q.line(px(map(at, (b, mb))), fill=(250, 250, 255, 255), width=S//8)
    out = [(CX+x, y) for x, y in OUT] + [(CX-x, y) for x, y in OUT[-2:0:-1]]
    q.line(px(out + out[:1]), fill=(92, 88, 120, 255), width=S//4, joint='curve')
    rnd = random.Random(11)
    for i, j, h in ((0, 2, 47), (2, 4, 79), (4, 8, 114)):                # คริสตัล 3 ท่อน
        half = INN[i:j+1]
        o = [(CX+x, y) for x, y in half] + [(CX-x, y) for x, y in half[::-1] if x]
        gem(q, o, (CX-.8, h), rnd)
    inn = [(CX+x, y) for x, y in INN] + [(CX-x, y) for x, y in INN[-2:0:-1]]
    q.line(px(inn + inn[:1]), fill=(70, 62, 100, 255), width=S//3, joint='curve')
    img.alpha_composite(d)
    for y, r in ((47, 4), (114, 4.5)): glow(img, (CX-.8, y), r, (255, 232, 255), 210)


def sun(img, c, r):
    n, d = 8, []
    for i in range(n):                                                  # เปลวแฉกโค้ง สลับยาวสั้น
        a = i*np.pi/4 - np.pi/2; far = r*(2.95 if i % 2 == 0 else 2.6)
        P = lambda ang, k: f'{c[0]+np.cos(ang)*k:.3f},{c[1]+np.sin(ang)*k:.3f}'
        d.append(f'M{P(a-.36, r*.95)} Q{P(a-.34, r*1.75)} {P(a-.02, r*2.05)} Q{P(a+.14, r*2.4)} {P(a+.02, far)} Q{P(a+.36, r*2.35)} {P(a+.26, r*1.8)} Q{P(a+.2, r*1.4)} {P(a+.4, r*.95)}Z')
    stops = [(c[1]-3*r, (246, 220, 150)), (c[1], (214, 176, 104)), (c[1]+3*r, (150, 108, 56))]
    edge = [(-1, (84, 54, 24)), (1, (255, 240, 190))]
    for p in d: metal(img, p, stops, .22, edge, 1.1, .5)
    disc = 'M' + ' L'.join(f'{c[0]+np.cos(t)*r*1.12:.3f},{c[1]+np.sin(t)*r*1.12:.3f}' for t in np.linspace(0, 2*np.pi, 72, False)) + 'Z'
    metal(img, disc, [(c[1]-r, (250, 226, 160)), (c[1]+r, (190, 146, 80))], .3, edge, 1.4, .45)


def ring(img):
    y, x = np.mgrid[0:SIZE[1], 0:SIZE[0]].astype(np.float32); x = x/S + X0; y = y/S + Y0
    a = np.clip((51 - np.hypot(x-162.5, y-84))*S, 0, 1) * np.clip((np.hypot(x-165, y-81.6) - 46.9)*S, 0, 1)
    t = np.hypot(x-162.5, y-84) - 49
    col = ramp(y - x*.35 + 40*np.sin(np.arctan2(y-84, x-162.5)*2), [(-40, (226, 186, 104)), (40, (150, 108, 52)), (110, (214, 172, 94))])
    col = lerp(col, 255, np.clip(1-abs(t-1.5)/.5, 0, 1)[..., None]*.45)
    # วงโคจรเส้นบาง กับลูกกลม 2 ลูก
    r = np.hypot(x-161, y-82); ang = np.degrees(np.arctan2(y-82, x-161)) % 360
    b = np.clip((.26 - abs(r-69))*S, 0, 1) * ((ang > 4) & (ang < 206)) * .8
    al = np.maximum(a, b); col = np.where((b > a)[..., None], np.array([206, 170, 104.]), col)
    img.alpha_composite(Image.fromarray(np.dstack([col, al*255]).clip(0, 255).astype(np.uint8)))
    for th in (206, 34):
        cx, cy, k = 161+69*np.cos(np.radians(th)), 82+69*np.sin(np.radians(th)), 2.4
        dot = 'M' + ' L'.join(f'{cx+k*np.cos(t):.3f},{cy+k*np.sin(t):.3f}' for t in np.linspace(0, 2*np.pi, 48, False)) + 'Z'
        metal(img, dot, [(cy-k, (248, 222, 156)), (cy+k, (170, 126, 64))], .2, [(-1, (92, 60, 28)), (1, (255, 240, 190))], 1.6, .5)


def shade(img, src, r, k, col=(24, 12, 52)):
    """เงาม่วงเข้มรอบรูป ให้อ่านออกบนฉากทุกสี"""
    a = src.getchannel('A').filter(ImageFilter.GaussianBlur(r*S))
    a = a.point(lambda v: min(255, int(v*k)))
    s = Image.new('RGBA', SIZE, col+(0,)); s.putalpha(a); img.alpha_composite(s)


def build():
    rnd = random.Random(5)
    back, sword, text = clear(), clear(), clear()
    ring(back)
    q = ImageDraw.Draw(sword)
    for s in SHARDS: gem(q, s, tuple(np.mean(s, 0)), rnd)
    blade(sword); sun(sword, (CX, 150), 5)
    q = ImageDraw.Draw(text)
    for s in WINGS: gem(q, s, tuple(np.mean(s, 0)), rnd)
    edge = [(-1, (92, 56, 26)), (0, (168, 120, 62)), (1, (246, 214, 142))]
    for d in ROD: metal(text, d, GOLD, .3, [(-1, (74, 44, 20)), (1, (250, 222, 150))], 1.3, .45)
    for d in LETTERS: metal(text, d, CHROME, .62, edge, 2.5, .3)
    star(text, (71.5, 82), 7); star(text, (284.5, 54.4), 5); star(text, (CX, 104.7), 5)
    img = clear()
    shade(img, back, 1.6, .7); img.alpha_composite(back)
    shade(img, sword, 2.6, 1.0); img.alpha_composite(sword)
    shade(img, text, 3.6, 1.35); shade(img, text, .8, 1.3); img.alpha_composite(text)
    return img


def icon(n, app=False):
    """ไอคอนเล็ก: คริสตัลบนดาบแบบเหลี่ยมใหญ่ ให้ดูออกแม้เหลือ 16 พิกเซล"""
    k = 1024; im = Image.new('RGBA', (k, k)); q = ImageDraw.Draw(im); z = .72 if app else 1
    at = lambda x, y, m=1: (k/2 + x*m*z*k/2, k/2 + (y*m + (m-1)*.18)*z*k/2)
    if app:
        g = np.linspace(0, 1, k)[:, None]
        bg = np.array([92, 48, 140]) * (1-g) + np.array([26, 14, 56]) * g
        im.paste(Image.fromarray(np.repeat(bg[:, None], k, 1).astype(np.uint8)))
    kite = [(0, -1), (.74, -.18), (0, 1), (-.74, -.18)]
    poly = lambda m: [at(x, y, m) for x, y in kite]
    q.polygon(poly(.995), fill=(58, 30, 96))                             # ขอบเข้ม เห็นชัดบนแท็บสีอ่อน
    A, B = poly(.93), poly(.66)
    for i, c in enumerate([(206, 206, 226), (150, 148, 178), (222, 222, 238), (255, 255, 255)]):
        j = (i+1) % 4; q.polygon([A[i], A[j], B[j], B[i]], fill=c)
    t, r, b, l = B; c, w = at(-.04, -.2), at(.12, -.36)
    for tri, col in (([t, r, c], (128, 66, 220)), ([r, b, c], (78, 34, 158)), ([b, l, c], (146, 84, 240)), ([l, t, c], (222, 178, 255))):
        q.polygon(tri, fill=col)
    q.polygon([t, w, c], fill=(255, 240, 255))
    return im.resize((n, n), Image.LANCZOS)


if __name__ == '__main__':
    im = build().resize((W*S//2, H*S//2), Image.LANCZOS)
    im.save(ROOT/'art/poster/logo.png')
    g = im.resize((1040, round(1040*H/W)), Image.LANCZOS); g.save(ROOT/'game/assets/screens/logo.webp', quality=88, method=6)
    print(im.size, g.size, (ROOT/'game/assets/screens/logo.webp').stat().st_size//1024, 'KB')
    icon(96).save(ROOT/'game/assets/app/icon.png', optimize=True)
    for n, f in ((180, ''), (192, '192'), (512, '512')): icon(n, True).convert('RGB').save(ROOT/f'game/assets/app/icon_app{f}.png', optimize=True) # 180 = iPhone, 192 512 = Android (game/manifest.json)
