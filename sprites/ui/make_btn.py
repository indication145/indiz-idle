# กล่องปุ่มทั้งเกม (ผู้ใช้ให้ออกแบบใหม่ 2026-12-30) -> game/assets/ui/panels/btn_<ชื่อ>.svg  48x48 มุมเว้า ใช้กับ border-image ตัดขอบ 16 (กฎอยู่ที่ .plain .ofil .seg ใน style.css)
# รัน: py sprites/ui/make_btn.py
from pathlib import Path
OUT = Path(__file__).resolve().parents[2] / 'game/assets'
GOLD = ('#fff3c4', '#d9a441', '#8a5a1a')
SKIN = {  # ขอบ(บน กลาง ล่าง) พื้น(บน กลาง ล่าง) เส้นใน ความเข้มเงาวาว
    'pearl': (GOLD, ('#ffffff', '#ece9f7', '#c9c3e2'), '#a99fd0', .75),
    'on': (GOLD, ('#fff4c8', '#f3cf74', '#dba645'), '#a8701f', .55),
    'rose': (('#ffd9c9', '#c8604a', '#7a2018'), ('#fff5f1', '#ffdcd2', '#efb3a5'), '#cf7a69', .6),
    'night': (GOLD, ('#4a3585', '#33245a', '#1f1440'), '#6d57ad', .1)}
def shape(d, r):  # สี่เหลี่ยมมุมเว้า ห่างขอบ d รัศมีเว้า r
    a, b = d, 48 - d
    return f'M{a+r} {a}H{b-r}A{r} {r} 0 0 0 {b} {a+r}V{b-r}A{r} {r} 0 0 0 {b-r} {b}H{a+r}A{r} {r} 0 0 0 {a} {b-r}V{a+r}A{r} {r} 0 0 0 {a+r} {a}Z'
def grad(i, c): return f'<linearGradient id="{i}" x2="0" y2="1">' + ''.join(f'<stop offset="{k / 2}" stop-color="{v}"/>' for k, v in enumerate(c)) + '</linearGradient>'
dots = ''.join(f'<circle cx="{x}" cy="{y}" r="1.5"/>' for x in (3.6, 44.4) for y in (3.6, 44.4))  # หมุดทองที่มุม
for name, (rim, fill, line, gloss) in SKIN.items():
    (OUT / f'ui/panels/btn_{name}.svg').write_text(f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="48" height="48"><defs>{grad('g', rim)}{grad('b', fill)}</defs>
<path d="{shape(.8, 6)}" fill="url(#g)" stroke="#1a1230" stroke-width="1.6"/><path d="{shape(3.4, 5.6)}" fill="url(#b)" stroke="#1a1230" stroke-opacity=".55" stroke-width=".8"/>
<path d="{shape(5.6, 5.2)}" fill="none" stroke="{line}" stroke-width=".9" opacity=".7"/><path d="M12 6.4H36" stroke="#fff" stroke-width="1.4" opacity="{gloss}"/>
<g fill="{rim[1]}" stroke="#1a1230" stroke-width=".8">{dots}</g></svg>''', encoding='utf8')
print('ok')
