import numpy as np,cv2,json,os
from scipy.ndimage import label,distance_transform_edt as edt
from PIL import Image
z=np.load('lay.npz');L=z['L'].astype(int);c=z['c'];al=z['al'];H,W=L.shape;y,x=np.mgrid[0:H,0:W]
_d=(al<.6)&(al>0)&(c.max(-1)<90);_,(iy,ix)=edt((al<.6)|(c.max(-1)<90),return_indices=True);c=c.copy();c[_d]=c[iy,ix][_d]  # พิกเซลโปร่งสีดำ
N=['train','halo','shL','shR','ribbon','hairB','skL','skR','torso','armL','mirror','neck','face','hairF'];M={k:(L==i)&(al>.02) for i,k in enumerate(N)}
EXT=dict(train=60,halo=22,ribbon=14,hairB=64,skL=46,skR=46,torso=46,neck=34,face=30,armL=10)
soft=lambda a:cv2.GaussianBlur(a.astype(np.float32),(0,0),.8);out={}
for i,k in enumerate(N):
  mk=M[k];front=np.zeros((H,W),bool)
  for j in N[i+1:]:front|=M[j]&(al>.9)
  rgb=c.astype(np.float32).copy();A=al*np.clip(soft(cv2.dilate(mk.astype(np.uint8),np.ones((3,3))))*1.5,0,1);e=EXT.get(k,0)
  if k in('mirror','armL','hairF','ribbon','shL','shR'):A=al*np.clip(soft(mk)*1.6,0,1)
  if e:
    inn=cv2.erode((mk&(al>.9)).astype(np.uint8),np.ones((7,7)))>0
    if inn.sum()<50:inn=mk
    d,(iy,ix)=edt(~inn,return_indices=True);g=(~mk)&(front if k in('hairB','train','halo','skL','skR') else cv2.erode(front.astype(np.uint8),np.ones((3,3)))>0)&(d<e+4);gs=M['skL']|M['skR'];g&=(k!='hairB')|~gs|(d<20);g&=(k!='halo')|(np.hypot(x-430,y-205)<112);g&=(k!='train')|(y<958)|(x<360)|(x>495)
    f=c[iy,ix].astype(np.float32);mm=(d<e+10).astype(np.float32);f=cv2.GaussianBlur(f*mm[...,None],(0,0),3)/np.maximum(cv2.GaussianBlur(mm,(0,0),3),1e-3)[...,None]
    if k=='hairB':q=np.clip((d-4)/26,0,.8)[...,None];f[:]=f*(1-q)+np.array([168,92,80])*q  # เงาผมหลังตัว
    if k=='train':q=(x>262)&(x<625);f[q]=(46,6,16);g&=(x>262)|(y>850)
    g2=g|(mk&(edt(~front)<(5.5 if k in('hairB','train') else 3.5 if k in('halo','skL') else 1.5))&(d<e+6));rgb[g2]=f[g2];A=np.where(g,np.maximum(A,np.clip((np.where(gs,20,e+4) if k=='hairB' else e+4)-d,0,8)/8),A)
  if k=='hairB':A=A*(1-np.clip((8-edt(~gs))/3,0,1)*np.clip((y-672)/10,0,1))  # เศษเส้นข้างกระโปรงใต้ปลายผม
  if k in('shL','shR'):_,(iy,ix)=edt(~(mk&(al>.45)),return_indices=True);q=al<.45;rgb[q]=rgb[iy,ix][q];A=A*(al>.06)
  if k in('shL','shR'):A=A*np.clip((edt(~front)-2)/2,0,1)  # ผลึกโปร่ง: เว้นขอบจากชิ้นหน้า ไม่เติม
  out[k]=(rgb,np.clip(A,0,1))
# ---------- หน้า (ทำที่ภาพขยาย 1024/260)
K=1024/260;X0,Y0=305,125;rd=lambda f:cv2.cvtColor(cv2.imread(f),cv2.COLOR_BGR2RGB);h=rd('head.png');blk=rd('blk1.png');mo=rd('mth3.png');yy,xx=np.mgrid[0:1024,0:1024]
def poly(p):
  f=np.zeros((1024,1024),np.uint8);cv2.fillPoly(f,[np.int32(p)],1,cv2.LINE_8);return f>0
E={'L':dict(ir=[(413,487),(419,476),(464,476),(471,490),(466,507),(458,512),(420,512),(413,501)],op=[(390,494),(402,484),(414,479),(420,474),(464,474),(474,483),(479,492),(470,503),(462,513),(418,514),(404,507),(396,501)],la=[(364,500),(366,464),(392,452),(404,462),(425,457),(450,457),(475,462),(490,470),(500,490),(496,494),(480,496),(466,481),(462,478),(425,478),(414,482),(402,492),(400,508),(384,502),(376,497)],ln=(382,482,502,524)),
   'R':dict(ir=[(584,510),(592,500),(610,500),(634,509),(639,518),(637,534),(629,544),(619,545),(603,538),(588,529),(582,520)],op=[(580,516),(586,503),(610,498),(636,507),(648,517),(659,532),(656,538),(640,541),(630,546),(616,547),(598,540),(582,531)],la=[(562,514),(566,502),(580,497),(590,489),(622,488),(640,497),(652,494),(666,494),(656,505),(664,516),(682,520),(690,540),(682,546),(640,546),(655,535),(640,512),(610,502),(592,503),(570,512)],ln=(564,516,684,556))}
