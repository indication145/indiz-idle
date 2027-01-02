import sys,os;F0=sys.argv[1];os.chdir(os.environ.get('D',os.path.join(os.path.dirname(os.path.abspath(__file__)),F0)))
import numpy as np,cv2,json
from scipy.ndimage import label,distance_transform_edt as edt
from PIL import Image
z=np.load('lay.npz');L=z['L'].astype(int);c=z['c'];al=z['al'];H,W=L.shape;y,x=np.mgrid[0:H,0:W]
_d=(al<.6)&(al>0)&(c.max(-1)<90);_,(iy,ix)=edt((al<.6)|(c.max(-1)<90),return_indices=True);c=c.copy();c[_d]=c[iy,ix][_d]  # พิกเซลโปร่งสีดำ
N=open('N.txt').read().split();M={k:(L==i)&(al>.02) for i,k in enumerate(N)}
EXT=dict(halo=22,hairB=64,ribL=16,ribR=16,cape=50,legs=44,red=46,white=40,skirt=40,torso=46,neck=34,face=30,armL=14)
soft=lambda a:cv2.GaussianBlur(a.astype(np.float32),(0,0),.8);out={}
db=edt(al>.1)
for i,k in enumerate(N):
  mk=M[k];front=np.zeros((H,W),bool)
  for j in N[i+1:]:front|=M[j]&(al>.9)
  rgb=c.astype(np.float32).copy();A=al*np.clip(soft(cv2.dilate(mk.astype(np.uint8),np.ones((3,3))))*1.5,0,1);e=EXT.get(k,0)
  if k in('mirror','pad','armL','hairF','ribL','ribR','shL','shR'):A=al*np.clip(soft(mk)*1.6,0,1)
  if e:
    inn=cv2.erode((mk&(al>.9)).astype(np.uint8),np.ones((7,7)))>0
    if inn.sum()<50:inn=mk&(al>.9)
    d,(iy,ix)=edt(~inn,return_indices=True);g=(~mk)&(front if k in('hairB','cape','halo') else cv2.erode(front.astype(np.uint8),np.ones((3,3)))>0)&(d<e+4)
    if k in('hairB','cape','red','white','skirt'):lg=M['legs']&(y>935);ok=(y<np.interp(x,[405,480],[953,1001])) if (F0,k)==('purple','cape') else d<9;g&=np.where(lg,ok|(k in('red','white','skirt')),db>.9*(d-7));g&=(k!='hairB')|(F0!='base')|(x<560)|(y<900)|(d<5)  # ส่วนเติมห้ามโผล่พ้นชิ้นหน้า
    if k=='halo':g&=np.hypot(x-(420 if F0=='base' else 430),y-(125 if F0=='base' else 200))<(72 if F0=='base' else 80)
    f=c[iy,ix].astype(np.float32);mm=(d<e+10).astype(np.float32);f=cv2.GaussianBlur(f*mm[...,None],(0,0),3)/np.maximum(cv2.GaussianBlur(mm,(0,0),3),1e-3)[...,None]
    if k=='hairB':q=np.clip((d-4)/26,0,.8)[...,None];f[:]=f*(1-q)+np.array([168,92,80])*q  # เงาผมหลังตัว
    g2=g|(mk&(edt(~front)<(np.where(y<(230 if F0=='base' else 300),1.5,5.5) if k=='hairB' else 5.5 if k=='cape' else 3.5 if k=='halo' else 1.5))&(d<e+6));rgb[g2]=f[g2];A=np.where(g,np.maximum(A,np.clip(e+4-d,0,8)/8),A)
  if k in('hairB','cape','red','white','skirt'):A[front&~mk&~g]=0
  if k in('shL','shR'):_,(iy,ix)=edt(~(mk&(al>.45)),return_indices=True);q=al<.45;rgb[q]=rgb[iy,ix][q];A=A*(al>.06);A=A*np.clip((edt(~front)-2)/2,0,1)
  out[k]=(rgb,np.clip(A,0,1))
# ---------- หน้า (ทำที่ภาพขยาย 1024/260)
K=1024/260;X0,Y0=dict(base=(290,40),purple=(300,110))[F0];rd=lambda f:cv2.cvtColor(cv2.imread(f),cv2.COLOR_BGR2RGB);h=rd('head.png');blk=rd(dict(base='blk4.png',purple='blk1.png')[F0]);mo=rd('mth1.png');yy,xx=np.mgrid[0:1024,0:1024]
def poly(p):
  f=np.zeros((1024,1024),np.uint8);cv2.fillPoly(f,[np.int32(p)],1,cv2.LINE_8);return f>0
