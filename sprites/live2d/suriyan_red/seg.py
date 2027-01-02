import onnxruntime as ort,numpy as np,cv2,hashlib,os
SAM='../sam/sam_vit_b_01ec64.';so=ort.SessionOptions();so.intra_op_num_threads=4
_e=None;_d=None
def kk(H,W):return min(684/H,1024/W)
def embed(im):
  global _e
  f='emb_'+hashlib.md5(im.tobytes()).hexdigest()[:10]+'.npy'
  if os.path.exists(f):return np.load(f)
  _e=_e or ort.InferenceSession(SAM+'encoder.onnx',so)
  H,W=im.shape[:2];k=kk(H,W);a=cv2.warpAffine(im,np.float32([[k,0,0],[0,k,0]]),(1024,684),flags=cv2.INTER_AREA if k<1 else cv2.INTER_CUBIC).astype(np.float32)
  e=_e.run(None,{'input_image':a})[0];np.save(f,e);return e
def seg(im,pos,neg=(),box=None,crop=None,it=2):
  global _d
  x0,y0,x1,y1=crop or(0,0,im.shape[1],im.shape[0]);c=im[y0:y1,x0:x1].copy();H,W=c.shape[:2];k=kk(H,W);e=embed(c)
  _d=_d or ort.InferenceSession(SAM+'decoder.onnx',so)
  P=[((x-x0)*k,(y-y0)*k)for x,y in list(pos)+list(neg)];L=[1]*len(pos)+[0]*len(neg)
  if box:P+=[((box[0]-x0)*k,(box[1]-y0)*k),((box[2]-x0)*k,(box[3]-y0)*k)];L+=[2,3]
  else:P+=[(0,0)];L+=[-1]
  mi=np.zeros((1,1,256,256),np.float32);h=np.zeros(1,np.float32)
  for _ in range(it):
    m,s,l=_d.run(None,dict(image_embeddings=e,point_coords=np.array([P],np.float32),point_labels=np.array([L],np.float32),mask_input=mi,has_mask_input=h,orig_im_size=np.array([684,1024],np.float32)));mi=l[:,:1];h=np.ones(1,np.float32)
  o=np.full(im.shape[:2],-20.,np.float32);o[y0:y1,x0:x1]=cv2.warpAffine(m[0,0],np.float32([[1/k,0,0],[0,1/k,0]]),(W,H),flags=cv2.INTER_LINEAR);return o
