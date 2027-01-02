# ไฟลุกรอบกรอบรูน +15 (ผู้ใช้เลือกแนวนี้ 2026-12-31): py sprites/runes/make_fire.py > game/assets/items/runes/fire.png
# 25 เฟรมวนต่อกันสนิท 4 แถวสี: แดง น้ำเงิน เขียว ม่วง (รูนแถว 4)  ช่องละ W x H  กรอบรูนอยู่ในช่องตาม BOX ต้องตรงกับ inset ของ .rune.mx::before ใน style.css
import os, numpy as np
from PIL import Image
W, H, N = 50, 60, 25
BOX = (5, 12, 45, 57)  # ซ้าย บน ขวา ล่าง ของกรอบรูน (40 x 45)
PAL = [  # จางสุด > ร้อนสุด
  [(150, 16, 20), (226, 48, 16), (255, 116, 20), (255, 190, 50), (255, 246, 180)],
  [(20, 40, 170), (24, 96, 240), (40, 164, 255), (120, 222, 255), (236, 253, 255)],
  [(10, 96, 40), (20, 160, 50), (70, 214, 60), (170, 246, 90), (244, 255, 200)],
  [(84, 16, 150), (140, 40, 224), (190, 90, 255), (232, 160, 255), (255, 238, 255)]]
rng = np.random.default_rng(11); x0, y0, x1, y1 = BOX; X, Y = np.meshgrid(np.arange(W) + .5, np.arange(H) + .5); TAU = 2 * np.pi
def tongue(f, x, base, w, h, sway, hot=1.):  # ลิ้นไฟ 1 ลิ้น: โคนกว้างร้อน ปลายแหลมโค้งไปตาม sway
  u = (base - Y) / max(h, .1); ok = (u >= -.12) & (u < 1); u = np.clip(u, 0, 1); half = w * (1 - u) ** .75 * (1 + .35 * np.sin(np.pi * np.clip(u * 1.4, 0, 1))) + 1e-6
  v = 1 - np.abs(X - x - sway * u ** 1.4) / half; np.maximum(f, np.where(ok & (v > 0), np.clip(.24 + v * .75, 0, 1) * (1 - .55 * u) * hot, 0), out=f)
def row(xs, base, w, h, hot):  # แถวลิ้นไฟ สูงต่ำสลับกัน จังหวะซ้ำทุก N เฟรม
  return [(x + rng.uniform(-.8, .8), base, w * rng.uniform(.85, 1.2), h * (1.25 if k % 2 else .72) * rng.uniform(.9, 1.1), rng.uniform(0, TAU), rng.integers(1, 3), hot) for k, x in enumerate(xs)]
fire = row(np.linspace(x0 + 2, x1 - 2, 8), y0 + 2, 3.6, 9.5, 1) + row(np.linspace(x0 + 3, x1 - 3, 7), y1 - 1, 4.2, 12, .85)
sparks = [(rng.uniform(x0, x1), rng.uniform(0, 1), rng.uniform(0, TAU)) for _ in range(5)]; out = []
for i in range(N):
  t = i / N; f = np.zeros((H, W))
  for x, b, w, h, p, k, hot in fire: tongue(f, x, b, w, h * (.8 + .22 * np.sin(TAU * k * t + p)), 2.2 * np.sin(TAU * t + p * 1.7), hot)
  for side, x in ((-1, x0 + 1.2), (1, x1 - 1.2)):  # ข้างกรอบ: ลิ้นไฟไหลขึ้นเรื่อยๆ
    for k in range(5):
      b = y1 + 1 - ((k + t + (.5 if side > 0 else 0)) % 5) * 9; h = min(11, max(0, y1 + 4 - b) * 2.4)
      tongue(f, x, b, 3, h, side * (1.6 + .8 * np.sin(TAU * t + k * 2)), .92)
  for x, q, p in sparks:  # สะเก็ดไฟลอยเหนือกรอบ
    q = (q + t) % 1; y = int(y0 + 2 - q * 12); xx = int(x + 1.5 * np.sin(TAU * t + p))
    if 0 <= y < H and 0 <= xx < W: f[y, xx] = max(f[y, xx], .8 * (1 - q) + .1)
  edge = np.zeros((H, W), bool); edge[y0:y1, x0:x1] = True; edge[y0 + 2:y1 - 2, x0 + 2:x1 - 2] = False; edge[[y0, y0, y1 - 1, y1 - 1], [x0, x1 - 1, x0, x1 - 1]] = False
  f = np.where(edge, np.maximum(f, .6), f)
  for d in range(3): f[y1 - 1 - d:, :x0 + 3 - d] = 0; f[y1 - 1 - d:, x1 - 3 + d:] = 0  # มุมล่างมนตามกรอบ
  out.append(f)
sheet = np.zeros((H * 4, W * N, 4), np.uint8); cut = [.13, .3, .47, .64, .82]
for r, pal in enumerate(PAL):
  for i, a in enumerate(out):
    c = np.zeros((H, W, 4), np.uint8)
    for lv, (lo, rgb) in enumerate(zip(cut, pal)): c[a >= lo] = (*rgb, 215 if lv == 0 else 255)
    sheet[r * H:(r + 1) * H, i * W:(i + 1) * W] = c
dst = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../game/assets/items/runes/fire.png'); Image.fromarray(sheet).quantize(64, method=Image.Quantize.FASTOCTREE).save(dst, optimize=True); print(os.path.getsize(dst))
