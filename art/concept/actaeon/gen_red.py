# prompt และ seed ของภาพแบบแอ็กทีออน: R1-4 = ชุด R1-4 seed 1, R5-8 = ชุด R1-4 seed 2 (รันซ้ำได้ภาพเดิม)
import json,subprocess,os,zipfile,sys,time
D='/tmp/claude-0/s/171418906850/scratchpad/act/'
H='1boy, solo, original, adult young man, actaeon the greek hunter, handsome bishounen, athletic, {{short messy brown hair, brown bangs}}, {{bright green eyes}}, confident smile, '
T=', dynamic heroic pose, full body, head to feet visible, character fills the frame, looking at viewer, {anime coloring}, {{soft detailed shading, intricate details}}, clean delicate lineart, glossy hair highlights, detailed sparkling eyes, dynamic flowing cape, gacha game splash art, warm rim light, simple background, {{plain white background}}, very aesthetic, masterpiece, best quality, no text'
AU='text, watermark, logo, signature, multiple views, extra characters, 1girl, realistic, blurry, from behind, extra arms, extra limbs, extra weapon, two bows, broken bow, cropped, out of frame, ground shadow, scenery, nude, shirtless, bare chest, halo, wings, child, sword, painterly, lowres, worst quality, bad quality, jpeg artifacts'
A={
'R1':'{{crimson hood with large fox ears, hood up, gold trim}}, {{huge branching golden deer antlers}}, {{majestic black and gold plate armor with crimson enamel, golden maple leaf filigree, huge ornate pauldrons shaped like golden maple leaves}}, {{very long flowing crimson cape turning into red maple leaves}}, golden greaves, quiver of golden arrows on back, {{holding one huge magnificent golden recurve bow shaped like deer antlers with glowing red gems}}, drawing a glowing arrow',
'R2':'{{deep emerald hood with large fox ears, hood up, baroque gold trim}}, {{huge branching golden deer antlers with emeralds}}, {{majestic white and gold armor with deep emerald green enamel, elaborate gold oak leaf filigree, huge ornate golden leaf pauldrons, large emerald brooch}}, {{very long flowing emerald cape with gold embroidery turning into glowing green leaves}}, golden greaves, quiver of golden arrows on back, {{holding one huge magnificent golden recurve bow shaped like deer antlers with glowing emerald crystals}}, drawing a glowing green arrow',
'R3':'{{white fur hood with large white fox ears, hood up, gold trim}}, {{huge branching white and gold deer antlers with hanging jade jewels}}, {{majestic white and gold hunter king armor, white fur collar, jade green silk sash, elaborate gold filigree, ornate pauldrons shaped like stag heads}}, {{very long flowing white cape with jade green lining and gold embroidery}}, golden greaves, quiver on back, {{holding one huge magnificent white and gold recurve bow shaped like deer antlers with glowing jade energy string}}, small glowing green petals',
'R4':'{{black hood with large wolf fox ears, hood up, gold trim}}, {{huge branching black and gold deer antlers glowing emerald at the tips}}, {{majestic dark black and gold armor with glowing emerald runes, stag skull pauldron, elaborate gold thorn filigree}}, {{very long flowing tattered dark green cape with glowing emerald inner lining}}, black golden greaves, quiver on back, {{holding one huge magnificent black and gold recurve bow of thorns with glowing emerald flame}}, emerald flames'}
CP='{{{zoomed out, small figure in center, wide empty margins}}}, 1boy, solo, original, {{{chibi, super deformed, very big head, small body, 3 heads tall}}}, {{pixel art, 16-bit game sprite, thick dark outline, simple cel shading}}, full body, short messy brown hair with bangs, large green eyes, '
CT=', {{three-quarter front view, body turned slightly to the right, both eyes visible}}, {{standing straight, feet together}}, confident smile, simple background, transparent background, very aesthetic, masterpiece, no text'
CU='nsfw, realistic, tall proportions, long legs, 1girl, tail, antlers, text, watermark, logo, multiple views, extra weapon, two bows, sword, extra arms, extra legs, scenery, ground, shadow, blurry, lowres, bad anatomy, bad hands, cropped, holding arrow, drawing bow'
C={
'A':'{{bright green hood with large fox ears, hood up, orange trim, small leaves on hood}}, golden leaf brooch with green gem, {{long green cape with teal lining}}, {{cream tunic with buttons}}, brown leather belt with pouches, brown leather gloves, brown pants, brown boots, quiver of white feather arrows on back, {{{holding one wooden bow with small leaves in one hand at his side, bow upright}}}',
'B':'{{deep purple hood with large fox ears, hood up, silver trim, hanging lilac wisteria flowers on hood}}, silver leaf brooch, {{long deep purple starry cape with silver edge}}, {{navy blue leather vest over white shirt}}, black belt, {{ornate silver bracers}}, dark pants, silver armored boots, quiver of white feather arrows on back, {{{holding one ornate white silver bow with glowing violet crystals in one hand at his side, bow upright}}}'}
def gen(n,p,uc,w,h,seed):
    out=f'{D}{n}_{seed}.png'
    if os.path.exists(out): return
    cap=lambda t:{'caption':{'base_caption':t,'char_captions':[]},'use_coords':False,'use_order':True}
    b={'input':p,'model':'nai-diffusion-5-full','action':'generate','parameters':{'params_version':3,'width':w,'height':h,'scale':6,'sampler':'k_euler_ancestral','steps':28,'n_samples':1,'seed':seed,'noise_schedule':'karras','negative_prompt':uc,'v4_prompt':cap(p),'v4_negative_prompt':cap(uc),'qualityToggle':False,'ucPreset':0}}
    for t in range(15):
        r=subprocess.run(['curl','-sS','-m','90','-o',out+'.zip','-w','%{http_code}','-X','POST','-H','content-type: application/json','--data-binary','@-','https://image.novelai.net/ai/generate-image'],input=json.dumps(b),capture_output=True,text=True)
        if r.stdout in('200','201'):
            z=zipfile.ZipFile(out+'.zip');open(out,'wb').write(z.read(z.namelist()[0]));os.remove(out+'.zip');print('ok',n,seed,flush=True);return
        if r.stdout!='429': print(n,seed,r.stdout,r.stderr,open(out+'.zip',errors='replace').read()[:200] if os.path.exists(out+'.zip') else '',flush=True);return
        time.sleep(3)
if __name__=='__main__':
    from concurrent.futures import ThreadPoolExecutor
    J=[(k,H+v+T,AU,832,1216,s) for s in(1,2) for k,v in A.items()]+[(k,CP+v+CT,CU,832,832,s) for s in(1,2,3,4) for k,v in C.items()]
    with ThreadPoolExecutor(2) as e: list(e.map(lambda a:gen(*a),J))
