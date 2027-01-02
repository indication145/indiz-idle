import sys;sys.argv=['x'];sys.path.insert(0,'/home/user/indiz-idle/sprites/forms')
import numpy as np,cv2
import cut_art
from scipy.ndimage import label,binary_fill_holes
c,al=cut_art.cut('suriyan','red');m=np.load('m2.npz');fg=al>.02;H,W=al.shape;y,x=np.mgrid[0:H,0:W]
lb,n=label(al>.1,np.ones((3,3)));sz=np.bincount(lb.ravel());big=np.argmax(np.r_[0,sz[1:]])
N=['cape','sword','tailL1','tailL2','torso','neck','tailR','armL','armR','tuft','face','band','hair']
st={k:m[k] for k in m};K=list(st);a=np.stack([st[k]for k in K]);L=np.full((H,W),N.index('torso'));w=a.argmax(0);hit=a.max(0)>0
for i,k in enumerate(K):L[hit&(w==i)]=N.index(k)
I=N.index
def fill(k,box=None,dil=0):
  q=binary_fill_holes(cv2.morphologyEx((L==I(k)).astype(np.uint8),cv2.MORPH_CLOSE,np.ones((5,5))));l,n=label(q);s=np.bincount(l.ravel());keep=np.isin(l,[j for j in range(1,n+1) if s[j]>400]);return keep
aR=fill('armR');aL=fill('armL')&~((x>205)&(y>1000))&~((x>262)&(y<500))
L[(L==I('armR'))|(L==I('armL'))]=I('torso');L[aR]=I('armR');L[aL]=I('armL')
t=L==I('torso')
L[t&(x>575)&(y<470)]=I('sword');L[t&(x>672)&(y<606)]=I('sword');L[(L==I('sword'))&(y>606)]=I('torso')
t=L==I('torso');L[t&((x<112)&(y>820)|(x>690)&(y>606)|(x<215)&(y>700)&(y<860)&(x<185))]=I('cape')
l,nn=label(L==I('cape'));
ember=fg&(lb!=big) # ละอองลอย
V=al.copy();V[ember]=0
np.savez_compressed('lay.npz',L=L.astype(np.uint8),c=c.astype(np.uint8),al=V.astype(np.float32),emb=ember)
col=np.array([cv2.cvtColor(np.uint8([[[i*180//len(N),230,255]]]),cv2.COLOR_HSV2RGB)[0,0]for i in range(len(N))])
o=(c*.45+col[L]*.55);o[V<.02]=(40,40,40);b=(np.roll(L,1,0)!=L)|(np.roll(L,1,1)!=L);o[b&(V>.02)]=0;o[ember]=(255,255,255)
o=o.astype(np.uint8).copy()
for i,k in enumerate(N):cv2.putText(o,k,(5,20+i*18),0,.55,tuple(int(v)for v in col[i]),2)
cv2.imwrite('v4.png',o[...,::-1])
