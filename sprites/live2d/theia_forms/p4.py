import sys,os;F=sys.argv[1];sys.argv=['x'];sys.path.insert(0,'/home/user/indiz-idle/sprites/forms')
import numpy as np,cv2,cut_art
os.chdir(os.environ.get('D',os.path.join(os.path.dirname(os.path.abspath(__file__)),F)))
from scipy.ndimage import label,binary_fill_holes,distance_transform_edt as edt
c,al=cut_art.cut('theia',F);c=c.astype(np.uint8);al=al.astype(np.float32);z=np.load('m2.npz');m={k:z[k].astype(np.float32) for k in z.files};H,W=al.shape;y,x=np.mgrid[0:H,0:W]
def poly(*P):
  f=np.zeros((H,W),np.uint8);[cv2.fillPoly(f,[np.int32(p)],1) for p in P];return f>0
r,g,b=[c[...,i].astype(int)for i in range(3)];solid=lambda q,k=5:binary_fill_holes(cv2.morphologyEx(q.astype(np.uint8),cv2.MORPH_CLOSE,np.ones((k,k)))>0)
if F=='base':
  N=['shL','shR','halo','hairB','ribL','ribR','cape','legs','red','white','torso','armL','mirror','neck','face','hairF']
  MAP=dict(hairF='hairF',face='face',collar='neck',armL='armL',armR='mirror',mirror='mirror',top='torso',drape='torso',belt='torso',white='white',red='red',legs='legs',cape='cape',halo='halo')
else:
  N=['shL','shR','halo','hairB','cape','legs','skirt','torso','armL','pad','mirror','neck','face','hairF']
  MAP=dict(hairF='hairF',face='face',collar='neck',armL='armL',armR='mirror',mirror='mirror',top='torso',belt='torso',skirt='skirt',legs='legs',cape='cape',halo='halo')
I=N.index;K=[k for k in m if k in MAP];a=np.stack([m[k]for k in K]);w=a.argmax(0);hit=a.max(0)>0;L=np.full((H,W),-1)
for i,k in enumerate(K):L[hit&(w==i)]=I(MAP[k])
free=lambda:(L<0)
if F=='base':
  gold=(r-b>85)&(g-b>42)
  L[(L==I('armL'))&~poly([(300,240),(354,240),(350,262),(345,330),(346,420),(300,660),(150,660),(150,500)])]=I('torso')
  L[free()&poly([(255,505),(298,505),(296,552),(258,552)])]=I('armL')
  L[free()&poly([(350,246),(396,246),(448,246),(480,240),(532,290),(520,330),(497,332),(494,420),(487,470),(350,470),(344,330)])&((r>195)|(x>352))]=I('torso')
  L[free()&poly([(590,820),(690,870),(690,905),(600,922),(585,900)])&(r-g>20)]=I('red')
  L[poly([(560,905),(840,780),(840,1110),(560,1110)])&(free()|(L==I('red')))&(r-b>0)&((g-b>40)|(r-g>75))&(x+y>1480)]=I('cape')
  rR=poly([(486,140),(522,145),(522,190),(548,235),(580,285),(645,360),(664,424),(636,424),(600,355),(560,312),(500,205),(484,192)]);rL=poly([(322,145),(360,145),(360,195),(330,250),(260,335),(205,400),(190,425),(168,425),(190,370),(250,300),(310,225),(322,190)])
  for k,p in(('ribR',rR),('ribL',rL)):
    q=p&gold&(al>.3)&~np.isin(L,[I('hairF'),I('face'),I('mirror'),I('cape')]);q=solid(q,3)&p&~np.isin(L,[I('hairF'),I('face'),I('mirror')]);L[q]=I(k)
  L[free()&(y<136)]=I('halo');L[(L==I('halo'))&(y>136)]=-1
  sh=(r-b<40)|(al<.8)
  for k,B in(('shL',[(140,235,265,325),(110,335,192,425),(50,460,104,520)]),('shR',[(530,130,790,335),(650,335,745,425),(715,475,790,525)])):
    for x0,y0,x1,y1 in B:L[free()&sh&(x>=x0)&(x<x1)&(y>=y0)&(y<y1)]=I(k)
  L[(L==I('neck'))&(y>262)]=I('torso');L[(L==I('legs'))&(x<372)]=I('hairB')
  L[free()&(y>820)&poly([(360,826),(478,826),(500,1216),(380,1216)])&(L!=I('hairB'))&(y>1050)]=I('legs')
