# ดาวฮีโร่ 3 สี -> game/assets/ui/stars/<gold|purple|red>.webp 96x96  ต้นฉบับ NovelAI พื้นใส art/novelai/star_<สี>.png
# เปลี่ยนภาพ: วางทับต้นฉบับแล้วรัน py sprites/ui/make_stars.py   ดาวม่วงปรับสว่างขึ้นเพราะตอนย่อเล็กบนพื้นเข้มจะมืด
from pathlib import Path
from PIL import Image, ImageEnhance
R = Path(__file__).resolve().parents[2]
LIGHT = {'gold': 1.05, 'purple': 1.3, 'red': 1.12}
N = 96
for k, v in LIGHT.items():
    i = Image.open(R / f'art/novelai/star_{k}.png').convert('RGBA'); a = i.getchannel('A').point(lambda p: 0 if p < 12 else p); i.putalpha(a)
    i = i.crop(a.point(lambda p: 255 if p > 128 else 0).getbbox()); s = N / max(i.size); i = i.convert('RGBa').resize((round(i.width * s), round(i.height * s)), Image.LANCZOS).convert('RGBA')
    a = i.getchannel('A'); i = ImageEnhance.Brightness(i.convert('RGB')).enhance(v).convert('RGBA'); i.putalpha(a)
    o = Image.new('RGBA', (N, N)); o.paste(i, ((N - i.width) // 2, (N - i.height) // 2)); o.save(R / f'game/assets/ui/stars/{k}.webp', quality=92, method=6)
