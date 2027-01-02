import sys,os;F=sys.argv[1];sys.argv=['x'];sys.path.insert(0,'/home/user/indiz-idle/sprites/forms')
import numpy as np,cv2,cut_art
os.chdir(os.path.join(os.environ.get('D',os.path.dirname(os.path.abspath(__file__))),F))
from scipy.ndimage import label,binary_fill_holes,distance_transform_edt as edt
c,al=cut_art.cut('heracles',F);c=c.astype(np.uint8);al=al.astype(np.float32);z=np.load('m2.npz');m={k:z[k].astype(np.float32) for k in z.files};H,W=al.shape;y,x=np.mgrid[0:H,0:W]
def poly(*P):
  f=np.zeros((H,W),np.uint8);[cv2.fillPoly(f,[np.int32(p)],1) for p in P];return f>0
r,g,b=[c[...,i].astype(int)for i in range(3)]
# ลำดับหลังไปหน้า ต้องตรงกับ order ใน entry.py
N=dict(base=['hairB','pelt','armR','legs','skirt','tass','sash','torso','club','leaf','armL','pad','lock','neck','face','hairF'],
 purple=['cape','hairB','armR','legs','skirt','tass','torso','club','leaf','armL','pad','lock','neck','face','hairF'],
 red=['cape','hairB','skirtB','legs','skirt','club','leaf','armR','tass','torso','armL','pad','lock','neck','face','hairF'])[F]
I=N.index;MAP={k:k for k in N};MAP['hair']='hairB'
K=[k for k in m if k in MAP];a=np.stack([m[k]for k in K]);w=a.argmax(0);hit=a.max(0)>0;L=np.full((H,W),-1)
for i,k in enumerate(K):L[hit&(w==i)]=I(MAP[k])
def to(q,k,frm=None):
  q=q&(al>.02)
  if frm=='free':q&=L<0
  elif frm:q&=np.isin(L,[-1 if f=='free' else I(f) for f in frm])
  L[q]=I(k)
gold=(r-b>60)&(r-g>12)
if F=='base':
  skin=(r>200)&(g>150)&(r-g>25)
  L[(L==I('hairB'))&(x>500)&(y>175)]=-1
  to(poly([(470,178),(520,176),(560,168),(600,200),(618,330),(620,440),(560,360),(545,345),(500,318),(487,290),(486,240)]),'pad','free')
  to(poly([(487,240),(486,290),(505,318),(545,345),(575,350),(586,335),(594,290),(600,230),(585,195),(540,176),(500,182)]),'pad',['pelt','free'])
  to(poly([(402,118),(432,112),(432,160),(408,160)]),'face',['free','hairB'])
  to(poly([(396,158),(430,158),(470,192),(476,190),(482,236),(420,236),(400,205)]),'neck',['free','torso'])
  to(poly([(340,235),(480,232),(500,300),(560,400),(550,440),(375,462),(345,385)]),'torso','free')
  to(poly([(482,150),(530,120),(525,200),(500,240),(478,215)])&(y<200),'hairB','free')
  to(poly([(475,205),(492,215),(492,300),(470,290)]),'torso','free')
  to(poly([(545,420),(575,520),(605,660),(605,690),(430,715),(430,690),(480,640),(520,540)]),'tass','free')
  to(poly([(110,760),(165,700),(290,640),(360,640),(400,700),(300,760),(150,860)]),'sash','free');to(poly([(335,455),(380,455),(360,600),(330,560)])&(r-g<38),'sash','free');to(poly([(322,385),(352,385),(385,470),(335,470)])&(r-g>=38),'hairB',['free','sash'])
  to(poly([(70,860),(110,860),(120,1090),(90,1090)]),'sash','free')
  lf=(g>r-6)&(g-b>35)&(g>80);to((x>440)&(y>740)&(lf|(L<0)),'leaf',['free','club','skirt','legs']);to((x>600)&(y>700)&(y<870)&(x<645)&~lf&(r>190),'skirt',['leaf','free'])
  to(poly([(215,800),(290,770),(300,970),(210,960)]),'skirt','free');to((y>950)&(x<560),'legs','free')
  to(poly([(476,160),(520,146),(514,180),(498,202),(500,220),(484,218),(480,190)]),'hairB',['pelt','pad','free'])
  to((r<125)&(x<520)&(y>268)&(y<330),'torso',['pad'])
  hd=((x-450)/92)**2+((y-118)/100)**2<1;to(hd&(y<np.interp(x,[365,402,403],[100,119,142]))&(x>368)|((y<60)&(x>380)),'hairF',['hairB','free']);to((x>498)&(y<160),'hairF',['hairB','free'])
  to(poly([(473,83),(464,88),(455,97),(450,110),(454,112),(459,100),(467,92),(474,88)]),'hairF',['face','free'])
  to(poly([(345,175),(392,160),(405,170),(432,232),(432,290),(408,262),(372,262),(345,235)]),'lock',['hairB','free'])