else:
  d=np.hypot(x-430,y-205);gold=(r-b>80)&(g-b>62)
  dm=np.hypot(x-612,y-288)
  p=(np.hypot(x-362,y-326)<70)&gold&(al>.5)&~np.isin(L,[I('face'),I('hairF'),I('neck')]);l,n=label(solid(p,5));s=np.bincount(l.ravel());s[0]=0;L[l==s.argmax()]=I('pad')
  q=(dm<150)&gold&(al>.5)&(y<430)&(x>500);l,n=label(solid(q|(L==I('mirror'))&(y<400),5));s=np.bincount(l.ravel());s[0]=0;L[(l==s.argmax())&(al>.5)]=I('mirror')
  L[free()&(al>.9)&poly([(500,395),(520,400),(545,435),(596,385),(615,358),(660,335),(665,372),(630,402),(606,418),(560,470),(527,474),(500,430)])&(r>150)]=I('mirror')
  L[free()&poly([(450,298),(490,298),(492,330),(452,330)])]=I('torso')
  L[free()&poly([(375,438),(508,450),(514,495),(557,540),(562,612),(500,602),(440,572),(338,552),(348,486),(378,482)])]=I('torso')
  L[(L==I('skirt'))&~poly([(350,500),(560,560),(604,690),(600,735),(500,775),(420,690),(380,775),(300,745),(262,715),(268,648),(300,598)])]=I('cape')
  L[free()&poly([(345,545),(300,598),(268,648),(264,715),(300,737),(372,768),(356,712),(420,662),(505,662),(488,768),(560,757),(602,722),(594,680),(557,600),(480,585)])]=I('skirt')
  L[free()&(r>190)&(r-b<75)&poly([(362,330),(460,305),(520,330),(515,440),(365,440)])]=I('torso')
  L[free()&(al>.9)&(y>355)&(r<165)&(g<70)]=I('cape')
  L[free()&(y>690)]=I('cape')
  L[free()&gold&(d<165)&(y<262)]=I('halo');L[free()&(d>66)&(d<160)&(y<135)]=I('halo')
  sh=((r-b<62)&(g>120))|(al<.85)
  L[free()&sh&(x<300)&(y<425)]=I('shL');L[free()&sh&(x>535)&(y<455)]=I('shR')
  L[(L==I('neck'))&(y>310)]=I('torso')
L[free()&(al>.02)]=I('hairB')
# ---------- แก้มือเฉพาะจุด
def to(q,k,frm=None):
  q=q&(al>.02)
  if frm:q&=np.isin(L,[I(f) for f in frm])
  L[q]=I(k)
if F=='base':
  to(poly([(376,157),(462,157),(469,166),(467,181),(376,181),(371,168)]),'face',['hairB'])
  to(poly([(398,112),(372,152),(366,164),(350,164),(350,135),(380,118)])&((L==I('hairB'))|(x>372)),'hairF',['hairB','halo'])
  to(poly([(425,99),(440,105),(468,112),(489,118),(489,150),(487,160),(478,167),(470,160),(467,154),(440,126)])&((L!=I('halo'))|(x<482)),'hairF',['hairB','halo','ribR'])
  to(poly([(399,212),(441,212),(441,240),(399,240)]),'neck',['hairB','torso'])
  lim=np.interp(np.arange(W),[340,365,396,397,442,443,462,490,503,512,520,531],[262,257.5,250,236,236,241,242,249,257,271,284,300])
  to((x>=340)&(x<531)&(y<lim),'hairB',['torso'])
  to((y>505)&(y<556)&(x>255)&(x<300)&~poly([(271,508),(297,513),(290,553),(259,548)])&(L==I('armL'))&~((r>225)&(g>180)),'hairB')
  to((y>300)&(x>480)&(x<620)&(g<75)&(r<175),'cape',['hairB'])
  to((x<565)&(y>295)&(y<360),'hairB',['shR']);to((x<592)&(y>936)&(y<985)&(g>95)&(b>80),'hairB',['cape'])
  q=poly([(560,820),(690,868),(694,888),(660,899),(632,915),(598,919),(560,935)])&(L!=I('white'));to(q&(r<200),'red',['cape','hairB','red']);to(q&(r>=200)&(b>120),'white',['cape','hairB','red'])