EY=dict(base=dict(
  L=dict(t=483,ir=[(379,500),(381,488),(388,478),(428,478),(435,486),(437,500),(433,517),(427,534),(418,538),(405,538),(396,530),(384,515)],op=[(352,500),(366,492),(378,480),(392,474),(425,474),(440,483),(447,495),(444,512),(436,530),(428,538),(398,538),(384,532),(368,520),(358,508)],la=[(328,500),(345,478),(338,460),(352,456),(376,462),(392,451),(425,449),(445,455),(464,490),(462,500),(440,486),(430,482),(392,482),(380,490),(374,499),(366,510),(366,522),(352,518),(335,510)],ln=(338,499,472,532)),
  R=dict(t=483,ir=[(581,500),(584,488),(592,478),(632,478),(639,486),(643,500),(640,515),(632,530),(624,538),(606,538),(596,532),(586,517)],op=[(570,497),(576,484),(590,475),(625,474),(642,482),(654,492),(668,500),(664,510),(652,522),(640,534),(628,538),(600,538),(584,530),(574,512)],la=[(557,500),(562,478),(575,460),(595,449),(630,449),(655,458),(668,452),(682,456),(684,470),(690,490),(697,504),(680,512),(660,524),(658,516),(664,506),(652,496),(640,488),(632,482),(592,482),(582,490),(572,500)],ln=(560,499,692,532))),
 purple=dict(
  L=dict(t=441,ir=[(409,455),(411,440),(420,436),(462,436),(468,446),(468,460),(464,474),(458,481),(430,480),(414,476),(409,466)],op=[(380,450),(392,443),(408,436),(425,433),(462,434),(472,442),(474,456),(468,472),(462,482),(425,480),(400,474),(388,466)],la=[(366,448),(378,438),(386,428),(394,424),(398,411),(412,414),(430,415),(462,416),(482,421),(498,440),(498,468),(484,464),(470,446),(462,440),(425,439),(410,442),(398,446),(388,454),(392,466),(380,466)],ln=(370,441,500,492)),
  R=dict(t=472,ir=[(589,497),(591,482),(598,472),(612,466),(632,466),(642,474),(645,488),(640,500),(634,512),(622,510),(604,505),(590,501)],op=[(586,490),(592,476),(606,466),(632,464),(648,472),(660,484),(668,494),(658,504),(646,510),(634,513),(612,509),(590,502)],la=[(574,488),(578,470),(590,457),(608,447),(632,444),(648,446),(664,460),(678,478),(682,494),(668,507),(656,511),(652,505),(664,496),(652,482),(640,472),(630,469),(608,471),(594,480),(586,492)],ln=(564,474,686,526))))
E=EY[F0];MB=dict(base=(440,575,610,690),purple=(452,574,572,648))[F0]
lum=h.mean(-1);blum=blk.mean(-1);mat=lambda l,a,b:np.clip((a-l)/(a-b),0,1);F=lambda a,s=1.2:np.clip(cv2.GaussianBlur(a.astype(np.float32),(0,0),s)*1.1,0,1);big={};hole=np.zeros((1024,1024),np.uint8)
for e,q in E.items():
  op,ir=poly(q['op']),poly(q['ir']);la=mat(lum,175,105)*F(poly(q['la']),.8)*(1-F(ir&(yy>q['t']),.8));hole|=cv2.dilate((op|(la>.15)).astype(np.uint8),np.ones((11,11)))
  w=np.full((1024,1024,3),(252,246,243),np.float32);top=min(p[1] for p in q['op']);sh=np.clip(1-(yy-top)/16,0,1)[...,None];w=w*(1-sh*.22)
  x0,y0,x1,y1=q['ln'];big['sc'+e]=(w,F(op));big['ir'+e]=(h,F(ir));big['la'+e]=(h,la);ln=mat(blum,190,95)*((xx>x0)&(xx<x1)&(yy>y0)&(yy<y1));
  big['ln'+e]=(blk,ln)
# ผิวใต้ตา = เปลือกตาจากภาพหลับตา ลบเส้นขนตาออก
lb_=cv2.dilate(((big['lnL'][1]+big['lnR'][1]>.08)|((blum<200)&(hole>0))).astype(np.uint8),np.ones((9,9)));sk=cv2.inpaint(blk,lb_,7,cv2.INPAINT_TELEA);s2=cv2.GaussianBlur(sk,(0,0),5);q=cv2.GaussianBlur(lb_.astype(np.float32),(0,0),2)[...,None];sk=sk*(1-q)+s2*q
base=np.array([253,231,214.]);sk=np.where((sk.mean(-1)<215)[...,None],base,sk);sk=cv2.GaussianBlur(sk.astype(np.float32),(0,0),3);q=(hole>0)[...,None];skin=np.where(q,sk,h).astype(np.uint8)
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
