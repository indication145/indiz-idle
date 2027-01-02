import numpy as np,cv2,json
from seg import seg
from scipy.ndimage import label,distance_transform_edt as edt
z=np.load('lay.npz');L=z['L'].copy();c=z['c'];al=z['al'].copy();m=np.load('m2.npz');H,W=L.shape;y,x=np.mgrid[0:H,0:W]
N=['cape','sword','tailL1','tailL2','torso','neck','tailR','armL','armR','tuft','face','band','hair'];I=N.index
orig=cv2.cvtColor(cv2.imread('/home/user/indiz-idle/art/novelai/suriyan_red.png'),cv2.COLOR_BGR2RGB)
# ช่องขาวที่ถูกเจาะผิดในหน้า ผ้าคาด ปลายผ้า
for k in('face','band','tailL1','tailL2','tailR'):
  q=cv2.erode((m[k]>0).astype(np.uint8),np.ones((3,3)))>0;c[q]=orig[q];al[q]=1
q=(x>455)&(x<520)&(y>418)&(y<462)&((al<.98)|((orig.min(-1)>200)&(x>468)));q=cv2.dilate(q.astype(np.uint8),np.ones((3,3)))>0;c[q]=(44,40,40);al[q]=1
wq=cv2.dilate(((orig.min(-1)>228)&(((x>262)&(x<300)&(y>150)&(y<215))|((x>240)&(x<300)&(y>235)&(y<300)))).astype(np.uint8),np.ones((3,3)))>0;al[wq]=0
t=(L==I('torso'))&(al>.02);core=cv2.morphologyEx(t.astype(np.uint8),cv2.MORPH_OPEN,np.ones((9,9)));l,n=label(core);big=np.argmax(np.r_[0,np.bincount(l.ravel())[1:]]);T=cv2.dilate((l==big).astype(np.uint8),np.ones((7,7)))>0
T&=~((x<345)&(x>200)&(y<470)&(y>425))
loose=t&~T;src=(~t|T)&(al>.02);_,(iy,ix)=edt(~src,return_indices=True);L[loose]=L[iy,ix][loose]
r=c.astype(int);red=(r[...,0]-r[...,1]>24)&(x>532)&(x<600)&(y>925)&(y<1075)&(L==I('torso'));red=cv2.morphologyEx(red.astype(np.uint8),cv2.MORPH_OPEN,np.ones((3,3)))>0;L[red]=I('cape')
al[(L==I('tailL1'))&(x>345)]=0
lost=np.zeros((H,W),bool)
for i,k in enumerate(N):
  q=((L==i)&(al>.02)).astype(np.uint8);o_=cv2.morphologyEx(q,cv2.MORPH_OPEN,np.ones((5,5)));l,n=label(o_);s_=np.bincount(l.ravel());o_=np.isin(l,[j for j in range(1,n+1)if s_[j]>(260 if k not in('tuft','neck')else 60)]);lost|=(q>0)&~o_
src=(al>.02)&~lost;_,(iy,ix)=edt(~src,return_indices=True);L[lost]=L[iy,ix][lost]
M={k:(L==i)&(al>.02) for i,k in enumerate(N)}
def soft(a):return cv2.GaussianBlur(a.astype(np.float32),(0,0),.8)
out={}
EXT=dict(cape=60,sword=45,torso=46,neck=40,face=40,band=40,tailL1=30,tailL2=30,tailR=30,tuft=24)
for i,k in enumerate(N):
  mk=M[k];front=np.zeros((H,W),bool)
  for j in N[i+1:]:front|=M[j]
  rgb=c.astype(np.float32).copy();A=al*np.clip(soft(cv2.dilate(mk.astype(np.uint8),np.ones((3,3))))*1.5,0,1)
  e=EXT.get(k,0)
  if e:
    inn=cv2.erode(mk.astype(np.uint8),np.ones((7,7)))>0
    if inn.sum()<50:inn=mk
    d,(iy,ix)=edt(~inn,return_indices=True);g=(~mk)&cv2.erode(front.astype(np.uint8),np.ones((3,3))).astype(bool)&(d<e+4)
    if k=='torso':g&=~((y<432)&(x<436))
    f=c[iy,ix].astype(np.float32);mm=(d<e+10).astype(np.float32);f=cv2.GaussianBlur(f*mm[...,None],(0,0),3)/np.maximum(cv2.GaussianBlur(mm,(0,0),3),1e-3)[...,None]
    if k=='torso':b_=(f.max(-1)>95)&(y<1000);f[b_]=(40,36,35)
    if k=='neck':f[:]=(158,98,72)
    g2=g|(mk&~inn&(edt(~g)<4));rgb[g]=f[g];A=np.where(g,np.maximum(A,np.clip((e+4-d)/8,0,1)),A)
  out[k]=(rgb,np.clip(A,0,1))
