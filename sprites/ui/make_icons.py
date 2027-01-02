# ตัดไอคอนเมนูจากแผ่น PixelLab (4x4 ช่องละ 64) -> game/assets/ui/icons/<ชื่อ>.png แล้วเขียนรายการ #i-<ชื่อ> ลง game/index.html
# รัน: py sprites/ui/make_icons.py   เปลี่ยนแบบ: แก้เลขช่อง (แผ่น, ช่อง 0-15 นับซ้ายไปขวา บนลงล่าง)
# ตราชุดรูน (ui/icons/s-<ชุด>.png) ตัดจาก sprites/runes/make_runes.py ต้องรันอันนั้นก่อนถ้าเพิ่มชุด
# ui/panels/coin.svg กับ gem.svg เป็นภาพเวกเตอร์ แก้ที่ไฟล์ได้เลย (สคริปต์วาดเดิมอยู่ใน _archive/)
import re
from pathlib import Path
from PIL import Image, ImageColor, ImageDraw, ImageFilter, ImageOps
HERE = Path(__file__).resolve().parent; GAME = HERE.parents[1] / 'game'
PICK = dict(hero=(1, 0), relic=(1, 1), battle=(1, 2), map=(1, 3), summon=(1, 4), gear=(1, 5), rune=(1, 6), skill=(1, 7),
            form=(1, 8), info=(1, 9), key=(1, 10), stone=(1, 11), lock=(1, 12), atk=(1, 13), hp=(1, 14), time=(1, 15),
            prev=(2, 0), next=(2, 0), back=(2, 1), close=(2, 2), fire=(2, 6), water=(2, 7), moon=(2, 8), wood=(2, 9),
            up=(2, 10), auto=(2, 11), speed=(2, 12))
