# แผนที่ด่านหน้าผจญภัย: art/novelai/map_<id โซน>.png (896x1152 ทางเดินจากล่างขึ้นบน) -> game/assets/map_<id>.webp
# และหน้าบอสบนหมุด game/assets/map_boss_<id บอส>.png 64x64 ตัดจากเฟรมแรกของ b_<บอส>.png
# ใช้: py sprites/screens/make_maps.py   ตำแหน่งหมุด 10 ด่านอยู่ที่ ROAD ใน game/ui.js (พิกเซลในภาพต้นฉบับ)
from pathlib import Path
from PIL import Image, ImageEnhance
R = Path(__file__).resolve().parents[2]
TONE = {'day': (.95, 1.15), 'coast': (1, 1.12), 'night': (1, 1.1), 'desert': (1, 1.05), 'snow': (1, 1), 'forge': (1, 1.1), 'olympus': (.95, .82)}          # ความสด ความสว่าง ให้กลมกลืนกับเมนูม่วง
FACE = {'golem': (53, 10), 'reef': (65, 14), 'night': (65, 16), 'chimera': (4, 38), 'boreas': (62, 8), 'talos': (54, 4), 'minotaur': (22, 40)}              # มุมซ้ายบนของช่องหน้าบอส 64x64
for k, (sat, lum) in TONE.items():
    im = Image.open(R / f'art/novelai/map_{k}.png').convert('RGB')
    im = ImageEnhance.Brightness(ImageEnhance.Color(im).enhance(sat)).enhance(lum); im.save(R / f'game/assets/map_{k}.webp', quality=82, method=6)
for b, (x, y) in FACE.items():
    Image.open(R / f'game/assets/b_{b}.png').convert('RGBA').crop((x, y, x + 64, y + 64)).save(R / f'game/assets/map_boss_{b}.png')
print('ok')
