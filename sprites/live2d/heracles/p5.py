import sys,os;F0=sys.argv[1];os.chdir(os.path.join(os.environ.get('D',os.path.dirname(os.path.abspath(__file__))),F0))
import numpy as np,cv2,json
from scipy.ndimage import label,distance_transform_edt as edt
from PIL import Image
z=np.load('lay.npz');L=z['L'].astype(int);c=z['c'];al=z['al'];H,W=L.shape;y,x=np.mgrid[0:H,0:W]
_d=(al<.6)&(al>0)&(c.max(-1)<90);_,(iy,ix)=edt((al<.6)|(c.max(-1)<90),return_indices=True);c=c.copy();c[_d]=c[iy,ix][_d]  # พิกเซลโปร่งสีดำ
N=open('N.txt').read().split();M={k:(L==i)&(al>.02) for i,k in enumerate(N)}
EXT=dict(cape=60,hairB=64,pelt=30,armR=30,legs=44,skirtB=46,skirt=44,sash=36,tass=34,torso=40,club=9,armL=16,lock=14,neck=34,face=30,pad=12)  # ส่วนที่เติมใต้ชิ้นหน้า (พิกเซล)
soft=lambda a:cv2.GaussianBlur(a.astype(np.float32),(0,0),.8);out={}
SOLID=('club','armL','armR','pad','hairF','leaf','lock','pelt')
for i,k in enumerate(N):
  mk=M[k];front=np.zeros((H,W),bool)
  for j in N[i+1:]:front|=M[j]&(al>.9)
  if k=='hairB':j=M['hairF']|M['lock'];mk=mk|(j&(edt(~mk)<13));front&=~mk;j0=j  # ผมชิ้นเดียวกันที่ถูกแบ่งสามชั้น: ซ้อนกัน 12 พิกเซลด้วยลายจริง แล้วชั้นบนค่อยๆ จาง ไม่เห็นรอยต่อ
  rgb=c.astype(np.float32).copy();A=al*np.clip(soft(mk)*1.6,0,1) if k in SOLID else al*np.clip(soft(cv2.dilate(mk.astype(np.uint8),np.ones((3,3))))*1.5,0,1);e=EXT.get(k,0)
  if e:
    fd=edt(~(front&~j0) if k=='hairB' else ~front);RM=5 if k in('hairB','cape','skirt','skirtB') else 3.5 if k in('sash','legs','torso','armR','tass','pelt') else 2  # RM = ลบแสงขอบของชิ้นหน้าที่ติดมากี่พิกเซล
    inn=(cv2.erode((mk&(al>.9)).astype(np.uint8),np.ones((5,5)))>0)&(fd>RM+1)
    if inn.sum()<50:inn=mk&(al>.9)
    d,(iy,ix)=edt(~inn,return_indices=True);g=(~mk)&(cv2.erode(front.astype(np.uint8),np.ones((3,3)))>0)&(d<e+4)
    if k in('skirt','skirtB'):_,(iy,ix)=edt(~inn,sampling=(6,1),return_indices=True)  # ชายกระโปรงเติมตามแนวนอน แถบลายจะต่อเนื่อง
    dp=edt(front|mk);g&=dp>np.clip(d-RM-4,0,13)  # ส่วนเติมไกลๆ ต้องอยู่ลึกใต้ชิ้นหน้า ขยับแล้วไม่โผล่
    if k=='tass':q=np.zeros((H,W),bool);[q.__ior__(M[j]) for j in('torso','sash') if j in M];g&=q|(d<9)
    f=c[iy,ix].astype(np.float32);mm=(d<e+10).astype(np.float32);f=cv2.GaussianBlur(f*mm[...,None],(0,0),3)/np.maximum(cv2.GaussianBlur(mm,(0,0),3),1e-3)[...,None]
    if k=='hairB':f=cv2.GaussianBlur(f,(0,0),9)
    if k=='hairB':q=np.clip((d-4)/26,0,.7)[...,None];f[:]=f*(1-q)+np.array(dict(base=[150,82,48],purple=[196,142,92],red=[168,104,44])[F0])*q  # เงาผมหลังตัว
    g2=g|(~mk&(d<RM+14)&(cv2.dilate(front.astype(np.uint8),np.ones((3,3)))>0))|(mk&(fd<RM)&(d<e+6));rgb[g2]=f[g2];A=np.where(g,np.maximum(A,np.clip(e+4-d,0,8)/8),A)
  if(F0,k)==('purple','skirt'):A[(x>np.interp(y,[600,640,690,800,860],[581,583,587,589,590]))&(y>600)&(y<860)]=0  # ขอบกระโปรงเรียบ
  if k in('hairF','lock'):A=A*np.clip((edt(~M['hairB'])-1)/9,0,1)
  out[k]=(rgb,np.clip(A,0,1))
