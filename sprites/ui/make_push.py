# ปุ่มลุยด่านบนหน้าผจญภัย -> game/assets/ui/panels/push_<red|quiet>.svg (240x64) ใช้: py sprites/ui/make_push.py
from pathlib import Path
OUT = Path(__file__).resolve().parents[2] / 'game/assets'
GOLD, GOLDL = ('#fff6d0', '#f0c257', '#a86a1c', '#ffe08a'), '#ffe9a6'
SILV, SILVL = ('#ffffff', '#b9add8', '#5b4c8c', '#e0d8f6'), '#cfc4ee'
SKIN = {  # กรอบ เส้นใน พื้น(บน กลาง ล่าง) แสงกลาง อัญมณี(สว่าง เข้ม)
    'red': (GOLD, GOLDL, ('#ff7a45', '#d32f27', '#7a0f1e'), '#ffc36b', ('#fff0b8', '#ff9d1e')),
    'quiet': (SILV, SILVL, ('#7c63c4', '#4a3585', '#231648'), '#b79cff', ('#f3e6ff', '#9a5cf0'))}
FRAME = 'M30 9H98L107 3H133L142 9H210L221 21L237 32L221 43L210 55H142L133 61H107L98 55H30L19 43L3 32L19 21Z'
BODY = 'M33 14H100L109 9H131L140 14H207L217 25L224 32L217 39L207 50H140L131 55H109L100 50H33L23 39L16 32L23 25Z'
def gem(x, y, w, h):
    return (f'<path d="M{x} {y-h}L{x+w} {y}L{x} {y+h}L{x-w} {y}Z" fill="url(#g)" stroke="#1a0d22" stroke-width="1.4"/>'
            f'<path d="M{x} {y-h+2.4}L{x+w-2.2} {y}L{x} {y+h-2.4}L{x-w+2.2} {y}Z" fill="url(#j)"/><path d="M{x} {y-h+2.4}L{x-w+2.2} {y}H{x}Z" fill="#fff" opacity=".55"/>')
def grad(i, *c): return f'<linearGradient id="{i}" x2="0" y2="1">' + ''.join(f'<stop offset="{k/(len(c)-1):.2f}" stop-color="{v}"/>' for k, v in enumerate(c)) + '</linearGradient>'
curl = '<path d="M34 32C40 22 48 20 54 24C49 23 45 26 47 29C49 32 53 30 52 27M34 32C40 42 48 44 54 40C49 41 45 38 47 35C49 32 53 34 52 37"/>'
for name, (g, line, b, glow, j) in SKIN.items():
    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 64" width="240" height="64"><defs>{grad('g', *g)}{grad('b', *b)}{grad('j', *j)}<radialGradient id="r"><stop stop-color="{glow}" stop-opacity=".75"/><stop offset="1" stop-color="{glow}" stop-opacity="0"/></radialGradient><clipPath id="c"><path d="{BODY}"/></clipPath></defs>
<path d="{FRAME}" fill="url(#g)" stroke="#1a0d22" stroke-width="2.4" stroke-linejoin="round"/>
<path d="{BODY}" fill="url(#b)" stroke="#1a0d22" stroke-width="1.8" stroke-linejoin="round"/>
<g clip-path="url(#c)"><ellipse cx="120" cy="54" rx="86" ry="24" fill="url(#r)"/><path d="M0 0H240V24C170 31 70 31 0 24Z" fill="#fff" opacity=".17"/></g>
<path d="M36 18H102L110 13H130L138 18H204L213 27L218 32L213 37L204 46H138L130 51H110L102 46H36L27 37L22 32L27 27Z" fill="none" stroke="{line}" stroke-width="1" opacity=".75"/>
<g fill="none" stroke="{line}" stroke-width="1.3" stroke-linecap="round" opacity=".6">{curl}<g transform="matrix(-1 0 0 1 240 0)">{curl}</g></g>
{gem(12, 32, 8, 11)}{gem(228, 32, 8, 11)}{gem(120, 6, 8, 5.5)}{gem(120, 58, 6, 4.5)}</svg>'''
    (OUT / f'ui/panels/push_{name}.svg').write_text(svg, encoding='utf8')
print('ok')
