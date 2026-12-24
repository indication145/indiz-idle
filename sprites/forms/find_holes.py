import sys,numpy as np
from PIL import Image,ImageDraw
im=Image.open(sys.argv[1]).convert('RGB');W,H=im.size;mn=np.array(im).min(-1)
p=Image.new('L',(W+2,H+2),255);p.paste(Image.fromarray(((mn>246)*255).astype(np.uint8)),(1,1));ImageDraw.floodfill(p,(0,0),128)
for y in range(3,H,5):
  for x in range(3,W,5):
    if p.getpixel((x+1,y+1))==255 and mn[y,x]>=252:
      b=np.array(p);ImageDraw.floodfill(p,(x+1,y+1),64);d=(np.array(p)==64)&(b!=64);n=d.sum()
      if n>250:
        ys,xs=np.where(d);print(f'{x},{y}',n,(xs.min(),ys.min(),xs.max(),ys.max()),'mean',round(mn[d[1:-1,1:-1]].mean(),1))
