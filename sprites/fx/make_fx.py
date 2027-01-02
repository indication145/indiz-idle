# ภาพเอฟเฟกต์อัลติ: ตัดพื้นขาวจากต้นฉบับ NovelAI (art/novelai/fx/<ชื่อ>.png) ย่อเป็นพิกเซลขนาดจริงในฉาก
# ใช้: py sprites/fx/make_fx.py [ชื่อ ...]   ผลลัพธ์ game/assets/effects/<ชื่อ>.webp  (ชื่อที่ลงท้าย _s = ขนาดเล็กของภาพเดียวกัน)
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import label
R = Path(__file__).resolve().parents[2]
# ความกว้างในฉาก (พิกเซล), ช่องขาวที่ถูกล้อมเล็กสุดที่ต้องเจาะ (0 = ไม่เจาะ), สัดส่วนล่างที่ค่อยๆ จาง
FX = {'axe': (170, 0, 0), 'axe_s': (54, 0, 0), 'dragon': (310, 60, 0), 'dragon_s': (180, 60, 0), 'dragon_back': (330, 60, 0), 'bear': (270, 0, .16), 'sun': (290, 120, 0),
      'anchor': (150, 0, 0), 'anchor_s': (64, 0, 0), 'whale': (320, 0, 0), 'astrolabe': (270, 0, 0), 'astrolabe_s': (128, 0, 0), 'star': (230, 0, 0), 'star_s': (80, 0, 0), 'sword': (104, 200, 0), 'trident': (108, 150, 0), 'hammer': (170, 0, 0), 'arrow': (106, 0, 0), 'scythe': (290, 200, 0), 'saber': (86, 150, 0), 'bow': (240, 120, 0), 'meteor': (250, 200, 0), 'lava': (250, 200, 0),
      'horse': (270, 250, 0), 'hippocampus': (230, 150, 0), 'moon': (230, 200, 0), 'stag': (290, 200, .1), 'treant': (300, 200, 0), 'flower': (270, 0, 0), 'shark': (310, 150, 0), 'brazier': (260, 200, 0),
      'lyre': (210, 250, 0), 'owl': (310, 200, 0), 'golem': (290, 1500, .14), 'moonwing': (250, 250, 0), 'ram': (260, 200, 0), 'wolf': (270, 0, .12), 'phoenix': (320, 200, 0), 'phoenix_back': (330, 200, 0),
      'sunblade': (112, 0, 0), 'lavaspike': (112, 0, 0), 'lavadragon': (300, 90, .1),  # เฮลิออสอเวค (2026-12-28)
      'tidelance': (84, 60, 0), 'whirl': (230, 0, 0), 'icespout': (150, 60, 0),  # แอมฟิไทรต์อเวค
      'forgehammer': (104, 0, 0), 'slab': (140, 0, 0),  # เฮเฟสตัสอเวค
      'sunsigil': (230, 0, 0), 'stararrow': (30, 0, 0), 'shadowwolf': (236, 0, 0), 'wing': (196, 0, 0), 'moonpool': (250, 0, 0),  # เซอร์ซี โอไรออน ไลคาออน เซเลเน่ อเวค
      'moonblade': (116, 0, 0), 'spiritstag': (190, 0, 0),  # อาร์เทมิส
      'tideshield': (170, 0, 0), 'pelionspear': (268, 0, 0), 'wavehorse': (200, 0, 0), 'tideshield_s': (92, 0, 0), 'pelionspear_s': (150, 0, 0),  # อคิลลีส
      'fireeagle': (250, 0, 0), 'titanshield': (52, 0, 0), 'titanshield_s': (34, 0, 0),  # โพรมีธีอุส
      'grimoire': (132, 0, 0), 'grimoire_s': (52, 0, 0), 'drakehead': (120, 0, 0), 'runepage': (26, 0, 0),  # เมเดีย
      'vineleopard': (170, 0, 0), 'chalice': (110, 0, 0), 'chalice_s': (44, 0, 0), 'grapes': (30, 0, 0),  # ไดโอนีซุส
      'skytitan': (260, 0, 0), 'eclipseglobe': (96, 0, 0), 'starglobe': (56, 0, 0),  # แอตลาส
      'lionroar': (196, 0, 0), 'lionroar_s': (112, 0, 0), 'laborseal': (27, 0, 0),  # เฮราคลีส
      'prism': (150, 0, 0), 'sunmirror': (54, 0, 0), 'sunmirror_s': (30, 0, 0), 'sunclock': (230, 0, 0),  # ธีอา
      'cerberus': (230, 0, 0), 'hellgate': (128, 0, 0), 'soulhand': (54, 0, 0),  # ฮาเดส
      # สกิลบอสโลก (raid)
      'nscythe': (200, 0, 0), 'scales': (150, 200, 0), 'chain': (104, 0, 0), 'orb': (90, 0, 0), 'judge': (74, 0, 0),
      # ร่างปกติ: เอฟเฟกต์พื้นฐาน และอาวุธ/ภาพคู่กายย่อส่วน (_s)
      'slash': (150, 200, 0), 'wave': (290, 0, 0), 'flame': (92, 0, 0), 'vine': (112, 150, 0), 'blossom': (100, 0, 0), 'bomb': (24, 0, 0), 'burst': (124, 0, 0), 'claws': (130, 0, 0),
      'sword_s': (62, 200, 0), 'trident_s': (62, 150, 0), 'hammer_s': (98, 0, 0), 'arrow_s': (28, 0, 0), 'scythe_s': (160, 200, 0), 'saber_s': (48, 150, 0), 'bow_s': (112, 120, 0), 'meteor_s': (92, 200, 0),
      'moonwing_s': (124, 250, 0), 'ram_s': (124, 200, 0), 'lyre_s': (104, 250, 0), 'sun_s': (140, 120, 0), 'flower_s': (124, 0, 0)}
