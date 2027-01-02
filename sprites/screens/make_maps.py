# แผนที่ด่านหน้าผจญภัย: art/novelai/map_<id โซน>.png (896x1152 ทางเดินจากล่างขึ้นบน) -> game/assets/world/maps/<id>.webp
# และหน้าบอสบนหมุด game/assets/enemies/boss_faces/<id บอส>.png 64x64 ตัดจากเฟรมแรกของ enemies/bosses/<บอส>.png
# ใช้: py sprites/screens/make_maps.py   ตำแหน่งหมุด 10 ด่านอยู่ที่ ROAD ใน game/ui.js (พิกเซลในภาพต้นฉบับ)
from pathlib import Path
from PIL import Image, ImageEnhance
R = Path(__file__).resolve().parents[2]
TONE = {'day': (.95, 1.15), 'coast': (1, 1.12), 'night': (1, 1.1), 'desert': (1, 1.05), 'snow': (1, 1), 'forge': (1, 1.1), 'olympus': (.95, .82)}          # ความสด ความสว่าง ให้กลมกลืนกับเมนูม่วง
FACE = {'golem': (53, 10), 'reef': (65, 14), 'night': (65, 16), 'chimera': (4, 38), 'boreas': (62, 8), 'talos': (54, 4), 'minotaur': (22, 40),
        'boar': (44, 98), 'charybdis': (44, 42), 'charon': (70, 32), 'scorpion': (88, 22), 'griffin': (32, 104), 'bronzebull': (40, 74), 'argus': (60, 54)}              # มุมซ้ายบนของช่องหน้าบอส 64x64
for k, (sat, lum) in TONE.items():
    im = Image.open(R / f'art/novelai/map_{k}.png').convert('RGB')
    im = ImageEnhance.Brightness(ImageEnhance.Color(im).enhance(sat)).enhance(lum); im.save(R / f'game/assets/world/maps/{k}.webp', quality=82, method=6)
for b, (x, y) in FACE.items():
    Image.open(R / f'game/assets/enemies/bosses/{b}.png').convert('RGBA').crop((x, y, x + 64, y + 64)).save(R / f'game/assets/enemies/boss_faces/{b}.png')
# หน้าบอสดันเจี้ยน (ใช้ในหอคอย) ตัดจากต้นฉบับ เพราะ b_ ของกลุ่มนี้ถูกขยายแล้ว
RAW = {'cyclops': (48, 18), 'hydra': (70, 10), 'medusa': (67, 36), 'cerberus': (50, 40), 'kraken': (70, 46), 'ladon': (16, 44), 'sphinx': (32, 34), 'typhon': (58, 30), 'mimic': (70, 34)}
for b, (x, y) in RAW.items():
    im = Image.open(R / f'sprites/monsters/boss/{b}_attack.png').convert('RGBA').crop((x, y, x + 64, y + 64)); im.putalpha(im.getchannel('A').point(lambda v: 255 if v > 110 else 0)); im.save(R / f'game/assets/enemies/boss_faces/{b}.png')
print('ok')
