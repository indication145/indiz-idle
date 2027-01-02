import sys;sys.argv=['x'];sys.path.insert(0,'/home/user/indiz-idle/sprites/forms')
import numpy as np,cv2,cut_art
from scipy.ndimage import label,binary_fill_holes,distance_transform_edt as edt
c,al=cut_art.cut('theia','red');c=c.astype(np.uint8);al=al.astype(np.float32);z=np.load('m2.npz');m={k:z[k].astype(np.float32) for k in z.files};H,W=al.shape;y,x=np.mgrid[0:H,0:W]
N=['train','halo','shL','shR','ribbon','hairB','skL','skR','torso','armL','mirror','neck','face','hairF'];I=N.index
def poly(*P):
  f=np.zeros((H,W),np.uint8);[cv2.fillPoly(f,[np.int32(p)],1) for p in P];return f>0
MAP=dict(halo='halo',hairF='hairF',face='face',neck='neck',ribbon='ribbon',armL='armL',armR='mirror',mirror='mirror',belt='torso',sash='torso',top='torso',skL='skL',skR='skR',red='torso',legs='torso',train='train')
K=list(m);a=np.stack([m[k]for k in K]);w=a.argmax(0);hit=a.max(0)>0;L=np.full((H,W),-1)
for i,k in enumerate(K):L[hit&(w==i)]=I(MAP[k])
r,g,b=[c[...,i].astype(int)for i in range(3)];gold=(r-b>60)&(g-b>30);d=np.hypot(x-430,y-205)
free=lambda:(L<0)
hairP=poly([(365,262),(395,240),(395,300),(380,420),(330,560),(300,660),(240,760),(150,760),(30,690),(30,460),(140,418),(215,425),(282,385),(338,305)],[(470,255),(500,285),(520,335),(535,400),(620,402),(780,440),(800,690),(600,760),(575,600),(530,470),(500,430),(478,340)],[(390,270),(408,300),(408,345),(330,360),(330,420),(300,380),(365,262)])
torsoP=poly([(390,470),(460,450),(505,440),(545,530),(600,650),(606,700),(560,720),(480,670),(440,640),(400,560)])
armP=poly([(506,345),(521,350),(545,395),(560,440),(572,430),(592,402),(615,385),(622,340),(668,340),(668,400),(640,412),(612,445),(566,476),(548,486),(530,468),(512,440),(518,398),(509,385)])
L[free()&torsoP&(gold|(r>150))]=I('torso')
L[free()&armP]=I('mirror');L[(L==I('hairB'))&armP&(r>215)&(g>165)]=I('mirror')
L[free()&hairP]=I('hairB')
L[free()&gold&(d<215)&(y<330)]=I('halo')
L[free()&(x<345)&(y<440)]=I('shL');L[free()&(x>500)&(y<440)]=I('shR')
L[free()&(y<735)&((x<300)|(x>575))]=I('hairB')
L[free()&(y>=735)&((x<220)|(x>660))]=I('train')
L[torsoP&(x>398)&(y>465)&(y<690)&gold&((L==I('skL'))|(L==I('hairB')))&(x<596)]=I('torso')
L[((L==I('shR'))|(L==I('hairB')))&gold&poly([(505,335),(640,335),(640,402),(600,412),(570,440),(520,395)])]=I('mirror')
L[(L==I('mirror'))&(x>630)&(y>335)&(y<420)&(al<.9)]=I('shR')
L[(L==I('neck'))&(x>465)]=I('hairB');L[poly([(125,715),(180,715),(180,780),(135,770)])&(al>.02)]=I('train')
sh=(L==I('shL'))|(L==I('shR'));L[sh&(d>58)&(d<112)]=I('halo');L[sh&(x>495)&(y>170)&(y<335)&(d<150)]=I('halo')
L[(L==I('train'))&poly([(384,800),(416,800),(416,890),(384,890)])&(r>150)]=I('torso')
L[(L==I('train'))&(np.minimum(np.minimum(r,g),b)>120)&(x>150)&(x<300)&(y>840)&(y<975)]=I('skL')
# แขนซ้าย (ซ้ายมือผู้ชม) ตัดที่หัวไหล่ ไม่ตัดกลางอก
L[(L==I('armL'))&~poly([(330,310),(392,318),(388,350),(378,402),(420,700),(100,700),(100,500),(300,400)])]=I('torso')
# คอ: เฉพาะช่วงใต้คาง ที่เหลือเป็นอก
L[poly([(392,300),(480,300),(478,334),(412,334)])&((L==I('neck'))|(L<0))&(r>150)]=I('neck');L[(L==I('neck'))&(y>334)]=I('torso')
L[free()&poly([(340,322),(412,330),(480,330),(510,345),(510,420),(380,420)])&(r>190)&(g>130)]=I('torso')
L[(L==I('face'))&(y>322)]=I('neck')
L[(L==I('train'))&(y<735)&(x>300)&(x<600)]=I('torso')
def clean(mn):
  global L
  lost=np.zeros((H,W),bool)
  for i,k in enumerate(N):
    q=((L==i)&(al>.02)).astype(np.uint8);l,n=label(q,np.ones((3,3)));s=np.bincount(l.ravel());lost|=(q>0)&np.isin(l,[j for j in range(1,n+1)if s[j]<(mn if k not in('train','shL','shR')else 12)])
  lost|=(L<0)&(al>.02);src=(al>.02)&~lost;_,(iy,ix)=edt(~src,return_indices=True);L=np.where(lost,L[iy,ix],L)
L[poly([(262,368),(300,322),(345,285),(378,254),(388,262),(352,306),(304,348),(268,374)])&(r-b>45)&((L==I('halo'))|(L==I('shL'))|(L==I('hairB')))&((d>112)|(y>268))&(x+y>628)&(x<372)]=I('ribbon')
clean(150);clean(150)
for k in('skL','skR','armL','hairF','ribbon','mirror','torso','face'): # เหลือก้อนใหญ่ก้อนเดียว เศษที่เหลือให้ชั้นข้างๆ
  q=(L==I(k))&(al>.02);l,n=label(q,np.ones((3,3)));s=np.bincount(l.ravel());s[0]=0;bad=q&(l!=s.argmax());src=(al>.02)&~q;_,(iy,ix)=edt(~src,return_indices=True);L=np.where(bad,L[iy,ix],L)
L[((L==I('train'))|(L==I('skL')))&poly([(384,800),(416,800),(416,890),(384,890)])&(r>120)]=I('torso')  # น่องขาหลัง ไม่ติดกับตัว
np.savez_compressed('lay.npz',L=L.astype(np.int8),c=c,al=al)
col=np.array([cv2.cvtColor(np.uint8([[[i*180//len(N),230,255]]]),cv2.COLOR_HSV2RGB)[0,0]for i in range(len(N))])
o=(c*.5+col[L]*.5);o[al<.02]=(40,40,40);e=(np.roll(L,1,0)!=L)|(np.roll(L,1,1)!=L);o[e&(al>.02)]=0;o=o.astype(np.uint8).copy()
for i,k in enumerate(N):cv2.putText(o,k,(5,20+i*18),0,.55,tuple(int(v)for v in col[i]),2)
Z=cv2.resize(o[230:560,290:690],(1000,825),interpolation=cv2.INTER_NEAREST);t=np.zeros((1216,1840,3),np.uint8);t[:,:832]=o;t[:825,840:]=Z;cv2.imwrite('v4.png',t[...,::-1])
