# รูป "รูนสุ่มชุด" ของรางวัล: เม็ดรูนจริงของเกม ลบตราออกแล้วใส่ ? แทน -> game/assets/items/runes/any.png
# รัน: py sprites/runes/make_any.py [แบบ]   ไม่ใส่ = แบบที่ผู้ใช้เลือก (PICK)   ใส่โฟลเดอร์ = วาดทุกแบบลงโฟลเดอร์นั้นไว้เทียบ
import colorsys, sys
from pathlib import Path
from PIL import Image, ImageChops, ImageFilter
A = Path(__file__).resolve().parents[2] / 'game/assets'
PICK = 1
FACE = [(24, 8), (35, 8), (46, 20), (46, 38), (35, 50), (24, 50), (14, 38), (14, 20)]  # ขอบหน้าตัดด้านในของเม็ด
Q = ['..######..', '.########.', '###....###', '###....###', '.......###', '......###.', '.....###..', '....###...', '....###...', '....###...', '..........', '....###...', '....###...', '....###...']

def blank(c):
    """เม็ดเปล่าไม่มีตรา: จุดที่เป็นตรา (สว่างหรือเพี้ยนจากสีหน้าตัด) ถมด้วยสีหน้าตัด"""
    m = Image.open(A / f'items/runes/ruin_{c}.png').convert('RGBA'); p = m.load(); face = max(m.crop((16, 14, 44, 46)).getcolors(4000))[1]
    for y in range(10, 49):
        for x in range(12, 49):
            if abs(x - 30) < 16 and abs(y - 29) < 19 and abs(x - 30) + abs(y - 29) < 27 and p[x, y][3]: p[x, y] = face
    return m

def mark(size, at, k=1, fill='#ffffff', edge='#1a1130'):
    """เครื่องหมาย ? แบบพิกเซล มีขอบเข้ม"""
    g = Image.new('L', size); q = Image.new('L', (len(Q[0]), len(Q)))
    for y, r in enumerate(Q):
        for x, v in enumerate(r): q.putpixel((x, y), 255 if v == '#' else 0)
    q = q.resize((q.width * k, q.height * k), 0); g.paste(q, (at[0] - q.width // 2, at[1] - q.height // 2))
    o = Image.new('RGBA', size); o.paste(Image.new('RGBA', size, edge), mask=g.filter(ImageFilter.MaxFilter(3 if k == 1 else 5))); o.paste(Image.new('RGBA', size, fill), mask=g); return o

def bands(slant):
    """เม็ดเดียวแบ่ง 3 สี"""
    l = [blank(c) for c in ('red', 'green', 'blue')]; o = l[0].copy()
    for y in range(60):
        for x in range(60):
            v = x + (y - 30) * slant; o.putpixel((x, y), l[0 if v < 22 else 1 if v < 38 else 2].getpixel((x, y)))
    return o

def one():  # 3 เม็ดซ้อนกันเป็นพัด เม็ดหน้ามี ?
    o = Image.new('RGBA', (96, 92))
    for c, a, x, y in (('red', 14, 0, 0), ('blue', -14, 34, 0)): o.alpha_composite(blank(c).resize((180, 180), 0).rotate(a, Image.BICUBIC).resize((60, 60), Image.BOX), (x, y))
    o.alpha_composite(blank('green'), (17, 30)); o.alpha_composite(mark(o.size, (47, 59), 2, '#fff3c4')); return o
def two(): o = bands(.55); o.alpha_composite(mark((60, 60), (30, 29), 2, '#ffffff')); return o
def three():  # เม็ดทอง ? ใหญ่ มีเม็ดเล็ก 3 สีโคจร
    m = blank('red'); p = m.load(); o = Image.new('RGBA', (88, 88))
    for y in range(60):
        for x in range(60):
            r, g, b, a = p[x, y]
            if a: h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255); p[x, y] = (*(round(z * 255) for z in colorsys.hsv_to_rgb(.115 + ((h + .5) % 1 - .5) * .5, s * .85, min(1, v * 1.25))), a)
    m.alpha_composite(mark((60, 60), (30, 29), 2, '#ffffff', '#5a2f08')); o.alpha_composite(m, (14, 2))
    for c, x, y in (('red', 0, 50), ('green', 29, 56), ('blue', 58, 50)): o.alpha_composite(blank(c).resize((30, 30), Image.BOX), (x, y))
    return o
def four():  # สีรุ้งไล่รอบเม็ด
    import math
    m = blank('red'); p = m.load()
    for y in range(60):
        for x in range(60):
            r, g, b, a = p[x, y]
            if a: h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255); p[x, y] = (*(round(z * 255) for z in colorsys.hsv_to_rgb((math.atan2(y - 29, x - 30) / math.tau + .6) % 1, s * .82, min(1, v * 1.12))), a)
    m.alpha_composite(mark((60, 60), (30, 29), 2)); return m
MAKE = {1: one, 2: two, 3: three, 4: four}
def out(n):
    m = MAKE[n](); m = m.crop(m.getbbox()); s = max(m.size); o = Image.new('RGBA', (s, s)); o.paste(m, ((s - m.width) // 2, (s - m.height) // 2)); return o
if __name__ == '__main__':
    a = sys.argv[1] if len(sys.argv) > 1 else ''
    if a and not a.isdigit():
        for n in MAKE: out(n).save(Path(a) / f'rune_any_{n}.png')
    else: out(int(a or PICK)).save(A / 'items/runes/any.png', optimize=True)
