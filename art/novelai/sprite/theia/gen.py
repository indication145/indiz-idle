# ภาพท่าของธีอา 3 ร่าง ร่างละ 5 ภาพ (NovelAI พื้นใส): python3 art/novelai/sprite/theia/gen.py [ร่าง_ท่า=seed ...] ไม่ใส่ = เจนเฉพาะที่ยังไม่มี
import json, subprocess, os, zipfile, time, sys
D = os.path.dirname(os.path.abspath(__file__)) + '/raw/'
Q = '{{{zoomed out, small figure in center, wide empty margins}}}, 1girl, solo, original, adult sun goddess, {{{chibi, super deformed, very big head, small body, 3 heads tall}}}, {{pixel art, 16-bit game sprite, thick dark outline, simple cel shading}}, '
V = {'idle': '{{{three-quarter front view, body turned slightly to the right, both eyes visible}}}, full body, ', '': '{{side view, facing right, from side, three-quarter side view}}, full body, '}
H = '{{very long rose gold hair, braid crown}}, orange eyes, fair skin, gentle smile, '
F = {
 'base': (H + '{{golden tiara crown with short thick triangular sun spikes}}, {{white one-shoulder greek dress with gold trim and crimson underskirt, knee length, bare arms}}, {{crimson cape with orange flame hem}}, gold sun belt, golden sandals with laces, ', '{{ornate oval golden hand mirror with glowing yellow glass}}'),
 'purple': (H + '{{large golden sunburst crown}}, {{crimson and white one-shoulder greek dress, short skirt, bare arms}}, {{golden sun shaped shoulder armor}}, {{wide crimson cape with orange flame hem}}, {{big gold belt with amber gems}}, golden sandals with laces, ', '{{big round golden sun shaped mirror with short spiky rim, glowing plain bright yellow glass}}'),
 'red': (H + '{{hair tips burning with orange flames}}, {{huge golden sunburst crown with red rubies}}, {{white and gold one-shoulder goddess dress with ruby gems, crimson lining, skirt short in front, bare legs, bare arms}}, {{long cape made of burning fire}}, gold sun belt, golden sandals with laces, ', '{{magnificent big golden sun mirror blazing with bright flames}}'),
}
P = {
 'idle': '{{standing straight, neutral idle standing pose, both feet visible}}, {{holding %s in one hand beside her shoulder}}',
 'run': '{running to the right, legs apart mid stride, both feet visible}, hair and cape flowing behind to the left, holding %s in one hand',
 'run2': '{running to the right, one knee lifted, feet close together, both feet visible}, hair and cape flowing behind to the left, holding %s in one hand',
 'wind': '{{gathering light, holding %s close to her chest with both hands, mirror starting to glow}}, focused',
 'attack': '{{arm stretched forward to the right, pointing %s forward to the right, short burst of golden light from the mirror}}, hair and cape blowing back to the left',
}
U = 'orange slice, fruit, blue glass, long handle, text, watermark, logo, multiple views, sprite sheet, extra characters, 1boy, realistic, blurry, facing left, from behind, extra arms, extra limbs, two mirrors, sword, spear, staff, cropped, ground shadow, scenery, cleavage, nsfw, midriff, close-up, lowres, worst quality, bad quality, jpeg artifacts, child, '
def gen(f, k, seed):
    out = f'{D}{f}_{k}.png' if not os.environ.get('CAND') else f'{os.environ["CAND"]}/{f}_{k}_{seed}.png'; h, m = F[f]; p = Q + V.get(k, V['']) + h + P[k] % m + ', simple background, transparent background, no ground, no shadow, very aesthetic, masterpiece, no text'; n = U + ('profile, one eye, running, crouching' if k == 'idle' else 'front view')
    cap = lambda t: {'caption': {'base_caption': t, 'char_captions': []}, 'use_coords': False, 'use_order': True}
    b = {'input': p, 'model': 'nai-diffusion-5-full', 'action': 'generate', 'parameters': {'params_version': 3, 'width': 832, 'height': 832, 'scale': 6.5, 'sampler': 'k_euler_ancestral', 'steps': 28, 'n_samples': 1, 'seed': seed, 'noise_schedule': 'karras', 'negative_prompt': n, 'v4_prompt': cap(p), 'v4_negative_prompt': cap(n), 'qualityToggle': False, 'ucPreset': 0, 'tag_hint_transparent_background': True}}
    for _ in range(12):
        r = subprocess.run(['curl', '-sS', '-m', '80', '-o', out + '.zip', '-w', '%{http_code}', '-X', 'POST', '-H', 'content-type: application/json', '--data-binary', '@-', 'https://image.novelai.net/ai/generate-image'], input=json.dumps(b), capture_output=True, text=True)
        if r.stdout in ('200', '201'): z = zipfile.ZipFile(out + '.zip'); open(out, 'wb').write(z.read(z.namelist()[0])); os.remove(out + '.zip'); return print('ok', f, k, seed, flush=True)
        if r.stdout != '429': return print(f, k, r.stdout, open(out + '.zip', errors='replace').read()[:200])
        time.sleep(3)
J = [(*a.split('=')[0].split('_'), int(a.split('=')[1])) for a in sys.argv[1:]] or [(f, k, 42 if k == 'idle' else 7) for f in F for k in P if not os.path.exists(f'{D}{f}_{k}.png')]
for j in J: gen(*j)