for n in sys.argv[1:] or FX:
    W, hole, fade = FX[n]; src = Image.open(R / f"art/novelai/fx/{n.removesuffix('_s')}.png"); a = np.array(src.convert('RGB')).astype(int); h, w = a.shape[:2]; clear = src.mode == 'RGBA' and (np.array(src.getchannel('A')) < 9).mean() > .1  # clear = เจนแบบพื้นใส
    white = a.min(-1) > 238; p = Image.new('L', (w + 2, h + 2), 255); p.paste(Image.fromarray((white * 255).astype(np.uint8)), (1, 1)); ImageDraw.floodfill(p, (0, 0), 128); al = np.array(p)[1:-1, 1:-1] != 128
    if clear: al = np.array(src.getchannel('A')) > 90
    if hole:
        L, _ = label(white & al & (abs(a - np.median(a[:6].reshape(-1, 3), 0)).max(-1) < 7)); sz = np.bincount(L.ravel()); sz[0] = 0; sz[L[h // 2 - 20:h // 2 + 20, w // 2 - 20:w // 2 + 20]] = 0; al &= ~(sz >= hole)[L]
    L, _ = label(al, np.ones((3, 3))); sz = np.bincount(L.ravel()); al &= (sz > 40)[L]; al = al * 255.
    y, x = np.nonzero(al); y0, y1, x0, x1 = y.min(), y.max() + 1, x.min(), x.max() + 1; a = a[y0:y1, x0:x1]; al = al[y0:y1, x0:x1]
    s = (W, round(W * al.shape[0] / al.shape[1])); B = lambda m: np.array(Image.fromarray(m.astype(np.float32), 'F').resize(s, Image.BOX)); A = B(al); c = np.dstack([B(a[..., i] * al / 255) for i in range(3)]) * 255 / np.maximum(A, 1)[..., None]
    A = np.where(A > 110, 255., 0)
    if fade: A *= np.clip((s[1] - 1 - np.arange(s[1])) / (s[1] * fade), 0, 1)[:, None]
    im = Image.fromarray(np.clip(c, 0, 255).astype(np.uint8)).quantize(96, kmeans=2, dither=0).convert('RGBA'); im.putalpha(Image.fromarray(A.astype(np.uint8))); b = np.array(im); b[b[..., 3] == 0] = 0
    Image.fromarray(b).save(R / f'game/assets/effects/{n}.webp', lossless=True, quality=100, method=6); print(n, s)
