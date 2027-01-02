# เฮราคลีส ร่างปกติ 4 แนว แนวละ 2 ภาพ (A1 = แนว A seed 1) รันซ้ำได้ภาพเดิม: python3 art/concept/heracles/gen.py  ใช้ตัวเจนเดียวกับธีอา
import os, sys
D = os.path.dirname(os.path.abspath(__file__)) + '/'
sys.path.insert(0, D + '../theia')
import gen
from PIL import Image, ImageDraw, ImageFont
gen.D = D
gen.H = '1boy, solo, original, adult man, mature male, heracles the greek hero, {{very muscular build, broad shoulders}}, tall, '
gen.T = ' standing firmly, arms away from the body, full body, head to feet visible, whole weapon visible inside the frame, looking at viewer, three-quarter front view, body turned slightly to the right, both eyes visible, {anime coloring}, {{soft detailed shading, intricate details}}, clean lineart, detailed eyes, gacha game splash art, warm rim light, simple background, {{plain white background}}, very aesthetic, masterpiece, best quality, no text'
gen.N = 'text, watermark, logo, 1girl, multiple boys, extra characters, child, young boy, shota, realistic, painterly, blurry, extra arms, extra limbs, cropped feet, cropped weapon, out of frame, scenery, covered eyes, hair over eyes, full plate armor, shield, sword, axe, bow, horns, animal ears, nude, nsfw, halo, lowres, worst quality, bad quality, jpeg artifacts'
gen.A = {
 'A': '{{short messy dark brown hair, short trimmed beard}}, tan skin, sharp green eyes, confident heroic grin, {{golden lion pelt worn as a hood, upper lion jaw resting above his forehead, mane around his neck}}, {{olive green greek chiton off one shoulder}}, leather belt with a bronze lion buckle, leather bracers, greek sandals, {{holding a huge knotted olive wood club resting on his shoulder}},',
 'B': '{{long wild golden blonde hair like a lion mane tied half back}}, clean shaven, amber eyes, calm gentle protective smile, {{lion pelt draped over one shoulder like a cape, lion head as a shoulder guard}}, {{long olive green sash and layered greek war skirt with gold trim}}, bandaged forearms, bronze greaves, {{holding a thick olive wood club with living leaves and small olives growing from it, lowered at his side}},',
 'C': '{{black hair in a warrior braid with shaved sides}}, {{old scars across his arms and chest}}, {{glowing green curse markings on one arm}}, fierce green eyes, brooding restrained fury, {{dark maned lion pelt tied around his waist by its paws, lion head hanging at his hip}}, {{olive green wrapped scarf and open sleeveless coat}}, broken chains on his wrists, {{holding a heavy spiked dark olive wood club bound with bronze bands in one hand pointing down}},',
 'D': '{{swept back auburn red hair with an olive leaf laurel wreath}}, {{thick short beard}}, bright green eyes, hearty noble laugh, older veteran hero, {{white gold lion pelt worn as a grand fur mantle on both shoulders, lion head clasped on his chest as a golden brooch}}, {{long flowing olive green cape, bronze muscle cuirass, ivory and olive greek skirt}}, golden arm bands, {{holding an enormous polished olive wood club with gold rings upright, its tip on the ground}},',
}
def sheet():
    w, h = 540, 789; o = Image.new('RGB', (w * 4 + 40, (h + 8) * 2 + 16), '#2a2140'); d = ImageDraw.Draw(o); f = ImageFont.load_default(52)
    for i, k in enumerate('ABCD'):
        for j in (0, 1): x, y = 8 + i * (w + 8), 8 + j * (h + 8); o.paste(Image.open(f'{D}{k}{j+1}.png').convert('RGB').resize((w, h), 1), (x, y)); d.rounded_rectangle((x + 8, y + 8, x + 98, y + 72), 12, '#2a2140'); d.text((x + 53, y + 40), f'{k}{j+1}', '#ffd873', f, 'mm')
    o.save(D + '../heracles_options.png')
if __name__ == '__main__':
    for s in (1, 2):
        for k in gen.A: gen.gen(k, s)
    sheet()