# ---------- หน้า (ทำที่ภาพขยาย 1024/260)
K=1024/260;X0,Y0=dict(base=(330,0),purple=(330,20),red=(370,20))[F0];rd=lambda f:cv2.cvtColor(cv2.imread(f),cv2.COLOR_BGR2RGB);h=rd('head.png');blk=rd(dict(base='blk3.png',purple='blk3.png',red='blk1.png')[F0]);mo=rd(dict(base='mth3.png',purple='mth3.png',red='mth2.png')[F0]);yy,xx=np.mgrid[0:1024,0:1024]
def poly(p):
  f=np.zeros((1024,1024),np.uint8);cv2.fillPoly(f,[np.int32(p)],1,cv2.LINE_8);return f>0
# ตาแต่ละข้าง: t = ขอบบนม่านตา, ir ม่านตา, op ช่องตา, la ขนตา, lp เส้นตาปิด
EY=dict(base=dict(
  L=dict(t=474,ir=[(470,492),(472,482),(477,474),(502,474),(507,482),(508,492),(505,501),(499,507),(485,507),(476,502)],op=[(462,481),(466,497),(472,502),(480,507),(502,508),(517,506),(535,499),(537,494),(530,486),(518,479),(510,475),(500,474),(472,475),(464,479)],la=[(440,474),(468,462),(487,460),(503,466),(523,470),(545,483),(546,501),(538,503),(533,495),(530,487),(518,479),(510,475),(498,474),(472,474),(465,479),(463,484),(467,497),(463,498),(455,487),(442,478)],lp=[(446,464),(470,466),(500,476),(540,482),(550,486),(540,494),(556,510),(548,514),(500,508),(470,492),(446,472)]),
  R=dict(t=510,ir=[(609,530),(611,520),(616,512),(622,508),(642,509),(645,520),(643,533),(639,540),(625,541),(612,538)],op=[(609,529),(612,519),(618,511),(625,508),(640,508),(652,512),(660,517),(663,522),(660,531),(654,537),(645,540),(630,541),(614,539),(609,535)],la=[(608,525),(618,509),(622,504),(632,503),(655,509),(672,516),(672,532),(663,538),(655,540),(657,533),(662,528),(661,520),(653,515),(638,511),(627,511),(617,517),(612,525)],lp=[(606,512),(614,510),(625,520),(650,528),(668,528),(680,540),(682,546),(672,546),(650,548),(630,543),(612,526)])),
 purple=dict(
  L=dict(t=443,ir=[(457,455),(457,447),(460,441),(486,444),(491,450),(490,458),(485,466),(478,470),(466,470),(459,464)],op=[(436,446),(442,442),(450,437),(455,438),(462,441),(486,445),(500,449),(508,455),(512,463),(512,470),(506,474),(498,476),(490,472),(480,470),(464,470),(456,466),(450,462),(443,453)],la=[(416,433),(430,440),(446,431),(460,435),(485,440),(498,446),(515,456),(518,472),(511,473),(508,462),(503,455),(490,451),(476,447),(460,443),(453,439),(443,442),(438,446),(448,459),(446,462),(430,448),(418,439)],lp=[(411,434),(440,434),(450,440),(480,455),(505,460),(520,466),(540,484),(536,489),(515,486),(470,474),(445,458),(420,446)]),
  R=dict(t=489,ir=[(605,500),(607,493),(613,488),(632,488),(639,493),(638,500),(633,506),(626,509),(614,508),(607,505)],op=[(604,499),(609,491),(616,487),(635,487),(647,490),(655,495),(657,501),(652,507),(645,512),(636,511),(625,509),(612,508),(605,504)],la=[(600,492),(606,484),(620,479),(642,482),(658,490),(673,502),(671,506),(661,503),(650,513),(645,512),(655,502),(656,497),(648,491),(637,488),(620,489),(610,491),(605,497)],lp=[(594,490),(600,492),(625,500),(655,504),(662,508),(672,512),(668,518),(645,519),(625,516),(605,506),(594,498)])),
 red=dict(
  L=dict(t=491,ir=[(424,500),(424,493),(428,490),(449,490),(454,494),(454,504),(450,513),(428,514),(424,508)],op=[(405,501),(410,494),(417,489),(428,488),(455,491),(468,494),(476,500),(480,507),(474,512),(455,514),(430,514),(416,513),(408,507)],la=[(400,501),(415,485),(424,481),(445,486),(460,488),(472,490),(482,501),(483,511),(476,511),(475,502),(468,495),(455,492),(430,491),(418,491),(410,497),(407,503),(413,511),(409,512)],lp=[(396,482),(404,484),(420,494),(450,504),(480,506),(492,508),(484,521),(462,522),(430,517),(400,496)]),
  R=dict(t=515,ir=[(553,525),(554,517),(558,514),(574,514),(580,518),(580,526),(574,534),(569,539),(560,537),(555,532)],op=[(553,522),(555,515),(562,513),(580,513),(592,518),(600,524),(596,532),(588,541),(578,542),(568,539),(558,536),(554,530)],la=[(550,520),(551,512),(565,508),(588,509),(600,516),(607,523),(602,531),(591,541),(587,540),(595,530),(599,524),(590,518),(578,515),(560,516),(555,519),(554,530),(551,530)],lp=[(548,517),(556,520),(575,530),(595,532),(606,530),(600,543),(585,544),(565,540),(552,528)])))