elif F=='purple':
  L[(L==I('hairB'))&(x>540)&(y<290)]=-1
  to(poly([(398,122),(425,118),(425,165),(404,162)]),'face',['free','hairB'])
  to(poly([(385,160),(410,158),(470,208),(478,210),(500,240),(470,262),(440,250),(385,234)]),'neck',['free','torso'])
  to(poly([(470,212),(500,222),(545,250),(560,300),(400,300),(380,235)]),'torso','free');to(poly([(330,290),(365,290),(345,420),(305,395)]),'torso','free')
  to(poly([(480,180),(530,210),(540,240),(500,225),(478,212)])&gold&(y<226),'hairB','free')
  to(poly([(540,240),(600,330),(560,440),(640,640),(570,620),(550,500),(545,440)])&(r>140),'armR','free')
  to(poly([(572,606),(602,606),(606,664),(584,664)])&(r>g+14)&(r>105),'armR',['free','tass','cape','skirt'])
  to(poly([(165,500),(200,480),(205,620),(160,640)]),'cape','free')
  for p in ([(292,660),(345,505),(365,505),(318,675)],[(540,515),(560,520),(590,640),(586,690),(568,680)]):to(poly(p)&(r>g),'tass','free')
  lfp=[[(428,690),(490,690),(490,745),(430,745)],[(510,740),(612,740),(612,795),(515,790)],[(370,795),(425,795),(425,895),(370,890)],[(445,870),(560,860),(560,1080),(440,1080)],[(590,980),(680,980),(680,1080),(590,1080)],[(630,785),(770,785),(770,875),(630,860)],[(720,905),(795,905),(795,975),(725,960)]]
  lf=((g>r+30)&(g>b+np.where(x>680,68,42))&(al>.3)&poly(*lfp)).astype(np.uint8);lf=binary_fill_holes(cv2.morphologyEx(lf,cv2.MORPH_CLOSE,np.ones((4,4))));lf=cv2.dilate(lf.astype(np.uint8),np.ones((3,3)))>0;L[(L==I('tass'))&poly(lfp[1],lfp[2])]=-1;to(lf,'leaf',['free','tass','skirt','legs','cape'])
  to(poly([(345,505),(550,510),(590,690),(590,800),(300,720),(290,660)]),'skirt','free')
  to(poly([(140,600),(330,390),(350,500),(300,690),(200,700)]),'cape','free')
  e=poly([(560,600),(582,640),(586,690),(588,800),(570,806),(560,700)])&(g>r);to(e,'skirt',['cape','free']);to(poly([(582,660),(586,690),(588,800),(620,800),(620,660)]),'cape',['skirt','free'])
  hd=((x-455)/94)**2+((y-130)/102)**2<1;to(hd&(y<128)&(x>366)|((y<70)&(x>380)),'hairF',['hairB','free']);to((x>505)&(y<165)&(x<540),'hairF',['hairB','free'])
  to(poly([(352,140),(400,118),(408,165),(402,222),(385,222),(350,200)]),'lock',['hairB','free'])