else:
  L[binary_fill_holes(L==I('face'))]=I('face')
  to(poly([(352,238),(355,200),(366,170),(388,148),(425,136),(460,142),(482,166),(493,200),(494,232),(480,215),(430,190),(385,215)])&~gold,'hairF',['hairB','halo'])
  C0=np.array([365,327.]);tp=[(367,251),(387,273),(415,281),(419,321),(421,341),(422,366),(397,375),(381,397),(362,380),(335,393),(326,373),(304,354),(297,324),(309,292),(322,271),(347,274)]
  def star(c0,tp,rad):
    A=sorted((np.arctan2(t[1]-c0[1],t[0]-c0[0]),t) for t in tp);P=[]
    for i,(a,t) in enumerate(A):
      a2=A[(i+1)%len(A)][0]+(2*np.pi if i==len(A)-1 else 0);m_=(a+a2)/2;P+=[t,(c0[0]+rad(m_)*np.cos(m_),c0[1]+rad(m_)*np.sin(m_))]
    return poly(P)
  st=star(C0,tp,lambda a:39);st2=cv2.dilate(st.astype(np.uint8),np.ones((5,5)))>0;old=L==I('pad');q=st|(st2&gold&(r-b>95))
  to(old&~q,'hairB');to(old&~q&(x>385)&(y>300),'torso');to(old&~q&(y>352)&(x<392)&(x>318),'armL');to(old&~q&(r<115),'cape');to(q,'pad')
  to(poly([(398,307),(442,307),(455,318),(452,327),(398,327)]),'torso',['hairB','neck'])
  br=poly([(445,303),(452,299),(466,300),(482,305),(488,314),(485,325),(470,329),(456,321),(447,311)]);to(br,'torso')
  to((x>444)&(x<497)&(y<333)&~br&~((g<95)&(r-g>60))&~((x<470)&(y>320)),'hairB',['torso'])
  to((x>440)&(x<462)&(y>303)&(y<332)&~br,'torso',['hairB']);to((x<300)&(y<200),'shL',['hairB'])
  # กระจก: วงรีกับแฉกทีละแฉก  แขน: กรอบเดียว
  C1=np.array([613,294.]);th=-52*np.pi/180;el=lambda a:1.05*80*50/np.hypot(50*np.cos(a-th),80*np.sin(a-th))
  tp=[(655,149),(728,191),(698,257),(733,312),(664,347),(649,371),(657,406),(565,418),(548,385),(510,384),(536,334),(516,287),(557,267),(559,201),(603,209),(633,201),(667,205),(590,385),(622,372)]
  st=star(C1,tp,el);st2=cv2.dilate(st.astype(np.uint8),np.ones((11,11)))>0;q=(st|(st2&(r-b>62)&(g-b>34)))&(al>.35);q=cv2.morphologyEx(q.astype(np.uint8),cv2.MORPH_OPEN,np.ones((2,2)))>0
  l,n=label(q);sz=np.bincount(l.ravel());sz[0]=0;q=binary_fill_holes(l==sz.argmax())
  arm=poly([(517,391),(537,424),(577,405),(583,396),(600,385),(606,360),(632,360),(634,375),(629,391),(618,399),(603,416),(588,438),(562,453),(533,473),(500,434),(506,410)])
  old=L==I('mirror');nw=(q|arm)&(al>.3);to(old&~nw,'hairB');to(nw&~((L==I('torso'))&(x<517)),'mirror')
  NM=L!=I('mirror')
  to(NM&(x>600)&(y<395),'shR',['hairB','halo','shR']);to(NM&(x>545)&(y<262),'shR',['hairB','halo']);to(NM&(x>508)&(y<252)&~gold,'shR',['hairB','halo'])
  to(NM&poly([(600,398),(630,380),(668,438),(668,449),(600,418)]),'shR',['hairB','shR'])
  to((x>255)&(y>205),'hairB',['shL']);to((y>405),'hairB',['shL']);to((y>415)&~poly([(590,380),(668,436),(672,452),(600,420)]),'hairB',['shR'])
  to((y>680)&(y<790)&(b>88)&(g>115)&((x<110)|(x>745)),'hairB',['cape'])