# ---------- หน้า (ทำที่ภาพขยาย 1024/420)
K=1024/420;X0,Y0=200,40
h=cv2.cvtColor(cv2.imread('head.png'),cv2.COLOR_BGR2RGB);em=np.load('m3.npz');lum=h.mean(-1)
C=(230,660,660,900);br=np.maximum(seg(h,[(310,715),(290,702)],[(310,750),(350,700),(262,720)],(270,690,338,726),C),seg(h,[(440,712),(485,690)],[(530,735),(420,745),(560,700)],(405,672,512,716),C))>0
brow=cv2.dilate(br.astype(np.uint8),np.ones((5,5)))>0
def part(e,bx):
  w=em[e]>0;n=cv2.dilate(w.astype(np.uint8),np.ones((27,27)))>0;yy,xx=np.mgrid[0:1024,0:1024];dk=(lum<135)&n&~w&(xx>=bx[0])&(xx<bx[2])&(yy>=bx[1])&(yy<bx[3])
  return w,dk
wL,lL=part('eL',(255,700,345,790));wR,lR=part('eR',(455,682,578,780));white=wL|wR;lash=(lL|lR)&~brow
lash=cv2.morphologyEx(lash.astype(np.uint8),cv2.MORPH_CLOSE,np.ones((3,3)))>0
hole=cv2.dilate((white|lash|brow).astype(np.uint8),np.ones((9,9)));yy,xx=np.mgrid[0:1024,0:1024]
skin=cv2.inpaint(h,hole,9,cv2.INPAINT_TELEA);sk2=cv2.GaussianBlur(skin,(0,0),5);hh=cv2.erode(hole,np.ones((5,5)))>0;skin[hh]=sk2[hh]
b3=cv2.cvtColor(cv2.imread('blk3.png'),cv2.COLOR_BGR2RGB);l3=cv2.dilate(((b3.mean(-1)<165)&(yy>722)).astype(np.uint8),np.ones((9,9)));s3=cv2.GaussianBlur(cv2.inpaint(b3,l3,9,cv2.INPAINT_TELEA),(0,0),3);rr=np.clip((xx-478)/25.,0,1)[...,None]*(hole>0)[...,None];skin=(skin*(1-rr)+s3*rr).astype(np.uint8)
iris=((em['iL']>0)|(em['iR']>0));iris=cv2.morphologyEx(iris.astype(np.uint8),cv2.MORPH_CLOSE,np.ones((15,15)))>0;iris&=white
hl=(h.min(-1)>240)&cv2.dilate(iris.astype(np.uint8),np.ones((25,25))).astype(bool)&white
irh=iris|hl
scl=cv2.inpaint(h,(cv2.dilate(irh.astype(np.uint8),np.ones((7,7)))|(~white).astype(np.uint8)*(cv2.dilate(white.astype(np.uint8),np.ones((9,9))))),5,cv2.INPAINT_TELEA);ss=cv2.GaussianBlur(scl,(0,0),4);q=cv2.dilate(irh.astype(np.uint8),np.ones((7,7)))>0;scl[q]=ss[q]
ie=cv2.dilate(iris.astype(np.uint8),np.ones((3,3)))>0 
scl=h.astype(np.float32).copy()
for w in(wL,wR):
  ok=w&~cv2.dilate(irh.astype(np.uint8),np.ones((9,9))).astype(bool)&(h.min(-1)>120);ys=np.nonzero(w)[0];a_,b_=ys.min()-4,ys.max()+5;rows=np.array([np.median(h[j][ok[j]],0) if ok[j].sum()>3 else [np.nan]*3 for j in range(a_,b_)])
  g_=np.nonzero(~np.isnan(rows[:,0]))[0]
  for ch in range(3):rows[:,ch]=np.interp(np.arange(len(rows)),g_,rows[g_,ch])
  rows=cv2.GaussianBlur(rows.astype(np.float32),(1,0),3) if 0 else np.stack([np.convolve(np.pad(rows[:,ch],6,mode='edge'),np.ones(13)/13,'valid')for ch in range(3)],1)
  d_=cv2.dilate(w.astype(np.uint8),np.ones((9,9)))>0;yy_,xx_=np.nonzero(d_);scl[yy_,xx_]=rows[np.clip(yy_-a_,0,len(rows)-1)]
