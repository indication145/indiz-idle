from inf import *
from PIL import ImageDraw
h=Image.open('head.png').convert('RGB')
def box(*B):
  m=Image.new('L',(1024,1024));d=ImageDraw.Draw(m)
  for b in B:d.rounded_rectangle(b,12,fill=255)
  return m
E=box((364,448,506,530),(550,472,692,560));M=box((448,600,566,676))
b='1girl, solo, close-up portrait, adult woman, light pink brown hair, braid, gold halo, {anime coloring}, clean lineart, '
import sys
for s in(1,2,3):
  infill(h,E,b+'{{{sleeping, closed eyes, eyelashes pointing down}}}, calm, peaceful, downward curved eyelid line, gentle smile',f'blk{s}.png',s*7,', open eyes, happy, ^_^, wink, blush');time.sleep(.6)
for s in(1,2,3):infill(h,M,b+'{{open mouth smile}}, gentle happy smile, upper teeth',f'mth{s}.png',s);time.sleep(.6)
o=Image.new('RGB',(3*560,2*400),'white')
for i in range(3):
  for j,n in enumerate(('blk','mth')):o.paste(Image.open(f'{n}{i+1}.png').convert('RGB').crop((260,400,820,800)),(i*560,j*400))
o.save('vi.png')
