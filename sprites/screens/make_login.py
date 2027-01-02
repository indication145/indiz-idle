# หน้าเข้าเกม: วางฮีโร่เต็มตัว art/novelai/login/<id>.png บนฉาก แล้วตัดโลโก้ ได้ game/assets/screens/login_tall.webp login_wide.webp logo.webp
# ใช้: python3 sprites/screens/make_login.py   ตำแหน่งแต่ละองค์แก้ที่ TALL กับ WIDE (องค์ที่อยู่ท้ายรายการอยู่หน้าสุด)
# ฮีโร่ = ภาพ heroes/covers/<id>.webp ของเกมที่ต่อขาด้วย NovelAI (infill) ใบหน้าจึงตรงกับในเกม   tone_<ชื่อ>.png = ภาพที่ NovelAI เกลี่ยแสงแล้ว ใช้เฉพาะโทนสี
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
R = Path(__file__).resolve().parents[2]; A = R / 'art/novelai/login'; K = 1.5
FEET = dict(lycaon=(416, 198, 950), suriyan=(412, 250, 873), tharawadi=(416, 245, 920), selene=(422, 208, 985), orion=(370, 254, 935), circe=(371, 200, 770))  # หน้า x, หน้า y, ระยะหน้าถึงเท้า
# id, หน้า x, เท้า y, ขนาด, ความเข้มเงา, กลับซ้ายขวา
TALL = [('circe', 566, 1075, .8, 18), ('selene', 378, 990, .62, 18, True), ('lycaon', 192, 1070, .69, 18), ('tharawadi', 192, 1215, .66, 40), ('orion', 532, 1215, .66, 40), ('suriyan', 368, 1250, .72, 50)]
WIDE = [('lycaon', 155, 700, .55, 18), ('circe', 1200, 690, .64, 18), ('selene', 880, 690, .5, 18, True), ('tharawadi', 280, 735, .53, 40), ('orion', 1012, 735, .53, 40), ('suriyan', 420, 750, .57, 50)]

def cut(h, n):
    im = Image.open(A / f'{h}.png').convert('RGBA')
    if h == 'selene' and n == 'tall':  # ชายชุดที่จะโผล่หลังผ้าคลุมเฮลิออส
        a = np.asarray(im.getchannel('A')).astype(float); a *= np.clip((1000 - np.arange(im.height)) / 60, 0, 1)[:, None]; im.putalpha(Image.fromarray(a.astype('uint8')))
    return im

def place(o, n, h, x, feet, s, dark, flip=False):
    a = cut(h, n); fx, fy, l = FEET[h]
    if flip: a = a.transpose(Image.FLIP_LEFT_RIGHT); fx = a.width - fx
    s *= K; x *= K; feet *= K
    b = a.resize((round(a.width * s), round(a.height * s)), 1); t = Image.new('RGBA', o.size); t.paste(b, (round(x - fx * s), round(feet - (fy + l) * s)))
    g = Image.new('L', o.size); ImageDraw.Draw(g).ellipse((x - 190 * s, feet - 26 * K, x + 190 * s, feet + 22 * K), fill=150)
    k = Image.new('RGBA', o.size, (50, 20, 60, 0)); k.putalpha(g.filter(ImageFilter.GaussianBlur(9 * K))); o.alpha_composite(k)
    k.putalpha(t.getchannel('A').filter(ImageFilter.GaussianBlur(8 * K)).point(lambda v: v * dark // 100)); o.alpha_composite(k); o.alpha_composite(t)

def scene(n, bg, lay):
    o = bg.convert('RGBA')
    for l in lay: place(o, n, *l)
    o = o.convert('RGB'); f = A / f'tone_{n}.png'
    if f.exists():
        blur = lambda i: np.asarray(i.filter(ImageFilter.GaussianBlur(14 * K))).astype(float)
        o = Image.fromarray(np.clip(np.asarray(o) + blur(Image.open(f).convert('RGB').resize(o.size, 1)) - blur(o), 0, 255).astype('uint8'))
    o.save(R / f'game/assets/screens/login_{n}.webp', quality=82, method=6); print(n, o.size); return o

def logo():
    im = np.asarray(Image.open(A / 'logo.png').convert('RGB')).astype(float); bg = np.median(np.r_[im[:20].reshape(-1, 3), im[-20:].reshape(-1, 3)], 0)
    a = np.clip((np.abs(im - bg).max(2) - 7) / 34, 0, 1)
    c = np.clip((im - bg * (1 - a[..., None])) / np.maximum(a[..., None], .05), 0, 255)
    o = Image.fromarray(np.dstack([c, a * 255]).astype('uint8'), 'RGBA'); o = o.crop(o.getchannel('A').point(lambda v: 255 * (v > 40)).getbbox())
    o.thumbnail((900, 900), 1); o.save(R / 'game/assets/screens/logo.webp', quality=90, method=6); print('logo', o.size)

if __name__ == '__main__':
    z = lambda w, h: (round(w * K), round(h * K))
    scene('tall', Image.open(A / 'bg_tall.png').resize(z(960, 1680), 1).crop((*z(96, 331), *z(864, 1675))), TALL)
    scene('wide', Image.open(A / 'bg_wide.png').resize(z(1344, 768), 1), WIDE); logo()
