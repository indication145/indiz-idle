import json,base64,io,subprocess,zipfile,time,numpy as np
from PIL import Image
U='lowres, artistic error, worst quality, bad quality, jpeg artifacts, very displeasing, chromatic aberration, text, logo, watermark'
def b64(i):b=io.BytesIO();i.save(b,'PNG');return base64.b64encode(b.getvalue()).decode()
def infill(im,mask,p,out,seed=1,uc='',scale=6,strength=1):
  W,H=im.size;m=mask.resize((W//8,H//8),Image.BOX).point(lambda v:255*(v>60)).resize((W,H),0).convert('RGB');uc=U+uc
  par={"params_version":3,"width":W,"height":H,"scale":scale,"sampler":"k_euler_ancestral","steps":28,"seed":seed,"extra_noise_seed":seed,"n_samples":1,"ucPreset":3,"qualityToggle":False,"noise_schedule":"karras","negative_prompt":uc,"strength":strength,"noise":0,"add_original_image":True,"image":b64(im.convert('RGB')),"mask":b64(m),
   "v4_prompt":{"caption":{"base_caption":p,"char_captions":[]},"use_coords":False,"use_order":True},"v4_negative_prompt":{"caption":{"base_caption":uc,"char_captions":[]}}}
  for _ in range(12):
    r=subprocess.run(['curl','-sS','-m','80','-o',out+'.zip','-w','%{http_code}','-X','POST','-H','content-type: application/json','--data-binary','@-','https://image.novelai.net/ai/generate-image'],input=json.dumps({"input":p,"model":"nai-diffusion-5-full-inpainting","action":"infill","parameters":par}),capture_output=True,text=True)
    if r.stdout!='429':break
    time.sleep(3)
  if r.stdout in('200','201'):z=zipfile.ZipFile(out+'.zip');open(out,'wb').write(z.read(z.namelist()[0]));return 1
  print(out,r.stdout,open(out+'.zip',errors='replace').read()[:200]);return 0