lum=h.mean(-1);blum=blk.mean(-1);mat=lambda l,a,b:np.clip((a-l)/(a-b),0,1);F=lambda a,s=1.2:np.clip(cv2.GaussianBlur(a.astype(np.float32),(0,0),s)*1.1,0,1);big={};hole=np.zeros((1024,1024),np.uint8)
for e,q in E.items():
  op,ir=poly(q['op']),poly(q['ir']);la=mat(lum,175,105)*F(poly(q['la']),.8)*(1-F(ir&(yy>(480 if e=='L' else 506)),.8));hole|=cv2.dilate((op|(la>.15)).astype(np.uint8),np.ones((11,11)))
  w=np.full((1024,1024,3),(252,246,243),np.float32);top=min(p[1] for p in q['op']);sh=np.clip(1-(yy-top)/16,0,1)[...,None];w=w*(1-sh*.22)
  x0,y0,x1,y1=q['ln'];big['sc'+e]=(w,F(op));big['ir'+e]=(h,F(ir));big['la'+e]=(h,la);ln=mat(blum,190,95)*((xx>x0)&(xx<x1)&(yy>y0)&(yy<y1));
  if e=='L':ln*=(yy>482+np.clip((400-xx)*.35,0,12));
  big['ln'+e]=(blk,ln)
# ผิวใต้ตา = เปลือกตาจากภาพหลับตา ลบเส้นขนตาออก
lb_=cv2.dilate(((big['lnL'][1]+big['lnR'][1]>.08)|((blum<200)&(hole>0))).astype(np.uint8),np.ones((9,9)));sk=cv2.inpaint(blk,lb_,7,cv2.INPAINT_TELEA);s2=cv2.GaussianBlur(sk,(0,0),5);q=cv2.GaussianBlur(lb_.astype(np.float32),(0,0),2)[...,None];sk=sk*(1-q)+s2*q
base=np.array([253,231,214.]);sk=np.where((sk.mean(-1)<215)[...,None],base,sk);sk=cv2.GaussianBlur(sk.astype(np.float32),(0,0),3);q=(hole>0)[...,None];skin=np.where(q,sk,h).astype(np.uint8)
df=(np.abs(mo.astype(int)-h).max(-1)>26)&(xx>450)&(xx<560)&(yy>606)&(yy<674);df=cv2.morphologyEx(df.astype(np.uint8),cv2.MORPH_CLOSE,np.ones((21,21)));cs,_=cv2.findContours(df,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE);hull=np.zeros((1024,1024),np.uint8);cv2.fillPoly(hull,[cv2.convexHull(max(cs,key=cv2.contourArea))],255);hull=cv2.dilate(hull,np.ones((9,9)));big['mouth']=(mo,cv2.GaussianBlur(hull,(0,0),4)/255.)
T=np.float32([[1/K,0,X0],[0,1/K,Y0]]);sm=cv2.warpAffine(skin,T,(W,H),flags=cv2.INTER_AREA);hm=cv2.warpAffine(cv2.dilate(hole,np.ones((3,3)))*255,T,(W,H),flags=cv2.INTER_AREA)/255.
f,a=out['face'];out['face']=(f*(1-hm[...,None])+sm*hm[...,None],a)
# ---------- อัดลงแผ่นเดียว
P=[(k,rgb,a,0,0,1)for k,(rgb,a)in out.items()];Z=2
for k,(rgb,a) in big.items():
  o=260*Z;r2=cv2.resize(rgb.astype(np.float32)*a[...,None].astype(np.float32),(o,o),interpolation=cv2.INTER_AREA);a2=cv2.resize(a.astype(np.float32),(o,o),interpolation=cv2.INTER_AREA);P.append((k,r2/np.maximum(a2,1e-3)[...,None],a2,X0,Y0,Z))
R=[]
for k,rgb,a,ox,oy,zz in P:
  ys,xs=np.nonzero(a>.02);x0,x1,y0,y1=xs.min(),xs.max()+1,ys.min(),ys.max()+1;R.append([k,rgb[y0:y1,x0:x1],a[y0:y1,x0:x1],ox+x0/zz,oy+y0/zz,(x1-x0)/zz,(y1-y0)/zz])
AW=2048;sky=np.zeros(AW,int);pos={}
for r in sorted(R,key=lambda r:-r[1].shape[0]):
  hh_,ww=r[1].shape[0]+6,r[1].shape[1]+6;best=min(((sky[i:i+ww].max(),i)for i in range(0,AW-ww,4)));sky[best[1]:best[1]+ww]=best[0]+hh_;pos[r[0]]=(best[1]+3,best[0]+3)
AH=int(np.ceil(sky.max()/4)*4);at=np.zeros((AH,AW,4),np.float32)
for r in R:px,py=pos[r[0]];hh_,ww=r[1].shape[:2];at[py:py+hh_,px:px+ww,:3]=r[1];at[py:py+hh_,px:px+ww,3]=r[2]*255
a=at[...,3];bad=a<1;_,(iy,ix)=edt(bad,return_indices=True);at[...,:3][bad]=at[...,:3][iy,ix][bad]
im=Image.fromarray(at.clip(0,255).astype(np.uint8),'RGBA');im.save('atlas.webp',quality=84,alpha_quality=90,method=6)
js={r[0]:[*map(int,pos[r[0]]),r[1].shape[1],r[1].shape[0],*[round(float(v),2)for v in r[3:]]]for r in R};json.dump(dict(size=[AW,AH],parts=js),open('atlas.json','w'));print(AW,AH,os.path.getsize('atlas.webp'),js)
bg=Image.new('RGBA',im.size,(0,110,150,255));bg.alpha_composite(im);bg.convert('RGB').resize((AW*3//4,AH*3//4),1).save('v5.png')
