# ภาพท่าของเฮราคลีส 3 ร่าง ร่างละ 5 ภาพ (NovelAI พื้นใส): python3 art/novelai/sprite/heracles/gen.py [ร่าง_ท่า=seed ...] ไม่ใส่ = เจนเฉพาะที่ยังไม่มี
import json, subprocess, os, zipfile, time, sys
D = os.path.dirname(os.path.abspath(__file__)) + '/raw/'
Q = '{{{zoomed out, small figure in center, wide empty margins}}}, 1boy, solo, original, adult greek hero, muscular, {{{chibi, super deformed, very big head, small body, 3 heads tall}}}, {{pixel art, 16-bit game sprite, thick dark outline, simple cel shading}}, '
V = {'idle': '{{{three-quarter front view, body turned slightly to the right, both eyes visible}}}, full body, ', '': '{{side view, facing right, from side, three-quarter side view}}, full body, '}
H = '{{long wild golden blonde hair like a lion mane}}, clean shaven, amber eyes, fair skin, '
# ท่ายืนร่างปกติ ผู้ใช้เลือก seed 7 (2027-01-02) ผมชี้มีหน้าม้า ท่าอื่นของร่างนี้จึงใช้ทรงผมเดียวกัน ส่วน red_attack ใช้ seed 11
HB = '{{messy spiky golden blonde hair with spiky bangs over the forehead, long shaggy hair down his back}}, clean shaven, big amber eyes, fair skin, '
F = {
 'base': (H + '{{golden lion head shoulder guard on one shoulder}}, {{one shoulder white tunic, leather strap across the chest, bare muscular arms, bandaged forearms}}, {{long olive green sash and olive green skirt with gold trim}}, brown leather greaves, sandals, ', '{{one short thick wooden club with a few green olive leaves}}'),
 'purple': (H + '{{golden laurel crown}}, {{golden lion head shoulder guard}}, {{one shoulder white tunic, bronze half breastplate, bare muscular arm}}, {{dark emerald green cape}}, emerald green skirt with gold trim and brown leather strips, wide bronze belt, bronze bracers, sandals, ', '{{one short thick dark wooden club with glowing bright green cracks and green leaves}}'),
 'red': (H + '{{glowing yellow hair tips}}, {{golden laurel crown with emeralds}}, {{big golden lion head shoulder armor with fluffy white mane}}, {{white and gold scale armor, white war skirt with emerald gems}}, {{long emerald green cape with gold trim}}, golden gauntlets, golden greaves, ', '{{one short thick golden club with big green emerald crystals on its head}}'),
}
P = {
 'idle': '{{standing straight, neutral idle standing pose, both feet visible, calm confident smile}}, {{holding %s in one hand, lowered at his side}}',
 'run': '{running to the right, legs apart mid stride, both feet visible}, hair and cloth flowing behind to the left, carrying %s on his shoulder',
 'run2': '{running to the right, one knee lifted, feet close together, both feet visible}, hair and cloth flowing behind to the left, carrying %s on his shoulder',
 'wind': '{{winding up a heavy swing, raising %s high above and behind his head with both hands, knees bent}}, fierce eyes',
 'attack': '{{lunging to the right, smashing %s forward to the right, arms extended, club head far to the right in front of him}}, fierce shout, hair and cloth blowing back to the left',
}
U = 'text, watermark, logo, multiple views, sprite sheet, extra characters, 1girl, beard, realistic, blurry, facing left, from behind, extra arms, extra limbs, two clubs, two weapons, sword, spear, axe, hammer, shield, helmet, bare chest, cropped, ground shadow, scenery, nsfw, close-up, lowres, worst quality, bad quality, jpeg artifacts, child, '
def gen(f, k, seed):
    out = f'{D}{f}_{k}.png' if not os.environ.get('CAND') else f'{os.environ["CAND"]}/{f}_{k}_{seed}.png'; h, m = F[f]; h = h.replace(H, HB) if f == 'base' and k != 'idle' else h; p = Q + V.get(k, V['']) + h + P[k] % m + ', simple background, transparent background, no ground, no shadow, very aesthetic, masterpiece, no text'; n = U + ('profile, one eye, running, crouching' if k == 'idle' else 'front view')
    cap = lambda t: {'caption': {'base_caption': t, 'char_captions': []}, 'use_coords': False, 'use_order': True}
    b = {'input': p, 'model': 'nai-diffusion-5-full', 'action': 'generate', 'parameters': {'params_version': 3, 'width': 832, 'height': 832, 'scale': 6.5, 'sampler': 'k_euler_ancestral', 'steps': 28, 'n_samples': 1, 'seed': seed, 'noise_schedule': 'karras', 'negative_prompt': n, 'v4_prompt': cap(p), 'v4_negative_prompt': cap(n), 'qualityToggle': False, 'ucPreset': 0, 'tag_hint_transparent_background': True}}
    for _ in range(12):
        r = subprocess.run(['curl', '-sS', '-m', '80', '-o', out + '.zip', '-w', '%{http_code}', '-X', 'POST', '-H', 'content-type: application/json', '--data-binary', '@-', 'https://image.novelai.net/ai/generate-image'], input=json.dumps(b), capture_output=True, text=True)
        if r.stdout in ('200', '201'): z = zipfile.ZipFile(out + '.zip'); open(out, 'wb').write(z.read(z.namelist()[0])); os.remove(out + '.zip'); return print('ok', f, k, seed, flush=True)
        if r.stdout != '429': return print(f, k, r.stdout, open(out + '.zip', errors='replace').read()[:200])
        time.sleep(3)
J = [(*a.split('=')[0].split('_'), int(a.split('=')[1])) for a in sys.argv[1:]] or [(f, k, 42 if k == 'idle' else 7) for f in F for k in P if not os.path.exists(f'{D}{f}_{k}.png')]
for j in J: gen(*j)
