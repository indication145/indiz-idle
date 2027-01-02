# กรอบปุ่มแท็บหน้าแผนที่ (ด่าน ดันเจี้ยน หอคอย อารีน่า) -> game/assets/ui/panels/tab_<on|off>.svg ใช้เป็น border-image (ตัดมุม 22) ใช้: py sprites/ui/make_tabs.py
from pathlib import Path
OUT = Path(__file__).resolve().parents[2] / 'game/assets'
SKIN = {  # กรอบ เส้นใน พื้น(บน กลาง ล่าง) อัญมณีมุม(สว่าง เข้ม) ความทึบเส้นใน
    'on': (('#fff6d0', '#f0c257', '#a86a1c', '#ffe08a'), '#ffe9a6', ('#ff8a4a', '#cf2f27', '#74101f'), ('#fff3c4', '#ff9d1e'), .85),
    'off': (('#d9cff5', '#8d78c4', '#4a3a7c', '#a996da'), '#a996da', ('#5a4496', '#382565', '#1f1440'), ('#e6d8ff', '#8a56dc'), .5)}
def grad(i, *c): return f'<linearGradient id="{i}" x2="0" y2="1">' + ''.join(f'<stop offset="{k/(len(c)-1):.2f}" stop-color="{v}"/>' for k, v in enumerate(c)) + '</linearGradient>'
def cut(p, c):  # สี่เหลี่ยมมุมเว้า p = ระยะจากขอบ c = ขนาดมุม
    r, b = 96 - p, 64 - p
    return f'M{p+c} {p}H{r-c}Q{r-c+1} {p+c-1} {r} {p+c}V{b-c}Q{r-c+1} {b-c+1} {r-c} {b}H{p+c}Q{p+c-1} {b-c+1} {p} {b-c}V{p+c}Q{p+c-1} {p+c-1} {p+c} {p}Z'
def gem(x, y, s=5.5): return f'<path d="M{x} {y-s}L{x+s} {y}L{x} {y+s}L{x-s} {y}Z" fill="url(#j)" stroke="#1a0d22" stroke-width="1.3"/><path d="M{x} {y-s+1.6}L{x-s+1.6} {y}H{x}Z" fill="#fff" opacity=".6"/>'
for name, (g, line, b, j, o) in SKIN.items():
    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 64" width="96" height="64"><defs>{grad('g', *g)}{grad('b', *b)}{grad('j', *j)}</defs>
<path d="{cut(1.5, 11)}" fill="url(#g)" stroke="#1a0d22" stroke-width="2" stroke-linejoin="round"/>
<path d="{cut(5.5, 11)}" fill="url(#b)" stroke="#1a0d22" stroke-width="1.6" stroke-linejoin="round"/>
<path d="{cut(9.5, 10)}" fill="none" stroke="{line}" stroke-width="1.1" opacity="{o}"/>
{gem(7, 7)}{gem(89, 7)}{gem(7, 57)}{gem(89, 57)}</svg>'''
    (OUT / f'ui/panels/tab_{name}.svg').write_text(svg, encoding='utf8')
print('ok')
