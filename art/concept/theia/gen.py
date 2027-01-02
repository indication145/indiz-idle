# prompt และ seed ของภาพแบบธีอา ร่างปกติ 4 แนว แนวละ 2 ภาพ (A1 = แนว A seed 1) รันซ้ำได้ภาพเดิม: python3 art/concept/theia/gen.py
import json, subprocess, os, zipfile, time
from concurrent.futures import ThreadPoolExecutor
D = os.path.dirname(os.path.abspath(__file__)) + '/'
H = '1girl, solo, original, adult woman, theia the titan goddess of light from greek myth, elegant, mature, tall, '
T = ' graceful standing pose, modest fully covered outfit, full body, head to feet visible, character fills the frame, looking at viewer, three-quarter front view, both eyes visible, {anime coloring}, {{soft detailed shading, intricate details}}, clean lineart, glossy hair highlights, detailed eyes, gacha game splash art, warm rim light, simple background, {{plain white background}}, very aesthetic, masterpiece, best quality, no text'
N = 'text, watermark, logo, 1boy, multiple girls, extra characters, child, loli, realistic, painterly, blurry, extra arms, extra limbs, cropped feet, scenery, cleavage, bare thighs, bare midriff, revealing clothes, halo, lowres, worst quality, bad quality, jpeg artifacts'
A = {
 'A': '{{very long wavy champagne blonde hair with iridescent opal tips}}, amber eyes, warm motherly smile, prism crystal earrings, thin gold sun ray circlet, {{white and cream layered long greek dress with high collar, orange gold trim, wide sheer sleeves}}, orange silk sash, {{one large round golden mirror floating above her open hand}}, small prism crystal pendant,',
 'B': '{{shoulder length wavy apricot orange hair, half updo with golden hairpins}}, golden eyes, calm wise smile, {{crown of small floating prism crystals}}, {{coral orange and ivory layered long gown with opal iridescent inner skirt, high collar, gold geometric facet embroidery, short shoulder cape}}, white gloves, {{holding a tall golden staff topped with a round mirror and a triangular prism crystal}},',
 'C': '{{very long straight rose gold hair with a thick braid crown and golden ribbons}}, warm orange eyes, gentle kind smile, golden sunburst hairpiece, {{deep crimson and gold layered long empress robe with high collar, very long wide sleeves with flame gradient hem, gold sun embroidery}}, white inner dress, long flowing sheer golden shawl, {{holding an ornate golden hand mirror with both hands, mirror glowing with warm light}}, {{several small triangular prism crystals floating around her, faint rainbow light}},',
 'D': '{{long honey brown hair in a low side braid over her shoulder, glowing golden streaks}}, {{warm tan skin}}, bright golden eyes, serene confident smile, {{sheer white and gold veil with a golden crescent tiara}}, {{sunset orange to teal gradient long greek gown with high neck, ivory long coat with stained glass pattern hem, gold filigree}}, {{holding a golden lantern with a large clear prism crystal inside}}, {{two round golden mirrors floating behind her shoulders}},',
}
def gen(k, s):
    out = f'{D}{k}{s}.png'
    if os.path.exists(out): return
    p = H + A[k] + T; cap = lambda t: {'caption': {'base_caption': t, 'char_captions': []}, 'use_coords': False, 'use_order': True}
    b = {'input': p, 'model': 'nai-diffusion-5-full', 'action': 'generate', 'parameters': {'params_version': 3, 'width': 832, 'height': 1216, 'scale': 6, 'sampler': 'k_euler_ancestral', 'steps': 28, 'n_samples': 1, 'seed': s, 'noise_schedule': 'karras', 'negative_prompt': N, 'v4_prompt': cap(p), 'v4_negative_prompt': cap(N), 'qualityToggle': False, 'ucPreset': 0}}
    for _ in range(12):
        r = subprocess.run(['curl', '-sS', '-m', '80', '-o', out + '.zip', '-w', '%{http_code}', '-X', 'POST', '-H', 'content-type: application/json', '--data-binary', '@-', 'https://image.novelai.net/ai/generate-image'], input=json.dumps(b), capture_output=True, text=True)
        if r.stdout in ('200', '201'): z = zipfile.ZipFile(out + '.zip'); open(out, 'wb').write(z.read(z.namelist()[0])); os.remove(out + '.zip'); return print('ok', k, s, flush=True)
        if r.stdout != '429': return print(k, s, r.stdout, open(out + '.zip', errors='replace').read()[:200])
        time.sleep(3)
def sheet():
    from PIL import Image, ImageDraw, ImageFont
    w, h = 540, 789; o = Image.new('RGB', (w * 4 + 40, (h + 8) * 2 + 16), '#2a2140'); d = ImageDraw.Draw(o); f = ImageFont.load_default(52)
    for i, k in enumerate('ABCD'):
        for j in (0, 1): x, y = 8 + i * (w + 8), 8 + j * (h + 8); o.paste(Image.open(f'{D}{k}{j+1}.png').convert('RGB').resize((w, h), 1), (x, y)); d.rounded_rectangle((x + 8, y + 8, x + 98, y + 72), 12, '#2a2140'); d.text((x + 53, y + 40), f'{k}{j+1}', '#ffd873', f, 'mm')
    o.save(D + '../theia_options.png')
if __name__ == '__main__':
    with ThreadPoolExecutor(2) as e: list(e.map(lambda a: gen(*a), [(k, s) for s in (1, 2) for k in A]))
    sheet()
