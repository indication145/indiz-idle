# ไอคอนประตูดันเจี้ยน (ปากถ้ำซุ้มหิน คบไฟสองข้าง) -> game/assets/ui/icons/gate.png  วาดด้วยโค้ดแบบพิกเซล ช่องละ 2 จุด เท่าไอคอนอื่น
# รัน: py sprites/ui/make_gate.py แล้วรัน make_icons.py ต่อ
import math
from pathlib import Path
from PIL import Image, ImageColor
N, C, TOP = 32, 15.5, 15          # ช่องภาพ, กึ่งกลาง, จุดศูนย์กลางโค้งของซุ้ม
INK, o = '#0a0a30', Image.new('RGBA', (32, 32))
def put(x, y, c):
    if 0 <= x < N and 0 <= y < N: o.putpixel((x, y), ImageColor.getrgb(c) + (255,))
def dist(x, y): return math.hypot(x - C, y - TOP) if y <= TOP else abs(x - C)   # ระยะจากแนวกลางซุ้ม
STONE = ['#d9d4ea', '#b4acd0', '#8a80b0', '#615789']
for y in range(N - 1):
    for x in range(N):
        d = dist(x, y)
        if d > 13.6: continue
        if d > 12.6: put(x, y, INK)
        elif d > 7.4:                                   # ก้อนหินเรียงเป็นซุ้ม มีร่องระหว่างก้อน
            k = (math.degrees(math.atan2(TOP - y, x - C)) - 12) / 31.2 if y <= TOP else None
            seam = (abs(k - round(k)) * 31.2 * d / 57.3 < .55) if k is not None and y < TOP - 1 else y in (15, 20, 25)
            put(x, y, INK if seam else STONE[0 if d > 11.3 and x < 17 and y < 24 else 1 if x < 16 else 2 if d < 11.3 else 3])
        elif d > 6.4: put(x, y, INK)
        else:                                           # ข้างในถ้ำ มืดที่ขอบ มีแสงม่วงลึกเข้าไป
            g = math.hypot((x - C) / 1.0, (y - 18) / 1.7)
            put(x, y, '#f4e2ff' if g < 1.3 else '#c98bff' if g < 2.5 else '#8a45e0' if g < 3.9 else '#4b2496' if g < 5.2 else '#1d1147')
for i, y in enumerate((25, 27, 29)):                     # ขั้นบันไดเข้าถ้ำ
    w = 4 + i
    for x in range(16 - w, 16 + w): put(x, y, '#cfc8e6'); put(x, y + 1, '#6d6398')
for x in range(2, 30): put(x, 31, INK)
for y, row in enumerate(('..kkkk..', '.kyyyyk.', 'kywwyyok', 'kyyyyook', '.kyook..', '..kkk...')): # อัญมณีทองบนยอดซุ้ม
    for x, ch in enumerate(row):
        if ch != '.': put(x + 12, y + 1, dict(k=INK, y='#ffd84a', w='#fff6c8', o='#c98a12')[ch])
FIRE = ('..k...', '.krk..', '.krrk.', 'krorrk', 'kroork', 'kryyrk', '.kyyk.', '.kbbk.', '.kbbk.', '.kbbk.', '..kk..')
for left in (0, 26):                                     # คบไฟ
    for y, row in enumerate(FIRE):
        for x, ch in enumerate(row if left == 0 else row[::-1]):
            if ch != '.': put(x + left, y + 13, dict(k=INK, r='#f2401c', o='#ff9a1f', y='#fff08a', b='#a8691f')[ch])
o.resize((64, 64), Image.NEAREST).save(Path(__file__).resolve().parents[2] / 'game/assets/ui/icons/gate.png', optimize=True)
