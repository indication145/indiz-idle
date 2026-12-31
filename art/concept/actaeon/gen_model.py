# โมเดลในเกม: A1-4 B1-4 = seed 11-14 (ใช้ gen_red.py ชื่อ act.py)
import sys; sys.path.insert(0,'/tmp/claude-0/s/171418906850/scratchpad')
from act import *
from concurrent.futures import ThreadPoolExecutor
bow='{{{holding %s in his outstretched hand on the right, the entire tall bow fully visible beside him from top tip to bottom tip, bow upright, vertical}}}'
A=C['A'].split(', {{{holding')[0].replace('bright green hood','deep emerald forest green hood').replace('orange trim','thin gold trim').replace('long green cape with teal lining','long emerald green cape with dark teal lining')+', '+bow%'one large brown wooden recurve bow with small green leaves'
B=C['B'].split(', {{{holding')[0].replace('large fox ears, hood up','large fox ears with inner fur, hood up')+', '+bow%'one large ornate white silver recurve bow with glowing violet crystals'
U=CU+', {{broken bow, half bow, bow behind back}}, lime green, neon'
J=[(k,CP+v+CT,U,832,832,s) for s in(11,12,13,14) for k,v in(('A',A),('B',B))]
with ThreadPoolExecutor(2) as e: list(e.map(lambda a:gen(*a),J))
from PIL import Image
c=Image.new('RGB',(1800,900),(70,60,95))
for r,k in enumerate('AB'):
  for s in range(4):
    f=f'{D}{k}_{s+11}.png'
    if not os.path.exists(f): continue
    im=Image.open(f).convert('RGBA'); a=im.getchannel('A'); im=im.crop(a.point(lambda a:255*(a>40)).getbbox()); im.thumbnail((440,440)); c.paste(im,(s*450,r*450),im)
c.save(D+'s3.png')
