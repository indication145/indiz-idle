from seg import *
h=cv2.cvtColor(cv2.imread('head.png'),cv2.COLOR_BGR2RGB);C=(230,660,660,900)
Q=dict(eL=([(310,740),(285,742)],[(355,720),(400,760),(300,710),(290,790)],(262,705,345,786),C),eR=([(530,735),(475,740)],[(420,700),(590,760),(500,780)],(460,690,582,778),C),
 iL=([(318,745)],[(285,745),(355,750)],(300,715,342,784),C),iR=([(530,735)],[(475,745),(575,760)],(492,695,566,776),C))
M={};V=[]
for n,(p,q,b,c) in Q.items():
  m=seg(h,p,q,b,c);M[n]=m;o=h.copy();o[m<=0]=(o[m<=0]*.35+[0,60,110]).astype(np.uint8);o=cv2.resize(o[660:800,240:620],None,fx=2.4,fy=2.4,interpolation=cv2.INTER_CUBIC);cv2.putText(o,n,(5,30),0,1,(255,255,0),2);V.append(o)
np.savez_compressed('m3.npz',**M);V.append(cv2.resize(h[660:800,240:620],None,fx=2.4,fy=2.4,interpolation=cv2.INTER_CUBIC));V.append(cv2.resize(cv2.cvtColor(cv2.imread('blk3.png'),cv2.COLOR_BGR2RGB)[660:800,240:620],None,fx=2.4,fy=2.4,interpolation=cv2.INTER_CUBIC))
cv2.imwrite('v.png',cv2.cvtColor(np.vstack([np.hstack(V[i:i+2])for i in(0,2,4)]),cv2.COLOR_RGB2BGR))