FLIP = {'next'}
sheet = {n: Image.open(HERE / f'pixellab_sheet{n}.png').convert('RGBA') for n in (1, 2)}
for n, (s, i) in PICK.items():
    t = sheet[s].crop((i % 4 * 64, i // 4 * 64, i % 4 * 64 + 64, i // 4 * 64 + 64))
    if n in FLIP: t = ImageOps.mirror(t)
    t = t.crop(t.getbbox()); w = max(t.size); o = Image.new('RGBA', (w, w)); o.paste(t, ((w - t.width) // 2, (w - t.height) // 2))
    o.save(GAME / f'assets/ui/icons/{n}.png', optimize=True)
# โล่สายป้องกัน: ในแผ่นไม่มีโล่ จึงวาดเอง (ครึ่งความกว้างของแต่ละแถว) ขอบกรม กรอบทอง พื้นน้ำเงิน แล้วขยาย 2 เท่าให้พิกเซลเท่าไอคอนอื่น
HALF = [2, 5, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 11, 11, 11, 10, 10, 9, 8, 7, 6, 5, 4, 2]
m = Image.new('L', (28, 28))
for y, h in enumerate(HALF):
    for x in range(14 - h, 14 + h): m.putpixel((x, y + 1), 255)
gold = m.filter(ImageFilter.MinFilter(3)); field = gold.filter(ImageFilter.MinFilter(5)); t = Image.new('RGBA', m.size)
for y in range(28):
    for x in range(28):
        if not m.getpixel((x, y)): continue
        left = x < 14
        if field.getpixel((x, y)): c = '#4aa8ff' if left else '#1f6fd6'
        elif gold.getpixel((x, y)): c = '#ffd84a' if left or y < 6 else '#c98a12'
        else: c = '#0a0a30'
        t.putpixel((x, y), ImageColor.getrgb(c) + (255,))
for x, y in ((7, 8), (8, 8), (7, 9), (7, 10), (7, 11)): t.putpixel((x, y), (255, 255, 255, 255))
t.resize((56, 56), Image.NEAREST).save(GAME / 'assets/ui/icons/def.png', optimize=True)
# ถ้วยรางวัลอารีน่า วาดเองเหมือนโล่ (ครึ่งความกว้างของแต่ละแถว)
CUP = [0, 9, 9, 9, 9, 9, 9, 8, 8, 7, 6, 5, 3, 2, 2, 2, 2, 3, 5, 7, 7, 8, 8]
m = Image.new('L', (28, 28)); H = Image.new('L', (28, 28))
for y, h in enumerate(CUP):
    for x in range(14 - h, 14 + h): m.putpixel((x, y + 2), 255)
for x, y in [(3, 4), (4, 4), (2, 5), (2, 6), (2, 7), (2, 8), (3, 9), (3, 10), (4, 11), (5, 12), (6, 13), (3, 5), (3, 6), (3, 7), (3, 8), (4, 9), (4, 10), (5, 11), (6, 12), (4, 5)]:
    for q in (x, 27 - x): H.putpixel((q, y), 255)
line = Image.new('L', (28, 28)); line.paste(m); line.paste(255, mask=H); line = line.filter(ImageFilter.MaxFilter(3)); t = Image.new('RGBA', m.size)
for y in range(28):
    for x in range(28):
        if m.getpixel((x, y)): c = ('#7a4fe0' if x < 14 else '#5a34b8') if y > 20 else '#fff3b0' if 7 <= x <= 8 and y < 11 else '#ffd84a' if x < 16 else '#e09a1c'
        elif H.getpixel((x, y)): c = '#e09a1c'
        elif line.getpixel((x, y)): c = '#0a0a30'
        else: continue
        t.putpixel((x, y), ImageColor.getrgb(c) + (255,))
t.resize((56, 56), Image.NEAREST).save(GAME / 'assets/ui/icons/arena.png', optimize=True)
# ซองจดหมาย วาดเอง 28x28: ขอบกรม ซองครีม ฝาพับ ครั่งแดง
t = Image.new('RGBA', (28, 28))
for y in range(5, 24):
    for x in range(1, 27):
        flap = abs(x - 13.5) * .8 + (y - 6); fold = abs(x - 13.5) * .62
        if x in (1, 26) and y in (5, 23): continue
        if x in (1, 26) or y in (5, 23): c = '#0a0a30'
        elif 9.6 <= flap < 11.2 and y < 18: c = '#b9822a'
        elif flap < 9.6: c = '#fff3d0' if x < 14 else '#f6dfa4'
        elif abs((22 - y) - (12.5 - abs(x - 13.5)) * .7) < .5: c = '#d9ab5a'
        else: c = '#f3d796' if x < 14 else '#e6c078'
        t.putpixel((x, y), ImageColor.getrgb(c) + (255,))
for y in range(12, 19):
    for x in range(10, 18):
        q = (x - 13.5) ** 2 + (y - 15) ** 2
        if q < 13: t.putpixel((x, y), ImageColor.getrgb('#0a0a30' if q > 9 else '#ff7a6a' if x < 13 and y < 15 else '#d8322f') + (255,))
t.resize((56, 56), Image.NEAREST).save(GAME / 'assets/ui/icons/mail.png', optimize=True)
# หอคอย วาดเอง 28x28: 4 ชั้นสอบขึ้น หน้าต่างทอง ไฟบนยอด  และปฏิทินเช็คอิน
def grid(rows, pal, name):
    t = Image.new('RGBA', (28, 28)); body = {(x, y): c for y, r in enumerate(rows) for x, c in enumerate(r) if c != '.'}
    for x, y in body:
        for q in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if q not in body and 0 <= q[0] < 28 and 0 <= q[1] < 28: t.putpixel(q, ImageColor.getrgb('#0a0a30') + (255,))
    for q, c in body.items(): t.putpixel(q, ImageColor.getrgb(pal[c]) + (255,))
    t.resize((56, 56), Image.NEAREST).save(GAME / f'assets/ui/icons/{name}.png', optimize=True)
def mid(w, f): return ''.join('.' if not 14 - w <= x < 14 + w else f(x) for x in range(28))
rows = ['.' * 28, mid(1, lambda x: 'f'), mid(2, lambda x: 'F'), mid(2, lambda x: 'f'), mid(1, lambda x: 'o')]
for w in (4, 6, 8, 10):
    wall = lambda x, w=w: 'w' if x < 13 else 'v' if x < 12 + w * .7 else 's'
    win = lambda x, w=w: 'o' if (x - 14) % 4 in (1, 2) and 14 - w < x < 13 + w else wall(x)
    rows += [mid(w + 1, lambda x: 'g' if x < 15 else 'G'), mid(w, win), mid(w, win), mid(w, win), mid(w, wall)]
rows += [mid(12, lambda x: 'g' if x < 15 else 'G'), mid(12, lambda x: 'G')]
grid(rows, dict(f='#fff3b0', F='#ffd84a', o='#ffb02e', w='#f4eeff', v='#d3c4f2', s='#a48fd0', g='#ffd84a', G='#c98a12'), 'tower')
rows = ['.' * 28] * 2
for y in range(23):
    r = ''
    for x in range(28):
        if not 3 <= x < 25: r += '.'
        elif y < 7: r += 'k' if y < 5 and x in (8, 9, 18, 19) else 'r' if x < 14 else 'R'
        else:
            tick = min(abs(x - 9 - i) + abs(y - 14 - i) for i in range(4)) <= 1 or min(abs(x - 12 - i) + abs(y - 17 + i) for i in range(8)) <= 1
            r += 't' if tick else 'p' if x < 14 else 'P'
    rows.append(r)
grid(rows, dict(k='#ffe9a8', r='#a878f0', R='#7a4fe0', p='#fffaf0', P='#ebe0f5', t='#e0902a'), 'check')
# จัดทีม วาดเอง 28x28: ธงประจำทีม คานทอง ผืนน้ำเงินชายแฉก ตรากลุ่มคน 3 คนสีครีม
rows = [['.'] * 28 for _ in range(28)]
def dot(x, y, c): rows[y][x] = c
for x in range(2, 26):
    for y in (3, 4): dot(x, y, 'g' if x < 14 and y == 3 else 'G')
for x, y in ((1, 2), (1, 3), (1, 4), (1, 5), (2, 2), (2, 5), (26, 2), (26, 3), (26, 4), (26, 5), (25, 2), (25, 5), (13, 1), (14, 1), (13, 2), (14, 2)): dot(x, y, 'g' if x < 14 else 'G')
for x in range(4, 24):
    end = 19 + round(abs(x - 13.5) * .7) # ชายธงแฉกตรงกลาง
    for y in range(5, end + 1): dot(x, y, 'g' if x == 4 or y >= end - 1 and x < 14 else 'G' if x == 23 or y >= end - 1 else 'b' if x < 14 else 'B')
CREW = ('......cccc......', '.dd..cccccc..dd.', 'dddd.cccccc.dddd', 'dddd.cccccc.dddd', '.dd...cccc...dd.', '................', '.dd..cccccc..dd.', 'ddd.cccccccc.ddd', 'ddd.cccccccc.ddd')
for y, r in enumerate(CREW):
    for x, c in enumerate(r):
        if c != '.': dot(6 + x, 7 + y, c)
grid([''.join(r) for r in rows], dict(g='#ffd84a', G='#d8941c', b='#4a9cff', B='#2468d8', c='#fff6dc', d='#ffe39a'), 'team')
# ตั๋วสุ่ม วาดเอง 28x28: ตั๋วม่วงเอียงขอบทอง รอยฉีกสองข้าง ดาวทองกลาง
rows = [['.'] * 28 for _ in range(28)]
STAR = ('...cc...', '...cc...', 'cccccccc', '.cccccc.', '..cccc..', '.cccccc.', '.cc..cc.')
for x in range(2, 26):
    up = (25 - x) // 6 # เอียงขึ้นทางขวา
    for y in range(15):
        if x in (2, 3, 24, 25) and 5 <= y <= 9 and (x in (2, 25) or 6 <= y <= 8): continue
        rim = y in (0, 14) or x in (2, 25) or x in (3, 24) and 5 <= y <= 9 or x in (4, 23) and 6 <= y <= 8
        c = ('g' if x < 14 else 'G') if rim else 'o' if x in (7, 20) and y % 2 == 0 else 'p' if x < 14 else 'P'
        if 10 <= x < 18 and 4 <= y < 11 and STAR[y - 4][x - 10] == 'c': c = 'c' if x < 14 else 'g'
        rows[4 + up + y][x] = c
grid([''.join(r) for r in rows], dict(g='#ffd84a', G='#e09a1c', o='#ffe9a8', p='#a35cf5', P='#7436cf', c='#fff6dc'), 'ticket')
# เพื่อน วาดเอง 28x28: สองคนยืนชิดกัน ชุดฟ้ากับชุดชมพู มีหัวใจเหนือหัว
rows = [['.'] * 28 for _ in range(28)]
for cx, hair, hs, suit, ss in ((8, 'h', 'H', 'b', 'B'), (19, 'y', 'Y', 'p', 'P')):
    for y in range(28):
        for x in range(28):
            d, r = abs(x + .5 - cx - .5), y - 13
            if d * d + r * r <= 27: dot(x, y, (hair if x < cx + 1 else hs) if y < 12 or d > 3.6 else 'e' if y in (13, 14) and round(d) == 2 else 's')
            if y >= 19 and y < 27 and d <= min(6, 3 + (y - 19) * 1.3): dot(x, y, 'g' if y == 19 else suit if x < cx + 1 else ss)
for y, r in enumerate(('.rr.rr.', 'rwrrrrr', 'rrrrrrr', '.rrrrr.', '..rrr..', '...r...')):
    for x, c in enumerate(r):
        if c != '.': dot(10 + x, 1 + y, c)
grid([''.join(r) for r in rows], dict(h='#8a5a34', H='#6b4226', y='#ffd84a', Y='#e09a1c', s='#ffe3c4', e='#2a1c4d', b='#4a9cff', B='#2468d8', p='#ff8ac0', P='#d9529a', g='#fff6dc', r='#ff4d5e', w='#ffd0d4'), 'friend')
# พรีเมียม+ (VIP+): มงกุฎแผ่น PixelLab ตัวเดียวกับพรีเมียม (form) เปลี่ยนอัญมณีเป็นฟ้า เติมปีกขาวกับป้ายบวกแดง ให้ต่างกันตั้งแต่แวบแรก
t = Image.new('RGBA', (40, 34)); d = ImageDraw.Draw(t)
for pts, c in (([(13, 30), (3, 25), (1, 20), (13, 22)], '#9fc4ff'), ([(13, 27), (2, 19), (0, 12), (13, 18)], '#d3e6ff'), ([(14, 24), (3, 13), (1, 3), (9, 10), (15, 16)], '#ffffff')): # ขน 3 ชั้น
    for q in (pts, [(39 - x, y) for x, y in pts]): d.polygon(q, fill=c, outline='#0a0a30')
t = t.resize((80, 68), Image.NEAREST); k = Image.open(GAME / 'assets/ui/icons/form.png').convert('RGBA'); px = k.load()
for y in range(k.height):
    for x in range(k.width):
        r, g, b, a = px[x, y]
        if not a or r < 60: continue
        if g < r * .42: px[x, y] = (b // 2 + 60, min(255, r // 2 + 100), 255, a) # อัญมณีแดงเป็นฟ้า
k = k.crop(k.getbbox()); t.alpha_composite(k, ((80 - k.width) // 2, 40 - k.height // 2)); d = ImageDraw.Draw(t)
d.ellipse((52, 40, 79, 67), fill='#0a0a30'); d.ellipse((55, 43, 76, 64), fill='#e8284f'); d.rectangle((63, 46, 68, 61), fill='#ffffff'); d.rectangle((58, 51, 73, 56), fill='#ffffff')
o = Image.new('RGBA', (80, 80)); o.paste(t, (0, 6)); o.save(GAME / 'assets/ui/icons/plus.png', optimize=True)
names = [*PICK, 'def', 'arena', 'raid', 'mail', 'maze', 'tower', 'check', 'team', 'friend', 'ticket', 'bag', 'melt', 'runebag', 'key_rune', 'key_mat', 'key_gold', 'gate', 'cls_attack', 'cls_defense', 'cls_hybrid', 'cls_support', 'plus', *sorted(p.stem for p in (GAME / 'assets/ui/icons').glob('s-*.png'))]
out = ('<!-- ไอคอนทั้งเกม (ภาพ assets/ui/icons/<ชื่อ>.png) เรียกใช้ด้วย <use href="#i-ชื่อ">  สร้างจาก sprites/ui/make_icons.py -->\n<svg width="0" height="0" style="position:absolute" aria-hidden="true">\n'
       + ''.join(f'  <symbol id="i-{n}" viewBox="0 0 64 64"><image href="assets/ui/icons/{n}.png" width="64" height="64"/></symbol>\n' for n in names) + '</svg>\n')
p = GAME / 'index.html'; b = p.read_bytes().decode(); crlf = '\r\n' in b; b = b.replace('\r\n', '\n')
hand = [l for l in re.findall(r'  <symbol id="i-.*?</symbol>\n', b) if '<image' not in l]; out = out.replace('</svg>\n', ''.join(hand) + '</svg>\n') # ไอคอนที่เขียนมือใน index.html (stat qr card) เก็บไว้ตามเดิม
b, k = re.subn(r'<!-- ไอคอนทั้งเกม.*?</svg>\n(?=\n<div id="cover">)', lambda m: out, b, flags=re.S); assert k == 1
p.write_bytes((b.replace('\n', '\r\n') if crlf else b).encode())