irc=h.copy()
blk=cv2.cvtColor(cv2.imread('blk3.png'),cv2.COLOR_BGR2RGB);bl=blk.mean(-1);ln=(bl<150)&(((xx>262)&(xx<345)&(yy>745)&(yy<782))|((xx>455)&(xx<580)&(yy>724)&(yy<768)))
l,n=label(ln);s=np.bincount(l.ravel());ln=np.isin(l,[j for j in range(1,n+1)if s[j]>60])
mo=cv2.cvtColor(cv2.imread('mth3.png'),cv2.COLOR_BGR2RGB);df=np.abs(mo.astype(int)-h).max(-1)>22;df&=(xx>345)&(xx<560)&(yy>818)&(yy<955)
df=cv2.morphologyEx(df.astype(np.uint8),cv2.MORPH_CLOSE,np.ones((21,21)));cs,_=cv2.findContours(df,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE);cm=max(cs,key=cv2.contourArea);hull=np.zeros((1024,1024),np.uint8);cv2.fillPoly(hull,[cv2.convexHull(cm)],255);hull=cv2.dilate(hull,np.ones((9,9)));ma=cv2.GaussianBlur(hull,(0,0),4)/255.
big={}
F=lambda a,s=1.2:np.clip(cv2.GaussianBlur(a.astype(np.float32),(0,0),s)*1.15,0,1)
big['lidL']=None
for e,w,la in(('L',wL,lL),('R',wR,lR)):
  half=(xx<370) if e=='L' else (xx>=370)
  big['sc'+e]=(scl,F(cv2.dilate(w.astype(np.uint8),np.ones((5,5)))));big['ir'+e]=(irc,F((ie|hl)&half));big['la'+e]=(h,F(lash&half));big['ln'+e]=(blk,F(ln&half));big['br'+e]=(h,F(brow&half,1))
del big['lidL']
big['mouth']=(mo,ma)
# ผิวไม่มีตาใส่กลับหน้า
sm=cv2.warpAffine(skin,np.float32([[1/K,0,X0],[0,1/K,Y0]]),(W,H),flags=cv2.INTER_AREA);hm=cv2.warpAffine((cv2.dilate(hole,np.ones((3,3)))*255),np.float32([[1/K,0,X0],[0,1/K,Y0]]),(W,H),flags=cv2.INTER_AREA)/255.
f,a=out['face'];out['face']=(f*(1-hm[...,None])+sm*hm[...,None],a)
# ---------- อัดลงแผ่นเดียว
P=[]
for k,(rgb,a) in out.items():P.append((k,rgb,a,0,0,1))
Z=2
for k,(rgb,a) in big.items():
  o=int(420*Z);r2=cv2.resize(rgb.astype(np.float32)*a[...,None].astype(np.float32),(o,o),interpolation=cv2.INTER_AREA);a2=cv2.resize(a.astype(np.float32),(o,o),interpolation=cv2.INTER_AREA);P.append((k,r2/np.maximum(a2,1e-3)[...,None],a2,X0,Y0,Z))
R=[]
for k,rgb,a,ox,oy,zz in P:
  ys,xs=np.nonzero(a>.02);x0,x1,y0,y1=xs.min(),xs.max()+1,ys.min(),ys.max()+1;R.append([k,rgb[y0:y1,x0:x1],a[y0:y1,x0:x1],ox+x0/zz,oy+y0/zz,(x1-x0)/zz,(y1-y0)/zz])
AW=2048;o=sorted(R,key=lambda r:-r[1].shape[0]);sky=np.zeros(AW,int);pos={}
for r in o:
  hh_,ww=r[1].shape[0]+6,r[1].shape[1]+6;best=min(((sky[i:i+ww].max(),i)for i in range(0,AW-ww,4)));sky[best[1]:best[1]+ww]=best[0]+hh_;pos[r[0]]=(best[1]+3,best[0]+3)
AH=int(np.ceil((sky.max())/4)*4);at=np.zeros((AH,AW,4),np.float32)
for r in R:
  px,py=pos[r[0]];hh_,ww=r[1].shape[:2];at[py:py+hh_,px:px+ww,:3]=r[1];at[py:py+hh_,px:px+ww,3]=r[2]*255
from PIL import Image
a=at[...,3];bad=a<1;_,(iy,ix)=edt(bad,return_indices=True);at[...,:3][bad]=at[...,:3][iy,ix][bad] # สีลามออกนอกขอบ กันขอบดำ
im=Image.fromarray(at.clip(0,255).astype(np.uint8),'RGBA');im.save('atlas.webp',quality=86,alpha_quality=90,method=6);im.save('atlas.png')
js={r[0]:[*map(int,pos[r[0]]),r[1].shape[1],r[1].shape[0],*[round(float(v),2)for v in r[3:]]]for r in R};json.dump(dict(size=[AW,AH],parts=js),open('atlas.json','w'));print(AW,AH,__import__('os').path.getsize('atlas.webp'),js)
bg=Image.new('RGBA',im.size,(0,150,110,255));bg.alpha_composite(im);bg.convert('RGB').resize((AW*3//4,AH*3//4),1).save('v5.png')
