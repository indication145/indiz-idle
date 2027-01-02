# วัตถุดิบอัพดาว (หินธาตุ 4 ก้อน + หินอเวค) -> game/assets/items/materials/<fire|water|leaf|moon|soul>.png 64x64  ตัดจากแผ่น PixelLab sprites/mats/pixellab_sheet.png (4x4 ช่องละ 64)
# อยากเปลี่ยนแบบ แก้เลขช่องใน PICK (นับจาก 0 ซ้ายไปขวา บนลงล่าง) แล้วรัน: py sprites/ui/make_mats.py
from pathlib import Path
from PIL import Image
R = Path(__file__).resolve().parents[2]
PICK = {'fire': 0, 'water': 1, 'leaf': 2, 'moon': 3, 'soul': 4}
s = Image.open(R / 'sprites/mats/pixellab_sheet.png').convert('RGBA')
for k, q in PICK.items():
    i = s.crop((q % 4 * 64, q // 4 * 64, q % 4 * 64 + 64, q // 4 * 64 + 64)); i = i.crop(i.getbbox())
    o = Image.new('RGBA', (64, 64)); o.paste(i, ((64 - i.width) // 2, (64 - i.height) // 2)); o.save(R / f'game/assets/items/materials/{k}.png', optimize=True)
