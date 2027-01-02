# ไอคอนสกิลและภาพเอฟเฟกต์ของธีอา (NovelAI): python3 art/novelai/fx/gen_theia.py <โฟลเดอร์> [ชื่อ=seed ...]  ไม่ใส่ชื่อ = ทุกภาพ seed 1 2
import json, subprocess, os, zipfile, time, sys
I = ', centered, fantasy game skill icon, no humans, pixel art, bold simple shapes, thick dark outline, strong contrast, bright highlights, golden orange glow, dark crimson background, full bleed, very aesthetic, masterpiece, no text'
A = ', centered, fantasy game skill icon, no humans, pixel art, bold simple shapes, thick dark outline, strong contrast, gold crimson and white glow, dark red background, full bleed, very aesthetic, masterpiece, no text'
X = ', centered, full object visible, game effect asset, no humans, single object, {{anime coloring}}, clean lineart, detailed, vivid, simple background, transparent background, very aesthetic, masterpiece, no text'
P = {
 'normal': ('one golden oval hand mirror shooting a bright diagonal beam of yellow light' + I, 768, 768, 0),
 'passive': ('one glowing golden heart shaped sun with soft light rays and small angel wings' + I, 768, 768, 0),
 'ult': ('one round golden sun clock dial with clock hands surrounded by four small light beams' + I, 768, 768, 0),
 'normal_red': ('magnificent golden sun mirror blazing with flames, splitting one light beam into three bright beams' + A, 768, 768, 0),
 'passive_red': ('radiant golden sun cradled by two golden wings, warm halo, ruby gem heart in the center' + A, 768, 768, 0),
 'ult_red': ('huge triangular crystal prism splitting white light into rainbow beams of red blue green and violet' + A, 768, 768, 0),
 'sunmirror': ('{{a single ornate oval golden mirror seen from the front}}, polished glowing pale yellow glass, short triangular sun ray spikes around the rim, no handle, floating, symmetrical' + X, 832, 832, 1),
 'prism': ('{{a single colossal tall crystal prism obelisk}}, clear faceted diamond crystal with faint rainbow refraction inside, sharp pointed top, ornate golden sun base with rubies, smaller crystal shards around the base, glowing from within, symmetrical' + X, 832, 1216, 1),
 'sunclock': ('{{a single round golden clock dial seen from the front}}, perfectly circular, twelve sun ray markers, filigree rings, glowing amber light, hollow open center, no clock hands, flat emblem, symmetrical' + X, 1024, 1024, 1),
}
def gen(D, k, seed):
    p, w, h, t = P[k]; out = f'{D}/{k}_{seed}.png'; n = 'hand, person, text, numbers, two objects, multiple, cropped, ground, scenery' if t else 'text, person, border, frame, lowres, blurry, hands'
    cap = lambda t: {'caption': {'base_caption': t, 'char_captions': []}, 'use_coords': False, 'use_order': True}
    b = {'input': p, 'model': 'nai-diffusion-5-full', 'action': 'generate', 'parameters': {'params_version': 3, 'width': w, 'height': h, 'scale': 6, 'sampler': 'k_euler_ancestral', 'steps': 28, 'n_samples': 1, 'seed': seed, 'noise_schedule': 'karras', 'negative_prompt': n, 'v4_prompt': cap(p), 'v4_negative_prompt': cap(n), 'qualityToggle': False, 'ucPreset': 0, 'tag_hint_transparent_background': bool(t)}}
    for _ in range(15):
        r = subprocess.run(['curl', '-sS', '-m', '80', '-o', out + '.zip', '-w', '%{http_code}', '-X', 'POST', '-H', 'content-type: application/json', '--data-binary', '@-', 'https://image.novelai.net/ai/generate-image'], input=json.dumps(b), capture_output=True, text=True)
        if r.stdout in ('200', '201'): z = zipfile.ZipFile(out + '.zip'); open(out, 'wb').write(z.read(z.namelist()[0])); os.remove(out + '.zip'); return print('ok', k, seed, flush=True)
        if r.stdout != '429': return print(k, r.stdout, open(out + '.zip', errors='replace').read()[:200])
        time.sleep(3)
for k, s in [(a.split('=')[0], int(a.split('=')[1])) for a in sys.argv[2:]] or [(k, s) for s in (1, 2) for k in P]: gen(sys.argv[1], k, s)