def clean(mn):
  global L
  lost=np.zeros((H,W),bool)
  for i,k in enumerate(N):
    q=((L==i)&(al>.02)).astype(np.uint8);l,n=label(q,np.ones((3,3)));s=np.bincount(l.ravel());lost|=(q>0)&np.isin(l,[j for j in range(1,n+1)if s[j]<(mn if k not in('shL','shR','halo')else 12)])
  src=(al>.02)&~lost;_,(iy,ix)=edt(~src,return_indices=True);L=np.where(lost,L[iy,ix],L)
clean(120);clean(120)
for k in [k for k in N if k not in('shL','shR','halo','hairB','cape','legs','red','ribL','ribR')]:
  q=(L==I(k))&(al>.02);l,n=label(q,np.ones((3,3)));s=np.bincount(l.ravel());s[0]=0;bad=q&(l!=s.argmax());src=(al>.02)&~q;_,(iy,ix)=edt(~src,return_indices=True);L=np.where(bad,L[iy,ix],L)
G=np.stack([cv2.GaussianBlur(((L==i)&(al>.02)).astype(np.float32),(0,0),1.1) for i in range(len(N))]);L=np.where(al>.02,G.argmax(0),L)  # ขอบเรียบ
fr=np.isin(L,[I(k) for k in N if k in('cape','white','red','torso','armL','mirror','pad')])&(al>.02);hb=(L==I('hairB'))&(al>.02);rm=hb&(cv2.morphologyEx(hb.astype(np.uint8),cv2.MORPH_OPEN,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(5,5)))==0);df,(iy,ix)=edt(~fr,return_indices=True);q=rm&(df<5);L[q]=L[iy,ix][q]  # เส้นบางที่ติดขอบผ้าให้ไปกับผ้า
np.savez_compressed('lay.npz',L=L.astype(np.int8),c=c,al=al);open('N.txt','w').write(' '.join(N))
col=np.array([cv2.cvtColor(np.uint8([[[i*180//len(N),230,255]]]),cv2.COLOR_HSV2RGB)[0,0]for i in range(len(N))])
o=(c*.5+col[L]*.5);o[al<.02]=(40,40,40);e=(np.roll(L,1,0)!=L)|(np.roll(L,1,1)!=L);o[e&(al>.02)]=0;o=o.astype(np.uint8).copy()
for i,k in enumerate(N):cv2.putText(o,k,(5,20+i*18),0,.55,tuple(int(v)for v in col[i]),2)
B=(290,120,690,450);Z=cv2.resize(o[B[1]:B[3],B[0]:B[2]],(1000,825),interpolation=cv2.INTER_NEAREST);t=np.zeros((1216,1840,3),np.uint8);t[:,:832]=o;t[:825,840:]=Z
h=cv2.imread('head.png')[...,::-1]
def gr(x0,y0,x1,y1,k=3):
  q=cv2.resize(h[y0:y1,x0:x1],None,fx=k,fy=k,interpolation=cv2.INTER_CUBIC).copy()
  for X in range((x0+9)//10*10,x1,10):cv2.line(q,((X-x0)*k,0),((X-x0)*k,(y1-y0)*k),(0,180,255) if X%50 else (255,0,0),1);X%20 or cv2.putText(q,str(X),((X-x0)*k+1,9),0,.3,(0,0,160),1)
  for Y in range((y0+9)//10*10,y1,10):cv2.line(q,(0,(Y-y0)*k),((x1-x0)*k,(Y-y0)*k),(0,180,255) if Y%50 else (255,0,0),1);cv2.putText(q,str(Y),(1,(Y-y0)*k-1),0,.3,(0,0,160),1)
  return q
G=[(325,440,490,550),(548,440,713,550)] if F=='base' else [(350,410,515,520),(545,435,710,545)]
e=np.hstack([gr(*g) for g in G]);t[832:832+e.shape[0],840:840+e.shape[1]]=e[:,:1000];cv2.imwrite('v4.png',t[...,::-1])
