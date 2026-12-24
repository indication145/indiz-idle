# ใช้: py new_art.py <id> <purple|red> <ภาพ NovelAI พื้นขาว.png>  ย่อเป็น 560x818 ใส่พื้นหลังตามสีดาว ลง game/assets/art_<id>_<form>.webp
import sys, numpy as np
from PIL import Image
from make_forms import A, backdrop
i, form, f = sys.argv[1:4]
im = Image.open(f).convert('RGB'); s = max(560 / im.width, 818 / im.height); im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
x = (im.width - 560) // 2; im = im.crop((x, 0, x + 560, 818))
backdrop(im, np.array(im).astype(float), form).save(A / f'art_{i}_{form}.webp', quality=88, method=6)
