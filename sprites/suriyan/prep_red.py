# เฮลิออสร่างแดง: เก็บภาพดิบ NovelAI (art/novelai/sprite/suriyan/raw/) ให้พร้อมประกอบชีต แล้วรัน py sprites/forms/make_nai.py suriyan ต่อ
# ท่ายืน: วาดเขามังกรที่บ่าให้ใหญ่แบบภาพใหญ่  ท่าอื่น: เกราะติดเขียวปรับเป็นดำ ลบขอบขาว ย่อดาบให้ยาวเท่ากันทุกท่า
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
D = Path(__file__).resolve().parents[2] / 'art/novelai/sprite/suriyan'; Y, X = np.mgrid[0:832, 0:832]
load = lambda k: np.array(Image.open(D / f'raw/red_{k}.png').convert('RGBA'))
def bez(a, b, c):
    t = np.linspace(0, 1, 30)[:, None]; a, b, c = map(np.array, (a, b, c)); return [tuple(p) for p in (1 - t) ** 2 * a + 2 * t * (1 - t) * b + t * t * c]
def horn(L, o, i, tip, bo, bi, fill):
    d = ImageDraw.Draw(L); A = bez(o, bo, tip); B = bez(i, bi, tip)[::-1]; d.polygon(A + B, fill=fill)
    d.line(bez(o, np.array(bo) * .65 + np.array(bi) * .35, tip)[4:24], fill=(92, 90, 98, 255), width=5); d.line(A + B, fill=(14, 12, 18, 255), width=4)
def idle():
    a = load('idle'); L = Image.new('RGBA', (832, 832)); r, g, b = [a[..., j].astype(int) for j in range(3)]
    horn(L, (186, 398), (236, 384), (190, 268), (128, 330), (196, 335), (44, 42, 50, 255)); horn(L, (440, 392), (396, 378), (474, 262), (506, 325), (436, 335), (38, 36, 44, 255))
    h = np.array(L); h[(r > b + 55) & (g > 40) & (a[..., 3] > 128) & (Y < 352)] = 0; m = Image.fromarray(a); m.alpha_composite(Image.fromarray(h)); return np.array(m)
def black(a):  # เกราะเขียวอมน้ำเงินเข้ม > ดำอมม่วงแบบท่ายืน
    r, g, b = [a[..., j].astype(float) for j in range(3)]; m = (g > r + 2) & (g < 130) & (b > r); v = (r + g + b) / 3
    for j, k in enumerate((1.0, .95, 1.1)): a[..., j] = np.where(m, np.clip(v * k, 0, 255), a[..., j])
    return a
def cut(a, box, dx, dy):  # ตัดใบดาบช่วงกลางออก (dx, dy) แล้วเลื่อนปลายเข้ามา
    m = (X >= box[0]) & (X < box[2]) & (Y >= box[1]) & (Y < box[3]); sx, sy = X + dx, Y + dy; ok = (sx >= 0) & (sx < 832) & (sy >= 0) & (sy < 832)
    o = a.copy(); o[m] = 0; k = m & ok; o[k] = a[sy[k], sx[k]]; return o
def edge(a, m):  # ลบขอบขาวรอบดาบ
    for _ in range(9):
        e = np.pad(a[..., 3] < 128, 1, constant_values=True); e = e[:-2, 1:-1] | e[2:, 1:-1] | e[1:-1, :-2] | e[1:-1, 2:]; c = a[..., :3].astype(int)
        a[m & e & (c.min(-1) > 120) & (c.max(-1) - c.min(-1) < 70), 3] = 0
    return a
def main():
    OUT = {'idle': idle(), 'run': cut(black(load('run')), (585, 480, 832, 700), 58, 14), 'run2': cut(black(load('run2')), (600, 480, 832, 700), 58, 14),
           'wind': cut(edge(black(load('wind')), ((X < 520) & (Y < 440)) | (X > 628)), (0, 0, 380, 450), -90, -50), 'attack': cut(load('attack'), (640, 330, 832, 540), 105, 0)}
    m = Image.fromarray(OUT['wind']); d = ImageDraw.Draw(m)  # ดาบตอนง้าง: เติมขอบไฟที่ปลายและคมล่างให้เหมือนท่าอื่น
    L = [(312, 236), (206, 236), (267, 319), (452, 424)]; d.line(L, fill=(200, 52, 14, 255), width=15, joint='curve'); d.line(L, fill=(255, 150, 36, 255), width=7, joint='curve'); OUT['wind'] = np.array(m)
    for k, a in OUT.items(): Image.fromarray(a).save(D / f'red_{k}.png')
if __name__ == '__main__': main()
