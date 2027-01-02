# ไอคอนสกิลและภาพเอฟเฟกต์ของเฮราคลีส (NovelAI): python3 art/novelai/fx/gen_heracles.py <โฟลเดอร์> [ชื่อ=seed ...]  ไม่ใส่ชื่อ = ทุกภาพ seed 1 2
import json, subprocess, os, zipfile, time, sys
I = ', centered, fantasy game skill icon, no humans, pixel art, bold simple shapes, thick dark outline, strong contrast, bright highlights, emerald green glow, dark forest green background, full bleed, very aesthetic, masterpiece, no text'
A = ', centered, fantasy game skill icon, no humans, pixel art, bold simple shapes, thick dark outline, strong contrast, gold emerald and white glow, dark green background, full bleed, very aesthetic, masterpiece, no text'
X = ', centered, full object visible, game effect asset, no humans, single object, {{anime coloring}}, clean lineart, detailed, vivid, simple background, transparent background, very aesthetic, masterpiece, no text'
P = {
 'normal': ('one thick knotted wooden club with green olive leaves, diagonal, swinging with a white impact star' + I, 768, 768, 0),
 'passive': ('one golden lion head crest in front of a glowing green heart, small rising light rays' + I, 768, 768, 0),
 'ult': ('one golden roaring lion head in profile facing right with green curved sound waves coming from its mouth' + I, 768, 768, 0),
 'normal_red': ('magnificent golden club with emerald crystals smashing the ground, shockwave and flying rocks' + A, 768, 768, 0),
 'passive_red': ('white and gold lion head crest with a laurel wreath and a bright emerald in the center, rising phoenix like light' + A, 768, 768, 0),
 'ult_red': ('ring of twelve small round golden medallions around one huge glowing golden gauntlet fist' + A, 768, 768, 0),
 'lionroar': ('{{a single giant spirit lion head roaring, side profile facing right}}, mouth wide open with fangs, flowing golden mane blowing back to the left, glowing emerald eyes, translucent green and gold spirit energy, no body' + X, 1024, 832, 1),
 'laborseal': ('{{a single round golden medallion seen from the front}}, perfectly circular, embossed lion head emblem in the center, olive wreath rim, emerald glow, flat emblem, symmetrical' + X, 832, 832, 1),
 'hbg': ('{wood element color theme, emerald green and soft gold palette}, ancient olive grove sanctuary in greece, colossal weathered stone lion statues on both sides, twisted old olive trees with silver green leaves, broken marble columns with climbing ivy, twelve small golden shields hanging on the columns, morning sun rays through the leaves, no humans, scenery, background illustration for a hero portrait, symmetrical composition, wide open empty space in the center, soft glow behind the center, details concentrated on left and right sides, slightly soft focus, {anime background art}, painterly, atmospheric light, floating particles, very aesthetic, masterpiece, no text', 1024, 1024, 0),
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
