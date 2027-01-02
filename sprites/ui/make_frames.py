"""วาดกรอบการ์ดฮีโร่ตามระดับ N R SR SSR UR (UR = กรอบ SSR ไล่สีรุ้ง)
รัน: py sprites/ui/make_frames.py   ได้ game/assets/ui/frames/<ระดับ> (การ์ด 3:4) และ <ระดับ>_sq (ช่องจัตุรัส)
N R เป็น SVG วาดด้วยโค้ด, SR SSR เป็นภาพ NovelAI พื้นใส art/novelai/frame_<ระดับ>.png (896x1152) บันทึกเป็น .webp
SR และ SSR ลายล้นออกนอกการ์ด: ภาพใหญ่กว่าการ์ดด้านละ M หน่วย (การ์ดกว้าง 120) ต้องตรงกับ inset ของ .fr.SR .fr.SSR ใน style.css
"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageOps
ROOT = Path(__file__).resolve().parents[2]
OUT, ART = ROOT / 'game' / 'assets', ROOT / 'art' / 'novelai'
DARK, M = '#140c22', 10
ST = f'stroke="{DARK}" stroke-width="1.6" stroke-linejoin="round"'


def lin(i, *stops, v=False):
    return f'<linearGradient id="{i}" x1="0" y1="0" x2="{0 if v else 1}" y2="1">' + ''.join(f'<stop offset="{o}" stop-color="{c}"/>' for o, c in stops) + '</linearGradient>'


def flat(rare, w, h):
    """N และ R: เรียบ อยู่ในการ์ด"""
    a, b, c = {'N': ('#e3e7ef', '#949cad', '#545c6e'), 'R': ('#d3f0ff', '#4b9fe8', '#1c4f97')}[rare]
    t = 5 if rare == 'N' else 6
    o = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}"><defs>{lin("g", (0, a), (.35, b), (.55, a), (.75, b), (1, c))}{lin("p", (0, a), (.6, b), (1, c))}</defs>'
    o += ring(w, h, 0, t + 1.5, DARK) + ring(w, h, 1.5, t, 'url(#g)')
    if rare == 'N':
        k = f'<path d="M1.5 1.5H15V8L8 15H1.5Z" fill="url(#p)" {ST}/><circle cx="7" cy="7" r="2.4" fill="{DARK}"/><circle cx="6.5" cy="6.5" r="1.2" fill="{a}"/>'
    else:
        o += f'<rect x="8.6" y="8.6" width="{w-17.2}" height="{h-17.2}" fill="none" stroke="{b}" stroke-width="1.4"/>'
        k = f'<path d="M1.5 1.5H27L20 9H14L9 14V20L1.5 27Z" fill="url(#p)" {ST}/><path d="M4 4H17L4 17Z" fill="{a}" opacity=".75"/>'
    return o + corners(k, w, h) + '</svg>'


def ring(w, h, i, j, fill):
    return f'<path d="M{i} {i}H{w-i}V{h-i}H{i}ZM{j} {j}V{h-j}H{w-j}V{j}Z" fill="{fill}"/>'


def corners(k, w, h):
    return f'<g id="c">{k}</g>' + ''.join(f'<use href="#c" transform="matrix({m})"/>' for m in (f'-1 0 0 1 {w} 0', f'1 0 0 -1 0 {h}', f'-1 0 0 -1 {w} {h}'))


# ---------- SR SSR: ภาพวาด NovelAI ตัดเป็นชิ้น (มุม ขอบ ลายบน ลายล่าง) ย่อแล้วประกอบใหม่ ขอบจึงบางได้ตามต้องการโดยลายไม่เบี้ยว
# box = ขอบนอกของแถบโลหะในต้นฉบับ (ซ้าย บน ขวา ล่าง), cut = ระยะที่พ้นมุมแล้ว, plain = ช่วง x ที่แถบบนไม่มีลาย, top/bot = กรอบของลายบนและล่าง
SRC = {
    'SSR': dict(box=(73, 68, 826, 1108), cut=155, plain=(155, 165), top=(166, 0, 733, 300), bot=(380, 960, 519, 1152)),
    'SR': dict(box=(23, 9, 873, 1141), cut=140, plain=(150, 240))}
# SR แถบในภาพหนา จึงย่อแถบแยก (BAR) แล้ววางลายที่ตัดตามเส้นรอบรูปทับด้วยขนาด SIZE จุดด้านล่างคือเส้นรอบรูปในต้นฉบับ ครึ่งซ้ายใช้กลับด้านเป็นครึ่งขวา
BAR = .175
WING = [(262, 38), (261, 20), (265, 6), (273, 1), (282, 3), (290, 12), (300, 22), (320, 35), (345, 49), (365, 54), (378, 55), (384, 62), (383, 70), (379, 78), (382, 92), (390, 105), (400, 113), (409, 119), (418, 121), (424, 138), (415, 146), (400, 151), (385, 152), (368, 146), (362, 140), (345, 136), (330, 128), (322, 115), (305, 108), (295, 100), (290, 88), (288, 76), (275, 60), (266, 48)]
GEM = [(441, 3), (448, 1), (456, 3), (503, 75), (503, 83), (456, 161), (448, 165), (440, 161), (392, 83), (392, 75)]
LOW = [(446, 1042), (497, 1097), (497, 1102), (463, 1138), (456, 1151), (437, 1151), (430, 1140), (397, 1102), (397, 1097)]
TIP = [(0, 8), (4, 1), (15, 0), (66, 0), (74, 6), (96, 78), (92, 83), (60, 85), (24, 71), (16, 69), (11, 62)]
TOE = [(93, 1065), (96, 1070), (88, 1095), (71, 1141), (66, 1146), (8, 1146), (1, 1140), (1, 1132), (14, 1080), (20, 1074), (60, 1069)]


def cutout(im, pts, k):
    x0, y0 = min(x for x, _ in pts), min(y for _, y in pts); x1, y1 = max(x for x, _ in pts), max(y for _, y in pts)
    m = Image.new('L', ((x1 - x0) * 4, (y1 - y0) * 4)); ImageDraw.Draw(m).polygon([((x - x0) * 4, (y - y0) * 4) for x, y in pts], fill=255)
    q = im.crop((x0, y0, x1, y1)); q.putalpha(ImageChops.multiply(q.getchannel('A'), m.resize(q.size, Image.LANCZOS)))
    return q.convert('RGBa').resize((round(q.width * k), round(q.height * k)), Image.LANCZOS).convert('RGBA')


def jewels(out, im, k):
    W, H = out.size
    for pts, y in ((TIP, 13), (TOE, H - 13 - round(81 * k))):
        q = cutout(im, pts, k); out.alpha_composite(q, (15, y)); out.alpha_composite(ImageOps.mirror(q), (W - 15 - q.width, y))
    q = cutout(im, WING, k); x = W // 2 - round((448 - 261) * k); y = 6
    out.alpha_composite(q, (x, y)); out.alpha_composite(ImageOps.mirror(q), (W - x - q.width, y))
    q = cutout(im, GEM, k); out.alpha_composite(q, ((W - q.width) // 2, y))
    q = cutout(im, LOW, k); out.alpha_composite(q, ((W - q.width) // 2, H - 14 - q.height))
PX = 3                                  # พิกเซลต่อหน่วย (การ์ดกว้าง 120 หน่วย)
SIZE = {'': .25, '_sq': .25}           # ขนาดลายเทียบต้นฉบับ ลดค่านี้ = กรอบบางลง


def painted(rare, w, h, k):
    im = Image.open(ART / f'frame_{rare}.png').convert('RGBA')
    im.putalpha(im.getchannel('A').point(lambda v: 0 if v < 24 else v))
    S, (W, H), big = SRC[rare], im.size, k
    if 'top' not in S:
        art, k = im.copy(), BAR
        im.paste(ImageOps.mirror(im.crop((0, 0, W // 2, H))), (W // 2, 0))      # แถบขวา = แถบซ้ายกลับด้าน แสงจะได้เท่ากัน
    (l, t, r, b), c, (p0, p1) = S['box'], S['cut'], S['plain']
    out = Image.new('RGBA', ((w + 2 * M) * PX, (h + 2 * M) * PX))
    OW, OH, m = out.width, out.height, M * PX - 3       # แถบโลหะยื่นนอกการ์ด 1 หน่วย ปิดขอบรูปสนิท
    X = [round(m - l * k), 0, 0, round(OW - m + (W - r) * k)]; X[1] = X[0] + round(c * k); X[2] = X[3] - round(c * k)
    Y = [round(m - t * k), 0, 0, round(OH - m + (H - b) * k)]; Y[1] = Y[0] + round(c * k); Y[2] = Y[3] - round(c * k)

    def put(src, dst):
        if dst[2] <= dst[0] or dst[3] <= dst[1]:
            return
        q = im.crop(src).convert('RGBa').resize((dst[2] - dst[0], dst[3] - dst[1]), Image.LANCZOS).convert('RGBA')
        x, y = max(0, -dst[0]), max(0, -dst[1]); out.alpha_composite(q, (max(0, dst[0]), max(0, dst[1])), (x, y))
    for sx, dx in (((0, c), (X[0], X[1])), ((W - c, W), (X[2], X[3]))):
        for sy, dy in (((0, c), (Y[0], Y[1])), ((c, H - c), (Y[1], Y[2])), ((H - c, H), (Y[2], Y[3]))):
            put((sx[0], sy[0], sx[1], sy[1]), (dx[0], dy[0], dx[1], dy[1]))
    put((p0, 0, p1, c), (X[1], Y[0], X[2], Y[1])); put((p0, H - c, p1, H), (X[1], Y[2], X[2], Y[3]))
    if 'top' not in S:
        jewels(out, art, big * 1.44)
        return out
    for (a, y0, e, y1), low in ((S['top'], 0), (S['bot'], 1)):
        n, q = round((e - a) * k), round((y1 - y0) * k); x = (OW - n) // 2; y = Y[3] - q if low else Y[0]
        put((a, y0, e, y1), (x, y, x + n, y + q))
    return out


def rainbow(im):
    """UR: กรอบ SSR ไล่สีรุ้งวนรอบกรอบ เก็บความสว่างของลายโลหะไว้"""
    a = np.array(im).astype(float); H, W = a.shape[:2]; y, x = np.mgrid[0:H, 0:W]; g = (np.arctan2((y - H / 2) / H, (x - W / 2) / W) / (2 * np.pi) + .62) % 1
    P = np.array([(255, 120, 170), (255, 200, 90), (130, 235, 170), (90, 190, 255), (170, 120, 255), (255, 120, 170)], float); i = np.minimum((g * 5).astype(int), 4); t = (g * 5 - i)[..., None]; c = P[i] * (1 - t) + P[i + 1] * t
    v = a[..., :3].max(-1, keepdims=True) / 255; s = (1 - a[..., :3].min(-1, keepdims=True) / np.maximum(a[..., :3].max(-1, keepdims=True), 1)); w = np.clip(1 - s * 1.1, 0, 1) ** 1.5
    a[..., :3] = np.clip((c * (1 - w) + 255 * w) * v ** .55, 0, 255); return Image.fromarray(a.astype(np.uint8))


for f, h in (('', 160), ('_sq', 120)):
    for r in 'NR':
        (OUT / f'ui/frames/{r}{f}.svg').write_text(flat(r, 120, h), encoding='utf8')
    for r in SRC:
        painted(r, 120, h, SIZE[f]).save(OUT / f'ui/frames/{r}{f}.webp', quality=88, method=6)
    rainbow(painted('SSR', 120, h, SIZE[f])).save(OUT / f'ui/frames/UR{f}.webp', quality=88, method=6)
print('10 frames')
