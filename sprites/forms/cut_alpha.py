# ภาพใหญ่ 3 ร่างจากภาพ NovelAI ที่พื้นใสมาแล้ว (กลอคัส แอสทีเรีย เปิด Transparent BG ตอนเจน): ใช้ช่องใสในไฟล์ตรงๆ ไม่ต้องเจาะเอง
# ใช้: py sprites/forms/cut_alpha.py [id]  อ่าน art/novelai/<id>_<ร่าง>.png ได้ cover_<id>.webp art_<id>[_<form>].webp แล้วรัน make_card.py ต่อ
# SOLID = กรอบ (ซ้าย บน ขวา ล่าง) ที่ภาพจางเกินไป เช่นรองเท้าข้างหลัง ให้ทึบ  พิกัดภาพ 832x1216
import sys
from pathlib import Path
import numpy as np
from PIL import Image
R = Path(__file__).resolve().parents[2]; A = R / 'game/assets'; ids = sys.argv[1:] or ['glaucus', 'asteria']; sys.argv = sys.argv[:1]
from make_forms import rays
SOLID = {('glaucus', 'base'): [(225, 850, 420, 1180)], ('asteria', 'base'): [(405, 1000, 480, 1170)]}
TINT = {('glaucus', 'base'): [(225, 940, 420, 1180, (118, 84, 62))]}  # รองเท้าที่ออกมาสีเทา ให้เป็นหนังน้ำตาลเหมือนอีกข้าง
for i in ids:
    for form in ('base', 'purple', 'red'):
        a = np.array(Image.open(R / f'art/novelai/{i}_{form}.png').convert('RGBA')).astype(float); al = a[..., 3]; al[al < 8] = 0
        for x0, y0, x1, y1 in SOLID.get((i, form), []): b = al[y0:y1, x0:x1]; b[:] = np.clip(b * 1.0 / max(np.percentile(b[b > 60], 60), 1) * 255, 0, 255)
        for x0, y0, x1, y1, c in TINT.get((i, form), []): b = a[y0:y1, x0:x1, :3]; v = b.mean(-1, keepdims=True) / 150; b[:] = np.where(b.max(-1, keepdims=True) - b.min(-1, keepdims=True) < 46, np.clip(v * np.array(c), 0, 255), b)
        pre = np.dstack([a[..., :3] * al[..., None] / 255, al]); fit = lambda w, h: np.dstack([np.array(Image.fromarray(pre[..., j].astype(np.float32), 'F').resize((w, h), Image.LANCZOS)) for j in range(4)]).clip(0, 255)
        q = fit(560, 818); B = 255 if form == 'base' else rays(560, 818, 280, 818 * .36, 818, form); Image.fromarray((q[..., :3] + B * (1 - q[..., 3:] / 255)).clip(0, 255).astype(np.uint8)).save(A / f'art_{i}{"" if form == "base" else "_" + form}.webp', quality=88, method=6)
        if form == 'base': p = fit(684, 1000); k = np.maximum(p[..., 3:], 1) / 255; Image.fromarray(np.dstack([np.clip(p[..., :3] / k, 0, 255), p[..., 3]]).astype(np.uint8), 'RGBA').save(A / f'cover_{i}.webp', quality=90, method=6)
        print(i, form)
