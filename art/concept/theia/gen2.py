# ธีอา ร่างปกติ รอบ 2: ต่อจาก C1 ผู้ใช้ขอให้เห็นผิวมากขึ้น (เปิดไหล่ แขน ขา) และปรับทรงเป็นกรีก: python3 art/concept/theia/gen2.py
import gen
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageDraw, ImageFont
K = '{{very long straight rose gold hair with a thick braid crown and golden ribbons}}, warm orange eyes, gentle confident smile, {{golden sunburst crown}}, '
Z = ', {{holding an ornate golden hand mirror glowing with warm light}}, {{several small triangular prism crystals floating around her, faint rainbow light}},'
gen.A = {
 'E': K + '{{sleeveless greek goddess gown, bare shoulders, bare arms, collarbone}}, {{deep crimson draped dress with flame gradient hem, gold sun embroidery}}, gold shoulder brooches, wide golden belt, golden arm bands and bracelets, {{long skirt with a side slit showing one leg}}, golden greek sandals, long flowing sheer golden shawl around her elbows' + Z,
 'F': K + '{{off-shoulder crimson and gold greek gown, bare shoulders, collarbone, golden sun necklace}}, {{detached long flowing sleeves with flame gradient}}, gold corset belt with sun emblem, {{white inner skirt, high-low crimson skirt short in front and long flowing behind like flames, bare legs}}, golden laced greek sandals' + Z,
 'G': K + '{{one-shoulder white and crimson greek peplos dress, bare arms, bare shoulder}}, {{crimson cape with flame gradient hem falling from one shoulder}}, ornate gold sun filigree belt, golden arm cuffs, golden choker, {{knee length layered skirt with gold trim}}, {{golden sandals with laces up the calves}}' + Z,
}
gen.T = gen.T.replace('modest fully covered outfit, ', 'elegant tasteful outfit, ')
gen.N = gen.N.replace('bare thighs, ', 'nsfw, underwear, swimsuit, ').replace(', halo', ', sideboob, chinese clothes, hanfu, kimono, halo')
with ThreadPoolExecutor(1) as e: list(e.map(lambda a: gen.gen(*a), [(k, s) for s in (1, 2) for k in gen.A]))
w, h = 540, 789; o = Image.new('RGB', (w * 4 + 40, (h + 8) * 2 + 16), '#2a2140'); d = ImageDraw.Draw(o); f = ImageFont.load_default(52)
for i, c in enumerate(['C', 'E', 'F', 'G']):
    for j in (0, 1):
        if c == 'C' and j: continue
        x, y = 8 + i * (w + 8), 8 + j * (h + 8); o.paste(Image.open(f'{gen.D}{c}{j+1}.png').convert('RGB').resize((w, h), 1), (x, y)); d.rounded_rectangle((x + 8, y + 8, x + 98, y + 72), 12, '#2a2140'); d.text((x + 53, y + 40), f'{c}{j+1}', '#ffd873', f, 'mm')
o.save(gen.D + '../theia_options2.png')
