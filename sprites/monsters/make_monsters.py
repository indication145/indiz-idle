"""ประกอบสไปรต์มอนสเตอร์/บอสจากแผ่น PixelLab (raw/<id>_<idle|attack>.png ตาราง 3x3)
ผลลัพธ์: game/assets/m_<id>.png (ช่อง 96) และ b_<id>.png (ช่อง 192) แถว 0 idle แถว 1 attack
รัน: py sprites/monsters/make_monsters.py
"""
from pathlib import Path
from PIL import Image
HERE = Path(__file__).parent
OUT = HERE.parent.parent / 'game' / 'assets'
DUNGEON = ('cyclops', 'hydra', 'medusa', 'cerberus', 'kraken', 'ladon', 'sphinx', 'typhon', 'mimic')  # บอสดันเจี้ยน ภาพตั้งต้นจาก cut_dungeon.py
BOSS = {'golem', 'reef', 'night', *DUNGEON}
# เฟรมที่เลือกใช้ (ข้ามเฟรมที่มีควัน/ประกายเกินมา) ชื่อชีต, เฟรม
PICK = {
    'lotus':  (('idle', [0, 1, 2, 1]), ('idle', [1, 2, 3, 4, 5, 6, 7, 8, 0])),
    'shroom': (('idle', [0, 8, 7, 6, 7, 8]), ('idle', [0, 7, 6, 6, 8, 8, 7, 0])),
    'bat':    (('idle', [0, 1, 2, 3, 4, 5, 6, 7, 8]), ('attack', range(9))),
    'slime':  (('idle', [0, 1, 2, 1]), ('attack', [0, 1, 2, 4, 5, 6, 7, 0])),
    'crab':   (('idle', [0, 8, 7, 6, 7, 8]), ('attack', range(9))),
    'wisp':   (('idle', range(9)), ('attack', range(9))),
    'golem':  (('idle', [0, 8, 7, 6, 7, 8]), ('attack', range(9))),
    'reef':   (('idle', [0, 8, 7, 6, 7, 8]), ('attack', range(9))),
    'night':  (('idle', [0, 2, 4, 6, 8, 6, 4, 2]), ('attack', range(9))),
    'cyclops':  (('idle', [0, 1, 8, 7, 6, 7, 8, 1]), ('attack', range(9))),
    'hydra':    (('idle', range(9)), ('attack', range(9))),
    'medusa':   (('idle', range(9)), ('attack', range(9))),
    'cerberus': (('idle', range(9)), ('attack', range(9))),
    'kraken':   (('idle', range(9)), ('attack', [0, 1, 1, 6, 6, 7, 7, 8])),
    'ladon':    (('idle', range(9)), ('attack', range(9))),
    'sphinx':   (('idle', range(9)), ('attack', range(9))),
    'typhon':   (('idle', range(9)), ('attack', range(9))),
    'mimic':    (('idle', [0, 8, 7, 6, 5, 6, 7, 8]), ('attack', range(9))),
}
# เฟรมโจมตีที่ต้องลบเศษลอยด้วย (นับตามลำดับที่เลือก)
CLEAN = {'cyclops': (8,), 'cerberus': (3, 4, 5), 'sphinx': (0, 1, 2, 3, 4, 5, 8), 'typhon': (8,)}

def drop_specks(im):
    """ลบเศษที่ลอยแยกจากตัว เก็บเฉพาะชิ้นใหญ่สุด"""
    a = im.getchannel('A').load(); w, h = im.size; seen = set(); parts = []
    for y in range(h):
        for x in range(w):
            if a[x, y] < 20 or (x, y) in seen: continue
            st = [(x, y)]; seen.add((x, y)); part = []
            while st:
                cx, cy = st.pop(); part.append((cx, cy))
                for dx in (-1, 0, 1):
                    for dy in (-1, 0, 1):
                        p = (cx + dx, cy + dy)
                        if 0 <= p[0] < w and 0 <= p[1] < h and p not in seen and a[p] >= 20: seen.add(p); st.append(p)
            parts.append(part)
    keep = set(max(parts, key=len)); px = im.load()
    for y in range(h):
        for x in range(w):
            if (x, y) not in keep: px[x, y] = (0, 0, 0, 0)
    return im

def frames(mid, src):
    sheet, idx = src
    i = Image.open(HERE / 'raw' / f'{mid}_{sheet}.png').convert('RGBA'); c = i.width // 3
    return c, [i.crop((k % 3 * c, k // 3 * c, k % 3 * c + c, k // 3 * c + c)) for k in idx]

for mid, rows in PICK.items():
    c, _ = frames(mid, rows[0]); n = max(len(list(r[1])) for r in rows)
    out = Image.new('RGBA', (c * n, c * 2))
    for r, src in enumerate(rows):
        for k, f in enumerate(frames(mid, src)[1]):
            if (r == 0 and mid in ('shroom', 'crab', 'golem', 'reef', *DUNGEON)) or (r == 1 and k in CLEAN.get(mid, ())): f = drop_specks(f)
            out.paste(f, (k * c, r * c))
    out.save(OUT / f"{'b' if mid in BOSS else 'm'}_{mid}.png")
    print(mid, c, [len(list(r[1])) for r in rows], 'base h', frames(mid, rows[0])[1][0].getbbox())