else:
  to(poly([(438,136),(460,132),(460,178),(444,172)]),'face',['free','hairB'])
  to(poly([(444,166),(462,174),(482,210),(502,212),(524,250),(516,262),(470,246),(444,226)]),'neck',['free','torso'])
  lg=poly([(498,205),(512,172),(520,140),(534,140),(545,190),(570,185),(572,230),(584,300),(572,345),(556,330),(545,275),(520,258),(500,225)]);q=lg&(y<268)|lg&((r-b>75)&(r>165)|(b>r)&False);q=binary_fill_holes(cv2.morphologyEx(q.astype(np.uint8),cv2.MORPH_CLOSE,np.ones((5,5)))>0)&lg;q&=~((x>566)&(y>262)&~((r>205)&(b<130)));to(q,'lock',['hairB','free','torso','armR'])
  to(poly([(400,136),(445,136),(452,200),(448,250),(420,215),(395,165)])&gold,'hairB','free')
  to(poly([(440,215),(475,240),(525,262),(590,285),(590,440),(580,510),(400,480),(375,395),(430,330)]),'torso','free')
  to(poly([(260,896),(290,907),(331,886),(333,962),(258,962)]),'skirtB',['free','skirt'])
  to(poly([(425,780),(470,690),(450,960),(408,955),(420,890)]),'skirtB',['free','skirt'])
  to(poly([(390,480),(590,505),(615,620),(365,590)]),'tass','free')
  for p in ([(365,520),(395,520),(400,600),(365,590)],[(588,520),(612,530),(612,580),(590,575)]):to(poly(p),'tass','free')
  ring=[(484,620),(500,620),(500,722),(484,722)],[(516,620),(550,620),(540,746),(524,740)],[(556,600),(576,600),(576,728),(556,720)]
  to(poly(*ring)&(y<748),'tass',['free','skirt'])
  to(poly([(430,600),(600,590),(630,720),(625,790),(470,720),(440,700)]),'skirt','free')
  to(((x<634)&(x>545)&(y>735)&(y<925))&((L<0)|((g>r-15)&(g-b>45))),'leaf',['free','skirt','club']);to((x>712)&(y<905)&(y>690)&((L<0)|((g>r-25)&(g-b>60)&(b<120))),'leaf',['free','club'])
  hd=((x-478)/92)**2+((y-128)/104)**2<1;to(hd&(y<139)&(x>394)|((y<80)&(x>395)),'hairF',['hairB','free']);to((x>505)&(y<140),'hairF',['hairB','free','lock'])
# ที่เหลือให้ชั้นที่ใกล้ที่สุด
def near(bad):
  global L
  src=(al>.02)&~bad&(L>=0);_,(iy,ix)=edt(~src,return_indices=True);L=np.where(bad|(L<0),L[iy,ix],L)
near(L<0)
L[binary_fill_holes(L==I('face'))]=I('face')
if F=='base':
  q=(L==I('leaf'));k=cv2.morphologyEx((q&lf).astype(np.uint8),cv2.MORPH_OPEN,np.ones((3,3)));bad=q&(cv2.dilate(k,np.ones((7,7)))==0)&(x<615);near(bad)  # เส้นขอบผ้าที่ติดมากับใบไม้
def clean(mn):
  lost=np.zeros((H,W),bool)
  for i,k in enumerate(N):
    q=((L==i)&(al>.02)).astype(np.uint8);l,n=label(q,np.ones((3,3)));s=np.bincount(l.ravel());lost|=(q>0)&np.isin(l,[j for j in range(1,n+1)if s[j]<(mn if k!='leaf' else 30)])
  near(lost)
clean(140);clean(140)
for k in [k for k in N if k in('torso','armL','armR','club','pad','neck','face','pelt','hairF','lock')]:
  q=(L==I(k))&(al>.02);l,n=label(q,np.ones((3,3)));s=np.bincount(l.ravel());s[0]=0;near(q&(s[l]<s.max()*.12))
G=np.stack([cv2.GaussianBlur(((L==i)&(al>.02)).astype(np.float32),(0,0),1.1) for i in range(len(N))]);L=np.where(al>.02,G.argmax(0),L)
np.savez_compressed('lay.npz',L=L.astype(np.int8),c=c,al=al);open('N.txt','w').write(' '.join(N))
col=np.array([cv2.cvtColor(np.uint8([[[i*180//len(N),230,255]]]),cv2.COLOR_HSV2RGB)[0,0]for i in range(len(N))])
o=(c*.5+col[L]*.5);o[al<.02]=(40,40,40);e=(np.roll(L,1,0)!=L)|(np.roll(L,1,1)!=L);o[e&(al>.02)]=0;o=o.astype(np.uint8).copy()
for i,k in enumerate(N):cv2.putText(o,k,(5,20+i*18),0,.55,tuple(int(v)for v in col[i]),2)
B=dict(base=(340,10,640,370),purple=(330,20,630,380),red=(360,20,660,380))[F];Z=cv2.resize(o[B[1]:B[3],B[0]:B[2]],(1000,1200),interpolation=cv2.INTER_NEAREST);t=np.zeros((1216,1840,3),np.uint8);t[:,:832]=o;t[:1200,840:]=Z;cv2.imwrite('v4.png',t[...,::-1])
