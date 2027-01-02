"""ย่อภาพก่อนขึ้นเว็บ (ผู้ใช้ให้ทำ 2027-01-02 ให้เปิดเกมครั้งแรกเร็วขึ้น): python3 tools/pack_img.py <โฟลเดอร์เกม>
สร้าง .webp ข้างไฟล์เดิมใน assets/ ทุกโฟลเดอร์ย่อย แบบไม่เสียรายละเอียดจาก .png ทุกไฟล์ แล้วเปลี่ยนที่เรียกใช้ในโค้ดเป็น .webp
deploy.yml รันให้เอง ในโปรเจกต์ใช้ .png ตามเดิม ห้ามรันกับโฟลเดอร์ game/ จริง (โค้ดจะถูกแก้) ลองในเครื่องให้ก๊อปโฟลเดอร์ไปก่อน
ไฟล์ .png ยังอยู่บนเว็บ คนที่เปิดเกมรุ่นเก่าค้างไว้ภาพจะไม่หาย  ไอคอนแอป (icon*.png) ไม่แปลง เพราะระบบมือถือต้องการ PNG
พลาดไฟล์ไหน = ยกเลิกทั้งหมด โค้ดยังเรียก .png เกมใช้ได้ตามปกติ แค่โหลดช้ากว่า"""
import glob, os, re, sys
from concurrent.futures import ProcessPoolExecutor
from PIL import Image, ImageChops

SKIP = re.compile(r'icon[a-z0-9_]*$')
REF = re.compile(r'(?<!icon)(?<!icon_app)(?<!icon_app192)(?<!icon_app512)\.png\b')


def same(a, b):  # เท่ากันทุกพิกเซลที่มองเห็น (สีของจุดที่ใสสนิทไม่นับ)
    a, b = a.convert('RGBA'), b.convert('RGBA')
    if a.size != b.size or ImageChops.difference(a.getchannel('A'), b.getchannel('A')).getbbox():
        return False
    seen = a.getchannel('A').point(lambda v: 255 if v else 0)
    d = ImageChops.difference(a.convert('RGB'), b.convert('RGB'))
    return not Image.composite(d, Image.new('RGB', a.size), seen).getbbox()


def pack(png):
    out = png[:-4] + '.webp'
    im = Image.open(png)
    im = im if im.mode == 'RGB' and 'transparency' not in im.info else im.convert('RGBA')
    im.save(out, 'WEBP', lossless=True, quality=90, method=5)
    if not same(im, Image.open(out)):
        raise ValueError('ภาพไม่ตรงต้นฉบับ: ' + png)
    return os.path.getsize(png), os.path.getsize(out)


def main(game):
    pngs = [p for p in sorted(glob.glob(f'{game}/assets/**/*.png', recursive=True)) if not SKIP.match(os.path.basename(p)[:-4])]
    outs = [p[:-4] + '.webp' for p in pngs]
    clash = [o for o in outs if os.path.exists(o)]
    if clash or not pngs:
        sys.exit(f'มี .webp ชื่อเดียวกับ .png อยู่แล้ว: {clash}')  # ทับไม่ได้ เป็นคนละภาพ
    try:
        with ProcessPoolExecutor() as ex:
            size = list(ex.map(pack, pngs, chunksize=8))
    except Exception:
        for o in outs:
            if os.path.exists(o):
                os.remove(o)
        raise
    n = 0
    for f in sorted(f for d in ('', 'admin/', 'en/') for e in ('js', 'html', 'css') for f in glob.glob(f'{game}/{d}*.{e}')):
        s = open(f, encoding='utf-8', newline='').read()
        t, k = REF.subn('.webp', s)
        if k:
            n += k
            open(f, 'w', encoding='utf-8', newline='').write(t)
    a, b = (sum(x) / 1e6 for x in zip(*size))
    print(f'{len(size)} ภาพ {a:.1f} MB > {b:.1f} MB  แก้ที่เรียกใช้ {n} จุด')


if __name__ == '__main__':
    main(sys.argv[1].rstrip('/'))