E=EY[F0];MB=dict(base=(436,628,604,708),purple=(420,608,584,704),red=(388,564,612,708))[F0]
lum=h.mean(-1);blum=blk.mean(-1);mat=lambda l,a,b:np.clip((a-l)/(a-b),0,1);F=lambda a,s=1.2:np.clip(cv2.GaussianBlur(a.astype(np.float32),(0,0),s)*1.1,0,1);big={};hole=np.zeros((1024,1024),np.uint8)
for e,q in E.items():
  op,ir=poly(q['op']),poly(q['ir']);la=mat(lum,175,105)*F(poly(q['la']),.8)*(1-F(ir&(yy>q['t']),.8));hole|=cv2.dilate((op|(la>.15)).astype(np.uint8),np.ones((11,11)))
  w=np.full((1024,1024,3),(252,246,243),np.float32);top=min(p[1] for p in q['op']);sh=np.clip(1-(yy-top)/16,0,1)[...,None];w=w*(1-sh*.22)
  big['sc'+e]=(w,F(op));big['ir'+e]=(h,F(ir));big['la'+e]=(h,la);ln=mat(blum,165,85)*F(poly(q['lp']),.8);
  big['ln'+e]=(blk,ln)
_near=np.zeros((1024,1024),np.uint8)
for q in E.values():_near|=(poly(q['la'])|poly(q['op'])|poly(q['lp'])).astype(np.uint8)
hole&=((cv2.dilate(_near,np.ones((5,5)))>0)|(lum>172)).astype(np.uint8)  # ไม่ลบคิ้ว
# ผิวใต้ตา = เปลือกตาจากภาพหลับตา ลบเส้นขนตาออก
lb_=cv2.dilate(((big['lnL'][1]+big['lnR'][1]>.08)|((blum<200)&(hole>0))).astype(np.uint8),np.ones((9,9)));sk=cv2.inpaint(blk,lb_,7,cv2.INPAINT_TELEA);s2=cv2.GaussianBlur(sk,(0,0),5);q=cv2.GaussianBlur(lb_.astype(np.float32),(0,0),2)[...,None];sk=sk*(1-q)+s2*q
_r=cv2.dilate(hole,np.ones((41,41)))>0;base=np.median(h[_r&(lum>185)&(lum<235)],0).astype(float);sk=np.where((sk.mean(-1)<base.mean()-22)[...,None],base,sk);sk=cv2.GaussianBlur(sk.astype(np.float32),(0,0),3);q=(hole>0)[...,None];skin=np.where(q,sk,h).astype(np.uint8)
df=(np.abs(mo.astype(int)-h).max(-1)>26)&(xx>MB[0])&(xx<MB[1])&(yy>MB[2])&(yy<MB[3]);df=cv2.morphologyEx(df.astype(np.uint8),cv2.MORPH_CLOSE,np.ones((21,21)));cs,_=cv2.findContours(df,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE);hull=np.zeros((1024,1024),np.uint8);cv2.fillPoly(hull,[cv2.convexHull(max(cs,key=cv2.contourArea))],255);hull=cv2.dilate(hull,np.ones((9,9)));big['mouth']=(mo,cv2.GaussianBlur(hull,(0,0),4)/255.)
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
